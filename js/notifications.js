// Local reminders.
// Browser: delivered through the service worker's showNotification while the app is open or in the
// background, by Periodic Background Sync where supported, and as in-app banners without permission.
// Android app: the next 7 days are scheduled as Android alarms (Capacitor LocalNotifications), so they
// fire with the app closed; the schedule is rebuilt whenever the data or settings change.
import { S, saveNotif } from './store.js';
import * as db from './db.js';
import { todayKey, addDays, atTime, nowMs, weekday, fmt } from './dates.js';
import { dayInfo, campaignLength, startKey, isPausedNow } from './campaign.js';
import { SESSIONS, buildWorkout } from './program.js';
import { dayStatus } from './history.js';
import { dayTotals, targets, getDay } from './nutrition.js';
import { toast } from './ui.js';
import { isNative, plugin } from './native.js';

const NATIVE_DAYS = 7;
const REST_ID = 2147480001;
const TEST_ID = 2147480002;
let nativePerm = 'default';
let nativeExact = null;

const mapPerm = (p) => (p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'default');

/** Stable positive 31-bit id for a reminder key. */
function idFor(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  const id = (h >>> 1) % 2147000000;
  return id || 1;
}

async function refreshNativePermission() {
  const LN = plugin('LocalNotifications');
  if (!LN) return;
  try { nativePerm = mapPerm((await LN.checkPermissions()).display); } catch { nativePerm = 'default'; }
  try { nativeExact = (await LN.checkExactNotificationSetting()).exact_alarm; } catch { nativeExact = null; }
}

export const nativeInfo = () => ({ native: isNative(), exact: nativeExact });

export const REMINDERS = [
  { id: 'morning', name: 'Morning motivation', desc: 'Every day: your day number and today\'s mission.' },
  { id: 'workout', name: 'Workout reminder', desc: 'Training days only, names the session.' },
  { id: 'start', name: 'Training start', desc: 'Training days only, and only while today\'s workout is still open.' },
  { id: 'water', name: 'Water', desc: 'At an interval, stops once you reach your water target.' },
  { id: 'nutrition', name: 'Nutrition', desc: 'At meal times, skipped once you reach your protein target.' },
  { id: 'evening', name: 'Evening progress', desc: 'Only when something is still unlogged today.' },
  { id: 'bedtime', name: 'Bedtime and recovery', desc: 'Every day.' },
  { id: 'weekly', name: 'Weekly check-in', desc: 'Sundays: weigh-in, waist and photos.' },
];

const LINES = ['Your mission awaits.', 'Discipline doesn\'t negotiate.', 'Earn today.', 'No shortcuts. Only work.', 'One day closer.', 'Stay on mission.', 'Strength is built daily.'];
const CATCH_UP_MS = 15 * 60 * 1000;
const HORIZON_MS = 48 * 3600 * 1000;

export function support() {
  if (isNative()) return { hasAPI: true, ios: false, standalone: true, periodic: false, native: true };
  const hasAPI = 'Notification' in window && 'serviceWorker' in navigator;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return { hasAPI, ios, standalone, periodic: 'serviceWorker' in navigator && 'periodicSync' in ServiceWorkerRegistration.prototype };
}

