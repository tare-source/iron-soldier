// Bridge to the Android app (Capacitor). In a normal browser every function here is inert.

export const isNative = () => !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());

const cache = {};
export function plugin(name) {
  if (!isNative()) return null;
  if (cache[name]) return cache[name];
  const C = window.Capacitor;
  cache[name] = (C.Plugins && C.Plugins[name]) || (typeof C.registerPlugin === 'function' ? C.registerPlugin(name) : null);
  return cache[name];
}

/** Save text through Android's share sheet (Drive, Files, email…), since WebView cannot download blobs. */
export async function shareTextFile(filename, text, title) {
  const fs = plugin('Filesystem');
  const share = plugin('Share');
  await fs.writeFile({ path: filename, data: text, directory: 'CACHE', encoding: 'utf8' });
  const { uri } = await fs.getUri({ path: filename, directory: 'CACHE' });
  await share.share({ title: title || filename, url: uri, dialogTitle: 'Save or send the file' });
}

/**
 * Android Back: close an open panel first, then go to the previous screen; on the main screen
 * send the app to the background (instead of closing it) so running timers survive.
 */
export function initBackButton() {
  const app = plugin('App');
  if (!app) return;
  app.addListener('backButton', ({ canGoBack }) => {
    const sheet = document.querySelector('.sheet-backdrop:not(.out) [data-close]');
    if (sheet) { sheet.click(); return; }
    const atHome = !location.hash || location.hash === '#/' || location.hash === '#';
    if (!atHome && canGoBack) history.back();
    else if (!atHome) location.hash = '#/';
    else app.minimizeApp();
  });
}

export async function keepAwakeNative(on) {
  const k = plugin('KeepAwake');
  if (!k) return;
  try { if (on) await k.keepAwake(); else await k.allowSleep(); } catch { /* not available */ }
}

/** Rest countdown on the lock screen and in the notification shade (Android app only). `endAt` is wall-clock ms. */
export async function restCountdown(endAt, title, body) {
  const t = plugin('RestTimer');
  if (!t) return;
  try { if (endAt) await t.start({ endAt, title, body }); else await t.stop(); } catch { /* notifications off */ }
}

/** Send the home-screen widget its data (Android app only). */
export async function updateHomeWidget(data) {
  const w = plugin('HomeWidget');
  if (!w) return;
  try { await w.update({ data: JSON.stringify(data) }); } catch { /* no widget support */ }
}
