// Command: the daily dashboard.
import { S, saveService } from '../store.js';
import { rankState, insignia, muscleMap, XP } from '../ranks.js';
import { ordersFor } from '../orders.js';
import { earnedMedals, ribbon, pastSelf } from '../medals.js';
import { todayKey, fmt, addDays, diffDays } from '../dates.js';
import { dayInfo, keyForDay, campaignLength, PHASES, isPausedNow, resumeCampaign, setDayChoice, finalKey, endKey } from '../campaign.js';
import { SESSIONS, buildWorkout, activePain } from '../program.js';
import { dayStatus, missionCounts, streak, weekProgress, bestWorkoutOn } from '../history.js';
import { targets, dayTotals, addWater, latestWeight } from '../nutrition.js';
import { readiness, checkIn, deloadSuggestion } from '../recovery.js';
import { upcoming, permission } from '../notifications.js';
import { installState } from '../pwa.js';
import { esc, num, signed, bar, icon, toast, formData, numOrNull } from '../ui.js';
import { panel, note, stat, startMission, scale, statusLabel } from './common.js';
import { rerender, go } from '../router.js';
import { REGIONS } from '../data/exercises.js';

const pad3 = (n) => String(n).padStart(3, '0');

function heroState(today) {
  const info = dayInfo(today);
  const L = campaignLength();
  const st = dayStatus(today);
  const active = S.active;
  if (info.status === 'before') {
    const day1 = keyForDay(1);
    return {
      big: info.daysToStart === 1 ? 'Tomorrow' : `T−${info.daysToStart}`,
      bigLabel: info.daysToStart === 1 ? 'Mission begins' : 'days to day 1',
      line: `Day 1 is ${fmt.full(day1)}: IRON CHEST.`,
      status: 'Preparation',
      cta: { label: 'PREVIEW DAY 1 MISSION', act: 'preview', key: day1 },
    };
  }
  if (info.status === 'paused') {
    return { big: 'Paused', bigLabel: 'campaign on hold', line: 'Your history is kept. The day counter and end date resume when you continue.', status: 'Paused', cta: { label: 'RESUME CAMPAIGN', act: 'resume' } };
  }
  if (info.status === 'after' || info.status === 'buffer') {
    return { big: 'Done', bigLabel: `${L} days complete`, line: 'The campaign is over. Your full transformation report is ready.', status: 'Complete', cta: { label: 'VIEW TRANSFORMATION REPORT', href: '#/report' } };
  }
  const meta = SESSIONS[info.session];
  const w = buildWorkout(today);
  const base = {
    big: pad3(info.n), bigLabel: `of ${L}`, session: info.session,
    line: `${w.title}: ${w.focus}`, phase: info.phase, deload: info.deload, taper: info.taper, estMin: w.estMin,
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

function rankCard() {
  const st = rankState();
  const r = st.ratings;
  const promoted = st.rank.n > (S.service?.rankSeen || 1);
  const medals = earnedMedals();
  const seen = new Set(S.service?.medalsSeen || []);
  const fresh = medals.filter((m) => !seen.has(m.id));
  const flash = [promoted ? `PROMOTED TO ${st.rank.name.toUpperCase()}` : '', fresh.length ? `${fresh.length === 1 ? 'NEW MEDAL' : `${fresh.length} NEW MEDALS`}: ${fresh.slice(0, 3).map((m) => m.name.toUpperCase()).join(', ')}${fresh.length > 3 ? ' …' : ''}` : ''].filter(Boolean);
  return `<section class="panel rank-card${flash.length ? ' promoted' : ''}" aria-label="Rank">
    ${flash.map((f) => `<p class="promo-flash">${esc(f)}</p>`).join('')}
    <div class="rc-main">
      <a class="rc-ins" href="#/rank">${insignia(st.rank.n, { size: 64 })}</a>
      <div class="rc-text"><p class="rc-name"><a href="#/rank">${st.rank.name}</a></p>
        <p class="rc-sub">Strength <strong>${st.strength}</strong> · ${num(st.xp)} XP</p>
        ${st.next ? `<div class="rc-next"><span>${st.next.name}</span>${bar(Math.min(st.strength / (st.next.str || 1), st.xp / st.next.xp, 1), 1)}</div>
        <p class="muted small">${st.limitedBy === 'strength' ? `Needs ${st.need.str} more strength points.` : st.limitedBy === 'service' ? `Needs ${num(st.need.xp)} more XP.` : `Needs ${st.need.str} strength and ${num(st.need.xp)} XP.`}</p>` : '<p class="muted small">Highest rank.</p>'}
      </div>
      <a class="rc-map" href="#/rank" aria-label="Muscle map">${muscleMap(r.muscles, { small: true })}</a>
    </div>
    ${medals.length ? `<a class="rack" href="#/rank?s=medals" aria-label="${medals.length} medals">${medals.slice(-18).map((m) => `<span title="${esc(m.name)}">${ribbon(m, true, { w: 30, h: 10 })}</span>`).join('')}</a>` : ''}
    ${flash.length ? '<button class="btn primary sm" data-act="ackRank">Acknowledge</button>' : ''}
  </section>`;
}

function ordersPanel(today) {
  const o = ordersFor(today);
  if (!o.length) return '';
  const done = o.filter((x) => x.done).length;
  return panel("Today's orders", `<ul class="orders-list">${o.map((x) => `<li class="${x.done ? 'done' : ''}"><a href="${x.href}"><span class="ord-box" aria-hidden="true">${x.done ? icon('check') : ''}</span><span class="ord-text">${esc(x.text)}${x.progress && !x.done ? `<small>${x.id === 'water' ? `${num(x.progress[0] / 1000, 2)} of ${num(x.progress[1] / 1000, 1)} L` : `${x.progress[0]} of ${x.progress[1]} g`}</small>` : ''}</span><span class="sr-only">${x.done ? 'done' : 'not done yet'}</span></a></li>`).join('')}</ul>
    <p class="muted small">Each order ticks itself off when you log it. ${XP.order} XP each.</p>`, { meta: `${done} of ${o.length} · +${done * XP.order} XP` });
}

function pastPanel(today) {
  const p = pastSelf(today);
  if (!p || (!p.rows.length && p.body.weight.then === p.body.weight.now)) return '';
  const fmtV = (r, v) => (r.unit === 'kg' ? `${num(v, 1)} kg` : r.unit === 'sec' ? `${v} s` : `${v}`);
  const rows = p.rows.slice(0, 5).map((r) => `<tr><th scope="row"><a href="#/ex/${r.id}">${esc(r.name)}</a>${r.unit === 'kg' ? '<small>est. one-rep max</small>' : ''}</th><td>${fmtV(r, r.then)}</td><td><strong>${fmtV(r, r.now)}</strong></td><td class="${r.diff > 0 ? 'pos' : ''}">${signed(r.diff, r.unit === 'kg' ? 1 : 0)}</td></tr>`);
  const bw = p.body.weight, ws = p.body.waist;
  if (bw.then != null && bw.now != null && bw.then !== bw.now) rows.push(`<tr><th scope="row">Bodyweight</th><td>${num(bw.then, 1)} kg</td><td><strong>${num(bw.now, 1)} kg</strong></td><td>${signed(Math.round((bw.now - bw.then) * 10) / 10, 1)}</td></tr>`);
  if (ws.then != null && ws.now != null && ws.then !== ws.now) rows.push(`<tr><th scope="row">Waist</th><td>${num(ws.then, 1)} cm</td><td><strong>${num(ws.now, 1)} cm</strong></td><td>${signed(Math.round((ws.now - ws.then) * 10) / 10, 1)}</td></tr>`);
  if (!rows.length) return '';
  return panel('You against your past self', `<div class="table-wrap"><table class="data past"><thead><tr><th></th><th>${p.refKey ? esc(p.label.replace(/^./, (c) => c.toUpperCase())) : 'First time'}</th><th>Now</th><th>Change</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    <p class="muted small">Best sets up to ${p.refKey ? fmt.short(p.refKey) : 'your first session'} compared with your best now.</p>`, { meta: '<a href="#/analytics">Analytics</a>' });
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

function weekStrip(today) {
  const wp = weekProgress(today);
  const pills = wp.days.map((d) => {
    const code = d.info.status === 'active' ? SESSIONS[d.info.session]?.code : d.info.status === 'paused' ? '··' : '';
    const mark = d.status === 'complete' ? icon('check') : d.status === 'missed' ? '<span class="miss-x">×</span>' : d.status === 'partial' ? '<span class="half"></span>' : '';
    return `<a class="day-pill st-${d.status}${d.key === today ? ' now' : ''}" href="#/mission/${d.key}">
      <span class="dp-wd">${fmt.wd(d.key)}</span><span class="dp-code">${code || '–'}</span><span class="dp-mark">${mark}</span></a>`;
  }).join('');
  return { html: `<div class="week-strip">${pills}</div>`, wp };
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
    const st = streak(today);
    const n = info.n && info.n <= L ? info.n : info.status === 'before' ? 0 : L;
    const remaining = info.status === 'before' ? L : Math.max(0, L - n);
    const strip = weekStrip(info.status === 'before' ? keyForDay(1) : today);

    const sw = S.profile.startWeight;
    const cw = latestWeight();
    const lastWaist = [...S.measurements].reverse().find((m) => m.waist);
    const lastWeigh = [...S.measurements].reverse().find((m) => m.weight);

    const t = targets();
    const tot = dayTotals(today);
    const rec = S.recovery[today];
    const ready = readiness(rec);
    const pains = activePain();
    const deload = info.status === 'active' && !info.deload ? deloadSuggestion(today) : null;
    const up = upcoming(3);
    const perm = permission();

    const phaseBadge = h.phase ? `<span class="badge">Phase ${h.phase.n}: ${h.phase.name}</span>` : '';
    const weekBadge = h.deload ? '<span class="badge calm">Recovery week</span>' : h.taper ? '<span class="badge calm">Taper week</span>' : '';
    const cta = h.cta.href
      ? `<a class="btn primary xl cmd" href="${h.cta.href}">${h.cta.label}</a>`
      : `<button class="btn primary xl cmd" data-act="${h.cta.act}"${h.cta.key ? ` data-key="${h.cta.key}"` : ''}>${h.cta.label}</button>`;
    const testAlt = info.session === 'assessment' && info.test !== 'final' && h.status === 'Not started'
      ? `<button class="btn link" data-act="swapTest">Do the Hell Circuit instead and test another time</button>` : '';
    const otherActive = S.active && S.active.key !== today
      ? note('caution', `Unfinished mission from ${fmt.day(S.active.key)}: ${esc(S.active.plan.title)}.`, ` <a href="#/workout">Resume it</a>`) : '';

    return `
    <div class="screen dash">
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-mark">
          <p class="wm-top">OPERATION</p>
          <h1 id="hero-title" class="wm">IRON SOLDIER</h1>
          <p class="motto">180 DAYS. ONE MISSION. TOTAL TRANSFORMATION.</p>
        </div>
        <div class="hero-orders">
          <div class="day-counter">
            ${info.status === 'active' ? '<span class="dc-pre">Day</span>' : ''}<span class="dc-big">${h.big}</span><span class="dc-label">${h.bigLabel}</span>
          </div>
          <div class="orders">
            <p class="orders-date">${fmt.full(today)}</p>
            <p class="orders-line">${esc(h.line)}</p>
            <div class="badges"><span class="badge status ${h.done ? 'ok' : ''}">${h.status}</span>${phaseBadge}${weekBadge}${h.estMin && !h.done ? `<span class="badge">About ${h.estMin} min</span>` : ''}${h.place && !h.done ? `<a class="place-badge ${h.place}" href="#/mission/${todayKey()}" title="Change where you train today">${h.place === 'gym' ? 'Gym plan' : 'Home plan'}</a>` : ''}</div>
          </div>
          ${cta}
          ${testAlt}
          ${info.status === 'active' && info.session !== 'recovery' && !h.done && !(S.active && S.active.key === today) ? '<a class="btn link quick-link" href="#/quick">Short on time? Quick mission</a>' : ''}
        </div>
      </section>
      ${otherActive}
      ${pains.length ? note('stop', `Active pain report: ${pains.map((p) => esc(REGIONS[p.region])).join(', ')}. Exercises that load this area are flagged and skipped by default.`, ' <a href="#/recovery">Review</a>') : ''}
      ${deload ? note('caution', `${deload} Consider making this week a recovery week.`, ' <a href="#/recovery">Recovery options</a>') : ''}

      <div class="stats4">
        ${stat('Transformation day', info.status === 'active' ? `${n}` : info.status === 'before' ? '0' : `${L}`, `of ${L}`)}
        ${stat('Days completed', `${counts.completed}`, `${counts.training} training sessions`)}
        ${stat('Days remaining', `${remaining}`, info.status === 'active' ? `ends ${fmt.short(endKey())}` : '')}
        ${stat('Current streak', `${st}`, st === 1 ? 'day' : 'days')}
      </div>

      ${S.workouts.length || info.status === 'active' ? rankCard() : ''}
      ${info.status === 'active' ? ordersPanel(today) : ''}
      ${pastPanel(today)}

      ${panel('Campaign', campaignGrid(today), { meta: `<a href="#/campaign">Overview</a> <a href="#/calendar">Calendar</a>` })}

      ${panel(info.status === 'before' ? 'First week' : 'This week', strip.html, { meta: strip.wp.total ? `${strip.wp.done} of ${strip.wp.total} training sessions` : '' })}

      <div class="cols2">
        ${panel('Body', `
          <dl class="ledger">
            <div><dt>Current weight</dt><dd>${num(cw, 1)} kg${lastWeigh ? `<small>${fmt.short(lastWeigh.date)}</small>` : '<small>start value</small>'}</dd></div>
            <div><dt>Starting weight</dt><dd>${num(sw, 1)} kg<small>${signed(cw - sw, 1)} kg</small></dd></div>
            <div><dt>Latest waist</dt><dd>${lastWaist ? `${num(lastWaist.waist, 1)} cm<small>${fmt.short(lastWaist.date)}</small>` : '<span class="muted">Not measured yet</span>'}</dd></div>
          </dl>
          <a class="btn ghost sm" href="#/progress">Log measurements</a>`)}
        ${panel('Fuel today', `
          <div class="fuel">
            <div class="fuel-row"><span>Protein</span><span>${num(tot.p)} / ${t.protein ?? '–'} g</span></div>${bar(tot.p, t.protein || 1)}
            <div class="fuel-row"><span>Energy</span><span>${num(tot.kcal)} / ${t.kcal ?? '–'} kcal</span></div>${bar(tot.kcal, t.kcal || 1, t.kcal && tot.kcal > t.kcal * 1.05 ? 'over' : '')}
            <div class="fuel-row"><span>Water</span><span>${num(tot.water / 1000, 2)} / ${num(t.water / 1000, 1)} L</span></div>${bar(tot.water, t.water || 1, 'water')}
          </div>
          <div class="btn-row"><button class="btn ghost sm" data-act="water" data-ml="250">${icon('drop')} +250 ml</button><a class="btn ghost sm" href="#/nutrition">Log food</a></div>`)}
      </div>

      ${info.status === 'active' ? panel('Recovery check-in', ready ? `
          <p class="ready ready-${ready.level}"><strong>${ready.label}</strong> ${ready.advice}</p>
          <p class="muted small">Sleep ${rec.sleep ?? '–'} h, energy ${rec.energy ?? '–'}/5, soreness ${rec.soreness ?? '–'}/5. <a href="#/recovery">Edit</a></p>`
        : `<form class="quick-check" data-submit="checkin">
            <label class="field"><span>Sleep last night (hours)</span><input type="number" name="sleep" min="0" max="16" step="0.5" inputmode="decimal" placeholder="7.5"></label>
            <div class="field"><span>Energy</span>${scale('energy', null, ['1 Low', '2', '3', '4', '5 High'])}</div>
            <div class="field"><span>Muscle soreness</span>${scale('soreness', null, ['1 None', '2', '3', '4', '5 Severe'])}</div>
            <button class="btn primary sm" type="submit">Save check-in</button>
          </form>`, { meta: '<a href="#/recovery">Recovery</a>' }) : prestartChecklist()}

      ${panel('Upcoming reminders', up.length ? `<ul class="rem-list">${up.map((o) => `<li><time>${o.date === today ? fmt.time(o.at) : `${fmt.wd(o.date)} ${fmt.time(o.at)}`}</time><span><strong>${esc(o.msg.title)}</strong> ${esc(o.msg.body)}</span></li>`).join('')}</ul>` : '<p class="muted">No reminders in the next 48 hours.</p>',
        { meta: `<a href="#/alerts">${perm === 'granted' ? 'Settings' : perm === 'denied' ? 'Blocked: fix' : 'Turn on'}</a>` })}
    </div>`;
  },
  actions: {
    async start() { await startMission(todayKey()); },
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
