import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Home, Dumbbell, Trophy, User, Zap, Flame, Target, ChevronRight,
  Clock, Shield, Play, Star, Settings, Swords, Award, Check
} from 'lucide-react';
import './style.css';
import {
  loadActiveSession,
  loadState,
  resetAllData,
  saveActiveSession,
  saveState
} from './engine/storage.js';
import {
  computeCompletionRewards,
  generateWorkout,
  getWorldForProfile
} from './engine/workoutEngine.js';
import {
  ACHIEVEMENTS_CATALOG,
  EQUIPMENT_WORLDS,
  HUNTER_RANKS,
  WEEKLY_BOSSES,
  computeLevelFromTotalXp,
  getSimulatedRivals
} from './data/rivals.js';
import Onboarding from './components/Onboarding.jsx';
import WorkoutMode from './components/WorkoutMode.jsx';
import HistoryAnalytics from './components/HistoryAnalytics.jsx';
import BodyTransformation from './components/BodyTransformation.jsx';
import SettingsModal from './components/SettingsModal.jsx';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function App() {
  const [state, setState] = useState(loadState);
  const [tab, setTab] = useState('Home');
  const [workoutActive, setWorkoutActive] = useState(false);
  const [highFatigueMode, setHighFatigueMode] = useState(false);
  const [activeSession, setActiveSession] = useState(loadActiveSession);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedWorldView, setSelectedWorldView] = useState(null);

  const updateState = (next) => {
    setState(next);
    saveState(next);
  };

  useEffect(() => {
    if (!state.onboarded) return;
    // Ensure initial achievement is unlocked
    if (!state.achievementsUnlocked?.first_awakening) {
      const today = new Date().toISOString().slice(0, 10);
      updateState({
        ...state,
        achievementsUnlocked: { ...state.achievementsUnlocked, first_awakening: today }
      });
    }
  }, [state.onboarded]);

  const { level, currentXp, xpNeed } = useMemo(
    () => computeLevelFromTotalXp(state.totalXp || 0),
    [state.totalXp]
  );
  const xpPct = Math.min(100, Math.round((currentXp / xpNeed) * 100));

  const currentWorld = getWorldForProfile(state.profile);
  const plan = useMemo(
    () => generateWorkout(state, { highFatigue: highFatigueMode }),
    [state.workouts, state.profile, state.exerciseHistory, highFatigueMode]
  );

  const bossMeta = WEEKLY_BOSSES[state.weeklyBoss?.bossIndex || 0];
  const bossHpLeft = Math.max(0, bossMeta.baseHp - (state.weeklyBoss?.damageDealt || 0));
  const bossHpPct = Math.round((bossHpLeft / bossMeta.baseHp) * 100);

  const rivals = useMemo(
    () => getSimulatedRivals(state.startDate, state.totalXp || 0),
    [state.startDate, state.totalXp]
  );

  const leaderboard = useMemo(() => {
    const playerEntry = {
      id: 'player',
      name: state.profile.name || 'Hunter',
      level,
      rank: state.rank,
      totalXp: state.totalXp || 0,
      streak: state.streak || 0,
      workouts: state.workouts || 0,
      isRival: false
    };
    return [...rivals, playerEntry].sort((a, b) => b.totalXp - a.totalXp);
  }, [rivals, state.profile.name, level, state.rank, state.totalXp, state.streak, state.workouts]);

  const playerPosition = leaderboard.findIndex((e) => e.id === 'player') + 1;

  if (!state.onboarded) {
    return (
      <Onboarding
        initialProfile={state.profile}
        onComplete={(completedProfile) => {
          const today = new Date().toISOString().slice(0, 10);
          updateState({
            ...state,
            onboarded: true,
            startDate: state.startDate || today,
            profile: completedProfile,
            totalXp: (state.totalXp || 0) + 25,
            achievementsUnlocked: { ...state.achievementsUnlocked, first_awakening: today }
          });
        }}
      />
    );
  }

  if (workoutActive) {
    return (
      <WorkoutMode
        plan={plan}
        state={state}
        initialSession={activeSession}
        onSaveActiveSession={(sess) => {
          setActiveSession(sess);
          saveActiveSession(sess);
        }}
        onFinishWorkout={(sessionResult) => {
          const { nextState, report } = computeCompletionRewards(state, sessionResult);
          updateState(nextState);
          return report;
        }}
        onExit={() => setWorkoutActive(false)}
      />
    );
  }

  function handleClaimRecoveryQuest() {
    const items = (state.dailyQuests?.items || []).map((q) => {
      if (q.id !== 'q_recovery' || q.completed) return q;
      return { ...q, progress: q.target, completed: true };
    });
    const alreadyDone = state.dailyQuests?.items?.find((q) => q.id === 'q_recovery')?.completed;
    if (alreadyDone) return;
    updateState({
      ...state,
      totalXp: (state.totalXp || 0) + 20,
      questsDone: (state.questsDone || 0) + 1,
      attributes: { ...state.attributes, VIT: state.attributes.VIT + 1 },
      dailyQuests: { ...state.dailyQuests, items }
    });
  }

  const nextRankObj = HUNTER_RANKS[HUNTER_RANKS.findIndex((r) => r.rank === state.rank) + 1];

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo">{state.profile.avatar || 'H'}</span>
          <div>
            <b>HUNTER SYSTEM</b>
            <small>{currentWorld.name}</small>
          </div>
        </div>
        <div className="rowBtnsCompact">
          <div className="rankpill">RANK {state.rank}</div>
          <button className="iconBtn" onClick={() => setSettingsOpen(true)} title="Settings">
            <Settings size={15} />
          </button>
        </div>
      </header>

      <main>
        {activeSession && (
          <button className="resumeBanner" onClick={() => setWorkoutActive(true)}>
            <div>
              <b>INTERRUPTED WORKOUT DETECTED</b>
              <small>Tap to resume {activeSession.planName}</small>
            </div>
            <Play size={16} />
          </button>
        )}

        {tab === 'Home' && (
          <>
            <section className="hero">
              <div className="heroTop">
                <span className="eyebrow">{state.equippedTitle.toUpperCase()}</span>
                <span className="level">LV. {level}</span>
              </div>
              <h1>
                {state.profile.name},<br />
                <em>Awaken.</em>
              </h1>
              <div className="xptext">
                EXPERIENCE <span>{currentXp} / {xpNeed} XP</span>
              </div>
              <div className="xpbar"><i style={{ width: `${xpPct}%` }} /></div>
              <div className="heroStats">
                <div><small>RANK</small><strong>{state.rank}</strong></div>
                <div><small>STREAK</small><strong><Flame size={16} /> {state.streak} DAYS</strong></div>
                <div><small>WORKOUTS</small><strong>{state.workouts}</strong></div>
                <div><small>WORLD RANK</small><strong>#{playerPosition}</strong></div>
              </div>
            </section>

            <section className="section">
              <div className="heading">
                <h2>Daily Training Protocol</h2>
                <span className="tag">{plan.estimatedMinutes} MIN</span>
              </div>
              <button className="mission" onClick={() => setTab('Workout')}>
                <div className="iconbox"><Dumbbell /></div>
                <div className="missiontxt">
                  <b>{plan.name}</b>
                  <small>{plan.analysis.muscles}</small>
                  <div className="minirow">
                    <span>{plan.exercises.length} exercises</span>
                    <span>+100 XP base</span>
                  </div>
                </div>
                <ChevronRight />
              </button>
              <button className="primary mt12" onClick={() => setWorkoutActive(true)}>
                <Play size={16} /> START DAILY TRAINING
              </button>
              <div className="rowBtns mt12">
                <button className="secondary" onClick={() => setTab('Quests')}>VIEW QUESTS</button>
                <button className="secondary" onClick={() => setTab('Profile')}>TRAINING HISTORY</button>
              </div>
            </section>

            <section className="section">
              <div className="heading">
                <h2>Hunter Attributes</h2>
                <span className="tag">EARNED ONLY</span>
              </div>
              <div className="attributes">
                {Object.entries(state.attributes).map(([k, v]) => (
                  <div className="attr" key={k}>
                    <div className="attrhead"><b>{k}</b><strong>{v}</strong></div>
                    <div className="attrbar"><i style={{ width: `${Math.min(v * 6, 100)}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'Workout' && (
          <>
            <div className="section pageTitle">
              <span className="eyebrow">TRAINING PROTOCOL · {state.profile.fitnessLevel.toUpperCase()}</span>
              <h1>{plan.name}</h1>
              <p className="muted">{state.profile.goal} · {currentWorld.name}</p>
            </div>

            <div className="analysisBox">
              <span className="eyebrow">WHY THE SYSTEM SELECTED THIS TRAINING</span>
              <ul>
                <li><b>Muscles:</b> {plan.analysis.muscles}</li>
                <li><b>Recovery:</b> {plan.analysis.recoveryText}</li>
                <li><b>Equipment:</b> {plan.analysis.equipmentText}</li>
                <li><b>Progression:</b> {plan.analysis.progressionText}</li>
              </ul>
            </div>

            <div className="rowBtns mt12">
              <button
                className={`pillBtn ${!highFatigueMode ? 'selected' : ''}`}
                onClick={() => setHighFatigueMode(false)}
              >
                Standard Protocol
              </button>
              <button
                className={`pillBtn ${highFatigueMode ? 'selected' : ''}`}
                onClick={() => setHighFatigueMode(true)}
              >
                High Fatigue / Recovery Mode
              </button>
            </div>

            <div className="notice mt12">
              <b>Warm-up:</b> {plan.warmup}
            </div>

            <div className="exerciseList">
              {plan.exercises.map((e, i) => (
                <div className="exercise" key={e.id}>
                  <div className="exerciseNum">0{i + 1}</div>
                  <div>
                    <b>{e.name}</b>
                    <small>
                      {e.targetSets} sets × {e.targetReps} {e.isTimed ? 'sec' : 'reps'}
                      {e.weighted ? ` · ${e.targetWeightKg} kg` : ''} · {e.targetMuscles.join(', ')}
                    </small>
                    <small className="overloadNote">{e.overloadNote}</small>
                  </div>
                </div>
              ))}
            </div>

            <button className="primary mt12" onClick={() => setWorkoutActive(true)}>
              <Play size={16} /> START WORKOUT
            </button>
          </>
        )}

        {tab === 'Quests' && (
          <>
            <div className="section pageTitle">
              <span className="eyebrow">SYSTEM OBJECTIVES</span>
              <h1>Quests & <em>Boss</em></h1>
            </div>

            <div className="bossCard">
              <div className="heroTop">
                <span className="eyebrow">WEEKLY BOSS CHALLENGE</span>
                <span className="tag">{state.weeklyBoss?.weekKey}</span>
              </div>
              <div className="bossHeader">
                <div className="profileAvatar">{bossMeta.avatar}</div>
                <div>
                  <b>{bossMeta.name}</b>
                  <small className="muted">{bossMeta.title} · Reward: +200 XP</small>
                </div>
              </div>
              <div className="xptext mt12">
                BOSS HP <span>{bossHpLeft} / {bossMeta.baseHp}</span>
              </div>
              <div className="xpbar"><i style={{ width: `${bossHpPct}%` }} /></div>
              {state.weeklyBoss?.defeated && (
                <div className="levelUpBanner mt12"><Swords size={15} /> BOSS DEFEATED THIS WEEK!</div>
              )}
            </div>

            <div className="section">
              <div className="heading">
                <h2>Daily Quests</h2>
                <span className="tag">RESETS DAILY</span>
              </div>
              {(state.dailyQuests?.items || []).map((q) => (
                <div className="questcard" key={q.id}>
                  <Target />
                  <div>
                    <b>{q.title}</b>
                    <small>{q.desc} ({q.progress}/{q.target})</small>
                  </div>
                  {q.id === 'q_recovery' && !q.completed ? (
                    <button className="timerBtn" onClick={handleClaimRecoveryQuest}>CLAIM +{q.xp}</button>
                  ) : (
                    <span className="reward">{q.completed ? 'CLEARED' : `+${q.xp} XP`}</span>
                  )}
                </div>
              ))}
            </div>

            <div className="section">
              <div className="heading">
                <h2>Achievements</h2>
                <span className="tag">
                  {Object.keys(state.achievementsUnlocked || {}).length}/{ACHIEVEMENTS_CATALOG.length}
                </span>
              </div>
              {ACHIEVEMENTS_CATALOG.map((ach) => {
                const unlockedDate = state.achievementsUnlocked?.[ach.id];
                return (
                  <div className="questcard" key={ach.id} style={{ opacity: unlockedDate ? 1 : 0.55 }}>
                    <Award />
                    <div>
                      <b>{ach.name}</b>
                      <small>{ach.desc} {unlockedDate ? `· Unlocked ${unlockedDate}` : ''}</small>
                    </div>
                    <span className="reward">+{ach.xp} XP</span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'Ranking' && (
          <>
            <div className="section pageTitle">
              <span className="eyebrow">EQUIPMENT WORLDS & RIVALS</span>
              <h1>Hunter <em>Ranking</em></h1>
            </div>

            <div className="world">
              <b>PRIMARY: {currentWorld.name}</b>
              <small>{currentWorld.desc}</small>
            </div>

            <div className="pillRow mb12" style={{ flexWrap: 'wrap' }}>
              {EQUIPMENT_WORLDS.map((w) => (
                <button
                  key={w.id}
                  className={`pillBtn ${(selectedWorldView || currentWorld.id) === w.id ? 'selected' : ''}`}
                  onClick={() => setSelectedWorldView(w.id)}
                >
                  {w.id.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="ranklist">
              {leaderboard.map((entry, idx) => (
                <div className={`rankrow ${!entry.isRival ? 'playerRow' : ''}`} key={entry.id}>
                  <span className="rankno">{idx + 1}</span>
                  <span className="avatar">{entry.name[0]}</span>
                  <div>
                    <b>{entry.name} {!entry.isRival ? '(You)' : ''}</b>
                    <small>
                      Rank {entry.rank} · LV.{entry.level} · {entry.streak}d streak
                      {entry.isRival ? ' · Simulated Rival' : ''}
                    </small>
                  </div>
                  <strong>{entry.totalXp} XP</strong>
                </div>
              ))}
            </div>

            <div className="notice">
              Rivals (Kaito, Ryu, Akira, Ren, Zero) use deterministic offline date-based simulation so they progress fairly without requiring internet. Real human multiplayer requires configuring a remote backend.
            </div>
          </>
        )}

        {tab === 'Profile' && (
          <>
            <div className="section pageTitle">
              <span className="eyebrow">HUNTER DOSSIER</span>
              <h1>{state.profile.name}</h1>
            </div>

            <div className="profilecard">
              <div className="profileAvatar">{state.profile.avatar || 'H'}</div>
              <h2>Rank {state.rank} · Level {level}</h2>
              <p>{state.equippedTitle} · {state.profile.goal}</p>
              {nextRankObj && (
                <p className="muted">
                  Next Rank ({nextRankObj.rank}): {nextRankObj.exam}
                </p>
              )}
            </div>

            <div className="section">
              <div className="heading">
                <h2>Equipped Title</h2>
                <span className="tag">{(state.unlockedTitles || []).length} UNLOCKED</span>
              </div>
              <div className="pillRow" style={{ flexWrap: 'wrap' }}>
                {(state.unlockedTitles || ['Awakened Initiate']).map((t) => (
                  <button
                    key={t}
                    className={`pillBtn ${state.equippedTitle === t ? 'selected' : ''}`}
                    onClick={() => updateState({ ...state, equippedTitle: t })}
                  >
                    {state.equippedTitle === t && <Check size={12} />} {t}
                  </button>
                ))}
              </div>
            </div>

            <HistoryAnalytics state={state} />
            <BodyTransformation />
          </>
        )}
      </main>

      <nav>
        {[
          ['Home', Home],
          ['Workout', Dumbbell],
          ['Quests', Target],
          ['Ranking', Trophy],
          ['Profile', User]
        ].map(([name, Icon]) => (
          <button className={tab === name ? 'active' : ''} key={name} onClick={() => setTab(name)}>
            <Icon size={19} />
            <small>{name}</small>
          </button>
        ))}
      </nav>

      {settingsOpen && (
        <SettingsModal
          state={state}
          onUpdate={updateState}
          onReset={() => updateState(resetAllData())}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
