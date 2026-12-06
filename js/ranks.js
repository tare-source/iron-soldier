// Strength ratings (0–1000) per exercise and muscle, service XP and military rank.
// Everything is calculated from your logged sets, days and measurements, so it can always be
// recalculated from your data and nothing is stored that you did not do.
import { S } from './store.js';
import { EX, e1rm } from './data/exercises.js';
import { MUS, BW_STD, DEFAULT_REP_STD, DEFAULT_SEC_STD, MUSCLES, MUSCLE_NAME, CORE_MUSCLES, PRIORITY_MUSCLES } from './data/muscles.js';
import { todayKey } from './dates.js';
import { allDays } from './campaign.js';
import { dayStatus, isTraining } from './history.js';

export { MUSCLES, MUSCLE_NAME, CORE_MUSCLES, PRIORITY_MUSCLES };

export const STD_LEVELS = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'];
/** The metal you reach at each standard. */
export const STD_METALS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];

/** Score bands, named like metals: each standard you reach is worth 200 points and a new metal. */
export const TIERS = [
  { min: 0, name: 'Unranked', cls: 't0', std: null },
  { min: 1, name: 'Iron', cls: 't1', std: 'below beginner' },
  { min: 200, name: 'Bronze', cls: 't2', std: 'beginner' },
  { min: 400, name: 'Silver', cls: 't3', std: 'novice' },
  { min: 600, name: 'Gold', cls: 't4', std: 'intermediate' },
  { min: 800, name: 'Platinum', cls: 't5', std: 'advanced' },
  { min: 1000, name: 'Diamond', cls: 't6', std: 'elite' },
];
const DIVS = ['I', 'II', 'III'];
/** Tier for a score, with a division (Silver II) and the points to the next step. */
export function tierOf(score) {
  const i = TIERS.reduce((a, t, k) => (score >= t.min ? k : a), 0);
  const t = TIERS[i];
  if (i === 0 || i === TIERS.length - 1) return { ...t, div: '', label: t.name, from: t.min, nextAt: i === 0 ? 1 : null, nextLabel: i === 0 ? 'Iron I' : null };
  const span = TIERS[i + 1].min - t.min;
  const d = Math.min(2, Math.floor(((score - t.min) / span) * 3));
  const nextAt = d < 2 ? Math.ceil(t.min + (span * (d + 1)) / 3) : TIERS[i + 1].min;
  const nextLabel = d < 2 ? `${t.name} ${DIVS[d + 1]}` : `${TIERS[i + 1].name}${i + 1 < TIERS.length - 1 ? ' I' : ''}`;
  const from = Math.ceil(t.min + (span * d) / 3);
  return { ...t, div: DIVS[d], label: `${t.name} ${DIVS[d]}`, from, nextAt, nextLabel };
}

export const RANKS = [
  { n: 1, name: 'Recruit', abbr: 'RCT', str: 0, xp: 0 },
  { n: 2, name: 'Private', abbr: 'PVT', str: 80, xp: 400 },
  { n: 3, name: 'Corporal', abbr: 'CPL', str: 160, xp: 1200 },
  { n: 4, name: 'Sergeant', abbr: 'SGT', str: 240, xp: 2500 },
  { n: 5, name: 'Staff Sergeant', abbr: 'SSG', str: 320, xp: 4200 },
  { n: 6, name: 'Lieutenant', abbr: 'LT', str: 400, xp: 6300 },
  { n: 7, name: 'Captain', abbr: 'CPT', str: 480, xp: 8800 },
  { n: 8, name: 'Major', abbr: 'MAJ', str: 560, xp: 11700 },
  { n: 9, name: 'Colonel', abbr: 'COL', str: 640, xp: 15000 },
  { n: 10, name: 'General', abbr: 'GEN', str: 720, xp: 18500 },
];

export const XP = { mission: 100, partial: 40, recovery: 40, assessment: 200, record: 15, recordCap: 5, order: 10, extra: 25 };

const LOWER = new Set(['quads', 'glutes', 'hamstrings', 'calves', 'abs', 'obliques', 'lowerback']);

