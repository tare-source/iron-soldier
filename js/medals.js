// Medals and the "past self" comparison. Medals are worked out from your history each time, with the
// date you first met the condition, so they can never be awarded for something you did not log.
import { S } from './store.js';
import { allDays, PHASES, keyForDay, finalKey, campaignLength } from './campaign.js';
import { dayStatus, isTraining, exerciseTimeline, strengthSummary } from './history.js';
import { dayTotals, targets } from './nutrition.js';
import { ordersHistory } from './orders.js';
import { weightOn } from './ranks.js';
import { EX, e1rm } from './data/exercises.js';
import { todayKey, addDays } from './dates.js';

// Ribbon colours: olive drab, khaki, brick, steel, gold, black, bone, red, blue, green.
const C = { od: '#55612a', kh: '#b5a66b', br: '#9e3f2c', st: '#7c97a3', au: '#d8b04f', bk: '#141614', bn: '#e6e4da', rd: '#b3362b', bl: '#2f5d8a', gr: '#3f7d4a' };

export const MEDALS = [
  { id: 'first', name: 'First Mission', group: 'Service', text: 'Complete your first mission.', ribbon: [C.od, C.bn, C.od] },
  { id: 'week1', name: 'Week One', group: 'Service', text: 'Complete every training session of campaign week 1.', ribbon: [C.kh, C.od, C.kh] },
  { id: 'fullweek', name: 'Iron Week', group: 'Service', text: 'Complete all six training sessions in any campaign week.', ribbon: [C.bk, C.st, C.bk, C.st, C.bk] },
  { id: 'missions25', name: '25 Missions', group: 'Service', text: 'Complete 25 missions.', need: 25, ribbon: [C.od, C.au, C.od] },
  { id: 'missions50', name: '50 Missions', group: 'Service', text: 'Complete 50 missions.', need: 50, ribbon: [C.od, C.au, C.bk, C.au, C.od] },
  { id: 'missions100', name: '100 Missions', group: 'Service', text: 'Complete 100 missions.', need: 100, ribbon: [C.au, C.od, C.au, C.od, C.au] },
  { id: 'streak7', name: 'Seven Straight', group: 'Discipline', text: 'Reach a streak of 7 days.', need: 7, ribbon: [C.bl, C.bn, C.bl] },
  { id: 'streak14', name: 'Fortnight', group: 'Discipline', text: 'Reach a streak of 14 days.', need: 14, ribbon: [C.bl, C.bn, C.bl, C.bn, C.bl] },
  { id: 'streak30', name: 'Thirty Days', group: 'Discipline', text: 'Reach a streak of 30 days.', need: 30, ribbon: [C.bl, C.au, C.bl] },
  { id: 'streak60', name: 'Sixty Days', group: 'Discipline', text: 'Reach a streak of 60 days.', need: 60, ribbon: [C.bk, C.bl, C.au, C.bl, C.bk] },
  { id: 'orders', name: 'Orders Carried Out', group: 'Discipline', text: 'Carry out every daily order in one day.', ribbon: [C.gr, C.bn, C.gr] },
  { id: 'orders7', name: 'Model Soldier', group: 'Discipline', text: 'Carry out every daily order on 7 days in a row.', need: 7, ribbon: [C.gr, C.au, C.gr, C.au, C.gr] },
  { id: 'protein7', name: 'Fuel Discipline', group: 'Discipline', text: 'Hit your protein target 7 days in a row.', need: 7, ribbon: [C.br, C.kh, C.br] },
  { id: 'water7', name: 'Hydrated', group: 'Discipline', text: 'Hit your water target 7 days in a row.', need: 7, ribbon: [C.st, C.bn, C.st] },
  { id: 'sunday4', name: 'Sunday Ritual', group: 'Discipline', text: 'Complete the Sunday recovery protocol 4 times.', need: 4, ribbon: [C.kh, C.bl, C.kh] },
  { id: 'volk4', name: 'Volk Dancer', group: 'Discipline', text: 'Log your Volk dance on 4 Sundays.', need: 4, ribbon: [C.rd, C.bn, C.bl, C.bn, C.rd] },
  { id: 'weigh8', name: 'Measured', group: 'Discipline', text: 'Weigh in on 8 different days.', need: 8, ribbon: [C.bn, C.od, C.bn] },
  { id: 'hell1', name: 'Hell Survivor', group: 'Combat', text: 'Complete a Hell Circuit.', ribbon: [C.br, C.bk, C.br] },
  { id: 'hell10', name: 'Ten Hells', group: 'Combat', text: 'Complete 10 Hell Circuits.', need: 10, ribbon: [C.bk, C.br, C.au, C.br, C.bk] },
  { id: 'pr1', name: 'Record Breaker', group: 'Strength', text: 'Set your first personal record.', ribbon: [C.au, C.bk, C.au] },
  { id: 'pr25', name: '25 Records', group: 'Strength', text: 'Set 25 personal records.', need: 25, ribbon: [C.au, C.br, C.au, C.br, C.au] },
  { id: 'reps10k', name: '10,000 Reps', group: 'Strength', text: 'Log 10,000 reps in total.', need: 10000, ribbon: [C.st, C.od, C.st] },
  { id: 'vol10t', name: '10 Tonnes', group: 'Strength', text: 'Lift 10,000 kg in total (weight × reps).', need: 10000, ribbon: [C.st, C.bk, C.st] },
  { id: 'vol100t', name: '100 Tonnes', group: 'Strength', text: 'Lift 100,000 kg in total.', need: 100000, ribbon: [C.bk, C.st, C.au, C.st, C.bk] },
  { id: 'push50', name: 'Fifty Push-ups', group: 'Strength', text: '50 push-ups in one set.', need: 50, ribbon: [C.od, C.bk, C.bn, C.bk, C.od] },
  { id: 'pull1', name: 'First Pull-up', group: 'Strength', text: 'One full pull-up or chin-up.', need: 1, ribbon: [C.gr, C.bk, C.gr] },
  { id: 'pull10', name: 'Ten Pull-ups', group: 'Strength', text: '10 pull-ups in one set.', need: 10, ribbon: [C.gr, C.au, C.bk, C.au, C.gr] },
  { id: 'bwbench', name: 'Bodyweight Bench', group: 'Strength', text: 'Bench press your bodyweight (estimated one-rep max).', ribbon: [C.br, C.au, C.br] },
  { id: 'baseline', name: 'Baseline Set', group: 'Campaign', text: 'Complete the baseline assessment.', ribbon: [C.kh, C.bk, C.kh] },
  { id: 'midpoint', name: 'Halfway', group: 'Campaign', text: 'Complete the midpoint assessment.', ribbon: [C.kh, C.au, C.kh] },
  ...PHASES.map((p, i) => ({ id: `phase${p.n}`, name: p.name, group: 'Campaign', text: `Finish phase ${p.n} with at least 80% of its training sessions done.`, phase: p, ribbon: [C.od, [C.kh, C.st, C.br, C.bk, C.au, C.bn][i], C.od] })),
  { id: 'final', name: 'Iron Soldier', group: 'Campaign', text: 'Complete the final assessment with at least 80% of all training sessions done.', ribbon: [C.au, C.bk, C.br, C.bk, C.au] },
];
export const MEDAL = Object.fromEntries(MEDALS.map((m) => [m.id, m]));

