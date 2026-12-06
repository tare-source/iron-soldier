// Rank: your military rank and badge, strength per muscle on the muscle map, lift ratings, medals and the rank ladder.
import { S, saveService } from '../store.js';
import { EX, isAvailable } from '../data/exercises.js';
import { MUS } from '../data/muscles.js';
import { rankState, RANKS, rankBadge, rankMetal, muscleMap, tierLegend, MUSCLES, PRIORITY_MUSCLES, CORE_MUSCLES, STD_LEVELS, STD_METALS, XP } from '../ranks.js';
import { esc, num, bar, openSheet } from '../ui.js';
import '../orders.js';
import { MEDALS, MEDAL, medalState, ribbon } from '../medals.js';
import { header, panel, note } from './common.js';
import { fmt } from '../dates.js';
import { rerender } from '../router.js';

let sel = null;

function medalProgress(m, x, short = false) {
  if (m.phase) return x.cur ? (short ? `${x.cur}%` : `${x.cur}% of the phase's training sessions done, 80% needed`) : '';
  if (x.need && x.cur) return short ? `${num(Math.min(x.cur, x.need))} / ${num(x.need)}` : `${num(Math.min(x.cur, x.need))} of ${num(x.need)}`;
  return '';
}

function medalsPanel() {
  const ms = medalState();
  const n = MEDALS.filter((m) => ms[m.id]?.earned).length;
  const groups = [...new Set(MEDALS.map((m) => m.group))];
  return panel('Medals', groups.map((g) => `<h3 class="medal-group">${g}</h3><ul class="medals">${MEDALS.filter((m) => m.group === g).map((m) => {
    const x = ms[m.id] || {};
    return `<li class="${x.earned ? 'earned' : ''}"><button class="medal" data-act="medal" data-id="${m.id}">${ribbon(m, !!x.earned, { w: 52, h: 17 })}<span class="medal-name">${esc(m.name)}</span><span class="medal-sub">${x.earned ? fmt.short(x.earned) : medalProgress(m, x, true) || 'Not yet'}</span></button></li>`;
  }).join('')}</ul>`).join(''), { meta: `${n} of ${MEDALS.length} earned`, id: 'medals' });
}

function trainers(m, place) {
  const eq = S.profile.equipment;
  return Object.entries(MUS)
    .filter(([id, w]) => w[m] >= 1 && EX[id] && isAvailable(EX[id], eq, place) && (place === 'gym' ? EX[id].equip === 'gym' || EX[id].equip === 'bar' : true))
    .map(([id]) => EX[id]).sort((a, b) => a.lvl - b.lvl).slice(0, 4);
}

const stepBar = (x) => (x.tier.nextAt ? bar(x.score - x.tier.from, Math.max(1, x.tier.nextAt - x.tier.from), x.tier.cls) : bar(1, 1, x.tier.cls));
const toNext = (x) => (x.tier.nextAt ? `${x.tier.nextAt - x.score} to ${x.tier.nextLabel}` : 'Top tier');

function muscleDetail(st, m) {
  const x = st.ratings.muscles[m];
  const from = x.from ? st.ratings.exercises.find((e) => e.id === x.from) : null;
  const home = trainers(m, 'home'), gym = trainers(m, 'gym');
  const list = (arr) => arr.map((e) => `<a href="#/ex/${e.id}">${esc(e.name.toLowerCase())}</a>`).join(', ');
  return `<div class="mm-detail" aria-live="polite">
    <div class="mmd-head"><h3>${esc(x.name)}</h3><span class="tier-tag ${x.tier.cls}">${x.score ? x.tier.label : 'Not trained yet'}</span></div>
    ${x.score ? `<div class="mmd-score"><strong>${x.score}</strong><span>${toNext(x)}</span></div>${stepBar(x)}` : ''}
    ${from ? `<p>From your best ${esc(from.name.toLowerCase())}: ${esc(from.best)}${from.e1rm ? ` (about ${from.e1rm} kg for one rep)` : ''}, ${fmt.short(from.date)}.${x.direct ? '' : ' That exercise only helps this muscle, so it counts at a reduced share.'}</p>`
      : '<p class="muted">No logged exercise trains this muscle directly yet.</p>'}
    <p class="small">${home.length ? `At home: ${list(home)}.` : m === 'lats' ? 'At home the lats need a pull-up bar, band or dumbbells.' : ''} ${gym.length ? `At the gym: ${list(gym)}.` : ''}</p>
  </div>`;
}

