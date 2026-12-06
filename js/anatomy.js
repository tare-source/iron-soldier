// Front and back anatomy for the muscle map. Each muscle is a smooth outline drawn on a dark body,
// filled with the metal of its strength tier. Outlines are defined for the left side and mirrored.
import { MUSCLE_NAME, PRIORITY_MUSCLES } from './data/muscles.js';

const f = (v) => Math.round(v * 10) / 10;
const mirror = (pts) => pts.map(([x, y]) => [200 - x, y]);

/** Closed Catmull-Rom spline through the points, as an SVG path. */
function smooth(pts) {
  const n = pts.length;
  const P = (i) => pts[(i + n) % n];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}
/** Open spline for detail lines. */
function line(pts) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
const both = (pts) => [smooth(pts), smooth(mirror(pts))];
/** A shape that crosses the middle: left half from top centre to bottom centre, mirrored to close it. */
const across = (half) => [smooth([...half, ...mirror(half).reverse().slice(1, -1)])];
const rrect = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

const BODY_HALF = [
  [100, 62], [90, 62], [76, 66], [62, 70], [51, 75], [44, 84], [41, 97], [41, 112], [39, 128], [36, 146], [33, 164], [31, 182], [30, 198],
  [28, 210], [27, 222], [30, 234], [37, 240], [44, 236], [46, 224], [46, 212], [49, 194], [53, 176], [57, 158], [61, 140], [65, 122], [68, 108],
  [70, 122], [72, 142], [74, 160], [74, 176], [71, 192], [66, 214], [63, 238], [63, 262], [66, 286], [67, 300], [65, 318], [66, 338], [69, 356],
  [71, 370], [67, 382], [68, 391], [80, 394], [95, 393], [97, 384], [94, 372], [94, 352], [95, 330], [95, 310], [96, 292], [98, 270], [99, 246], [100, 212],
];
const BODY = smooth([...BODY_HALF, ...mirror(BODY_HALF).reverse().slice(1, -1)]);

const DELT = [[64, 72], [55, 73], [48, 79], [44, 89], [43, 101], [46, 110], [51, 111], [55, 102], [60, 92], [67, 84], [72, 77]];
const FOREARM = [[45, 161], [40, 172], [36, 185], [34, 198], [35, 207], [40, 211], [45, 205], [49, 191], [53, 176], [56, 165], [52, 159]];

const FRONT = [
  ['upperback', both([[90, 61], [86, 65], [75, 68.5], [66, 71.5], [77, 73], [88, 71], [94, 67]])],
  ['shoulders', both(DELT)],
  ['chest', both([[99, 78], [90, 76], [80, 76], [72, 80], [67, 89], [67, 100], [71, 108], [80, 113], [91, 113], [99, 110]])],
  ['biceps', both([[51, 114], [46, 122], [43, 134], [43, 146], [46, 155], [51, 158], [56, 151], [60, 139], [62, 126], [61, 116], [57, 111]])],
  ['forearms', both(FOREARM)],
  ['abs', [rrect(89, 116, 10, 14, 4), rrect(101, 116, 10, 14, 4), rrect(89, 132.5, 10, 14, 4), rrect(101, 132.5, 10, 14, 4), rrect(89, 149, 10, 14, 4), rrect(101, 149, 10, 14, 4),
    smooth([[89, 166], [99, 166], [99, 190], [94, 188], [90, 180]]), smooth([[111, 166], [101, 166], [101, 190], [106, 188], [110, 180]])]],
  ['obliques', both([[71, 112], [79, 116], [86, 122], [87, 140], [86, 160], [84, 178], [79, 186], [75, 174], [73, 156], [72, 138], [70, 124]])],
  ['quads', both([[77, 194], [70, 207], [66, 226], [66, 250], [69, 272], [75, 286], [84, 292], [92, 288], [97, 270], [98, 246], [97, 222], [94, 205], [88, 196]])],
  ['calves', both([[71, 302], [67, 318], [67, 336], [71, 354], [78, 366], [85, 360], [89, 342], [90, 322], [88, 306], [82, 298]])],
];
const FRONT_LINES = [
  line([[79, 208], [79, 240], [83, 282]]), line(mirror([[79, 208], [79, 240], [83, 282]])),
  line([[93, 254], [90, 272], [85, 286]]), line(mirror([[93, 254], [90, 272], [85, 286]])),
  line([[80, 80], [76, 92], [74, 104]]), line(mirror([[80, 80], [76, 92], [74, 104]])),
];

