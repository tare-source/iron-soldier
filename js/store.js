// In-memory mirror of the IndexedDB data, with write-through save helpers.
import * as db from './db.js';

export const DEFAULTS = {
  profile: {
    name: '',
    startWeight: null,   // entered on the setup screen; nothing personal ships in the code
    height: null,
    age: null,
    sex: null,
    startDate: null,
    length: 180,
    location: 'Home',
    style: 'Military / Special Forces inspired',
    equipment: { bar: false, band: false, dumbbells: false },
    activity: 1.55,
    onboarded: false,
    place: 'home',        // usual training place: 'home' | 'gym'
    placeByDay: {},       // weekday (1-6) -> 'home' | 'gym', overrides `place`
  },
  settings: {
    restDefault: 90,
    roundRest: 105,
    transition: 15,
    testRest: 180,
    autoRest: true,
    sound: true,
    vibrate: true,
    keepAwake: true,
    warmup: true,
    cooldown: true,
    voice: false,
  },
  targets: {
    mode: 'auto',
    deficit: 0.15,
    proteinPerKg: 1.8,
    fatPerKg: 0.8,
    kcal: 2600,
    protein: 175,
    carbs: 280,
    fat: 75,
    water: 3500,
  },
  notif: {
    reminders: {
      morning: { on: true, time: '07:00' },
      workout: { on: true, time: '16:30' },
      start: { on: true, time: '18:00' },
      water: { on: false, from: '09:00', to: '21:00', every: 120 },
      nutrition: { on: true, times: ['12:30', '19:30'] },
      evening: { on: true, time: '21:00' },
      bedtime: { on: true, time: '22:30' },
      weekly: { on: true, time: '08:30' },
    },
  },
  campaign: {
    pauses: [],        // [{ from: key, to: key | null }]
    extraDeload: [],   // campaign week numbers turned into recovery weeks
    dayChoice: {},     // key -> session override (e.g. 'hell' instead of an assessment)
    restDays: {},      // key -> reason for an unplanned rest day
    placeChoice: {},   // key -> 'home' | 'gym' chosen for that day
  },
  plan: {},            // `${phase}:${session}` -> edited template
  dismissed: {},       // suggestion ids the user dismissed
  service: { rankSeen: 1, medalsSeen: [] }, // last rank and medals you were shown, for the promotion notice
  ai: { key: '', consent: false },            // your Claude API key for meal photo estimates; never exported in backups
};

export const S = {
  profile: null, settings: null, targets: null, notif: null, campaign: null, plan: null, dismissed: null, service: null, ai: null,
  active: null,
  workouts: [], measurements: [], recovery: {}, nutrition: {}, pain: [], foods: [],
  photoMeta: [],
};

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

function merge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(base)) return over ?? clone(base);
  const out = clone(base);
  for (const [k, v] of Object.entries(over)) {
    out[k] = base && typeof base[k] === 'object' && base[k] && !Array.isArray(base[k]) && v && typeof v === 'object' && !Array.isArray(v)
      ? merge(base[k], v) : v;
  }
  return out;
}

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function changed(what) { for (const fn of listeners) { try { fn(what); } catch (e) { console.error(e); } } }

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.finishedAt || a.createdAt || 0) - (b.finishedAt || b.createdAt || 0));

export async function loadAll() {
  await db.open();
  const kvRows = await db.all('kv');
  const kv = Object.fromEntries(kvRows.map((r) => [r.key, r.value]));
  for (const key of ['profile', 'settings', 'targets', 'notif', 'campaign', 'plan', 'dismissed', 'service', 'ai']) {
    S[key] = merge(DEFAULTS[key], kv[key]);
  }
  S.active = kv.active || null;
  S.workouts = (await db.all('workouts')).sort(byDate);
  S.measurements = (await db.all('measurements')).sort(byDate);
  S.recovery = Object.fromEntries((await db.all('recovery')).map((r) => [r.date, r]));
  S.nutrition = Object.fromEntries((await db.all('nutrition')).map((r) => [r.date, r]));
  S.pain = (await db.all('pain')).sort((a, b) => (a.date < b.date ? 1 : -1));
  S.foods = await db.all('foods');
  S.photoMeta = (await db.all('photos')).map(({ blob, ...meta }) => meta).sort(byDate);
}

export async function setKV(key, value) {
  S[key] = value;
  await db.kv.set(key, value);
  changed(key);
}

export const saveProfile = (p) => setKV('profile', p);
export const saveSettings = (s) => setKV('settings', s);
export const saveTargets = (t) => setKV('targets', t);
export const saveNotif = (n) => setKV('notif', n);
export const saveCampaign = (c) => setKV('campaign', c);
export const savePlan = (p) => setKV('plan', p);
export const saveDismissed = (d) => setKV('dismissed', d);
export const saveService = (v) => setKV('service', v);

export async function saveActive(a) {
  S.active = a;
  await db.kv.set('active', a);
}

export async function saveWorkout(w) {
  await db.put('workouts', w);
  S.workouts = S.workouts.filter((x) => x.id !== w.id).concat(w).sort(byDate);
  changed('workouts');
}

export async function deleteWorkout(id) {
  await db.del('workouts', id);
  S.workouts = S.workouts.filter((x) => x.id !== id);
  changed('workouts');
}

export async function saveMeasurement(m) {
  await db.put('measurements', m);
  S.measurements = S.measurements.filter((x) => x.id !== m.id).concat(m).sort(byDate);
  changed('measurements');
}

export async function deleteMeasurement(id) {
  await db.del('measurements', id);
  S.measurements = S.measurements.filter((x) => x.id !== id);
  changed('measurements');
}

export async function saveRecovery(r) {
  await db.put('recovery', r);
  S.recovery[r.date] = r;
  changed('recovery');
}

export async function saveNutritionDay(d) {
  await db.put('nutrition', d);
  S.nutrition[d.date] = d;
  changed('nutrition');
}

export async function savePain(p) {
  await db.put('pain', p);
  S.pain = S.pain.filter((x) => x.id !== p.id).concat(p).sort((a, b) => (a.date < b.date ? 1 : -1));
  changed('pain');
}

export async function deletePain(id) {
  await db.del('pain', id);
  S.pain = S.pain.filter((x) => x.id !== id);
  changed('pain');
}

export async function saveFood(f) {
  await db.put('foods', f);
  S.foods = S.foods.filter((x) => x.id !== f.id).concat(f);
  changed('foods');
}

export async function deleteFood(id) {
  await db.del('foods', id);
  S.foods = S.foods.filter((x) => x.id !== id);
  changed('foods');
}

export async function savePhoto(rec) {
  await db.put('photos', rec);
  const { blob, ...meta } = rec;
  S.photoMeta = S.photoMeta.filter((x) => x.id !== rec.id).concat(meta).sort(byDate);
  changed('photos');
}

export const getPhoto = (id) => db.get('photos', id);

export async function deletePhoto(id) {
  await db.del('photos', id);
  S.photoMeta = S.photoMeta.filter((x) => x.id !== id);
  changed('photos');
}

/** Delete logged workouts, check-ins, food logs and pain reports; keep measurements, photos, foods and settings. */
export async function clearLogs() {
  for (const name of ['workouts', 'recovery', 'nutrition', 'pain']) await db.clear(name);
  S.workouts = []; S.recovery = {}; S.nutrition = {}; S.pain = [];
  changed('all');
}

export async function wipeAll() {
  for (const name of Object.keys(db.STORES)) await db.clear(name);
  await loadAll();
  changed('all');
}
