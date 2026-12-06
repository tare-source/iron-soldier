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
import { dayTotals, targets, getDay, MEALS, mealTotals, addWater } from './nutrition.js';
import { streak } from './history.js';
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

const LINES = ['Earn today.', 'One day closer.', 'Show up, log it, done.', 'Strength is built one set at a time.', 'Discipline beats motivation.', 'Your future self is watching.', 'Small sets, big months.'];
const hm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min % 60)).padStart(2, '0')}`;
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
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

/**
 * Message for an occurrence, or null when its condition says it is not needed. Each message also says
 * which Soldier picture to show (mood) and which buttons to offer (actions). Messages for today use
 * today's logged numbers; messages for later days stay general.
 */
export function compose(occ) {
  const info = dayInfo(occ.date);
  const L = campaignLength();
  const sessName = info.session ? SESSIONS[info.session]?.name : null;
  const url = './#/';
  const isToday = occ.date === todayKey();
  if (info.status === 'before') {
    const d = info.daysToStart;
    if (occ.id === 'morning') return { title: d === 1 ? 'Day 1 is tomorrow' : `Day 1 in ${d} days`, body: d === 1 ? 'Take your starting photos and measurements today, and pack your gear.' : 'Fill in your profile, measurements and starting photos.', url, mood: 'salute' };
    if (occ.id === 'bedtime') return { title: 'Lights out soon', body: d === 1 ? 'Sleep well. Tomorrow is day 1: IRON CHEST.' : 'Sleep and get ready for the campaign.', url, mood: 'sleep' };
    return null;
  }
  const n = info.n;
  const done = dayStatus(occ.date) === 'complete';
  switch (occ.id) {
    case 'morning': {
      if (info.session === 'recovery') return { title: `Day ${n} of ${L}: Recovery day`, body: 'Stretch, dance the Volk and rest. No hard training today.', url, mood: 'ready' };
      if (info.final) return { title: 'Final assessment day', body: 'Warm up well and finish what you started.', url, mood: 'salute', actions: 'MISSION' };
      const w = buildWorkout(occ.date);
      return { title: `Day ${n} of ${L}: ${w.title}`, body: `${w.focus}. About ${w.estMin} minutes ${w.place === 'gym' ? 'at the gym' : 'at home'}. ${LINES[n % LINES.length]}`, url, mood: 'salute', actions: 'MISSION' };
    }
    case 'workout': {
      if (done) return null;
      const w = buildWorkout(occ.date);
      const startAt = S.notif.reminders.start?.on ? S.notif.reminders.start.time : null;
      const count = w.mode === 'sets' ? `${w.exercises.length} exercises, ` : '';
      return { title: `${w.title}${startAt ? ` at ${startAt}` : ' today'}`, body: `Eat something light now and fill your bottle. ${count}about ${w.estMin} minutes.`, url: './#/workout?start=today', mood: 'ready', actions: 'MISSION' };
    }
    case 'start': {
      if (done) return null;
      const w = buildWorkout(occ.date);
      return { title: `${sessName} is still open`, body: `Start now and you are done by ${hm(toMin(occ.time) + w.estMin)}.`, url: './#/workout?start=today', mood: 'think', actions: 'MISSION' };
    }
    case 'water': {
      const t = targets();
      const drunk = getDay(occ.date).water || 0;
      if (t.water && drunk >= t.water) return null;
      if (!isToday) return { title: 'Water check', body: 'Drink a glass of water now.', url: './#/nutrition', mood: 'ready', actions: 'WATER' };
      const r = S.notif.reminders.water;
      const span = Math.max(60, toMin(r.to) - toMin(r.from));
      const expected = t.water * Math.min(1, Math.max(0, (toMin(occ.time) - toMin(r.from) + 60) / span));
      const need = Math.max(250, Math.round((expected - drunk) / 250) * 250);
      return { title: `Water: ${(drunk / 1000).toFixed(1)} of ${(t.water / 1000).toFixed(1)} L`, body: `Drink ${need} ml now to stay on pace.`, url: './#/nutrition', mood: 'ready', actions: 'WATER' };
    }
    case 'nutrition': {
      const t = targets();
      const tot = dayTotals(occ.date);
      if (t.protein && tot.p >= t.protein) return null;
      const slot = toMin(occ.time) < 16 * 60 ? 'Lunch' : 'Dinner';
      const options = MEALS.filter((m) => m.slot === slot);
      const meal = options.length ? options[(n || 0) % options.length] : null;
      const idea = meal ? ` ${slot} idea: ${meal.name.toLowerCase()} (${Math.round(mealTotals(meal).p)} g protein).` : '';
      if (!isToday) return { title: 'Fuel check', body: `Log your ${slot.toLowerCase()} to keep protein on track.${idea}`, url: './#/nutrition', mood: 'eat', actions: 'FOOD' };
      return { title: `Protein: ${Math.round(tot.p)} of ${t.protein} g`, body: `${Math.max(0, Math.round(t.protein - tot.p))} g to go today.${idea}`, url: './#/nutrition', mood: 'eat', actions: 'FOOD' };
    }
    case 'evening': {
      const open = [];
      const trainingOpen = info.session !== 'recovery' && !done;
      if (trainingOpen) open.push('workout');
      if (!(S.nutrition[occ.date]?.items || []).length) open.push('meals');
      if (!S.recovery[occ.date]) open.push('recovery check-in');
      if (!open.length) return null;
      const s = isToday ? streak(occ.date) : 0;
      return { title: `Day ${n} report`, body: `Still open: ${open.join(', ')}.${trainingOpen && s ? ` Your ${s}-day streak is on the line.` : ''}`, url: './#/', mood: trainingOpen ? 'worried' : 'think', actions: trainingOpen ? 'MISSION' : null };
    }
    case 'bedtime': {
      const next = dayInfo(addDays(occ.date, 1));
      const nextName = next.session ? SESSIONS[next.session]?.name : null;
      return { title: 'Lights out soon', body: `${nextName ? `Tomorrow: ${nextName}. ` : ''}Sleep 7 to 9 hours: that is when muscle grows.`, url, mood: 'sleep' };
    }
    case 'weekly':
      return { title: 'Weekly check-in', body: 'Weigh in, measure your waist and take your progress photos.', url: './#/progress', mood: 'ready' };
    default:
      return null;
  }
}

/** Buttons on reminders. Android shows them on the notification; the browser on Chrome for Android. */
export const ACTIONS = {
  MISSION: [{ id: 'start', title: 'Start mission' }],
  WATER: [{ id: 'w250', title: '+250 ml' }, { id: 'w500', title: '+500 ml' }],
  FOOD: [{ id: 'photo', title: 'Photo of a meal' }, { id: 'log', title: 'Log food' }],
};

/** Carry out a reminder button. Called by the Android listener and by the page when the browser passes one on. */
export async function runAction(action, url) {
  if (action === 'w250' || action === 'w500') {
    const ml = action === 'w250' ? 250 : 500;
    await addWater(todayKey(), ml);
    toast(`+${ml} ml water logged.`);
    location.hash = '#/nutrition';
    return;
  }
  if (action === 'start') { location.hash = '#/workout?start=today'; return; }
  if (action === 'photo') { location.hash = '#/nutrition?snap=1'; return; }
  if (action === 'log') { location.hash = '#/nutrition'; return; }
  if (url) location.hash = new URL(url, location.href).hash || '#/';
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

async function show(title, body, { tag, url, mood = 'ready', actions = null } = {}) {
  if (isNative()) {
    const LN = plugin('LocalNotifications');
    return LN.schedule({ notifications: [{ id: tag === 'test' ? TEST_ID : tag === 'rest' ? REST_ID : idFor(`${tag}|${Date.now()}`), title, body, largeBody: body, extra: { url: url || './#/' }, smallIcon: 'ic_stat_iron', iconColor: '#E3AC3E', largeIcon: `ic_soldier_${mood}`, ...(actions ? { actionTypeId: actions } : {}) }] });
  }
  const reg = await navigator.serviceWorker?.getRegistration?.();
  const opts = { body, tag, icon: `./icons/soldier-${mood}.png`, badge: './icons/badge-96.png', data: { url: url || './#/' }, ...(actions && ACTIONS[actions] ? { actions: ACTIONS[actions].map((a) => ({ action: a.id, title: a.title })) } : {}) };
  if (reg?.showNotification) return reg.showNotification(title, opts);
  return new Notification(title, opts);
}

export async function deliver(occ) {
  if (delivered.has(occ.key)) return 'duplicate';
  const msg = compose(occ);
  if (!msg) { await markDone(occ.key, 'not-needed'); return 'not-needed'; }
  if (permission() === 'granted') {
    try { await show(msg.title, msg.body, { tag: occ.id, url: msg.url, mood: msg.mood, actions: msg.actions }); await markDone(occ.key, 'shown'); return 'shown'; }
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
      id: idFor(o.key), title: msg.title, body: msg.body, largeBody: msg.body,
      schedule: { at: new Date(o.at - shift), allowWhileIdle: true },
      extra: { url: msg.url || './#/', key: o.key }, smallIcon: 'ic_stat_iron', iconColor: '#E3AC3E', largeIcon: `ic_soldier_${msg.mood || 'ready'}`,
      ...(msg.actions ? { actionTypeId: msg.actions } : {}),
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
    await LN.schedule({ notifications: [{ id: REST_ID, title: 'Rest complete', body, schedule: { at: new Date(atMs - shift), allowWhileIdle: true }, extra: { url: './#/workout' }, smallIcon: 'ic_stat_iron', iconColor: '#E3AC3E', largeIcon: 'ic_soldier_ready' }] });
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
  await show('Iron Soldier', 'Test reminder. Notifications are working on this device.', { tag: 'test', mood: 'salute', actions: 'WATER' });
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
    try {
      await LN.registerActionTypes({ types: Object.entries(ACTIONS).map(([id, actions]) => ({ id, actions: actions.map((x) => ({ id: x.id, title: x.title, foreground: true })) })) });
    } catch (e) { console.warn('Notification buttons unavailable', e); }
    LN.addListener('localNotificationActionPerformed', (a) => {
      const url = a?.notification?.extra?.url;
      runAction(a?.actionId && a.actionId !== 'tap' ? a.actionId : null, url);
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
