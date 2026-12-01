// Training plan editor: change sets, reps, rest and exercises per phase and day.
import { S, savePlan } from '../store.js';
import { PHASES, dayInfo } from '../campaign.js';
import { TEMPLATES, SESSIONS, TRAINING_SESSIONS, templateFor, isCustomised, fmtRange, planKey, GYM_FOCUS } from '../program.js';
import { EX, EXERCISES, CATEGORIES, LEVELS, isAvailable } from '../data/exercises.js';
import { todayKey } from '../dates.js';
import { esc, icon, toast, openSheet, confirmSheet } from '../ui.js';
import { header, panel, note, seg } from './common.js';
import { rerender } from '../router.js';

let phase = null;
let session = 'chest';
let place = null;

const pk = () => planKey(phase, session, place);
async function update(fn) {
  const t = templateFor(phase, session, place);
  fn(t);
  await savePlan({ ...S.plan, [pk()]: t });
  rerender();
}

function picker(onPick, { unit } = {}) {
  let cat = '';
  const eq = S.profile.equipment;
  const list = () => EXERCISES.filter((e) => isAvailable(e, eq, place) && !e.cat.includes('mobility') && (!cat || e.cat.includes(cat)) && (!unit || e.unit === unit || true));
  const html = () => `<div class="chips scroll">${[['', 'All'], ...CATEGORIES.filter(([k]) => k !== 'mobility')].map(([k, l]) => `<button class="chip${cat === k ? ' on' : ''}" data-act="cat" data-c="${k}">${l}</button>`).join('')}</div>
    <ul class="pick-list">${list().map((e) => `<li><button class="pick" data-act="pick" data-ex="${e.id}"><span>${esc(e.name)}</span><span class="muted small">${e.equip === 'gym' ? 'Gym, ' : ''}${LEVELS[e.lvl]}${e.unit === 'sec' ? ', timed' : ''}</span></button></li>`).join('')}</ul>`;
  openSheet({
    title: 'Choose an exercise', size: 'wide', body: html(),
    actions: {
      cat(el, _, api) { cat = el.dataset.c; api.set(html()); },
      pick(el, _, api) { api.close(); onPick(el.dataset.ex); },
    },
  });
}