let memo = { sig: null, value: null };

/** { [id]: { earned: dateKey | null, cur, need } } */
export function medalState(today = todayKey()) {
  const last = S.workouts[S.workouts.length - 1];
  const oh = ordersHistory(today);
  const sig = JSON.stringify([today, S.workouts.length, last?.id, last?.finishedAt, oh.done, oh.full, S.measurements.length, Object.keys(S.recovery).length, JSON.stringify(S.campaign)]);
  if (memo.sig === sig) return memo.value;
  const out = {};
  const award = (id, key, cur = null) => { if (!out[id]) out[id] = { earned: key, cur, need: MEDAL[id].need ?? null }; };
  const prog = (id, cur) => { if (!out[id]) out[id] = { earned: null, cur, need: MEDAL[id].need ?? null }; };
  const t = targets();

  // Day by day through the campaign so far.
  let missions = 0, hell = 0, sundays = 0, volk = 0, streak = 0, bestStreak = 0, prot = 0, water = 0, ordRun = 0;
  let bestProt = 0, bestWater = 0, bestOrd = 0;
  const weekDone = new Map();
  const ordersByKey = new Map(oh.days.map((d) => [d.key, d]));
  const week1Need = allDays().filter((x) => x.status === 'active' && x.week === 1 && isTraining(x.session)).length || 6;
  for (const d of allDays()) {
    if (d.key > today) break;
    if (d.status !== 'active') continue;
    const st = dayStatus(d.key, today);
    if (st === 'complete') {
      streak++;
      if (d.session === 'recovery') { sundays++; if (sundays === 4) award('sunday4', d.key); }
      else if (isTraining(d.session)) {
        missions++;
        weekDone.set(d.week, (weekDone.get(d.week) || 0) + 1);
        if (missions === 1) award('first', d.key);
        for (const n of [25, 50, 100]) if (missions === n) award(`missions${n}`, d.key);
        if (d.session === 'hell') { hell++; if (hell === 1) award('hell1', d.key); if (hell === 10) award('hell10', d.key); }
        if (d.test === 'baseline' && d.session === 'assessment') award('baseline', d.key);
        if (d.test === 'midpoint' && d.session === 'assessment') award('midpoint', d.key);
        if (weekDone.get(d.week) >= 6) award('fullweek', d.key);
        if (d.week === 1 && weekDone.get(1) >= week1Need) award('week1', d.key);
      }
    } else if (!(st === 'today' || st === 'rest' || st === 'rest-taken')) streak = 0;
    bestStreak = Math.max(bestStreak, streak);
    for (const n of [7, 14, 30, 60]) if (streak >= n) award(`streak${n}`, d.key);
    const rec = S.recovery[d.key];
    if (d.session === 'recovery' && (rec?.dance || 0) > 0) { volk++; if (volk === 4) award('volk4', d.key); }
    const tot = dayTotals(d.key);
    prot = t.protein && tot.p >= t.protein * 0.95 ? prot + 1 : (d.key === today ? prot : 0);
    water = t.water && tot.water >= t.water ? water + 1 : (d.key === today ? water : 0);
    bestProt = Math.max(bestProt, prot); bestWater = Math.max(bestWater, water);
    if (prot >= 7) award('protein7', d.key);
    if (water >= 7) award('water7', d.key);
    const od = ordersByKey.get(d.key);
    const full = od && od.total && od.done === od.total;
    if (full) award('orders', d.key);
    ordRun = full ? ordRun + 1 : (d.key === today ? ordRun : 0);
    bestOrd = Math.max(bestOrd, ordRun);
    if (ordRun >= 7) award('orders7', d.key);
  }
  prog('first', missions); prog('week1', weekDone.get(1) || 0); prog('fullweek', Math.max(0, ...weekDone.values()));
  for (const n of [25, 50, 100]) prog(`missions${n}`, missions);
  for (const n of [7, 14, 30, 60]) prog(`streak${n}`, bestStreak);
  prog('hell1', hell); prog('hell10', hell); prog('sunday4', sundays); prog('volk4', volk);
  prog('protein7', bestProt); prog('water7', bestWater); prog('orders', bestOrd ? 1 : 0); prog('orders7', bestOrd);

  // Weigh-ins.
  const weighDays = [...new Set(S.measurements.filter((m) => m.weight).map((m) => m.date))].sort();
  if (weighDays.length >= 8) award('weigh8', weighDays[7]); else prog('weigh8', weighDays.length);

  // Workout-level records, in date order.
  let prs = 0, reps = 0, vol = 0, push = 0, pull = 0;
  const ws = [...S.workouts].filter((w) => w.status !== 'discarded').sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.finishedAt || 0) - (b.finishedAt || 0)));
  for (const w of ws) {
    prs += w.prs?.length || 0;
    reps += w.totals?.reps || 0;
    vol += w.totals?.volume || 0;
    if (prs >= 1) award('pr1', w.date);
    if (prs >= 25) award('pr25', w.date);
    if (reps >= 10000) award('reps10k', w.date);
    if (vol >= 10000) award('vol10t', w.date);
    if (vol >= 100000) award('vol100t', w.date);
    const bw = weightOn(w.date);
    for (const e of w.entries || []) {
      for (const s of e.sets || []) {
        const id = s.ex || e.ex;
        if (/pushup$/.test(id) && !['knee_pushup', 'incline_pushup', 'wall_pushup'].includes(id) && s.reps) { push = Math.max(push, s.reps); if (push >= 50) award('push50', w.date); }
        if ((id === 'pullup' || id === 'chinup') && s.reps) { pull = Math.max(pull, s.reps); if (pull >= 1) award('pull1', w.date); if (pull >= 10) award('pull10', w.date); }
        if ((id === 'bench_press') && s.kg && s.reps && bw && e1rm(s.kg, Math.min(s.reps, 15)) >= bw) award('bwbench', w.date);
      }
    }
  }
  prog('pr1', prs); prog('pr25', prs); prog('reps10k', reps); prog('vol10t', Math.round(vol)); prog('vol100t', Math.round(vol));
  prog('push50', push); prog('pull1', pull); prog('pull10', pull); prog('bwbench', 0);
  prog('baseline', 0); prog('midpoint', 0);

  // Phases and the whole campaign.
  const dayList = allDays().filter((d) => d.status === 'active');
  for (const p of PHASES) {
    const lastKey = keyForDay(Math.min(p.to, campaignLength()));
    const tr = dayList.filter((d) => d.n >= p.from && d.n <= p.to && isTraining(d.session));
    const done = tr.filter((d) => dayStatus(d.key, today) === 'complete').length;
    if (lastKey && lastKey < today && tr.length && done / tr.length >= 0.8) award(`phase${p.n}`, lastKey);
    else prog(`phase${p.n}`, tr.length ? Math.round((done / tr.length) * 100) : 0);
  }
  const fk = finalKey();
  if (fk && fk <= today && dayStatus(fk, today) === 'complete') {
    const tr = dayList.filter((d) => isTraining(d.session) && d.key <= fk);
    if (tr.filter((d) => dayStatus(d.key, today) === 'complete').length / tr.length >= 0.8) award('final', fk);
  }
  prog('final', 0);
  memo = { sig, value: out };
  return out;
}

