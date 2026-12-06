// Command: the daily dashboard.
import { S, saveService } from '../store.js';
import { rankState, rankBadge, rankMetal, muscleMap, XP } from '../ranks.js';
import { soldier } from '../mascot.js';
import { coachLine } from '../coach.js';
import { ordersFor } from '../orders.js';
import { earnedMedals, ribbon, pastSelf } from '../medals.js';
import { todayKey, fmt, addDays, diffDays, nextMonday } from '../dates.js';
import { dayInfo, keyForDay, campaignLength, PHASES, isPausedNow, resumeCampaign, setDayChoice, finalKey, endKey, nothingLoggedSinceStart, restartCampaign } from '../campaign.js';
import { SESSIONS, buildWorkout, activePain } from '../program.js';
import { dayStatus, missionCounts, streak, weekProgress, bestWorkoutOn } from '../history.js';
import { targets, dayTotals, addWater, latestWeight } from '../nutrition.js';
import { readiness, checkIn, deloadSuggestion } from '../recovery.js';
import { upcoming, permission } from '../notifications.js';
import { installState } from '../pwa.js';
import { esc, num, signed, bar, icon, toast, formData, numOrNull, ring } from '../ui.js';
import { panel, note, stat, startMission, scale, statusLabel } from './common.js';
import { rerender, go } from '../router.js';
import { REGIONS } from '../data/exercises.js';

function heroState(today) {
  const info = dayInfo(today);
  const L = campaignLength();
  const st = dayStatus(today);
  const active = S.active;
  if (info.status === 'before') {
    const day1 = keyForDay(1);
    return {
      day: info.daysToStart === 1 ? 'Day 1 is tomorrow' : `Day 1 in ${info.daysToStart} days`, code: 'IRON CHEST', focus: `${fmt.full(day1)}. Chest, triceps and core.`,
      status: 'Getting ready', cta: { label: 'PREVIEW DAY 1 MISSION', act: 'preview', key: day1 },
    };
  }
  if (info.status === 'paused') return { day: 'Paused', code: 'ON HOLD', focus: 'Your history is kept. The day counter and the end date wait for you.', status: 'Paused', cta: { label: 'RESUME CAMPAIGN', act: 'resume' } };
  if (info.status === 'after' || info.status === 'buffer') return { day: `${L} days`, code: 'COMPLETE', focus: 'The campaign is over. Your transformation report is ready.', status: 'Complete', done: true, cta: { label: 'VIEW TRANSFORMATION REPORT', href: '#/report' } };
  if (info.status === 'unset') return { day: 'Not set up', code: 'IRON SOLDIER', focus: 'Choose day 1 to begin.', status: 'Setup', cta: { label: 'SET UP', href: '#/setup' } };
  const w = buildWorkout(today);
  const base = {
    day: info.n > L ? 'Final day' : `Day ${info.n}`, of: info.n > L ? '' : `of ${L}`, code: w.title, focus: w.focus, session: info.session,
    phase: info.phase, deload: info.deload, taper: info.taper, estMin: w.estMin, count: w.mode === 'sets' ? w.exercises.length : w.mode === 'circuit' ? w.circuit.items.length : null,
    place: w.mode === 'sets' || w.mode === 'circuit' ? (active && active.key === today ? active.plan.place : w.place) : null,
  };
  if (active && active.key === today) return { ...base, status: active.stage === 'brief' ? 'Briefing open' : 'In progress', cta: { label: "CONTINUE TODAY'S MISSION", act: 'start' } };
  if (st === 'complete') {
    const rec = bestWorkoutOn(today);
    return { ...base, status: 'Mission accomplished', done: true, cta: rec ? { label: 'VIEW MISSION REPORT', href: `#/mission/${today}` } : { label: 'VIEW DAY', href: `#/mission/${today}` } };
  }
  if (info.session === 'recovery') return { ...base, status: 'Recovery day', cta: { label: 'START RECOVERY PROTOCOL', act: 'start' } };
  if (st === 'rest-taken') return { ...base, status: 'Rest day taken', cta: { label: "START TODAY'S MISSION", act: 'start' } };
  return { ...base, status: st === 'partial' ? 'Partly done' : 'Not started', cta: { label: info.session === 'assessment' ? 'START ASSESSMENT' : "START TODAY'S MISSION", act: 'start' } };
}

