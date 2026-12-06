// The moment after a mission: the Soldier celebrates, XP counts up, and new records, medals and the
// progress to the next rank are shown. Everything on it comes from the saved workout and your history.
import { S } from '../store.js';
import { rankState, rankBadge } from '../ranks.js';
import { earnedMedals, ribbon, MEDAL } from '../medals.js';
import { streak } from '../history.js';
import { soldier } from '../mascot.js';
import { esc, num, icon, beep } from '../ui.js';
import { duration } from '../dates.js';

/** What the celebration compares: taken just before and just after a workout is saved. */
export function snapshot() {
  const r = rankState();
  return { xp: r.xp, rank: r.rank, next: r.next, strength: r.strength, medals: earnedMedals().map((m) => m.id), streak: streak() };
}

const progressTo = (snap, next) => (next ? Math.max(0, Math.min(1, Math.min(snap.strength / (next.str || 1), snap.xp / next.xp))) : 1);
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function celebrate({ rec, before, after }) {
  document.querySelector('.celebrate')?.remove();
  const promoted = after.rank.n > before.rank.n;
  const gained = Math.max(0, after.xp - before.xp);
  const newMedals = after.medals.filter((id) => !before.medals.includes(id)).map((id) => MEDAL[id]).filter(Boolean);
  const prs = rec.prs || [];
  const mood = promoted ? 'salute' : prs.length ? 'flex' : rec.status === 'complete' ? 'cheer' : 'ready';
  const title = rec.extra ? 'Extra session done' : rec.status === 'complete' ? (rec.mode === 'routine' ? 'Recovery done' : 'Mission accomplished') : 'Partly done';
  const fromP = promoted ? 0 : progressTo(before, after.next);
  const toP = progressTo(after, after.next);
  const rb = earnedMedals().slice(-2).map((m) => m.ribbon);
  const colors = ['#E3AC3E', '#F7CE6E', '#E5484F', '#46C17A', '#59B4F5', '#EEE8DA'];
  const confetti = reduced() ? '' : [...Array(30)].map((_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % colors.length]};animation-delay:${((i * 53) % 900) / 1000}s;animation-duration:${2.2 + ((i * 29) % 12) / 10}s;transform:rotate(${(i * 47) % 360}deg)"></i>`).join('');

  const el = document.createElement('div');
  el.className = 'celebrate';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'cel-t');
  el.innerHTML = `<div class="cel-confetti" aria-hidden="true">${confetti}</div>
    <div class="cel-card">
      ${soldier({ mood, rank: after.rank.n, ribbons: rb, size: 132, label: 'Soldier celebrating' })}
      <h2 id="cel-t" class="cel-title">${title}</h2>
      <p class="cel-sub">${esc(rec.title || '')}${rec.n ? `, day ${rec.n}` : ''}</p>
      <div class="cel-stats">
        <div class="cel-stat xp">${icon('bolt')}<strong data-count="${gained}">${reduced() ? `+${gained}` : '+0'}</strong><small>XP earned</small></div>
        <div class="cel-stat streak">${icon('flame')}<strong>${after.streak}</strong><small>${after.streak === 1 ? 'day streak' : 'days streak'}</small></div>
        <div class="cel-stat time">${icon('timer')}<strong>${duration(rec.durationSec || 0)}</strong><small>time</small></div>
      </div>
      ${promoted ? `<div class="cel-promo">${rankBadge(after.rank.n, { size: 64, glow: true })}<p>Promoted to <strong>${esc(after.rank.name)}</strong></p></div>` : ''}
      ${prs.length ? `<div class="cel-block"><h3>New records</h3><ul class="cel-prs">${prs.map((p) => `<li>${esc(p.name)} <strong>${p.value}${p.unit === 'sec' ? ' s' : p.unit === 'kg' ? ' kg' : ''}</strong></li>`).join('')}</ul></div>` : ''}
      ${newMedals.length ? `<div class="cel-block"><h3>${newMedals.length === 1 ? 'New medal' : 'New medals'}</h3><ul class="cel-medals">${newMedals.map((m) => `<li>${ribbon(m, true, { w: 54, h: 18 })}<span>${esc(m.name)}</span></li>`).join('')}</ul></div>` : ''}
      ${after.next ? `<div class="cel-next"><div class="cel-next-row"><span>Next rank: ${esc(after.next.name)}</span><span>${Math.round(toP * 100)}%</span></div>
        <div class="bar"><span style="width:${(fromP * 100).toFixed(1)}%" data-to="${(toP * 100).toFixed(1)}"></span></div></div>` : ''}
      <button class="btn primary xl cmd" type="button" data-cel="close">CONTINUE</button>
    </div>`;
  document.body.appendChild(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); document.getElementById('view')?.focus({ preventScroll: true }); };
  el.addEventListener('click', (e) => { if (e.target.closest('[data-cel=close]')) close(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  // Leaving the screen (back button, a reminder link) closes it too; wait for the navigation that opened it.
  setTimeout(() => window.addEventListener('hashchange', () => { if (el.isConnected) close(); }, { once: true }), 400);
  requestAnimationFrame(() => {
    el.querySelector('[data-cel=close]')?.focus({ preventScroll: true });
    const b = el.querySelector('.cel-next .bar > span');
    if (b) setTimeout(() => { b.style.width = `${b.dataset.to}%`; }, 250);
    const n = el.querySelector('[data-count]');
    if (n && !reduced()) {
      const target = Number(n.dataset.count), t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 900); n.textContent = `+${Math.round(target * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  });
  if (rec.status === 'complete') beep('tick', S.settings);
}