export const earnedMedals = (today = todayKey()) => {
  const st = medalState(today);
  return MEDALS.filter((m) => st[m.id]?.earned).sort((a, b) => (st[a.id].earned < st[b.id].earned ? -1 : 1));
};

let ribSeq = 0;
/** A ribbon bar for one medal, with a light fabric sheen. Unearned ribbons are drawn as an outline. */
export function ribbon(m, earned, { w = 44, h = 14 } = {}) {
  const n = m.ribbon.length;
  const sw = w / n;
  if (!earned) return `<svg class="ribbon locked" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="2.5" fill="none"/></svg>`;
  const id = `rib${++ribSeq}`;
  return `<svg class="ribbon" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
    <clipPath id="${id}c"><rect width="${w}" height="${h}" rx="2.5"/></clipPath></defs>
    <g clip-path="url(#${id}c)">${m.ribbon.map((c, i) => `<rect x="${(i * sw).toFixed(2)}" y="0" width="${(sw + 0.3).toFixed(2)}" height="${h}" fill="${c}"/>`).join('')}<rect width="${w}" height="${h}" fill="url(#${id})"/></g>
    <rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="2.5" fill="none" stroke="#000" stroke-opacity=".45"/></svg>`;
}

// ---------- past self ----------
/** Best value per exercise up to a date, and now; plus weight and waist then and now. */
export function pastSelf(today = todayKey(), back = 28) {
  const start = S.profile.startDate;
  if (!start) return null;
  let refKey = addDays(today, -back);
  let label = `${back / 7} weeks ago`;
  if (refKey < start) { refKey = null; label = 'your first session'; }
  const rows = [];
  for (const s of strengthSummary()) {
    const tl = exerciseTimeline(s.id);
    const before = refKey ? tl.filter((r) => r.date <= refKey) : tl.slice(0, 1);
    if (!before.length) continue;
    const then = Math.max(...before.map((r) => r.best));
    const now = Math.max(...tl.filter((r) => r.date <= today).map((r) => r.best));
    if (!refKey && tl.length < 2) continue;
    rows.push({ id: s.id, name: s.name, unit: s.unit, then, now, diff: Math.round((now - then) * 10) / 10 });
  }
  rows.sort((a, b) => (b.then ? b.diff / b.then : 0) - (a.then ? a.diff / a.then : 0));
  const m = S.measurements;
  const at = (key, f) => { let v = null; for (const x of m) { if (key && x.date > key) break; if (x[f] != null) v = x[f]; } return v; };
  const firstOf = (f) => m.find((x) => x[f] != null)?.[f] ?? null;
  const body = {
    weight: { then: refKey ? (at(refKey, 'weight') ?? S.profile.startWeight) : S.profile.startWeight, now: at(today, 'weight') ?? S.profile.startWeight },
    waist: { then: refKey ? at(refKey, 'waist') : firstOf('waist'), now: at(today, 'waist') },
  };
  return { label, refKey, rows, body };
}

/** Your best for one exercise as it was `back` days ago (or at your first session), for the mission report. */
export function pastBest(exId, today = todayKey(), back = 28) {
  const tl = exerciseTimeline(exId);
  if (!tl.length) return null;
  const ref = addDays(today, -back);
  const start = S.profile.startDate;
  if (start && ref >= start) {
    const before = tl.filter((r) => r.date <= ref);
    return before.length ? { value: Math.max(...before.map((r) => r.best)), label: `${back / 7} weeks ago` } : null;
  }
  return tl[0].date < today ? { value: tl[0].best, label: 'first session' } : null;
}
