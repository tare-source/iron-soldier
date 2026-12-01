// One calendar day: the planned mission, logged results, and day actions.
import { S, deleteWorkout, saveActive } from '../store.js';
import { todayKey, fmt, diffDays } from '../dates.js';
import { dayInfo, campaignLength, setDayChoice, setRestDay, setPlaceChoice } from '../campaign.js';
import { buildWorkout, SESSIONS, describeTarget, ROUTINES, fmtRange, perLabel, fmtTarget, fmtSet, TRAINING_SESSIONS } from '../program.js';
import { createSession } from '../workout.js';
import { dayStatus, workoutsOn } from '../history.js';
import { EX } from '../data/exercises.js';
import { esc, icon, num, toast, confirmSheet, openSheet, formData } from '../ui.js';
import { duration } from '../dates.js';
import { header, note, startMission, statusLabel, panel, seg } from './common.js';
import { rerender } from '../router.js';

function recordBlock(w) {
  const rows = (w.entries || []).map((e) => {
    const vals = (e.sets || []).map(fmtSet).join(', ');
    const skip = e.skipped ? `<span class="muted">${vals ? ' Remaining sets skipped' : 'Skipped'} (${esc(e.skipped)})</span>` : '';
    return `<tr><th scope="row">${esc(e.name)}</th><td>${vals}${skip}${!vals && !skip ? '<span class="muted">Not done</span>' : ''}</td></tr>`;
  }).join('');
  return panel(`${w.extra ? 'Extra session' : w.status === 'complete' ? 'Mission accomplished' : 'Partly done'}: ${esc(w.title)}`, `
    <div class="stats4 compact">
      <div class="stat"><span class="stat-label">Duration</span><span class="stat-value">${duration(w.durationSec)}</span></div>
      <div class="stat"><span class="stat-label">Sets</span><span class="stat-value">${w.totals.sets}</span></div>
      <div class="stat"><span class="stat-label">Reps</span><span class="stat-value">${num(w.totals.reps)}</span></div>
      <div class="stat"><span class="stat-label">Completed</span><span class="stat-value">${Math.round(w.completion * 100)}%</span></div>
      ${w.totals.volume ? `<div class="stat"><span class="stat-label">Volume</span><span class="stat-value">${num(w.totals.volume)} kg</span></div>` : ''}
    </div>
    ${w.prs?.length ? `<p><strong>Records:</strong> ${w.prs.map((p) => `${esc(p.name)} ${p.value}${p.unit === 'sec' ? ' s' : p.unit === 'kg' ? ' kg est. 1RM' : ''} (was ${p.prev})`).join(', ')}</p>` : ''}
    <table class="results">${rows}</table>
    ${w.rating ? `<p class="muted">Rating ${w.rating}/5</p>` : ''}${w.notes ? `<p class="quote">${esc(w.notes)}</p>` : ''}
    <div class="btn-row end"><button class="btn link danger" data-act="delete" data-id="${w.id}">${icon('trash')} Delete this record</button></div>`,
  { meta: w.doneOn && w.doneOn !== w.date ? `done ${fmt.short(w.doneOn)}` : '' });
}

function planBlock(w) {
  if (w.mode === 'sets') {
    return `<ol class="brief-list">${w.exercises.map((e) => `<li><div class="bl-main"><a class="bl-name" href="#/ex/${e.ex}">${esc(e.name)}</a><span class="bl-rx">${describeTarget(e)}${e.tempo ? `, tempo ${e.tempo}` : ''}</span></div>
      <div class="bl-sub">Targets ${e.targets.map((t) => fmtTarget(EX[e.ex], t)).join(', ')}${e.lastSets ? `. Last time ${e.lastSets.map(fmtSet).join(', ')}` : ''}. Rest ${e.rest} s.</div>${e.notes.map((n) => `<p class="bl-note ${n.kind}">${esc(n.text)}</p>`).join('')}</li>`).join('')}</ol>`;
  }
  if (w.mode === 'circuit') {
    return `<p>${w.circuit.rounds} rounds, ${w.circuit.restRound[0]}–${w.circuit.restRound[1]} s rest between rounds.</p><ol class="brief-list">${w.circuit.items.map((i) => `<li><div class="bl-main"><a class="bl-name" href="#/ex/${i.ex}">${esc(i.name)}</a><span class="bl-rx">${i.amount}${i.unit === 'sec' ? ' s' : perLabel(EX[i.ex])}</span></div></li>`).join('')}</ol>`;
  }
  if (w.mode === 'tests') return `<ol class="brief-list">${w.tests.map((t) => `<li><div class="bl-main"><span class="bl-name">${esc(t.label)}</span></div><div class="bl-sub">${esc(t.how)}</div></li>`).join('')}</ol>`;
  return `<ol class="brief-list">${w.steps.map((st) => `<li><div class="bl-main"><a class="bl-name" href="#/ex/${st.ex}">${esc(EX[st.ex].name)}</a><span class="bl-rx">${st.sec ? `${st.sec} s` : st.reps}${st.side ? `, ${st.side.toLowerCase()}` : ''}</span></div></li>`).join('')}</ol>`;
}

