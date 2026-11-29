// Training calendar: month grid of the campaign.
import { todayKey, fmt, addDays, fromKey, toKey, mondayOf, diffDays } from '../dates.js';
import { dayInfo, startKey, finalKey } from '../campaign.js';
import { SESSIONS } from '../program.js';
import { dayStatus } from '../history.js';
import { esc, icon } from '../ui.js';
import { header, statusLabel } from './common.js';

const monthKey = (k) => k.slice(0, 7);
const firstOf = (m) => `${m}-01`;
function shiftMonth(m, d) {
  const dt = fromKey(firstOf(m));
  dt.setMonth(dt.getMonth() + d);
  return toKey(dt).slice(0, 7);
}

export default {
  id: 'calendar',
  render(ctx) {
    const today = todayKey();
    const minM = monthKey(startKey());
    const maxM = monthKey(finalKey() || addDays(startKey(), 182));
    let m = ctx.query.m || monthKey(today);
    if (m < minM) m = minM;
    if (m > maxM) m = maxM;
    const first = firstOf(m);
    const gridStart = mondayOf(first);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const k = addDays(gridStart, i);
      if (i >= 35 && monthKey(k) !== m) break;
      const inMonth = monthKey(k) === m;
      const info = dayInfo(k);
      const st = dayStatus(k, today);
      const meta = info.session ? SESSIONS[info.session] : null;
      const label = `${fmt.full(k)}${info.n ? `, day ${info.n}` : ''}${meta ? `, ${meta.name}` : ''}, ${statusLabel[st] || ''}`;
      cells.push(`<a class="cal-cell ${inMonth ? '' : 'out'} st-${st}${k === today ? ' now' : ''}${info.session === 'recovery' ? ' rec' : ''}" href="#/mission/${k}" aria-label="${esc(label)}">
        <span class="cc-date">${Number(k.slice(8))}</span>
        ${info.n ? `<span class="cc-day">D${info.n}</span>` : ''}
        ${meta && info.status === 'active' ? `<span class="cc-code">${meta.code}</span>` : info.status === 'paused' ? '<span class="cc-code">PA</span>' : ''}
        ${st === 'complete' ? `<span class="cc-mark">${icon('check')}</span>` : ''}
      </a>`);
    }
    const prev = m > minM ? `<a class="icon-btn" href="#/calendar?m=${shiftMonth(m, -1)}" aria-label="Previous month">${icon('left')}</a>` : '<span class="icon-btn disabled" aria-hidden="true"></span>';
    const next = m < maxM ? `<a class="icon-btn" href="#/calendar?m=${shiftMonth(m, 1)}" aria-label="Next month">${icon('right')}</a>` : '<span class="icon-btn disabled" aria-hidden="true"></span>';
    const codes = Object.entries(SESSIONS).map(([, v]) => `<span><b>${v.code}</b> ${v.short}</span>`).join('');
    return `<div class="screen">
      ${header('Training calendar', { back: '#/', sub: `Day 1 is ${fmt.dayYear(startKey())}. Final assessment ${finalKey() ? fmt.dayYear(finalKey()) : ''}.` })}
      <div class="cal-nav">${prev}<h2>${fmt.month(first)}</h2>${next}</div>
      <div class="cal">
        ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span class="cal-wd">${d}</span>`).join('')}
        ${cells.join('')}
      </div>
      <div class="cal-key">${codes}</div>
      <p class="muted small">Tap a day to see its mission, your results, or to make up a missed session.</p>
    </div>`;
  },
};
