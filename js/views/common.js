// Markup helpers shared by views.
import { esc, icon } from '../ui.js';
import { S, saveActive } from '../store.js';
import { createSession } from '../workout.js';
import { go } from '../router.js';
import { confirmSheet } from '../ui.js';
import { dayInfo } from '../campaign.js';
import { fmt } from '../dates.js';

export function header(title, { sub = '', back = '', right = '' } = {}) {
  return `<header class="screen-head">
    ${back ? `<a class="back" href="${back}">${icon('left')}<span>Back</span></a>` : ''}
    <div class="screen-title"><h1>${title}</h1>${right}</div>
    ${sub ? `<p class="sub">${sub}</p>` : ''}
  </header>`;
}

export function panel(title, body, { meta = '', cls = '', id = '' } = {}) {
  return `<section class="panel ${cls}"${id ? ` id="${id}"` : ''}>
    ${title ? `<div class="panel-head"><h2>${title}</h2>${meta ? `<div class="panel-meta">${meta}</div>` : ''}</div>` : ''}
    ${body}
  </section>`;
}

export const note = (kind, text, extra = '') => `<div class="note ${kind}">${text}${extra}</div>`;
export const empty = (text, action = '') => `<div class="empty"><p>${text}</p>${action}</div>`;

export function stat(label, value, sub = '') {
  return `<div class="stat"><span class="stat-label">${label}</span><span class="stat-value">${value}</span>${sub ? `<span class="stat-sub">${sub}</span>` : ''}</div>`;
}

export function seg(name, options, value, act = '') {
  return `<div class="seg" role="radiogroup">${options.map(([v, l]) => `<label class="seg-opt${String(v) === String(value) ? ' on' : ''}"><input type="radio" name="${name}" value="${esc(v)}"${String(v) === String(value) ? ' checked' : ''}${act ? ` data-change="${act}"` : ''}><span>${l}</span></label>`).join('')}</div>`;
}

export function toggle(name, checked, label, act = '', extra = '') {
  return `<label class="switch"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}${act ? ` data-change="${act}"` : ''} ${extra}><span class="track" aria-hidden="true"></span><span class="switch-label">${label}</span></label>`;
}

export const scale = (name, value, labels = ['1', '2', '3', '4', '5']) =>
  `<div class="scale" role="radiogroup">${labels.map((l, i) => `<label class="scale-opt${Number(value) === i + 1 ? ' on' : ''}"><input type="radio" name="${name}" value="${i + 1}"${Number(value) === i + 1 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;

/** Start (or resume) the mission for a day and open the workout. */
export async function startMission(key, opts = {}) {
  if (S.active) {
    const activeRoutine = S.active.plan.session === 'stretch' ? S.active.plan.routine : null;
    if (S.active.key === key && !opts.session && !opts.plan && (opts.routine || null) === activeRoutine) { go('workout'); return; }
    const info = dayInfo(S.active.key);
    const ok = await confirmSheet({
      title: 'Mission in progress',
      text: `You have an unfinished mission (${esc(S.active.plan.title)}, ${fmt.day(S.active.key)}${info.n ? `, day ${info.n}` : ''}). Discard it and start this one?`,
      confirm: 'Discard and start', cancel: 'Keep it', danger: true,
    });
    if (!ok) { go('workout'); return; }
  }
  const sess = createSession(key, opts);
  await saveActive(sess);
  go('workout');
}

export const statusLabel = {
  complete: 'Completed', partial: 'Partly done', missed: 'Missed', today: 'Today', future: 'Planned',
  rest: 'Recovery day', 'rest-taken': 'Rest day taken', paused: 'Paused', before: 'Before start', after: 'After campaign', buffer: 'Recovery day',
};
