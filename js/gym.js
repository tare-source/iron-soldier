// Gym helpers: plates per side for barbell lifts and a warm-up ramp before the first working set.
import { EX } from './data/exercises.js';

/** Lifts done with a 20 kg Olympic bar. */
export const BARBELL = new Set(['bench_press', 'close_grip_bench', 'barbell_row', 'overhead_press', 'barbell_curl', 'back_squat', 'romanian_deadlift', 'hip_thrust', 'skull_crusher']);
export const BAR_KG = 20;
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const round = (v, step = 2.5) => Math.round(v / step) * step;

/** Plates for one side of the bar, largest first, or null when the weight is below the bar. */
export function platesPerSide(total, bar = BAR_KG) {
  if (!(total > bar)) return null;
  let left = (total - bar) / 2;
  const out = [];
  for (const p of PLATES) while (left >= p - 1e-9) { out.push(p); left = Math.round((left - p) * 100) / 100; }
  return { plates: out, rest: left };
}
export const platesText = (total) => {
  const r = platesPerSide(total);
  if (!r) return total === BAR_KG ? 'Empty bar' : '';
  return `${r.plates.join(' + ')} kg per side${r.rest ? ` (plus ${r.rest} kg you cannot load)` : ''}`;
};

/** Lighter sets before the first working set of a compound lift. Not logged as working sets. */
export function warmupSets(exId, kg) {
  const ex = EX[exId];
  if (!ex || ex.load !== 'kg' || ex.role === 'i' || !(kg > 0)) return [];
  const bar = BARBELL.has(exId);
  const step = ex.inc || 2.5;
  const ramp = bar ? [[0, 10], [0.5, 8], [0.7, 5], [0.85, 2]] : [[0.5, 10], [0.75, 5]];
  const sets = [];
  for (const [pct, reps] of ramp) {
    const w = pct === 0 ? BAR_KG : Math.max(bar ? BAR_KG : step, round(kg * pct, step));
    if (w >= kg) continue;
    if (sets.some((x) => x.kg === w)) continue;
    sets.push({ kg: w, reps });
  }
  return sets;
}
