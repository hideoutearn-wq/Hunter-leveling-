const STATE_KEY = 'hunter-system-state-v2';
const ACTIVE_SESSION_KEY = 'hunter-system-active-workout-v2';
const DB_NAME = 'HunterSystemDB';
const DB_VERSION = 1;
const PHOTO_STORE = 'transformation_photos';

export function getInitialState() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    onboarded: false,
    startDate: today,
    profile: {
      name: 'Hunter',
      avatar: 'H',
      age: 24,
      heightCm: 175,
      weightKg: 75,
      fitnessLevel: 'Beginner',
      goal: 'Muscle building',
      equipmentPreset: 'none',
      customEquipment: [],
      trainingDaysPerWeek: 4,
      preferredDurationMin: 35,
      preferredTime: 'Morning',
      restDayPref: 'Sunday',
      limitations: ''
    },
    settings: {
      weightUnit: 'kg', // 'kg' | 'lb'
      heightUnit: 'cm', // 'cm' | 'ft'
      soundEnabled: true,
      animationsEnabled: true,
      remindersEnabled: false,
      reminderTime: '07:30'
    },
    totalXp: 0,
    level: 1,
    rank: 'F',
    equippedTitle: 'Awakened Initiate',
    unlockedTitles: ['Awakened Initiate'],
    attributes: { STR: 1, END: 1, AGI: 1, VIT: 1, DIS: 1 },
    workouts: 0,
    totalMinutes: 0,
    totalSets: 0,
    totalReps: 0,
    streak: 0,
    longestStreak: 0,
    lastWorkoutDate: '',
    questsDone: 0,
    bossesDefeated: 0,
    personalRecordsCount: 0,
    claimedEventIds: [], // Anti-abuse duplicate reward prevention
    logs: [], // { id, date, isoDate, workoutName, minutes, totalSets, totalReps, volumeKg, xp, exercises: [...] }
    exerciseHistory: {}, // { [exerciseId]: { bestWeightKg, bestReps, bestVolume, lastDifficulty, lastDate, sessions: [...] } }
    dailyQuests: {
      date: today,
      items: [
        { id: 'q_workout', title: "Complete Today's Workout", desc: 'Finish a scheduled training session.', target: 1, progress: 0, xp: 40, completed: false },
        { id: 'q_sets', title: 'Complete 9+ Working Sets', desc: 'Log at least 9 verified sets.', target: 9, progress: 0, xp: 30, completed: false },
        { id: 'q_recovery', title: 'Hydration & Mobility Check', desc: 'Confirm daily recovery & hydration.', target: 1, progress: 0, xp: 20, completed: false }
      ]
    },
    weeklyBoss: {
      weekKey: getWeekKey(new Date()),
      bossIndex: 0,
      damageDealt: 0,
      defeated: false
    },
    achievementsUnlocked: {} // { [achievementId]: isoDate }
  };
}

export function getWeekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw);
    const base = getInitialState();
    const merged = {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      attributes: { ...base.attributes, ...(parsed.attributes || {}) }
    };
    // Reset daily quests if new day
    const today = new Date().toISOString().slice(0, 10);
    if (!merged.dailyQuests || merged.dailyQuests.date !== today) {
      merged.dailyQuests = {
        date: today,
        items: base.dailyQuests.items
      };
    }
    // Rotate weekly boss if new week
    const wk = getWeekKey(new Date());
    if (!merged.weeklyBoss || merged.weeklyBoss.weekKey !== wk) {
      const nextIdx = ((merged.weeklyBoss?.bossIndex ?? -1) + 1) % 4;
      merged.weeklyBoss = { weekKey: wk, bossIndex: nextIdx, damageDealt: 0, defeated: false };
    }
    return merged;
  } catch {
    return getInitialState();
  }
}

export function saveState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function saveActiveSession(session) {
  if (!session) {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } else {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  }
}

export function loadActiveSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function resetAllData() {
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(ACTIVE_SESSION_KEY);
  return getInitialState();
}

// --- IndexedDB for Private Local-Only Body Transformation Photos ---
function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveTransformationPhoto(photoEntry) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    tx.objectStore(PHOTO_STORE).put(photoEntry);
    tx.oncomplete = () => resolve(photoEntry);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listTransformationPhotos() {
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const req = tx.objectStore(PHOTO_STORE).getAll();
      req.onsuccess = () => {
        const items = (req.result || []).sort((a, b) => a.timestamp - b.timestamp);
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteTransformationPhoto(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    tx.objectStore(PHOTO_STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllTransformationPhotos() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    tx.objectStore(PHOTO_STORE).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
