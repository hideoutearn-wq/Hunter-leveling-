export const HUNTER_RANKS = [
  { rank: 'F', minLevel: 1, minWorkouts: 0, minStreak: 0, title: 'Awakened Initiate', exam: 'Complete onboarding & first training.', unlock: 'System HUD & Daily Quests' },
  { rank: 'E', minLevel: 3, minWorkouts: 3, minStreak: 2, title: 'Iron Novice', exam: 'Reach Level 3, 3 workouts, 2-day streak.', unlock: 'E-Rank Boss Damage Boost' },
  { rank: 'D', minLevel: 6, minWorkouts: 8, minStreak: 4, title: 'Disciplined Striker', exam: 'Reach Level 6, 8 workouts, 4-day streak.', unlock: 'D-Rank Tactical Badge' },
  { rank: 'C', minLevel: 10, minWorkouts: 16, minStreak: 7, title: 'Relentless Vanguard', exam: 'Reach Level 10, 16 workouts, 7-day streak.', unlock: 'C-Rank Aura Frame' },
  { rank: 'B', minLevel: 15, minWorkouts: 28, minStreak: 10, title: 'Shadow Challenger', exam: 'Reach Level 15, 28 workouts, 10-day streak.', unlock: 'B-Rank Elite Crest' },
  { rank: 'A', minLevel: 22, minWorkouts: 45, minStreak: 14, title: 'Apex Hunter', exam: 'Reach Level 22, 45 workouts, 14-day streak.', unlock: 'A-Rank Sovereign Title' },
  { rank: 'S', minLevel: 30, minWorkouts: 70, minStreak: 21, title: 'Monarch Candidate', exam: 'Reach Level 30, 70 workouts, 21-day streak.', unlock: 'S-Rank System Halo' },
  { rank: 'SS', minLevel: 40, minWorkouts: 110, minStreak: 30, title: 'Transcendent Hunter', exam: 'Reach Level 40, 110 workouts, 30-day streak.', unlock: 'SS-Rank Transcendent Crest' },
  { rank: 'SSS', minLevel: 55, minWorkouts: 160, minStreak: 45, title: 'System Sovereign', exam: 'Reach Level 55, 160 workouts, 45-day streak.', unlock: 'SSS-Rank Sovereign Crown' }
];

export const EQUIPMENT_WORLDS = [
  { id: 'WORLD_01', name: 'WORLD 01 · BODYWEIGHT', preset: 'none', desc: 'Pure calisthenics & gravity mastery.' },
  { id: 'WORLD_02', name: 'WORLD 02 · IRON', preset: 'dumbbells', desc: 'Dumbbells + bodyweight progression.' },
  { id: 'WORLD_03', name: 'WORLD 03 · HUNTER', preset: 'dumbbells_pullup', desc: 'Dumbbells, pull-up bar & bodyweight.' },
  { id: 'WORLD_04', name: 'WORLD 04 · GYM', preset: 'full_gym', desc: 'Full gym barbell, cable & machine arena.' },
  { id: 'WORLD_05', name: 'WORLD 05 · CUSTOM', preset: 'custom', desc: 'Custom home or hybrid equipment.' }
];

const RIVAL_PROFILES = [
  { id: 'kaito', name: 'Kaito', personality: 'Steady Striker', specialty: 'Strength & Volume', baseXpPerDay: 42, consistency: 0.78, worldOffset: 1 },
  { id: 'ryu', name: 'Ryu', personality: 'Endurance Grinder', specialty: 'Cardio & Conditioning', baseXpPerDay: 36, consistency: 0.72, worldOffset: 0 },
  { id: 'akira', name: 'Akira', personality: 'Precision Tactician', specialty: 'Form & Recovery', baseXpPerDay: 48, consistency: 0.85, worldOffset: 2 },
  { id: 'ren', name: 'Ren', personality: 'Balanced Challenger', specialty: 'Full-Body Consistency', baseXpPerDay: 30, consistency: 0.65, worldOffset: 0 },
  { id: 'zero', name: 'Zero', personality: 'Silent Sovereign', specialty: 'High Discipline', baseXpPerDay: 55, consistency: 0.9, worldOffset: 3 }
];

export function computeLevelFromTotalXp(totalXp) {
  let lv = 1;
  let rem = Math.max(0, totalXp);
  while (rem >= 100 + (lv - 1) * 45) {
    rem -= 100 + (lv - 1) * 45;
    lv++;
  }
  return { level: lv, currentXp: rem, xpNeed: 100 + (lv - 1) * 45 };
}

