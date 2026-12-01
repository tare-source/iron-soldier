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

/** Score bands: each standard you reach is worth 200 points. */
export const TIERS = [
  { min: 0, name: 'Not rated', cls: 't0' },
  { min: 1, name: 'Developing', cls: 't1' },
  { min: 200, name: 'Beginner', cls: 't2' },
  { min: 400, name: 'Novice', cls: 't3' },
  { min: 600, name: 'Intermediate', cls: 't4' },
  { min: 800, name: 'Advanced', cls: 't5' },
  { min: 1000, name: 'Elite', cls: 't6' },
];
export const tierOf = (score) => [...TIERS].reverse().find((t) => score >= t.min) || TIERS[0];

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
      next = { level: STD_LEVELS[nextI], text: st.kind === 'ratio' ? `${Math.round(need * (weightOn(todayKey()) || b.bw) * 2) / 2} kg estimated one-rep max` : st.kind === 'sec' ? `${need} s` : `${need} reps` };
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

// ---------- insignia ----------
const chev = (y) => `<path d="M14 ${y} L32 ${y + 10} L50 ${y}" />`;
const barI = (y) => `<rect x="16" y="${y}" width="32" height="8" rx="1.5" class="ins-fill" />`;
const star = (cx, cy, r) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.42 : r; p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); }
  return `<polygon points="${p.join(' ')}" class="ins-fill" />`;
};

/** A plain insignia for each rank: chevrons for enlisted ranks, bars and stars for officers. */
export function insignia(n, { size = 64, label = true } = {}) {
  const k = RANKS[n - 1] || RANKS[0];
  let inner = '';
  if (n === 1) inner = '<rect x="16" y="28" width="32" height="8" rx="1.5" class="ins-line" />';
  else if (n <= 4) inner = [...Array(n - 1)].map((_, i) => chev(22 + i * 8 - (n - 2) * 4)).join('');
  else if (n === 5) inner = [chev(14), chev(22), chev(30), '<path d="M14 44 Q32 54 50 44" />'].join('');
  else if (n === 6) inner = barI(28);
  else if (n === 7) inner = barI(22) + barI(34);
  else inner = [...Array(n - 7)].map((_, i, a) => star(32 + (i - (a.length - 1) / 2) * 15, 32, a.length > 2 ? 7.5 : 9)).join('');
  return `<svg class="insignia r${n}" viewBox="0 0 64 64" width="${size}" height="${size}" ${label ? `role="img" aria-label="${k.name} insignia"` : 'aria-hidden="true"'}>
    <rect x="3" y="3" width="58" height="58" rx="6" class="ins-plate" />${inner}</svg>`;
}

// ---------- muscle map ----------
// Simple front and back body diagrams. Each region is one muscle id from MUSCLES; the rest is outline.
const SIL = `<g class="mm-body">
  <circle cx="100" cy="30" r="17" /><rect x="91" y="45" width="18" height="14" rx="4" />
  <path d="M64 62 Q100 54 136 62 L142 92 L132 188 L68 188 L58 92 Z" />
  <path d="M50 66 Q40 70 42 98 L36 150 L32 176 L44 180 L52 150 L60 104 Z" /><path d="M150 66 Q160 70 158 98 L164 150 L168 176 L156 180 L148 150 L140 104 Z" />
  <path d="M70 186 L130 186 L128 214 L122 300 L118 360 L106 362 L102 300 L100 222 L98 300 L94 362 L82 360 L78 300 L72 214 Z" />
  <ellipse cx="38" cy="186" rx="7" ry="9" /><ellipse cx="162" cy="186" rx="7" ry="9" /><path d="M80 360 L96 360 L98 374 L74 374 Z" /><path d="M104 360 L120 360 L126 374 L102 374 Z" />
</g>`;

