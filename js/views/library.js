// Exercise library: searchable list and exercise detail.
import { S } from '../store.js';
import { EXERCISES, EX, CATEGORIES, LEVELS, EQUIPMENT, EQUIPMENT_LABEL, REGIONS, isAvailable, variation } from '../data/exercises.js';
import { demoSVG } from '../figure.js';
import { TEMPLATES, SESSIONS, TRAINING_SESSIONS, templateFor } from '../program.js';
import { PHASES } from '../campaign.js';
import { bestSet, exerciseTimeline } from '../history.js';
import { chart } from '../charts.js';
import { esc, icon } from '../ui.js';
import { header, note, empty, panel, seg } from './common.js';
import { fmt, diffDays } from '../dates.js';
import { rerender } from '../router.js';

let q = '';
let cat = '';
let where = null;
const whereNow = () => where || (S.profile.place === 'gym' ? 'gym' : 'home');

const lvl = (ex) => `<span class="lvl" title="Difficulty ${ex.lvl} of 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= ex.lvl ? 'on' : ''}"></i>`).join('')}<span>${LEVELS[ex.lvl]}</span></span>`;

function listItems() {
  const eq = S.profile.equipment;
  const term = q.trim().toLowerCase();
  return EXERCISES.filter((e) => isAvailable(e, eq, whereNow()))
    .filter((e) => !cat || e.cat.includes(cat))
    .filter((e) => !term || e.name.toLowerCase().includes(term) || e.prim.join(' ').toLowerCase().includes(term) || e.sec.join(' ').toLowerCase().includes(term));
}

function rows() {
  const items = listItems();
  if (!items.length) return empty('No exercise matches. Try a muscle name such as "triceps".');
  return `<ul class="ex-list">${items.map((e) => `<li><a href="#/ex/${e.id}">
    <span class="ex-thumb">${demoSVG(e.id, { thumb: true, label: e.name })}</span>
    <span class="ex-info"><strong>${esc(e.name)}</strong><span class="muted">${esc(e.prim.join(', '))}</span>${lvl(e)}</span>
    ${e.equip ? `<span class="badge${e.equip === 'gym' ? ' gym' : ''}">${esc(EQUIPMENT_LABEL[e.equip])}</span>` : ''}</a></li>`).join('')}</ul>`;
}

function usage(id) {
  const out = [];
  for (const place of ['home', 'gym']) {
    for (const p of PHASES) {
      for (const s of TRAINING_SESSIONS) {
        const t = templateFor(p.n, s, place);
        const list = Array.isArray(t) ? t : t.items;
        if (list.some((x) => x.ex === id || x.alt?.ex === id)) out.push(`${place === 'gym' ? 'gym ' : ''}phase ${p.n} ${SESSIONS[s].short.toLowerCase()}`);
      }
    }
  }
  return out;
}

export const libraryView = {
  id: 'library',
  render() {
    const eq = S.profile.equipment;
    const owned = Object.keys(EQUIPMENT).filter((k) => eq[k]);
    return `<div class="screen">
      ${header('Exercise library', { back: '#/more', sub: whereNow() === 'gym' ? `${EXERCISES.filter((e) => isAvailable(e, eq, 'gym')).length} exercises for the gym: weights, cables, machines and bodyweight.` : `${EXERCISES.filter((e) => isAvailable(e, eq)).length} exercises you can do at home with ${owned.length ? `your bodyweight, ${owned.map((k) => EQUIPMENT[k].toLowerCase()).join(' and ')}` : 'your bodyweight and household furniture'}.` })}
      <div class="field">${seg('where', [['home', 'Home'], ['gym', 'Gym']], whereNow(), 'where')}</div>
      <label class="search"><span class="sr-only">Search exercises</span>${icon('search')}<input type="search" placeholder="Search by name or muscle" value="${esc(q)}" data-input="search" autocomplete="off"></label>
      <div class="chips scroll" role="toolbar" aria-label="Category">
        <button class="chip${!cat ? ' on' : ''}" data-act="cat" data-c="">All</button>
        ${CATEGORIES.map(([k, l]) => `<button class="chip${cat === k ? ' on' : ''}" data-act="cat" data-c="${k}">${l}</button>`).join('')}
      </div>
      <div id="ex-rows">${rows()}</div>
      ${!owned.length && whereNow() === 'home' ? `<p class="muted small">Pull-up bar, band and dumbbell exercises appear here when you add that equipment in <a href="#/profile">Profile</a>.</p>` : ''}
    </div>`;
  },
  actions: {
    search(el) { q = el.value; document.getElementById('ex-rows').innerHTML = rows(); },
    cat(el) { cat = el.dataset.c; rerender(); },
    where(el) { where = el.value === 'gym' ? 'gym' : 'home'; rerender(); },
  },
};

export const exerciseView = {
  id: 'library',
  render(ctx) {
    const ex = EX[ctx.params[0]];
    if (!ex) return `<div class="screen">${header('Exercise', { back: '#/library' })}${empty('This exercise does not exist.')}</div>`;
    const easier = variation(ex.easier), harder = variation(ex.harder);
    const v = (x) => (x?.id ? `<a href="#/ex/${x.id}">${esc(x.name)}</a>` : esc(x?.text || '–'));
    const best = bestSet(ex.id);
    const tl = exerciseTimeline(ex.id);
    const start = S.profile.startDate;
    const used = usage(ex.id);
    const catNames = ex.cat.map((c) => CATEGORIES.find(([k]) => k === c)?.[1]).filter(Boolean);
    return `<div class="screen">
      ${header(esc(ex.name), { back: '#/library', sub: esc(catNames.join(', ')) })}
      <div class="ex-top">${lvl(ex)}${ex.equip ? `<span class="badge${ex.equip === 'gym' ? ' gym' : ''}">${esc(EQUIPMENT_LABEL[ex.equip])}</span>` : ''}${ex.load === 'kg' ? `<span class="badge">Weighted${ex.perHand ? ', kg per hand' : ''}</span>` : ''}${ex.per ? `<span class="badge">Counted ${ex.per === 'position' ? 'per position' : `per ${ex.per}`}</span>` : ''}</div>
      <div class="demo-wrap large">${demoSVG(ex.id, { label: `${ex.name} demonstration` })}</div>
      <p class="lead">${esc(ex.desc)}</p>
      ${ex.needs ? note('info', `Needs: ${esc(ex.needs)}.`) : ''}
      ${ex.prereq ? note('info', `Unlocks in the plan after ${ex.prereq.reps} ${EX[ex.prereq.ex].unit === 'sec' ? 'seconds' : 'reps'} in one set of ${esc(EX[ex.prereq.ex].name.toLowerCase())}. Your best: ${bestSet(ex.prereq.ex) ?? 'not logged yet'}.`) : ''}
      <div class="cols2">
        ${panel('Target muscles', `<p><strong>Primary:</strong> ${esc(ex.prim.join(', '))}</p>${ex.sec.length ? `<p><strong>Secondary:</strong> ${esc(ex.sec.join(', '))}</p>` : ''}${ex.regions.length ? `<p class="muted small">Loads: ${ex.regions.map((r) => esc(REGIONS[r].toLowerCase())).join(', ')}</p>` : ''}`)}
        ${panel('Variations', `<p><strong>Easier:</strong> ${v(easier)}</p><p><strong>Harder:</strong> ${v(harder)}</p>`)}
      </div>
      ${panel('Instructions', `<ol class="steps">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`)}
      <div class="cols2">
        ${panel('Correct technique', `<ul class="ticks">${ex.cues.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`)}
        ${panel('Common mistakes', `<ul class="crosses">${ex.mistakes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`)}
      </div>
      ${panel('Your record', best == null ? '<p class="muted">Not logged yet. Your first set becomes your starting reference.</p>'
        : `<p>${ex.load === 'kg' ? `Best estimated one-rep max: <strong>${best} kg</strong>` : `Best single set: <strong>${best}${ex.unit === 'sec' ? ' s' : ' reps'}</strong>`}${ex.per && ex.per !== 'position' ? ` ${ex.per === 'leg' ? 'per leg' : ex.per === 'arm' ? 'per arm' : 'per side'}` : ''}, over ${tl.length} session${tl.length === 1 ? '' : 's'}.</p>
          ${ex.load === 'kg' ? '<p class="muted small">Estimated from your heaviest sets with the Epley formula: weight × (1 + reps ÷ 30).</p>' : ''}
          ${tl.length > 1 ? chart({ label: `${ex.name}: ${ex.load === 'kg' ? 'estimated one-rep max' : 'best set'} per session`, height: 160, xMin: 1, xMax: 181, series: [{ points: tl.map((r) => ({ x: diffDays(start, r.date) + 1, y: r.best, title: `${fmt.short(r.date)}: ${r.best}` })) }], xTicks: [{ x: 1, label: 'Day 1' }, { x: 90, label: '90' }, { x: 180, label: '180' }] }) : ''}`)}
      ${used.length ? `<p class="muted small">In your plan: ${esc(used.join(', '))}.</p>` : ''}
    </div>`;
  },
};
