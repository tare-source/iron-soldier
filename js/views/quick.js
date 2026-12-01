// Quick mission: pick time, focus and place; the app builds a workout from what you can do there.
import { S } from '../store.js';
import { EX } from '../data/exercises.js';
import { generate, allowedOn, DURATIONS, FOCI, muscleList } from '../quick.js';
import { dayInfo, placeFor } from '../campaign.js';
import { dayStatus, isTraining } from '../history.js';
import { fmtRange, perLabel, fmtTarget, fmtSet, ROUTINES, SESSIONS } from '../program.js';
import { esc, icon } from '../ui.js';
import { header, note, seg, startMission } from './common.js';
import { todayKey } from '../dates.js';
import { rerender } from '../router.js';

let q = null;

function canReplace(key) {
  const info = dayInfo(key);
  const st = dayStatus(key);
  return info.status === 'active' && isTraining(info.session) && st !== 'complete';
}

function preview(plan) {
  if (plan.error) return note('caution', esc(plan.error));
  const list = plan.mode === 'circuit'
    ? `<p class="lead">${plan.circuit.rounds} rounds, ${plan.circuit.restRound[0]}–${plan.circuit.restRound[1]} s rest between rounds.</p><ol class="brief-list">${plan.circuit.items.map((i) => `<li><div class="bl-main"><a class="bl-name" href="#/ex/${i.ex}">${esc(i.name)}</a><span class="bl-rx">${i.unit === 'sec' ? `${i.amount} s` : `${i.amount}${perLabel(EX[i.ex])}`}</span></div></li>`).join('')}</ol>`
    : `<ol class="brief-list">${plan.exercises.map((e) => `<li><div class="bl-main"><a class="bl-name" href="#/ex/${e.ex}">${esc(e.name)}</a><span class="bl-rx">${e.sets} × ${fmtRange(EX[e.ex], e.reps)}${perLabel(EX[e.ex])}</span></div>
        <div class="bl-sub">Targets ${e.targets.map((t) => fmtTarget(EX[e.ex], t)).join(', ')}${e.lastSets ? `. Last time ${e.lastSets.map(fmtSet).join(', ')}` : ''}. Rest ${e.rest} s.</div></li>`).join('')}</ol>`;
  return `${(plan.notes || []).map((n) => note(n.kind === 'limit' ? 'limit' : 'info', esc(n.text))).join('')}
    ${plan.warm ? `<p class="muted small">Warm-up first: ${esc(ROUTINES[plan.warm].name.toLowerCase())}.${plan.cool ? ` Cool-down after: ${esc(ROUTINES[plan.cool].name.toLowerCase())}.` : ''}</p>` : '<p class="muted small">No separate warm-up in this time. Start each exercise with an easy first set.</p>'}
    ${list}
    <p class="muted small">About ${plan.estMin} minutes.</p>`;
}

export default {
  id: 'quick',
  render() {
    const today = todayKey();
    if (!allowedOn(today)) {
      return `<div class="screen">${header('Quick mission', { back: '#/' })}
        ${note('info', 'Sunday is your recovery day, so no workout is generated today. Mobility, stretching and your Volk dance keep the week balanced.', ' <a href="#/recovery">Stretching routines</a>')}</div>`;
    }
    const replaceOk = canReplace(today);
    if (!q) q = { minutes: 30, focus: 'full', place: placeFor(today), seed: 1, mode: replaceOk ? 'replace' : 'extra' };
    if (!replaceOk) q.mode = 'extra';
    const plan = generate({ ...q, key: today, replace: q.mode === 'replace' });
    const info = dayInfo(today);
    return `<div class="screen">
      ${header('Quick mission', { back: '#/', sub: 'Short on time or away from your usual place? Pick what you have and the app builds the workout.' })}
      <form class="quick-form" onsubmit="return false">
        <div class="field"><span class="field-label">Time</span>${seg('minutes', DURATIONS.map((m) => [m, `${m} min`]), q.minutes, 'set')}</div>
        <div class="field"><span class="field-label">Focus</span>${seg('focus', FOCI.map(([id, name]) => [id, name]), q.focus, 'set')}</div>
        <div class="field"><span class="field-label">Place</span>${seg('place', [['home', 'Home'], ['gym', 'Gym']], q.place, 'set')}</div>
        ${replaceOk ? `<div class="field"><span class="field-label">Counts as</span>${seg('mode', [['replace', "Today's mission"], ['extra', 'Extra session']], q.mode, 'set')}</div>
          <p class="muted small">${q.mode === 'replace' ? `It replaces today's ${esc(SESSIONS[info.session]?.name || 'planned')} mission and counts for your streak.` : 'Extra session: today\'s mission stays open.'}</p>`
          : '<p class="muted small">Logged as an extra session. It does not replace a campaign mission.</p>'}
      </form>
      <section class="panel"><div class="panel-head"><h2>${esc(FOCI.find((f) => f[0] === q.focus)[1])}, ${q.minutes} minutes</h2><div class="panel-meta">${esc(muscleList(q.focus).join(', '))}</div></div>
        ${preview(plan)}
        <div class="btn-row"><button class="btn ghost" data-act="shuffle">${icon('swap')} Other exercises</button></div>
      </section>
      ${plan.error ? '' : '<div class="brief-go"><button class="btn primary xl cmd" data-act="go">START QUICK MISSION</button></div>'}
    </div>`;
  },
  actions: {
    set(el) {
      const v = el.name === 'minutes' ? Number(el.value) : el.value;
      q = { ...q, [el.name]: v };
      rerender();
    },
    shuffle() { q = { ...q, seed: q.seed + 1 }; rerender(); },
    async go() {
      const today = todayKey();
      const plan = generate({ ...q, key: today, replace: q.mode === 'replace' && canReplace(today) });
      if (plan.error) return;
      await startMission(today, { plan });
    },
  },
};
