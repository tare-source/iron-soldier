// App shell: boot, routing, navigation and global event delegation.
import { loadAll, S, onChange } from './store.js';
import { setTodayOverride, getTodayOverride, fmt, todayKey } from './dates.js';
import { startNotifications, reschedule } from './notifications.js';
import { registerSW, onInstallChange } from './pwa.js';
import { icon, esc, toast } from './ui.js';
import { resetCharts, drawCharts } from './charts.js';
import { startDemos } from './figure.js';
import { setRenderer, parseHash } from './router.js';
import { isNative, initBackButton, updateHomeWidget } from './native.js';
import { widgetData } from './widget.js';

import dashboard from './views/dashboard.js';
import player from './views/player.js';
import calendar from './views/calendar.js';
import campaign from './views/campaign.js';
import day from './views/mission.js';
import { libraryView, exerciseView } from './views/library.js';
import progress from './views/progress.js';
import analytics from './views/analytics.js';
import nutrition from './views/nutrition.js';
import recovery from './views/recovery.js';
import alerts from './views/alerts.js';
import profile from './views/profile.js';
import plan from './views/plan.js';
import report from './views/report.js';
import tests from './views/tests.js';
import rank from './views/rank.js';
import quick from './views/quick.js';
import { moreView, setupView } from './views/more.js';

const ROUTES = [
  [/^$/, dashboard, 'Command'],
  [/^workout$/, player, 'Workout'],
  [/^mission\/(today|\d{4}-\d{2}-\d{2})$/, day, 'Mission'],
  [/^calendar$/, calendar, 'Calendar'],
  [/^campaign$/, campaign, 'Campaign'],
  [/^library$/, libraryView, 'Library'],
  [/^ex\/([a-z0-9_]+)$/, exerciseView, 'Exercise'],
  [/^progress$/, progress, 'Transformation'],
  [/^analytics$/, analytics, 'Analytics'],
  [/^nutrition$/, nutrition, 'Nutrition'],
  [/^recovery$/, recovery, 'Recovery'],
  [/^alerts$/, alerts, 'Reminders'],
  [/^profile$/, profile, 'Profile'],
  [/^plan$/, plan, 'Training plan'],
  [/^report$/, report, 'Report'],
  [/^tests$/, tests, 'Fitness tests'],
  [/^rank$/, rank, 'Rank'],
  [/^quick$/, quick, 'Quick mission'],
  [/^more$/, moreView, 'More'],
  [/^setup$/, setupView, 'Setup'],
];

const TABS = [
  { id: 'command', label: 'Command', href: '#/', icon: 'home', match: ['', 'calendar', 'campaign', 'mission'] },
  { id: 'mission', label: 'Mission', href: '#/workout', icon: 'target', match: ['workout', 'quick'] },
  { id: 'nutrition', label: 'Nutrition', href: '#/nutrition', icon: 'bowl', match: ['nutrition'] },
  { id: 'progress', label: 'Progress', href: '#/progress', icon: 'chart', match: ['progress', 'analytics', 'report', 'tests', 'rank'] },
  { id: 'more', label: 'More', href: '#/more', icon: 'more', match: ['more', 'library', 'ex', 'recovery', 'alerts', 'profile', 'plan', 'setup'] },
];

const RAIL = [
  ['#/', 'home', 'Command', ['']], ['#/workout', 'target', 'Workout', ['workout']], ['#/calendar', 'calendar', 'Calendar', ['calendar', 'mission']],
  ['#/campaign', 'map', 'Campaign', ['campaign']], ['#/library', 'book', 'Exercises', ['library', 'ex']], ['#/progress', 'chart', 'Transformation', ['progress', 'tests', 'report']], ['#/rank', 'shield', 'Rank', ['rank']],
  ['#/analytics', 'chart', 'Analytics', ['analytics']], ['#/nutrition', 'bowl', 'Nutrition', ['nutrition']], ['#/recovery', 'moon', 'Recovery', ['recovery']],
  ['#/alerts', 'bell', 'Reminders', ['alerts']], ['#/profile', 'user', 'Profile', ['profile', 'plan']],
];

let current = null;
let ctx = null;
let cleanup = null;

function match(path) {
  for (const [re, view, title] of ROUTES) {
    const m = path.match(re);
    if (m) return { view, title, params: m.slice(1) };
  }
  return null;
}

function nav(path) {
  const head = path.split('/')[0];
  const live = S.active && S.active.stage !== 'summary' && S.active.stage !== 'brief';
  document.getElementById('tabbar').innerHTML = TABS.map((t) => {
    const on = t.match.includes(head);
    return `<a href="${t.href}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}>${icon(t.icon)}<span>${t.label}</span>${t.id === 'mission' && live ? '<i class="live-dot" aria-label="in progress"></i>' : ''}</a>`;
  }).join('');
  document.getElementById('rail').innerHTML = `<a class="rail-mark" href="#/"><span>OPERATION</span><strong>IRON SOLDIER</strong></a>
    <nav aria-label="Sections">${RAIL.map(([href, ic, label, m]) => `<a href="${href}" class="${m.includes(head) ? 'on' : ''}">${icon(ic)}<span>${label}</span>${href === '#/workout' && live ? '<i class="live-dot"></i>' : ''}</a>`).join('')}</nav>`;
}