export function permission() {
  if (isNative()) return nativePerm;
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

export async function requestPermission() {
  if (isNative()) {
    const LN = plugin('LocalNotifications');
    try { nativePerm = mapPerm((await LN.requestPermissions()).display); } catch { nativePerm = 'denied'; }
    await refreshNativePermission();
    reschedule();
    return nativePerm;
  }
  if (!('Notification' in window)) return 'unsupported';
  let result;
  try { result = await Notification.requestPermission(); } catch { result = Notification.permission; }
  if (result === 'granted') await registerPeriodic();
  reschedule();
  return result;
}

// ---------- schedule ----------
function times(id, r) {
  if (id === 'nutrition') return r.times || [];
  if (id === 'water') {
    const out = [];
    const [fh, fm] = r.from.split(':').map(Number), [th, tm] = r.to.split(':').map(Number);
    const step = Math.max(30, Number(r.every) || 120);
    for (let m = fh * 60 + fm; m <= th * 60 + tm; m += step) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    return out;
  }
  return r.time ? [r.time] : [];
}

function allowedOn(id, info, key) {
  const start = startKey();
  if (!start || isPausedNow() || info.status === 'unset' || info.status === 'paused' || info.status === 'after') return false;
  if (info.status === 'before') {
    if (key < addDays(start, -7)) return false;
    return id === 'morning' || id === 'bedtime';
  }
  const training = info.session && info.session !== 'recovery';
  if ((id === 'workout' || id === 'start') && !training) return false;
  if (id === 'weekly' && weekday(key) !== 0) return false;
  return true;
}

export function occurrences(fromMs, toMs) {
  const out = [];
  const R = S.notif.reminders;
  let key = addDays(toKeyMs(fromMs), 0);
  const last = toKeyMs(toMs);
  for (let guard = 0; key <= last && guard < 8; guard++, key = addDays(key, 1)) {
    const info = dayInfo(key);
    for (const def of REMINDERS) {
      const r = R[def.id];
      if (!r?.on || !allowedOn(def.id, info, key)) continue;
      for (const t of times(def.id, r)) {
        const at = atTime(key, t).getTime();
        if (at >= fromMs && at <= toMs) out.push({ key: `${def.id}|${key}|${t}`, id: def.id, date: key, time: t, at });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

function toKeyMs(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Message for an occurrence, or null when its condition says it is not needed. */
export function compose(occ) {
  const info = dayInfo(occ.date);
  const L = campaignLength();
  const sessName = info.session ? SESSIONS[info.session]?.name : null;
  const url = './#/';
  if (info.status === 'before') {
    const d = info.daysToStart;
    if (occ.id === 'morning') return { title: 'OPERATION IRON SOLDIER', body: d === 1 ? 'Mission begins tomorrow. Take your starting measurements and photos today.' : `Mission begins in ${d} days. Prepare your profile, measurements and photos.`, url };
    if (occ.id === 'bedtime') return { title: 'Your recovery matters.', body: d === 1 ? 'Sleep well. Tomorrow is day 1: IRON CHEST.' : 'Sleep and prepare for the campaign.', url };
    return null;
  }
  const n = info.n;
  const done = dayStatus(occ.date) === 'complete';
  switch (occ.id) {
    case 'morning': {
      if (info.session === 'recovery') return { title: `Day ${n} of ${L}. Recovery day.`, body: 'No hard training today. Mobility, stretching and your Volk dance.', url };
      if (info.final) return { title: 'OPERATION IRON SOLDIER', body: 'Final assessment day. Finish what you started.', url };
      return { title: 'OPERATION IRON SOLDIER', body: `Day ${n} of ${L}. ${LINES[n % LINES.length]} Today's mission: ${sessName}.`, url };
    }
    case 'workout': {
      if (done) return null;
      const w = buildWorkout(occ.date);
      return { title: `Today's mission: ${w.title}. Get ready.`, body: `${w.focus}, about ${w.estMin} minutes.`, url: './#/workout?start=today' };
    }
    case 'start': {
      if (done) return null;
      return { title: 'OPERATION IRON SOLDIER: Your mission awaits.', body: `${sessName} is still open. Start now.`, url: './#/workout?start=today' };
    }
    case 'water': {
      const t = targets();
      const drunk = getDay(occ.date).water || 0;
      if (t.water && drunk >= t.water) return null;
      return { title: 'Hydration check', body: `${(drunk / 1000).toFixed(1)} of ${(t.water / 1000).toFixed(1)} litres so far. Drink a glass of water.`, url: './#/nutrition' };
    }
    case 'nutrition': {
      const t = targets();
      const tot = dayTotals(occ.date);
      if (t.protein && tot.p >= t.protein) return null;
      return { title: 'Fuel check', body: `Protein so far: ${Math.round(tot.p)} of ${t.protein} g. Log your meal.`, url: './#/nutrition' };
    }
    case 'evening': {
      const open = [];
      if (info.session !== 'recovery' && !done) open.push('workout');
      if (!(S.nutrition[occ.date]?.items || []).length) open.push('meals');
      if (!S.recovery[occ.date]) open.push('recovery check-in');
      if (!open.length) return null;
      return { title: `Day ${n} report`, body: `Still open: ${open.join(', ')}.`, url: './#/' };
    }
    case 'bedtime': {
      const next = dayInfo(addDays(occ.date, 1));
      const nextName = next.session ? SESSIONS[next.session]?.name : null;
      return { title: 'Your recovery matters.', body: nextName ? `Sleep and prepare for tomorrow: ${nextName}.` : 'Sleep and prepare for tomorrow.', url };
    }
    case 'weekly':
      return { title: 'Weekly check-in', body: 'Weigh in, measure your waist and take your progress photos.', url: './#/progress' };
    default:
      return null;
  }
}

// ---------- delivery ----------
let delivered = new Set();
let timer = null;
let started = false;

async function loadLog() {
  const rows = await db.all('notiflog');
  const cutoff = Date.now() - 4 * 86400000;
  for (const r of rows) if (r.loggedAt < cutoff) db.del('notiflog', r.key);
  delivered = new Set(rows.filter((r) => r.loggedAt >= cutoff).map((r) => r.key));
}

async function markDone(key, status) {
  delivered.add(key);
  await db.put('notiflog', { key, status, loggedAt: Date.now() });
}

async function show(title, body, { tag, url } = {}) {
  if (isNative()) {
    const LN = plugin('LocalNotifications');
    return LN.schedule({ notifications: [{ id: tag === 'test' ? TEST_ID : tag === 'rest' ? REST_ID : idFor(`${tag}|${Date.now()}`), title, body, extra: { url: url || './#/' }, smallIcon: 'ic_stat_iron', iconColor: '#8E9C54' }] });
  }
  const reg = await navigator.serviceWorker?.getRegistration?.();
  const opts = { body, tag, icon: './icons/icon-192.png', badge: './icons/badge-96.png', data: { url: url || './#/' } };
  if (reg?.showNotification) return reg.showNotification(title, opts);
  return new Notification(title, opts);
}

export async function deliver(occ) {
  if (delivered.has(occ.key)) return 'duplicate';
  const msg = compose(occ);
  if (!msg) { await markDone(occ.key, 'not-needed'); return 'not-needed'; }
  if (permission() === 'granted') {
    try { await show(msg.title, msg.body, { tag: occ.id, url: msg.url }); await markDone(occ.key, 'shown'); return 'shown'; }
    catch (e) { console.warn('Notification failed', e); }
  }
  if (document.visibilityState === 'visible') {
    toast(`${msg.title} ${msg.body}`, { ms: 6000 });
    await markDone(occ.key, 'in-app');
    return 'in-app';
  }
  return 'pending';
}

async function fire() {
  timer = null;
  const now = nowMs();
  for (const occ of occurrences(now - CATCH_UP_MS, now)) {
    if (!delivered.has(occ.key)) await deliver(occ);
  }
  reschedule();
}

export function upcoming(limit = 5) {
  const now = nowMs();
  return occurrences(now, now + HORIZON_MS)
    .filter((o) => !delivered.has(o.key))
    .map((o) => ({ ...o, msg: compose(o) }))
    .filter((o) => o.msg)
    .slice(0, limit);
}

// ---------- Android: hand the next days to the system alarm manager ----------
let nativeT = null;
let nativeBusy = Promise.resolve();

async function nativeSchedule() {
  const LN = plugin('LocalNotifications');
  if (!LN) return;
  const pending = (await LN.getPending()).notifications || [];
  const mine = pending.filter((n) => n.id !== REST_ID && n.id !== TEST_ID).map((n) => ({ id: n.id }));
  if (mine.length) await LN.cancel({ notifications: mine });
  if (nativePerm !== 'granted') return;
  const shift = nowMs() - Date.now();
  const now = nowMs();
  const list = occurrences(now + 5000, now + NATIVE_DAYS * 86400000)
    .map((o) => ({ o, msg: compose(o) }))
    .filter((x) => x.msg)
    .map(({ o, msg }) => ({
      id: idFor(o.key), title: msg.title, body: msg.body,
      schedule: { at: new Date(o.at - shift), allowWhileIdle: true },
      extra: { url: msg.url || './#/', key: o.key }, smallIcon: 'ic_stat_iron', iconColor: '#8E9C54',
    }));
  if (list.length) await LN.schedule({ notifications: list });
}

/** Number of reminders Android currently holds (shown on the Reminders screen). */
export async function nativePendingCount() {
  const LN = plugin('LocalNotifications');
  if (!LN) return null;
  try { return ((await LN.getPending()).notifications || []).filter((n) => n.id !== REST_ID && n.id !== TEST_ID).length; } catch { return null; }
}

/** Android: alarm for the end of a rest period while the app is in the background. */
export async function scheduleRestAlert(atMs, body) {
  if (!isNative() || nativePerm !== 'granted') return;
  const LN = plugin('LocalNotifications');
  const shift = nowMs() - Date.now();
  try {
    await LN.schedule({ notifications: [{ id: REST_ID, title: 'Rest complete', body, schedule: { at: new Date(atMs - shift), allowWhileIdle: true }, extra: { url: './#/workout' }, smallIcon: 'ic_stat_iron', iconColor: '#8E9C54' }] });
  } catch { /* ignore */ }
}

export async function cancelRestAlert() {
  if (!isNative()) return;
  try { await plugin('LocalNotifications').cancel({ notifications: [{ id: REST_ID }] }); } catch { /* ignore */ }
}

export function reschedule() {
  if (!started) return;
  if (isNative()) {
    clearTimeout(nativeT);
    nativeT = setTimeout(() => { nativeBusy = nativeBusy.then(nativeSchedule).catch((e) => console.warn('Scheduling reminders failed', e)); }, 400);
    return;
  }
  clearTimeout(timer);
  const now = nowMs();
  const next = occurrences(now, now + HORIZON_MS).find((o) => !delivered.has(o.key));
  writeQueue();
  if (!next) { timer = setTimeout(reschedule, 6 * 3600 * 1000); return; }
  const delay = Math.min(Math.max(500, next.at - now), 6 * 3600 * 1000);
  timer = setTimeout(fire, delay);
}

/** Pre-composed messages for the service worker's background check (real-clock timestamps). */
async function writeQueue() {
  const shift = nowMs() - Date.now();
  const now = nowMs();
  const q = occurrences(now - CATCH_UP_MS, now + HORIZON_MS)
    .filter((o) => !delivered.has(o.key))
    .map((o) => ({ key: o.key, tag: o.id, realAt: o.at - shift, msg: compose(o) }))
    .filter((o) => o.msg);
  try { await db.kv.set('notifQueue', q); } catch { /* storage unavailable */ }
}

export async function registerPeriodic() {
  if (isNative()) return 'native';
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (!reg || !('periodicSync' in reg)) return 'unsupported';
    const st = await navigator.permissions.query({ name: 'periodic-background-sync' });
    if (st.state !== 'granted') return 'not-allowed';
    await reg.periodicSync.register('iron-reminders', { minInterval: 60 * 60 * 1000 });
    return 'registered';
  } catch { return 'unsupported'; }
}

export async function periodicStatus() {
  if (isNative()) return 'native';
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (!reg || !('periodicSync' in reg)) return 'unsupported';
    const tags = await reg.periodicSync.getTags();
    return tags.includes('iron-reminders') ? 'registered' : 'not-registered';
  } catch { return 'unsupported'; }
}

export async function testNotification() {
  const p = permission();
  if (p !== 'granted') return p;
  await show('OPERATION IRON SOLDIER', 'Test reminder. Notifications are working on this device.', { tag: 'test' });
  return 'shown';
}

/** Immediate notification (rest timer finished while the app is in the background). */
export async function notifyNow(title, body, tag = 'rest') {
  if (permission() !== 'granted') return false;
  if (isNative() && tag === 'rest') return false; // Android uses the pre-scheduled rest alarm instead
  try { await show(title, body, { tag, url: './#/workout' }); return true; } catch { return false; }
}

export async function startNotifications() {
  if (started) return;
  started = true;
  if (isNative()) {
    await refreshNativePermission();
    const LN = plugin('LocalNotifications');
    LN.addListener('localNotificationActionPerformed', (a) => {
      const url = a?.notification?.extra?.url;
      if (url) location.hash = new URL(url, location.href).hash || '#/';
    });
    // Permission or the exact-alarm setting can change in Android settings while the app is away.
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState === 'visible') { await refreshNativePermission(); reschedule(); }
    });
    reschedule();
    return;
  }
  await loadLog();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') fire(); });
  if (permission() === 'granted') registerPeriodic();
  await fire();
}

export async function setReminder(id, patch) {
  const n = structuredClone(S.notif);
  n.reminders[id] = { ...n.reminders[id], ...patch };
  await saveNotif(n);
  reschedule();
}

export const deliveredKeys = () => delivered;
