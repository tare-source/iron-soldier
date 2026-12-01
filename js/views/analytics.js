// Performance analytics over the whole campaign.
import { S } from '../store.js';
import { todayKey, fmt, diffDays, addDays } from '../dates.js';
import { allDays, PHASES, campaignLength, startKey } from '../campaign.js';
import { dayStatus, isTraining, strengthSummary, exerciseTimeline } from '../history.js';
import { dayTotals, targets } from '../nutrition.js';
import { EX } from '../data/exercises.js';
import { chart } from '../charts.js';
import { esc, num, signed, pct } from '../ui.js';
import { header, panel, empty, seg } from './common.js';
import { metricChart } from './progress.js';
import { rerender } from '../router.js';

let exPick = null;
const ticks = () => PHASES.map((p) => ({ x: p.from, label: p.from === 1 ? 'Day 1' : String(p.from) })).concat([{ x: 180, label: '180' }]);

function completion() {
  const today = todayKey();
  const weeks = new Map(), months = new Map();
  for (const d of allDays()) {
    if (d.status !== 'active' || !isTraining(d.session) || !d.n || d.n > campaignLength()) continue;
    const wk = Math.ceil(d.n / 7);
    const mo = d.key.slice(0, 7);
    for (const [map, k] of [[weeks, wk], [months, mo]]) {
      if (!map.has(k)) map.set(k, { done: 0, due: 0, planned: 0 });
      const r = map.get(k);
      r.planned++;
      if (d.key <= today) {
        const st = dayStatus(d.key, today);
        if (d.key < today || st === 'complete') r.due++;
        if (st === 'complete') r.done++;
      }
    }
  }
  return { weeks, months };
}

