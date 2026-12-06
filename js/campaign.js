// The 180-day campaign calendar: day numbers, phases, recovery weeks, assessments and pauses.
import { S, DEFAULTS, saveCampaign, saveProfile, saveActive, saveService, clearLogs } from './store.js';
import { addDays, diffDays, weekday, todayKey } from './dates.js';

export const PHASES = [
  {
    n: 1, name: 'Foundation', from: 1, to: 28,
    goals: ['Establish proper technique', 'Develop consistency', 'Build basic muscular endurance', 'Learn every exercise', 'Record baseline performance'],
    method: 'The programme as you set it: moderate rep ranges, full rest, no training to failure. The baseline assessment replaces the first Hell Circuit.',
  },
  {
    n: 2, name: 'Intensification', from: 29, to: 63,
    goals: ['Increase repetitions gradually', 'Improve exercise execution', 'Introduce harder variations where appropriate', 'Increase training volume cautiously'],
    method: 'Extra sets on key exercises, higher rep ranges, decline push-ups and single-leg bridges once you qualify. Week 9 is a recovery week.',
  },
  {
    n: 3, name: 'Muscle Development', from: 64, to: 91,
    goals: ['Focus on muscle-building stimulus', 'Introduce slower repetitions', 'Introduce unilateral exercises', 'Improve training quality and consistency'],
    method: 'Tempo 3-1-1 on the main lifts (3 s lowering, 1 s pause, 1 s up), archer push-ups and Cossack squats. Midpoint assessment on day 90.',
  },
  {
    n: 4, name: 'Special Forces', from: 92, to: 119,
    goals: ['Increase muscular endurance', 'Introduce more demanding military circuits', 'Improve overall physical performance'],
    method: 'Higher reps with shorter rest, bear crawls, commando planks and a seven-station Hell Circuit. Week 17 is a recovery week.',
  },
  {
    n: 5, name: 'Iron Discipline', from: 120, to: 154,
    goals: ['Introduce advanced bodyweight variations', 'Continue progressive overload', 'Improve strength and muscular development'],
    method: 'Pseudo-planche and archer push-ups, elevated pike push-ups, skater squats and V-ups, each unlocked only when you qualify. Week 22 is a recovery week.',
  },
  {
    n: 6, name: 'Final Campaign', from: 155, to: 180,
    goals: ['Consolidate improvements', 'Compare initial and current performance', 'Complete final transformation measurements', 'Generate the transformation report'],
    method: 'Hold the strength you built at manageable volume, taper in week 26 and finish with the final assessment the day after day 180.',
  },
];

export const DELOAD_WEEKS = [9, 17, 22];
export const TAPER_WEEK = 26;
export const ASSESS_WEEKS = { 1: 'baseline', 13: 'midpoint' };
export const SESSION_BY_WEEKDAY = { 1: 'chest', 2: 'back', 3: 'legs', 4: 'commando', 5: 'war', 6: 'hell', 0: 'recovery' };

export const phaseOf = (n) => PHASES.find((p) => n >= p.from && n <= p.to) || (n > 180 ? PHASES[5] : PHASES[0]);

let memo = { sig: null };

function build() {
  const p = S.profile, c = S.campaign, today = todayKey();
  const sig = JSON.stringify([p.startDate, p.length, c.pauses, c.extraDeload, c.dayChoice, today]);
  if (memo.sig === sig) return memo;
  const length = p.length || 180;
  if (!p.startDate) {
    memo = { sig, days: {}, byN: [], finalKey: null, endKey: null, length, startKey: null };
    return memo;
  }
  const pauses = c.pauses.map((x) => ({ from: x.from, to: x.to ?? today }));
  const paused = (k) => pauses.some((x) => k >= x.from && k <= x.to);
  const days = {};
  const byN = [];
  let key = p.startDate, n = 0, guard = 0, finalKey = null;
  while (guard++ < 1200) {
    if (paused(key)) { days[key] = { key, status: 'paused', session: null }; key = addDays(key, 1); continue; }
    if (n < length) {
      n++;
      const week = Math.ceil(n / 7);
      const wd = weekday(key);
      let session = SESSION_BY_WEEKDAY[wd];
      let test = null;
      if (wd === 6 && ASSESS_WEEKS[week]) { session = 'assessment'; test = ASSESS_WEEKS[week]; }
      if (c.dayChoice[key]) session = c.dayChoice[key];
      days[key] = {
        key, n, week, phase: phaseOf(n), session, test, status: 'active',
        deload: DELOAD_WEEKS.includes(week) || c.extraDeload.includes(week),
        taper: week === TAPER_WEEK,
      };
      byN[n] = key;
      key = addDays(key, 1);
      continue;
    }
    // Final assessment the day after day 180 (moved off a Sunday so Sunday stays a recovery day).
    if (weekday(key) === 0) { days[key] = { key, status: 'buffer', session: 'recovery' }; key = addDays(key, 1); continue; }
    days[key] = { key, n: length + 1, week: Math.ceil((length + 1) / 7), phase: PHASES[5], session: c.dayChoice[key] || 'assessment', test: 'final', final: true, status: 'active' };
    finalKey = key;
    break;
  }
  memo = { sig, days, byN, finalKey, endKey: byN[length], length, startKey: p.startDate };
  return memo;
}