/** Top line: wordmark, streak and XP. */
function topBar(today, st) {
  const s = streak(today);
  return `<div class="dash-top">
    <a class="dt-mark" href="#/campaign" aria-label="Campaign overview">IRON SOLDIER</a>
    <div class="dt-chips">
      <a class="dt-chip streak${s ? ' hot' : ''}" href="#/calendar" aria-label="Streak ${s} ${s === 1 ? 'day' : 'days'}">${icon('flame')}<strong>${s}</strong></a>
      <a class="dt-chip xp" href="#/rank" aria-label="${num(st.xp)} service XP">${icon('bolt')}<strong>${num(st.xp)}</strong></a>
      <a class="dt-chip rk" href="#/rank" aria-label="Rank ${esc(st.rank.name)}">${rankBadge(st.rank.n, { size: 26, label: false })}</a>
    </div>
  </div>`;
}

/** The Soldier, dressed for your rank, with today's line. */
function coachBlock(today, st) {
  const c = coachLine(today);
  const rb = earnedMedals().slice(-2).map((m) => m.ribbon);
  return `<div class="coach">${soldier({ mood: c.mood, rank: st.rank.n, ribbons: rb, size: 92, label: 'Soldier, your coach' })}<p class="coach-say">${c.text}</p></div>`;
}

/** Monday to Sunday as a path of nodes, like a lesson path. */
function weekPath(today, startKey) {
  const wp = weekProgress(startKey);
  const nodes = wp.days.map((d) => {
    const rec = d.info.session === 'recovery';
    const code = d.info.status === 'active' ? (rec ? '' : SESSIONS[d.info.session]?.code || '') : d.info.status === 'paused' ? '··' : '';
    const inner = d.status === 'complete' ? icon('check') : rec ? icon('moon') : d.status === 'missed' ? '<span class="wp-x">×</span>' : `<span>${code || '–'}</span>`;
    const label = `${fmt.day(d.key)}: ${SESSIONS[d.info.session]?.name || 'no session'}, ${statusLabel[d.status] || d.status}`;
    return `<li class="wp-node st-${d.status}${d.key === today ? ' now' : ''}${rec ? ' rec' : ''}"><a href="#/mission/${d.key}" aria-label="${esc(label)}"><span class="wp-dot">${inner}</span><span class="wp-wd">${fmt.wd(d.key)}</span></a></li>`;
  }).join('');
  return { html: `<ol class="week-path">${nodes}</ol>`, wp };
}

function fuelPanel(today) {
  const t = targets();
  const tot = dayTotals(today);
  const cell = (cls, value, max, big, unit, label) => `<div class="fuel-ring ${cls}">${ring(value, max || 1, { size: 86, stroke: 9, cls, label: `${label}: ${big} of ${max ? num(max) : '–'} ${unit}` })}
    <div class="fr-in"><strong>${big}</strong><small>${unit}</small></div><span class="fr-label">${label}</span></div>`;
  const protLeft = t.protein ? Math.max(0, Math.round(t.protein - tot.p)) : null;
  return panel('Fuel today', `<div class="fuel-rings">
      ${cell('kcal', tot.kcal, t.kcal, num(tot.kcal), t.kcal ? `of ${num(t.kcal)}` : 'kcal', 'Energy')}
      ${cell('protein', tot.p, t.protein, num(tot.p), t.protein ? `of ${t.protein} g` : 'g', 'Protein')}
      ${cell('water', tot.water, t.water, num(tot.water / 1000, 1), `of ${num((t.water || 0) / 1000, 1)} L`, 'Water')}
    </div>
    ${protLeft != null ? `<p class="muted small">${protLeft > 0 ? `${protLeft} g of protein to go.` : 'Protein target reached.'}${t.kcal && tot.kcal > t.kcal * 1.05 ? ' Energy is over target today.' : ''}</p>` : ''}
    <div class="btn-row"><button class="btn sm" data-act="water" data-ml="250">${icon('drop')} +250 ml</button><a class="btn sm primary" href="#/nutrition">${icon('plus')} Log food</a></div>`, { meta: '<a href="#/nutrition">Nutrition</a>' });
}