/** Standards for one exercise, adjusted for sex. Null when the exercise is not rated (mobility, warm-up moves). */
export function standardFor(exId) {
  const ex = EX[exId];
  const mus = MUS[exId];
  if (!ex || !mus || ex.cat.includes('mobility')) return null;
  const primary = Object.entries(mus).filter(([, w]) => w >= 1).map(([m]) => m);
  const lower = primary.length && primary.every((m) => LOWER.has(m));
  const female = S.profile.sex === 'female';
  let std, kind;
  if (ex.load === 'kg' && ex.std) { std = ex.std; kind = 'ratio'; }
  else if (BW_STD[exId]) { std = BW_STD[exId]; kind = ex.unit === 'sec' ? 'sec' : 'reps'; }
  else if (primary.length && ex.load !== 'kg') { std = (ex.unit === 'sec' ? DEFAULT_SEC_STD : DEFAULT_REP_STD)[ex.lvl] || DEFAULT_REP_STD[2]; kind = ex.unit === 'sec' ? 'sec' : 'reps'; }
  else return null;
  if (female) {
    const f = kind === 'ratio' ? (lower ? 0.75 : 0.6) : (lower ? 0.85 : 0.5);
    std = std.map((v) => (kind === 'ratio' ? Math.round(v * f * 100) / 100 : Math.max(1, Math.round(v * f))));
  }
  return { std, kind };
}

/** 0 = nothing logged; reaching beginner = 200, novice = 400 … elite = 1000. Linear in between. */
export function scoreFor(v, std) {
  if (!(v > 0)) return 0;
  const pts = [0, ...std];
  for (let i = 1; i < pts.length; i++) {
    if (v < pts[i]) return Math.max(1, Math.round((i - 1) * 200 + ((v - pts[i - 1]) / (pts[i] - pts[i - 1])) * 200));
  }
  return 1000;
}

/** Bodyweight on a date: the latest weigh-in on or before it, else the starting weight. */
export function weightOn(key) {
  let w = null;
  for (const m of S.measurements) { if (m.date > key) break; if (m.weight) w = m.weight; }
  return w || S.profile.startWeight || null;
}

// Epley is unreliable past about 12–15 reps, so higher sets are counted as 15.
const e1 = (kg, reps) => e1rm(kg, Math.min(reps, 15));

let memo = { sig: null, value: null };

/** Best performance per rated exercise (all of your history) and the scores that follow from it. */
export function ratings() {
  const last = S.workouts[S.workouts.length - 1];
  const sig = JSON.stringify([S.workouts.length, last?.id, last?.finishedAt, S.measurements.length, S.measurements[S.measurements.length - 1]?.weight, S.profile.sex, S.profile.startWeight]);
  if (memo.sig === sig) return memo.value;
  const best = new Map();
  for (const w of S.workouts) {
    if (w.mode === 'routine' || w.status === 'discarded') continue;
    const bw = weightOn(w.date);
    for (const e of w.entries || []) {
      for (const s of e.sets || []) {
        if (!s) continue;
        const id = s.ex || e.ex;
        const st = standardFor(id);
        if (!st) continue;
        let v = null, shown = null, raw = null;
        if (st.kind === 'ratio') {
          if (s.kg == null || !s.reps || !bw) continue;
          raw = e1(s.kg, s.reps);
          v = raw / bw;
          shown = `${s.kg} kg × ${s.reps}`;
        } else {
          v = st.kind === 'sec' ? s.sec : s.reps;
          if (!(v > 0)) continue;
          shown = st.kind === 'sec' ? `${v} s` : `${v} reps`;
        }
        const prev = best.get(id);
        if (!prev || v > prev.v) best.set(id, { v, shown, raw, date: w.date, bw });
      }
    }
  }
  const exercises = [];
  for (const [id, b] of best) {
    const st = standardFor(id);
    const score = scoreFor(b.v, st.std);
    const nextI = st.std.findIndex((x) => b.v < x);
    let next = null;
    if (nextI >= 0) {
      const need = st.std[nextI];
      next = { level: STD_METALS[nextI], std: STD_LEVELS[nextI], need: st.std[nextI], text: st.kind === 'ratio' ? `${Math.round(need * (weightOn(todayKey()) || b.bw) * 2) / 2} kg estimated one-rep max` : st.kind === 'sec' ? `${need} s` : `${need} reps` };
    }
    exercises.push({
      id, name: EX[id].name, score, tier: tierOf(score), kind: st.kind, std: st.std, best: b.shown, date: b.date,
      value: st.kind === 'ratio' ? Math.round(b.v * 100) / 100 : b.v, e1rm: b.raw ? Math.round(b.raw * 10) / 10 : null, next,
    });
  }
  exercises.sort((a, b) => b.score - a.score);
  const muscles = {};
  for (const [m] of MUSCLES) {
    let top = null;
    for (const x of exercises) {
      const w = MUS[x.id]?.[m];
      if (!w) continue;
      const s = Math.round(x.score * (w >= 1 ? 1 : 0.4 + 0.5 * w));
      if (!top || s > top.score) top = { score: s, from: x.id, direct: w >= 1 };
    }
    const score = top?.score || 0;
    muscles[m] = { id: m, name: MUSCLE_NAME[m], score, tier: tierOf(score), from: top?.from || null, direct: !!top?.direct };
  }
  const overall = Math.round(CORE_MUSCLES.reduce((a, m) => a + muscles[m].score, 0) / CORE_MUSCLES.length);
  memo = { sig, value: { exercises, muscles, overall, tier: tierOf(overall), rated: exercises.length } };
  return memo.value;
}

