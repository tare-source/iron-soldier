// The training programme: templates per phase and day, warm-ups, cool-downs, and the
// workout builder that applies progression, unlock gates, recovery weeks, equipment and pain flags.
import { S } from './store.js';
import { dayInfo, phaseOf } from './campaign.js';
import { EX, PER_LABEL, isAvailable, variation } from './data/exercises.js';
import { bestSet, recentSessions } from './history.js';
import { todayKey, diffDays } from './dates.js';

export const SESSIONS = {
  chest: { name: 'IRON CHEST', short: 'Chest', code: 'CH', focus: 'Chest, triceps and core', warm: 'upper', cool: 'chest' },
  back: { name: 'IRON BACK', short: 'Back', code: 'BK', focus: 'Back, biceps and grip', warm: 'upper', cool: 'back' },
  legs: { name: 'IRON LEGS', short: 'Legs', code: 'LG', focus: 'Legs, glutes and abs', warm: 'lower', cool: 'legs' },
  commando: { name: 'COMMANDO', short: 'Commando', code: 'CM', focus: 'Shoulders, upper-body stability and abs', warm: 'upper', cool: 'commando' },
  war: { name: 'MUSCLE WAR', short: 'Muscle war', code: 'MW', focus: 'Upper-body development', warm: 'upper', cool: 'war' },
  hell: { name: 'HELL CIRCUIT', short: 'Hell circuit', code: 'HC', focus: 'Full-body conditioning and muscular endurance', warm: 'circuit', cool: 'hell' },
  recovery: { name: 'RECOVERY', short: 'Recovery', code: 'RC', focus: 'Mobility, stretching and Bosnian Volk dance' },
  assessment: { name: 'ASSESSMENT', short: 'Assessment', code: 'AS', focus: 'Fitness test: record where you stand', warm: 'circuit', cool: 'hell' },
};

export const TRAINING_SESSIONS = ['chest', 'back', 'legs', 'commando', 'war', 'hell'];

export const BACK_LIMIT_NOTE = 'Without a pull-up bar or band, the back and biceps cannot be loaded with a true pulling movement. These exercises build the upper back, rear shoulders and spinal muscles, and the curls work only as hard as you resist. When you add a pull-up bar or resistance band in your profile, pull-ups and rows are added to this day automatically.';

const s = (ex, sets, reps, rest = 90, extra = {}) => ({ ex, sets, reps: Array.isArray(reps) ? reps : [reps, reps], rest, ...extra });
const c = (ex, reps) => ({ ex, reps });
const T3 = '3-1-1';

