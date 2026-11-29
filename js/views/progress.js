// Body transformation tracker: measurements, private progress photos and before/after comparison.
import { S, saveMeasurement, deleteMeasurement, savePhoto, getPhoto, deletePhoto, uid } from '../store.js';
import { todayKey, fmt, diffDays, mondayOf } from '../dates.js';
import { PHASES } from '../campaign.js';
import { chart } from '../charts.js';
import { esc, icon, num, signed, toast, formData, numOrNull, confirmSheet, openSheet } from '../ui.js';
import { header, panel, note, empty, seg } from './common.js';
import { rerender, go } from '../router.js';

export const METRICS = [
  ['weight', 'Weight', 'kg'], ['waist', 'Waist', 'cm'], ['chest', 'Chest', 'cm'], ['arm', 'Arm', 'cm'], ['shoulder', 'Shoulders', 'cm'], ['thigh', 'Thigh', 'cm'],
];
const POSES = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']];
let metric = 'weight';
let pose = 'front';
let cmpMode = 'side';
let cmpA = null, cmpB = null;
const urls = new Map();

const series = (k) => S.measurements.filter((m) => m[k] != null);
const first = (k) => series(k)[0];
const latest = (k) => series(k).slice(-1)[0];

function phaseTicks() { return PHASES.map((p) => ({ x: p.from, label: p.from === 1 ? 'Day 1' : String(p.from) })).concat([{ x: 180, label: '180' }]); }

export function metricChart(k, height = 190) {
  const [, label, unit] = METRICS.find((m) => m[0] === k);
  const start = S.profile.startDate;
  const pts = series(k).map((m) => ({ x: diffDays(start, m.date) + 1, y: m[k], title: `${fmt.short(m.date)}: ${num(m[k], 1)} ${unit}` }));
  if (k === 'weight' && S.profile.startWeight && !pts.some((p) => p.x <= 1)) pts.unshift({ x: 1, y: S.profile.startWeight, title: `Starting weight: ${S.profile.startWeight} kg` });
  const xMin = Math.min(1, ...pts.map((p) => p.x));
  return chart({ label: `${label} over the campaign`, height, xMin, xMax: 181, series: [{ points: pts }], xTicks: phaseTicks(), marker: diffDays(start, todayKey()) + 1, empty: `No ${label.toLowerCase()} logged yet.` });
}

