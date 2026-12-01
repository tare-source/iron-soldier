// Workout session engine. The session is persisted after every change, so a reload or a
// locked phone resumes exactly where it stopped. Timers are timestamps, not counters.
import { S, saveActive, saveWorkout, uid } from './store.js';
import { buildWorkout, routineSteps } from './program.js';
import { EX, PER_FACTOR } from './data/exercises.js';
import { bestSet, recentSessions, valueOf } from './history.js';
import { todayKey, nowMs } from './dates.js';

export const TRANSITION_SEC = 5;

function buildLog(plan) {
  if (plan.mode === 'sets') {
    return plan.exercises.map((e) => ({
      ex: e.ex, name: e.name, unit: e.unit, per: e.per, load: e.load || null, sets: [], skipped: null, swaps: [],
      target: { sets: e.sets, reps: e.reps, targets: e.targets, rest: e.rest, tempo: e.tempo },
      lastSets: e.lastSets || null, pain: e.pain, notes: e.notes, suggestEasier: e.suggestEasier,
    }));
  }
  if (plan.mode === 'circuit') {
    return plan.circuit.items.map((it) => ({
      ex: it.ex, name: it.name, unit: it.unit, per: it.per, sets: [], skipped: null, swaps: [],
      target: { amount: it.amount }, pain: it.pain, notes: it.notes,
    }));
  }
  if (plan.mode === 'tests') {
    return plan.tests.map((t) => ({
      ex: t.ex, name: t.label, unit: t.unit, per: null, sets: [], skipped: null, swaps: [],
      target: { timed: t.timed, sec: t.sec, how: t.how }, pain: t.pain,
    }));
  }
  return plan.steps.map((st) => ({ ex: st.ex, name: EX[st.ex].name, unit: st.sec ? 'sec' : 'reps', per: null, sets: [], skipped: null, swaps: [], target: st }));
}

export function createSession(key, opts = {}) {
  const plan = opts.plan || buildWorkout(key, opts);
  return {
    id: uid(), key, createdAt: nowMs(), plan, stage: 'brief', reduced: false, includePain: {},
    startedAt: null, pausedAt: null, pausedMs: 0,
    log: buildLog(plan), units: [], pos: 0, mode: 'ready',
    workStart: null, restEnd: null, restDur: 0, restKind: null, entry: null,
    warm: null, cool: null, finishedAt: null,
  };
}

export const persist = (sess) => saveActive(sess);
export const now = () => nowMs();

// ---------- units ----------
function mainUnits(sess) {
  const p = sess.plan, units = [], st = S.settings;
  if (p.mode === 'sets') {
    sess.log.forEach((e, i) => {
      if (e.skipped) return;
      const sets = sess.reduced ? Math.max(1, e.target.sets - 1) : e.target.sets;
      for (let s = 0; s < sets; s++) units.push({ e: i, s, target: e.target.targets[s] ?? e.target.reps[0], rest: e.target.rest, restKind: s < sets - 1 ? 'set' : 'exercise' });
    });
  } else if (p.mode === 'circuit') {
    const { rounds, restRound } = p.circuit;
    const items = sess.log.map((e, i) => ({ e, i })).filter((x) => !x.e.skipped);
    const roundRest = Math.min(restRound[1], Math.max(restRound[0], st.roundRest || restRound[0]));
    for (let r = 0; r < (sess.reduced ? Math.max(2, rounds - 1) : rounds); r++) {
      items.forEach(({ e, i }, k) => {
        const lastItem = k === items.length - 1;
        units.push({ e: i, s: r, round: r, target: e.target.amount, rest: lastItem ? roundRest : st.transition, restKind: lastItem ? 'round' : 'transition' });
      });
    }
  } else if (p.mode === 'tests') {
    sess.log.forEach((e, i) => { if (!e.skipped) units.push({ e: i, s: 0, target: null, rest: p.rest, restKind: 'test' }); });
  } else {
    sess.log.forEach((e, i) => units.push({ e: i, s: 0, target: e.target.sec ?? e.target.reps, rest: TRANSITION_SEC, restKind: 'transition', routine: true }));
  }
  if (units.length) units[units.length - 1].rest = 0;
  return units;
}

function routineUnits(key) {
  const steps = routineSteps(key);
  return steps.map((st, i) => ({ ...st, i, rest: i < steps.length - 1 ? TRANSITION_SEC : 0 }));
}

export const current = (sess) => sess.units[sess.pos] || null;
export const currentEntry = (sess) => { const u = current(sess); return u ? sess.log[u.e] : null; };

