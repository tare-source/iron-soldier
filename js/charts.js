// Small SVG chart renderer. Charts are drawn after mount at the container's real width,
// so text stays the same size on a phone and on a desktop.
import { esc, num } from './ui.js';

const specs = new Map();
let seq = 0;

export function resetCharts() { specs.clear(); }

export function chart(spec) {
  const id = `c${++seq}`;
  specs.set(id, spec);
  const h = spec.height || 180;
  return `<div class="chart" data-chart="${id}" style="height:${h}px" role="img" aria-label="${esc(spec.label || 'Chart')}"></div>`;
}

export function drawCharts(root) {
  root.querySelectorAll('[data-chart]').forEach((el) => {
    const spec = specs.get(el.dataset.chart);
    if (!spec) return;
    const w = Math.max(240, Math.floor(el.clientWidth));
    el.innerHTML = spec.type === 'bars' ? bars(spec, w) : line(spec, w);
  });
}

function niceTicks(min, max, count = 4) {
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count + 0.5) || mag * 10;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return { lo, hi, ticks, step };
}

function line(spec, W) {
  const H = spec.height || 180;
  const pad = { l: 38, r: 12, t: 12, b: 24 };
  const pts = spec.series.flatMap((s) => s.points);
  if (!pts.length) return `<div class="chart-empty">${esc(spec.empty || 'No data yet.')}</div>`;
  const ys = pts.map((p) => p.y).concat(spec.target != null ? [spec.target] : []);
  let yMin = Math.min(...ys), yMax = Math.max(...ys);
  if (spec.yMin != null) yMin = Math.min(yMin, spec.yMin);
  if (spec.yMax != null) yMax = Math.max(yMax, spec.yMax);
  const yt = niceTicks(yMin, yMax, spec.yTicks || 4);
  const xMin = spec.xMin ?? Math.min(...pts.map((p) => p.x));
  const xMax = spec.xMax ?? Math.max(...pts.map((p) => p.x));
  const X = (x) => pad.l + ((x - xMin) / Math.max(1e-9, xMax - xMin)) * (W - pad.l - pad.r);
  const Y = (y) => pad.t + (1 - (y - yt.lo) / Math.max(1e-9, yt.hi - yt.lo)) * (H - pad.t - pad.b);
  const out = [`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`];
  for (const v of yt.ticks) {
    out.push(`<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>`);
    out.push(`<text class="axis" x="${pad.l - 6}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${num(v, yt.step < 1 ? 1 : 0)}</text>`);
  }
  for (const t of spec.xTicks || []) {
    if (t.x < xMin || t.x > xMax) continue;
    out.push(`<line class="grid v" x1="${X(t.x).toFixed(1)}" x2="${X(t.x).toFixed(1)}" y1="${pad.t}" y2="${H - pad.b}"/>`);
    out.push(`<text class="axis" x="${X(t.x).toFixed(1)}" y="${H - 7}" text-anchor="middle">${esc(t.label)}</text>`);
  }
  if (spec.marker != null && spec.marker >= xMin && spec.marker <= xMax) {
    out.push(`<line class="marker" x1="${X(spec.marker).toFixed(1)}" x2="${X(spec.marker).toFixed(1)}" y1="${pad.t}" y2="${H - pad.b}"/>`);
  }
  if (spec.target != null) out.push(`<line class="target" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(spec.target).toFixed(1)}" y2="${Y(spec.target).toFixed(1)}"/>`);
  spec.series.forEach((s, i) => {
    if (!s.points.length) return;
    const sorted = [...s.points].sort((a, b) => a.x - b.x);
    const d = 'M' + sorted.map((p) => `${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('L');
    out.push(`<path class="series s${s.cls ?? i + 1}" d="${d}"/>`);
    if (sorted.length <= 90) {
      for (const p of sorted) out.push(`<circle class="dot s${s.cls ?? i + 1}" cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="2.6"><title>${esc(p.title || `${num(p.y, 1)}`)}</title></circle>`);
    }
  });
  out.push('</svg>');
  return out.join('');
}

function bars(spec, W) {
  const H = spec.height || 150;
  const pad = { l: 30, r: 6, t: 10, b: 22 };
  const items = spec.bars;
  if (!items.length) return `<div class="chart-empty">${esc(spec.empty || 'No data yet.')}</div>`;
  const max = spec.max ?? Math.max(1, ...items.map((b) => b.max ?? b.value));
  const slot = (W - pad.l - pad.r) / items.length;
  const bw = Math.max(3, Math.min(28, slot * 0.68));
  const Y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const out = [`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`];
  const yt = niceTicks(0, max, 3);
  for (const v of yt.ticks) {
    if (v > max) continue;
    out.push(`<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="axis" x="${pad.l - 5}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${num(v)}</text>`);
  }
  items.forEach((b, i) => {
    const x = pad.l + slot * i + (slot - bw) / 2;
    if (b.max != null) out.push(`<rect class="bar-track" x="${x.toFixed(1)}" y="${Y(b.max).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - pad.b - Y(b.max)).toFixed(1)}" rx="1.5"/>`);
    const y = Y(b.value);
    out.push(`<rect class="bar-fill ${b.cls || ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, H - pad.b - y).toFixed(1)}" rx="1.5"><title>${esc(b.title || `${b.label}: ${b.value}`)}</title></rect>`);
    if (b.label && (items.length <= 14 || i % Math.ceil(items.length / 13) === 0)) out.push(`<text class="axis" x="${(x + bw / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle">${esc(b.label)}</text>`);
  });
  out.push('</svg>');
  return out.join('');
}
