// DOM helpers shared by all views.
import { isNative, shareTextFile, keepAwakeNative } from './native.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const num = (n, d = 0) => (n == null || Number.isNaN(Number(n)) ? '–' : Number(n).toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d }));

export const signed = (n, d = 1) => (n == null || Number.isNaN(n) ? '–' : `${n > 0 ? '+' : n < 0 ? '−' : '±'}${num(Math.abs(n), d)}`);

export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export function bar(value, max, cls = '') {
  const p = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return `<div class="bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="${esc(max)}" aria-valuenow="${esc(Math.round(value))}"><span style="width:${p.toFixed(1)}%"></span></div>`;
}

const P = {
  home: 'M4 11 12 4.5 20 11v8.5h-5.5V14h-5v5.5H4z',
  target: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Zm0 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  bowl: 'M3.5 11.5h17a8.5 8.5 0 0 1-17 0ZM9 8.5c0-1.6 1.3-2 1.3-3.5M13.5 8.5c0-1.6 1.3-2 1.3-3.5',
  chart: 'M4 4v16h16M7.5 15l3.5-4 3 2.5 5-6.5',
  more: 'M4 6.5h16M4 12h16M4 17.5h16',
  calendar: 'M4 6.5h16v13H4zM4 10.5h16M8.5 3.5v5M15.5 3.5v5',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15ZM10 20.5h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6',
  book: 'M5 4.5h10.5a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3ZM5 16.5a3 3 0 0 1 3-3h10.5',
  moon: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z',
  flag: 'M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11',
  map: 'M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2ZM9 4.5v13M15 6.5v13',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  left: 'M14.5 5.5 8 12l6.5 6.5',
  right: 'M9.5 5.5 16 12l-6.5 6.5',
  play: 'M8 5.5v13l10.5-6.5Z',
  pause: 'M8 5.5v13M16 5.5v13',
  camera: 'M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4ZM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13',
  edit: 'M4.5 19.5 5.5 15 15.5 5l3.5 3.5-10 10ZM13.5 7l3.5 3.5',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14',
  drop: 'M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.5-6 5.5-10Z',
  alert: 'M12 4 21 19.5H3ZM12 10v4.5M12 17v.5',
  shield: 'M12 3.5 19 6v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z',
  timer: 'M12 8.5V13l3 2M9.5 3h5M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
  skip: 'M6 5.5v13l9-6.5ZM18 5.5v13',
  stop: 'M6.5 6.5h11v11h-11z',
  swap: 'M6 8.5h12l-3.5-3.5M18 15.5H6l3.5 3.5',
  pin: 'M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  report: 'M6 3.5h8.5L18.5 8v12.5H6ZM14 3.5V8.5h4.5M9 12.5h6M9 16h6',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20',
  flame: 'M12 3.2c.7 3.1 4.6 5.2 4.6 9.6a4.6 4.6 0 0 1-9.2 0c0-2.4 1.3-3.9 2.3-4.9.2 1.8 1 2.9 2.1 3.2-.4-2.6.2-5.3.2-7.9Z',
  bolt: 'M13.5 3 5.5 13.5h6L10.5 21l8-10.5h-6Z',
  heart:'M12 19.5s-7.5-4.5-7.5-10A4 4 0 0 1 12 7a4 4 0 0 1 7.5 2.5c0 5.5-7.5 10-7.5 10Z',
};

export const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name] || ''}"/></svg>`;

// ---------- toast ----------
export function toast(msg, { kind = 'info', ms = 2800 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, ms);
}

