import React, { useState } from 'react';
import { ChevronRight, Shield, Check, Dumbbell, Zap } from 'lucide-react';
import { CUSTOM_EQUIPMENT_OPTIONS, EQUIPMENT_PRESETS } from '../data/exercises.js';
import { EQUIPMENT_WORLDS } from '../data/rivals.js';

const GOALS = [
  'Fat loss',
  'Muscle building',
  'Strength',
  'Athletic performance',
  'Endurance',
  'General fitness',
  'Body recomposition'
];

export default function Onboarding({ initialProfile, onComplete }) {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState({ ...initialProfile });

  const world = EQUIPMENT_WORLDS.find((w) => w.preset === profile.equipmentPreset) || EQUIPMENT_WORLDS[0];

  function toggleCustomEq(id) {
    const cur = profile.customEquipment || [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setProfile({ ...profile, customEquipment: next });
  }

  return (
    <div className="app onboardWrap">
      <div className="onboardTop">
        <span className="eyebrow">SYSTEM INITIALIZATION · STEP {step}/5</span>
        <div className="xpbar">
          <i style={{ width: `${(step / 5) * 100}%` }} />
        </div>
      </div>

      {step === 1 && (
        <div className="onboardCard">
          <h1>Player <em>Registration</em></h1>
          <p className="muted">Awaken your personal fitness RPG system. All data stays private on your device.</p>
          <label className="fieldLabel">HUNTER NAME</label>
          <input
            className="inputField"
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            placeholder="Enter your hunter name"
          />
          <div className="grid2">
            <div>
              <label className="fieldLabel">AGE</label>
              <input
                type="number"
                className="inputField"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: Math.max(13, Number(e.target.value) || 18) })}
              />
            </div>
            <div>
              <label className="fieldLabel">HEIGHT (CM)</label>
              <input
                type="number"
                className="inputField"
                value={profile.heightCm}
                onChange={(e) => setProfile({ ...profile, heightCm: Math.max(100, Number(e.target.value) || 170) })}
              />
            </div>
          </div>
          <label className="fieldLabel">CURRENT WEIGHT (KG, OPTIONAL)</label>
          <input
            type="number"
            className="inputField"
            value={profile.weightKg}
            onChange={(e) => setProfile({ ...profile, weightKg: Number(e.target.value) || 0 })}
          />
          <label className="fieldLabel">FITNESS LEVEL</label>
          <div className="pillRow">
            {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`pillBtn ${profile.fitnessLevel === lvl ? 'selected' : ''}`}
                onClick={() => setProfile({ ...profile, fitnessLevel: lvl })}
              >
                {lvl}
              </button>
            ))}
          </div>
          <button className="primary mt16" onClick={() => setStep(2)}>
            CONTINUE <ChevronRight size={17} />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="onboardCard">
          <h1>Main <em>Objective</em></h1>
          <p className="muted">Your objective shapes workout volume, rep ranges, and quest focus.</p>
          <div className="stackList">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                className={`choiceRow ${profile.goal === g ? 'selected' : ''}`}
                onClick={() => setProfile({ ...profile, goal: g })}
              >
                <span>{g}</span>
                {profile.goal === g && <Check size={16} color="#4fe4ff" />}
              </button>
            ))}
          </div>
          <div className="rowBtns mt16">
            <button className="secondary" onClick={() => setStep(1)}>BACK</button>
            <button className="primary" onClick={() => setStep(3)}>CONTINUE <ChevronRight size={17} /></button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="onboardCard">
          <h1>Equipment <em>Setup</em></h1>
          <p className="muted">The system only assigns exercises matching your real equipment.</p>
          <div className="stackList">
            {EQUIPMENT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`choiceRow ${profile.equipmentPreset === p.id ? 'selected' : ''}`}
                onClick={() => setProfile({ ...profile, equipmentPreset: p.id })}
              >
                <div>
                  <b>{p.label}</b>
                  <small>{p.desc}</small>
                </div>
                {profile.equipmentPreset === p.id && <Check size={16} color="#4fe4ff" />}
              </button>
            ))}
          </div>
          {profile.equipmentPreset === 'custom' && (
            <div className="customEqGrid mt12">
              {CUSTOM_EQUIPMENT_OPTIONS.map((opt) => {
                const active = (profile.customEquipment || []).includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pillBtn ${active ? 'selected' : ''}`}
                    onClick={() => toggleCustomEq(opt.id)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
          <div className="rowBtns mt16">
            <button className="secondary" onClick={() => setStep(2)}>BACK</button>
            <button className="primary" onClick={() => setStep(4)}>CONTINUE <ChevronRight size={17} /></button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="onboardCard">
          <h1>Training <em>Schedule</em></h1>
          <label className="fieldLabel">TRAINING DAYS PER WEEK: {profile.trainingDaysPerWeek} DAYS</label>
          <div className="pillRow">
            {[3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                className={`pillBtn ${profile.trainingDaysPerWeek === d ? 'selected' : ''}`}
                onClick={() => setProfile({ ...profile, trainingDaysPerWeek: d })}
              >
                {d}d
              </button>
            ))}
          </div>
          <label className="fieldLabel">PREFERRED DURATION: {profile.preferredDurationMin} MIN</label>
          <div className="pillRow">
            {[20, 35, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                className={`pillBtn ${profile.preferredDurationMin === m ? 'selected' : ''}`}
                onClick={() => setProfile({ ...profile, preferredDurationMin: m })}
              >
                {m}m
              </button>
            ))}
          </div>
          <label className="fieldLabel">INJURIES OR MOVEMENTS TO AVOID (OPTIONAL)</label>
          <input
            className="inputField"
            value={profile.limitations}
            onChange={(e) => setProfile({ ...profile, limitations: e.target.value })}
            placeholder="e.g., knee pain, shoulder discomfort, lower back"
          />
          <div className="rowBtns mt16">
            <button className="secondary" onClick={() => setStep(3)}>BACK</button>
            <button className="primary" onClick={() => setStep(5)}>INITIALIZE <Zap size={17} /></button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="onboardCard systemInitBox">
          <div className="systemBadge"><Shield size={28} color="#4fe4ff" /></div>
          <span className="eyebrow">[SYSTEM INITIALIZED]</span>
          <h1>PLAYER <em>REGISTERED.</em></h1>
          <p className="muted">YOUR JOURNEY TO BECOMING STRONGER BEGINS NOW.</p>
          <div className="world mt16">
            <b>EQUIPMENT DETECTED · ENTERING {world.name}</b>
            <small>{world.desc}</small>
          </div>
          <div className="notice">
            <Dumbbell size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Plan ready: {profile.trainingDaysPerWeek} days/week · {profile.preferredDurationMin} min · {profile.fitnessLevel}
          </div>
          <button
            className="primary mt16"
            onClick={() =>
              onComplete({
                ...profile,
                name: (profile.name || 'Hunter').trim() || 'Hunter',
                avatar: ((profile.name || 'H').trim()[0] || 'H').toUpperCase()
              })
            }
          >
            ENTER HUNTER SYSTEM <ChevronRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
