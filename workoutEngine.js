import { EQUIPMENT_PRESETS, EXERCISES } from '../data/exercises.js';
import { ACHIEVEMENTS_CATALOG, EQUIPMENT_WORLDS, WEEKLY_BOSSES, computeLevelFromTotalXp, getRankForStats } from '../data/rivals.js';

export function getAvailableEquipment(profile) {
  if (profile.equipmentPreset === 'custom') {
    return new Set(['bodyweight', ...(profile.customEquipment || [])]);
  }
  const preset = EQUIPMENT_PRESETS.find((p) => p.id === profile.equipmentPreset) || EQUIPMENT_PRESETS[0];
  return new Set(preset.items);
}

export function getWorldForProfile(profile) {
  const match = EQUIPMENT_WORLDS.find((w) => w.preset === profile.equipmentPreset);
  return match || EQUIPMENT_WORLDS[0];
}

export function isExerciseAllowed(exercise, availableEqSet, profile) {
  // Every required equipment item must be available
  const hasEq = exercise.equipment.every((eq) => availableEqSet.has(eq));
  if (!hasEq) return false;

  // Never force beginners into advanced movements
  if (profile.fitnessLevel === 'Beginner' && exercise.difficulty === 'Advanced') {
    return false;
  }

  // Respect user injuries / limitations keywords
  const lim = (profile.limitations || '').toLowerCase();
  if (lim) {
    const nameLower = exercise.name.toLowerCase();
    const musclesLower = [...exercise.targetMuscles, ...exercise.secondaryMuscles].join(' ').toLowerCase();
    if (lim.includes('knee') && (nameLower.includes('squat') || nameLower.includes('lunge') || nameLower.includes('burpee'))) {
      return false;
    }
    if (lim.includes('shoulder') && (nameLower.includes('press') || nameLower.includes('pike') || nameLower.includes('pull-up'))) {
      return false;
    }
    if ((lim.includes('back') || lim.includes('spine')) && (nameLower.includes('deadlift') || musclesLower.includes('lower back'))) {
      return false;
    }
  }
  return true;
}

function getSplitFocusForDay(daysPerWeek, workoutCount) {
  if (daysPerWeek <= 3) {
    const labels = ['Full Body A', 'Full Body B', 'Full Body C'];
    return { splitName: labels[workoutCount % 3], categories: ['Push', 'Pull', 'Legs', 'Core'] };
  }
  if (daysPerWeek === 4) {
    const seq = [
      { splitName: 'Upper Body A', categories: ['Push', 'Pull', 'Core'] },
      { splitName: 'Lower Body A', categories: ['Legs', 'Core'] },
      { splitName: 'Upper Body B', categories: ['Push', 'Pull', 'Core'] },
      { splitName: 'Lower Body B', categories: ['Legs', 'Cardio'] }
    ];
    return seq[workoutCount % 4];
  }
  if (daysPerWeek === 5) {
    const seq = [
      { splitName: 'Push Protocol', categories: ['Push', 'Core'] },
      { splitName: 'Pull Protocol', categories: ['Pull', 'Core'] },
      { splitName: 'Leg Power', categories: ['Legs'] },
      { splitName: 'Upper Hypertrophy', categories: ['Push', 'Pull'] },
      { splitName: 'Lower & Conditioning', categories: ['Legs', 'Cardio'] }
    ];
    return seq[workoutCount % 5];
  }
  const seq = [
    { splitName: 'Push', categories: ['Push'] },
    { splitName: 'Pull', categories: ['Pull'] },
    { splitName: 'Legs', categories: ['Legs'] },
    { splitName: 'Active Recovery & Mobility', categories: ['Recovery', 'Core'] },
    { splitName: 'Upper Body', categories: ['Push', 'Pull'] },
    { splitName: 'Full Body Conditioning', categories: ['Legs', 'Cardio', 'Core'] }
  ];
  return seq[workoutCount % 6];
}

