// Queries over logged workouts: day status, records, streaks and weekly progress.
import { S } from './store.js';
import { dayInfo, allDays } from './campaign.js';
import { todayKey, mondayOf, addDays } from './dates.js';
import { EX, PER_FACTOR } from './data/exercises.js';

export const workoutsOn = (key) => S.workouts.filter((w) => w.date === key);
export const isTraining = (session) => session && session !== 'recovery';

export function bestWorkoutOn(key) {
  const ws = workoutsOn(key);
  if (!ws.length) return null;
  return ws.reduce((a, b) => ((b.completion || 0) > (a.completion || 0) ? b : a));
}

/** complete | partial | missed | today | future | rest | rest-taken | paused | before | after | buffer */
export function dayStatus(key, today = todayKey()) {
  const info = dayInfo(key);
  if (info.status !== 'active') return info.status;
  const all = workoutsOn(key);
  if (info.session === 'recovery') {
    if (all.some((w) => w.status === 'complete') || S.recovery[key]?.recoveryDone) return 'complete';
    return key < today ? 'rest' : key === today ? 'today' : 'future';
  }
  // Only training sessions count for a training day; a stretching routine does not.
  const ws = all.filter((w) => w.mode !== 'routine');
  if (ws.some((w) => w.status === 'complete')) return 'complete';
  if (S.campaign.restDays[key]) return 'rest-taken';
  if (ws.length) return 'partial';
  if (key < today) return 'missed';
  if (key === today) return 'today';
  return 'future';
}

export function streak(today = todayKey()) {
  const days = allDays().filter((d) => d.key <= today && d.status === 'active').reverse();
  let n = 0;
  for (const d of days) {
    const st = dayStatus(d.key, today);
    if (st === 'complete') { n++; continue; }
    if (st === 'today' || st === 'rest' || st === 'rest-taken') continue;
    break;
  }
  return n;
}

export function missionCounts(today = todayKey()) {
  let completed = 0, training = 0, trainingDue = 0, missed = 0, partial = 0;
  for (const d of allDays()) {
    if (d.status !== 'active' || d.key > today) continue;
    const st = dayStatus(d.key, today);
    if (st === 'complete') completed++;
    if (isTraining(d.session)) {
      if (d.key < today || st === 'complete') trainingDue++;
      if (st === 'complete') training++;
      if (st === 'missed') missed++;
      if (st === 'partial') partial++;
    }
  }
  return { completed, training, trainingDue, missed, partial };
}

/** Training sessions completed in the calendar week (Mon–Sun) containing `key`. */
export function weekProgress(key = todayKey()) {
  const mon = mondayOf(key);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const k = addDays(mon, i);
    const info = dayInfo(k);
    days.push({ key: k, info, status: dayStatus(k) });
  }
  const training = days.filter((d) => d.info.status === 'active' && isTraining(d.info.session));
  return { days, done: training.filter((d) => d.status === 'complete').length, total: training.length };
}

const valueOf = (set) => (set.reps ?? set.sec ?? 0);

function* setsFor(exId, { excludeId, modes } = {}) {
  for (const w of S.workouts) {
    if (w.id === excludeId) continue;
    if (modes && !modes.includes(w.mode)) continue;
    for (const e of w.entries || []) {
      for (const s of e.sets || []) {
        if (!s) continue;
        if ((s.ex || e.ex) === exId) yield { w, e, s };
      }
    }
  }
}

/** Highest single-set value (reps, or seconds for holds) ever logged. */
export function bestSet(exId, opts = {}) {
  let best = null;
  for (const { s } of setsFor(exId, opts)) best = Math.max(best ?? 0, valueOf(s));
  return best;
}

/** Most recent sets-mode sessions that included the exercise (newest first). */
export function recentSessions(exId, k = 3, { excludeId } = {}) {
  const map = new Map();
  for (const { w, s } of setsFor(exId, { excludeId, modes: ['sets'] })) {
    if (!map.has(w.id)) map.set(w.id, { id: w.id, date: w.date, at: w.finishedAt || 0, values: [], range: null });
    map.get(w.id).values.push(valueOf(s));
    if (s.range) map.get(w.id).range = s.range;
  }
  return [...map.values()].sort((a, b) => b.at - a.at).slice(0, k);
}

/** Per-session best and total for charts. */
export function exerciseTimeline(exId) {
  const map = new Map();
  for (const { w, e, s } of setsFor(exId)) {
    const row = map.get(w.id) || { date: w.date, at: w.finishedAt || 0, best: 0, total: 0, mode: w.mode };
    const v = valueOf(s);
    row.best = Math.max(row.best, v);
    row.total += v * (PER_FACTOR[e.per] && e.per !== 'position' ? 1 : 1);
    map.set(w.id, row);
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at));
}

/** Exercises the user has logged, with first, best and latest values. */
export function strengthSummary() {
  const ids = new Set();
  for (const w of S.workouts) for (const e of w.entries || []) for (const s of e.sets || []) if (s) ids.add(s.ex || e.ex);
  const out = [];
  for (const id of ids) {
    const tl = exerciseTimeline(id);
    if (!tl.length || !EX[id] || EX[id].cat.includes('mobility')) continue;
    out.push({ id, name: EX[id].name, unit: EX[id].unit, per: EX[id].per, first: tl[0], latest: tl[tl.length - 1], best: Math.max(...tl.map((r) => r.best)), sessions: tl.length });
  }
  return out.sort((a, b) => b.sessions - a.sessions);
}

export function assessments() {
  return S.workouts.filter((w) => w.mode === 'tests' && w.status !== 'discarded').sort((a, b) => (a.date < b.date ? -1 : 1));
}
