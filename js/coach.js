// The Soldier's line for today: one short, specific sentence and a mood, worked out from your real
// day (mission, time of day, yesterday, food, pain, streak). Used on Command and in reminders.
import { S } from './store.js';
import { dayInfo, keyForDay } from './campaign.js';
import { buildWorkout, activePain } from './program.js';
import { dayStatus, streak } from './history.js';
import { targets, dayTotals } from './nutrition.js';
import { todayKey, addDays, nowDate, fmt } from './dates.js';
import { REGIONS } from './data/exercises.js';
import { esc } from './ui.js';

const strong = (t) => `<strong>${esc(t)}</strong>`;

export function coachLine(today = todayKey()) {
  const info = dayInfo(today);
  const hour = nowDate().getHours();
  if (info.status === 'unset') return { mood: 'salute', text: 'Set day 1 and your first mission will be ready.' };
  if (info.status === 'before') {
    return info.daysToStart === 1
      ? { mood: 'salute', text: `Tomorrow is day 1: ${strong('IRON CHEST')}. Eat well tonight and sleep early.` }
      : { mood: 'salute', text: `Day 1 is ${esc(fmt.full(keyForDay(1)))}. ${info.daysToStart} days to get ready.` };
  }
  if (info.status === 'paused') return { mood: 'sleep', text: 'The campaign is paused. Your progress is kept. Resume when you are ready.' };
  if (info.status === 'after') return { mood: 'cheer', text: '180 days done. Look at your transformation report: you earned it.' };
  if (info.status === 'buffer') return { mood: 'sleep', text: 'One recovery day, then the final assessment.' };
  if (S.active && S.active.key === today && S.active.stage !== 'summary') return { mood: 'ready', text: 'Mission in progress. Pick up where you stopped.' };

  const st = dayStatus(today);
  const t = targets();
  const tot = dayTotals(today);
  const protLeft = t.protein ? Math.max(0, Math.round(t.protein - tot.p)) : 0;
  const s = streak(today);

  if (info.session === 'recovery') {
    if (st === 'complete') return { mood: 'cheer', text: `Recovery done. A new week starts tomorrow with ${strong('IRON CHEST')}.` };
    return { mood: hour >= 21 ? 'sleep' : 'ready', text: 'Sunday: stretch, dance the Volk and rest. No hard training today.' };
  }
  if (S.campaign.restDays[today]) return { mood: 'sleep', text: 'Rest day. Eat well, sleep well and come back stronger.' };
  if (st === 'complete') {
    if (s >= 7 && s % 7 === 0) return { mood: 'flex', text: `${s} days in a row. This is how a soldier is built.` };
    if (protLeft > 15) return { mood: 'eat', text: `Mission accomplished. ${protLeft} g of protein to go today.` };
    return { mood: 'cheer', text: 'Mission accomplished. Now eat, stretch and sleep: that is when muscle grows.' };
  }
  const w = buildWorkout(today);
  const name = strong(w.title);
  const pain = activePain().find((p) => p.severity >= 4);
  if (pain) return { mood: 'worried', text: `Your ${esc(REGIONS[pain.region].toLowerCase())} report is active. Today's plan leaves out what loads it.` };
  if (dayStatus(addDays(today, -1)) === 'missed') return { mood: 'worried', text: `Yesterday got away. Today is ${name}: ${w.estMin} minutes and we are back on track.` };
  if (st === 'partial') return { mood: 'ready', text: `${name} is partly done. Finish it today if you can.` };
  if (info.deload) return { mood: 'ready', text: `Recovery week: lighter sets on ${name}. Clean reps beat heavy ones this week.` };
  if (hour < 11) return { mood: 'salute', text: `Day ${info.n}: ${name}. ${esc(w.focus)}, about ${w.estMin} minutes.` };
  if (hour < 18) return { mood: 'ready', text: `${name} is waiting. ${w.estMin} minutes and it is done.` };
  return { mood: 'think', text: `Still time for ${name} today. ${w.estMin} minutes, then rest.` };
}
