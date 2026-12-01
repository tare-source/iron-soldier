// Quick mission generator: a short workout built from how much time you have, what you want to train
// and where you are. It only uses exercises you can do there, that you have unlocked and that do not
// load an area you reported pain in. Targets come from your own history like every other workout.
import { S } from './store.js';
import { EX, isAvailable } from './data/exercises.js';
import { MUS, MUSCLE_NAME } from './data/muscles.js';
import { dayInfo, phaseOf } from './campaign.js';
import { resolveSlot, resolveCircuit, meetsPrereq, painFor } from './program.js';
import { bestSet } from './history.js';
import { todayKey, weekday } from './dates.js';

export const DURATIONS = [10, 20, 30, 45];
export const FOCI = [
  ['full', 'Full body', ['quads', 'lats', 'chest', 'shoulders', 'hamstrings', 'triceps', 'biceps', 'abs', 'glutes', 'upperback']],
  ['upper', 'Upper body', ['lats', 'chest', 'shoulders', 'triceps', 'biceps', 'upperback']],
  ['arms', 'Arms and shoulders', ['triceps', 'biceps', 'shoulders', 'triceps', 'biceps', 'shoulders']],
  ['back', 'Lats and back', ['lats', 'upperback', 'biceps', 'lats', 'lowerback', 'biceps']],
  ['push', 'Chest and triceps', ['chest', 'triceps', 'shoulders', 'chest', 'triceps', 'abs']],
  ['legs', 'Legs and glutes', ['quads', 'hamstrings', 'glutes', 'calves', 'quads', 'abs']],
  ['core', 'Core', ['abs', 'obliques', 'lowerback', 'abs', 'obliques', 'abs']],
  ['cond', 'Conditioning', null],
];
const FOCUS = Object.fromEntries(FOCI.map(([id, name, muscles]) => [id, { id, name, muscles }]));
const WARM = { full: 'circuit', upper: 'upper', arms: 'upper', back: 'upper', push: 'upper', legs: 'lower', core: 'circuit', cond: 'circuit' };
const COOL = { full: 'hell', upper: 'war', arms: 'commando', back: 'back', push: 'chest', legs: 'legs', core: 'commando', cond: 'hell' };
const COND = ['burpee', 'mountain_climber', 'jump_squat', 'squat_thrust', 'bear_crawl', 'high_knees', 'sprawl', 'pushup', 'squat', 'reverse_lunge', 'plank', 'commando_plank', 'shoulder_taps', 'jumping_jack'];

/** Sunday stays a recovery day: no quick missions are offered. */
export const allowedOn = (key = todayKey()) => weekday(key) !== 0;

// Small seeded random generator, so "Shuffle" gives a new but repeatable mix.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function pool(place, { bodyweightOnly = false } = {}) {
  const eq = S.profile.equipment;
  return Object.values(EX).filter((ex) => MUS[ex.id] && !ex.cat.includes('mobility') && isAvailable(ex, eq, place) && meetsPrereq(ex)
    && !painFor(ex.id)?.stop && (!bodyweightOnly || ex.load !== 'kg'));
}

function pick(focus, n, place, rand, opts = {}) {
  const cands = pool(place, opts);
  const chosen = [];
  const missing = new Set();
  const order = focus.muscles;
  let guard = 0;
  for (let i = 0; chosen.length < n && guard < order.length * 3; i++, guard++) {
    const m = order[i % order.length];
    const scored = cands.filter((ex) => !chosen.includes(ex) && (MUS[ex.id][m] || 0) >= 1).map((ex) => {
      const mus = MUS[ex.id];
      let score = 10 + rand() * 4;
      score += order.filter((x) => x !== m && mus[x]).reduce((a, x) => a + mus[x], 0) * 1.5;
      if (bestSet(ex.id) != null) score += 2;
      if (place === 'gym' && ex.equip === 'gym') score += 3;
      if (place === 'gym' && (ex.role === 'c' || !ex.role) && chosen.length < 2) score += 1;
      if (!ex.prereq && ex.lvl >= 4 && bestSet(ex.id) == null) score -= 4;
      // Avoid two moves that train exactly the same main muscles.
      const prim = Object.keys(mus).filter((k) => mus[k] >= 1).join();
      if (chosen.some((c) => Object.keys(MUS[c.id]).filter((k) => MUS[c.id][k] >= 1).join() === prim)) score -= 6;
      return { ex, score };
    }).sort((a, b) => b.score - a.score);
    if (scored.length) chosen.push(scored[0].ex);
    else missing.add(m);
  }
  return { chosen, missing: [...missing].filter((m) => !chosen.some((c) => (MUS[c.id][m] || 0) >= 1)) };
}