// ---------- sheets ----------
let sheetSeq = 0;
export function openSheet({ title, body, actions = {}, onOpen, onClose, size = '' }) {
  const root = document.getElementById('sheet-root');
  const id = `sheet-${++sheetSeq}`;
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet ${size}" role="dialog" aria-modal="true" aria-labelledby="${id}-t">
    <header class="sheet-head"><h2 id="${id}-t">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></header>
    <div class="sheet-body">${body}</div></div>`;
  const prevFocus = document.activeElement;
  let closed = false;
  const api = {
    el: wrap.querySelector('.sheet'),
    close() {
      if (closed) return;
      closed = true;
      wrap.classList.add('out');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => wrap.remove(), 160);
      onClose?.();
      prevFocus?.focus?.();
    },
    set(html) { wrap.querySelector('.sheet-body').innerHTML = html; },
  };
  const onKey = (e) => { if (e.key === 'Escape') api.close(); };
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap || e.target.closest('[data-close]')) { api.close(); return; }
    const a = e.target.closest('[data-act]');
    if (a && actions[a.dataset.act]) { e.preventDefault(); actions[a.dataset.act](a, e, api); }
  });
  wrap.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-submit]');
    if (f && actions[f.dataset.submit]) { e.preventDefault(); actions[f.dataset.submit](f, e, api); }
  });
  wrap.addEventListener('input', (e) => {
    const a = e.target.closest('[data-input]');
    if (a && actions[a.dataset.input]) actions[a.dataset.input](a, e, api);
  });
  wrap.addEventListener('change', (e) => {
    const a = e.target.closest('[data-change]');
    if (a && actions[a.dataset.change]) actions[a.dataset.change](a, e, api);
  });
  document.addEventListener('keydown', onKey);
  root.appendChild(wrap);
  requestAnimationFrame(() => {
    const f = wrap.querySelector('[autofocus], input, select, textarea, button:not([data-close])');
    (f || wrap.querySelector('[data-close]'))?.focus();
  });
  onOpen?.(api);
  return api;
}

export function confirmSheet({ title, text, confirm = 'Confirm', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    const api = openSheet({
      title,
      body: `<p class="lead">${text}</p><div class="btn-row end"><button class="btn ghost" data-act="no">${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-act="yes">${esc(confirm)}</button></div>`,
      actions: {
        yes: (_, __, a) => { answered = true; resolve(true); a.close(); },
        no: (_, __, a) => { answered = true; resolve(false); a.close(); },
      },
      onClose: () => { if (!answered) resolve(false); },
    });
    return api;
  });
}

export function formData(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value;
  }
  return out;
}

export const numOrNull = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

// ---------- feedback: sound, vibration, screen wake ----------
let audio = null;
export function unlockAudio() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { audio = null; }
}

export function beep(pattern = 'end', settings = {}) {
  if (settings.sound !== false && audio) {
    const tones = pattern === 'end' ? [[880, 0, 0.16], [880, 0.22, 0.16], [1175, 0.44, 0.32]] : pattern === 'tick' ? [[660, 0, 0.08]] : [[740, 0, 0.18]];
    const t0 = audio.currentTime + 0.02;
    for (const [f, at, d] of tones) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d);
      o.connect(g).connect(audio.destination);
      o.start(t0 + at); o.stop(t0 + at + d + 0.02);
    }
  }
  if (settings.vibrate !== false && navigator.vibrate) navigator.vibrate(pattern === 'end' ? [180, 80, 180, 80, 320] : [60]);
}

let wakeLock = null;
export async function keepAwake(on) {
  if (isNative()) return keepAwakeNative(on);
  try {
    if (on && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { wakeLock = null; }
}

export async function download(filename, blob) {
  if (isNative()) return shareTextFile(filename, await blob.text(), filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}

/** Progress ring: `value` of `max` as an arc that starts at the top. */
export function ring(value, max, { size = 84, stroke = 9, cls = '', label = '' } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, h = size / 2;
  const p = max ? Math.max(0, Math.min(1, value / max)) : 0;
  return `<svg class="ring ${cls}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}">
    <circle cx="${h}" cy="${h}" r="${r.toFixed(2)}" class="ring-track" stroke-width="${stroke}" fill="none"/>
    <circle cx="${h}" cy="${h}" r="${r.toFixed(2)}" class="ring-fill" stroke-width="${stroke}" fill="none" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}" transform="rotate(-90 ${h} ${h})"${p === 0 ? ' opacity="0"' : ''}/></svg>`;
}

/** Voice cues during workouts, where the device supports speech. */
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
export function speak(text, settings = {}) {
  if (!settings.voice || !canSpeak()) return;
  try {
    window.speechSynthesis.cancel();
    const u = new window.SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  } catch { /* no voice available */ }
}
