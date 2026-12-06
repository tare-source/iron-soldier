// Backup export/import (optionally encrypted with a passphrase) and calendar export.
import * as db from './db.js';
import { loadAll, changed, S } from './store.js';
import { todayKey, nowMs } from './dates.js';
import { allDays, campaignLength } from './campaign.js';
import { buildWorkout, describeTarget, SESSIONS } from './program.js';

const APP = 'iron-soldier';
const VERSION = 1;

function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

const blobToDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
const dataURLToBlob = async (url) => (await fetch(url)).blob();

async function deriveKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function exportBackup({ photos = true, passphrase = '' } = {}) {
  const stores = {};
  for (const name of Object.keys(db.STORES)) {
    if (name === 'notiflog') continue;
    let rows = await db.all(name);
    // The Claude API key stays on this device: it is never written into a backup file.
    if (name === 'kv') rows = rows.filter((r) => r.key !== 'notifQueue' && r.key !== 'ai');
    if (name === 'photos') {
      rows = photos ? await Promise.all(rows.map(async (r) => ({ ...r, blob: r.blob ? await blobToDataURL(r.blob) : null }))) : [];
    }
    stores[name] = rows;
  }
  const payload = { app: APP, version: VERSION, exportedAt: new Date(nowMs()).toISOString(), includesPhotos: photos, stores };
  let out = payload;
  if (passphrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);
    const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload)));
    out = { app: APP, version: VERSION, encrypted: true, kdf: 'PBKDF2-SHA256-250000', cipher: 'AES-GCM', salt: toB64(salt), iv: toB64(iv), data: toB64(enc) };
  }
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  return { blob, filename: `iron-soldier-backup-${todayKey()}${passphrase ? '-encrypted' : ''}.json` };
}

export async function readBackup(file, passphrase = '') {
  let parsed;
  try { parsed = JSON.parse(await file.text()); } catch { throw new Error('This file is not a valid backup (it is not JSON).'); }
  if (parsed?.app !== APP) throw new Error('This file is not an Iron Soldier backup.');
  if (parsed.encrypted) {
    if (!passphrase) { const e = new Error('This backup is encrypted. Enter its passphrase.'); e.needsPass = true; throw e; }
    try {
      const key = await deriveKey(passphrase, fromB64(parsed.salt));
      const dec = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(parsed.iv) }, key, fromB64(parsed.data));
      parsed = JSON.parse(new TextDecoder().decode(dec));
    } catch { const e = new Error('Wrong passphrase, or the file is damaged.'); e.needsPass = true; throw e; }
  }
  if (!parsed.stores || typeof parsed.stores !== 'object') throw new Error('The backup has no data section.');
  if (parsed.version > VERSION) throw new Error('This backup was made by a newer version of the app.');
  for (const [name, rows] of Object.entries(parsed.stores)) {
    if (!db.STORES[name]) throw new Error(`Unknown data section "${name}".`);
    if (!Array.isArray(rows)) throw new Error(`Data section "${name}" is invalid.`);
    const kp = db.STORES[name].keyPath;
    if (rows.some((r) => !r || r[kp] == null)) throw new Error(`Data section "${name}" has rows without "${kp}".`);
  }
  const s = parsed.stores;
  const summary = {
    exportedAt: parsed.exportedAt, workouts: s.workouts?.length || 0, measurements: s.measurements?.length || 0,
    photos: s.photos?.length || 0, nutritionDays: s.nutrition?.length || 0, recoveryDays: s.recovery?.length || 0, includesPhotos: parsed.includesPhotos,
  };
  return { data: parsed, summary };
}

export async function restoreBackup(data) {
  const stores = { ...data.stores };
  if (stores.photos) stores.photos = await Promise.all(stores.photos.map(async (r) => ({ ...r, blob: typeof r.blob === 'string' ? await dataURLToBlob(r.blob) : r.blob })));
  if (!data.includesPhotos) stores.photos = await db.all('photos'); // keep photos already on this device
  stores.notiflog = await db.all('notiflog');
  // Keep this device's Claude API key: backups never contain it.
  if (stores.kv) {
    const ai = (await db.all('kv')).find((r) => r.key === 'ai');
    stores.kv = stores.kv.filter((r) => r.key !== 'ai').concat(ai ? [ai] : []);
  }
  await db.replaceAll(stores);
  await loadAll();
  changed('all');
}

// ---------- calendar (.ics) ----------
const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74); }
  out.push(rest);
  return out.join('\r\n');
}
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const local = (key, hhmm) => `${key.replace(/-/g, '')}T${hhmm.replace(':', '')}00`;

export function buildICS() {
  const L = campaignLength();
  const time = S.notif.reminders.start.time || '18:00';
  const today = todayKey();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Operation Iron Soldier//Campaign//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Operation Iron Soldier'];
  let count = 0;
  for (const d of allDays()) {
    if (d.status !== 'active' || d.key < today) continue;
    const ev = ['BEGIN:VEVENT', `UID:${d.key}-${d.session}@iron-soldier.app`, `DTSTAMP:${stamp()}`];
    if (d.session === 'recovery') {
      ev.push(`DTSTART:${local(d.key, '10:00')}`, 'DURATION:PT30M', `SUMMARY:${icsEsc(`Day ${d.n}/${L}: RECOVERY`)}`, `DESCRIPTION:${icsEsc('Mobility, stretching and Bosnian Volk dance. No hard training.')}`);
    } else {
      const w = buildWorkout(d.key);
      const list = w.mode === 'sets' ? w.exercises.map((e) => `${e.name}: ${describeTarget(e)}`)
        : w.mode === 'circuit' ? [`${w.circuit.rounds} rounds:`, ...w.circuit.items.map((i) => `${i.name}: ${i.amount}${i.unit === 'sec' ? ' s' : ''}`)]
        : w.mode === 'tests' ? w.tests.map((t) => t.label) : [];
      ev.push(`DTSTART:${local(d.key, time)}`, `DURATION:PT${Math.max(30, w.estMin)}M`, `SUMMARY:${icsEsc(`Day ${d.n}/${L}: ${w.title}`)}`,
        `DESCRIPTION:${icsEsc(`${w.focus}\nPhase ${w.phase}: ${w.phaseName}\n\n${list.join('\n')}\n\nTargets adjust to your logged performance in the app.`)}`);
    }
    ev.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(d.session === 'recovery' ? 'Recovery day' : `Today's mission: ${SESSIONS[d.session]?.name || ''}`)}`, 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT');
    lines.push(...ev);
    count++;
  }
  lines.push('END:VCALENDAR');
  return { text: lines.map(fold).join('\r\n') + '\r\n', count };
}
