// Service worker registration, install prompt and storage persistence.
import { toast } from './ui.js';
import { isNative } from './native.js';

let deferredPrompt = null;
let installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
export const onInstallChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; emit(); });
window.addEventListener('appinstalled', () => { installed = true; deferredPrompt = null; emit(); toast('Iron Soldier is installed on this device.'); });

export function installState() {
  if (installed || isNative()) return 'installed';
  if (deferredPrompt) return 'available';
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return 'ios';
  return 'unavailable';
}

export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  emit();
  return outcome;
}

export async function registerSW() {
  // The Android app ships its files inside the APK, so it needs no offline cache.
  if (isNative() || !('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    const offerUpdate = (worker) => {
      const bar = document.getElementById('update-bar');
      if (!bar) return;
      bar.hidden = false;
      bar.querySelector('button').onclick = () => { window.__swUpdateRequested = true; worker.postMessage({ type: 'skip-waiting' }); };
    };
    if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w); });
    });
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading && window.__swUpdateRequested) { reloading = true; location.reload(); } });
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'navigate' && e.data.url) location.hash = new URL(e.data.url, location.href).hash; });
    return reg;
  } catch (e) {
    console.warn('Service worker registration failed', e);
    return null;
  }
}

export async function storageStatus() {
  const out = { persisted: null, usage: null, quota: null, native: isNative() };
  if (isNative()) out.persisted = true; // app-private storage is not evicted; it is removed only with the app
  try {
    if (navigator.storage?.persisted) out.persisted = await navigator.storage.persisted();
    if (navigator.storage?.estimate) { const e = await navigator.storage.estimate(); out.usage = e.usage; out.quota = e.quota; }
  } catch { /* not available */ }
  return out;
}

export async function requestPersist() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
