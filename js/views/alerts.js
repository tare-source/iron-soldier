// Notification settings.
import { S } from '../store.js';
import { todayKey, fmt } from '../dates.js';
import * as NT from '../notifications.js';
import { buildICS } from '../backup.js';
import { esc, icon, toast, download } from '../ui.js';
import { header, panel, note, toggle } from './common.js';
import { plugin } from '../native.js';
import { rerender } from '../router.js';

let periodic = null;

let nativePending = null;

function nativePanel(p) {
  const info = NT.nativeInfo();
  let body;
  if (p === 'denied') {
    body = `${note('stop', 'Notifications are turned off for Iron Soldier. Reminders will appear as banners inside the app while it is open.')}
      <p>To turn them on: Android Settings, Apps, Iron Soldier, Notifications, then allow them.</p>`;
  } else if (p === 'default') {
    body = `<p>Allow notifications so your reminders reach you.</p><button class="btn primary" data-act="ask">${icon('bell')} Allow notifications</button>`;
  } else {
    body = `<p class="ok-line">${icon('check')} Notifications are allowed.</p><button class="btn ghost sm" data-act="test">Send a test notification</button>`;
  }
  const exact = info.exact === 'denied'
    ? `${note('caution', 'Android may deliver reminders a few minutes late until you allow exact alarms.')}<button class="btn ghost sm" data-act="exact">Allow exact alarms</button>` : '';
  const count = nativePending != null && p === 'granted' ? ` ${nativePending} reminders are scheduled for the next 7 days.` : '';
  return panel('Permission', `${body}${exact}<p class="muted small">Reminders are Android alarms, so they arrive even when the app is closed.${count} Opening the app refreshes them.</p>`,
    { meta: p === 'granted' ? 'Allowed' : p === 'denied' ? 'Blocked' : 'Not set' });
}

function permissionPanel() {
  const p = NT.permission();
  const sup = NT.support();
  if (sup.native) return nativePanel(p);
  let body;
  if (p === 'unsupported') {
    body = sup.ios && !sup.standalone
      ? note('caution', 'On iPhone, notifications work only after the app is added to the Home Screen: open it in Safari, tap Share, then Add to Home Screen, and open it from there.')
      : note('caution', 'This browser does not support web notifications. Reminders appear as banners inside the app while it is open, and the calendar export below gives you alarms from your phone\'s calendar.');
  } else if (p === 'denied') {
    body = `${note('stop', 'Notifications are blocked for this app. Reminders will appear as banners inside the app while it is open.')}
      <p>To allow them again: open the site settings (the icon left of the address, or Settings, Apps, Iron Soldier on Android), set Notifications to Allow, then reload this page.</p>`;
  } else if (p === 'default') {
    body = `<p>Allow notifications so your reminders can reach you on this device.</p><button class="btn primary" data-act="ask">${icon('bell')} Allow notifications</button>`;
  } else {
    body = `<p class="ok-line">${icon('check')} Notifications are allowed on this device.</p><button class="btn ghost sm" data-act="test">Send a test notification</button>`;
  }
  const bg = periodic === 'registered' ? 'Background check is active: the browser wakes the app roughly hourly to deliver due reminders, as often as it allows.'
    : periodic === 'not-allowed' ? 'Install the app (Profile, Install) so the browser can check for due reminders in the background.'
      : 'Reminders are delivered while the app is open or running in the background.';
  return panel('Permission', `${body}<p class="muted small">${bg} For alarms that ring even when the app is fully closed, add the campaign to your phone calendar below.</p>`, { meta: p === 'granted' ? 'Allowed' : p === 'denied' ? 'Blocked' : p === 'unsupported' ? 'Not supported' : 'Not set' });
}