export const TEMPLATES = {
  1: {
    chest: [s('pushup', 3, [8, 15]), s('wide_pushup', 3, [8, 12]), s('close_pushup', 2, [6, 10]), s('knee_pushup', 2, [10, 15], 60), s('plank', 3, [30, 45], 60)],
    back: [s('reverse_snow_angel', 3, 12, 60), s('superman', 3, 12, 60), s('prone_ytw', 3, 8, 60), s('self_resisted_curl', 3, 10, 60), s('reverse_plank', 3, [20, 30], 60)],
    legs: [s('squat', 3, 15), s('reverse_lunge', 3, 10), s('bulgarian_split_squat', 3, 8), s('glute_bridge', 3, 15, 60), s('calf_raise', 3, 20, 45)],
    commando: [s('pike_pushup', 3, [6, 10]), s('pushup', 3, 10), s('shoulder_taps', 3, 20, 60), s('reverse_crunch', 3, 15, 45), s('leg_raise', 3, 10, 45), s('side_plank', 2, 30, 45)],
    war: [s('pushup', 3, 12), s('diamond_pushup', 2, [6, 10]), s('pike_pushup', 3, 8), s('reverse_snow_angel', 3, 12, 60), s('plank', 3, 45, 60)],
    hell: { rounds: 3, restRound: [90, 120], items: [c('pushup', 10), c('squat', 15), c('reverse_lunge', 10), c('mountain_climber', 20), c('burpee', 5), c('plank', 30)] },
  },
  2: {
    chest: [s('pushup', 4, [10, 15]), s('wide_pushup', 3, [10, 15]), s('decline_pushup', 2, [6, 10], 90, { alt: { ex: 'pushup', reps: [10, 15] } }), s('close_pushup', 3, [8, 12], 75), s('plank', 3, [40, 60], 60)],
    back: [s('reverse_snow_angel', 3, [12, 15], 60, { note: '2-second hold with arms overhead' }), s('swimmers', 3, [16, 24], 60), s('prone_ytw', 3, 10, 60), s('leg_resisted_curl', 3, [8, 12], 60), s('reverse_plank', 3, [30, 45], 60)],
    legs: [s('squat', 4, [15, 20], 75), s('reverse_lunge', 3, 12), s('bulgarian_split_squat', 3, 10), s('single_leg_bridge', 3, 10, 60, { alt: { ex: 'glute_bridge', reps: [15, 20] } }), s('calf_raise', 4, [20, 25], 45), s('dead_bug', 3, 8, 45)],
    commando: [s('pike_pushup', 4, [8, 12]), s('pushup', 3, [12, 15], 75), s('shoulder_taps', 3, [24, 30], 60), s('reverse_crunch', 3, [15, 20], 45), s('leg_raise', 3, [12, 15], 45), s('side_plank', 3, [30, 45], 45)],
    war: [s('pushup', 4, [12, 15]), s('diamond_pushup', 3, [6, 10]), s('pike_pushup', 3, [8, 12]), s('floor_dip', 3, [10, 15], 60), s('reverse_snow_angel', 3, 15, 60), s('plank', 3, [45, 60], 60)],
    hell: { rounds: 3, restRound: [90, 120], items: [c('pushup', 12), c('squat', 20), c('reverse_lunge', 12), c('mountain_climber', 30), c('burpee', 8), c('plank', 40)] },
  },
  3: {
    chest: [s('pushup', 4, [8, 12], 90, { tempo: T3 }), s('decline_pushup', 3, [8, 12], 90, { tempo: T3, alt: { ex: 'pushup', reps: [10, 15] } }), s('archer_pushup', 3, [4, 6], 90, { alt: { ex: 'wide_pushup', reps: [10, 15], tempo: T3 } }), s('close_pushup', 3, [8, 12], 75, { tempo: T3 }), s('long_lever_plank', 3, [30, 45], 60, { alt: { ex: 'plank', reps: [45, 60] } })],
    back: [s('reverse_snow_angel', 3, [10, 12], 60, { tempo: '2-2-2', note: '2 s out, 2 s hold, 2 s back' }), s('superman', 3, [10, 12], 60, { note: '3-second hold at the top' }), s('prone_cobra', 3, [20, 30], 60), s('leg_resisted_curl', 4, [8, 10], 60, { tempo: '3-1-3' }), s('bird_dog', 3, 8, 45), s('reverse_plank', 3, [40, 50], 60)],
    legs: [s('squat', 4, [10, 12], 90, { tempo: T3 }), s('bulgarian_split_squat', 4, [8, 10], 90, { tempo: T3 }), s('cossack_squat', 3, 6, 60), s('single_leg_bridge', 3, 12, 60, { alt: { ex: 'glute_bridge', reps: [15, 20] } }), s('single_leg_calf_raise', 3, [12, 15], 45), s('dead_bug', 3, 10, 45)],
    commando: [s('elevated_pike_pushup', 4, [5, 8], 90, { alt: { ex: 'pike_pushup', reps: [8, 12], tempo: T3 } }), s('pike_pushup', 3, [8, 10], 90, { tempo: T3 }), s('shoulder_taps', 3, 30, 60, { note: 'Slow taps, hips still' }), s('reverse_crunch', 3, [12, 15], 45, { tempo: '2-1-2' }), s('side_plank', 3, 45, 45)],
    war: [s('decline_pushup', 4, [8, 10], 90, { tempo: T3, alt: { ex: 'pushup', reps: [10, 15], tempo: T3 } }), s('diamond_pushup', 3, [6, 10], 90, { tempo: T3 }), s('pike_pushup', 3, 8, 90, { tempo: T3 }), s('sphinx_pushup', 3, [8, 12], 75), s('leg_resisted_curl', 3, 10, 60), s('plank', 3, 60, 60)],
    hell: { rounds: 4, restRound: [90, 120], items: [c('pushup', 10), c('squat', 20), c('reverse_lunge', 10), c('mountain_climber', 30), c('burpee', 6), c('plank', 45)] },
  },
  4: {
    chest: [s('pushup', 4, [15, 25], 60), s('wide_pushup', 3, [12, 20], 60), s('decline_pushup', 3, [10, 15], 60, { alt: { ex: 'pushup', reps: [12, 20] } }), s('close_pushup', 3, [10, 15], 60), s('commando_plank', 3, [10, 16], 60)],
    back: [s('reverse_snow_angel', 4, 15, 45), s('swimmers', 3, [24, 30], 45), s('prone_ytw', 3, 12, 45), s('leg_resisted_curl', 3, 12, 45), s('reverse_plank', 3, [45, 60], 45), s('superman', 2, 15, 45)],
    legs: [s('squat', 4, [20, 30], 60), s('jump_squat', 3, [8, 12], 75), s('reverse_lunge', 3, 15, 75), s('wall_sit', 3, [45, 60], 60), s('single_leg_calf_raise', 3, 15, 45), s('flutter_kicks', 3, [30, 40], 45)],
    commando: [s('pike_pushup', 4, [10, 15], 60), s('bear_crawl', 3, [30, 45], 60), s('shoulder_taps', 3, [30, 40], 45), s('commando_plank', 3, [10, 16], 60), s('leg_raise', 3, 15, 45), s('side_plank', 3, [45, 60], 45)],
    war: [s('pushup', 5, [15, 20], 60), s('diamond_pushup', 3, [10, 15], 60), s('pike_pushup', 4, 10, 60), s('floor_dip', 3, [15, 20], 60), s('reverse_snow_angel', 3, 15, 45), s('mountain_climber', 3, 30, 45)],
    hell: { rounds: 4, restRound: [90, 90], items: [c('pushup', 15), c('jump_squat', 10), c('reverse_lunge', 12), c('mountain_climber', 40), c('burpee', 10), c('commando_plank', 8), c('plank', 45)] },
  },
  5: {
    chest: [s('archer_pushup', 4, [5, 8], 90, { alt: { ex: 'wide_pushup', reps: [12, 15], tempo: T3 } }), s('decline_pushup', 4, [10, 15], 90, { tempo: '2-1-1', alt: { ex: 'pushup', reps: [15, 20] } }), s('pseudo_planche_pushup', 3, [6, 10], 90, { alt: { ex: 'pushup', reps: [15, 20] } }), s('diamond_pushup', 3, [8, 12], 75), s('hollow_hold', 3, [20, 40], 60, { alt: { ex: 'dead_bug', reps: [10, 12] } })],
    back: [s('reverse_snow_angel', 4, [12, 15], 60, { tempo: '2-2-2' }), s('swimmers', 3, 30, 60), s('prone_cobra', 3, [30, 45], 60), s('leg_resisted_curl', 4, [8, 10], 60, { tempo: '4-1-1' }), s('reverse_plank', 3, [45, 60], 60, { note: 'Alternate single-leg lifts during the hold' }), s('bird_dog', 3, 10, 45)],
    legs: [s('bulgarian_split_squat', 4, [10, 12], 90, { tempo: T3 }), s('skater_squat', 3, [5, 8], 90, { alt: { ex: 'bulgarian_split_squat', reps: [8, 10] } }), s('cossack_squat', 3, 8, 60), s('hamstring_walkout', 3, 8, 60), s('single_leg_calf_raise', 4, 15, 45), s('v_up', 3, [8, 12], 45, { alt: { ex: 'leg_raise', reps: [12, 15] } })],
    commando: [s('elevated_pike_pushup', 4, [6, 10], 90, { alt: { ex: 'pike_pushup', reps: [10, 12], tempo: T3 } }), s('pike_pushup', 3, [8, 12], 90, { tempo: T3 }), s('prone_ytw', 3, 10, 45), s('hollow_hold', 3, [20, 40], 45, { alt: { ex: 'dead_bug', reps: [10, 12] } }), s('v_up', 3, [8, 12], 45, { alt: { ex: 'leg_raise', reps: [12, 15] } }), s('side_plank', 3, 60, 45)],
    war: [s('pseudo_planche_pushup', 4, [6, 10], 90, { alt: { ex: 'pushup', reps: [15, 20] } }), s('archer_pushup', 3, [5, 8], 90, { alt: { ex: 'wide_pushup', reps: [12, 15] } }), s('elevated_pike_pushup', 3, [6, 10], 90, { alt: { ex: 'pike_pushup', reps: [10, 12] } }), s('diamond_pushup', 3, [10, 15], 75), s('chair_dip', 3, [10, 15], 75), s('leg_resisted_curl', 3, 10, 60)],
    hell: { rounds: 4, restRound: [90, 90], items: [c('decline_pushup', 10), c('squat', 25), c('sprawl', 8), c('mountain_climber', 40), c('burpee', 12), c('bear_crawl', 30), c('hollow_hold', 30)] },
  },
  6: {
    chest: [s('pushup', 4, [12, 25], 75), s('decline_pushup', 3, [10, 15], 75, { alt: { ex: 'pushup', reps: [15, 20] } }), s('archer_pushup', 3, [5, 8], 90, { alt: { ex: 'wide_pushup', reps: [12, 15] } }), s('diamond_pushup', 3, [8, 15], 75), s('plank', 3, 60, 60)],
    back: [s('reverse_snow_angel', 4, 15, 60), s('superman', 3, 15, 60, { note: '3-second hold at the top' }), s('prone_ytw', 3, 12, 45), s('leg_resisted_curl', 4, 10, 60), s('reverse_plank', 3, 60, 60), s('bird_dog', 3, 10, 45)],
    legs: [s('squat', 4, 20, 75), s('bulgarian_split_squat', 4, 10, 90), s('skater_squat', 3, 6, 90, { alt: { ex: 'bulgarian_split_squat', reps: [8, 10] } }), s('single_leg_bridge', 3, 15, 60, { alt: { ex: 'glute_bridge', reps: [15, 20] } }), s('single_leg_calf_raise', 3, 20, 45), s('hollow_hold', 3, 30, 45, { alt: { ex: 'dead_bug', reps: [10, 12] } })],
    commando: [s('elevated_pike_pushup', 4, [8, 12], 90, { alt: { ex: 'pike_pushup', reps: [10, 15] } }), s('pike_pushup', 3, [10, 15], 75), s('shoulder_taps', 3, 40, 45), s('leg_raise', 3, 15, 45), s('hollow_hold', 3, [30, 45], 45, { alt: { ex: 'dead_bug', reps: [10, 12] } }), s('side_plank', 3, 60, 45)],
    war: [s('decline_pushup', 4, [12, 15], 75, { alt: { ex: 'pushup', reps: [15, 20] } }), s('diamond_pushup', 3, 12, 75), s('elevated_pike_pushup', 3, 10, 90, { alt: { ex: 'pike_pushup', reps: [10, 15] } }), s('chair_dip', 3, [12, 15], 75), s('reverse_snow_angel', 3, 15, 45), s('hollow_hold', 3, [30, 45], 45, { alt: { ex: 'plank', reps: [45, 60] } })],
    hell: { rounds: 4, restRound: [90, 90], items: [c('pushup', 20), c('squat', 25), c('reverse_lunge', 15), c('mountain_climber', 40), c('burpee', 12), c('plank', 60)] },
  },
};