function rankCard(st) {
  const r = st.ratings;
  const promoted = st.rank.n > (S.service?.rankSeen || 1);
  const medals = earnedMedals();
  const seen = new Set(S.service?.medalsSeen || []);
  const fresh = medals.filter((m) => !seen.has(m.id));
  const flash = [promoted ? `Promoted to ${st.rank.name}` : '', fresh.length ? `${fresh.length === 1 ? 'New medal' : `${fresh.length} new medals`}: ${fresh.slice(0, 3).map((m) => m.name).join(', ')}${fresh.length > 3 ? ' and more' : ''}` : ''].filter(Boolean);
  const prog = st.next ? Math.min(st.strength / (st.next.str || 1), st.xp / st.next.xp, 1) : 1;
  return `<section class="panel rank-card m-${rankMetal(st.rank.n)}${flash.length ? ' promoted' : ''}" aria-label="Rank">
    ${flash.map((f) => `<p class="promo-flash">${esc(f)}</p>`).join('')}
    <div class="rc-main">
      <a class="rc-ins" href="#/rank">${rankBadge(st.rank.n, { size: 70, glow: true })}</a>
      <div class="rc-text"><p class="rc-name"><a href="#/rank">${st.rank.name}</a></p>
        <p class="rc-sub"><span><strong>${st.strength}</strong> strength</span><span><strong>${num(st.xp)}</strong> XP</span></p>
        ${st.next ? `<div class="rc-next">${bar(prog, 1)}<span>Next: ${st.next.name}</span></div>` : '<p class="muted small">Highest rank.</p>'}
      </div>
      <a class="rc-map" href="#/rank" aria-label="Muscle map">${muscleMap(r.muscles, { small: true })}</a>
    </div>
    ${medals.length ? `<a class="rack" href="#/rank?s=medals" aria-label="${medals.length} medals">${medals.slice(-16).map((m) => `<span title="${esc(m.name)}">${ribbon(m, true, { w: 32, h: 11 })}</span>`).join('')}</a>` : ''}
    ${flash.length ? '<button class="btn primary sm" data-act="ackRank">Acknowledge</button>' : ''}
  </section>`;
}

/** Day 1 has passed but nothing was trained: offer to move day 1 to the coming Monday. */
function freshStart(today) {
  const start = S.profile.startDate;
  if (!start || today <= start || !nothingLoggedSinceStart() || isPausedNow()) return '';
  const target = nextMonday(today);
  return `<section class="fresh-start" aria-label="Start date">
    <p><strong>Day 1 was ${fmt.full(start)}</strong>, and no training is logged since then. Move day 1 to ${fmt.full(target)} so the 180 days start when you do.</p>
    <button class="btn primary" data-act="freshStart" data-key="${target}">Start on ${fmt.day(target)}</button>
  </section>`;
}

function ordersPanel(today) {
  const o = ordersFor(today);
  if (!o.length) return '';
  const done = o.filter((x) => x.done).length;
  return panel("Today's orders", `<div class="orders-head">${ring(done, o.length, { size: 46, stroke: 6, cls: 'orders', label: `${done} of ${o.length} orders done` })}<p><strong>${done} of ${o.length}</strong> done<br><span class="muted small">+${done * XP.order} XP so far today</span></p></div><ul class="orders-list">${o.map((x) => `<li class="${x.done ? 'done' : ''}"><a href="${x.href}"><span class="ord-box" aria-hidden="true">${x.done ? icon('check') : ''}</span><span class="ord-text">${esc(x.text)}${x.progress && !x.done ? `<small>${x.id === 'water' ? `${num(x.progress[0] / 1000, 2)} of ${num(x.progress[1] / 1000, 1)} L` : `${x.progress[0]} of ${x.progress[1]} g`}</small>` : ''}</span><span class="sr-only">${x.done ? 'done' : 'not done yet'}</span></a></li>`).join('')}</ul>
    <p class="muted small">Each order ticks itself off when you log it, ${XP.order} XP each.</p>`);
}