export function progress(sess) {
  const counted = sess.units.filter((u) => !(u.skipped === 'pain'));
  const done = counted.filter((u) => u.done).length;
  return { done, total: counted.length, pct: counted.length ? Math.round((done / counted.length) * 100) : 0 };
}

// ---------- stage control ----------
export function begin(sess, { warmup = true } = {}) {
  sess.startedAt = now();
  // Pain-flagged exercises are skipped unless the user chose to keep them.
  sess.log.forEach((e, i) => { if (e.pain?.stop && !sess.includePain[i]) e.skipped = 'pain'; });
  if (sess.plan.mode === 'routine') { startMain(sess); return; }
  if (warmup && sess.plan.warm && S.settings.warmup !== false) {
    sess.stage = 'warmup';
    sess.warm = { units: routineUnits(sess.plan.warm), pos: 0 };
    sess.mode = 'ready';
  } else startMain(sess);
}

export function startMain(sess) {
  sess.stage = 'main';
  sess.units = mainUnits(sess);
  sess.pos = 0;
  sess.mode = 'ready';
  sess.restEnd = null;
  if (!sess.units.length) finishMain(sess);
}

function finishMain(sess) {
  sess.restEnd = null;
  if (sess.plan.cool && S.settings.cooldown !== false && sess.plan.mode !== 'routine') {
    sess.stage = 'cooldown';
    sess.cool = { units: routineUnits(sess.plan.cool), pos: 0 };
    sess.mode = 'ready';
  } else toSummary(sess);
}

export function toSummary(sess) {
  if (sess.pausedAt) resume(sess);
  sess.stage = 'summary';
  sess.mode = 'done';
  sess.restEnd = null;
  sess.finishedAt = now();
}

// ---------- routine stages (warm-up / cool-down / Sunday protocol) ----------
export const routineOf = (sess) => (sess.stage === 'warmup' ? sess.warm : sess.stage === 'cooldown' ? sess.cool : null);

export function routineStart(sess) {
  sess.mode = 'work';
  sess.workStart = now();
}

export function routineComplete(sess) {
  const r = routineOf(sess);
  const u = r.units[r.pos];
  u.done = true;
  if (r.pos >= r.units.length - 1) return routineExit(sess);
  if (u.rest) { sess.mode = 'rest'; sess.restDur = u.rest; sess.restEnd = now() + u.rest * 1000; sess.restKind = 'transition'; }
  else routineNext(sess);
}

export function routineNext(sess) {
  const r = routineOf(sess);
  if (r.pos >= r.units.length - 1) return routineExit(sess);
  r.pos++;
  sess.mode = 'work';
  sess.workStart = now();
  sess.restEnd = null;
}

export function routineExit(sess) {
  sess.restEnd = null;
  if (sess.stage === 'warmup') startMain(sess);
  else toSummary(sess);
}

// ---------- main stage ----------
export function startSet(sess) {
  sess.mode = 'work';
  sess.workStart = now();
}

export function workElapsed(sess) {
  if (!sess.workStart) return 0;
  const end = sess.pausedAt || now();
  return Math.max(0, (end - sess.workStart) / 1000);
}

const weighted = (e) => EX[e.ex]?.load === 'kg';

export function completeSet(sess) {
  const u = current(sess);
  const e = sess.log[u.e];
  const elapsed = Math.round(workElapsed(sess));
  let value, kg = null;
  if (sess.plan.mode === 'routine') value = u.target;
  else if (e.target.timed === 'down') value = null;
  else if (e.unit === 'sec') value = elapsed;
  else if (u.target && typeof u.target === 'object') {
    value = u.target.reps;
    // Weight: the target, else the weight used on the previous set of this session.
    const prev = [...e.sets].reverse().find((x) => x && x.kg != null);
    kg = u.target.kg ?? prev?.kg ?? null;
  } else value = u.target ?? e.target.targets?.[u.s] ?? 0;
  if (kg == null && weighted(e) && sess.plan.mode === 'sets') {
    const prev = [...e.sets].reverse().find((x) => x && x.kg != null);
    kg = prev?.kg ?? null;
  }
  sess.entry = { value, elapsed, kg };
  sess.mode = 'entry';
}

