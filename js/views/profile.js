// Profile, equipment, training settings, campaign controls, install, storage and backups.
import { S, saveProfile, saveSettings, wipeAll } from '../store.js';
import { todayKey, fmt, addDays, diffDays, isKey, nextMonday, weekday } from '../dates.js';
import { isPausedNow, pauseCampaign, resumeCampaign, endKey, finalKey, pausedDayCount, campaignLength, dayInfo, restartCampaign, nothingLoggedSinceStart } from '../campaign.js';
import { datesLine } from './more.js';
import { keyForm } from './nutrition.js';
import { saveAi, looksLikeKey } from '../foodphoto.js';
import { EQUIPMENT } from '../data/exercises.js';
import { SESSIONS } from '../program.js';
import { SESSION_BY_WEEKDAY } from '../campaign.js';
import { estimateMaintenance } from '../nutrition.js';
import { exportBackup, readBackup, restoreBackup } from '../backup.js';
import { installState, promptInstall, storageStatus, requestPersist } from '../pwa.js';
import { reschedule } from '../notifications.js';
import { esc, icon, num, toast, formData, numOrNull, confirmSheet, openSheet, download, canSpeak } from '../ui.js';
import { header, panel, note, toggle, seg } from './common.js';
import { rerender } from '../router.js';

let storage = null;

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function placeSummary(p) {
  const byDay = [1, 2, 3, 4, 5, 6].map((wd) => (p.placeByDay || {})[wd] || p.place || 'home');
  const gym = byDay.filter((x) => x === 'gym').length;
  if (!gym) return 'home, bodyweight';
  if (gym === 6) return 'gym';
  return `gym ${gym} day${gym > 1 ? 's' : ''}, home ${6 - gym} day${6 - gym > 1 ? 's' : ''}`;
}

