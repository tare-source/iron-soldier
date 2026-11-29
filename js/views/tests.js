// Fitness assessments: baseline, midpoint, final and any extra tests.
import { S } from '../store.js';
import { todayKey, fmt } from '../dates.js';
import { dayInfo, keyForDay, finalKey } from '../campaign.js';
import { ASSESSMENT } from '../program.js';
import { assessments, dayStatus } from '../history.js';
import { EX } from '../data/exercises.js';
import { esc, signed } from '../ui.js';
import { header, panel, empty, startMission, note } from './common.js';

export function testResults() {
  return assessments().map((w) => {
    const vals = {};
    for (const e of w.entries) { const s = e.sets[0]; if (s) vals[e.ex] = s.reps ?? s.sec; }
    return { id: w.id, date: w.date, test: w.test, vals };
  });
}

export default {
  id: 'tests',
  render() {
    const res = testResults();
    const today = todayKey();
    const info = dayInfo(today);
    const label = (t) => (t === 'baseline' ? 'Baseline' : t === 'midpoint' ? 'Midpoint' : t === 'final' ? 'Final' : 'Extra');
    const first = res[0], last = res[res.length - 1];
    const table = res.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Test</th>${res.map((r) => `<th>${label(r.test)}<small>${fmt.short(r.date)}</small></th>`).join('')}${res.length > 1 ? '<th>Change</th>' : ''}</tr></thead><tbody>
      ${ASSESSMENT.tests.map((t) => `<tr><th scope="row">${esc(t.label)}</th>${res.map((r) => `<td>${r.vals[t.ex] ?? '–'}${r.vals[t.ex] != null && t.timed === 'up' ? ' s' : ''}</td>`).join('')}
        ${res.length > 1 ? `<td>${first.vals[t.ex] != null && last.vals[t.ex] != null ? signed(last.vals[t.ex] - first.vals[t.ex], 0) : '–'}</td>` : ''}</tr>`).join('')}
      </tbody></table></div>` : empty('No assessment yet. The baseline is scheduled for day 6.');
    const planned = [[keyForDay(6), 'Baseline'], [keyForDay(90), 'Midpoint'], [finalKey(), 'Final']].filter(([k]) => k);
    const todayIsTraining = info.status === 'active' && info.session !== 'recovery';
    return `<div class="screen">
      ${header('Fitness tests', { back: '#/progress', sub: 'Five maximal tests that show how far you have come.' })}
      ${panel('Results', table)}
      ${panel('Schedule', `<ul class="keydates">${planned.map(([k, l]) => `<li class="${k < today ? 'past' : ''}"><time>${fmt.dayYear(k)}</time><span>${l} assessment, ${dayStatus(k) === 'complete' ? 'done' : k < today ? 'not done' : 'planned'}</span></li>`).join('')}</ul>`)}
      ${panel('The tests', `<ol class="steps">${ASSESSMENT.tests.map((t) => `<li><strong>${esc(t.label)}.</strong> ${esc(t.how)}</li>`).join('')}</ol>
        ${todayIsTraining && dayStatus(today) !== 'complete' ? `<button class="btn ghost" data-act="run">Run the tests today instead of ${esc(info.session === 'assessment' ? 'the planned assessment' : "today's mission")}</button>` : info.session === 'recovery' ? note('info', 'Sunday is a recovery day; run tests on a training day.') : ''}`)}
    </div>`;
  },
  actions: { run: () => startMission(todayKey(), { session: 'assessment' }) },
};
