// Recovery and health: check-in, pain reports, stretching routines and rest-day management.
import { S, savePain, deletePain, uid } from '../store.js';
import { todayKey, fmt, diffDays, weekday } from '../dates.js';
import { dayInfo, toggleExtraDeload, setRestDay, campaignLength } from '../campaign.js';
import { ROUTINES, routineMinutes, activePain } from '../program.js';
import { readiness, checkIn, deloadSuggestion, PAIN_KINDS, painAdvice } from '../recovery.js';
import { REGIONS, EX } from '../data/exercises.js';
import { getDay, targets } from '../nutrition.js';
import { esc, icon, num, bar, toast, formData, numOrNull, confirmSheet } from '../ui.js';
import { header, panel, note, scale, startMission } from './common.js';
import { rerender } from '../router.js';

const SORE_AREAS = ['Chest', 'Shoulders', 'Arms', 'Back', 'Core', 'Legs', 'Glutes'];

export default {
  id: 'recovery',
  render() {
    const today = todayKey();
    const info = dayInfo(today);
    const rec = S.recovery[today] || {};
    const r = readiness(S.recovery[today]);
    const pains = S.pain;
    const active = activePain();
    const sugg = deloadSuggestion(today);
    const water = getDay(today).water || 0;
    const t = targets();
    const isSunday = weekday(today) === 0;
    const week = info.week;
    const extra = week && S.campaign.extraDeload.includes(week);
    return `<div class="screen">
      ${header('Recovery', { sub: 'Muscle grows between sessions. Sleep, food and rest days are part of the programme.' })}
      ${r ? `<div class="ready ready-${r.level} big"><strong>Readiness today: ${r.label}.</strong> ${r.advice}</div>` : ''}
      ${sugg && !info.deload ? note('caution', `${sugg} A lighter week now protects the next month of training.`) : ''}

      ${panel('Daily check-in', `<form data-submit="save" class="stack">
        <div class="grid2">
          <label class="field"><span>Sleep (hours)</span><input type="number" name="sleep" min="0" max="16" step="0.5" inputmode="decimal" value="${rec.sleep ?? ''}"></label>
          <div class="field"><span>Sleep quality</span>${scale('sleepQ', rec.sleepQ, ['Poor', 'Fair', 'OK', 'Good', 'Great'])}</div>
        </div>
        <div class="field"><span>Energy level</span>${scale('energy', rec.energy, ['1 Drained', '2', '3', '4', '5 Sharp'])}</div>
        <div class="field"><span>Muscle soreness</span>${scale('soreness', rec.soreness, ['1 None', '2', '3', '4', '5 Severe'])}</div>
        <fieldset class="field"><legend>Sore areas</legend><div class="chips">${SORE_AREAS.map((a) => `<label class="chip check"><input type="checkbox" name="sore_${a}"${(rec.soreAreas || []).includes(a) ? ' checked' : ''}><span>${a}</span></label>`).join('')}</div></fieldset>
        <div class="grid2">
          <label class="field"><span>Bosnian Volk dance (minutes)</span><input type="number" name="dance" min="0" max="600" step="5" value="${rec.dance ?? ''}"></label>
          <label class="field"><span>Stretching or mobility (minutes)</span><input type="number" name="mobility" min="0" max="300" step="5" value="${rec.mobility ?? ''}"></label>
        </div>
        <label class="field"><span>Notes</span><textarea name="notes" rows="2">${esc(rec.notes || '')}</textarea></label>
        <button class="btn primary" type="submit">Save check-in</button></form>
        <p class="muted small">Hydration today: ${num(water / 1000, 2)} of ${num(t.water / 1000, 1)} L. <a href="#/nutrition">Log water</a></p>`, { meta: fmt.day(today) })}

      ${panel('Pain and injuries', `
        ${active.length ? `<ul class="pain-list">${active.map((p) => { const a = painAdvice(p); return `<li class="${a.level}"><div><strong>${esc(REGIONS[p.region])}</strong>, ${p.severity}/10, ${esc(PAIN_KINDS.find((k) => k[0] === p.kind)?.[1].toLowerCase() || '')}<small>${fmt.short(p.date)}${p.exercise ? `, during ${esc(EX[p.exercise]?.name.toLowerCase() || '')}` : ''}${p.note ? `. ${esc(p.note)}` : ''}</small><small>${esc(a.title)}.</small></div>
          <button class="btn ghost sm" data-act="resolve" data-id="${p.id}">${icon('check')} Resolved</button></li>`; }).join('')}</ul>
          <p class="muted small">While a report is open, exercises that load that area are flagged in every briefing, and skipped by default when the pain is sharp, in a joint, or 4/10 or more.</p>` : '<p class="muted">No open reports.</p>'}
        <form data-submit="addPain" class="stack pain-form">
          <div class="grid2"><label class="field"><span>Area</span><select name="region">${Object.entries(REGIONS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
          <label class="field"><span>Severity (1–10)</span><input type="number" name="severity" min="1" max="10" value="3" required></label></div>
          <fieldset class="field"><legend>Type</legend><div class="chips">${PAIN_KINDS.map(([k, l], i) => `<label class="chip check"><input type="radio" name="kind" value="${k}"${i === 0 ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>
          <label class="field"><span>Note</span><input name="note" maxlength="200"></label>
          <button class="btn ghost" type="submit">${icon('alert')} Report pain</button></form>
        ${pains.filter((p) => p.resolved).length ? `<details><summary>Resolved reports (${pains.filter((p) => p.resolved).length})</summary><ul class="pain-list">${pains.filter((p) => p.resolved).map((p) => `<li><div>${esc(REGIONS[p.region])}, ${p.severity}/10<small>${fmt.short(p.date)}</small></div><button class="icon-btn" data-act="delPain" data-id="${p.id}" aria-label="Delete report">${icon('trash')}</button></li>`).join('')}</ul></details>` : ''}`)}

      ${panel('Stretching routines', `<ul class="routine-list">
        ${['sunday', 'upper_release', 'lower_release'].map((k) => `<li><div><strong>${esc(ROUTINES[k].name)}</strong><small>${ROUTINES[k].steps.length} exercises, about ${routineMinutes(k)} min</small></div><button class="btn ghost sm" data-act="routine" data-k="${k}">${icon('play')} Start</button></li>`).join('')}
      </ul><p class="muted small">Guided with timers. A stretching routine on a training day does not replace that day's mission.</p>`)}

      ${panel('Rest days', `
        <p>${isSunday ? 'Today is Sunday: recovery, mobility, stretching and your Volk dance. No hard training is ever scheduled on Sundays.' : 'Sunday is your weekly recovery day. No hard training is ever scheduled on Sundays.'}</p>
        ${info.status === 'active' && info.session !== 'recovery' ? (S.campaign.restDays[today]
          ? `<p>Today is marked as a rest day (${esc(S.campaign.restDays[today])}).</p><button class="btn ghost sm" data-act="unrest">Cancel rest day</button>`
          : `<button class="btn ghost sm" data-act="rest">Take an extra rest day today</button>`) : ''}
        ${info.status === 'active' && week && week <= Math.ceil(campaignLength() / 7) ? `<div class="sep"></div>
          ${info.deload && !extra ? `<p>Campaign week ${week} is a planned recovery week.</p>` : `<label class="switch"><input type="checkbox" data-change="deload"${extra ? ' checked' : ''}><span class="track"></span><span class="switch-label">Make campaign week ${week} a recovery week (one set fewer, reps at the bottom of the range)</span></label>`}` : ''}
        <p class="muted small">Planned recovery weeks: 9, 17 and 22, plus a taper in week 26.</p>`)}
    </div>`;
  },
  actions: {
    async save(form) {
      const d = formData(form);
      await checkIn(todayKey(), {
        sleep: numOrNull(d.sleep), sleepQ: numOrNull(d.sleepQ), energy: numOrNull(d.energy), soreness: numOrNull(d.soreness),
        soreAreas: SORE_AREAS.filter((a) => d[`sore_${a}`]), dance: numOrNull(d.dance), mobility: numOrNull(d.mobility), notes: d.notes,
        recoveryDone: weekday(todayKey()) === 0 && ((numOrNull(d.dance) || 0) > 0 || (numOrNull(d.mobility) || 0) >= 10) ? true : S.recovery[todayKey()]?.recoveryDone || false,
      });
      toast('Check-in saved.');
      rerender();
    },
    async addPain(form) {
      const d = formData(form);
      const p = { id: uid(), date: todayKey(), region: d.region, severity: Math.max(1, Math.min(10, Number(d.severity) || 1)), kind: d.kind, note: d.note, resolved: false, createdAt: Date.now() };
      await savePain(p);
      const a = painAdvice(p);
      toast(`${a.title}. ${a.text}`, { kind: a.level === 'stop' ? 'error' : 'info', ms: 9000 });
      rerender();
    },
    async resolve(el) {
      const p = S.pain.find((x) => x.id === el.dataset.id);
      await savePain({ ...p, resolved: true, resolvedOn: todayKey() });
      toast('Marked as resolved. Return gradually: start with easier variations.');
      rerender();
    },
    async delPain(el) {
      if (!(await confirmSheet({ title: 'Delete report?', text: 'The resolved report will be removed.', confirm: 'Delete', danger: true }))) return;
      await deletePain(el.dataset.id); rerender();
    },
    routine: (el) => startMission(todayKey(), { routine: el.dataset.k }),
    async rest() { await setRestDay(todayKey(), 'Recovery'); toast('Rest day saved. It does not break your streak.'); rerender(); },
    async unrest() { await setRestDay(todayKey(), null); rerender(); },
    async deload() { await toggleExtraDeload(dayInfo(todayKey()).week); toast('Recovery week updated.'); rerender(); },
  },
};