// ---------- service XP ----------
let extraSources = [];
/** Other modules (daily orders, medals) add XP sources here; each returns [{ label, xp, count }]. */
export function addXpSource(fn) { if (!extraSources.includes(fn)) extraSources.push(fn); }

export function serviceXP(today = todayKey()) {
  let missions = 0, partials = 0, recovery = 0, assessments = 0, records = 0;
  const counted = new Set();
  for (const d of allDays()) {
    if (d.status !== 'active' || d.key > today) continue;
    const st = dayStatus(d.key, today);
    if (d.session === 'recovery') { if (st === 'complete') recovery++; continue; }
    if (!isTraining(d.session)) continue;
    if (st === 'complete') { if (d.session === 'assessment') assessments++; else missions++; counted.add(d.key); }
    else if (st === 'partial') partials++;
  }
  for (const w of S.workouts) records += Math.min(XP.recordCap, w.prs?.length || 0);
  // Extra quick missions: one per day counts, so training twice a day is not needed for XP.
  const extraDays = new Set(S.workouts.filter((w) => w.extra && w.status === 'complete' && w.date <= today).map((w) => w.date)).size;
  const rows = [
    { label: 'Missions accomplished', count: missions, xp: missions * XP.mission },
    { label: 'Assessments completed', count: assessments, xp: assessments * XP.assessment },
    { label: 'Missions partly done', count: partials, xp: partials * XP.partial },
    { label: 'Recovery days completed', count: recovery, xp: recovery * XP.recovery },
    { label: 'Personal records', count: records, xp: records * XP.record },
    { label: 'Extra quick missions', count: extraDays, xp: extraDays * XP.extra },
  ];
  for (const fn of extraSources) { try { rows.push(...fn(today)); } catch (e) { console.error(e); } }
  return { total: rows.reduce((a, r) => a + r.xp, 0), rows };
}

/** Your rank needs both: the strength rating and the service XP of that rank. */
export function rankState(today = todayKey()) {
  const r = ratings();
  const xp = serviceXP(today);
  let rank = RANKS[0];
  for (const k of RANKS) if (r.overall >= k.str && xp.total >= k.xp) rank = k;
  const next = RANKS[rank.n] || null;
  return {
    rank, next, strength: r.overall, xp: xp.total, xpRows: xp.rows, ratings: r,
    need: next ? { str: Math.max(0, next.str - r.overall), xp: Math.max(0, next.xp - xp.total) } : null,
    limitedBy: next ? (r.overall < next.str && xp.total < next.xp ? 'both' : r.overall < next.str ? 'strength' : 'service') : null,
  };
}


// ---------- rank badges ----------
// A metal shield per rank group: iron, bronze, silver, gold, platinum, diamond. Chevrons for
// enlisted ranks, bars and stars for officers, a laurel for every officer rank.
export const METALS = {
  iron: { name: 'Iron', c: ['#D5DCE6', '#8A95A6', '#444C59'] },
  bronze: { name: 'Bronze', c: ['#FFD2A1', '#CF7F42', '#6B3612'] },
  silver: { name: 'Silver', c: ['#FFFFFF', '#BCC7D6', '#5B677A'] },
  gold: { name: 'Gold', c: ['#FFF3B8', '#F1BA3B', '#875606'] },
  platinum: { name: 'Platinum', c: ['#DCFFF8', '#5ED8C5', '#11675E'] },
  diamond: { name: 'Diamond', c: ['#F3EDFF', '#A38FFF', '#3A2DB0'] },
};
export const rankMetal = (n) => (n <= 1 ? 'iron' : n <= 3 ? 'bronze' : n <= 5 ? 'silver' : n <= 7 ? 'gold' : n <= 9 ? 'platinum' : 'diamond');