export function schedule() { return build(); }

/** Everything the app needs to know about one calendar day. */
export function dayInfo(key) {
  const m = build();
  if (m.days[key]) return m.days[key];
  if (!m.startKey) return { key, status: 'unset', session: null };
  if (key < m.startKey) return { key, status: 'before', daysToStart: diffDays(key, m.startKey), session: null };
  return { key, status: 'after', session: null };
}

export const keyForDay = (n) => build().byN[n];
export const endKey = () => build().endKey;
export const finalKey = () => build().finalKey;
export const startKey = () => S.profile.startDate;
export const campaignLength = () => S.profile.length || 180;

/** Every campaign day in order, including paused and buffer days. */
export function allDays() {
  const m = build();
  return Object.values(m.days).sort((a, b) => (a.key < b.key ? -1 : 1));
}

export const isPausedNow = () => S.campaign.pauses.some((x) => x.to == null);

export function pausedDayCount() {
  return allDays().filter((d) => d.status === 'paused').length;
}

export async function pauseCampaign(fromKey = todayKey()) {
  const c = structuredClone(S.campaign);
  if (c.pauses.some((x) => x.to == null)) return;
  c.pauses.push({ from: fromKey, to: null });
  await saveCampaign(c);
}

export async function resumeCampaign() {
  const c = structuredClone(S.campaign);
  const today = todayKey();
  const open = c.pauses.find((x) => x.to == null);
  if (!open) return;
  if (open.from >= today) c.pauses = c.pauses.filter((x) => x !== open);
  else open.to = addDays(today, -1);
  await saveCampaign(c);
}

export async function setDayChoice(key, session) {
  const c = structuredClone(S.campaign);
  if (session) c.dayChoice[key] = session; else delete c.dayChoice[key];
  await saveCampaign(c);
}

export async function toggleExtraDeload(week) {
  const c = structuredClone(S.campaign);
  c.extraDeload = c.extraDeload.includes(week) ? c.extraDeload.filter((w) => w !== week) : [...c.extraDeload, week];
  await saveCampaign(c);
}

/** Where you train on a day: the day's own choice, else your weekday default, else your usual place. */
export function placeFor(key) {
  const c = S.campaign.placeChoice || {};
  if (c[key]) return c[key];
  const wd = weekday(key);
  return (S.profile.placeByDay || {})[wd] || S.profile.place || 'home';
}

export async function setPlaceChoice(key, place) {
  const c = structuredClone(S.campaign);
  c.placeChoice = { ...(c.placeChoice || {}) };
  const def = (S.profile.placeByDay || {})[weekday(key)] || S.profile.place || 'home';
  if (!place || place === def) delete c.placeChoice[key]; else c.placeChoice[key] = place;
  await saveCampaign(c);
}

/** Last training day and final assessment for a given day 1. */
export function plannedDates(start, length = S.profile.length || 180) {
  let fin = addDays(start, length);
  if (weekday(fin) === 0) fin = addDays(fin, 1);
  return { lastKey: addDays(start, length - 1), finalKey: fin };
}

/** True when nothing has been trained since day 1, so day 1 can simply move. */
export function nothingLoggedSinceStart() {
  const start = S.profile.startDate;
  return !!start && !S.workouts.some((w) => w.date >= start && w.mode !== 'routine');
}

/**
 * Start the campaign again from a new day 1 (a Monday). Pauses, swapped days, rest days and the
 * current unfinished mission are reset. With `clear`, logged workouts, check-ins, food and pain
 * reports are deleted too; measurements, photos, custom foods and settings always stay.
 */
export async function restartCampaign(newStart, { clear = false } = {}) {
  if (clear) await clearLogs();
  await saveActive(null);
  await saveCampaign(structuredClone(DEFAULTS.campaign));
  await saveService({ ...S.service, rankSeen: 1, medalsSeen: clear ? [] : (S.service?.medalsSeen || []) });
  await saveProfile({ ...S.profile, startDate: newStart });
}

export async function setRestDay(key, reason) {
  const c = structuredClone(S.campaign);
  if (reason) c.restDays[key] = reason; else delete c.restDays[key];
  await saveCampaign(c);
}