function pastPanel(today) {
  const p = pastSelf(today);
  if (!p) return '';
  const fmtV = (r, v) => (r.unit === 'kg' ? `${num(v, 1)} kg` : r.unit === 'sec' ? `${v} s` : `${v}`);
  const items = p.rows.filter((r) => r.diff !== 0).slice(0, 5).map((r) => ({
    name: `<a href="#/ex/${r.id}">${esc(r.name)}</a>${r.unit === 'kg' ? '<small>estimated one-rep max</small>' : ''}`,
    then: fmtV(r, r.then), now: fmtV(r, r.now), diff: `${signed(r.diff, r.unit === 'kg' ? 1 : 0)}${r.unit === 'kg' ? ' kg' : r.unit === 'sec' ? ' s' : ''}`, good: r.diff > 0,
  }));
  const bw = p.body.weight, ws = p.body.waist;
  if (bw.then != null && bw.now != null && Math.abs(bw.now - bw.then) >= 0.1) items.push({ name: 'Bodyweight', then: `${num(bw.then, 1)} kg`, now: `${num(bw.now, 1)} kg`, diff: `${signed(Math.round((bw.now - bw.then) * 10) / 10, 1)} kg`, good: null });
  if (ws.then != null && ws.now != null && Math.abs(ws.now - ws.then) >= 0.1) items.push({ name: 'Waist', then: `${num(ws.then, 1)} cm`, now: `${num(ws.now, 1)} cm`, diff: `${signed(Math.round((ws.now - ws.then) * 10) / 10, 1)} cm`, good: ws.now < ws.then });
  if (!items.length) return '';
  return panel('You against your past self', `<ul class="past-list">${items.map((x) => `<li><div class="pl-name">${x.name}</div><div class="pl-vals"><span>${x.then}</span>${icon('right')}<strong>${x.now}</strong></div><span class="pl-diff${x.good === true ? ' up' : ''}">${x.diff}</span></li>`).join('')}</ul>
    <p class="muted small">${p.refKey ? `Your best ${esc(p.label)} (${fmt.short(p.refKey)}) against your best now.` : 'Your first session against your best now.'}</p>`, { meta: '<a href="#/analytics">Analytics</a>' });
}

function campaignGrid(today) {
  const L = campaignLength();
  const weeks = Math.ceil((L + 1) / 7);
  const phaseStartWeeks = new Set(PHASES.map((p) => Math.ceil(p.from / 7)));
  const cols = [];
  for (let w = 1; w <= weeks; w++) {
    const cells = [];
    for (let d = 0; d < 7; d++) {
      const n = (w - 1) * 7 + d + 1;
      if (n > L + 1) { cells.push('<span class="cell none"></span>'); continue; }
      const key = n === L + 1 ? finalKey() : keyForDay(n);
      if (!key) { cells.push('<span class="cell none"></span>'); continue; }
      const info = dayInfo(key);
      const st = dayStatus(key, today);
      const cls = [`cell`, `s-${st}`];
      if (info.session === 'recovery') cls.push('rec');
      if (info.session === 'assessment') cls.push('test');
      if (key === today) cls.push('now');
      const label = `Day ${n}, ${fmt.day(key)}: ${SESSIONS[info.session]?.name || ''}, ${statusLabel[st] || st}`;
      cells.push(`<a class="${cls.join(' ')}" href="#/mission/${key}" title="${esc(label)}" aria-label="${esc(label)}"></a>`);
    }
    cols.push(`<div class="week${phaseStartWeeks.has(w) && w > 1 ? ' phase-start' : ''}">${cells.join('')}</div>`);
  }
  const labels = PHASES.map((p) => {
    const span = Math.ceil(p.to / 7) - Math.ceil(p.from / 7) + 1;
    return `<span style="flex:${span}">${p.n}</span>`;
  }).join('');
  return `<div class="grid180" role="group" aria-label="Campaign grid, one square per day">
      <div class="grid-weeks">${cols.join('')}</div>
      <div class="grid-phases" aria-hidden="true">${labels}</div>
    </div>
    <div class="legend" aria-hidden="true">
      <span><i class="cell s-complete"></i>Completed</span><span><i class="cell s-partial"></i>Partly done</span>
      <span><i class="cell s-missed"></i>Missed</span><span><i class="cell rec s-future"></i>Recovery</span><span><i class="cell test s-future"></i>Assessment</span>
    </div>`;
}

function prestartChecklist() {
  const p = S.profile;
  const items = [
    { done: !!(p.age && p.sex), text: 'Add age and sex so the calorie target can be calculated', href: '#/profile' },
    { done: S.measurements.length > 0, text: 'Log your starting weight and measurements', href: '#/progress' },
    { done: S.photoMeta.length > 0, text: 'Take your starting photos (front, side, back)', href: '#/progress?tab=photos' },
    { done: permission() === 'granted', text: 'Turn on reminders', href: '#/alerts' },
    { done: installState() === 'installed', text: 'Install the app on your phone for offline use', href: '#/profile#install' },
  ];
  const done = items.filter((i) => i.done).length;
  return panel('Before day 1', `<ul class="checklist">${items.map((i) => `<li class="${i.done ? 'done' : ''}"><a href="${i.href}"><span class="ck">${i.done ? icon('check') : ''}</span><span>${i.text}</span></a></li>`).join('')}</ul>`, { meta: `${done} of ${items.length}` });
}