export default {
  id: 'analytics',
  render() {
    const today = todayKey();
    const start = startKey();
    const L = campaignLength();
    const { weeks, months } = completion();
    const weekBars = [...weeks].map(([w, r]) => ({ label: String(w), value: r.done, max: r.planned, title: `Week ${w}: ${r.done} of ${r.planned} sessions` }));
    const monthBars = [...months].map(([m, r]) => ({ label: fmt.monthShort(`${m}-01`), value: r.done, max: r.planned, title: `${fmt.month(`${m}-01`)}: ${r.done} of ${r.planned}` }));
    const totalDue = [...weeks.values()].reduce((a, r) => a + r.due, 0);
    const totalDone = [...weeks.values()].reduce((a, r) => a + r.done, 0);

    const strength = strengthSummary();
    const keyEx = strength.filter((s) => s.sessions >= 1);
    if (!exPick || !keyEx.some((s) => s.id === exPick)) exPick = keyEx[0]?.id || null;
    const tl = exPick ? exerciseTimeline(exPick) : [];

    // Nutrition consistency: per campaign week, days logged and days with protein target hit.
    const t = targets();
    const nutBars = [];
    const proteinPts = [], kcalPts = [];
    for (let w = 1; w <= Math.ceil(L / 7); w++) {
      const wkStart = addDays(start, (w - 1) * 7);
      if (wkStart > today) break;
      let logged = 0, hit = 0;
      for (let i = 0; i < 7; i++) {
        const k = addDays(wkStart, i);
        if (k > today) break;
        const d = S.nutrition[k];
        if (d?.items?.length) {
          logged++;
          const tot = dayTotals(k);
          if (t.protein && tot.p >= t.protein * 0.9) hit++;
          proteinPts.push({ x: diffDays(start, k) + 1, y: Math.round(tot.p), title: `${fmt.short(k)}: ${Math.round(tot.p)} g protein` });
          kcalPts.push({ x: diffDays(start, k) + 1, y: Math.round(tot.kcal), title: `${fmt.short(k)}: ${Math.round(tot.kcal)} kcal` });
        }
      }
      nutBars.push({ label: String(w), value: hit, max: 7, title: `Week ${w}: protein target on ${hit} of ${logged} logged days` });
    }
    const recPts = { sleep: [], energy: [], soreness: [] };
    for (const r of Object.values(S.recovery)) {
      const x = diffDays(start, r.date) + 1;
      if (r.sleep != null) recPts.sleep.push({ x, y: r.sleep, title: `${fmt.short(r.date)}: ${r.sleep} h` });
      if (r.energy != null) recPts.energy.push({ x, y: r.energy, title: `${fmt.short(r.date)}: energy ${r.energy}` });
      if (r.soreness != null) recPts.soreness.push({ x, y: r.soreness, title: `${fmt.short(r.date)}: soreness ${r.soreness}` });
    }
    const marker = diffDays(start, today) + 1;
    const xr = { xMin: 1, xMax: L + 1, xTicks: ticks(), marker };

    return `<div class="screen">
      ${header('Analytics', { back: '#/progress', sub: 'Everything here is calculated from what you have logged.' })}
      <div class="stats4">
        <div class="stat"><span class="stat-label">Sessions completed</span><span class="stat-value">${totalDone}</span><span class="stat-sub">of ${totalDue} due so far</span></div>
        <div class="stat"><span class="stat-label">Completion rate</span><span class="stat-value">${totalDue ? `${pct(totalDone, totalDue)}%` : '–'}</span></div>
        <div class="stat"><span class="stat-label">Workouts logged</span><span class="stat-value">${S.workouts.length}</span></div>
        <div class="stat"><span class="stat-label">Reps logged</span><span class="stat-value">${num(S.workouts.reduce((a, w) => a + (w.totals?.reps || 0), 0))}</span></div>
      </div>
      ${panel('Weekly workout completion', chart({ type: 'bars', label: 'Training sessions completed per campaign week', height: 150, bars: weekBars, max: 6 }), { meta: 'campaign weeks 1–26' })}
      ${panel('Monthly workout completion', chart({ type: 'bars', label: 'Training sessions completed per month', height: 150, bars: monthBars }))}
      ${panel('Strength improvements', keyEx.length ? `
        <div class="table-wrap"><table class="data"><thead><tr><th>Exercise</th><th>First</th><th>Best</th><th>Latest</th><th>Change</th></tr></thead><tbody>
        ${keyEx.map((s) => `<tr><th scope="row"><a href="#/ex/${s.id}">${esc(s.name)}</a><small>${s.sessions} sessions${s.unit === 'kg' ? ', est. 1RM kg' : ''}</small></th><td>${s.first.best}</td><td><strong>${s.best}</strong></td><td>${s.latest.best}</td><td>${signed(Math.round((s.best - s.first.best) * 10) / 10, s.unit === 'kg' ? 1 : 0)}${s.unit === 'sec' ? ' s' : s.unit === 'kg' ? ' kg' : ''}</td></tr>`).join('')}
        </tbody></table></div><p class="muted small">Best single set per session, reps (or seconds for holds), per side where an exercise is one-sided.</p>` : empty('Complete a workout to see strength data.'))}
      ${keyEx.length ? panel('Repetition records', `${`<label class="field"><span>Exercise</span><select data-change="ex">${keyEx.map((s) => `<option value="${s.id}"${s.id === exPick ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`}
        ${chart({ label: `${EX[exPick]?.name}: ${EX[exPick]?.load === 'kg' ? 'estimated one-rep max (kg)' : 'best set'} per session`, height: 180, ...xr, series: [{ points: tl.map((r) => ({ x: diffDays(start, r.date) + 1, y: r.best, title: `${fmt.short(r.date)}: ${r.best}` })) }] })}`) : ''}
      ${panel('Bodyweight history', metricChart('weight'))}
      ${panel('Waist measurements', metricChart('waist'))}
      ${panel('Nutrition consistency', `${chart({ type: 'bars', label: 'Days per week the protein target was reached', height: 140, bars: nutBars, max: 7 })}
        <p class="muted small">Bars: days per week you reached at least 90% of the protein target (${t.protein} g).</p>
        ${chart({ label: 'Daily protein', height: 160, ...xr, target: t.protein, series: [{ points: proteinPts }], empty: 'No meals logged yet.' })}
        ${t.kcal ? chart({ label: 'Daily energy', height: 160, ...xr, target: t.kcal, series: [{ points: kcalPts, cls: 2 }], empty: 'No meals logged yet.' }) : ''}`)}
      ${panel('Recovery trends', `${chart({ label: 'Sleep hours', height: 150, ...xr, target: 7.5, series: [{ points: recPts.sleep, cls: 3 }], empty: 'No sleep logged yet.' })}
        ${chart({ label: 'Energy and soreness', height: 150, ...xr, yMin: 1, yMax: 5, series: [{ points: recPts.energy, cls: 1 }, { points: recPts.soreness, cls: 4 }], empty: 'No check-ins yet.' })}
        <p class="legend-inline"><span class="sw s1"></span>Energy <span class="sw s4"></span>Soreness (1–5)</p>`)}
    </div>`;
  },
  actions: { ex(el) { exPick = el.value; rerender(); } },
};