const BACK = [
  ['upperback', across([[100, 60], [92, 62], [82, 67], [70, 71], [80, 79], [88, 92], [94, 108], [100, 124]])],
  ['shoulders', both(DELT)],
  ['triceps', both([[51, 113], [45, 122], [42, 136], [43, 148], [47, 156], [52, 158], [57, 150], [60, 138], [61, 124], [59, 114], [55, 110]])],
  ['forearms', both(FOREARM)],
  ['lats', both([[71, 98], [67, 112], [67, 130], [71, 148], [78, 162], [88, 170], [96, 170], [95, 154], [90, 134], [83, 114], [78, 102]])],
  ['lowerback', both([[98.5, 128], [93, 136], [90, 152], [90, 172], [93, 184], [98.5, 188], [98.5, 160]])],
  ['glutes', both([[78, 190], [72, 200], [71, 213], [76, 225], [86, 231], [96, 229], [99, 219], [99, 197], [93, 189], [86, 187]])],
  ['hamstrings', both([[74, 235], [68, 251], [68, 269], [72, 283], [80, 293], [90, 293], [96, 279], [98, 259], [97, 241], [92, 233]])],
  ['calves', both([[72, 300], [66, 312], [66, 330], [70, 346], [77, 357], [84, 357], [90, 345], [92, 327], [90, 311], [84, 300]])],
];
const BACK_LINES = [
  line([[84, 240], [84, 266], [86, 290]]), line(mirror([[84, 240], [84, 266], [86, 290]])),
  line([[80, 304], [79, 326], [79, 350]]), line(mirror([[80, 304], [79, 326], [79, 350]])),
];

/** Metal colours per tier (light, dark), matching --t0..--t6 in the stylesheet. */
const TIER_COL = {
  t0: ['#2B3E61', '#1C2B47'], t1: ['#B9C3D1', '#5A6474'], t2: ['#F6B47C', '#8A4B22'], t3: ['#F6F9FC', '#8391A6'],
  t4: ['#FFE38A', '#B07A10'], t5: ['#AEF6E9', '#1E8F82'], t6: ['#DCCFFF', '#5B55E0'],
};
let mapSeq = 0;

function figure(regions, lines, muscles, { act, selected, label, id }) {
  const defs = Object.entries(TIER_COL).map(([t, [a, b]]) => `<linearGradient id="${id}${t}" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
  const parts = regions.map(([m, paths]) => {
    const x = muscles[m] || { score: 0, tier: { cls: 't0', label: 'Unranked' } };
    const t = x.tier.cls;
    const title = `${MUSCLE_NAME[m]}: ${x.score ? `${x.tier.label}, ${x.score} points` : 'not rated yet'}`;
    const cls = `mm-r ${t}${selected === m ? ' sel' : ''}${PRIORITY_MUSCLES.includes(m) ? ' pri' : ''}`;
    const body = paths.map((d) => `<path d="${d}" fill="url(#${id}${t})"/>`).join('');
    return act
      ? `<g class="${cls}" data-act="${act}" data-m="${m}" tabindex="0" role="button" aria-label="${title}"><title>${title}</title>${body}</g>`
      : `<g class="${cls}"><title>${title}</title>${body}</g>`;
  }).join('');
  return `<figure class="mm-fig"><svg viewBox="18 6 164 392" class="mm-svg" role="group" aria-label="${label}"><defs>${defs}</defs>
    <g class="mm-body"><rect x="89" y="50" width="22" height="20" rx="6"/><ellipse cx="100" cy="35" rx="18.5" ry="23.5"/><path d="${BODY}"/></g>
    ${parts}<g class="mm-lines">${lines.map((d) => `<path d="${d}"/>`).join('')}</g></svg><figcaption>${label}</figcaption></figure>`;
}

/** Front and back figures coloured by each muscle's tier. `act` makes the muscles buttons. */
export function muscleMap(muscles, { act = null, selected = null, small = false } = {}) {
  const id = `mm${++mapSeq}`;
  return `<div class="mm${small ? ' small' : ''}">${figure(FRONT, FRONT_LINES, muscles, { act, selected, label: 'Front', id: `${id}f` })}${figure(BACK, BACK_LINES, muscles, { act, selected, label: 'Back', id: `${id}b` })}</div>`;
}

/** Legend chips for the tiers, Iron to Diamond. */
export function tierLegend() {
  const names = [['t1', 'Iron'], ['t2', 'Bronze'], ['t3', 'Silver'], ['t4', 'Gold'], ['t5', 'Platinum'], ['t6', 'Diamond']];
  return `<ul class="mm-legend">${names.map(([t, n]) => `<li><i class="${t}"></i>${n}</li>`).join('')}<li><i class="t0"></i>Not trained yet</li></ul>`;
}
