// Service worker: offline cache, background reminder check and notification clicks.
const VERSION = 'iron-soldier-v4';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/badge-96.png',
  './js/main.js', './js/router.js', './js/pwa.js', './js/db.js', './js/store.js', './js/dates.js', './js/campaign.js', './js/program.js',
  './js/history.js', './js/workout.js', './js/notifications.js', './js/nutrition.js', './js/recovery.js', './js/backup.js', './js/charts.js',
  './js/figure.js', './js/ui.js', './js/native.js', './js/data/exercises.js', './js/data/demos.js', './js/data/muscles.js',
  './js/ranks.js', './js/orders.js', './js/medals.js', './js/quick.js', './js/barcode.js', './js/widget.js', './js/vendor/zxing.min.js',
  './js/anatomy.js', './js/mascot.js', './js/coach.js', './js/gym.js', './js/foodphoto.js', './js/views/celebrate.js',
  './fonts/saira-latin.woff2', './fonts/saira-latin-ext.woff2', './fonts/saira-stencil-latin.woff2', './fonts/saira-stencil-latin-ext.woff2',
  './icons/soldier-ready.png', './icons/soldier-salute.png', './icons/soldier-cheer.png', './icons/soldier-think.png', './icons/soldier-eat.png', './icons/soldier-sleep.png', './icons/soldier-worried.png',
  './js/views/common.js', './js/views/dashboard.js', './js/views/player.js', './js/views/calendar.js', './js/views/campaign.js',
  './js/views/mission.js', './js/views/library.js', './js/views/progress.js', './js/views/analytics.js', './js/views/nutrition.js',
  './js/views/recovery.js', './js/views/alerts.js', './js/views/profile.js', './js/views/plan.js', './js/views/report.js',
  './js/views/tests.js', './js/views/more.js', './js/views/rank.js', './js/views/quick.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => (self.registration.active ? null : self.skipWaiting())));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data?.type === 'skip-waiting') self.skipWaiting(); });

// Network first (fresh when online), cache as the offline fallback.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const isNav = req.mode === 'navigate';
    const key = isNav ? './index.html' : req;
    try {
      const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3500))]);
      if (res.ok && res.type === 'basic') cache.put(key, res.clone());
      return res;
    } catch {
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return hit;
      if (isNav) return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});

// ---------- reminders while the app is closed (Periodic Background Sync, where supported) ----------
function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('iron-soldier');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onupgradeneeded = () => { r.transaction.abort(); reject(new Error('no database')); };
  });
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function deliverDue() {
  let db;
  try { db = await openDB(); } catch { return; }
  try {
    const row = await req(db.transaction('kv').objectStore('kv').get('notifQueue'));
    const queue = row?.value || [];
    const now = Date.now();
    for (const item of queue) {
      if (item.realAt > now || now - item.realAt > 2 * 3600 * 1000) continue;
      const seen = await req(db.transaction('notiflog').objectStore('notiflog').get(item.key));
      if (seen) continue;
      await self.registration.showNotification(item.msg.title, {
        body: item.msg.body, tag: item.tag, icon: `./icons/soldier-${item.msg.mood || 'ready'}.png`, badge: './icons/badge-96.png', data: { url: item.msg.url || './#/' },
        actions: (ACTIONS[item.msg.actions] || []).map((a) => ({ action: a.id, title: a.title })),
      });
      await req(db.transaction('notiflog', 'readwrite').objectStore('notiflog').put({ key: item.key, status: 'shown-bg', loggedAt: now }));
    }
  } finally { db.close(); }
}

self.addEventListener('periodicsync', (e) => { if (e.tag === 'iron-reminders') e.waitUntil(deliverDue()); });

// Reminder buttons: the same set the page uses (js/notifications.js ACTIONS), and where each one leads.
const ACTIONS = {
  MISSION: [{ id: 'start', title: 'Start mission' }],
  WATER: [{ id: 'w250', title: '+250 ml' }, { id: 'w500', title: '+500 ml' }],
  FOOD: [{ id: 'photo', title: 'Photo of a meal' }, { id: 'log', title: 'Log food' }],
};
const ACTION_URL = { start: './#/workout?start=today', w250: './#/nutrition?water=250', w500: './#/nutrition?water=500', photo: './#/nutrition?snap=1', log: './#/nutrition' };

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(ACTION_URL[e.action] || e.notification.data?.url || './#/', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) {
        await w.focus();
        w.postMessage({ type: 'navigate', url });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