const mb = (b) => (b == null ? '–' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${(b / 1e6).toFixed(1)} MB`);

export default {
  id: 'profile',
  render() {
    const p = S.profile, st = S.settings;
    const today = todayKey();
    const started = !!p.startDate && today >= p.startDate;
    const est = estimateMaintenance();
    const paused = isPausedNow();
    const inst = installState();
    const pausedDays = pausedDayCount();
    return `<div class="screen">
      ${header('Profile', { back: '#/more', sub: 'Your personal mission profile. Everything is stored on this device.' })}

      ${panel('Mission profile', `<form data-submit="saveProfile" class="stack">
        <div class="grid2">
          <label class="field"><span>Name (optional)</span><input name="name" value="${esc(p.name)}" maxlength="40" autocomplete="off"></label>
          <label class="field"><span>Starting weight (kg)</span><input name="startWeight" type="number" step="0.1" min="40" max="250" value="${p.startWeight ?? ''}" required></label>
          <label class="field"><span>Height (cm)</span><input name="height" type="number" min="120" max="230" value="${p.height ?? ''}" required></label>
          <label class="field"><span>Age</span><input name="age" type="number" min="14" max="90" value="${p.age ?? ''}" placeholder="Needed for calories"></label>
        </div>
        <div class="field"><span>Sex (for the calorie formula)</span>${seg('sex', [['male', 'Male'], ['female', 'Female']], p.sex || '')}</div>
        <label class="field"><span>Daily activity outside training</span><select name="activity">
          ${[[1.4, 'Mostly sitting'], [1.55, 'On my feet part of the day'], [1.7, 'Physical job']].map(([v, l]) => `<option value="${v}"${Number(p.activity) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Campaign start (a Monday)</span><input name="startDate" type="date" value="${p.startDate ?? ''}"${started ? ' disabled' : ''}></label>
        ${started ? '<p class="muted small">Day 1 is set. To begin again from a new Monday, use Start again under Campaign below.</p>' : ''}
        <dl class="ledger small">
          <div><dt>Duration</dt><dd>${campaignLength()} days</dd></div><div><dt>Training</dt><dd>Monday to Saturday, ${placeSummary(p)}</dd></div>
          <div><dt>Recovery</dt><dd>Sunday</dd></div><div><dt>Day 180</dt><dd>${fmt.dayYear(endKey())}</dd></div>
          <div><dt>Final assessment</dt><dd>${fmt.dayYear(finalKey())}</dd></div>${est ? `<div><dt>Estimated maintenance</dt><dd>${num(est.tdee)} kcal</dd></div>` : ''}
        </dl>
        <button class="btn primary" type="submit">Save profile</button></form>`)}

      ${panel('Home or gym', `<p class="muted">Each training day has a home plan (bodyweight) and a gym plan (barbells, dumbbells, cables, machines). Both focus on lats, triceps, shoulders and biceps and still train the rest of the body. You can also switch on the day itself.</p>
        <div class="field"><span class="field-label">Usual place</span>${seg('place', [['home', 'Home'], ['gym', 'Gym']], p.place || 'home', 'usualPlace')}</div>
        <table class="place-week"><tbody>${[1, 2, 3, 4, 5, 6].map((wd) => `<tr><th scope="row">${WEEKDAY[wd]}<small>${esc(SESSIONS[SESSION_BY_WEEKDAY[wd]].name)}</small></th><td>${seg(`pd_${wd}`, [['', 'Usual'], ['home', 'Home'], ['gym', 'Gym']], (p.placeByDay || {})[wd] || '', 'dayPlace')}</td></tr>`).join('')}
          <tr><th scope="row">Sunday<small>Recovery</small></th><td class="muted small">Always recovery at home</td></tr></tbody></table>`)}

      ${panel('Equipment', `<p class="muted">The home plan needs no equipment. If you buy any of these later, matching exercises are added to your back and arm days and appear in the library.</p>
        <div class="stack">${Object.entries(EQUIPMENT).map(([k, l]) => toggle(`eq_${k}`, p.equipment[k], l, 'equip', `data-k="${k}"`)).join('')}</div>`)}

      ${panel('Training settings', `<form data-submit="saveSettings" class="stack">
        <div class="grid2">
          <label class="field"><span>Default rest (s)</span><input name="restDefault" type="number" min="15" max="300" step="5" value="${st.restDefault}"></label>
          <label class="field"><span>Rest between circuit rounds (s)</span><input name="roundRest" type="number" min="60" max="180" step="5" value="${st.roundRest}"></label>
          <label class="field"><span>Transition between stations (s)</span><input name="transition" type="number" min="0" max="60" step="5" value="${st.transition}"></label>
          <label class="field"><span>Rest between tests (s)</span><input name="testRest" type="number" min="60" max="600" step="30" value="${st.testRest}"></label>
        </div>
        ${toggle('autoRest', st.autoRest, 'Start the rest timer automatically after each set')}
        ${toggle('sound', st.sound, 'Sound when a timer ends')}
        ${toggle('vibrate', st.vibrate, 'Vibrate when a timer ends')}
        ${toggle('keepAwake', st.keepAwake, 'Keep the screen on during workouts')}
        ${canSpeak() ? toggle('voice', st.voice, 'Voice cues: read out the next set when a rest ends') : ''}
        ${toggle('warmup', st.warmup, 'Include the warm-up by default')}
        ${toggle('cooldown', st.cooldown, 'Include the cool-down by default')}
        <p class="muted small">Exercise rest times come from the plan; edit them per exercise in <a href="#/plan">Training plan</a>.</p>
        <button class="btn primary" type="submit">Save settings</button></form>`)}

      ${panel('Campaign', `${paused ? note('caution', 'The campaign is paused. The day counter is frozen and reminders are off.') : ''}
        <p>${pausedDays ? `Paused for ${pausedDays} day${pausedDays === 1 ? '' : 's'} so far. ` : ''}Pausing keeps all your history; the end date moves back by the paused days.</p>
        ${paused ? '<button class="btn primary" data-act="resume">RESUME CAMPAIGN</button>' : '<button class="btn ghost" data-act="pause">Pause the campaign</button>'}
        <p><a href="#/plan">Edit training plan</a> <a href="#/campaign">Campaign overview</a></p>
        ${p.startDate ? `<div class="sep"></div>
        <form data-submit="restart" class="stack" id="restart">
          <h3 class="sub-h">Start again</h3>
          <p>Day 1 is now ${fmt.dayYear(p.startDate)}. Pick a new Monday and the calendar, phases, recovery weeks and end date move with it.</p>
          <label class="field"><span>New day 1</span><input name="start" type="date" value="${nextMonday(addDays(today, today < p.startDate ? 0 : 1))}" min="${today}" data-input="restartDates" required></label>
          <p class="muted small" id="restart-dates">${datesLine(nextMonday(addDays(today, today < p.startDate ? 0 : 1)))}</p>
          ${toggle('clear', !nothingLoggedSinceStart() ? false : true, 'Also delete logged workouts, check-ins, food and pain reports. Measurements, photos, your foods and settings stay.')}
          <button class="btn ghost" type="submit">Start again on the new day 1</button>
        </form>` : ''}`)}

      ${panel('Food photo estimates', S.ai?.key ? `<p class="ok-line">${icon('check')} Claude API key saved on this device, ending in ${esc(S.ai.key.trim().slice(-4))}.</p>
          <p class="muted small">Used only when you take a meal photo in Nutrition. It is never included in backups.</p>
          <div class="btn-row"><button class="btn ghost sm" data-act="removeKey">Remove the key</button></div>`
        : keyForm('saveKey'))}

      ${panel('Install and offline use', `<div id="install">${inst === 'installed' ? `<p class="ok-line">${icon('check')} Installed. The app works offline.</p>`
        : inst === 'available' ? '<p>Install Iron Soldier as an app for offline use and a home-screen icon.</p><button class="btn primary" data-act="install">Install app</button>'
          : inst === 'ios' ? '<p>On iPhone: open this page in Safari, tap Share, then Add to Home Screen.</p>'
            : '<p class="muted">Your browser offers installation from its menu (Install app or Add to Home screen). After the first visit, the app also works offline in the browser.</p>'}</div>
        <div class="sep"></div>
        <p>Storage: ${storage ? `${mb(storage.usage)} used. ${storage.native ? 'Kept privately inside the app. Uninstalling the app deletes it, so export a backup before you do.' : storage.persisted ? 'Protected from automatic clean-up.' : 'The browser may clear it when the device is short of space.'}` : 'checking…'}</p>
        ${storage && !storage.persisted ? '<button class="btn ghost sm" data-act="persist">Protect my data from clean-up</button>' : ''}`)}

      ${panel('Backup', `<p>Your data lives only on this device. Export a backup regularly and keep it somewhere safe.</p>
        <form data-submit="export" class="stack">
          ${toggle('photos', true, 'Include progress photos')}
          <label class="field"><span>Passphrase (optional, encrypts the file)</span><input name="pass" type="password" autocomplete="new-password" minlength="6" placeholder="Leave empty for a plain file"></label>
          <button class="btn primary" type="submit">${icon('download')} Export backup</button></form>
        <div class="sep"></div>
        <form data-submit="import" class="stack">
          <label class="field"><span>Restore from a backup file</span><input name="file" type="file" accept="application/json,.json" required></label>
          <label class="field"><span>Passphrase (if encrypted)</span><input name="pass" type="password" autocomplete="off"></label>
          <button class="btn ghost" type="submit">${icon('upload')} Restore backup</button></form>
        ${S.lastBackup ? `<p class="muted small">Last export ${fmt.short(S.lastBackup)}.</p>` : ''}`)}

      ${panel('Danger zone', `<p class="muted">Delete every workout, measurement, photo and setting from this device.</p><button class="btn danger" data-act="wipe">Delete all data</button>`)}
    </div>`;
  },
  async mount() {
    if (!storage) { storage = await storageStatus(); rerender(); }
  },
  actions: {
    async saveProfile(form) {
      const d = formData(form);
      const p = { ...S.profile, name: d.name.trim(), startWeight: Number(d.startWeight), height: Number(d.height), age: numOrNull(d.age), sex: d.sex || null, activity: Number(d.activity) };
      if (d.startDate && isKey(d.startDate) && (!S.profile.startDate || todayKey() < S.profile.startDate)) p.startDate = d.startDate;
      await saveProfile(p);
      reschedule();
      toast('Profile saved.');
      rerender();
    },
    restartDates(el) { document.getElementById('restart-dates').textContent = datesLine(el.value); },
    async restart(form) {
      const d = formData(form);
      const start = d.start;
      if (!isKey(start) || start < todayKey()) { toast('Pick today or a later date.', { kind: 'error' }); return; }
      if (weekday(start) !== 1) { toast('Day 1 must be a Monday.', { kind: 'error' }); return; }
      const clear = !!d.clear;
      const ok = await confirmSheet({
        title: `Start again on ${fmt.full(start)}?`,
        text: clear ? 'Logged workouts, check-ins, food and pain reports will be deleted. This cannot be undone. Measurements, photos, your foods and settings stay.' : 'Your history stays. Days before the new day 1 no longer count as campaign days.',
        confirm: 'Start again', danger: clear,
      });
      if (!ok) return;
      await restartCampaign(start, { clear });
      reschedule();
      toast(`Day 1 is now ${fmt.full(start)}.`);
      rerender();
    },
    async saveKey(form) {
      const k = String(formData(form).key || '').trim();
      if (!looksLikeKey(k)) { toast('That does not look like a Claude API key. It starts with sk-ant-.', { kind: 'error' }); return; }
      await saveAi({ key: k });
      toast('API key saved on this device.');
      rerender();
    },
    async removeKey() {
      if (!(await confirmSheet({ title: 'Remove the API key?', text: 'Photo estimates stop working until you add a key again.', confirm: 'Remove key', danger: true }))) return;
      await saveAi({ key: '', consent: false });
      toast('API key removed.');
      rerender();
    },
    async usualPlace(el) {
      const p = structuredClone(S.profile);
      p.place = el.value === 'gym' ? 'gym' : 'home';
      await saveProfile(p);
      toast(p.place === 'gym' ? 'Usual place: gym.' : 'Usual place: home.');
      rerender();
    },
    async dayPlace(el) {
      const p = structuredClone(S.profile);
      const wd = Number(el.name.split('_')[1]);
      p.placeByDay = { ...(p.placeByDay || {}) };
      if (el.value) p.placeByDay[wd] = el.value; else delete p.placeByDay[wd];
      await saveProfile(p);
      rerender();
    },
    async equip(el) {
      const p = structuredClone(S.profile);
      p.equipment[el.dataset.k] = el.checked;
      await saveProfile(p);
      toast(el.checked ? `${EQUIPMENT[el.dataset.k]} added. Matching exercises are now in your plan.` : `${EQUIPMENT[el.dataset.k]} removed.`);
      rerender();
    },
    async saveSettings(form) {
      const d = formData(form);
      await saveSettings({
        ...S.settings,
        restDefault: Number(d.restDefault) || 90, roundRest: Number(d.roundRest) || 105, transition: Number(d.transition) || 0, testRest: Number(d.testRest) || 180,
        autoRest: d.autoRest, sound: d.sound, vibrate: d.vibrate, keepAwake: d.keepAwake, warmup: d.warmup, cooldown: d.cooldown, voice: canSpeak() ? d.voice : false,
      });
      toast('Settings saved.');
      rerender();
    },
    async pause() {
      if (!(await confirmSheet({ title: 'Pause the campaign?', text: 'From today the day counter stops, no missions are scheduled and reminders are off. Your history is kept. Resume whenever you are ready.', confirm: 'Pause campaign' }))) return;
      const today = todayKey();
      const done = S.workouts.some((w) => w.date === today);
      await pauseCampaign(done ? addDays(today, 1) : today);
      reschedule();
      toast('Campaign paused.');
      rerender();
    },
    async resume() { await resumeCampaign(); reschedule(); toast('Campaign resumed.'); rerender(); },
    async install() { const r = await promptInstall(); if (r === 'accepted') toast('Installing…'); rerender(); },
    async persist() { const ok = await requestPersist(); storage = await storageStatus(); toast(ok ? 'Your data is protected from automatic clean-up.' : 'The browser declined. Installing the app usually allows it.'); rerender(); },
    async export(form) {
      const d = formData(form);
      if (d.pass && d.pass.length < 6) { toast('Use at least 6 characters for the passphrase.', { kind: 'error' }); return; }
      const { blob, filename } = await exportBackup({ photos: d.photos, passphrase: d.pass });
      await download(filename, blob);
      S.lastBackup = todayKey();
      toast(`Backup exported (${mb(blob.size)}).`);
    },
    async import(form) {
      const d = formData(form);
      const file = form.elements.file.files[0];
      if (!file) return;
      let res;
      try { res = await readBackup(file, d.pass); }
      catch (e) { toast(e.message, { kind: 'error', ms: 5000 }); return; }
      const s = res.summary;
      const ok = await confirmSheet({
        title: 'Restore this backup?',
        text: `Backup from ${s.exportedAt ? new Date(s.exportedAt).toLocaleString('en-GB') : 'unknown date'}: ${s.workouts} workouts, ${s.measurements} measurements, ${s.nutritionDays} nutrition days, ${s.recoveryDays} check-ins${s.includesPhotos ? `, ${s.photos} photos` : ', photos not included (your current photos are kept)'}. All current data on this device will be replaced.`,
        confirm: 'Replace and restore', danger: true,
      });
      if (!ok) return;
      await restoreBackup(res.data);
      reschedule();
      toast('Backup restored.');
      rerender();
    },
    async wipe() {
      if (!(await confirmSheet({ title: 'Delete all data?', text: 'Every workout, measurement, photo, nutrition log and setting on this device will be deleted. This cannot be undone. Export a backup first if you might want it back.', confirm: 'Delete everything', danger: true }))) return;
      await wipeAll();
      reschedule();
      toast('All data deleted.');
      location.hash = '#/setup';
    },
  },
};