function row(def) {
  const r = S.notif.reminders[def.id];
  let inputs = '';
  if (def.id === 'water') {
    inputs = `<div class="rem-inputs"><label>From <input type="time" value="${r.from}" data-change="setField" data-id="water" data-f="from"></label><label>To <input type="time" value="${r.to}" data-change="setField" data-id="water" data-f="to"></label>
      <label>Every <select data-change="setField" data-id="water" data-f="every">${[60, 90, 120, 180].map((m) => `<option value="${m}"${Number(r.every) === m ? ' selected' : ''}>${m / 60} h</option>`).join('')}</select></label></div>`;
  } else if (def.id === 'nutrition') {
    inputs = `<div class="rem-inputs">${r.times.map((t, i) => `<label>Meal ${i + 1} <input type="time" value="${t}" data-change="setTime" data-i="${i}"></label>${r.times.length > 1 ? `<button class="icon-btn" data-act="delTime" data-i="${i}" aria-label="Remove meal reminder ${i + 1}">${icon('x')}</button>` : ''}`).join('')}
      ${r.times.length < 5 ? `<button class="btn link sm" data-act="addTime">${icon('plus')} Add time</button>` : ''}</div>`;
  } else {
    inputs = `<div class="rem-inputs"><label>Time <input type="time" value="${r.time}" data-change="setField" data-id="${def.id}" data-f="time"></label></div>`;
  }
  return `<li class="rem-row${r.on ? '' : ' off'}">${toggle(`on_${def.id}`, r.on, `<strong>${def.name}</strong><small>${def.desc}</small>`, 'toggle', `data-id="${def.id}"`)}${inputs}</li>`;
}

export default {
  id: 'alerts',
  render() {
    const up = NT.upcoming(8);
    const today = todayKey();
    return `<div class="screen">
      ${header('Reminders', { back: '#/more', sub: 'Local reminders from this device. Nothing is sent to a server.' })}
      ${permissionPanel()}
      ${panel('Your reminders', `<ul class="rem-settings">${NT.REMINDERS.map(row).join('')}</ul>
        <p class="muted small">Workout and training-start reminders never fire on Sundays or while the campaign is paused. Reminders whose task is already done are skipped, and each one fires at most once.</p>`)}
      ${panel('Next 48 hours', up.length ? `<ul class="rem-list">${up.map((o) => `<li><time>${o.date === today ? fmt.time(o.at) : `${fmt.wd(o.date)} ${fmt.time(o.at)}`}</time><span><strong>${esc(o.msg.title)}</strong> ${esc(o.msg.body)}</span></li>`).join('')}</ul>` : '<p class="muted">Nothing scheduled.</p>')}
      ${NT.support().native ? '' : panel('Phone calendar', `<p>Add every remaining campaign day to your calendar app, with an alarm 15 minutes before your training time (${S.notif.reminders.start.time}). Calendar alarms work even when this app is closed.</p>
        <button class="btn ghost" data-act="ics">${icon('calendar')} Download calendar file (.ics)</button>
        <p class="muted small">Open the file on your phone to import it. If you pause the campaign or change the training time, download it again and replace the old events.</p>`)}
    </div>`;
  },
  async mount() {
    if (NT.support().native) {
      const n = await NT.nativePendingCount();
      if (n !== nativePending) { nativePending = n; rerender(); }
      return;
    }
    if (periodic == null) { periodic = await NT.periodicStatus(); if (periodic !== 'unsupported' && NT.permission() === 'granted' && periodic !== 'registered') { periodic = await NT.registerPeriodic(); } rerender(); }
  },
  actions: {
    async ask() {
      const r = await NT.requestPermission();
      periodic = null;
      toast(r === 'granted' ? 'Notifications allowed.' : r === 'denied' ? 'Notifications were blocked. Reminders will show inside the app.' : 'No decision yet.');
      rerender();
    },
    async test() { const r = await NT.testNotification(); toast(r === 'shown' ? 'Test notification sent.' : 'Notifications are not allowed.'); },
    async exact() {
      try { await plugin('LocalNotifications').changeExactNotificationSetting(); } catch { toast('Open Android Settings, Apps, Iron Soldier, Alarms and reminders.'); }
      rerender();
    },
    async toggle(el) { await NT.setReminder(el.dataset.id, { on: el.checked }); rerender(); },
    async setField(el) { if (!el.value) return; await NT.setReminder(el.dataset.id, { [el.dataset.f]: el.dataset.f === 'every' ? Number(el.value) : el.value }); rerender(); },
    async setTime(el) { if (!el.value) return; const times = [...S.notif.reminders.nutrition.times]; times[Number(el.dataset.i)] = el.value; await NT.setReminder('nutrition', { times: times.sort() }); rerender(); },
    async addTime() { const times = [...S.notif.reminders.nutrition.times, '16:00']; await NT.setReminder('nutrition', { times: times.sort() }); rerender(); },
    async delTime(el) { const times = S.notif.reminders.nutrition.times.filter((_, i) => i !== Number(el.dataset.i)); await NT.setReminder('nutrition', { times }); rerender(); },
    ics() {
      const { text, count } = buildICS();
      download('operation-iron-soldier.ics', new Blob([text], { type: 'text/calendar' }));
      toast(`Calendar file with ${count} days created.`);
    },
  },
};