export const ASSESSMENT = {
  tests: [
    { ex: 'pushup', label: 'Max push-ups', how: 'One set with full range. Stop when your form breaks.' },
    { ex: 'pike_pushup', label: 'Max pike push-ups', how: 'One set, head lowers to a fist above the floor.' },
    { ex: 'squat', label: 'Max squats', how: 'One continuous set to parallel. Stop at 100 or when form breaks.' },
    { ex: 'plank', label: 'Max plank hold', how: 'Forearm plank. Stop when the hips sag or rise.', timed: 'up' },
    { ex: 'burpee', label: 'Burpees in 2 minutes', how: 'Steady pace, full burpees. Count every completed rep.', timed: 'down', sec: 120 },
  ],
  rest: 180,
};

const r = (ex, amount) => ({ ex, amount });
export const ROUTINES = {
  upper: { name: 'Upper-body warm-up', steps: [r('march', 60), r('arm_circles', 30), r('cat_cow', 6), r('inchworm', 5), r('plank_to_dog', 6)] },
  lower: { name: 'Lower-body warm-up', steps: [r('march', 60), r('hip_circles', 30), r('leg_swings', 10), r('good_morning', 10), r('squat', 10), r('glute_bridge', 10)] },
  circuit: { name: 'Full-body warm-up', steps: [r('jumping_jack', 60), r('arm_circles', 30), r('hip_circles', 30), r('inchworm', 5), r('squat', 10), r('reverse_lunge', 5)] },
  chest: { name: 'Chest cool-down', steps: [r('wall_chest_stretch', 30), r('triceps_stretch', 30), r('childs_pose', 45), r('cobra_stretch', 30)] },
  back: { name: 'Back cool-down', steps: [r('childs_pose', 45), r('cat_cow', 8), r('open_book', 5), r('wall_chest_stretch', 30)] },
  legs: { name: 'Leg cool-down', steps: [r('quad_stretch', 30), r('hamstring_stretch', 45), r('hip_flexor_stretch', 30), r('figure_four_stretch', 30), r('calf_stretch', 30)] },
  commando: { name: 'Shoulder and core cool-down', steps: [r('childs_pose', 45), r('cobra_stretch', 30), r('open_book', 5), r('wall_chest_stretch', 30)] },
  war: { name: 'Upper-body cool-down', steps: [r('wall_chest_stretch', 30), r('triceps_stretch', 30), r('childs_pose', 45), r('open_book', 5)] },
  hell: { name: 'Full-body cool-down', steps: [r('march', 90), r('quad_stretch', 30), r('hamstring_stretch', 45), r('hip_flexor_stretch', 30), r('childs_pose', 45)] },
  sunday: {
    name: 'Sunday recovery protocol',
    steps: [r('march', 120), r('cat_cow', 10), r('worlds_greatest_stretch', 5), r('hip_flexor_stretch', 45), r('hamstring_stretch', 60), r('figure_four_stretch', 45), r('open_book', 6), r('deep_squat_hold', 45), r('calf_stretch', 30), r('childs_pose', 60)],
  },
  upper_release: { name: 'Upper-body release', steps: [r('arm_circles', 30), r('wall_chest_stretch', 45), r('triceps_stretch', 30), r('open_book', 6), r('childs_pose', 60)] },
  lower_release: { name: 'Lower-body release', steps: [r('leg_swings', 10), r('quad_stretch', 45), r('hamstring_stretch', 60), r('hip_flexor_stretch', 45), r('figure_four_stretch', 45), r('calf_stretch', 30), r('deep_squat_hold', 45)] },
};