export function getRankForStats(level, workouts, longestStreak) {
  let current = HUNTER_RANKS[0];
  for (const r of HUNTER_RANKS) {
    if (level >= r.minLevel && workouts >= r.minWorkouts && longestStreak >= r.minStreak) {
      current = r;
    }
  }
  return current;
}

/**
 * Deterministic date-based rival simulation (no random resets on app open).
 * Rivals advance fairly from the player's startDate so the player can always catch up via consistency.
 */
export function getSimulatedRivals(startDateIso, playerTotalXp = 0) {
  const startMs = startDateIso ? new Date(startDateIso).getTime() : Date.now();
  const daysElapsed = Math.max(1, Math.min(180, Math.floor((Date.now() - startMs) / 86400000) + 1));

  return RIVAL_PROFILES.map((r, idx) => {
    const simulatedTotalXp = Math.round(
      120 * (idx + 1) * 0.45 + daysElapsed * r.baseXpPerDay * r.consistency
    );
    // Keep rivals fair and catchable
    const cappedXp = Math.min(simulatedTotalXp, Math.max(400, playerTotalXp + 450 + idx * 120));
    const { level } = computeLevelFromTotalXp(cappedXp);
    const workouts = Math.max(1, Math.round(daysElapsed * r.consistency * 0.6));
    const streak = Math.max(1, Math.round(r.consistency * 10 + (daysElapsed % 5)));
    const rankObj = getRankForStats(level, workouts, streak);
    const weeklyXp = Math.round(r.baseXpPerDay * 7 * r.consistency);
    return {
      ...r,
      totalXp: cappedXp,
      weeklyXp,
      level,
      rank: rankObj.rank,
      workouts,
      streak,
      isRival: true
    };
  });
}

export const ACHIEVEMENTS_CATALOG = [
  { id: 'first_awakening', name: 'FIRST AWAKENING', category: 'Milestones', desc: 'Complete Hunter System registration.', xp: 25, titleReward: 'Awakened Initiate', check: (s) => Boolean(s.onboarded) },
  { id: 'first_workout', name: 'FIRST WORKOUT', category: 'Milestones', desc: 'Complete your first full training session.', xp: 50, titleReward: 'First Blood', check: (s) => s.workouts >= 1 },
  { id: 'streak_7', name: '7-DAY STREAK', category: 'Consistency', desc: 'Maintain a 7-day training streak.', xp: 120, titleReward: 'Iron Discipline', check: (s) => s.longestStreak >= 7 },
  { id: 'workouts_10', name: '10 WORKOUTS', category: 'Milestones', desc: 'Complete 10 total workouts.', xp: 150, titleReward: 'Rising Hunter', check: (s) => s.workouts >= 10 },
  { id: 'workouts_50', name: '50 WORKOUTS', category: 'Milestones', desc: 'Complete 50 total workouts.', xp: 400, titleReward: 'Unbreakable', check: (s) => s.workouts >= 50 },
  { id: 'first_pr', name: 'FIRST PERSONAL RECORD', category: 'Personal Records', desc: 'Set a new weight or rep personal record.', xp: 60, titleReward: 'Limit Breaker', check: (s) => (s.personalRecordsCount || 0) >= 1 },
  { id: 'boss_slayer', name: 'BOSS CHALLENGER', category: 'Strength', desc: 'Defeat a Weekly Boss Challenge.', xp: 200, titleReward: 'Boss Slayer', check: (s) => (s.bossesDefeated || 0) >= 1 },
  { id: 'rank_d', name: 'D-RANK PROMOTION', category: 'Rank Progression', desc: 'Pass the D-Rank Hunter Examination.', xp: 150, titleReward: 'Disciplined Striker', check: (s) => ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'].includes(s.rank) }
];

export const WEEKLY_BOSSES = [
  { name: 'Iron Golem Sentinel', title: 'Guardian of Volume', baseHp: 300, avatar: 'IG' },
  { name: 'Crimson Stalker', title: 'Lord of Endurance', baseHp: 360, avatar: 'CS' },
  { name: 'Abyssal Titan', title: 'Colossus of Discipline', baseHp: 420, avatar: 'AT' },
  { name: 'Obsidian Knight', title: 'Warden of Consistency', baseHp: 480, avatar: 'OK' }
];
