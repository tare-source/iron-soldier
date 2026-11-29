// Recovery: daily check-in scoring and recovery-week suggestions.
import { S, saveRecovery } from './store.js';
import { todayKey, addDays } from './dates.js';
import { activePain } from './program.js';

/** 0–6 score from sleep, energy and soreness. */
export function readiness(rec) {
  if (!rec || (rec.sleep == null && rec.energy == null && rec.soreness == null)) return null;
  let score = 0;
  const sleep = Number(rec.sleep);
  if (!Number.isNaN(sleep) && rec.sleep != null) score += sleep >= 7.5 ? 2 : sleep >= 6 ? 1 : 0; else score += 1;
  if (rec.energy != null) score += rec.energy >= 4 ? 2 : rec.energy === 3 ? 1 : 0; else score += 1;
  if (rec.soreness != null) score += rec.soreness <= 2 ? 2 : rec.soreness === 3 ? 1 : 0; else score += 1;
  const level = score >= 5 ? 'ready' : score >= 3 ? 'moderate' : 'low';
  const label = { ready: 'Ready', moderate: 'Moderate', low: 'Low' }[level];
  const advice = {
    ready: 'Train as planned.',
    moderate: 'Train as planned, and stop each set one or two reps before failure.',
    low: 'Reduce volume today: one set fewer per exercise. If you also feel unwell, take a rest day.',
  }[level];
  return { score, level, label, advice };
}

export const todayRecovery = () => S.recovery[todayKey()] || null;

export async function checkIn(key, patch) {
  const rec = { ...(S.recovery[key] || { date: key }), ...patch, date: key, updatedAt: Date.now() };
  await saveRecovery(rec);
  return rec;
}

export function deloadSuggestion(today = todayKey()) {
  const recent = [];
  for (let i = 0; i < 7; i++) {
    const r = readiness(S.recovery[addDays(today, -i)]);
    if (r) recent.push(r);
  }
  const lows = recent.filter((r) => r.level === 'low').length;
  const ratings = S.workouts.filter((w) => w.rating && w.date <= today).slice(-4).map((w) => w.rating);
  const lowRatings = ratings.length >= 3 && ratings.reduce((a, b) => a + b, 0) / ratings.length <= 2;
  if (lows >= 3) return `Low readiness on ${lows} of your last ${recent.length} check-ins.`;
  if (lowRatings) return 'Your last workouts were rated as very hard.';
  return null;
}

export function recoveryTrend(days = 28, today = todayKey()) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const k = addDays(today, -i);
    const r = S.recovery[k];
    out.push({ key: k, sleep: r?.sleep ?? null, energy: r?.energy ?? null, soreness: r?.soreness ?? null });
  }
  return out;
}

export const PAIN_KINDS = [
  ['muscle', 'Muscle soreness or tightness'],
  ['dull', 'Dull ache'],
  ['sharp', 'Sharp or stabbing'],
  ['joint', 'In the joint itself'],
  ['numb', 'Numbness, tingling or radiating'],
];

/** Guidance after a pain report. Never encourages training through pain. */
export function painAdvice(p) {
  if (p.kind === 'numb' || p.severity >= 7) {
    return { level: 'stop', title: 'Stop training today', text: 'Stop the session. Numbness, tingling, radiating pain or severe pain needs a medical check before you train this area again. If you have chest pain, shortness of breath or dizziness, call emergency services (112).' };
  }
  if (p.kind === 'sharp' || p.kind === 'joint' || p.severity >= 4) {
    return { level: 'stop', title: 'Stop this exercise', text: 'Stop the exercise now and skip everything that loads this area for today. Do not push through sharp or joint pain. If it is still there in a few days or gets worse, see a doctor or physiotherapist.' };
  }
  return { level: 'caution', title: 'Train with caution', text: 'Mild muscle soreness is normal after training. Use an easier variation or reduce the range for exercises that hurt, and stop immediately if the pain sharpens.' };
}

export const hasActivePain = () => activePain().length > 0;