export default {
  id: 'plan',
  render() {
    if (phase == null) phase = dayInfo(todayKey()).phase?.n || 1;
    if (place == null) place = S.profile.place || 'home';
    const t = templateFor(phase, session, place);
    const custom = isCustomised(phase, session, place);
    let body;
    if (Array.isArray(t)) {
      body = `<ol class="plan-list">${t.map((s, i) => {
        const ex = EX[s.ex];
        return `<li><div class="pl-head"><a href="#/ex/${s.ex}"><strong>${esc(ex.name)}</strong></a>${s.alt ? `<small>until unlocked: ${esc(EX[s.alt.ex].name.toLowerCase())}</small>` : ''}</div>
          <div class="pl-fields">
            <label>Sets <input type="number" min="1" max="8" value="${s.sets}" data-change="num" data-i="${i}" data-f="sets"></label>
            <label>${ex.unit === 'sec' ? 'Seconds' : 'Reps'}${ex.load === 'kg' ? ' (weight set by progress)' : ''} <input type="number" min="1" max="300" value="${s.reps[0]}" data-change="num" data-i="${i}" data-f="r0"> to <input type="number" min="1" max="300" value="${s.reps[1]}" data-change="num" data-i="${i}" data-f="r1"></label>
            <label>Rest <input type="number" min="0" max="300" step="5" value="${s.rest}" data-change="num" data-i="${i}" data-f="rest"> s</label>
            <label>Tempo <input type="text" maxlength="7" value="${esc(s.tempo || '')}" placeholder="3-1-1" data-change="tempo" data-i="${i}" size="6"></label>
          </div>
          <div class="pl-actions">
            <button class="btn ghost sm" data-act="replace" data-i="${i}">${icon('swap')} Replace</button>
            <button class="icon-btn" data-act="move" data-i="${i}" data-d="-1" aria-label="Move up"${i === 0 ? ' disabled' : ''}>${icon('left', 'up')}</button>
            <button class="icon-btn" data-act="move" data-i="${i}" data-d="1" aria-label="Move down"${i === t.length - 1 ? ' disabled' : ''}>${icon('right', 'down')}</button>
            <button class="icon-btn" data-act="remove" data-i="${i}" aria-label="Remove ${esc(ex.name)}">${icon('trash')}</button>
          </div></li>`;
      }).join('')}</ol>
      <button class="btn ghost" data-act="add">${icon('plus')} Add exercise</button>`;
    } else {
      body = `<div class="pl-fields wide">
          <label>Rounds <input type="number" min="1" max="8" value="${t.rounds}" data-change="cnum" data-f="rounds"></label>
          <label>Round rest <input type="number" min="30" max="300" step="5" value="${t.restRound[0]}" data-change="cnum" data-f="rr0"> to <input type="number" min="30" max="300" step="5" value="${t.restRound[1]}" data-change="cnum" data-f="rr1"> s</label></div>
        <ol class="plan-list">${t.items.map((it, i) => {
          const ex = EX[it.ex];
          return `<li><div class="pl-head"><strong>${esc(ex.name)}</strong></div><div class="pl-fields"><label>${ex.unit === 'sec' ? 'Seconds' : 'Reps'} <input type="number" min="1" max="300" value="${it.reps}" data-change="cnum" data-i="${i}" data-f="amount"></label></div>
            <div class="pl-actions"><button class="btn ghost sm" data-act="replace" data-i="${i}">${icon('swap')} Replace</button><button class="icon-btn" data-act="remove" data-i="${i}" aria-label="Remove">${icon('trash')}</button></div></li>`;
        }).join('')}</ol><button class="btn ghost" data-act="add">${icon('plus')} Add station</button>`;
    }
    return `<div class="screen">
      ${header('Training plan', { back: '#/profile', sub: 'Changes apply from the next workout of that phase and day. Your history is not affected.' })}
      <div class="field"><span>Phase</span>${seg('phase', PHASES.map((p) => [p.n, `${p.n}`]), phase, 'phase')}</div>
      <p class="muted small">Phase ${phase}: ${PHASES[phase - 1].name}, days ${PHASES[phase - 1].from}–${PHASES[phase - 1].to}.</p>
      <div class="field"><span>Day</span>${seg('session', TRAINING_SESSIONS.map((s) => [s, SESSIONS[s].short]), session, 'session')}</div>
      <div class="field"><span>Plan</span>${seg('place', [['home', 'Home'], ['gym', 'Gym']], place, 'place')}</div>
      ${place === 'gym' ? `<p class="muted small">Gym ${esc(SESSIONS[session].short.toLowerCase())}: ${esc(GYM_FOCUS[session] || SESSIONS[session].focus)}. Weights rise by themselves once every set reaches the top of the rep range.</p>` : ''}
      ${session === 'back' && place !== 'gym' ? note('limit', 'Without pulling equipment the back and biceps are limited. Mark a pull-up bar, band or dumbbells in Profile and pulling exercises are added automatically.') : ''}
      ${panel(`${SESSIONS[session].name}${place === 'gym' ? ' (gym)' : ''}, phase ${phase}`, body, { meta: custom ? '<button class="btn link sm" data-act="reset">Reset to default</button>' : 'Default plan' })}
      <p class="muted small">Harder variations stay locked until you meet their unlock target, and recovery weeks reduce volume automatically.</p>
    </div>`;
  },
  actions: {
    phase(el) { phase = Number(el.value); rerender(); },
    session(el) { session = el.value; rerender(); },
    place(el) { place = el.value === 'gym' ? 'gym' : 'home'; rerender(); },
    num(el) {
      const v = Math.max(0, Number(el.value) || 0);
      update((t) => {
        const s = t[Number(el.dataset.i)];
        if (el.dataset.f === 'sets') s.sets = Math.max(1, v);
        if (el.dataset.f === 'rest') s.rest = v;
        if (el.dataset.f === 'r0') { s.reps[0] = Math.max(1, v); if (s.reps[1] < s.reps[0]) s.reps[1] = s.reps[0]; }
        if (el.dataset.f === 'r1') { s.reps[1] = Math.max(1, v); if (s.reps[0] > s.reps[1]) s.reps[0] = s.reps[1]; }
      });
    },
    tempo(el) { const v = el.value.trim(); if (v && !/^\d-\d-\d$/.test(v)) { toast('Tempo looks like 3-1-1: seconds down, pause, up.', { kind: 'error' }); return; } update((t) => { t[Number(el.dataset.i)].tempo = v || null; }); },
    cnum(el) {
      const v = Math.max(1, Number(el.value) || 1);
      update((t) => {
        if (el.dataset.f === 'rounds') t.rounds = v;
        if (el.dataset.f === 'rr0') { t.restRound[0] = v; if (t.restRound[1] < v) t.restRound[1] = v; }
        if (el.dataset.f === 'rr1') { t.restRound[1] = v; if (t.restRound[0] > v) t.restRound[0] = v; }
        if (el.dataset.f === 'amount') t.items[Number(el.dataset.i)].reps = v;
      });
    },
    replace(el) {
      const i = Number(el.dataset.i);
      picker((exId) => update((t) => {
        if (Array.isArray(t)) { const s = t[i]; const changedUnit = EX[s.ex].unit !== EX[exId].unit; s.ex = exId; delete s.alt; if (changedUnit) s.reps = EX[exId].unit === 'sec' ? [30, 45] : [8, 12]; }
        else { const it = t.items[i]; const changedUnit = EX[it.ex].unit !== EX[exId].unit; it.ex = exId; if (changedUnit) it.reps = EX[exId].unit === 'sec' ? 30 : 10; }
      }));
    },
    add() {
      picker((exId) => update((t) => {
        const sec = EX[exId].unit === 'sec';
        if (Array.isArray(t)) t.push({ ex: exId, sets: 3, reps: sec ? [30, 45] : [8, 12], rest: 60 });
        else t.items.push({ ex: exId, reps: sec ? 30 : 10 });
      }));
    },
    move(el) { const i = Number(el.dataset.i), d = Number(el.dataset.d); update((t) => { const j = i + d; if (j < 0 || j >= t.length) return; [t[i], t[j]] = [t[j], t[i]]; }); },
    async remove(el) {
      const t = templateFor(phase, session, place);
      const list = Array.isArray(t) ? t : t.items;
      if (list.length <= 1) { toast('A day needs at least one exercise.', { kind: 'error' }); return; }
      update((x) => { (Array.isArray(x) ? x : x.items).splice(Number(el.dataset.i), 1); });
    },
    async reset() {
      if (!(await confirmSheet({ title: 'Reset this day?', text: `Restore the default ${place === 'gym' ? 'gym ' : ''}${SESSIONS[session].name} for phase ${phase}.`, confirm: 'Reset' }))) return;
      const p = { ...S.plan };
      delete p[pk()];
      await savePlan(p);
      toast('Default restored.');
      rerender();
    },
  },
};