export function saveSet(sess, value, kg = null) {
  const u = current(sess);
  const e = sess.log[u.e];
  const v = Math.max(0, Math.round(Number(value) || 0));
  const rec = { ex: e.ex, at: now(), target: u.target, range: e.target.reps || null };
  if (e.unit === 'sec' && !e.target.timed) rec.sec = v;
  else if (e.target.timed === 'up') rec.sec = v;
  else rec.reps = v;
  const w = Number(kg);
  if (weighted(e) && kg !== null && kg !== '' && Number.isFinite(w) && w >= 0) rec.kg = Math.round(w * 2) / 2;
  if (sess.plan.mode === 'routine') { rec.sec = u.target; delete rec.reps; }
  e.sets[u.s] = rec;
  u.done = true;
  u.value = v;
  sess.entry = null;
  const next = nextIndex(sess, sess.pos);
  if (next == null) { finishMain(sess); return; }
  if (u.rest > 0 && S.settings.autoRest !== false) {
    sess.mode = 'rest';
    sess.restDur = u.rest;
    sess.restEnd = now() + u.rest * 1000;
    sess.restKind = u.restKind;
    sess.restNext = next;
  } else {
    sess.pos = next;
    sess.mode = 'ready';
  }
}

function nextIndex(sess, from) {
  for (let i = from + 1; i < sess.units.length; i++) if (!sess.units[i].done && !sess.units[i].skipped) return i;
  return null;
}

export function restRemaining(sess) {
  if (!sess.restEnd) return 0;
  const ref = sess.pausedAt || now();
  return Math.max(0, (sess.restEnd - ref) / 1000);
}

export function endRest(sess) {
  sess.restEnd = null;
  sess.restKind = null;
  if (sess.stage === 'warmup' || sess.stage === 'cooldown') return routineNext(sess);
  const next = sess.restNext ?? nextIndex(sess, sess.pos);
  sess.restNext = null;
  if (next == null) return finishMain(sess);
  sess.pos = next;
  sess.mode = sess.plan.mode === 'routine' ? 'work' : 'ready';
  if (sess.mode === 'work') sess.workStart = now();
}

export function adjustRest(sess, delta) {
  if (!sess.restEnd) return;
  sess.restEnd = Math.max(now() + 1000, sess.restEnd + delta * 1000);
  sess.restDur = Math.max(1, sess.restDur + delta);
}

/** Manual rest timer (used when auto rest is off or between attempts). */
export function startRest(sess, sec) {
  sess.mode = 'rest';
  sess.restDur = sec;
  sess.restEnd = now() + sec * 1000;
  sess.restKind = 'manual';
  sess.restNext = current(sess)?.done ? nextIndex(sess, sess.pos) : sess.pos;
}

export function nextExercise(sess) {
  const u = current(sess);
  if (!u) return;
  let i = sess.pos + 1;
  if (sess.plan.mode === 'sets') while (i < sess.units.length && (sess.units[i].e === u.e || sess.units[i].done || sess.units[i].skipped)) i++;
  else while (i < sess.units.length && (sess.units[i].done || sess.units[i].skipped)) i++;
  sess.restEnd = null;
  sess.entry = null;
  if (i >= sess.units.length) return finishMain(sess);
  sess.pos = i;
  sess.mode = 'ready';
}

export function skipExercise(sess, reason = 'skipped') {
  const u = current(sess);
  if (!u) return;
  const e = sess.log[u.e];
  e.skipped = reason;
  for (const x of sess.units) if (x.e === u.e && !x.done) x.skipped = reason;
  sess.entry = null;
  sess.restEnd = null;
  const next = nextIndex(sess, sess.pos - 1);
  if (next == null) return finishMain(sess);
  sess.pos = next;
  sess.mode = 'ready';
}

/** Skip every remaining exercise that loads a body region (after a pain report). */
export function skipRegion(sess, region) {
  const hits = [];
  sess.log.forEach((e, i) => {
    if (e.skipped || !EX[e.ex].regions.includes(region)) return;
    if (sess.units.some((x) => x.e === i && !x.done)) {
      e.skipped = 'pain';
      for (const x of sess.units) if (x.e === i && !x.done) x.skipped = 'pain';
      hits.push(e.name);
    }
  });
  const cur = current(sess);
  if (cur?.skipped) {
    const next = nextIndex(sess, sess.pos - 1);
    if (next == null) finishMain(sess); else { sess.pos = next; sess.mode = 'ready'; sess.restEnd = null; }
  }
  return hits;
}