export const unitWord = (ex) => (ex.unit === 'sec' ? 's' : ex.per === 'position' ? 'reps' : 'reps');
export const perLabel = (ex) => (ex.per ? ` ${PER_LABEL[ex.per]}` : '');
export const fmtAmount = (ex, v) => (v == null ? '–' : ex.unit === 'sec' ? `${v} s` : `${v}`);
export const fmtRange = (ex, [a, b]) => (ex.unit === 'sec' ? (a === b ? `${a} s` : `${a}–${b} s`) : a === b ? `${a}` : `${a}–${b}`);

/** Expand a routine into timed or counted steps, splitting per-side holds. */
export function routineSteps(key) {
  const rt = ROUTINES[key];
  if (!rt) return [];
  const out = [];
  for (const st of rt.steps) {
    const ex = EX[st.ex];
    if (ex.unit === 'sec' && ex.per) {
      out.push({ ex: st.ex, sec: st.amount, side: 'First side' }, { ex: st.ex, sec: st.amount, side: 'Second side' });
    } else if (ex.unit === 'sec') out.push({ ex: st.ex, sec: st.amount });
    else out.push({ ex: st.ex, reps: st.amount, perText: ex.per ? PER_LABEL[ex.per] : '' });
  }
  return out;
}

export const routineMinutes = (key) => Math.round(routineSteps(key).reduce((a, st) => a + (st.sec ?? st.reps * 4) + 5, 0) / 60);