function periodTable(kind) {
  const groups = new Map();
  for (const m of S.measurements) {
    const g = kind === 'week' ? mondayOf(m.date) : m.date.slice(0, 7);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(m);
  }
  const keys = [...groups.keys()].sort();
  if (!keys.length) return '<p class="muted">Log measurements to see comparisons.</p>';
  const avg = (arr, k) => { const xs = arr.map((m) => m[k]).filter((v) => v != null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
  let prev = null;
  const rows = keys.map((g) => {
    const arr = groups.get(g);
    const vals = Object.fromEntries(METRICS.map(([k]) => [k, avg(arr, k)]));
    const cells = METRICS.map(([k]) => {
      const v = vals[k];
      const d = prev && prev[k] != null && v != null ? v - prev[k] : null;
      return `<td>${v == null ? '–' : num(v, 1)}${d != null && Math.abs(d) >= 0.05 ? `<small class="${(k === 'weight' || k === 'waist') ? (d < 0 ? 'good' : 'bad') : d > 0 ? 'good' : ''}">${signed(d, 1)}</small>` : ''}</td>`;
    }).join('');
    prev = vals;
    const label = kind === 'week' ? `Week of ${fmt.short(g)}` : fmt.month(`${g}-01`);
    return `<tr><th scope="row">${label}</th>${cells}</tr>`;
  }).reverse().join('');
  return `<div class="table-wrap"><table class="data"><thead><tr><th>${kind === 'week' ? 'Week' : 'Month'}</th>${METRICS.map(([, l, u]) => `<th>${l}<small>${u}</small></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="muted small">Averages of the entries in each ${kind}. Changes compare with the previous ${kind}.</p>`;
}

function measurementsTab() {
  const today = todayKey();
  const last = S.measurements.slice(-1)[0];
  const rows = [...S.measurements].reverse().slice(0, 40).map((m) => `<tr><th scope="row">${fmt.short(m.date)}</th>${METRICS.map(([k]) => `<td>${m[k] == null ? '–' : num(m[k], 1)}</td>`).join('')}<td><button class="icon-btn" data-act="delM" data-id="${m.id}" aria-label="Delete entry from ${fmt.short(m.date)}">${icon('trash')}</button></td></tr>${m.note ? `<tr class="note-row"><td colspan="8">${esc(m.note)}</td></tr>` : ''}`).join('');
  return `
    ${panel('Log measurements', `<form data-submit="saveM" class="m-form">
      <label class="field"><span>Date</span><input type="date" name="date" value="${today}" max="${today}" required></label>
      ${METRICS.map(([k, l, u]) => `<label class="field"><span>${l} (${u})</span><input type="number" name="${k}" step="0.1" min="0" max="${k === 'weight' ? 300 : 250}" inputmode="decimal" placeholder="${last?.[k] ?? (k === 'weight' ? S.profile.startWeight ?? '' : '')}"></label>`).join('')}
      <label class="field wide"><span>Note</span><input name="note" maxlength="300" placeholder="Morning, after the toilet, before food"></label>
      <button class="btn primary" type="submit">Save measurements</button>
    </form>
    <p class="muted small">Measure at the same time of day each week: weight in the morning; waist at the navel, relaxed; arm flexed at the widest point.</p>`)}
    ${panel('Start versus now', `<div class="table-wrap"><table class="data"><thead><tr><th></th>${METRICS.map(([, l, u]) => `<th>${l}<small>${u}</small></th>`).join('')}</tr></thead><tbody>
      <tr><th scope="row">Start</th>${METRICS.map(([k]) => `<td>${k === 'weight' ? num(first(k)?.[k] ?? S.profile.startWeight, 1) : first(k) ? num(first(k)[k], 1) : '–'}</td>`).join('')}</tr>
      <tr><th scope="row">Latest</th>${METRICS.map(([k]) => `<td>${latest(k) ? num(latest(k)[k], 1) : '–'}</td>`).join('')}</tr>
      <tr><th scope="row">Change</th>${METRICS.map(([k]) => { const a = k === 'weight' ? (first(k)?.[k] ?? S.profile.startWeight) : first(k)?.[k]; const b = latest(k)?.[k]; return `<td>${a != null && b != null ? signed(b - a, 1) : '–'}</td>`; }).join('')}</tr>
    </tbody></table></div>`)}
    ${panel('Progress chart', `${seg('metric', METRICS.map(([k, l]) => [k, l]), metric, 'metric')}${metricChart(metric)}`)}
    ${panel('Weekly comparison', periodTable('week'))}
    ${panel('Monthly comparison', periodTable('month'))}
    ${panel('History', S.measurements.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Date</th>${METRICS.map(([, l]) => `<th>${l}</th>`).join('')}<th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">No entries yet.</p>')}`;
}

function photosTab() {
  const today = todayKey();
  const byDate = new Map();
  for (const p of [...S.photoMeta].reverse()) { if (!byDate.has(p.date)) byDate.set(p.date, []); byDate.get(p.date).push(p); }
  return `
    ${note('info', 'Photos stay in this browser\'s storage on this device. They are never uploaded. They are included in a backup file only if you choose to include them.')}
    ${panel('Add progress photo', `<form data-submit="addPhoto" class="m-form">
      <label class="field"><span>Date</span><input type="date" name="date" value="${today}" max="${today}" required></label>
      <label class="field"><span>Pose</span><select name="pose">${POSES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="field wide"><span>Photo</span><input type="file" name="file" accept="image/*" required></label>
      <button class="btn primary" type="submit">${icon('camera')} Save photo</button></form>
      <p class="muted small">Same place, light and distance each time. Relaxed and flexed versions both work, as long as you stay consistent.</p>`)}
    ${byDate.size ? [...byDate].map(([d, list]) => panel(fmt.full(d), `<div class="photo-grid">${list.map((p) => `<button class="photo" data-act="viewPhoto" data-id="${p.id}"><img src="${p.thumb}" alt="${esc(POSES.find((x) => x[0] === p.pose)?.[1] || '')} photo, ${fmt.short(p.date)}"><span>${POSES.find((x) => x[0] === p.pose)?.[1] || ''}</span></button>`).join('')}</div>`)).join('') : empty('No photos yet. Take your starting photos before day 1.')}`;
}

function compareTab() {
  const list = S.photoMeta.filter((p) => p.pose === pose);
  if (list.length < 2) return `${seg('pose', POSES, pose, 'pose')}${empty(`Add at least two ${pose} photos on different dates to compare them.`, '<a class="btn ghost" href="#/progress?tab=photos">Add photos</a>')}`;
  const a = list.find((p) => p.id === cmpA) || list[0];
  const b = list.find((p) => p.id === cmpB) || list[list.length - 1];
  const opt = (sel) => list.map((p) => `<option value="${p.id}"${p.id === sel.id ? ' selected' : ''}>${fmt.shortYear(p.date)}</option>`).join('');
  const days = diffDays(a.date, b.date);
  return `${seg('pose', POSES, pose, 'pose')}
    <div class="cmp-pick"><label class="field"><span>Before</span><select data-change="cmpA">${opt(a)}</select></label><label class="field"><span>After</span><select data-change="cmpB">${opt(b)}</select></label></div>
    ${seg('cmpMode', [['side', 'Side by side'], ['slider', 'Slider']], cmpMode, 'cmpMode')}
    <p class="muted small">${days} days apart.</p>
    ${cmpMode === 'side'
      ? `<div class="cmp-side"><figure><img data-photo="${a.id}" alt="Before, ${fmt.short(a.date)}"><figcaption>${fmt.shortYear(a.date)}</figcaption></figure><figure><img data-photo="${b.id}" alt="After, ${fmt.short(b.date)}"><figcaption>${fmt.shortYear(b.date)}</figcaption></figure></div>`
      : `<div class="cmp-slider" style="--cut:50%"><img data-photo="${a.id}" alt="Before, ${fmt.short(a.date)}"><div class="cmp-top"><img data-photo="${b.id}" alt="After, ${fmt.short(b.date)}"></div>
         <input type="range" min="0" max="100" value="50" aria-label="Reveal before and after" data-input="cut"></div>
         <div class="cmp-labels"><span>${fmt.shortYear(a.date)}</span><span>${fmt.shortYear(b.date)}</span></div>`}`;
}

async function compress(file, max = 1600, quality = 0.85) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
  const t = document.createElement('canvas');
  const ts = 260 / Math.max(bmp.width, bmp.height);
  t.width = Math.round(bmp.width * ts); t.height = Math.round(bmp.height * ts);
  t.getContext('2d').drawImage(bmp, 0, 0, t.width, t.height);
  return { blob, thumb: t.toDataURL('image/jpeg', 0.7), w: c.width, h: c.height };
}

async function photoURL(id) {
  if (urls.has(id)) return urls.get(id);
  const rec = await getPhoto(id);
  if (!rec?.blob) return '';
  const u = URL.createObjectURL(rec.blob);
  urls.set(id, u);
  return u;
}

export default {
  id: 'progress',
  render(ctx) {
    const tab = ctx.query.tab || 'measure';
    const tabs = [['measure', 'Measurements'], ['photos', 'Photos'], ['compare', 'Compare']];
    return `<div class="screen">
      ${header('Transformation', { sub: 'Weight, measurements and private progress photos.', right: '<a class="btn ghost sm" href="#/analytics">Analytics</a>' })}
      <nav class="tabs" aria-label="Transformation sections">${tabs.map(([k, l]) => `<a href="#/progress?tab=${k}" class="${tab === k ? 'on' : ''}"${tab === k ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
      ${tab === 'photos' ? photosTab() : tab === 'compare' ? compareTab() : measurementsTab()}
      <p class="muted small"><a href="#/tests">Fitness tests</a> <a href="#/report">Transformation report</a></p>
    </div>`;
  },
  async mount(root) {
    for (const img of root.querySelectorAll('img[data-photo]')) img.src = await photoURL(img.dataset.photo);
    return () => { for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); };
  },
  actions: {
    async saveM(form) {
      const d = formData(form);
      const m = { id: uid(), date: d.date, note: d.note.trim() };
      let any = false;
      for (const [k] of METRICS) { const v = numOrNull(d[k]); if (v != null && v > 0) { m[k] = v; any = true; } }
      if (!any) { toast('Enter at least one measurement.', { kind: 'error' }); return; }
      await saveMeasurement(m);
      toast('Measurements saved.');
      rerender();
    },
    async delM(el) {
      if (!(await confirmSheet({ title: 'Delete this entry?', text: 'This measurement entry will be removed.', confirm: 'Delete', danger: true }))) return;
      await deleteMeasurement(el.dataset.id);
      rerender();
    },
    metric(el) { metric = el.value; rerender(); },
    pose(el) { pose = el.value; cmpA = cmpB = null; rerender(); },
    cmpMode(el) { cmpMode = el.value; rerender(); },
    cmpA(el) { cmpA = el.value; rerender(); },
    cmpB(el) { cmpB = el.value; rerender(); },
    cut(el) { el.closest('.cmp-slider').style.setProperty('--cut', `${el.value}%`); },
    async addPhoto(form) {
      const d = formData(form);
      const file = form.elements.file.files[0];
      if (!file) return;
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        const out = await compress(file);
        await savePhoto({ id: uid(), date: d.date, pose: d.pose, blob: out.blob, thumb: out.thumb, w: out.w, h: out.h, createdAt: Date.now() });
        toast('Photo saved on this device.');
        rerender();
      } catch (e) {
        toast('This image could not be read. Try a JPEG or PNG.', { kind: 'error' });
        btn.disabled = false;
      }
    },
    async viewPhoto(el) {
      const meta = S.photoMeta.find((p) => p.id === el.dataset.id);
      const url = await photoURL(meta.id);
      openSheet({
        title: `${POSES.find((x) => x[0] === meta.pose)?.[1]} photo, ${fmt.shortYear(meta.date)}`, size: 'wide',
        body: `<img class="photo-full" src="${url}" alt=""><div class="btn-row end"><button class="btn link danger" data-act="del">${icon('trash')} Delete photo</button></div>`,
        actions: {
          async del(_, __, api) {
            if (!(await confirmSheet({ title: 'Delete this photo?', text: 'It will be removed from this device. This cannot be undone.', confirm: 'Delete', danger: true }))) return;
            await deletePhoto(meta.id);
            api.close();
            rerender();
          },
        },
      });
    },
  },
};
