// The interactive workout: briefing, warm-up, sets/circuit/tests, cool-down and mission report.
import { S, saveActive, savePain, uid } from '../store.js';
import * as W from '../workout.js';
import { EX, REGIONS, LEVELS, PER_LABEL, isAvailable, variation } from '../data/exercises.js';
import { ROUTINES, fmtRange, perLabel, SESSIONS, fmtTarget, fmtSet, TRAINING_SESSIONS } from '../program.js';
import { demoSVG } from '../figure.js';
import { esc, icon, num, toast, openSheet, confirmSheet, beep, unlockAudio, keepAwake, formData, numOrNull, bar, speak } from '../ui.js';
import { duration, todayKey, fmt, nowMs } from '../dates.js';
import { readiness, checkIn, PAIN_KINDS, painAdvice } from '../recovery.js';
import { notifyNow, scheduleRestAlert, cancelRestAlert } from '../notifications.js';
import { header, note, empty, scale, startMission } from './common.js';
import { go, rerender } from '../router.js';
import { campaignLength, setPlaceChoice } from '../campaign.js';
import { restCountdown } from '../native.js';
import { valueOf, bestSet } from '../history.js';
import { pastBest } from '../medals.js';
import { snapshot, celebrate } from './celebrate.js';
import { BARBELL, platesText, warmupSets } from '../gym.js';
import { soldier } from '../mascot.js';
import { rankState } from '../ranks.js';

let tickTimer = null;
let lastShown = '';

const sess = () => S.active;

async function commit(fn, { render = true } = {}) {
  const s = sess();
  if (!s) return;
  fn(s);
  await saveActive(s);
  if (render) rerender();
}

function timing(s) {
  if (s.stage === 'warmup' || s.stage === 'cooldown') {
    const r = W.routineOf(s);
    const u = r?.units[r.pos];
    return u?.sec ? { kind: 'down', target: u.sec, auto: true } : { kind: 'watch' };
  }
  const u = W.current(s);
  if (!u) return { kind: 'watch' };
  const e = s.log[u.e];
  if (s.plan.mode === 'routine') return e.target.sec ? { kind: 'down', target: e.target.sec, auto: true } : { kind: 'watch' };
  if (s.plan.mode === 'tests') return e.target.timed === 'down' ? { kind: 'down', target: e.target.sec, auto: false } : e.target.timed === 'up' ? { kind: 'up' } : { kind: 'watch' };
  if (e.unit === 'sec') return s.plan.mode === 'circuit' ? { kind: 'down', target: u.target, auto: true } : { kind: 'up', target: u.target };
  return { kind: 'watch' };
}

// ---------- blocks ----------
function demoBlock(exId) {
  const ex = EX[exId];
  return `<div class="demo-wrap">${demoSVG(exId, { label: `${ex.name} demonstration` })}</div>`;
}

function detailsBlock(exId, open = false) {
  const ex = EX[exId];
  const easier = variation(ex.easier), harder = variation(ex.harder);
  const v = (x) => (x?.id ? `<a href="#/ex/${x.id}">${esc(x.name)}</a>` : esc(x?.text || '–'));
  return `<div class="ex-details">
    <details${open ? ' open' : ''}><summary>Instructions</summary><p>${esc(ex.desc)}</p><ol>${ex.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${ex.needs ? `<p class="muted small">Needs: ${esc(ex.needs)}</p>` : ''}</details>
    <details><summary>Correct technique</summary><ul>${ex.cues.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
    <details><summary>Common mistakes</summary><ul>${ex.mistakes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
    <details><summary>Variations</summary><p><strong>Easier:</strong> ${v(easier)}</p><p><strong>Harder:</strong> ${v(harder)}</p></details>
  </div>`;
}

