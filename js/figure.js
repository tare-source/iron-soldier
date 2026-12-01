// Stick-figure rig for exercise demonstrations.
// Poses place the hips, the torso angle and hand/ankle targets; two-bone IK places elbows and knees,
// so limbs keep their length while the animation interpolates between keyframes.
import { DEMOS } from './data/demos.js';

export const LEN = { torso: 32, neck: 5, head: 6.5, ua: 16, fa: 15, th: 21, sh: 20, foot: 6 };
export const GROUND = 113;

const rad = (d) => (d * Math.PI) / 180;
const dir = (d) => [Math.cos(rad(d)), Math.sin(rad(d))];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (v) => Math.hypot(v[0], v[1]);
const f1 = (n) => Math.round(n * 10) / 10;

function ik(root, target, l1, l2, hint) {
  const d0 = sub(target, root);
  const d = Math.min(Math.max(len(d0), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.001);
  const base = Math.atan2(d0[1], d0[0]);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const j1 = [root[0] + l1 * Math.cos(base + a), root[1] + l1 * Math.sin(base + a)];
  const j2 = [root[0] + l1 * Math.cos(base - a), root[1] + l1 * Math.sin(base - a)];
  const mid = add(root, d0, 0.5);
  const score = (j) => (j[0] - mid[0]) * hint[0] + (j[1] - mid[1]) * hint[1];
  const joint = score(j1) >= score(j2) ? j1 : j2;
  const e = sub(target, joint);
  const el = len(e) || 1;
  return [joint, add(joint, [e[0] / el, e[1] / el], l2)];
}

function defaults(view) {
  if (view === 'side') return { eh: [[-1, 0.3], [-1, 0.3]], kh: [[1, 0], [1, 0]] };
  return { eh: [[1, 0], [-1, 0]], kh: [[1, 0], [-1, 0]] };
}

function norm(p, view) {
  const d = defaults(view);
  return {
    hip: p.hip, t: p.t, h: p.h ?? p.t, sp: p.sp ?? 0,
    a: p.a, l: p.l, eh: p.eh ?? d.eh, kh: p.kh ?? d.kh, f: p.f ?? [0, 0],
  };
}

const lerpAngle = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;
function lerp(a, b, k) {
  if (typeof a === 'number') return a + (b - a) * k;
  return a.map((v, i) => lerp(v, b[i], k));
}
function lerpPose(A, B, k) {
  return {
    hip: lerp(A.hip, B.hip, k), t: lerpAngle(A.t, B.t, k), h: lerpAngle(A.h, B.h, k), sp: lerp(A.sp, B.sp, k),
    a: lerp(A.a, B.a, k), l: lerp(A.l, B.l, k), eh: lerp(A.eh, B.eh, k), kh: lerp(A.kh, B.kh, k),
    f: [lerpAngle(A.f[0], B.f[0], k), lerpAngle(A.f[1], B.f[1], k)],
  };
}

function solve(p, view) {
  const S = add(p.hip, dir(p.t), LEN.torso);
  const perp = view === 'side' ? [0, 0] : dir(p.t + 90);
  const sh = [add(S, perp, 9), add(S, perp, -9)];
  const hp = [add(p.hip, perp, 6), add(p.hip, perp, -6)];
  const neck = add(S, dir(p.h), LEN.neck);
  const head = add(neck, dir(p.h), LEN.head);
  const arms = [0, 1].map((i) => {
    const [e, w] = ik(sh[i], p.a[i], LEN.ua, LEN.fa, p.eh[i]);
    return [sh[i], e, w];
  });
  const legs = [0, 1].map((i) => {
    const [k, an] = ik(hp[i], p.l[i], LEN.th, LEN.sh, p.kh[i]);
    return [hp[i], k, an, add(an, dir(p.f[i]), LEN.foot)];
  });
  return { S, sh, hp, neck, head, arms, legs, hip: p.hip, t: p.t, sp: p.sp };
}

const poly = (pts) => 'M' + pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L');

function figureMarkup(s, view) {
  const torsoPath = s.sp
    ? (() => {
        const mid = add(s.hip, sub(s.S, s.hip), 0.5);
        const c = add(mid, dir(s.t - 90), s.sp * 2);
        return `M${f1(s.hip[0])} ${f1(s.hip[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(s.S[0])} ${f1(s.S[1])}`;
      })()
    : poly([s.hip, s.S]);
  const neck = poly([s.S, s.neck]);
  const limb = (pts, cls) => `<path class="${cls}" d="${poly(pts)}"/>`;
  const legPath = (l) => poly([l[0], l[1], l[2], l[3]]);
  if (view === 'side') {
    return [
      `<path class="far" d="${legPath(s.legs[1])}"/>`,
      limb(s.arms[1], 'far'),
      `<path class="body" d="${torsoPath}"/>`,
      `<path class="near" d="${neck}"/>`,
      `<circle class="head" cx="${f1(s.head[0])}" cy="${f1(s.head[1])}" r="${LEN.head}"/>`,
      `<path class="near" d="${legPath(s.legs[0])}"/>`,
      limb(s.arms[0], 'near'),
    ].join('');
  }
  return [
    `<path class="near" d="${legPath(s.legs[1])}"/>`,
    `<path class="near" d="${legPath(s.legs[0])}"/>`,
    `<path class="body" d="${torsoPath}"/>`,
    `<path class="body thin" d="${poly([s.sh[0], s.sh[1]])}"/>`,
    `<path class="body thin" d="${poly([s.hp[0], s.hp[1]])}"/>`,
    `<path class="near" d="${neck}"/>`,
    limb(s.arms[1], 'near'),
    limb(s.arms[0], 'near'),
    `<circle class="head" cx="${f1(s.head[0])}" cy="${f1(s.head[1])}" r="${LEN.head}"/>`,
  ].join('');
}

function staticProps(demo) {
  const out = [];
  const b = demo.box;
  if (demo.view !== 'top') out.push(`<line class="ground" x1="${b.x}" y1="${GROUND}" x2="${f1(b.x + b.w)}" y2="${GROUND}"/>`);
  for (const p of demo.props || []) {
    if (p.t === 'box') out.push(`<rect class="prop" x="${p.x}" y="${p.top}" width="${p.w}" height="${GROUND - p.top}" rx="1.5"/>`);
    if (p.t === 'wall') out.push(`<rect class="prop" x="${p.x}" y="${b.y}" width="5" height="${f1(GROUND - b.y)}"/>`);
    if (p.t === 'bar') out.push(`<line class="pullbar" x1="${p.x1}" y1="${p.y}" x2="${p.x2}" y2="${p.y}"/><line class="prop-line" x1="${p.x1}" y1="${p.y}" x2="${p.x1}" y2="${b.y}"/><line class="prop-line" x1="${p.x2}" y1="${p.y}" x2="${p.x2}" y2="${b.y}"/>`);
    if (p.t === 'mat') out.push(`<rect class="mat" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="3"/>`);
    if (p.t === 'shape') out.push(`<path class="${p.cls || 'prop'}" d="${p.d}"/>`);
    if (p.t === 'bench') out.push(`<rect class="prop" x="${p.x + 5}" y="${p.top + 4}" width="3" height="${GROUND - p.top - 4}"/><rect class="prop" x="${p.x + p.w - 8}" y="${p.top + 4}" width="3" height="${GROUND - p.top - 4}"/><rect class="prop bench" x="${p.x}" y="${p.top}" width="${p.w}" height="5" rx="1.5"/>`);
    if (p.t === 'pulley') out.push(`<line class="prop-line" x1="${p.x}" y1="${b.y}" x2="${p.x}" y2="${GROUND}"/><circle class="pulley" cx="${p.x}" cy="${p.y}" r="2.6"/>`);
  }
  return out.join('');
}

function dynamicProps(demo, s) {
  const out = [];
  for (const p of demo.props || []) {
    if (p.t === 'band') {
      if (p.between) out.push(`<path class="band" d="${poly([s.arms[0][2], s.arms[1][2]])}"/>`);
      else for (const i of p.hands || [0]) out.push(`<path class="${p.cls || 'band'}" d="${poly([p.from, s.arms[i][2]])}"/>`);
    }
    if (p.t === 'plate') {
      for (const i of p.hands || [0]) {
        const [x, y] = s.arms[i][2];
        out.push(`<circle class="plate" cx="${f1(x)}" cy="${f1(y)}" r="${p.r}"/><circle class="plate-hub" cx="${f1(x)}" cy="${f1(y)}" r="${Math.max(1.2, p.r * 0.22)}"/>`);
      }
    }
    if (p.t === 'pad') {
      const pt = p.at === 'hand' ? s.arms[p.i || 0][2] : s.legs[p.i || 0][2];
      const d = dir(p.ang ?? 90), h = (p.len || 12) / 2;
      out.push(`<path class="pad" d="${poly([add(pt, d, -h), add(pt, d, h)])}"/>`);
    }
    if (p.t === 'db') {
      for (const i of p.hands || [0]) {
        const [x, y] = s.arms[i][2];
        out.push(`<g class="db"><line x1="${f1(x - 6)}" y1="${f1(y)}" x2="${f1(x + 6)}" y2="${f1(y)}"/><rect x="${f1(x - 8)}" y="${f1(y - 4)}" width="3.5" height="8" rx="1"/><rect x="${f1(x + 4.5)}" y="${f1(y - 4)}" width="3.5" height="8" rx="1"/></g>`);
      }
    }
  }
  return out.join('');
}

const GRIP = { standard: 0.65, wide: 0.98, close: 0.42, diamond: 0.07, archer: 1.3, pseudo: 0.6 };
function gripInset(grip, b) {
  if (!grip || !b) return '';
  const width = grip === 'archer' ? 46 : 40;
  const cx = width / 2, sw = 8, w = GRIP[grip] ?? 0.65;
  const hy = grip === 'pseudo' ? 22 : 12;
  const s = Math.max(0.55, Math.min(1, b.h / 110));
  const hand = (x) => `<rect class="grip-hand" x="${f1(x - 2.2)}" y="${hy - 3}" width="4.4" height="6" rx="1.4"/>`;
  return `<g class="grip" aria-hidden="true" transform="translate(${f1(b.x + b.w - width * s - 2)} ${f1(b.y + 2)}) scale(${f1(s * 100) / 100})">
    <rect class="grip-bg" x="0" y="0" width="${width}" height="34" rx="2"/>
    <circle class="grip-body" cx="${cx}" cy="5.5" r="3"/>
    <line class="grip-body" x1="${cx - sw}" y1="11" x2="${cx + sw}" y2="11"/>
    <line class="grip-body" x1="${cx}" y1="11" x2="${cx}" y2="24"/>
    ${hand(cx - w * sw * 2)}${hand(cx + w * sw * 2)}
    ${grip === 'diamond' ? `<path class="grip-line" d="M${cx - 2} ${hy}L${cx} ${hy - 3}L${cx + 2} ${hy}L${cx} ${hy + 3}Z"/>` : ''}
    <text class="grip-label" x="${cx}" y="31" text-anchor="middle">Hands</text>
  </g>`;
}

/** View box fitted to the movement: union of all keyframes and props, kept between 1.35:1 and 2.3:1. */
function fitBox(frames, demo) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const take = ([x, y], r = 3) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  const samples = [...frames];
  for (let i = 0; i < frames.length - 1; i++) samples.push(lerpPose(frames[i], frames[i + 1], 0.5));
  const plates = (demo.props || []).filter((p) => p.t === 'plate');
  for (const p of samples) {
    const s = solve(p, demo.view);
    take(s.head, LEN.head + 1);
    [s.S, s.hip, ...s.arms.flat(), ...s.legs.flat()].forEach((q) => take(q));
    for (const pl of plates) for (const i of pl.hands || [0]) take(s.arms[i][2], pl.r + 1);
  }
  for (const p of demo.props || []) {
    if (p.t === 'shape') { const n = p.d.match(/-?\d+(\.\d+)?/g).map(Number); for (let i = 0; i + 1 < n.length; i += 2) take([n[i], n[i + 1]], 1); }
    if (p.t === 'bench') { take([p.x, p.top], 1); take([p.x + p.w, GROUND], 1); }
    if (p.t === 'pulley') take([p.x, p.y], 4);
    if (p.t === 'band' && p.from) take(p.from, 2);
    if (p.t === 'box') { take([p.x, p.top], 1); take([p.x + p.w, GROUND], 1); }
    if (p.t === 'wall') { take([p.x, y0], 1); take([p.x + 5, GROUND], 1); }
    if (p.t === 'bar') { take([p.x1, p.y], 2); take([p.x2, p.y], 2); }
    if (p.t === 'mat') { take([p.x, p.y], 0); take([p.x + p.w, p.y + p.h], 0); }
  }
  if (demo.view !== 'top') y1 = Math.max(y1, GROUND + 3);
  let w = x1 - x0 + 16, h = y1 - y0 + 10;
  let x = x0 - 8, y = y0 - 7;
  if (demo.grip) { const gw = 50; w += gw * 0.35; }
  const minA = 1.35, maxA = 2.3;
  if (w / h < minA) { const nw = h * minA; x -= (nw - w) / 2; w = nw; }
  if (w / h > maxA) { const nh = w / maxA; y -= nh - h; h = nh; }
  return { x: f1(x), y: f1(y), w: f1(w), h: f1(h) };
}

