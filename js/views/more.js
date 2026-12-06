// Menu of every section, and the first-run setup.
import { S, saveProfile, saveTargets } from '../store.js';
import { todayKey, fmt, isKey, addDays, weekday, nextMonday } from '../dates.js';
import { plannedDates } from '../campaign.js';
import { soldier } from '../mascot.js';
import { requestPermission, permission, reschedule } from '../notifications.js';
import { requestPersist } from '../pwa.js';
import { icon, esc, toast, formData, numOrNull } from '../ui.js';
import { header, panel, seg } from './common.js';
import { go } from '../router.js';

const LINKS = [
  ['Training', [
    ['#/workout', 'target', 'Workout', 'Today\'s mission or the one in progress'],
    ['#/rank', 'shield', 'Rank and muscle map', 'Strength rating per muscle, rank and service record'],
    ['#/quick', 'timer', 'Quick mission', 'A workout for the time and place you have'],
    ['#/calendar', 'calendar', 'Training calendar', 'Every day of the campaign'],
    ['#/campaign', 'map', 'Campaign overview', 'Phases, key dates and progression rules'],
    ['#/library', 'book', 'Exercise library', 'Demonstrations, technique and variations'],
    ['#/plan', 'edit', 'Training plan', 'Edit sets, reps and exercises'],
  ]],
  ['Body and health', [
    ['#/progress', 'chart', 'Transformation', 'Measurements and progress photos'],
    ['#/analytics', 'chart', 'Analytics', 'Completion, strength, nutrition and recovery'],
    ['#/tests', 'flag', 'Fitness tests', 'Baseline, midpoint and final'],
    ['#/nutrition', 'bowl', 'Nutrition', 'Meals, protein and water'],
    ['#/recovery', 'moon', 'Recovery', 'Sleep, soreness, pain and stretching'],
    ['#/report', 'report', 'Transformation report', 'Start versus now, in one summary'],
  ]],
  ['Settings', [
    ['#/alerts', 'bell', 'Reminders', 'Which reminders you get, and when'],
    ['#/profile', 'user', 'Profile and data', 'Equipment, settings, pause, backup'],
  ]],
];

export const moreView = {
  id: 'more',
  render() {
    return `<div class="screen">${header('More')}
      ${LINKS.map(([title, items]) => `<section class="menu"><h2>${title}</h2><ul>${items.map(([href, ic, name, sub]) => `<li><a href="${href}">${icon(ic)}<span><strong>${name}</strong><small>${sub}</small></span></a></li>`).join('')}</ul></section>`).join('')}
    </div>`;
  },
};

export function datesLine(start) {
  if (!isKey(start)) return 'Pick day 1 to see your end dates.';
  const d = plannedDates(start);
  return `Last training day ${fmt.dayYear(d.lastKey)}, final assessment ${fmt.dayYear(d.finalKey)}.${weekday(start) !== 1 ? ' Day 1 must be a Monday so the week starts with IRON CHEST.' : ''}`;
}

export const setupView = {
  id: 'setup',
  render() {
    const p = S.profile;
    const start = p.startDate || nextMonday(todayKey());
    return `<div class="screen setup">
      <div class="setup-mark"><p class="wm-top">OPERATION</p><h1 class="wm">IRON SOLDIER</h1><p class="motto">180 DAYS. ONE MISSION. TOTAL TRANSFORMATION.</p></div>
      <div class="coach">${soldier({ mood: 'salute', rank: 1, size: 92, label: 'Soldier, your coach' })}<p class="coach-say">I am Soldier, your coach for the next 180 days. Fill this in and your first mission is ready. Everything stays on this phone.</p></div>
      <form data-submit="finish" class="stack">
        ${panel('Starting point', `<div class="grid2">
          <label class="field"><span>Starting weight (kg)</span><input name="startWeight" type="number" step="0.1" min="40" max="250" inputmode="decimal" value="${p.startWeight ?? ''}" required></label>
          <label class="field"><span>Height (cm)</span><input name="height" type="number" min="120" max="230" inputmode="numeric" value="${p.height ?? ''}" required></label>
          <label class="field"><span>Age</span><input name="age" type="number" min="14" max="90" inputmode="numeric" value="${p.age ?? ''}" placeholder="For the calorie target"></label>
          <label class="field"><span>Day 1</span><input name="startDate" type="date" value="${start}" data-input="startDate" required></label></div>
          <div class="field"><span>Sex (calorie formula only)</span>${seg('sex', [['male', 'Male'], ['female', 'Female']], p.sex || '')}</div>
          <p class="muted small"><span id="setup-dates">${datesLine(start)}</span> Training Monday to Saturday at home or in the gym, Sunday for recovery and your Volk dance.</p>`)}
        ${panel('Reminders', `<label class="switch"><input type="checkbox" name="notify"${permission() === 'granted' ? ' checked disabled' : ' checked'}><span class="track"></span><span class="switch-label">Ask to allow reminders (morning, workout, water, meals, evening, bedtime)</span></label>
          <p class="muted small">You can change each reminder and its time later. To move your data from another device, confirm this screen, then restore your backup in Profile.</p>`)}
        <button class="btn primary xl cmd" type="submit">CONFIRM MISSION PROFILE</button>
      </form>
    </div>`;
  },
  actions: {
    startDate(el) { document.getElementById('setup-dates').textContent = datesLine(el.value); },
    async finish(form) {
      const d = formData(form);
      const p = { ...S.profile, startWeight: Number(d.startWeight), height: Number(d.height), age: numOrNull(d.age), sex: d.sex || null, onboarded: true };
      const locked = S.profile.startDate && todayKey() >= S.profile.startDate;
      if (isKey(d.startDate) && !locked) p.startDate = d.startDate;
      if (!p.startDate) { toast('Choose day 1.', { kind: 'error' }); return; }
      if (!locked && weekday(p.startDate) !== 1) { toast('Day 1 must be a Monday.', { kind: 'error' }); return; }
      await saveProfile(p);
      requestPersist();
      if (d.notify && permission() === 'default') await requestPermission();
      reschedule();
      toast('Mission profile confirmed.');
      go('');
    },
  },
};