export function generateWorkout(state, { highFatigue = false } = {}) {
  const { profile, exerciseHistory, logs } = state;
  const availableEq = getAvailableEquipment(profile);
  const split = highFatigue
    ? { splitName: 'Recovery & Mobility Protocol', categories: ['Recovery', 'Core'] }
    : getSplitFocusForDay(profile.trainingDaysPerWeek || 4, state.workouts || 0);

  const pool = EXERCISES.filter((ex) => isExerciseAllowed(ex, availableEq, profile));
  const targetCount = profile.preferredDurationMin >= 45 ? 6 : profile.preferredDurationMin >= 30 ? 5 : 4;

  const selected = [];
  for (const cat of split.categories) {
    const candidates = pool.filter((ex) => ex.category === cat && !selected.some((s) => s.id === ex.id));
    if (candidates.length > 0) {
      // Rotate deterministically by workout count so sessions vary naturally
      const pick = candidates[(state.workouts + selected.length) % candidates.length];
      selected.push(pick);
    }
  }

  // Fill remaining slots from allowed categories
  let guard = 0;
  while (selected.length < targetCount && guard < pool.length) {
    const candidate = pool[(state.workouts + guard) % pool.length];
    if (
      split.categories.includes(candidate.category) &&
      !selected.some((s) => s.id === candidate.id)
    ) {
      selected.push(candidate);
    }
    guard++;
  }
  // Fallback if split categories had fewer than targetCount exercises
  if (selected.length < Math.min(4, pool.length)) {
    for (const ex of pool) {
      if (selected.length >= targetCount) break;
      if (!selected.some((s) => s.id === ex.id)) selected.push(ex);
    }
  }

  // Apply Progressive Overload per exercise based on real history
  const planExercises = selected.map((ex) => {
    const hist = exerciseHistory?.[ex.id];
    let targetSets = profile.fitnessLevel === 'Beginner' ? Math.min(ex.sets, 3) : ex.sets;
    let targetReps = ex.repMin;
    let targetWeightKg = ex.weighted ? 8 : 0;
    let overloadNote = 'Baseline calibration';

    if (highFatigue) {
      targetSets = Math.max(2, targetSets - 1);
      overloadNote = 'Reduced volume for high-fatigue recovery';
    } else if (hist) {
      targetWeightKg = hist.bestWeightKg || targetWeightKg;
      if (hist.lastDifficulty === 'Easy' || hist.lastDifficulty === 'Manageable') {
        if (hist.bestReps >= ex.repMax && ex.weighted) {
          targetWeightKg = Math.round((targetWeightKg + 2) * 2) / 2;
          targetReps = ex.repMin;
          overloadNote = `Progressive overload: +2 kg after hitting ${ex.repMax} reps`;
        } else {
          targetReps = Math.min(ex.repMax, (hist.bestReps || ex.repMin) + 1);
          overloadNote = `Progressive overload: +1 target rep from last session`;
        }
      } else if (hist.lastDifficulty === 'Hard') {
        targetReps = Math.max(ex.repMin, hist.bestReps || ex.repMin);
        overloadNote = 'Consolidating current load for form mastery';
      }
    }

    return {
      ...ex,
      targetSets,
      targetReps,
      targetWeightKg,
      overloadNote,
      prevPerformance: hist
        ? `${hist.bestReps} ${ex.isTimed ? 'sec' : 'reps'}${ex.weighted ? ` @ ${hist.bestWeightKg} kg` : ''}`
        : 'No prior record'
    };
  });

  // Build real-data "WHY THE SYSTEM SELECTED THIS TRAINING" explanation
  const lastLog = logs && logs.length > 0 ? logs[logs.length - 1] : null;
  const muscleList = [...new Set(planExercises.flatMap((e) => e.targetMuscles))].slice(0, 4).join(', ');
  const eqPresetLabel = (EQUIPMENT_PRESETS.find((p) => p.id === profile.equipmentPreset) || EQUIPMENT_PRESETS[0]).label;
  const daysSinceLast = lastLog?.isoDate
    ? Math.max(0, Math.round((Date.now() - new Date(lastLog.isoDate).getTime()) / 86400000))
    : null;

  const analysis = {
    splitName: split.splitName,
    muscles: muscleList || 'Full Body',
    recoveryText: highFatigue
      ? 'High fatigue reported — switched to low-impact recovery & mobility.'
      : daysSinceLast === null
      ? 'Initial calibration session tailored to your fitness level and schedule.'
      : daysSinceLast === 0
      ? 'You already trained today; keep effort controlled and prioritize form.'
      : `Previous session (${lastLog.workoutName}) was ${daysSinceLast} day${daysSinceLast === 1 ? '' : 's'} ago, allowing balanced recovery.`,
    equipmentText: `All ${planExercises.length} movements strictly match your "${eqPresetLabel}" setup${profile.limitations ? ` and respect your "${profile.limitations}" note` : ''}.`,
    progressionText: lastLog
      ? `Targeting ${profile.preferredDurationMin} min across ${planExercises.length} exercises using progressive overload from your recorded sets.`
      : `Starting with manageable ${profile.fitnessLevel.toLowerCase()} volume (~${profile.preferredDurationMin} min).`
  };

  return {
    id: `plan_${Date.now()}`,
    name: split.splitName,
    estimatedMinutes: profile.preferredDurationMin,
    warmup: '3–5 min: Arm circles, bodyweight hinges, deep breathing & light joint mobility.',
    cooldown: '3 min: Controlled nasal breathing and gentle stretches for trained muscles.',
    exercises: planExercises,
    analysis
  };
}