export function templateFor(phase, session) {
  const custom = S.plan[`${phase}:${session}`];
  return structuredClone(custom || TEMPLATES[phase][session]);
}

export const isCustomised = (phase, session) => !!S.plan[`${phase}:${session}`];

// ---------- pain ----------
export function activePain() {
  const today = todayKey();
  return S.pain.filter((p) => !p.resolved && diffDays(p.date, today) <= 28);
}

export function painFor(exId) {
  const ex = EX[exId];
  if (!ex) return null;
  const hits = activePain().filter((p) => ex.regions.includes(p.region));
  if (!hits.length) return null;
  const worst = hits.reduce((a, b) => (b.severity > a.severity ? b : a));
  const stop = hits.some((p) => p.severity >= 4 || p.kind === 'sharp' || p.kind === 'joint');
  return { regions: [...new Set(hits.map((p) => p.region))], severity: worst.severity, stop };
}

// ---------- equipment ----------
function applyEquipment(session, slots) {
  const eq = S.profile.equipment || {};
  if (session === 'back') {
    if (eq.bar) {
      const pull = (bestSet('pullup') ?? 0) >= 6 ? s('pullup', 4, [5, 10], 120)
        : (bestSet('chinup') ?? 0) >= 5 || (bestSet('negative_pullup') ?? 0) >= 5 ? s('chinup', 4, [4, 8], 120)
        : s('negative_pullup', 3, [3, 5], 120);
      pull.equipNote = 'Added because you own a pull-up bar.';
      slots.unshift(pull);
    }
    if (eq.band || eq.dumbbells) {
      const i = slots.findIndex((x) => ['superman', 'swimmers', 'prone_cobra'].includes(x.ex));
      const row = eq.dumbbells ? s('db_row', 3, [8, 12], 75) : s('band_row', 3, [12, 15], 60);
      row.equipNote = eq.dumbbells ? 'Added because you own dumbbells.' : 'Added because you own a resistance band.';
      if (i >= 0) slots.splice(i, 1, row); else slots.push(row);
    }
    if (eq.dumbbells || eq.band) {
      const i = slots.findIndex((x) => ['self_resisted_curl', 'leg_resisted_curl'].includes(x.ex));
      if (i >= 0) {
        const curl = eq.dumbbells ? s('db_curl', 3, [8, 12], 60) : s('band_curl', 3, [10, 15], 60);
        curl.equipNote = 'Replaces the self-resisted curl because you own ' + (eq.dumbbells ? 'dumbbells.' : 'a resistance band.');
        slots.splice(i, 1, curl);
      }
    }
  }
  if (session === 'war' && eq.band) {
    const i = slots.findIndex((x) => x.ex === 'reverse_snow_angel');
    if (i >= 0) slots.splice(i, 1, Object.assign(s('band_pull_apart', 3, [15, 20], 45), { equipNote: 'Replaces reverse snow angels because you own a resistance band.' }));
  }
  return slots.filter((x) => EX[x.ex] && isAvailable(EX[x.ex], eq));
}

