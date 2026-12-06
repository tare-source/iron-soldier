// Local calendar-day helpers. A day key is 'YYYY-MM-DD' in the device's local time zone.

let override = null;      // simulated "today" for testing (?today=YYYY-MM-DD)
let offsetMs = 0;         // shift applied to the clock while a simulated date is active

export const pad = (n) => String(n).padStart(2, '0');

export function toKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function isKey(k) {
  return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && !isNaN(fromKey(k));
}

export function setTodayOverride(key) {
  if (!isKey(key)) { override = null; offsetMs = 0; return; }
  override = key;
  const real = new Date();
  const sim = fromKey(key);
  sim.setHours(real.getHours(), real.getMinutes(), real.getSeconds(), real.getMilliseconds());
  offsetMs = sim.getTime() - real.getTime();
}

export const getTodayOverride = () => override;

/** Current time in ms, shifted when a simulated date is active. */
export const nowMs = () => Date.now() + offsetMs;
export const nowDate = () => new Date(nowMs());
export const todayKey = () => toKey(nowDate());

export function addDays(k, n) {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

export const weekday = (k) => fromKey(k).getDay(); // 0 = Sunday

/** The coming Monday (today if it is a Monday). */
export function nextMonday(k) {
  const w = weekday(k);
  return w === 1 ? k : addDays(k, (8 - w) % 7);
}

export function mondayOf(k) {
  const w = weekday(k);
  return addDays(k, w === 0 ? -6 : 1 - w);
}

export function minutes(hhmm) {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Local Date for a day key at HH:MM, in simulated-clock space. */
export function atTime(key, hhmm) {
  const d = fromKey(key);
  const mins = minutes(hhmm);
  d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
  return d;
}

const df = (opts) => new Intl.DateTimeFormat('en-GB', opts);
const F = {
  day: df({ weekday: 'short', day: 'numeric', month: 'short' }),
  dayYear: df({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
  full: df({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  short: df({ day: 'numeric', month: 'short' }),
  shortYear: df({ day: 'numeric', month: 'short', year: 'numeric' }),
  month: df({ month: 'long', year: 'numeric' }),
  monthShort: df({ month: 'short' }),
  wd: df({ weekday: 'short' }),
  time: df({ hour: '2-digit', minute: '2-digit' }),
};

export const fmt = {
  day: (k) => F.day.format(fromKey(k)),
  dayYear: (k) => F.dayYear.format(fromKey(k)),
  full: (k) => F.full.format(fromKey(k)),
  short: (k) => F.short.format(fromKey(k)),
  shortYear: (k) => F.shortYear.format(fromKey(k)),
  month: (k) => F.month.format(fromKey(k)),
  monthShort: (k) => F.monthShort.format(fromKey(k)),
  wd: (k) => F.wd.format(fromKey(k)),
  time: (ms) => F.time.format(new Date(ms)),
};

export function duration(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function durationWords(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function relDay(k, today = todayKey()) {
  const d = diffDays(today, k);
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  return fmt.day(k);
}