const FRONT = [
  ['shoulders', 'M50 64 Q62 56 72 64 L68 84 Q56 88 48 80 Z M150 64 Q138 56 128 64 L132 84 Q144 88 152 80 Z'],
  ['chest', 'M99 66 L74 66 Q68 78 72 96 Q86 104 99 98 Z M101 66 L126 66 Q132 78 128 96 Q114 104 101 98 Z'],
  ['biceps', 'M49 86 Q58 86 60 96 L57 122 Q50 126 45 120 L45 98 Z M151 86 Q142 86 140 96 L143 122 Q150 126 155 120 L155 98 Z'],
  ['forearms', 'M44 126 L56 128 L50 160 L44 176 L36 174 L38 150 Z M156 126 L144 128 L150 160 L156 176 L164 174 L162 150 Z'],
  ['abs', 'M88 104 h11 v18 h-11 Z M101 104 h11 v18 h-11 Z M88 125 h11 v18 h-11 Z M101 125 h11 v18 h-11 Z M89 146 h10 v24 h-8 Z M101 146 h10 l-2 24 h-8 Z'],
  ['obliques', 'M74 104 Q82 106 85 108 L85 170 Q78 174 74 180 Q66 140 74 104 Z M126 104 Q118 106 115 108 L115 170 Q122 174 126 180 Q134 140 126 104 Z'],
  ['quads', 'M76 198 Q90 196 98 206 L96 268 Q88 278 80 270 Q70 236 76 198 Z M124 198 Q110 196 102 206 L104 268 Q112 278 120 270 Q130 236 124 198 Z'],
  ['calves', 'M80 292 Q88 288 94 294 L92 340 Q86 348 82 340 Z M120 292 Q112 288 106 294 L108 340 Q114 348 118 340 Z'],
];
const BACK = [
  ['upperback', 'M100 58 L80 64 L72 80 L86 112 L100 120 L114 112 L128 80 L120 64 Z'],
  ['shoulders', 'M50 64 Q62 56 72 64 L70 84 Q56 88 48 80 Z M150 64 Q138 56 128 64 L130 84 Q144 88 152 80 Z'],
  ['lats', 'M72 86 Q64 116 78 156 L94 146 L86 116 Z M128 86 Q136 116 122 156 L106 146 L114 116 Z'],
  ['triceps', 'M49 86 Q58 86 60 96 L57 124 Q50 128 45 122 L45 98 Z M151 86 Q142 86 140 96 L143 124 Q150 128 155 122 L155 98 Z'],
  ['forearms', 'M44 128 L56 130 L50 160 L44 176 L36 174 L38 150 Z M156 128 L144 130 L150 160 L156 176 L164 174 L162 150 Z'],
  ['lowerback', 'M90 148 L110 148 L114 180 L86 180 Z'],
  ['glutes', 'M72 186 Q86 182 99 190 L98 214 Q84 222 72 212 Z M128 186 Q114 182 101 190 L102 214 Q116 222 128 212 Z'],
  ['hamstrings', 'M76 218 Q88 224 97 220 L95 272 Q88 280 80 272 Q72 246 76 218 Z M124 218 Q112 224 103 220 L105 272 Q112 280 120 272 Q128 246 124 218 Z'],
  ['calves', 'M78 290 Q88 284 95 292 L93 336 Q86 346 80 338 Q74 312 78 290 Z M122 290 Q112 284 105 292 L107 336 Q114 346 120 338 Q126 312 122 290 Z'],
];

/** Front and back diagrams coloured by each muscle's tier. `act` makes the regions buttons. */
export function muscleMap(muscles, { act = null, selected = null, small = false } = {}) {
  const fig = (regions, label) => `<figure class="mm-fig"><svg viewBox="28 8 144 372" class="mm-svg" role="group" aria-label="${label}">${SIL}
    ${regions.map(([m, d]) => {
      const x = muscles[m];
      const cls = `mm-r ${x.tier.cls}${selected === m ? ' sel' : ''}${PRIORITY_MUSCLES.includes(m) ? ' pri' : ''}`;
      const title = `${MUSCLE_NAME[m]}: ${x.score ? `${x.score}, ${x.tier.name}` : 'not rated yet'}`;
      return act
        ? `<path d="${d}" class="${cls}" data-act="${act}" data-m="${m}" tabindex="0" role="button" aria-label="${title}"><title>${title}</title></path>`
        : `<path d="${d}" class="${cls}"><title>${title}</title></path>`;
    }).join('')}</svg><figcaption>${label}</figcaption></figure>`;
  return `<div class="mm${small ? ' small' : ''}">${fig(FRONT, 'Front')}${fig(BACK, 'Back')}</div>`;
}

export const tierLegend = () => `<ul class="mm-legend">${TIERS.map((t) => `<li><i class="${t.cls}"></i>${t.name}${t.min > 1 ? ` <span>${t.min}+</span>` : ''}</li>`).join('')}</ul>`;