// ---------- progression ----------
const meetsPrereq = (ex) => !ex.prereq || (bestSet(ex.prereq.ex) ?? 0) >= ex.prereq.reps;

function resolveSlot(slot, ctx) {
  let exId = slot.ex;
  let reps = slot.reps.slice();
  let tempo = slot.tempo || null;
  const notes = [];
  let ex = EX[exId];
  if (!meetsPrereq(ex)) {
    const alt = slot.alt || { ex: ex.prereq.ex, reps };
    const need = EX[ex.prereq.ex];
    notes.push({ kind: 'gate', text: `${ex.name} unlocks after ${ex.prereq.reps} ${need.unit === 'sec' ? 'seconds' : 'reps'} in one set of ${need.name.toLowerCase()}. Until then: ${EX[alt.ex].name.toLowerCase()}.` });
    exId = alt.ex; reps = (alt.reps || reps).slice(); tempo = alt.tempo ?? null; ex = EX[exId];
  }
  let sets = slot.sets;
  if (ctx.deload) {
    sets = Math.max(1, sets - 1); reps = [reps[0], reps[0]]; tempo = null;
  } else if (ctx.taper) {
    sets = Math.max(2, sets - 1);
  }
  if (slot.note) notes.push({ kind: 'info', text: slot.note });
  if (slot.equipNote) notes.push({ kind: 'info', text: slot.equipNote });

  // Targets from actual performance: last session +1 rep (+5 s for holds), kept inside the range.
  const inc = ex.unit === 'sec' ? 5 : 1;
  const recent = recentSessions(exId, 2);
  const last = recent[0];
  const targets = [];
  for (let i = 0; i < sets; i++) {
    const prev = last ? (last.values[i] ?? last.values[last.values.length - 1]) : null;
    targets.push(prev == null ? reps[0] : Math.min(reps[1], Math.max(reps[0], prev + inc)));
  }
  let suggestEasier = null, suggestHarder = null;
  const below = (sess) => sess && sess.values.filter((v) => v < reps[0]).length >= Math.ceil(sess.values.length / 2);
  if (recent.length >= 2 && below(recent[0]) && below(recent[1])) {
    suggestEasier = variation(ex.easier);
    notes.push({ kind: 'caution', text: `The last two sessions were below ${fmtRange(ex, [reps[0], reps[0]])}. Use the easier variation today so you can train in the target range.` });
  }
  const atTop = (sess) => sess && sess.values.length >= sets && sess.values.every((v) => v >= reps[1]);
  if (!ctx.deload && recent.length >= 2 && atTop(recent[0]) && atTop(recent[1])) {
    suggestHarder = variation(ex.harder);
    notes.push({ kind: 'progress', text: `Top of the range in your last two sessions. Keep the reps and slow the lowering to 3 seconds${suggestHarder?.id ? `, or switch to ${suggestHarder.name.toLowerCase()}` : ''}.` });
  }
  const pain = painFor(exId);
  return {
    ex: exId, name: ex.name, unit: ex.unit, per: ex.per, sets, reps, rest: slot.rest, tempo, targets,
    notes, suggestEasier, suggestHarder, pain, last: last ? last.values : null, fromSlot: slot.ex,
  };
}