const cache = new Map();
function prepared(id) {
  if (cache.has(id)) return cache.get(id);
  const raw = DEMOS[id];
  if (!raw) return null;
  const view = raw.view || 'side';
  const frames = raw.frames.map((p) => norm(p, view));
  const box = fitBox(frames, { ...raw, view });
  const n = frames.length;
  const pingpong = raw.pingpong ?? n === 2;
  const order = pingpong && n > 2 ? [...frames.keys(), ...[...frames.keys()].slice(1, -1).reverse()] : [...frames.keys()];
  const segs = order.length > 1 ? order.length : 0;
  const durs = order.map((_, i) => (raw.durs ? raw.durs[i % raw.durs.length] : raw.dur ?? 1100));
  const hold = raw.hold ?? 280;
  const total = durs.reduce((a, b) => a + b + hold, 0);
  const d = { ...raw, view, frames, order, segs, durs, hold, total, box, vb: `${box.x} ${box.y} ${box.w} ${box.h}` };
  cache.set(id, d);
  return d;
}

const ease = (k) => 0.5 - Math.cos(Math.PI * k) / 2;

function poseAt(d, ms) {
  if (!d.segs) return d.frames[0];
  let t = ms % d.total;
  for (let i = 0; i < d.order.length; i++) {
    if (t < d.hold) return d.frames[d.order[i]];
    t -= d.hold;
    if (t < d.durs[i]) {
      const A = d.frames[d.order[i]];
      const B = d.frames[d.order[(i + 1) % d.order.length]];
      return lerpPose(A, B, ease(t / d.durs[i]));
    }
    t -= d.durs[i];
  }
  return d.frames[0];
}

