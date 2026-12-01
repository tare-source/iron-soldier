// Transformation report: printable comparison of start and now.
import { S, getPhoto } from '../store.js';
import { todayKey, fmt, diffDays } from '../dates.js';
import { campaignLength, dayInfo, finalKey, keyForDay } from '../campaign.js';
import { missionCounts, strengthSummary, streak } from '../history.js';
import { ASSESSMENT } from '../program.js';
import { nutritionStreak, targets } from '../nutrition.js';
import { esc, num, signed, icon } from '../ui.js';
import { header, panel } from './common.js';
import { METRICS, metricChart } from './progress.js';
import { testResults } from './tests.js';
import { isNative } from '../native.js';

const urls = [];

export default {
  id: 'report',
  render() {
    const today = todayKey();
    const L = campaignLength();
    const info = dayInfo(today);
    const final = finalKey() && today >= finalKey();
    const c = missionCounts(today);
    const ms = S.measurements;
    const firstOf = (k) => (k === 'weight' ? (ms.find((m) => m.weight)?.weight ?? S.profile.startWeight) : ms.find((m) => m[k] != null)?.[k]);
    const lastOf = (k) => [...ms].reverse().find((m) => m[k] != null)?.[k];
    const strength = strengthSummary().slice(0, 12);
    const tests = testResults();
    const t0 = tests[0], t1 = tests[tests.length - 1];
    const totals = S.workouts.reduce((a, w) => ({ reps: a.reps + (w.totals?.reps || 0), sets: a.sets + (w.totals?.sets || 0), sec: a.sec + (w.durationSec || 0) }), { reps: 0, sets: 0, sec: 0 });
    const nut = nutritionStreak(Math.max(1, Math.min(L, diffDays(S.profile.startDate, today) + 1)), today);
    const photosFront = S.photoMeta.filter((p) => p.pose === 'front');
    const pA = photosFront[0], pB = photosFront[photosFront.length - 1];
    return `<div class="screen report">
      ${header(final ? 'Transformation report' : 'Interim transformation report', { back: '#/progress', sub: `${S.profile.name ? `${esc(S.profile.name)}. ` : ''}Operation Iron Soldier, ${fmt.dayYear(keyForDay(1))} to ${fmt.dayYear(finalKey())}. Generated ${fmt.dayYear(today)}${info.n && info.n <= L ? `, day ${info.n} of ${L}` : ''}.`,
        right: isNative() ? '' : `<button class="btn ghost sm noprint" data-act="print">${icon('report')} Print or save as PDF</button>` })}
      <div class="stats4">
        <div class="stat"><span class="stat-label">Missions completed</span><span class="stat-value">${c.completed}</span></div>
        <div class="stat"><span class="stat-label">Training sessions</span><span class="stat-value">${c.training}</span><span class="stat-sub">of ${c.trainingDue} due</span></div>
        <div class="stat"><span class="stat-label">Total reps</span><span class="stat-value">${num(totals.reps)}</span><span class="stat-sub">${num(totals.sets)} sets</span></div>
        <div class="stat"><span class="stat-label">Training time</span><span class="stat-value">${num(totals.sec / 3600, 1)} h</span><span class="stat-sub">current streak ${streak(today)}</span></div>
      </div>
      ${panel('Body', `<div class="table-wrap"><table class="data"><thead><tr><th></th><th>Start</th><th>Now</th><th>Change</th></tr></thead><tbody>
        ${METRICS.map(([k, l, u]) => { const a = firstOf(k), b = lastOf(k); return `<tr><th scope="row">${l}</th><td>${a != null ? `${num(a, 1)} ${u}` : '–'}</td><td>${b != null ? `${num(b, 1)} ${u}` : '–'}</td><td>${a != null && b != null ? `${signed(b - a, 1)} ${u}` : '–'}</td></tr>`; }).join('')}
        </tbody></table></div>${metricChart('weight', 170)}${metricChart('waist', 170)}`)}
      ${panel('Fitness tests', tests.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Test</th><th>${fmt.short(t0.date)}</th>${tests.length > 1 ? `<th>${fmt.short(t1.date)}</th><th>Change</th>` : ''}</tr></thead><tbody>
        ${ASSESSMENT.tests.map((t) => `<tr><th scope="row">${esc(t.label)}</th><td>${t0.vals[t.ex] ?? '–'}</td>${tests.length > 1 ? `<td>${t1.vals[t.ex] ?? '–'}</td><td>${t0.vals[t.ex] != null && t1.vals[t.ex] != null ? signed(t1.vals[t.ex] - t0.vals[t.ex], 0) : '–'}</td>` : ''}</tr>`).join('')}
        </tbody></table></div>` : '<p class="muted">No assessment recorded yet.</p>')}
      ${panel('Strength', strength.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Exercise</th><th>First</th><th>Best</th><th>Change</th></tr></thead><tbody>${strength.map((s) => `<tr><th scope="row">${esc(s.name)}</th><td>${s.first.best}${s.unit === 'kg' ? ' kg' : ''}</td><td>${s.best}${s.unit === 'kg' ? ' kg' : ''}</td><td>${signed(Math.round((s.best - s.first.best) * 10) / 10, s.unit === 'kg' ? 1 : 0)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No workouts logged yet.</p>')}
      ${panel('Nutrition and recovery', `<p>${nut.logged} of ${nut.days} days logged; protein target (${targets().protein} g) reached on ${nut.protein} days.</p>
        <p>${Object.keys(S.recovery).length} recovery check-ins, ${S.pain.length} pain reports (${S.pain.filter((p) => !p.resolved).length} open).</p>`)}
      ${pA && pB && pA.id !== pB.id ? panel('Before and after', `<div class="cmp-side"><figure><img data-photo="${pA.id}" alt="Front photo, ${fmt.short(pA.date)}"><figcaption>${fmt.shortYear(pA.date)}</figcaption></figure><figure><img data-photo="${pB.id}" alt="Front photo, ${fmt.short(pB.date)}"><figcaption>${fmt.shortYear(pB.date)}</figcaption></figure></div>`) : ''}
    </div>`;
  },
  async mount(root) {
    for (const img of root.querySelectorAll('img[data-photo]')) {
      const rec = await getPhoto(img.dataset.photo);
      if (rec?.blob) { const u = URL.createObjectURL(rec.blob); urls.push(u); img.src = u; }
    }
    return () => { while (urls.length) URL.revokeObjectURL(urls.pop()); };
  },
  actions: { print: () => window.print() },
};