function slotFor(ex, sets) {
  const best = bestSet(ex.id);
  if (ex.load === 'kg') {
    const iso = ex.role === 'i';
    return { ex: ex.id, sets, reps: iso ? [10, 15] : [8, 12], rest: iso ? 60 : 105 };
  }
  if (ex.unit === 'sec') {
    const top = best ? Math.min(120, Math.max(15, Math.round(best * 0.8))) : 40;
    return { ex: ex.id, sets, reps: [Math.max(10, Math.round(top * 0.6)), top], rest: 45 };
  }
  const top = best ? Math.min(40, Math.max(6, Math.round(best * 0.8))) : 12;
  return { ex: ex.id, sets, reps: [Math.max(3, Math.round(top * 0.6)), top], rest: 60 };
}

const circuitAmount = (ex) => {
  const best = bestSet(ex.id);
  if (ex.unit === 'sec') return best ? Math.min(60, Math.max(20, Math.round(best * 0.5))) : 30;
  return best ? Math.min(25, Math.max(5, Math.round(best * 0.5))) : 10;
};

/**
 * Build a quick mission. `replace` makes it count as the day's mission; otherwise it is an extra session.
 * Returns a plan the workout player can run, or { error } when nothing fits.
 */
export function generate({ minutes = 30, focus = 'full', place = 'home', seed = 1, key = todayKey(), replace = false } = {}) {
  if (!allowedOn(key)) return { error: 'Sunday is your recovery day. Use a stretching routine instead.' };
  const f = FOCUS[focus] || FOCUS.full;
  const rand = rng(seed * 7919 + minutes * 31 + focus.length);
  const info = dayInfo(key);
  const phase = info.phase || phaseOf(1);
  const ctx = { deload: false, taper: false };
  const notes = [];
  const warm = minutes >= 30 ? WARM[f.id] : null;
  const cool = minutes >= 45 ? COOL[f.id] : null;
  const base = {
    key, n: info.n || null, phase: phase.n, phaseName: phase.name, session: replace && info.session ? info.session : 'quick',
    title: 'QUICK MISSION', focus: `${f.name}, ${minutes} minutes`, deload: false, taper: false, test: null, notes,
    place, quick: true, extra: !replace, warm, cool, quickOpts: { minutes, focus: f.id, place, seed },
  };
  const circuitMode = f.id === 'cond' || (minutes === 10 && place === 'home');
  if (circuitMode) {
    const stations = minutes <= 10 ? 4 : minutes <= 20 ? 5 : 6;
    let items;
    if (f.id === 'cond') {
      const avail = new Set(pool(place, { bodyweightOnly: true }).map((x) => x.id));
      items = COND.filter((id) => avail.has(id)).map((id) => ({ id, r: rand() })).sort((a, b) => a.r - b.r).slice(0, stations).map((x) => EX[x.id]);
    } else {
      items = pick(f, stations, place, rand, { bodyweightOnly: true }).chosen;
    }
    if (!items.length) return { error: 'No exercise fits these choices. Try another focus.' };
    const avail = minutes * 60 - (warm ? 300 : 0) - (cool ? 240 : 0);
    const perRound = items.length * (40 + (S.settings.transition || 15)) + 90;
    const rounds = Math.max(2, Math.min(6, Math.floor(avail / perRound)));
    const circuit = resolveCircuit({ rounds, restRound: [60, 90], items: items.map((ex) => ({ ex: ex.id, reps: circuitAmount(ex) })) }, ctx);
    notes.push({ kind: 'info', text: `${rounds} rounds. Amounts are about half of your best set, so you can keep a steady pace.` });
    return { ...base, mode: 'circuit', circuit, estMin: Math.round((rounds * perRound) / 60 + (warm ? 5 : 0) + (cool ? 4 : 0)) };
  }
  const count = { 10: 2, 20: 3, 30: 4, 45: 6 }[minutes] || 4;
  const { chosen, missing } = pick(f, count, place, rand);
  if (!chosen.length) return { error: 'No exercise fits these choices. Try another focus or place.' };
  if (missing.includes('lats') && place === 'home') notes.push({ kind: 'limit', text: 'No pulling equipment at home, so the lats cannot be trained directly. A pull-up bar, band or dumbbells in Profile adds pulling exercises.' });
  const sets = 3;
  const exercises = chosen.map((ex) => resolveSlot(slotFor(ex, sets), ctx));
  if (place === 'gym') notes.push({ kind: 'info', text: 'Gym: do one lighter warm-up set before each lift.' });
  const work = exercises.reduce((a, e) => a + e.sets * (40 + e.rest), 0);
  return { ...base, mode: 'sets', exercises, estMin: Math.round(work / 60 + (warm ? 5 : 0) + (cool ? 4 : 0)) };
}

export const focusName = (id) => FOCUS[id]?.name || id;
export const muscleList = (id) => (FOCUS[id]?.muscles ? [...new Set(FOCUS[id].muscles)].map((m) => MUSCLE_NAME[m].toLowerCase()) : ['heart, lungs and whole body']);