function frameGroup(d, pose) {
  const s = solve(pose, d.view);
  return figureMarkup(s, d.view) + dynamicProps(d, s);
}

export const hasDemo = (id) => !!DEMOS[id];

/** Every keyframe of a demo as separate still SVGs (used for review and print). */
export function demoFramesSVG(id) {
  const d = prepared(id);
  if (!d) return [];
  return d.frames.map((p) => `<svg class="demo" viewBox="${d.vb}">${staticProps(d)}<g class="fig">${frameGroup(d, p)}</g>${gripInset(d.grip, d.box)}</svg>`);
}

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** SVG markup for an exercise demonstration. */
export function demoSVG(id, { animate = true, label = '', thumb = false } = {}) {
  const d = prepared(id);
  if (!d) return `<div class="demo-missing">No demonstration</div>`;
  const title = label ? `<title>${label}</title>` : '';
  if (thumb) {
    const p = d.frames[d.thumb ?? 0];
    return `<svg class="demo thumb" viewBox="${d.vb}" role="img" aria-label="${label}">${title}${staticProps(d)}<g class="fig">${frameGroup(d, p)}</g></svg>`;
  }
  if (animate && d.segs && reduceMotion()) {
    // Two still frames side by side instead of motion.
    const last = d.frames[d.peak ?? Math.min(1, d.frames.length - 1)];
    return `<div class="demo-pair" role="img" aria-label="${label}: start and end position">
      <figure><svg class="demo" viewBox="${d.vb}">${staticProps(d)}<g class="fig">${frameGroup(d, d.frames[0])}</g>${gripInset(d.grip, d.box)}</svg><figcaption>Start</figcaption></figure>
      <figure><svg class="demo" viewBox="${d.vb}">${staticProps(d)}<g class="fig">${frameGroup(d, last)}</g></svg><figcaption>End</figcaption></figure>
    </div>`;
  }
  const anim = animate && d.segs ? ` data-anim="${id}"` : '';
  return `<svg class="demo" viewBox="${d.vb}" role="img" aria-label="${label}"${anim}>${title}${staticProps(d)}<g class="fig">${frameGroup(d, d.frames[0])}</g>${gripInset(d.grip, d.box)}</svg>`;
}

// ---------- Animator: one rAF loop for every visible demo ----------
const live = new Set();
let raf = 0;
let io = null;

function tick(now) {
  raf = 0;
  for (const item of live) {
    if (!item.svg.isConnected) { live.delete(item); io?.unobserve(item.svg); continue; }
    if (!item.visible || document.hidden) continue;
    const pose = poseAt(item.d, now - item.t0);
    item.g.innerHTML = frameGroup(item.d, pose);
  }
  if (live.size) raf = requestAnimationFrame(tick);
}

export function startDemos(root) {
  if (!io && 'IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        for (const item of live) if (item.svg === en.target) item.visible = en.isIntersecting;
      }
    });
  }
  root.querySelectorAll('svg[data-anim]').forEach((svg) => {
    if ([...live].some((i) => i.svg === svg)) return;
    const d = prepared(svg.dataset.anim);
    const g = svg.querySelector('g.fig');
    if (!d || !g) return;
    const item = { svg, g, d, t0: performance.now(), visible: !io };
    live.add(item);
    io?.observe(svg);
  });
  if (live.size && !raf) raf = requestAnimationFrame(tick);
}