function render({ keepScroll = false } = {}) {
  const { path, query } = parseHash();
  if (!S.profile.onboarded && path !== 'setup') { location.replace('#/setup'); return; }
  const m = match(path) || match('');
  const main = document.getElementById('view');
  const scroll = keepScroll ? window.scrollY : 0;
  const active = document.activeElement;
  const activeId = keepScroll && active && main.contains(active) ? active.id || (active.name ? `[name="${active.name}"]` : null) : null;
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  current = m.view;
  ctx = { params: m.params, query, path };
  resetCharts();
  try {
    main.innerHTML = current.render(ctx);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="screen"><div class="note stop">This screen failed to load: ${esc(e.message)}. Your data is safe. <a href="#/">Back to Command</a></div></div>`;
  }
  document.title = path === '' ? 'Operation Iron Soldier' : `${m.title} | Iron Soldier`;
  nav(path);
  drawCharts(main);
  startDemos(main);
  if (keepScroll) {
    window.scrollTo(0, scroll);
    if (activeId) { const el = activeId.startsWith('[') ? main.querySelector(activeId) : document.getElementById(activeId); el?.focus?.({ preventScroll: true }); }
  } else {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  // Mount after restoring scroll, so a view can move the page itself (the workout jumps to the top on each new step).
  Promise.resolve(current.mount?.(main, ctx)).then((c) => { if (typeof c === 'function') cleanup = c; });
}

function delegate() {
  const main = document.getElementById('view');
  const call = (name, el, e) => {
    const fn = current?.actions?.[name];
    if (!fn) return false;
    Promise.resolve(fn.call(current.actions, el, e, ctx)).catch((err) => { console.error(err); toast(`Something went wrong: ${err.message}`, { kind: 'error' }); });
    return true;
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !(main.contains(el) || el.closest('.player-bar'))) return;
    if (call(el.dataset.act, el, e)) e.preventDefault();
  });
  main.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-submit]');
    if (f && call(f.dataset.submit, f, e)) e.preventDefault();
  });
  main.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (el) call(el.dataset.change, el, e);
  });
  main.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (el) call(el.dataset.input, el, e);
  });
}

function simulatedBanner() {
  const bar = document.getElementById('sim-bar');
  const k = getTodayOverride();
  if (!k) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.innerHTML = `Test mode: the app is using the simulated date ${esc(fmt.full(k))}. <a href="?today=off#/">Use the real date</a>`;
}

async function boot() {
  const qs = new URLSearchParams(location.search);
  const sim = qs.get('today');
  if (sim === 'off') sessionStorage.removeItem('iron-today');
  else if (sim) sessionStorage.setItem('iron-today', sim);
  setTodayOverride(sessionStorage.getItem('iron-today'));
  simulatedBanner();
  try {
    await loadAll();
  } catch (e) {
    document.getElementById('view').innerHTML = `<div class="screen"><div class="note stop">The local database could not be opened (${esc(e.message)}). Private browsing modes can block storage. Close other tabs of this app and reload.</div></div>`;
    return;
  }
  setRenderer(render);
  delegate();
  window.addEventListener('hashchange', () => render());
  let resizeT = null;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => drawCharts(document.getElementById('view')), 150); });
  let resched = null;
  onChange(() => { clearTimeout(resched); resched = setTimeout(reschedule, 300); });
  // Android home-screen widget: refresh after data changes and when the app comes back to the front.
  if (isNative()) {
    let wt = null;
    const pushWidget = () => { clearTimeout(wt); wt = setTimeout(() => { try { updateHomeWidget(widgetData()); } catch (e) { console.warn(e); } }, 600); };
    onChange(pushWidget);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pushWidget(); });
    pushWidget();
  }
  onInstallChange(() => { if (ctx?.path === 'profile' || ctx?.path === '') render({ keepScroll: true }); });
  // Re-render the dashboard after midnight so the day rolls over without a reload.
  let lastDay = todayKey();
  setInterval(() => { if (todayKey() !== lastDay) { lastDay = todayKey(); if (current !== player) render({ keepScroll: true }); } }, 60000);
  render();
  registerSW();
  startNotifications();
  if (isNative()) initBackButton();
  // Read-only hook used by the automated test suite (tests/e2e.py).
  window.__iron = { view: () => current, ctx: () => ctx, routeExists: (p) => !!match(p) };
}

boot();