function resolveCircuit(cfg, ctx) {
  const rounds = ctx.deload ? Math.max(2, cfg.rounds - 1) : cfg.rounds;
  const items = cfg.items
    .filter((it) => EX[it.ex])
    .map((it) => {
      let exId = it.ex, amount = it.reps;
      const ex0 = EX[exId];
      const notes = [];
      if (!meetsPrereq(ex0)) {
        notes.push({ kind: 'gate', text: `${ex0.name} replaced by ${EX[ex0.prereq.ex].name.toLowerCase()} until you qualify.` });
        exId = ex0.prereq.ex;
      }
      const ex = EX[exId];
      if (ctx.deload) amount = Math.max(ex.unit === 'sec' ? 20 : 5, Math.round(amount * 0.75));
      return { ex: exId, name: ex.name, unit: ex.unit, per: ex.per, amount, notes, pain: painFor(exId) };
    });
  return { rounds, restRound: cfg.restRound, items };
}

/** Build the full mission for a calendar day. */
export function buildWorkout(key, { session: forced, routine } = {}) {
  const info = dayInfo(key);
  const n = info.n || 1;
  const phase = info.phase || phaseOf(1);
  if (routine && ROUTINES[routine]) {
    return {
      key, n, phase: phase.n, phaseName: phase.name, session: info.session === 'recovery' ? 'recovery' : 'stretch', title: ROUTINES[routine].name.toUpperCase(),
      focus: 'Mobility and stretching', notes: [], mode: 'routine', routine, steps: routineSteps(routine), estMin: routineMinutes(routine),
    };
  }
  const session = forced || info.session || 'chest';
  const meta = SESSIONS[session];
  const ctx = { deload: !!info.deload, taper: !!info.taper };
  const notes = [];
  if (ctx.deload) notes.push({ kind: 'info', text: 'Recovery week: one set fewer per exercise and reps at the bottom of the range. Let the body absorb the training.' });
  if (ctx.taper) notes.push({ kind: 'info', text: 'Taper week before the final assessment: one set fewer, same quality.' });
  const base = { key, n, phase: phase.n, phaseName: phase.name, session, title: meta.name, focus: meta.focus, deload: ctx.deload, taper: ctx.taper, test: info.test || null, notes };

  if (session === 'recovery') {
    return { ...base, mode: 'routine', routine: 'sunday', steps: routineSteps('sunday'), estMin: routineMinutes('sunday') + 5 };
  }
  if (session === 'assessment') {
    const label = info.test === 'final' ? 'Final assessment' : info.test === 'midpoint' ? 'Midpoint assessment' : info.test === 'baseline' ? 'Baseline assessment' : 'Fitness test';
    notes.push({ kind: 'info', text: `${label}: one maximal effort per test with full rest. These numbers become your reference for the whole campaign. Take your measurements and photos today too.` });
    const tests = ASSESSMENT.tests.map((t) => ({ ...t, name: EX[t.ex].name, unit: t.timed === 'up' ? 'sec' : 'reps', pain: painFor(t.ex) }));
    return { ...base, title: label.toUpperCase(), mode: 'tests', tests, rest: S.settings.testRest || ASSESSMENT.rest, warm: 'circuit', cool: 'hell', estMin: 35 };
  }
  const phaseN = phase.n;
  if (session === 'hell') {
    const circuit = resolveCircuit(templateFor(phaseN, 'hell'), ctx);
    const est = circuit.rounds * (circuit.items.length * 45 + (circuit.restRound[0] + circuit.restRound[1]) / 2) / 60 + 15;
    return { ...base, mode: 'circuit', circuit, warm: meta.warm, cool: meta.cool, estMin: Math.round(est) };
  }
  const slots = applyEquipment(session, templateFor(phaseN, session));
  const exercises = slots.map((sl) => resolveSlot(sl, ctx));
  if (session === 'back' && !(S.profile.equipment?.bar || S.profile.equipment?.band || S.profile.equipment?.dumbbells)) {
    notes.unshift({ kind: 'limit', text: BACK_LIMIT_NOTE });
  }
  const work = exercises.reduce((a, e) => a + e.sets * ((e.unit === 'sec' ? e.reps[1] : e.reps[1] * 3.5 * (e.per && e.per !== 'position' ? 2 : 1)) + e.rest), 0);
  return { ...base, mode: 'sets', exercises, warm: meta.warm, cool: meta.cool, estMin: Math.round(work / 60 + 14) };
}

export const describeTarget = (e) => {
  const ex = EX[e.ex];
  return `${e.sets} × ${fmtRange(ex, e.reps)}${perLabel(ex)}`;
};