export default {
  id: 'command',
  render() {
    const today = todayKey();
    const info = dayInfo(today);
    const L = campaignLength();
    const h = heroState(today);
    const counts = missionCounts(today);
    const stk = streak(today);
    const n = info.n && info.n <= L ? info.n : info.status === 'before' ? 0 : L;
    const remaining = info.status === 'before' ? L : Math.max(0, L - n);
    const path = weekPath(today, info.status === 'before' ? keyForDay(1) : today);
    const rs = rankState();

    const sw = S.profile.startWeight;
    const cw = latestWeight();
    const lastWaist = [...S.measurements].reverse().find((m) => m.waist);
    const lastWeigh = [...S.measurements].reverse().find((m) => m.weight);

    const rec = S.recovery[today];
    const ready = readiness(rec);
    const pains = activePain();
    const deload = info.status === 'active' && !info.deload ? deloadSuggestion(today) : null;
    const up = upcoming(3);
    const perm = permission();

    const cta = h.cta.href
      ? `<a class="btn primary xl cmd" href="${h.cta.href}">${h.cta.label}</a>`
      : `<button class="btn primary xl cmd" data-act="${h.cta.act}"${h.cta.key ? ` data-key="${h.cta.key}"` : ''}>${h.cta.label}</button>`;
    const testAlt = info.session === 'assessment' && info.test !== 'final' && h.status === 'Not started'
      ? `<button class="btn link" data-act="swapTest">Do the Hell Circuit instead and test another time</button>` : '';
    const otherActive = S.active && S.active.key !== today
      ? note('caution', `Unfinished mission from ${fmt.day(S.active.key)}: ${esc(S.active.plan.title)}.`, ` <a href="#/workout">Resume it</a>`) : '';
    const chips = [
      h.phase ? `<span class="badge">Phase ${h.phase.n}: ${h.phase.name}</span>` : '',
      h.deload ? '<span class="badge calm">Recovery week</span>' : h.taper ? '<span class="badge calm">Taper week</span>' : '',
      h.estMin && !h.done ? `<span class="badge">${icon('timer')} ${h.estMin} min</span>` : '',
      h.count && !h.done ? `<span class="badge">${h.count} exercises</span>` : '',
      h.place && !h.done ? `<a class="place-badge ${h.place}" href="#/mission/${today}" title="Change where you train today">${h.place === 'gym' ? 'Gym plan' : 'Home plan'}</a>` : '',
    ].join('');

    return `
    <div class="screen dash">
      ${topBar(today, rs)}
      ${coachBlock(today, rs)}
      <section class="hero briefing${h.done ? ' done' : ''}" aria-labelledby="hero-title">
        <div class="br-top"><p class="br-day">${h.day}${h.of ? ` <span>${h.of}</span>` : ''}</p><span class="badge status ${h.done ? 'ok' : ''}">${h.status}</span></div>
        <h1 id="hero-title" class="br-code">${esc(h.code)}</h1>
        <p class="br-focus">${esc(h.focus || '')}</p>
        <div class="badges">${chips}</div>
        ${cta}
        ${testAlt}
        ${info.status === 'active' && info.session !== 'recovery' && !h.done && !(S.active && S.active.key === today) ? '<a class="btn link quick-link" href="#/quick">Short on time? Quick mission</a>' : ''}
      </section>
      ${otherActive}
      ${freshStart(today)}
      ${pains.length ? note('stop', `Active pain report: ${pains.map((p) => esc(REGIONS[p.region])).join(', ')}. Exercises that load this area are flagged and skipped by default.`, ' <a href="#/recovery">Review</a>') : ''}
      ${deload ? note('caution', `${deload} Consider making this week a recovery week.`, ' <a href="#/recovery">Recovery options</a>') : ''}

      ${panel(info.status === 'before' ? 'First week' : 'This week', path.html, { meta: path.wp.total ? `${path.wp.done} of ${path.wp.total} done` : '' })}
      ${info.status === 'active' ? ordersPanel(today) : ''}
      ${info.status !== 'unset' ? fuelPanel(today) : ''}
      ${S.workouts.length || info.status === 'active' ? rankCard(rs) : ''}

      <div class="stats4 compact">
        ${stat('Day', info.status === 'active' ? `${n}` : info.status === 'before' ? '0' : `${L}`, `of ${L}`)}
        ${stat('Days completed', `${counts.completed}`, `${counts.training} training`)}
        ${stat('Days left', `${remaining}`, info.status === 'active' ? `ends ${fmt.short(endKey())}` : '')}
        ${stat('Streak', `${stk}`, stk === 1 ? 'day' : 'days')}
      </div>

      ${pastPanel(today)}

      ${info.status === 'active' ? panel('Recovery check-in', ready ? `
          <p class="ready ready-${ready.level}"><strong>${ready.label}</strong> ${ready.advice}</p>
          <p class="muted small">Sleep ${rec.sleep ?? '–'} h, energy ${rec.energy ?? '–'}/5, soreness ${rec.soreness ?? '–'}/5. <a href="#/recovery">Edit</a></p>`
        : `<form class="quick-check" data-submit="checkin">
            <label class="field"><span>Sleep last night (hours)</span><input type="number" name="sleep" min="0" max="16" step="0.5" inputmode="decimal" placeholder="7.5"></label>
            <div class="field"><span>Energy</span>${scale('energy', null, ['1 Low', '2', '3', '4', '5 High'])}</div>
            <div class="field"><span>Muscle soreness</span>${scale('soreness', null, ['1 None', '2', '3', '4', '5 Severe'])}</div>
            <button class="btn primary sm" type="submit">Save check-in</button>
          </form>`, { meta: '<a href="#/recovery">Recovery</a>' }) : info.status === 'before' ? prestartChecklist() : ''}

      ${panel('Campaign', campaignGrid(today), { meta: `<a href="#/campaign">Overview</a> <a href="#/calendar">Calendar</a>` })}

      ${panel('Body', `
          <dl class="ledger">
            <div><dt>Current weight</dt><dd>${num(cw, 1)} kg${lastWeigh ? `<small>${fmt.short(lastWeigh.date)}</small>` : '<small>start value</small>'}</dd></div>
            <div><dt>Starting weight</dt><dd>${num(sw, 1)} kg<small>${signed(cw - sw, 1)} kg</small></dd></div>
            <div><dt>Latest waist</dt><dd>${lastWaist ? `${num(lastWaist.waist, 1)} cm<small>${fmt.short(lastWaist.date)}</small>` : '<span class="muted">Not measured yet</span>'}</dd></div>
          </dl>
          <a class="btn ghost sm" href="#/progress">Log measurements</a>`)}

      ${panel('Upcoming reminders', up.length ? `<ul class="rem-list">${up.map((o) => `<li><time>${o.date === today ? fmt.time(o.at) : `${fmt.wd(o.date)} ${fmt.time(o.at)}`}</time><span><strong>${esc(o.msg.title)}</strong> ${esc(o.msg.body)}</span></li>`).join('')}</ul>` : '<p class="muted">No reminders in the next 48 hours.</p>',
        { meta: `<a href="#/alerts">${perm === 'granted' ? 'Settings' : perm === 'denied' ? 'Blocked: fix' : 'Turn on'}</a>` })}
    </div>`;
  },
  actions: {
    async start() { await startMission(todayKey()); },
    async freshStart(el) {
      await restartCampaign(el.dataset.key, { clear: false });
      toast(`Day 1 is now ${fmt.full(el.dataset.key)}.`);
      rerender();
    },
    async ackRank() { await saveService({ ...S.service, rankSeen: rankState().rank.n, medalsSeen: earnedMedals().map((m) => m.id) }); rerender(); },
    preview(el) { go(`mission/${el.dataset.key}`); },
    async resume() { await resumeCampaign(); toast('Campaign resumed.'); rerender(); },
    async swapTest() { await setDayChoice(todayKey(), 'hell'); toast('Today is a Hell Circuit. Run the assessment from Progress, Fitness tests.'); rerender(); },
    async water(el) { await addWater(todayKey(), Number(el.dataset.ml)); rerender(); },
    async checkin(form) {
      const d = formData(form);
      if (d.sleep === '' && !d.energy && !d.soreness) { toast('Enter at least one value.', { kind: 'error' }); return; }
      await checkIn(todayKey(), { sleep: numOrNull(d.sleep), energy: numOrNull(d.energy), soreness: numOrNull(d.soreness) });
      toast('Check-in saved.');
      rerender();
    },
  },
};