export function swapExercise(sess, exId) {
  const u = current(sess);
  const e = sess.log[u.e];
  const ex = EX[exId];
  e.swaps.push({ from: e.ex, to: exId, atSet: e.sets.filter(Boolean).length });
  e.ex = exId; e.name = ex.name; e.unit = ex.unit; e.per = ex.per;
  e.pain = null;
  e.load = ex.load || null;
  const range = e.target.reps || [8, 12];
  const last = recentSessions(exId, 1)[0];
  for (const x of sess.units) {
    if (x.e !== u.e || x.done) continue;
    if (sess.plan.mode === 'circuit') continue;
    if (ex.load === 'kg') {
      const ls = last ? (last.sets[x.s] || last.sets[last.sets.length - 1]) : null;
      x.target = { kg: ls?.kg ?? null, reps: range[0] };
      continue;
    }
    const prev = last ? (last.values[x.s] ?? last.values[last.values.length - 1]) : null;
    x.target = prev == null ? range[0] : Math.min(range[1], Math.max(range[0], prev + 1));
  }
  sess.mode = 'ready';
  sess.entry = null;
}

export function pause(sess) {
  if (sess.pausedAt) return;
  sess.pausedAt = now();
}

export function resume(sess) {
  if (!sess.pausedAt) return;
  const d = now() - sess.pausedAt;
  sess.pausedMs += d;
  if (sess.workStart) sess.workStart += d;
  if (sess.restEnd) sess.restEnd += d;
  sess.pausedAt = null;
}

export function elapsed(sess) {
  if (!sess.startedAt) return 0;
  const end = sess.finishedAt || sess.pausedAt || now();
  return Math.max(0, (end - sess.startedAt - sess.pausedMs) / 1000);
}

// ---------- summary ----------
const factor = (per) => PER_FACTOR[per] || 1;

export function summarize(sess) {
  let sets = 0, reps = 0, hold = 0, exercises = 0, volume = 0;
  const prs = [];
  const firsts = [];
  const best = new Map();
  for (const e of sess.log) {
    const done = e.sets.filter(Boolean);
    if (done.length) exercises++;
    for (const st of done) {
      sets++;
      if (st.reps != null) reps += st.reps * factor(EX[st.ex]?.per);
      if (st.sec != null) hold += st.sec * factor(EX[st.ex]?.per);
      if (st.kg != null) volume += st.kg * (st.reps || 0) * (EX[st.ex]?.perHand ? 2 : 1);
      const v = valueOf(st);
      if (v != null) best.set(st.ex, Math.max(best.get(st.ex) ?? 0, v));
    }
  }
  if (sess.plan.mode !== 'routine') {
    for (const [ex, v] of best) {
      if (EX[ex]?.cat.includes('mobility')) continue;
      const prev = bestSet(ex, { excludeId: sess.id });
      const unit = EX[ex].load === 'kg' ? 'kg' : EX[ex].unit;
      if (prev == null) firsts.push({ ex, name: EX[ex].name, value: v, unit });
      else if (v > prev) prs.push({ ex, name: EX[ex].name, value: v, prev, unit });
    }
  }
  const pr = progress(sess);
  return {
    durationSec: Math.round(elapsed(sess)), exercises, sets, reps, hold, volume, prs, firsts,
    completion: pr.total ? pr.done / pr.total : 0, done: pr.done, total: pr.total,
    skipped: sess.log.filter((e) => e.skipped).map((e) => ({ name: e.name, reason: e.skipped })),
  };
}

export async function saveSession(sess, { rating = null, notes = '' } = {}) {
  const sum = summarize(sess);
  const p = sess.plan;
  const rec = {
    id: sess.id, date: sess.key, doneOn: todayKey(), n: p.n, phase: p.phase, session: p.session, title: p.title,
    mode: p.mode, test: p.test, quick: !!p.quick, extra: !!p.extra, place: p.place || null, startedAt: sess.startedAt, finishedAt: sess.finishedAt || now(),
    durationSec: sum.durationSec, completion: Math.round(sum.completion * 100) / 100,
    status: sum.completion >= 0.75 ? 'complete' : 'partial',
    entries: sess.log.map((e) => ({ ex: e.ex, name: e.name, unit: e.unit, per: e.per, target: e.target, sets: e.sets.filter(Boolean), skipped: e.skipped, swaps: e.swaps })),
    totals: { exercises: sum.exercises, sets: sum.sets, reps: sum.reps, hold: sum.hold, volume: Math.round(sum.volume) },
    prs: sum.prs, firsts: sum.firsts, rating, notes, reduced: sess.reduced, deload: p.deload,
  };
  await saveWorkout(rec);
  await saveActive(null);
  return rec;
}

export async function discard() { await saveActive(null); }
