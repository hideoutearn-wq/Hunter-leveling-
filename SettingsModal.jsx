import React, { useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { CUSTOM_EQUIPMENT_OPTIONS, EQUIPMENT_PRESETS } from '../data/exercises.js';
import { clearAllTransformationPhotos } from '../engine/storage.js';

export default function SettingsModal({ state, onUpdate, onReset, onClose }) {
  const [profile, setProfile] = useState({ ...state.profile });
  const [settings, setSettings] = useState({ ...state.settings });
  const importRef = useRef(null);

  function saveChanges() {
    onUpdate({
      ...state,
      profile: {
        ...profile,
        avatar: ((profile.name || 'H').trim()[0] || 'H').toUpperCase()
      },
      settings
    });
    onClose();
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hunter-system-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
          alert('Invalid Hunter System backup file.');
          return;
        }
        onUpdate(parsed);
        alert('Backup restored successfully.');
        onClose();
      } catch {
        alert('Could not parse backup JSON.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="modalBackdrop">
      <div className="modalCard">
        <div className="heading">
          <h2>System Settings</h2>
          <button className="iconBtn" onClick={onClose}><X size={16} /></button>
        </div>

        <label className="fieldLabel">HUNTER NAME</label>
        <input className="inputField" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />

        <div className="grid2">
          <div>
            <label className="fieldLabel">FITNESS LEVEL</label>
            <select className="inputField" value={profile.fitnessLevel} onChange={(e) => setProfile({ ...profile, fitnessLevel: e.target.value })}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div>
            <label className="fieldLabel">WEIGHT UNIT</label>
            <select className="inputField" value={settings.weightUnit} onChange={(e) => setSettings({ ...settings, weightUnit: e.target.value })}>
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </div>
        </div>

        <label className="fieldLabel">EQUIPMENT PRESET</label>
        <select
          className="inputField"
          value={profile.equipmentPreset}
          onChange={(e) => setProfile({ ...profile, equipmentPreset: e.target.value })}
        >
          {EQUIPMENT_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>

        {profile.equipmentPreset === 'custom' && (
          <div className="customEqGrid mt8">
            {CUSTOM_EQUIPMENT_OPTIONS.map((opt) => {
              const active = (profile.customEquipment || []).includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`pillBtn ${active ? 'selected' : ''}`}
                  onClick={() => {
                    const cur = profile.customEquipment || [];
                    const next = cur.includes(opt.id) ? cur.filter((x) => x !== opt.id) : [...cur, opt.id];
                    setProfile({ ...profile, customEquipment: next });
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid2">
          <div>
            <label className="fieldLabel">DAYS / WEEK</label>
            <select className="inputField" value={profile.trainingDaysPerWeek} onChange={(e) => setProfile({ ...profile, trainingDaysPerWeek: Number(e.target.value) })}>
              {[3, 4, 5, 6].map((d) => <option key={d} value={d}>{d} Days</option>)}
            </select>
          </div>
          <div>
            <label className="fieldLabel">DURATION (MIN)</label>
            <select className="inputField" value={profile.preferredDurationMin} onChange={(e) => setProfile({ ...profile, preferredDurationMin: Number(e.target.value) })}>
              {[20, 35, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </div>
        </div>

        <div className="grid2 mt12">
          <button
            type="button"
            className={`pillBtn ${settings.soundEnabled ? 'selected' : ''}`}
            onClick={() => setSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
          >
            Sound: {settings.soundEnabled ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`pillBtn ${settings.animationsEnabled ? 'selected' : ''}`}
            onClick={() => setSettings({ ...settings, animationsEnabled: !settings.animationsEnabled })}
          >
            Animations: {settings.animationsEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <label className="fieldLabel">INJURIES / LIMITATIONS</label>
        <input className="inputField" value={profile.limitations || ''} onChange={(e) => setProfile({ ...profile, limitations: e.target.value })} />

        <button className="primary mt16" onClick={saveChanges}>SAVE SETTINGS</button>

        <div className="rowBtns mt12">
          <button className="secondary" onClick={handleExport}><Download size={14} /> EXPORT JSON</button>
          <input ref={importRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
          <button className="secondary" onClick={() => importRef.current?.click()}><Upload size={14} /> IMPORT JSON</button>
        </div>

        <button
          className="secondary mt12"
          onClick={async () => {
            if (confirm('Delete all transformation photos?')) {
              await clearAllTransformationPhotos();
              alert('Transformation photos deleted.');
            }
          }}
        >
          DELETE TRANSFORMATION PHOTOS
        </button>

        <button
          className="secondary mt12"
          onClick={() => {
            if (confirm('Reset all Hunter System progress on this device? This cannot be undone.')) {
              onReset();
              onClose();
            }
          }}
        >
          RESET ALL PROGRESSION
        </button>
      </div>
    </div>
  );
}