export default {
  id: 'day',
  render(ctx) {
    const today = todayKey();
    const key = ctx.params[0] === 'today' ? today : ctx.params[0];
    const info = dayInfo(key);
    const L = campaignLength();
    const st = dayStatus(key, today);
    const records = workoutsOn(key).sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
    const title = info.n ? (info.n > L ? 'Final assessment' : `Day ${info.n} of ${L}`) : fmt.day(key);
    if (info.status !== 'active') {
      const msg = info.status === 'before' ? `The campaign starts on ${fmt.full(S.profile.startDate)}.` : info.status === 'paused' ? 'The campaign was paused on this day.' : info.status === 'buffer' ? 'Recovery day before the final assessment.' : 'This day is outside the campaign.';
      return `<div class="screen">${header(fmt.full(key), { back: '#/calendar' })}${note('info', msg)}${records.map(recordBlock).join('')}</div>`;
    }
    const w = buildWorkout(key);
    const meta = SESSIONS[info.session];
    const past = key < today, isToday = key === today, future = key > today;
    const canStart = !future && st !== 'complete';
    const startLabel = isToday ? (info.session === 'recovery' ? 'START RECOVERY PROTOCOL' : "START TODAY'S MISSION") : 'MAKE UP THIS MISSION';
    const actions = [];
    if (canStart) actions.push(`<button class="btn primary xl cmd" data-act="start" data-key="${key}">${S.active?.key === key ? "CONTINUE MISSION" : startLabel}</button>`);
    if (info.session === 'assessment' && !info.final && st !== 'complete') actions.push(`<button class="btn ghost" data-act="swapTest" data-key="${key}">Do the Hell Circuit instead</button>`);
    if (S.campaign.dayChoice[key]) actions.push(`<button class="btn ghost" data-act="unswap" data-key="${key}">Restore the planned session</button>`);
    if (info.session !== 'recovery' && !past && st !== 'complete') {
      actions.push(S.campaign.restDays[key]
        ? `<button class="btn ghost" data-act="unrest" data-key="${key}">Cancel the rest day</button>`
        : `<button class="btn ghost" data-act="rest" data-key="${key}">Take a rest day instead</button>`);
    }
    if (info.session === 'recovery') actions.push('<a class="btn ghost" href="#/recovery">Log recovery and Volk dance</a>');
    return `<div class="screen">
      ${header(`${title}: ${esc(w.title)}`, { back: '#/calendar', sub: `${fmt.full(key)}. Phase ${w.phase}: ${w.phaseName}.` })}
      <div class="badges"><span class="badge status ${st === 'complete' ? 'ok' : st === 'missed' ? 'bad' : ''}">${statusLabel[st]}</span>${info.deload ? '<span class="badge calm">Recovery week</span>' : ''}${info.taper ? '<span class="badge calm">Taper week</span>' : ''}<span class="badge">About ${w.estMin} min</span></div>
      ${TRAINING_SESSIONS.includes(info.session) && st !== 'complete' ? `<div class="place-row"><span class="field-label">Train at</span>${seg('place', [['home', 'Home'], ['gym', 'Gym']], w.place, 'place')}<p class="muted small">${w.place === 'gym' ? 'Gym plan with weights. Change your usual place per weekday in Profile.' : 'Home plan, no gym needed. Change your usual place per weekday in Profile.'}</p></div>` : ''}
      ${S.campaign.restDays[key] ? note('info', `Rest day taken: ${esc(S.campaign.restDays[key])}. It does not break your streak.`) : ''}
      ${past && st === 'missed' ? note('caution', 'Missed. You can make it up now; it will be logged on this day. Skip it if it would mean two hard sessions back to back.') : ''}
      ${future ? note('info', `Planned. Targets are set from your latest results and may change before ${fmt.day(key)}.`) : ''}
      ${records.map(recordBlock).join('')}
      ${panel(meta.focus, (w.notes || []).map((n) => note(n.kind === 'limit' ? 'limit' : 'info', esc(n.text))).join('') + planBlock(w))}
      <div class="day-actions">${actions.join('')}</div>
    </div>`;
  },
  actions: {
    start: (el) => startMission(el.dataset.key),
    async place(el, _e, ctx) {
      const key = ctx.params[0] === 'today' ? todayKey() : ctx.params[0];
      await setPlaceChoice(key, el.value);
      // A mission that has not begun yet is rebuilt with the new plan.
      if (S.active?.key === key && S.active.stage === 'brief') {
        const fresh = createSession(key, { session: S.active.plan.session, place: el.value });
        fresh.id = S.active.id;
        await saveActive(fresh);
      }
      rerender();
    },
    async swapTest(el) { await setDayChoice(el.dataset.key, 'hell'); toast('Switched to the Hell Circuit.'); rerender(); },
    async unswap(el) { await setDayChoice(el.dataset.key, null); rerender(); },
    rest(el) {
      openSheet({
        title: 'Take a rest day',
        body: `<form data-submit="save" class="stack"><p class="muted">Rest days you choose for recovery, illness or travel do not break your streak. For a longer break, pause the campaign in Profile.</p>
          <label class="field"><span>Reason</span><select name="reason"><option>Recovery</option><option>Illness</option><option>Pain or injury</option><option>Travel</option><option>Other</option></select></label>
          <button class="btn primary" type="submit">Take rest day</button></form>`,
        actions: { async save(f, _, api) { await setRestDay(el.dataset.key, formData(f).reason); api.close(); toast('Rest day saved.'); rerender(); } },
      });
    },
    async unrest(el) { await setRestDay(el.dataset.key, null); rerender(); },
    async delete(el) {
      if (!(await confirmSheet({ title: 'Delete this record?', text: 'The workout and its sets will be removed from your history. This cannot be undone.', confirm: 'Delete', danger: true }))) return;
      await deleteWorkout(el.dataset.id);
      toast('Record deleted.');
      rerender();
    },
  },
};