export function findReplacementExercise(currentExerciseId, currentPlanIds, state) {
  const current = EXERCISES.find((e) => e.id === currentExerciseId);
  const availableEq = getAvailableEquipment(state.profile);
  const candidates = EXERCISES.filter(
    (ex) =>
      ex.id !== currentExerciseId &&
      !currentPlanIds.includes(ex.id) &&
      isExerciseAllowed(ex, availableEq, state.profile) &&
      (!current || ex.category === current.category)
  );
  if (candidates.length > 0) return candidates[0];
  const anyAllowed = EXERCISES.filter(
    (ex) => ex.id !== currentExerciseId && !currentPlanIds.includes(ex.id) && isExerciseAllowed(ex, availableEq, state.profile)
  );
  return anyAllowed[0] || null;
}

export function computeCompletionRewards(state, sessionResult) {
  // Anti-abuse: prevent duplicate reward for same session ID
  if (state.claimedEventIds.includes(sessionResult.sessionId)) {
    return { nextState: state, report: null };
  }

  const completedSets = sessionResult.completedSets || 0;
  if (completedSets <= 0) {
    return { nextState: state, report: null };
  }

  const today = new Date().toISOString().slice(0, 10);
  const workoutsToday = (state.logs || []).filter((l) => l.isoDate === today).length;
  // Anti-abuse: diminish XP if user tries to spam multiple sessions on same day
  const baseWorkoutXp = workoutsToday === 0 ? 100 : workoutsToday === 1 ? 45 : 15;
  const setXp = Math.min(40, completedSets * 3);

  let prCountThisSession = 0;
  const nextExerciseHistory = { ...(state.exerciseHistory || {}) };
  let totalVolumeKg = 0;
  let totalReps = 0;
  const categoriesTrained = new Set();

  for (const exLog of sessionResult.exercises || []) {
    if (!exLog.sets || exLog.sets.length === 0) continue;
    categoriesTrained.add(exLog.category);
    const prev = nextExerciseHistory[exLog.id] || { bestWeightKg: 0, bestReps: 0, bestVolume: 0 };
    let sessionBestWeight = prev.bestWeightKg;
    let sessionBestReps = prev.bestReps;
    let sessionVol = 0;

    for (const s of exLog.sets) {
      const reps = Number(s.reps) || 0;
      const w = Number(s.weightKg) || 0;
      totalReps += reps;
      sessionVol += reps * (w > 0 ? w : 1);
      totalVolumeKg += reps * w;
      if (w > sessionBestWeight || (w === sessionBestWeight && reps > sessionBestReps)) {
        if (prev.bestReps > 0 || prev.bestWeightKg > 0) {
          prCountThisSession++;
        }
        sessionBestWeight = Math.max(sessionBestWeight, w);
        sessionBestReps = Math.max(sessionBestReps, reps);
      }
    }

    nextExerciseHistory[exLog.id] = {
      bestWeightKg: sessionBestWeight,
      bestReps: sessionBestReps,
      bestVolume: Math.max(prev.bestVolume || 0, sessionVol),
      lastDifficulty: exLog.difficultyRating || 'Manageable',
      lastDate: today
    };
  }

  const prBonusXp = prCountThisSession * 25;

  // Update Daily Quests
  let questXp = 0;
  const nextQuestItems = (state.dailyQuests?.items || []).map((q) => {
    if (q.completed) return q;
    let nextProg = q.progress;
    if (q.id === 'q_workout') nextProg = Math.min(q.target, q.progress + 1);
    if (q.id === 'q_sets') nextProg = Math.min(q.target, q.progress + completedSets);
    const nowDone = nextProg >= q.target;
    if (nowDone && !q.completed) questXp += q.xp;
    return { ...q, progress: nextProg, completed: nowDone };
  });

  // Update Weekly Boss
  const bossMeta = WEEKLY_BOSSES[state.weeklyBoss?.bossIndex || 0];
  const bossDamage = Math.round(completedSets * 8 + (sessionResult.minutes || 10) * 1.5);
  const prevDmg = state.weeklyBoss?.damageDealt || 0;
  const newDmg = Math.min(bossMeta.baseHp, prevDmg + bossDamage);
  const justDefeatedBoss = !state.weeklyBoss?.defeated && newDmg >= bossMeta.baseHp;
  const bossXp = justDefeatedBoss ? 200 : 0;

  // Update Streak (only increment once per calendar day)
  let nextStreak = state.streak || 0;
  if (state.lastWorkoutDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    nextStreak = state.lastWorkoutDate === yesterday ? nextStreak + 1 : 1;
  }
  const nextLongest = Math.max(state.longestStreak || 0, nextStreak);

  // Attributes earned from real training
  const nextAttrs = { ...state.attributes };
  if (categoriesTrained.has('Push') || categoriesTrained.has('Pull') || categoriesTrained.has('Legs')) {
    nextAttrs.STR += 1;
  }
  if (categoriesTrained.has('Cardio') || (sessionResult.minutes || 0) >= 25) {
    nextAttrs.END += 1;
  }
  if (categoriesTrained.has('Legs') || categoriesTrained.has('Cardio')) {
    nextAttrs.AGI += 1;
  }
  if (categoriesTrained.has('Recovery') || sessionResult.hadCooldown) {
    nextAttrs.VIT += 1;
  }
  if (workoutsToday === 0) {
    nextAttrs.DIS += 1;
  }

  const totalGainedXp = baseWorkoutXp + setXp + prBonusXp + questXp + bossXp;
  const nextTotalXp = (state.totalXp || 0) + totalGainedXp;
  const { level: nextLevel } = computeLevelFromTotalXp(nextTotalXp);
  const nextWorkouts = (state.workouts || 0) + 1;
  const nextRankObj = getRankForStats(nextLevel, nextWorkouts, nextLongest);

  const prevRank = state.rank;
  const prevLevel = state.level;

  const newLog = {
    id: sessionResult.sessionId,
    date: new Date().toLocaleDateString(),
    isoDate: today,
    workoutName: sessionResult.workoutName,
    minutes: Math.max(1, sessionResult.minutes || 1),
    totalSets: completedSets,
    totalReps,
    volumeKg: Math.round(totalVolumeKg),
    xp: totalGainedXp,
    exercises: sessionResult.exercises
  };

  let nextState = {
    ...state,
    totalXp: nextTotalXp,
    level: nextLevel,
    rank: nextRankObj.rank,
    attributes: nextAttrs,
    workouts: nextWorkouts,
    totalMinutes: (state.totalMinutes || 0) + Math.max(1, sessionResult.minutes || 1),
    totalSets: (state.totalSets || 0) + completedSets,
    totalReps: (state.totalReps || 0) + totalReps,
    streak: nextStreak,
    longestStreak: nextLongest,
    lastWorkoutDate: today,
    questsDone: (state.questsDone || 0) + (questXp > 0 ? 1 : 0),
    bossesDefeated: (state.bossesDefeated || 0) + (justDefeatedBoss ? 1 : 0),
    personalRecordsCount: (state.personalRecordsCount || 0) + prCountThisSession,
    claimedEventIds: [...(state.claimedEventIds || []).slice(-100), sessionResult.sessionId],
    logs: [...(state.logs || []), newLog],
    exerciseHistory: nextExerciseHistory,
    dailyQuests: { date: today, items: nextQuestItems },
    weeklyBoss: {
      ...state.weeklyBoss,
      damageDealt: newDmg,
      defeated: state.weeklyBoss?.defeated || justDefeatedBoss
    }
  };

  // Check achievements
  const newlyUnlockedAchievements = [];
  const nextAch = { ...(nextState.achievementsUnlocked || {}) };
  const nextTitles = new Set(nextState.unlockedTitles || ['Awakened Initiate']);
  for (const ach of ACHIEVEMENTS_CATALOG) {
    if (!nextAch[ach.id] && ach.check(nextState)) {
      nextAch[ach.id] = today;
      if (ach.titleReward) nextTitles.add(ach.titleReward);
      newlyUnlockedAchievements.push(ach);
    }
  }
  nextState = {
    ...nextState,
    achievementsUnlocked: nextAch,
    unlockedTitles: [...nextTitles]
  };

  return {
    nextState,
    report: {
      workoutName: sessionResult.workoutName,
      date: newLog.date,
      minutes: newLog.minutes,
      exercisesCount: (sessionResult.exercises || []).length,
      completedSets,
      totalReps,
      volumeKg: Math.round(totalVolumeKg),
      xpEarned: totalGainedXp,
      prCount: prCountThisSession,
      bossDamage,
      justDefeatedBoss,
      leveledUp: nextLevel > prevLevel,
      newLevel: nextLevel,
      rankedUp: nextRankObj.rank !== prevRank,
      newRank: nextRankObj.rank,
      newlyUnlockedAchievements,
      streak: nextStreak
    }
  };
}