const muscles = (ex) => `<p class="muscles"><span>${esc(ex.prim.join(', '))}</span>${ex.sec?.length ? `<span class="muted">${esc(ex.sec.join(', '))}</span>` : ''}</p>`;
const level = (ex) => `<span class="lvl" title="Difficulty ${ex.lvl} of 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= ex.lvl ? 'on' : ''}"></i>`).join('')}<span>${LEVELS[ex.lvl]}</span></span>`;

function topBar(s) {
  const pr = W.progress(s);
  const showPct = s.stage === 'main' || s.stage === 'cooldown' || s.stage === 'summary';
  return `<div class="player-top">
    <div class="pt-title"><strong>${esc(s.plan.title)}</strong><span>${s.plan.n && s.plan.n <= campaignLength() ? `Day ${s.plan.n}` : fmt.day(s.key)}</span></div>
    <div class="pt-clock"><span data-live="elapsed">${duration(W.elapsed(s))}</span><small>elapsed</small></div>
    ${showPct ? `<div class="pt-pct"><span data-live="pct">${pr.pct}%</span><small>complete</small></div>` : ''}
  </div>
  ${showPct ? `<div class="pt-bar">${bar(pr.done, pr.total || 1)}</div>` : ''}
  <ol class="stages">${[['warmup', 'Warm-up'], ['main', s.plan.mode === 'routine' ? 'Protocol' : 'Mission'], ['cooldown', 'Cool-down'], ['summary', 'Report']]
    .filter(([k]) => (k !== 'warmup' || s.plan.warm) && (k !== 'cooldown' || (s.plan.cool && s.plan.mode !== 'routine')))
    .map(([k, l]) => `<li class="${s.stage === k ? 'on' : ''}">${l}</li>`).join('')}</ol>`;
}

function bottomBar(s) {
  if (s.stage === 'summary' || s.stage === 'brief') return '';
  return `<div class="player-bar">
    <button class="btn ghost cmd" data-act="${s.pausedAt ? 'resume' : 'pause'}">${icon(s.pausedAt ? 'play' : 'pause')} ${s.pausedAt ? 'RESUME' : 'PAUSE WORKOUT'}</button>
    <button class="btn ghost cmd" data-act="finish">${icon('flag')} FINISH WORKOUT</button>
  </div>`;
}

// ---------- briefing ----------
function briefing(s) {
  const p = s.plan;
  const today = todayKey();
  const rec = S.recovery[today];
  const ready = readiness(rec);
  const isToday = s.key === today;
  const readyBlock = isToday && p.mode !== 'routine' ? (ready
    ? `<div class="brief-ready ready-${ready.level}"><strong>Readiness: ${ready.label}.</strong> ${ready.advice}</div>`
    : `<form class="quick-check inline" data-submit="checkin"><p class="small muted">Quick check-in before you start</p>
        <label class="field"><span>Sleep (hours)</span><input type="number" name="sleep" min="0" max="16" step="0.5" inputmode="decimal"></label>
        <div class="field"><span>Energy</span>${scale('energy', null, ['1 Low', '2', '3', '4', '5 High'])}</div>
        <div class="field"><span>Muscle soreness</span>${scale('soreness', null, ['1 None', '2', '3', '4', '5 Severe'])}</div>
        <button class="btn ghost sm" type="submit">Save</button></form>`) : '';
  const reduceRow = p.mode === 'sets' || p.mode === 'circuit'
    ? `<label class="switch"><input type="checkbox" data-change="reduced"${s.reduced ? ' checked' : ''}><span class="track"></span><span class="switch-label">Reduced volume today: ${p.mode === 'sets' ? 'one set fewer per exercise' : 'one round fewer'}</span></label>` : '';
  const placeRow = (p.mode === 'sets' || p.mode === 'circuit') && !p.quick && TRAINING_SESSIONS.includes(p.session)
    ? `<div class="place-row"><span class="field-label">Where are you training?</span><div class="seg" role="radiogroup" aria-label="Training place">${[['home', 'Home'], ['gym', 'Gym']].map(([k, l]) => `<label class="seg-opt"><input type="radio" name="place" value="${k}" data-change="place"${p.place === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <p class="muted small">${p.place === 'gym' ? 'Gym plan: barbells, dumbbells, cables and machines, weights that go up as you get stronger.' : 'Home plan: bodyweight only' + (Object.values(S.profile.equipment || {}).some(Boolean) ? ', plus the equipment in your profile.' : '.')}</p></div>` : '';
  const painRows = s.log.map((e, i) => (e.pain ? `<div class="note ${e.pain.stop ? 'stop' : 'caution'}">
      <strong>${esc(e.name)}</strong> loads your ${e.pain.regions.map((r) => esc(REGIONS[r].toLowerCase())).join(' and ')} (reported pain ${e.pain.severity}/10). ${e.pain.stop ? (s.includePain[i] ? 'Included at your request: stop at the first sign of pain.' : 'It will be skipped today.') : 'Use an easier variation and stop if it hurts.'}
      ${e.pain.stop ? `<label class="switch small"><input type="checkbox" data-change="includePain" data-i="${i}"${s.includePain[i] ? ' checked' : ''}><span class="track"></span><span class="switch-label">Include anyway</span></label>` : ''}</div>` : '')).join('');

  let list = '';
  if (p.mode === 'sets') {
    list = `<ol class="brief-list">${s.log.map((e, i) => {
      const ex = EX[e.ex];
      const pe = p.exercises[i];
      return `<li class="${e.pain?.stop && !s.includePain[i] ? 'skipped' : ''}">
        <div class="bl-main"><a href="#/ex/${e.ex}" class="bl-name">${esc(e.name)}</a>
          <span class="bl-rx">${e.target.sets} × ${fmtRange(ex, e.target.reps)}${perLabel(ex)}${e.target.tempo ? `, tempo ${e.target.tempo}` : ''}</span></div>
        <div class="bl-sub">Targets ${e.target.targets.map((t) => fmtTarget(ex, t)).join(', ')}.${pe.lastSets ? ` Last time ${pe.lastSets.map(fmtSet).join(', ')}.` : ''} Rest ${e.target.rest} s.</div>
        ${(e.notes || []).map((n) => `<p class="bl-note ${n.kind}">${esc(n.text)}</p>`).join('')}
      </li>`;
    }).join('')}</ol>`;
  } else if (p.mode === 'circuit') {
    list = `<p class="lead">${p.circuit.rounds} controlled rounds, ${p.circuit.restRound[0]}–${p.circuit.restRound[1]} s rest between rounds, ${S.settings.transition} s between stations.</p>
      <ol class="brief-list">${s.log.map((e) => `<li><div class="bl-main"><a href="#/ex/${e.ex}" class="bl-name">${esc(e.name)}</a><span class="bl-rx">${e.unit === 'sec' ? `${e.target.amount} s` : `${e.target.amount}${perLabel(EX[e.ex])}`}</span></div>${(e.notes || []).map((n) => `<p class="bl-note ${n.kind}">${esc(n.text)}</p>`).join('')}</li>`).join('')}</ol>`;
  } else if (p.mode === 'tests') {
    list = `<ol class="brief-list">${s.log.map((e) => `<li><div class="bl-main"><span class="bl-name">${esc(e.name)}</span></div><div class="bl-sub">${esc(e.target.how)}</div></li>`).join('')}</ol><p class="muted small">${Math.round(p.rest / 60)} minutes rest between tests.</p>`;
  } else {
    list = `<ol class="brief-list">${s.log.map((e) => `<li><div class="bl-main"><a href="#/ex/${e.ex}" class="bl-name">${esc(e.name)}</a><span class="bl-rx">${e.target.sec ? `${e.target.sec} s${e.target.side ? `, ${e.target.side.toLowerCase()}` : ''}` : `${e.target.reps}${e.target.perText ? ` ${e.target.perText}` : ''}`}</span></div></li>`).join('')}</ol>
      <p class="muted small">After the protocol, log your Volk dance and how you feel in Recovery.</p>`;
  }
  const warm = p.warm ? ROUTINES[p.warm] : null;
  const cool = p.cool && p.mode !== 'routine' ? ROUTINES[p.cool] : null;
  return `${header(p.title, { back: '#/', sub: `${p.n && p.n <= campaignLength() ? `Day ${p.n} of ${campaignLength()}. ` : ''}Phase ${p.phase}: ${p.phaseName}. ${p.focus}. About ${p.estMin} minutes.` })}
    ${s.key !== todayKey() ? note('info', `This is the mission planned for ${fmt.full(s.key)}. It will be logged on that day.`) : ''}
    ${(p.notes || []).map((n) => note(n.kind === 'limit' ? 'limit' : 'info', esc(n.text))).join('')}
    ${placeRow}
    ${readyBlock}
    ${painRows}
    ${reduceRow}
    ${warm ? `<section class="brief-sec"><h2>Warm-up</h2><p class="muted">${esc(warm.name)}: ${warm.steps.map((x) => esc(EX[x.ex].name.toLowerCase())).join(', ')}.</p>
      <label class="switch"><input type="checkbox" name="warmup" data-change="warmToggle"${s.skipWarm ? '' : ' checked'}><span class="track"></span><span class="switch-label">Include the warm-up</span></label></section>` : ''}
    <section class="brief-sec"><h2>${p.mode === 'routine' ? 'Protocol' : 'Mission'}</h2>${list}</section>
    ${cool ? `<section class="brief-sec"><h2>Cool-down</h2><p class="muted">${esc(cool.name)}: ${cool.steps.map((x) => esc(EX[x.ex].name.toLowerCase())).join(', ')}.</p></section>` : ''}
    <div class="brief-go">
      <button class="btn primary xl cmd" data-act="begin">${p.mode === 'routine' ? 'BEGIN RECOVERY PROTOCOL' : warm && !s.skipWarm ? 'BEGIN WARM-UP' : 'BEGIN MISSION'}</button>
      <button class="btn link" data-act="discard">Discard this mission</button>
    </div>`;
}

// ---------- routine stage ----------
function routineStage(s) {
  const r = W.routineOf(s);
  const u = r.units[r.pos];
  const ex = EX[u.ex];
  const label = s.stage === 'warmup' ? 'Warm-up' : 'Cool-down';
  const next = r.units[r.pos + 1];
  let control;
  if (s.mode === 'ready') control = `<button class="btn primary xl cmd" data-act="rStart">START ${s.stage === 'warmup' ? 'WARM-UP' : 'COOL-DOWN'}</button>`;
  else if (s.mode === 'rest') control = `<div class="big-timer rest"><span data-live="rest">${Math.ceil(W.restRemaining(s))}</span><small>Next: ${esc(EX[next?.ex]?.name || '')}</small></div><button class="btn ghost cmd" data-act="skipRest">START NOW</button>`;
  else if (u.sec) control = `<div class="big-timer"><span data-live="down">${duration(Math.max(0, u.sec - W.workElapsed(s)))}</span><small>${u.side ? esc(u.side) : 'remaining'}</small></div><button class="btn ghost cmd" data-act="rDone">NEXT</button>`;
  else control = `<div class="big-timer"><span>${u.reps}</span><small>${esc(u.perText || 'reps')}</small></div><button class="btn primary xl cmd" data-act="rDone">DONE</button>`;
  return `<div class="stage-head"><span>${label}: step ${r.pos + 1} of ${r.units.length}</span><button class="btn link" data-act="rSkip">Skip ${label.toLowerCase()}</button></div>
    <h2 class="ex-name">${esc(ex.name)}</h2>
    ${demoBlock(u.ex)}
    <p class="ex-desc">${esc(ex.steps[0])}</p>
    <div class="control">${control}</div>
    ${detailsBlock(u.ex)}`;
}

// ---------- main stage ----------
function setChips(s, u) {
  const e = s.log[u.e];
  const units = s.units.filter((x) => x.e === u.e && (s.plan.mode !== 'circuit' || true));
  if (s.plan.mode === 'circuit' || s.plan.mode === 'tests' || s.plan.mode === 'routine') return '';
  const ex = EX[e.ex];
  return `<ol class="set-chips" aria-label="Sets">${units.map((x, i) => {
    const cur = x === u;
    const cls = x.done ? 'done' : x.skipped ? 'skip' : cur ? 'cur' : '';
    const val = x.done ? fmtSet(e.sets[x.s]) : x.skipped ? '–' : fmtTarget(ex, x.target);
    return `<li class="${cls}"><span class="sc-n">Set ${i + 1}</span><span class="sc-v">${val}</span>${x.done ? icon('check') : ''}</li>`;
  }).join('')}</ol>`;
}

function circuitStrip(s, u) {
  if (s.plan.mode !== 'circuit') return '';
  const roundUnits = s.units.filter((x) => x.round === u.round);
  return `<ol class="stations">${roundUnits.map((x) => `<li class="${x.done ? 'done' : x === u ? 'cur' : x.skipped ? 'skip' : ''}">${esc(s.log[x.e].name)}<span>${x.done ? icon('check') : s.log[x.e].unit === 'sec' ? `${x.target} s` : x.target}</span></li>`).join('')}</ol>`;
}

/** A large ring timer: the arc shows how much of the time is left (or done, for holds that count up). */
function timerRing(kind, frac, inner, cls = '') {
  const size = 188, stroke = 13, r = (size - stroke) / 2, c = 2 * Math.PI * r, h = size / 2;
  const p = Math.max(0, Math.min(1, frac));
  return `<div class="timer-ring ${cls}"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${h}" cy="${h}" r="${r.toFixed(2)}" class="ring-track" stroke-width="${stroke}" fill="none"/>
    <circle cx="${h}" cy="${h}" r="${r.toFixed(2)}" class="ring-fill" stroke-width="${stroke}" fill="none" stroke-linecap="round" data-ring="${kind}" data-c="${c.toFixed(2)}"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}" transform="rotate(-90 ${h} ${h})"/></svg>
    <div class="tr-in">${inner}</div></div>`;
}

/** Warm-up ramp and plate maths shown before the first set of a weighted lift. */
function gymHelp(s, u, e, ex) {
  if (s.plan.mode !== 'sets' || ex.load !== 'kg') return '';
  const kg = (u.target && typeof u.target === 'object' ? u.target.kg : null) ?? e.lastSets?.[u.s]?.kg ?? null;
  const parts = [];
  if (u.s === 0 && s.mode === 'ready' && ex.role !== 'i') {
    const ws = kg ? warmupSets(e.ex, kg) : [];
    parts.push(ws.length ? `<p><strong>Warm up first:</strong> ${ws.map((x) => `${x.kg} kg × ${x.reps}`).join(', ')}. Not logged; rest about a minute between them.</p>`
      : '<p><strong>Warm up first:</strong> two or three lighter sets to find your working weight. Not logged.</p>');
  }
  if (BARBELL.has(e.ex) && kg && s.mode !== 'entry') { const t = platesText(kg); if (t) parts.push(`<p><strong>${kg} kg:</strong> ${t}, on a 20 kg bar.</p>`); }
  return parts.length ? `<div class="gym-help">${parts.join('')}</div>` : '';
}

function mainStage(s) {
  const u = W.current(s);
  if (!u) return empty('All sets are done.', '<button class="btn primary" data-act="finish">FINISH WORKOUT</button>');
  const e = s.log[u.e];
  const ex = EX[e.ex];
  const p = s.plan;
  const tm = timing(s);
  const exIdx = [...new Set(s.units.map((x) => x.e))];
  const unitWordTxt = ex.unit === 'sec' ? 'seconds' : 'reps';
  let where;
  if (p.mode === 'sets') {
    const nSets = s.units.filter((x) => x.e === u.e).length;
    where = `Exercise ${exIdx.indexOf(u.e) + 1} of ${exIdx.length}. Set ${u.s + 1} of ${nSets}`;
  } else if (p.mode === 'circuit') {
    const rounds = Math.max(...s.units.map((x) => x.round)) + 1;
    const st = s.units.filter((x) => x.round === u.round).indexOf(u) + 1;
    where = `Round ${u.round + 1} of ${rounds}. Station ${st} of ${s.units.filter((x) => x.round === u.round).length}`;
  } else if (p.mode === 'tests') where = `Test ${exIdx.indexOf(u.e) + 1} of ${exIdx.length}`;
  else where = `Step ${s.pos + 1} of ${s.units.length}`;

  let rx = '';
  const lastSet = p.mode === 'sets' ? (e.lastSets?.[u.s] || null) : null;
  if (p.mode === 'sets') rx = `<div class="rx"><div><small>Target</small><strong>${fmtTarget(ex, u.target)}</strong><span>${ex.load === 'kg' ? `reps${ex.perHand ? ', kg per hand' : ''}` : unitWordTxt}${ex.per ? ` ${PER_LABEL[ex.per]}` : ''}</span></div>${lastSet ? `<div><small>Last time</small><strong>${fmtSet(lastSet)}</strong><span>set ${u.s + 1}</span></div>` : ''}
      <div><small>Range</small><strong>${fmtRange(ex, e.target.reps)}</strong></div><div><small>Rest</small><strong>${e.target.rest} s</strong></div>${e.target.tempo ? `<div><small>Tempo</small><strong>${e.target.tempo}</strong><span>down-pause-up</span></div>` : ''}</div>`;
  else if (p.mode === 'circuit') rx = `<div class="rx"><div><small>Target</small><strong>${u.target}${ex.unit === 'sec' ? ' s' : ''}</strong><span>${unitWordTxt}${ex.per ? ` ${PER_LABEL[ex.per]}` : ''}</span></div><div><small>After this</small><strong>${u.rest ? `${u.rest} s` : '–'}</strong><span>${u.restKind === 'round' ? 'round rest' : 'transition'}</span></div></div>`;
  else if (p.mode === 'tests') rx = `<div class="rx"><div><small>Test</small><strong>${e.target.timed === 'down' ? `${e.target.sec} s` : 'Max'}</strong><span>${e.target.timed === 'up' ? 'hold time' : 'reps'}</span></div></div><p class="muted">${esc(e.target.how)}</p>`;
  else rx = `<div class="rx"><div><small>${e.target.sec ? 'Hold' : 'Reps'}</small><strong>${e.target.sec ? `${e.target.sec} s` : e.target.reps}</strong><span>${esc(e.target.side || e.target.perText || '')}</span></div></div>`;

  let control = '';
  const startLabel = p.mode === 'sets' && u.s > 0 ? `START SET ${u.s + 1}` : 'START EXERCISE';
  if (s.mode === 'ready') {
    control = `<button class="btn primary xl cmd" data-act="startSet">${p.mode === 'routine' ? 'START' : startLabel}</button>
      ${p.mode !== 'routine' ? `<button class="btn ghost sm" data-act="manualRest">${icon('timer')} REST TIMER</button>` : ''}`;
  } else if (s.mode === 'work') {
    if (tm.kind === 'down') control = `${timerRing('down', (tm.target - W.workElapsed(s)) / tm.target, `<span class="big-num" data-live="down">${duration(Math.max(0, tm.target - W.workElapsed(s)))}</span><small>${tm.auto ? 'countdown' : 'go until the timer ends'}</small>`, 'work')}${p.mode === 'routine' ? '<button class="btn ghost cmd" data-act="completeSet">NEXT</button>' : '<button class="btn ghost cmd" data-act="completeSet">COMPLETE SET</button>'}`;
    else if (tm.kind === 'up') control = `${timerRing('up', tm.target ? W.workElapsed(s) / tm.target : 0, `<span class="big-num" data-live="up">${Math.floor(W.workElapsed(s))}</span><small>${tm.target ? `seconds, target ${tm.target}` : 'seconds'}</small>`, 'work hold')}<button class="btn primary xl cmd" data-act="completeSet">COMPLETE SET</button>`;
    else control = `<div class="big-timer watch"><span data-live="watch">${duration(W.workElapsed(s))}</span><small>set time</small></div><button class="btn primary xl cmd" data-act="completeSet">COMPLETE SET</button>`;
  } else if (s.mode === 'entry') {
    const v = s.entry?.value ?? (u.target && typeof u.target === 'object' ? u.target.reps : u.target) ?? 0;
    const isSec = (e.unit === 'sec' && e.target.timed !== 'down') || e.target.timed === 'up';
    const tReps = u.target && typeof u.target === 'object' ? u.target.reps : u.target;
    const chips = tReps != null ? [-2, -1, 0, 1, 2].map((d) => tReps + d).filter((x) => x >= 0) : [];
    const weighted = ex.load === 'kg' && p.mode === 'sets';
    const kg = s.entry?.kg ?? '';
    const kgRow = weighted ? `<label for="entry-kg" class="entry-q">Weight (kg${ex.perHand ? ' per hand' : ''})</label>
      <div class="stepper"><button type="button" class="step-btn" data-act="step" data-for="entry-kg" data-d="${-(ex.inc || 2.5)}" aria-label="Less weight">${icon('minus')}</button>
      <input id="entry-kg" name="kg" type="number" inputmode="decimal" min="0" max="500" step="0.5" value="${kg}" placeholder="kg" required data-input="kgInput">
      <button type="button" class="step-btn" data-act="step" data-for="entry-kg" data-d="${ex.inc || 2.5}" aria-label="More weight">${icon('plus')}</button></div>
      ${BARBELL.has(e.ex) ? `<p class="plates-line" id="plates-line">${kg ? esc(platesText(Number(kg))) : 'Enter the total weight, bar included.'}</p>` : ''}` : '';
    control = `<form class="entry" data-submit="saveSet">
      ${kgRow}
      <label for="entry-val" class="entry-q">${isSec ? 'Seconds held' : `Reps completed${ex.per ? ` (${PER_LABEL[ex.per]})` : ''}`}</label>
      <div class="stepper"><button type="button" class="step-btn" data-act="step" data-for="entry-val" data-d="${isSec ? -5 : -1}" aria-label="Decrease">${icon('minus')}</button>
      <input id="entry-val" name="value" type="number" inputmode="numeric" min="0" max="999" value="${v ?? ''}" required>
      <button type="button" class="step-btn" data-act="step" data-for="entry-val" data-d="${isSec ? 5 : 1}" aria-label="Increase">${icon('plus')}</button></div>
      ${!isSec && chips.length ? `<div class="chips">${chips.map((c) => `<button type="button" class="chip${c === Number(v) ? ' on' : ''}" data-act="setVal" data-v="${c}">${c}</button>`).join('')}</div>` : ''}
      <button class="btn primary xl cmd" type="submit">SAVE SET</button></form>`;
  } else if (s.mode === 'rest') {
    const nextU = s.units[s.restNext ?? s.pos];
    const nextE = nextU ? s.log[nextU.e] : null;
    const nx = nextU ? EX[nextE.ex] : null;
    const nextTxt = !nextU ? '' : nextU.e === u.e && p.mode === 'sets' && !nextU.done ? `Next: set ${nextU.s + 1}, ${fmtTarget(nx, nextU.target)}${typeof nextU.target === 'number' && nx.unit !== 'sec' ? ' reps' : ''}` : `Next: ${esc(nextE.name)}`;
    const mood = s.flash?.pos === s.pos ? (s.flash.kind === 'pr' ? 'flex' : s.flash.kind === 'up' ? 'cheer' : 'ready') : 'ready';
    const restLabel = s.restKind === 'round' ? 'Round rest' : s.restKind === 'test' ? 'Rest before the next test' : 'Rest';
    control = `<div class="rest-wrap">${soldier({ mood, rank: rankState().rank.n, size: 64, label: 'Soldier' })}${timerRing('rest', W.restRemaining(s) / (s.restDur || 1), `<span class="big-num" data-live="rest">${duration(W.restRemaining(s))}</span><small>${restLabel}</small>`, 'rest')}</div>
      <p class="tr-next">${nextTxt}</p>
      <div class="btn-row center"><button class="btn ghost" data-act="restAdj" data-d="-15">−15 s</button><button class="btn ghost" data-act="restAdj" data-d="15">+15 s</button><button class="btn ghost cmd" data-act="skipRest">SKIP REST</button></div>`;
  }

  // Live regression suggestion after a set below the range.
  let below = '';
  if (p.mode === 'sets' && s.belowHint === u.e && !s.units.filter((x) => x.e === u.e).every((x) => x.done)) {
    const easier = variation(EX[e.ex].easier);
    below = note('caution', `Your last set was below the ${fmtRange(ex, e.target.reps)} range. ${easier?.id ? `Switch to ${esc(easier.name.toLowerCase())} for the remaining sets.` : esc(easier?.text || 'Use an easier variation.')}`,
      easier?.id ? ` <button class="btn link" data-act="swapTo" data-ex="${easier.id}">Switch now</button>` : '');
  }
  const flash = s.flash && s.flash.pos === s.pos && s.mode === 'rest' ? `<p class="beat ${s.flash.kind}">${esc(s.flash.text)}</p>` : '';
  const pain = e.pain ? note(e.pain.stop ? 'stop' : 'caution', `Reported pain in this area (${e.pain.regions.map((r) => esc(REGIONS[r].toLowerCase())).join(', ')}). Stop immediately if it hurts.`) : '';
  const notes = (e.notes || []).filter((n) => n.kind !== 'info' || p.mode === 'sets').map((n) => `<p class="bl-note ${n.kind}">${esc(n.text)}</p>`).join('');

  return `<div class="stage-head"><span>${where}</span>${level(ex)}</div>
    <h2 class="ex-name">${esc(e.name)}</h2>
    ${muscles(ex)}
    ${circuitStrip(s, u)}
    ${demoBlock(e.ex)}
    ${rx}
    ${setChips(s, u)}
    ${gymHelp(s, u, e, ex)}
    ${pain}${below}${notes}
    ${flash}
    <div class="control">${control}</div>
    ${p.mode !== 'routine' ? `<div class="sec-actions">
      <button class="btn ghost sm" data-act="nextEx">${icon('skip')} NEXT EXERCISE</button>
      <button class="btn ghost sm" data-act="skipEx">${icon('x')} SKIP EXERCISE</button>
      ${p.mode !== 'tests' ? `<button class="btn ghost sm" data-act="swap">${icon('swap')} Easier variation</button>` : ''}
      <button class="btn ghost sm warn" data-act="pain">${icon('alert')} Report pain</button>
    </div>` : `<div class="sec-actions"><button class="btn ghost sm" data-act="nextEx">${icon('skip')} NEXT</button></div>`}
    ${detailsBlock(e.ex)}`;
}

// ---------- summary ----------
function summaryStage(s) {
  const sum = W.summarize(s);
  const p = s.plan;
  const unit = (u) => (u === 'sec' ? ' s' : '');
  const rows = s.log.map((e) => {
    const done = e.sets.filter(Boolean);
    const vals = done.map(fmtSet).join(', ');
    const skip = e.skipped ? `<span class="muted">${done.length ? ' Remaining sets skipped' : 'Skipped'} (${esc(e.skipped)})</span>` : '';
    return `<tr><th scope="row">${esc(e.name)}${e.swaps?.length ? `<small>switched from ${esc(EX[e.swaps[0].from].name)}</small>` : ''}</th><td>${vals}${skip}${!vals && !skip ? '<span class="muted">Not done</span>' : ''}</td></tr>`;
  }).join('');
  return `${header('MISSION REPORT', { sub: `${esc(p.title)}, ${fmt.full(s.key)}` })}
    <div class="stats4">
      <div class="stat"><span class="stat-label">Total duration</span><span class="stat-value">${duration(sum.durationSec)}</span></div>
      <div class="stat"><span class="stat-label">Exercises completed</span><span class="stat-value">${sum.exercises}</span><span class="stat-sub">of ${s.log.length}</span></div>
      <div class="stat"><span class="stat-label">Total sets</span><span class="stat-value">${sum.sets}</span><span class="stat-sub">${Math.round(sum.completion * 100)}% of plan</span></div>
      <div class="stat"><span class="stat-label">Total reps</span><span class="stat-value">${num(sum.reps)}</span><span class="stat-sub">${sum.hold ? `${duration(sum.hold)} in holds` : 'both sides counted'}</span></div>
      ${sum.volume ? `<div class="stat"><span class="stat-label">Volume lifted</span><span class="stat-value">${num(Math.round(sum.volume))} kg</span><span class="stat-sub">weight × reps</span></div>` : ''}
    </div>
    <section class="panel"><div class="panel-head"><h2>Personal records</h2></div>
      ${sum.prs.length ? `<ul class="pr-list">${sum.prs.map((x) => `<li><strong>${esc(x.name)}</strong><span>${x.value}${x.unit === 'kg' ? ' kg' : unit(x.unit)}</span><small>${x.unit === 'kg' ? 'estimated one-rep max, ' : ''}previous best ${x.prev}${x.unit === 'kg' ? ' kg' : unit(x.unit)}</small></li>`).join('')}</ul>` : '<p class="muted">No new records this session.</p>'}
      ${sum.firsts.length ? `<p class="muted small">First logged today (your starting reference): ${sum.firsts.map((x) => `${esc(x.name)} ${x.value}${x.unit === 'kg' ? ' kg est. 1RM' : unit(x.unit)}`).join(', ')}.</p>` : ''}
    </section>
    ${pastBlock(s)}
    <section class="panel"><div class="panel-head"><h2>Results</h2></div><table class="results">${rows}</table></section>
    <form class="panel" data-submit="saveReport">
      <div class="field"><span>Workout rating</span>${scale('rating', s.rating, ['1 Poor', '2 Weak', '3 Solid', '4 Strong', '5 Excellent'])}</div>
      <label class="field"><span>Notes</span><textarea name="notes" rows="3" placeholder="How it felt, what to change next time">${esc(s.notes || '')}</textarea></label>
      <button class="btn primary xl cmd" type="submit">SAVE MISSION REPORT</button>
      <button class="btn link" type="button" data-act="discard">Discard this workout</button>
    </form>`;
}

function pastBlock(s) {
  const rows = [];
  for (const e of s.log) {
    const done = e.sets.filter(Boolean);
    const vals = done.map(valueOf).filter((v) => v != null);
    if (!vals.length || EX[e.ex]?.cat.includes('mobility')) continue;
    const now = Math.max(...vals);
    const then = pastBest(e.ex, s.key);
    if (!then) continue;
    const kg = EX[e.ex].load === 'kg';
    const u = kg ? ' kg' : EX[e.ex].unit === 'sec' ? ' s' : '';
    const d = Math.round((now - then.value) * 10) / 10;
    rows.push(`<tr><th scope="row">${esc(e.name)}${kg ? '<small>est. one-rep max</small>' : ''}</th><td>${then.value}${u}<small>${then.label}</small></td><td><strong>${now}${u}</strong><small>today</small></td><td class="${d > 0 ? 'pos' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}${u}</td></tr>`);
  }
  if (!rows.length) return '';
  return `<section class="panel"><div class="panel-head"><h2>Against your past self</h2></div><div class="table-wrap"><table class="data past"><tbody>${rows.join('')}</tbody></table></div></section>`;
}

// ---------- sheets ----------
function painSheet() {
  const s = sess();
  const u = W.current(s);
  const e = u ? s.log[u.e] : null;
  const regs = e ? EX[e.ex].regions : [];
  const all = Object.entries(REGIONS);
  openSheet({
    title: 'Report pain',
    body: `<form data-submit="save" class="stack">
      <p class="muted">${e ? `During ${esc(e.name.toLowerCase())}.` : ''} Pain is a signal to stop, not something to push through.</p>
      <label class="field"><span>Where</span><select name="region" required>${[...all.filter(([k]) => regs.includes(k)), ...all.filter(([k]) => !regs.includes(k))].map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <label class="field"><span>How strong (0–10)</span><input type="range" name="severity" min="1" max="10" value="4" data-input="sev"><output id="sev-out">4</output></label>
      <fieldset class="field"><legend>What does it feel like</legend>${PAIN_KINDS.map(([k, l], i) => `<label class="radio"><input type="radio" name="kind" value="${k}"${i === 0 ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</fieldset>
      <label class="field"><span>Note (optional)</span><input name="note" maxlength="200"></label>
      <button class="btn primary" type="submit">Save report</button></form>`,
    actions: {
      sev(el) { document.getElementById('sev-out').textContent = el.value; },
      async save(form, _, api) {
        const d = formData(form);
        const rep = { id: uid(), date: todayKey(), region: d.region, severity: Number(d.severity), kind: d.kind, note: d.note, exercise: e?.ex || null, resolved: false, createdAt: Date.now() };
        await savePain(rep);
        const adv = painAdvice(rep);
        api.set(`<div class="note ${adv.level}"><strong>${adv.title}.</strong> ${esc(adv.text)}</div>
          <div class="btn-row end">${adv.level === 'stop' ? `<button class="btn primary" data-act="skipArea">Skip all ${esc(REGIONS[rep.region].toLowerCase())} exercises today</button>` : ''}
          ${adv.level === 'stop' && rep.severity >= 7 ? '<button class="btn danger" data-act="end">End the session</button>' : ''}
          <button class="btn ghost" data-act="${adv.level === 'stop' ? 'skipOne' : 'close'}">${adv.level === 'stop' ? 'Skip this exercise only' : 'Continue carefully'}</button></div>`);
        api.region = rep.region;
      },
      async skipArea(_, __, api) {
        let names = [];
        await commit((x) => { names = W.skipRegion(x, api.region); });
        api.close();
        toast(names.length ? `Skipped: ${names.join(', ')}.` : 'No remaining exercises load that area.');
      },
      async skipOne(_, __, api) { await commit((x) => W.skipExercise(x, 'pain')); api.close(); },
      async end(_, __, api) { await commit((x) => { W.skipRegion(x, api.region); W.toSummary(x); }); api.close(); },
      close(_, __, api) { api.close(); },
    },
  });
}

function swapSheet() {
  const s = sess();
  const u = W.current(s);
  const e = s.log[u.e];
  const ex = EX[e.ex];
  const eq = S.profile.equipment;
  const easier = variation(ex.easier);
  const options = Object.values(EX).filter((x) => x.id !== ex.id && isAvailable(x, eq, s.plan.place) && x.unit === ex.unit && x.lvl <= ex.lvl && x.cat.some((c) => ex.cat.includes(c)) && !x.cat.includes('mobility'))
    .sort((a, b) => (a.id === easier?.id ? -1 : b.id === easier?.id ? 1 : b.lvl - a.lvl)).slice(0, 8);
  openSheet({
    title: 'Switch exercise',
    body: `${easier?.text ? `<p class="muted">Suggested easier option: ${esc(easier.text)}.</p>` : ''}
      <ul class="pick-list">${options.map((o) => `<li><button class="pick" data-act="pick" data-ex="${o.id}"><span>${esc(o.name)}${o.id === easier?.id ? ' <small>recommended</small>' : ''}</span><span class="muted small">${LEVELS[o.lvl]}</span></button></li>`).join('')}</ul>
      <p class="muted small">The switch applies to the remaining sets of this session only. Change it for good in Training plan.</p>`,
    actions: {
      async pick(el, __, api) { await commit((x) => { W.swapExercise(x, el.dataset.ex); x.belowHint = null; }); api.close(); toast(`Switched to ${EX[el.dataset.ex].name}.`); },
    },
  });
}

function skipSheet() {
  openSheet({
    title: 'Skip exercise',
    body: `<ul class="pick-list">
      <li><button class="pick" data-act="r" data-r="too hard">Too difficult today</button></li>
      <li><button class="pick" data-act="painR">Pain or discomfort</button></li>
      <li><button class="pick" data-act="r" data-r="no space">No space or furniture</button></li>
      <li><button class="pick" data-act="r" data-r="other">Other reason</button></li></ul>`,
    actions: {
      async r(el, __, api) { await commit((x) => W.skipExercise(x, el.dataset.r)); api.close(); },
      painR(_, __, api) { api.close(); setTimeout(painSheet, 180); },
    },
  });
}

// ---------- timers ----------
/** What the voice cue says when a rest ends. */
function voiceNext(s) {
  const nu = s.units[s.restNext ?? s.pos];
  if (!nu) return 'Rest over.';
  const e = s.log[nu.e];
  const ex = EX[e.ex];
  const t = nu.target && typeof nu.target === 'object' ? `${nu.target.kg ? `${nu.target.kg} kilos, ` : ''}${nu.target.reps} reps` : ex?.unit === 'sec' ? `${nu.target} seconds` : `${nu.target} reps`;
  if (s.plan.mode === 'sets') {
    const n = s.units.filter((x) => x.e === nu.e).length;
    return `Rest over. ${e.name}, set ${nu.s + 1} of ${n}. ${t}.`;
  }
  return `Rest over. Next: ${e.name}. ${t}.`;
}

// Android app: keep a lock-screen countdown in step with the rest timer.
let restShown = null;
function syncRestNotice(s) {
  const want = s && s.stage === 'main' && s.mode === 'rest' && s.restEnd && !s.pausedAt ? s.restEnd : null;
  if (want === restShown) return;
  restShown = want;
  if (!want) { restCountdown(null); return; }
  const nu = s.units[s.restNext ?? s.pos];
  restCountdown(want - (nowMs() - Date.now()), s.restKind === 'round' ? 'Round rest' : 'Rest', nu ? `Next: ${s.log[nu.e].name}` : 'Back to work');
}

function tick() {
  const s = sess();
  syncRestNotice(s);
  const root = document.getElementById('view');
  if (!s || !root) return;
  const set = (k, v) => { const el = root.querySelector(`[data-live="${k}"]`); if (el && el.textContent !== v) el.textContent = v; };
  const arc = (k, frac) => { const el = root.querySelector(`[data-ring="${k}"]`); if (el) el.setAttribute('stroke-dashoffset', (Number(el.dataset.c) * (1 - Math.max(0, Math.min(1, frac)))).toFixed(2)); };
  set('elapsed', duration(W.elapsed(s)));
  if (s.pausedAt) return;
  if (s.mode === 'rest') {
    const rem = W.restRemaining(s);
    set('rest', s.stage === 'main' ? duration(rem) : String(Math.ceil(rem)));
    arc('rest', rem / (s.restDur || 1));
    if (rem <= 3.05 && rem > 0 && s.stage === 'main' && !s._tick?.[Math.ceil(rem)]) { s._tick = { ...(s._tick || {}), [Math.ceil(rem)]: 1 }; beep('tick', S.settings); }
    if (rem <= 0) {
      s._tick = null;
      if (s.stage === 'main') {
        beep('end', S.settings);
        speak(voiceNext(s), S.settings);
        if (document.hidden) {
          const nu = s.units[s.restNext ?? s.pos];
          notifyNow('Rest complete', nu ? `Next: ${s.log[nu.e].name}` : 'Back to work.');
        }
      }
      commit((x) => W.endRest(x));
    }
    return;
  }
  if (s.mode === 'work') {
    const tm = timing(s);
    const el = W.workElapsed(s);
    if (tm.kind === 'down') {
      set('down', duration(Math.max(0, tm.target - el)));
      arc('down', (tm.target - el) / tm.target);
      if (el >= tm.target) {
        beep(s.stage === 'main' && s.plan.mode !== 'routine' ? 'end' : 'tick', S.settings);
        if (s.stage === 'warmup' || s.stage === 'cooldown') commit((x) => W.routineComplete(x));
        else if (tm.auto) commit((x) => { W.completeSet(x); W.saveSet(x, tm.target); });
        else commit((x) => W.completeSet(x));
      }
    } else if (tm.kind === 'up') {
      set('up', String(Math.floor(el)));
      if (tm.target) arc('up', el / tm.target);
      if (tm.target && el >= tm.target && s._targetBeep !== s.pos) { s._targetBeep = s.pos; beep('end', S.settings); }
    } else set('watch', duration(el));
  }
}

/** Compares a just-saved set with the same set last time and with your best ever. */
function beatInfo(s, u, e) {
  const last = e.lastSets?.[u.s] || null;
  const prevBest = bestSet(e.ex, { excludeId: s.id });
  const sessionBest = Math.max(0, ...e.sets.filter(Boolean).map((x) => valueOf(x) ?? 0));
  return (rec, pos) => {
    if (!rec) return null;
    const v = valueOf(rec);
    const ex = EX[e.ex];
    if (v != null && prevBest != null && v > prevBest && v > sessionBest) {
      return { pos, kind: 'pr', text: ex.load === 'kg' ? `New record: estimated one-rep max ${v} kg (was ${prevBest} kg).` : `New record: ${fmtSet(rec)} (was ${prevBest}${ex.unit === 'sec' ? ' s' : ''}).` };
    }
    if (!last) return null;
    if (ex.load === 'kg' && rec.kg != null && last.kg != null) {
      if (rec.kg > last.kg) return { pos, kind: 'up', text: `+${Math.round((rec.kg - last.kg) * 10) / 10} kg on this set compared with last time.` };
      if (rec.kg === last.kg && rec.reps > last.reps) return { pos, kind: 'up', text: `+${rec.reps - last.reps} rep${rec.reps - last.reps > 1 ? 's' : ''} at the same weight as last time.` };
      if (rec.kg === last.kg && rec.reps === last.reps) return { pos, kind: 'same', text: 'Matched last time.' };
      return null;
    }
    const a = rec.reps ?? rec.sec, b = last.reps ?? last.sec;
    if (a == null || b == null) return null;
    if (a > b) return { pos, kind: 'up', text: `+${a - b}${ex.unit === 'sec' ? ' s' : a - b > 1 ? ' reps' : ' rep'} compared with this set last time.` };
    if (a === b) return { pos, kind: 'same', text: 'Matched last time.' };
    return null;
  };
}

export default {
  id: 'mission',
  render() {
    const s = sess();
    if (!s) {
      return `<div class="screen">${header('Mission', { back: '#/' })}${empty('No mission in progress.', `<button class="btn primary xl cmd" data-act="startToday">START TODAY'S MISSION</button> <a class="btn ghost" href="#/calendar">Choose a day</a>`)}</div>`;
    }
    let body;
    if (s.stage === 'brief') body = briefing(s);
    else if (s.stage === 'summary') body = summaryStage(s);
    else if (s.stage === 'warmup' || s.stage === 'cooldown') body = routineStage(s);
    else body = mainStage(s);
    const paused = s.pausedAt && s.stage !== 'summary' ? `<div class="paused-overlay" role="dialog" aria-label="Workout paused"><div><h2>MISSION PAUSED</h2><p>Clock stopped at ${duration(W.elapsed(s))}.</p>
      <button class="btn primary xl cmd" data-act="resume">RESUME</button><button class="btn ghost cmd" data-act="finish">FINISH WORKOUT</button></div></div>` : '';
    return `<div class="screen player stage-${s.stage}">${s.stage !== 'brief' && s.stage !== 'summary' ? topBar(s) : ''}${body}${paused}</div>${bottomBar(s)}`;
  },
  mount(root, ctx) {
    const s = sess();
    if (!s && ctx.query.start === 'today') { startMission(todayKey()); return; }
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 250);
    const live = s && ['warmup', 'main', 'cooldown'].includes(s.stage);
    if (live && S.settings.keepAwake !== false) keepAwake(true); else keepAwake(false);
    root.addEventListener('pointerdown', unlockAudio, { once: true });
    // Focus the first empty field: the weight on a new lift, otherwise the reps.
    if (s?.mode === 'entry') setTimeout(() => { const kg = root.querySelector('#entry-kg'); (kg && !kg.value ? kg : root.querySelector('#entry-val'))?.select(); }, 30);
    const sig = `${s?.stage}:${s?.pos}:${s?.warm?.pos}:${s?.cool?.pos}`;
    if (sig !== lastShown) { lastShown = sig; window.scrollTo(0, 0); }
    // Android app: an alarm for the end of the rest if you switch away from the app mid-rest.
    const onVis = () => {
      const x = sess();
      if (document.hidden && x && x.stage === 'main' && x.mode === 'rest' && x.restEnd && !x.pausedAt) {
        const nu = x.units[x.restNext ?? x.pos];
        scheduleRestAlert(x.restEnd, nu ? `Next: ${x.log[nu.e].name}` : 'Back to work.');
      } else if (!document.hidden) cancelRestAlert();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(tickTimer); keepAwake(false); document.removeEventListener('visibilitychange', onVis); };
  },
  actions: {
    startToday: () => startMission(todayKey()),
    async checkin(form) {
      const d = formData(form);
      await checkIn(todayKey(), { sleep: numOrNull(d.sleep), energy: numOrNull(d.energy), soreness: numOrNull(d.soreness) });
      const r = readiness(S.recovery[todayKey()]);
      await commit((x) => { if (r?.level === 'low') x.reduced = true; });
      toast(r?.level === 'low' ? 'Low readiness: reduced volume is switched on.' : 'Check-in saved.');
    },
    reduced: (el) => commit((x) => { x.reduced = el.checked; }),
    includePain: (el) => commit((x) => { x.includePain[el.dataset.i] = el.checked; }),
    warmToggle: (el) => commit((x) => { x.skipWarm = !el.checked; }),
    async place(el) {
      const s = sess();
      if (!s || s.stage !== 'brief') return;
      await setPlaceChoice(s.key, el.value);
      const fresh = W.createSession(s.key, { session: s.plan.session, place: el.value });
      fresh.id = s.id;
      await saveActive(fresh);
      rerender();
      toast(el.value === 'gym' ? 'Gym plan loaded for this day.' : 'Home plan loaded for this day.');
    },
    begin: () => { unlockAudio(); return commit((x) => W.begin(x, { warmup: !x.skipWarm })); },
    async discard() {
      if (!(await confirmSheet({ title: 'Discard this mission?', text: 'Nothing from this session will be saved.', confirm: 'Discard', danger: true }))) return;
      await W.discard();
      toast('Mission discarded.');
      go('');
    },
    rStart: () => commit((x) => W.routineStart(x)),
    rDone: () => commit((x) => W.routineComplete(x)),
    rSkip: () => commit((x) => W.routineExit(x)),
    startSet: () => { unlockAudio(); return commit((x) => (x.plan.mode === 'routine' ? (W.startSet(x)) : W.startSet(x))); },
    completeSet: () => commit((x) => {
      if (x.plan.mode === 'routine') { W.completeSet(x); W.saveSet(x, x.entry.value); return; }
      W.completeSet(x);
    }),
    step(el) {
      const inp = document.getElementById(el.dataset.for || 'entry-val');
      const d = Number(el.dataset.d);
      const v = Math.max(0, Math.round(((Number(inp.value) || 0) + d) * 2) / 2);
      inp.value = v;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      if (inp.id === 'entry-val') inp.closest('form')?.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.v) === v));
    },
    kgInput(el) {
      const line = document.getElementById('plates-line');
      if (line) line.textContent = el.value ? platesText(Number(el.value)) || 'Below the weight of the bar.' : 'Enter the total weight, bar included.';
    },
    setVal(el) {
      document.getElementById('entry-val').value = el.dataset.v;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === el));
    },
    saveSet: (form) => commit((x) => {
      const u = W.current(x);
      const e = x.log[u.e];
      const d = formData(form);
      const v = Number(d.value);
      const before = x.plan.mode === 'sets' ? beatInfo(x, u, e) : null;
      W.saveSet(x, v, d.kg ?? null);
      x.belowHint = x.plan.mode === 'sets' && e.target.reps && v < e.target.reps[0] ? u.e : null;
      x.flash = before ? before(e.sets[u.s], x.pos) : null;
    }),
    skipRest: () => commit((x) => W.endRest(x)),
    restAdj: (el) => commit((x) => W.adjustRest(x, Number(el.dataset.d))),
    manualRest: () => commit((x) => { const u = W.current(x); W.startRest(x, x.log[u.e].target.rest || S.settings.restDefault); }),
    nextEx: () => commit((x) => { x.belowHint = null; W.nextExercise(x); }),
    skipEx: () => skipSheet(),
    swap: () => swapSheet(),
    swapTo: (el) => commit((x) => { W.swapExercise(x, el.dataset.ex); x.belowHint = null; }),
    pain: () => painSheet(),
    pause: () => commit((x) => W.pause(x)),
    resume: () => commit((x) => W.resume(x)),
    async finish() {
      const s = sess();
      const pr = W.progress(s);
      if (s.stage === 'main' && pr.done < pr.total) {
        const ok = await confirmSheet({ title: 'Finish now?', text: `${pr.done} of ${pr.total} sets are done. The remaining sets will be recorded as not done.`, confirm: 'Finish workout' });
        if (!ok) return;
      }
      await commit((x) => W.toSummary(x));
    },
    async saveReport(form) {
      const d = formData(form);
      const s = sess();
      const before = snapshot();
      const rec = await W.saveSession(s, { rating: numOrNull(d.rating), notes: d.notes });
      const after = snapshot();
      go('');
      celebrate({ rec, before, after });
    },
  },
};
