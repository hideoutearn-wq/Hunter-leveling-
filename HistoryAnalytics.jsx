import React, { useMemo, useState } from 'react';
import { EXERCISES } from '../data/exercises.js';

export default function HistoryAnalytics({ state }) {
  const [range, setRange] = useState('30d');
  const [selectedEx, setSelectedEx] = useState(Object.keys(state.exerciseHistory || {})[0] || '');

  const logs = state.logs || [];
  const filteredLogs = useMemo(() => {
    if (range === 'all') return logs;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 86400000;
    return logs.filter((l) => !l.isoDate || new Date(l.isoDate).getTime() >= cutoff);
  }, [logs, range]);

  // Build last 14 days workout calendar
  const calendarDays = useMemo(() => {
    const workoutDates = new Set(logs.map((l) => l.isoDate).filter(Boolean));
    const arr = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString(undefined, { weekday: 'narrow' });
      const dateNum = d.getDate();
      arr.push({ iso, dayLabel, dateNum, trained: workoutDates.has(iso) });
    }
    return arr;
  }, [logs]);

  const maxXp = Math.max(100, ...filteredLogs.map((l) => l.xp || 0));
  const exHist = selectedEx ? state.exerciseHistory?.[selectedEx] : null;
  const exMeta = EXERCISES.find((e) => e.id === selectedEx);

  return (
    <div className="section">
      <div className="heading">
        <h2>Training History & Analytics</h2>
        <span className="tag">{logs.length} SESSIONS</span>
      </div>

      <div className="chartCard mb12">
        <span className="eyebrow">14-DAY WORKOUT CALENDAR</span>
        <div className="calGrid mt8">
          {calendarDays.map((c) => (
            <div key={c.iso} className={`calCell ${c.trained ? 'trained' : ''}`}>
              <small>{c.dayLabel}</small>
              <b>{c.dateNum}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="pillRow mb12">
        {[
          ['7d', '7 Days'],
          ['30d', '30 Days'],
          ['90d', '90 Days'],
          ['all', 'All Time']
        ].map(([k, lbl]) => (
          <button key={k} className={`pillBtn ${range === k ? 'selected' : ''}`} onClick={() => setRange(k)}>
            {lbl}
          </button>
        ))}
      </div>

      <div className="profileStats">
        <div><small>TOTAL SETS</small><strong>{state.totalSets || 0}</strong></div>
        <div><small>TOTAL REPS</small><strong>{state.totalReps || 0}</strong></div>
        <div><small>TIME</small><strong>{state.totalMinutes || 0}m</strong></div>
      </div>

      <div className="chartCard mt12">
        <span className="eyebrow">REAL WORKOUT XP & DURATION ({range.toUpperCase()})</span>
        {filteredLogs.length === 0 ? (
          <p className="muted mt8">No recorded workouts in this window yet. Complete a workout to populate real charts.</p>
        ) : (
          <div className="barChart">
            {filteredLogs.slice(-10).map((l, idx) => (
              <div key={l.id || idx} className="barCol">
                <div className="barFill" style={{ height: `${Math.max(12, Math.round(((l.xp || 0) / maxXp) * 80))}px` }} />
                <small>{(l.date || '').slice(0, 5)}</small>
              </div>
            ))}
          </div>
        )}
      </div>

      {Object.keys(state.exerciseHistory || {}).length > 0 && (
        <div className="chartCard mt12">
          <span className="eyebrow">EXERCISE PERSONAL RECORDS</span>
          <select
            className="inputField mt8"
            value={selectedEx}
            onChange={(e) => setSelectedEx(e.target.value)}
          >
            {Object.keys(state.exerciseHistory).map((id) => {
              const meta = EXERCISES.find((e) => e.id === id);
              return <option key={id} value={id}>{meta ? meta.name : id}</option>;
            })}
          </select>
          {exHist && (
            <div className="minirow mt8">
              <span>Best Reps: {exHist.bestReps}</span>
              {exMeta?.weighted && <span>Best Weight: {exHist.bestWeightKg} kg</span>}
              <span>Last: {exHist.lastDifficulty}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