let badgeSeq = 0;
const SHIELD = 'M60 6 L104 20 C105 44 104 68 97 86 C89 105 74 117 60 125 C46 117 31 105 23 86 C16 68 15 44 16 20 Z';
const INNER = 'M60 18 L94 29 C95 48 94 66 88 81 C82 96 71 105 60 111 C49 105 38 96 32 81 C26 66 25 48 26 29 Z';
const starPts = (cx, cy, r) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.44 : r; p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); }
  return p.join(' ');
};

function badgeMarks(n, fill, dark) {
  const chev = (y) => `<path d="M38 ${y} L60 ${y + 13} L82 ${y}" fill="none" stroke="${dark}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".55" transform="translate(0 1.6)"/><path d="M38 ${y} L60 ${y + 13} L82 ${y}" fill="none" stroke="${fill}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bar = (y) => `<rect x="38" y="${y + 1.6}" width="44" height="11" rx="4" fill="${dark}" opacity=".55"/><rect x="38" y="${y}" width="44" height="11" rx="4" fill="${fill}"/>`;
  const st = (cx, cy, r) => `<polygon points="${starPts(cx, cy + 1.4, r)}" fill="${dark}" opacity=".55"/><polygon points="${starPts(cx, cy, r)}" fill="${fill}"/>`;
  if (n === 1) return `<circle cx="60" cy="63" r="12" fill="none" stroke="${fill}" stroke-width="7"/>`;
  if (n <= 4) { const k = n - 1; const top = 62 - (k - 1) * 8.5; return [...Array(k)].map((_, i) => chev(top + i * 13 - 6)).join(''); }
  if (n === 5) return chev(38) + chev(51) + chev(64) + `<path d="M40 86 Q60 96 80 86" fill="none" stroke="${fill}" stroke-width="7" stroke-linecap="round"/>`;
  if (n === 6) return bar(56);
  if (n === 7) return bar(47) + bar(65);
  if (n === 8) return st(60, 62, 19);
  if (n === 9) return st(47, 62, 13) + st(73, 62, 13);
  return st(60, 50, 12) + st(42, 70, 11) + st(78, 70, 11);
}

function laurel(color) {
  const leaves = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x = 20 + t * 26, y = 64 + Math.sin(t * Math.PI * 0.9) * 40 + t * 6;
    leaves.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="3.2" transform="rotate(${(-58 + t * 70).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${color}"/>`);
  }
  const left = leaves.join('');
  return `<g opacity=".95">${left}<g transform="translate(120 0) scale(-1 1)">${left}</g></g>`;
}

/** The rank emblem as an SVG string. */
export function rankBadge(n, { size = 64, label = true, glow = false } = {}) {
  const k = RANKS[n - 1] || RANKS[0];
  const metal = METALS[rankMetal(n)].c;
  const id = `rb${++badgeSeq}`;
  return `<svg class="rank-badge m-${rankMetal(n)}${glow ? ' glow' : ''}" viewBox="0 0 120 132" width="${size}" height="${Math.round(size * 1.1)}" ${label ? `role="img" aria-label="${k.name} badge"` : 'aria-hidden="true"'}>
    <defs>
      <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${metal[0]}"/><stop offset=".45" stop-color="${metal[1]}"/><stop offset="1" stop-color="${metal[2]}"/></linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F3050"/><stop offset="1" stop-color="#0A1220"/></linearGradient>
      <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${metal[0]}"/><stop offset="1" stop-color="${metal[1]}"/></linearGradient>
    </defs>
    ${n >= 6 ? laurel(metal[1]) : ''}
    <path d="${SHIELD}" fill="${metal[2]}" transform="translate(0 3)" opacity=".7"/>
    <path d="${SHIELD}" fill="url(#${id}m)" stroke="${metal[2]}" stroke-width="2"/>
    <path d="${INNER}" fill="url(#${id}i)" stroke="${metal[0]}" stroke-opacity=".7" stroke-width="1.6"/>
    ${badgeMarks(n, `url(#${id}f)`, '#000')}
    <path d="M22 22 L60 9 L98 22 L96 34 C78 26 42 26 24 34 Z" fill="#fff" opacity=".16"/>
    ${n === 10 ? `<path d="M48 5 L60 -6 L72 5 L60 13 Z" fill="${metal[0]}" stroke="${metal[2]}" stroke-width="1.5"/>` : ''}
  </svg>`;
}
/** 1.1 name, kept for the screens that still call it. */
export const insignia = (n, o = {}) => rankBadge(n, o);

export { muscleMap, tierLegend } from './anatomy.js';
