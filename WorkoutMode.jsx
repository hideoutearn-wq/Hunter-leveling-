import React, { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, RefreshCw, SkipForward, AlertTriangle, Camera, X, Award } from 'lucide-react';
import { findReplacementExercise } from '../engine/workoutEngine.js';
import { saveTransformationPhoto } from '../engine/storage.js';

export default function WorkoutMode({
  plan,
  state,
  initialSession,
  onSaveActiveSession,
  onFinishWorkout,
  onExit
}) {
  const [exercises, setExercises] = useState(() => initialSession?.exercises || plan.exercises);
  const [exIndex, setExIndex] = useState(() => initialSession?.exIndex || 0);
  const [setIndex, setSetIndex] = useState(() => initialSession?.setIndex || 0);
  const [seconds, setSeconds] = useState(() => initialSession?.seconds || 0);
  const [paused, setPaused] = useState(false);
  const [restRemaining, setRestRemaining] = useState(0);
  const [loggedSets, setLoggedSets] = useState(() => initialSession?.loggedSets || {});
  const [difficultyByEx, setDifficultyByEx] = useState(() => initialSession?.difficultyByEx || {});
  const [sessionId] = useState(() => initialSession?.sessionId || `sess_${Date.now()}`);
  const [safetyAlert, setSafetyAlert] = useState(false);

  // Set input states
  const currentEx = exercises[exIndex];
  const weightUnit = state.settings?.weightUnit || 'kg';
  const toDisplayWeight = (kg) => (weightUnit === 'lb' ? Math.round(kg * 2.20462) : kg);
  const toKgWeight = (val) => (weightUnit === 'lb' ? Math.round((val / 2.20462) * 2) / 2 : val);

  const [repsInput, setRepsInput] = useState(() => currentEx?.targetReps || 10);
  const [weightInput, setWeightInput] = useState(() => toDisplayWeight(currentEx?.targetWeightKg || 0));

  // Post-workout report & gated photo capture
  const [report, setReport] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoNote, setPhotoNote] = useState('');
  const [photoSaved, setPhotoSaved] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (currentEx) {
      setRepsInput(currentEx.targetReps);
      setWeightInput(toDisplayWeight(currentEx.targetWeightKg || 0));
    }
  }, [exIndex, currentEx?.id]);

  // Real session timer
  useEffect(() => {
    if (paused || report) return;
    const id = setInterval(() => {
      setSeconds((s) => s + 1);
      setRestRemaining((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [paused, report]);

  // Persist active workout so accidental close can resume
  useEffect(() => {
    if (report) return;
    onSaveActiveSession({
      sessionId,
      planName: plan.name,
      exercises,
      exIndex,
      setIndex,
      seconds,
      loggedSets,
      difficultyByEx
    });
  }, [exercises, exIndex, setIndex, seconds, loggedSets, difficultyByEx, report]);

  function handleCompleteSet() {
    if (!currentEx) return;
    const key = currentEx.id;
    const prevList = loggedSets[key] || [];
    const nextList = [
      ...prevList,
      {
        set: prevList.length + 1,
        reps: Math.max(1, Number(repsInput) || currentEx.targetReps),
        weightKg: currentEx.weighted ? Math.max(0, toKgWeight(Number(weightInput) || 0)) : 0
      }
    ];
    setLoggedSets({ ...loggedSets, [key]: nextList });
    setRestRemaining(currentEx.restSec || 60);

    if (setIndex + 1 < currentEx.targetSets) {
      setSetIndex(setIndex + 1);
    } else if (exIndex + 1 < exercises.length) {
      setExIndex(exIndex + 1);
      setSetIndex(0);
    }
  }

  function handleReplaceExercise() {
    if (!currentEx) return;
    const replacement = findReplacementExercise(
      currentEx.id,
      exercises.map((e) => e.id),
      state
    );
    if (!replacement) return;
    const nextEx = {
      ...replacement,
      targetSets: currentEx.targetSets,
      targetReps: replacement.repMin,
      targetWeightKg: replacement.weighted ? 8 : 0,
      prevPerformance: 'Replaced mid-session'
    };
    const updated = [...exercises];
    updated[exIndex] = nextEx;
    setExercises(updated);
    setSetIndex(0);
  }

  function handleSkipExercise() {
    if (exIndex + 1 < exercises.length) {
      setExIndex(exIndex + 1);
      setSetIndex(0);
    }
  }

  function handleFinish() {
    const completedList = exercises
      .map((ex) => ({
        id: ex.id,
        name: ex.name,
        category: ex.category,
        difficultyRating: difficultyByEx[ex.id] || 'Manageable',
        sets: loggedSets[ex.id] || []
      }))
      .filter((e) => e.sets.length > 0);

    const totalCompletedSets = completedList.reduce((sum, e) => sum + e.sets.length, 0);
    if (totalCompletedSets === 0) {
      onSaveActiveSession(null);
      onExit();
      return;
    }

    const result = onFinishWorkout({
      sessionId,
      workoutName: plan.name,
      minutes: Math.max(1, Math.round(seconds / 60)),
      completedSets: totalCompletedSets,
      hadCooldown: true,
      exercises: completedList
    });
    onSaveActiveSession(null);
    setReport(result);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleConfirmPhoto() {
    if (!photoPreview) return;
    await saveTransformationPhoto({
      id: `photo_${Date.now()}`,
      timestamp: Date.now(),
      date: new Date().toLocaleDateString(),
      workoutName: report.workoutName,
      weightKg: state.profile.weightKg || null,
      note: photoNote.trim(),
      dataUrl: photoPreview
    });
    setPhotoSaved(true);
    setPhotoPreview(null);
  }

  // POST-WORKOUT SYSTEM REPORT + GATED BODY PHOTO CAPTURE
  if (report) {
    return (
      <div className="app workoutFullscreen">
        <div className="systemInitBox">
          <span className="eyebrow">SYSTEM REPORT GENERATED</span>
          <h1>TRAINING <em>COMPLETE</em></h1>
          <p className="muted">YOUR BODY IS CHANGING. YOUR PROGRESS IS BEING RECORDED.</p>

          {report.leveledUp && (
            <div className="levelUpBanner">
              <Award size={20} /> LEVEL UP · LEVEL {report.newLevel}
            </div>
          )}
          {report.rankedUp && (
            <div className="levelUpBanner">
              HUNTER RANK INCREASED · RANK {report.newRank}
            </div>
          )}

          <div className="profileStats">
            <div><small>DURATION</small><strong>{report.minutes}m</strong></div>
            <div><small>SETS</small><strong>{report.completedSets}</strong></div>
            <div><small>XP EARNED</small><strong>+{report.xpEarned}</strong></div>
          </div>

          <div className="notice">
            <b>{report.workoutName}</b> · {report.totalReps} total reps · {report.streak}-day streak
            {report.prCount > 0 ? ` · ${report.prCount} Personal Record(s)!` : ''}
            {report.bossDamage > 0 ? ` · ${report.bossDamage} Boss DMG` : ''}
          </div>

          {/* STRICT POST-WORKOUT PHOTO FEATURE */}
          <div className="photoGateCard mt16">
            <span className="eyebrow">BODY TRANSFORMATION (PRIVATE & LOCAL)</span>
            <h3>RECORD PHYSICAL PROGRESS?</h3>
            <p className="muted">
              Optional. Photos are stored locally on your device only and are never uploaded or shared.
              Skipping has zero penalty.
            </p>

            {photoSaved ? (
              <div className="levelUpBanner">
                <Check size={16} /> PROGRESS PHOTO SAVED TO PRIVATE TIMELINE
              </div>
            ) : photoPreview ? (
              <div>
                <img src={photoPreview} alt="Progress preview" className="previewImg" />
                <input
                  className="inputField mt12"
                  placeholder="Optional note (e.g., Post-workout pump)"
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                />
                <div className="rowBtns mt12">
                  <button className="secondary" onClick={() => setPhotoPreview(null)}>DISCARD / RETAKE</button>
                  <button className="primary" onClick={handleConfirmPhoto}><Check size={16} /> SAVE PHOTO</button>
                </div>
              </div>
            ) : (
              <div className="rowBtns mt12">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <button className="primary" onClick={() => fileInputRef.current?.click()}>
                  <Camera size={16} /> TAKE PHOTO
                </button>
                <button className="secondary" onClick={onExit}>SKIP</button>
              </div>
            )}
          </div>

          <button className="primary mt16" onClick={onExit}>RETURN TO DASHBOARD</button>
        </div>
      </div>
    );
  }

  const totalCompleted = Object.values(loggedSets).reduce((s, arr) => s + arr.length, 0);
  const totalTarget = exercises.reduce((s, e) => s + e.targetSets, 0);
  const progressPct = Math.min(100, Math.round((totalCompleted / Math.max(1, totalTarget)) * 100));

  return (
    <div className="app workoutFullscreen">
      <div className="workoutTopBar">
        <div>
          <span className="eyebrow">{plan.name}</span>
          <div className="timerLive">
            {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
          </div>
        </div>
        <div className="rowBtnsCompact">
          <button className="iconBtn" onClick={() => setPaused((p) => !p)} title="Pause/Resume">
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button className="iconBtn" onClick={() => setSafetyAlert((s) => !s)} title="Pain or fatigue check">
            <AlertTriangle size={16} color="#ffbe55" />
          </button>
          <button
            className="iconBtn"
            onClick={() => {
              if (confirm('Pause and leave workout mode? Your logged sets are saved.')) onExit();
            }}
            title="Exit"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="xpbar">
        <i style={{ width: `${progressPct}%` }} />
      </div>
      <div className="xptext mt8">
        <span>EXERCISE {exIndex + 1} / {exercises.length}</span>
        <span>{totalCompleted} / {totalTarget} SETS</span>
      </div>

      {safetyAlert && (
        <div className="safetyBox mt12">
          <b>SAFETY & RECOVERY PROTOCOL</b>
          <p>
            If you feel sharp pain, do NOT push through it. Stop the movement or finish early—your completed sets will still be saved safely.
          </p>
          <button className="secondary" onClick={handleFinish}>END SAFELY & SAVE PROGRESS</button>
        </div>
      )}

      {restRemaining > 0 && (
        <div className="restBanner mt12">
          <span>REST TIMER</span>
          <strong>{restRemaining}s</strong>
          <button className="timerBtn" onClick={() => setRestRemaining(0)}>SKIP REST</button>
        </div>
      )}

      {currentEx && (
        <div className="activeExCard mt12">
          <div className="heroTop">
            <span className="tag">{currentEx.category}</span>
            <span className="eyebrow">SET {Math.min(setIndex + 1, currentEx.targetSets)} OF {currentEx.targetSets}</span>
          </div>
          <h2>{currentEx.name}</h2>
          <p className="muted">{currentEx.instructions}</p>
          <div className="minirow">
            <span>Target: {currentEx.targetMuscles.join(', ')}</span>
            <span>Prev: {currentEx.prevPerformance}</span>
          </div>

          <div className="grid2 mt12">
            <div>
              <label className="fieldLabel">{currentEx.isTimed ? 'SECONDS' : 'REPS PERFORMED'}</label>
              <input
                type="number"
                className="inputField"
                value={repsInput}
                onChange={(e) => setRepsInput(e.target.value)}
              />
            </div>
            {currentEx.weighted && (
              <div>
                <label className="fieldLabel">WEIGHT ({weightUnit.toUpperCase()})</label>
                <input
                  type="number"
                  className="inputField"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                />
              </div>
            )}
          </div>

          <label className="fieldLabel">DIFFICULTY / RPE</label>
          <div className="pillRow">
            {['Easy', 'Manageable', 'Hard'].map((d) => (
              <button
                key={d}
                type="button"
                className={`pillBtn ${(difficultyByEx[currentEx.id] || 'Manageable') === d ? 'selected' : ''}`}
                onClick={() => setDifficultyByEx({ ...difficultyByEx, [currentEx.id]: d })}
              >
                {d}
              </button>
            ))}
          </div>

          <button className="primary mt16" onClick={handleCompleteSet}>
            <Check size={17} /> COMPLETE SET
          </button>

          <div className="rowBtns mt12">
            <button className="secondary" onClick={() => setRestRemaining(currentEx.restSec || 60)}>
              START REST ({currentEx.restSec || 60}s)
            </button>
            <button className="secondary" onClick={handleReplaceExercise}>
              <RefreshCw size={14} /> REPLACE
            </button>
            <button className="secondary" onClick={handleSkipExercise}>
              <SkipForward size={14} /> SKIP
            </button>
          </div>

          {(loggedSets[currentEx.id] || []).length > 0 && (
            <div className="loggedList mt12">
              {(loggedSets[currentEx.id] || []).map((s, idx) => (
                <div key={idx} className="loggedChip">
                  Set {s.set}: {s.reps} {currentEx.isTimed ? 'sec' : 'reps'}
                  {currentEx.weighted ? ` · ${toDisplayWeight(s.weightKg)} ${weightUnit}` : ''}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button className="primary mt16" onClick={handleFinish}>
        FINISH WORKOUT ({totalCompleted} SETS LOGGED)
      </button>
    </div>
  );
}
