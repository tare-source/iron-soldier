// Daily orders: five small, checkable tasks per campaign day. Each one is ticked off by what you
// actually log (mission, food, water, check-in, weigh-in), never by tapping a box.
import { S } from './store.js';
import { dayInfo, allDays } from './campaign.js';
import { dayStatus } from './history.js';
import { dayTotals, targets } from './nutrition.js';
import { todayKey, weekday } from './dates.js';
import { XP, addXpSource } from './ranks.js';

/** The orders for one day, each with done: true/false and a link to where you do it. */
export function ordersFor(key, today = todayKey()) {
  const info = dayInfo(key);
  if (info.status !== 'active') return [];
  const wd = weekday(key);
  const rec = S.recovery[key] || {};
  const t = targets();
  const tot = dayTotals(key);
  const st = dayStatus(key, today);
  const out = [];
  if (info.session === 'recovery') {
    out.push({ id: 'mission', text: 'Complete the Sunday recovery protocol', done: st === 'complete', href: `#/mission/${key}` });
  } else if (S.campaign.restDays[key]) {
    out.push({ id: 'mission', text: `Rest day taken (${S.campaign.restDays[key].toLowerCase()}): recover`, done: true, href: `#/mission/${key}` });
  } else {
    out.push({ id: 'mission', text: info.session === 'assessment' ? 'Complete the assessment' : 'Complete today\'s mission', done: st === 'complete', href: `#/mission/${key}` });
  }
  if (t.protein) out.push({ id: 'protein', text: `Eat ${t.protein} g of protein`, done: tot.p >= t.protein * 0.95, href: '#/nutrition', progress: [Math.round(tot.p), t.protein] });
  if (t.water) out.push({ id: 'water', text: `Drink ${(t.water / 1000).toLocaleString('en-GB', { maximumFractionDigits: 1 })} L of water`, done: tot.water >= t.water, href: '#/nutrition', progress: [tot.water, t.water] });
  out.push({ id: 'checkin', text: 'Report sleep, energy and soreness', done: rec.sleep != null || rec.energy != null, href: '#/recovery' });
  if (wd === 1) out.push({ id: 'weigh', text: 'Weigh in', done: S.measurements.some((m) => m.date === key && m.weight), href: '#/progress' });
  else if (wd === 0) out.push({ id: 'volk', text: 'Dance the Volk and log it', done: (rec.dance || 0) > 0, href: '#/recovery' });
  else if (wd === 3 || wd === 5) out.push({ id: 'mobility', text: '10 minutes of mobility or stretching', done: (rec.mobility || 0) >= 10 || S.workouts.some((w) => w.date === key && w.mode === 'routine'), href: '#/recovery' });
  else out.push({ id: 'sleep', text: 'Sleep 7 hours or more (log it in the check-in)', done: (rec.sleep || 0) >= 7, href: '#/recovery' });
  return out;
}

let memo = { sig: null, value: null };

/** Orders done on every campaign day so far: per-day counts and totals. */
export function ordersHistory(today = todayKey()) {
  const sig = JSON.stringify([today, S.workouts.length, S.workouts[S.workouts.length - 1]?.finishedAt, Object.keys(S.nutrition).length, Object.values(S.nutrition).reduce((a, d) => a + (d.items?.length || 0) + (d.water || 0), 0),
    Object.values(S.recovery).map((r) => r.updatedAt || 0).reduce((a, b) => a + b, 0), S.measurements.length, JSON.stringify(S.campaign.restDays), S.targets, S.profile.startWeight]);
  if (memo.sig === sig) return memo.value;
  const days = [];
  let done = 0, full = 0;
  for (const d of allDays()) {
    if (d.status !== 'active' || d.key > today) continue;
    const o = ordersFor(d.key, today);
    const n = o.filter((x) => x.done).length;
    done += n;
    if (o.length && n === o.length) full++;
    days.push({ key: d.key, done: n, total: o.length, ids: o.filter((x) => x.done).map((x) => x.id) });
  }
  memo = { sig, value: { days, done, full } };
  return memo.value;
}

addXpSource((today) => {
  const h = ordersHistory(today);
  return [{ label: 'Daily orders carried out', count: h.done, xp: h.done * XP.order }];
});
