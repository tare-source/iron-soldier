// Six-month campaign overview.
import { S } from '../store.js';
import { todayKey, fmt } from '../dates.js';
import { PHASES, DELOAD_WEEKS, TAPER_WEEK, keyForDay, finalKey, endKey, dayInfo, allDays, isPausedNow, campaignLength } from '../campaign.js';
import { dayStatus, isTraining } from '../history.js';
import { esc, bar, icon } from '../ui.js';
import { header, panel, note } from './common.js';

export default {
  id: 'campaign',
  render() {
    const today = todayKey();
    const info = dayInfo(today);
    const L = campaignLength();
    const days = allDays().filter((d) => d.status === 'active' && d.n <= L);
    const phases = PHASES.map((p) => {
      const inPhase = days.filter((d) => d.n >= p.from && d.n <= p.to && isTraining(d.session));
      const done = inPhase.filter((d) => dayStatus(d.key, today) === 'complete').length;
      const from = keyForDay(p.from), to = keyForDay(p.to);
      const state = info.status === 'active' && info.phase?.n === p.n ? 'current' : to && to < today ? 'past' : 'next';
      return `<li class="phase ${state}">
        <div class="ph-head"><span class="ph-n">${p.n}</span><div><h3>${p.name}</h3><p class="muted small">Days ${p.from}–${p.to}${from ? `, ${fmt.short(from)} to ${fmt.short(to)}` : ''}</p></div>
          <span class="badge${state === 'current' ? ' status' : ''}">${state === 'current' ? 'Current' : state === 'past' ? 'Completed' : 'Upcoming'}</span></div>
        <div class="ph-prog"><span>${done} of ${inPhase.length} training sessions</span>${bar(done, inPhase.length || 1)}</div>
        <ul class="ticks">${p.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
        <p class="muted">${esc(p.method)}</p></li>`;
    }).join('');
    const kd = [
      [keyForDay(1), 'Day 1: IRON CHEST. The campaign begins.'],
      [keyForDay(6), 'Day 6: baseline assessment (replaces the first Hell Circuit).'],
      ...DELOAD_WEEKS.map((w) => [keyForDay((w - 1) * 7 + 1), `Week ${w}: planned recovery week.`]),
      [keyForDay(90), 'Day 90: midpoint assessment.'],
      [keyForDay((TAPER_WEEK - 1) * 7 + 1), `Week ${TAPER_WEEK}: taper before the final assessment.`],
      [endKey(), `Day ${L}: last training day.`],
      [finalKey(), 'Final assessment, measurements and photos. Transformation report.'],
    ].filter(([k]) => k).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const pauses = S.campaign.pauses;
    return `<div class="screen">
      ${header('Six-month campaign', { back: '#/', sub: `${fmt.dayYear(keyForDay(1))} to ${fmt.dayYear(finalKey())}. Six phases, each building on actual performance.` })}
      ${isPausedNow() ? note('caution', 'The campaign is paused. Dates below move back by the paused days.', ' <a href="#/profile">Resume</a>') : ''}
      <ol class="phases">${phases}</ol>
      ${panel('Key dates', `<ul class="keydates">${kd.map(([k, t]) => `<li class="${k < today ? 'past' : ''}"><time>${fmt.dayYear(k)}</time><span>${esc(t)}</span></li>`).join('')}</ul>`)}
      ${panel('Progression rules', `<ul class="ticks">
        <li>Each set's target is your last result plus one rep (or five seconds), never beyond the top of the range.</li>
        <li>Harder variations unlock only after you hit their target on the easier one.</li>
        <li>Two sessions below the range in a row and the app suggests the easier variation.</li>
        <li>Stop each set one or two reps before failure; assessments are the only maximal efforts.</li>
        <li>Recovery weeks 9, 17 and 22, a taper in week 26, and Sundays always free of hard training.</li>
        <li>Low readiness or pain reduces or skips work instead of pushing through it.</li></ul>`)}
      ${pauses.length ? panel('Pauses', `<ul class="keydates">${pauses.map((p) => `<li><time>${fmt.short(p.from)}</time><span>${p.to ? `to ${fmt.short(p.to)}` : 'ongoing'}</span></li>`).join('')}</ul>`) : ''}
      <p><a class="btn ghost" href="#/report">${icon('report')} Transformation report</a></p>
    </div>`;
  },
};