function focusCard(st, m) {
  const x = st.ratings.muscles[m];
  return `<li><button class="fcard${sel === m ? ' on' : ''}" data-act="pick" data-m="${m}" aria-pressed="${sel === m}">
    <span class="fc-name">${esc(x.name)}</span><span class="tier-tag ${x.tier.cls}">${x.score ? x.tier.label : 'Not trained'}</span>
    <span class="fc-score">${x.score || '–'}</span>${stepBar(x)}<span class="fc-next">${x.score ? toNext(x) : 'Log a set to get rated'}</span></button></li>`;
}

function muscleRow(st, m) {
  const x = st.ratings.muscles[m];
  return `<li class="${sel === m ? 'on' : ''}"><button class="mrow" data-act="pick" data-m="${m}" aria-pressed="${sel === m}">
    <span class="mrow-name">${esc(x.name)}</span><span class="tier-tag ${x.tier.cls}">${x.score ? x.tier.label : '–'}</span><span class="mrow-score">${x.score || ''}</span></button></li>`;
}

export default {
  id: 'rank',
  render() {
    const st = rankState();
    const r = st.ratings;
    if (!sel) sel = PRIORITY_MUSCLES[0];
    const metal = rankMetal(st.rank.n);
    const others = CORE_MUSCLES.filter((m) => !PRIORITY_MUSCLES.includes(m)).concat(MUSCLES.map(([m]) => m).filter((m) => !CORE_MUSCLES.includes(m)));
    const weakest = CORE_MUSCLES.map((m) => r.muscles[m]).sort((a, b) => a.score - b.score).slice(0, 3);
    const nextBlock = st.next ? `<div class="rt-next">
        <p>Next rank: <strong>${st.next.name}</strong></p>
        <div class="rt-row"><span>Strength</span>${bar(st.strength, st.next.str || 1, st.strength >= st.next.str ? 'ok' : '')}<span>${st.strength} of ${st.next.str}</span></div>
        <div class="rt-row"><span>Service</span>${bar(st.xp, st.next.xp, st.xp >= st.next.xp ? 'ok' : '')}<span>${num(st.xp)} of ${num(st.next.xp)} XP</span></div>
        <p class="muted small">${st.limitedBy === 'strength' ? `Your service is enough. ${st.need.str} more strength points, and your weakest muscles give the most.` : st.limitedBy === 'service' ? `Your strength is enough. ${num(st.need.xp)} more XP, about ${Math.ceil(st.need.xp / XP.mission)} more missions.` : `${st.need.str} more strength points and ${num(st.need.xp)} more XP.`}</p></div>`
      : '<div class="rt-next"><p>The highest rank. Hold the standard.</p></div>';
    return `<div class="screen rank-screen">
      ${header('Rank', { back: '#/', sub: 'Your rank needs two things: strength you have shown in logged sets, and service you have put in day by day.' })}
      <section class="rank-top m-${metal}">
        <div class="rt-badge">${rankBadge(st.rank.n, { size: 132, glow: true })}</div>
        <p class="rt-name">${st.rank.name}</p>
        <div class="rt-stats"><div><strong>${st.strength}</strong><span>strength rating</span></div><div><strong>${num(st.xp)}</strong><span>service XP</span></div></div>
        ${nextBlock}
      </section>

      ${panel('Muscle map', `${!r.rated ? note('info', 'Log your first workout and every muscle you train gets a metal here, from Iron to Diamond.') : ''}
        <div class="mm-wrap">${muscleMap(r.muscles, { act: 'pick', selected: sel })}${muscleDetail(st, sel)}</div>${tierLegend()}`, { meta: 'Tap a muscle' })}

      ${panel('Focus muscles', `<ul class="fcards">${PRIORITY_MUSCLES.map((m) => focusCard(st, m)).join('')}</ul>
        <p class="muted small">Lats, triceps, shoulders and biceps get extra work in both the home and the gym plan.</p>`)}

      ${panel('Rest of the body', `<ul class="mrows">${others.map((m) => muscleRow(st, m)).join('')}</ul>
        ${r.rated ? `<p class="muted small">Lowest now: ${weakest.map((x) => esc(x.name.toLowerCase())).join(', ')}. Your strength rating is the average of the ten main muscle groups, so a muscle you never train pulls it down.</p>` : ''}`)}

      ${panel('Lift ratings', r.exercises.length ? `<ul class="xr-list">
        ${r.exercises.map((e) => `<li><div class="xr-name"><a href="#/ex/${e.id}">${esc(e.name)}</a><small>Best ${esc(e.best)}${e.kind === 'ratio' ? `, ${e.value} × bodyweight` : ''}, ${fmt.short(e.date)}</small></div>
          <div class="xr-score"><span class="tier-tag ${e.tier.cls}">${e.tier.label}</span><strong>${e.score}</strong></div>
          <p class="xr-next">${e.next ? `${e.next.level} at ${esc(e.next.text)}` : 'Diamond: the elite standard'}</p></li>`).join('')}
        </ul>` : '<p class="muted">No rated sets yet.</p>')}

      ${medalsPanel()}

      <div class="cols2">
        ${panel('Service record', `<table class="data"><tbody>${st.xpRows.map((x) => `<tr><th scope="row">${esc(x.label)}</th><td>${num(x.count)}</td><td>${num(x.xp)} XP</td></tr>`).join('')}
          <tr class="total"><th scope="row">Total</th><td></td><td>${num(st.xp)} XP</td></tr></tbody></table>
          <p class="muted small">Mission ${XP.mission} XP, partly done ${XP.partial}, Sunday recovery ${XP.recovery}, assessment ${XP.assessment}, each personal record ${XP.record} (up to ${XP.recordCap} per workout), each daily order ${XP.order}, one extra quick mission a day ${XP.extra}.</p>`)}
        ${panel('Ranks', `<ol class="ladder">${RANKS.map((k) => `<li class="${k.n === st.rank.n ? 'cur' : k.n < st.rank.n ? 'past' : ''}">${rankBadge(k.n, { size: 40, label: false })}<span class="lad-name">${k.name}${k.n === st.rank.n ? ' <em>you</em>' : ''}</span><span class="lad-req">${k.n === 1 ? 'Start' : `${k.str} strength<br>${num(k.xp)} XP`}</span></li>`).join('')}</ol>`)}
      </div>

      <details class="method"><summary>How the ratings work</summary>
        <p>Each rated exercise is compared with five standards. Reaching one gives you a new metal: beginner Bronze, novice Silver, intermediate Gold, advanced Platinum, elite Diamond. Below beginner is Iron. Each standard is worth 200 points, up to 1000, and each metal has three steps (I, II, III).</p>
        <p>Bodyweight exercises use your best single set (reps, or seconds for holds). Weighted lifts use your estimated one-rep max from the Epley formula, weight × (1 + reps ÷ 30), counting at most 15 reps, divided by your bodyweight on that day.</p>
        <p>A muscle takes the best rating among the exercises that train it. Exercises where it only helps count at a reduced share. ${S.profile.sex === 'female' ? 'Standards are adjusted for women.' : 'Standards are for adult men; set your sex in Profile for adjusted standards.'}</p>
        <p>The standards (${STD_LEVELS.map((l, i) => `${l.toLowerCase()} = ${STD_METALS[i]}`).join(', ')}) are estimates from common strength benchmarks. Use them to follow your own progress.</p>
      </details>
    </div>`;
  },
  async mount(root, ctx) {
    if (ctx?.query?.s === 'medals') setTimeout(() => document.getElementById('medals')?.scrollIntoView({ block: 'start' }), 30);
    // The muscles are SVG groups: let Enter and Space select them like buttons.
    const onKey = (e) => {
      const el = e.target.closest?.('.mm-r[data-act]');
      if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    };
    root.addEventListener('keydown', onKey);
    const st = rankState();
    if (st.rank.n > (S.service?.rankSeen || 1)) await saveService({ ...S.service, rankSeen: st.rank.n });
    return () => root.removeEventListener('keydown', onKey);
  },
  actions: {
    medal(el) {
      const m = MEDAL[el.dataset.id];
      const x = medalState()[m.id] || {};
      openSheet({
        title: m.name,
        body: `<div class="medal-sheet">${ribbon(m, !!x.earned, { w: 120, h: 38 })}<p>${esc(m.text)}</p>
          <p class="${x.earned ? '' : 'muted'}">${x.earned ? `Earned on ${fmt.full(x.earned)}.` : medalProgress(m, x) ? `Progress: ${medalProgress(m, x)}.` : 'Not earned yet.'}</p></div>`,
      });
    },
    pick(el) { sel = el.dataset.m; rerender(); },
  },
};
