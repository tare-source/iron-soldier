// Nutrition: food database, targets and weekly adjustments.
import { S, saveNutritionDay, uid } from './store.js';
import { todayKey, addDays } from './dates.js';

// Approximate average values per 100 g. Packaging values take priority.
const F = (id, name, kcal, p, c, f, serving = null, group = 'other') => ({ id, name, kcal, p, c, f, serving, group, builtin: true });
export const FOODS = [
  F('egg', 'Egg, whole', 143, 12.6, 0.7, 9.5, { g: 60, label: '1 egg' }, 'protein'),
  F('egg_white', 'Egg white', 52, 10.9, 0.7, 0.2, { g: 33, label: '1 egg white' }, 'protein'),
  F('chicken_raw', 'Chicken breast, raw', 120, 22.5, 0, 2.6, { g: 150, label: '1 fillet' }, 'protein'),
  F('chicken_cooked', 'Chicken breast, cooked', 165, 31, 0, 3.6, null, 'protein'),
  F('turkey_raw', 'Turkey breast, raw', 114, 23.7, 0, 1.5, null, 'protein'),
  F('beef_5', 'Beef mince 5% fat, raw', 137, 21.4, 0, 5, null, 'protein'),
  F('beef_20', 'Beef mince 20% fat, raw', 254, 17.2, 0, 20, null, 'protein'),
  F('beef_steak', 'Lean beef steak, raw', 140, 22, 0, 5.5, null, 'protein'),
  F('salmon', 'Salmon, raw', 208, 20.4, 0, 13.4, { g: 125, label: '1 fillet' }, 'protein'),
  F('cod', 'Cod, raw', 82, 17.8, 0, 0.7, { g: 125, label: '1 fillet' }, 'protein'),
  F('tuna_can', 'Tuna in water, drained', 116, 25.5, 0, 0.8, { g: 130, label: '1 tin drained' }, 'protein'),
  F('sardines', 'Sardines in oil, drained', 208, 24.6, 0, 11.5, { g: 90, label: '1 tin drained' }, 'protein'),
  F('magerquark', 'Quark, low-fat (Magerquark)', 67, 12, 4, 0.2, { g: 250, label: '1 tub' }, 'dairy'),
  F('quark20', 'Quark 20%', 106, 11.7, 3.2, 5.1, { g: 250, label: '1 tub' }, 'dairy'),
  F('greek0', 'Greek yogurt 0%, strained', 57, 10.2, 3.6, 0.4, { g: 170, label: '1 pot' }, 'dairy'),
  F('greek2', 'Greek yogurt 2%', 73, 10, 3.9, 2, { g: 170, label: '1 pot' }, 'dairy'),
  F('greek10', 'Greek-style yogurt 10%', 120, 4, 4, 10, { g: 150, label: '1 pot' }, 'dairy'),
  F('skyr', 'Skyr', 63, 11, 4, 0.2, { g: 150, label: '1 pot' }, 'dairy'),
  F('cottage', 'Cottage cheese', 98, 11.1, 3.4, 4.3, { g: 200, label: '1 tub' }, 'dairy'),
  F('milk15', 'Milk 1.5%', 47, 3.4, 4.8, 1.5, { g: 250, label: '1 glass' }, 'dairy'),
  F('milk35', 'Milk 3.5%', 64, 3.3, 4.7, 3.5, { g: 250, label: '1 glass' }, 'dairy'),
  F('gouda', 'Gouda cheese', 356, 25, 2.2, 27.4, { g: 30, label: '1 slice' }, 'dairy'),
  F('feta', 'Feta', 264, 14.2, 4.1, 21.3, null, 'dairy'),
  F('oats', 'Rolled oats', 379, 13.2, 67.7, 6.5, { g: 60, label: '1 bowl' }, 'carbs'),
  F('rice_dry', 'Rice, white, dry', 360, 6.6, 79.3, 0.6, { g: 75, label: '1 portion dry' }, 'carbs'),
  F('rice_cooked', 'Rice, white, cooked', 130, 2.7, 28.2, 0.3, null, 'carbs'),
  F('potato', 'Potatoes, boiled', 87, 1.9, 20.1, 0.1, null, 'carbs'),
  F('sweet_potato', 'Sweet potato, raw', 86, 1.6, 20.1, 0.1, null, 'carbs'),
  F('pasta_dry', 'Pasta, dry', 371, 13, 75, 1.5, { g: 90, label: '1 portion dry' }, 'carbs'),
  F('bread_wg', 'Wholegrain bread', 247, 13, 41, 3.4, { g: 50, label: '1 slice' }, 'carbs'),
  F('lentils', 'Lentils, cooked', 116, 9, 20.1, 0.4, null, 'carbs'),
  F('beans', 'Kidney beans, cooked', 127, 8.7, 22.8, 0.5, null, 'carbs'),
  F('chickpeas', 'Chickpeas, cooked', 164, 8.9, 27.4, 2.6, null, 'carbs'),
  F('broccoli', 'Broccoli', 34, 2.8, 6.6, 0.4, null, 'veg'),
  F('mixed_veg', 'Mixed vegetables, frozen', 60, 3, 12, 0.2, null, 'veg'),
  F('carrot', 'Carrots', 41, 0.9, 9.6, 0.2, null, 'veg'),
  F('spinach', 'Spinach', 23, 2.9, 3.6, 0.4, null, 'veg'),
  F('tomato', 'Tomatoes', 18, 0.9, 3.9, 0.2, null, 'veg'),
  F('cucumber', 'Cucumber', 15, 0.7, 3.6, 0.1, null, 'veg'),
  F('pepper', 'Bell pepper', 31, 1, 6, 0.3, null, 'veg'),
  F('onion', 'Onion', 40, 1.1, 9.3, 0.1, null, 'veg'),
  F('banana', 'Banana', 89, 1.1, 22.8, 0.3, { g: 120, label: '1 banana' }, 'fruit'),
  F('apple', 'Apple', 52, 0.3, 13.8, 0.2, { g: 180, label: '1 apple' }, 'fruit'),
  F('blueberries', 'Blueberries', 57, 0.7, 14.5, 0.3, null, 'fruit'),
  F('olive_oil', 'Olive oil', 884, 0, 0, 100, { g: 10, label: '1 tbsp' }, 'fats'),
  F('butter', 'Butter', 717, 0.9, 0.1, 81, { g: 10, label: '1 tsp' }, 'fats'),
  F('peanut_butter', 'Peanut butter', 590, 24, 20, 50, { g: 16, label: '1 tbsp' }, 'fats'),
  F('nuts', 'Mixed nuts', 607, 20, 21, 54, { g: 30, label: '1 handful' }, 'fats'),
  F('honey', 'Honey', 304, 0.3, 82, 0, { g: 10, label: '1 tsp' }, 'other'),
  F('whey', 'Whey protein powder', 380, 75, 8, 5, { g: 30, label: '1 scoop' }, 'protein'),
];

export const allFoods = () => [...FOODS, ...S.foods];
export const foodById = (id) => allFoods().find((f) => f.id === id);

export function macros(food, grams) {
  const k = grams / 100;
  return { kcal: food.kcal * k, p: food.p * k, c: food.c * k, f: food.f * k };
}

const M = (id, name, slot, items, note) => ({ id, name, slot, items, note });
export const MEALS = [
  M('oats_quark', 'Oats and quark power bowl', 'Breakfast', [['oats', 80], ['magerquark', 250], ['banana', 120], ['blueberries', 80]], 'Mix the quark with a splash of milk or water.'),
  M('eggs_potatoes', 'Eggs, potatoes and peppers', 'Breakfast', [['egg', 180], ['potato', 300], ['pepper', 100], ['olive_oil', 5]], 'Pan-fry the boiled potatoes, add the eggs.'),
  M('omelette_bread', 'Omelette with wholegrain bread', 'Breakfast', [['egg', 180], ['egg_white', 100], ['spinach', 50], ['tomato', 100], ['bread_wg', 80]], null),
  M('chicken_rice', 'Chicken, rice and broccoli', 'Lunch', [['chicken_raw', 200], ['rice_dry', 90], ['broccoli', 200], ['olive_oil', 10]], 'Cook a double batch for tomorrow.'),
  M('beef_potato', 'Beef and potato skillet', 'Lunch', [['beef_5', 200], ['potato', 350], ['onion', 50], ['pepper', 100], ['olive_oil', 5]], null),
  M('tuna_bowl', 'Tuna rice bowl', 'Lunch', [['tuna_can', 130], ['rice_dry', 80], ['cucumber', 100], ['tomato', 100], ['olive_oil', 5]], null),
  M('salmon_potato', 'Salmon, potatoes and spinach', 'Dinner', [['salmon', 150], ['potato', 300], ['spinach', 100]], null),
  M('cod_rice', 'Cod with rice and vegetables', 'Dinner', [['cod', 250], ['rice_dry', 80], ['mixed_veg', 250], ['olive_oil', 10]], null),
  M('lentil_beef', 'Beef and lentil stew', 'Dinner', [['beef_5', 150], ['lentils', 200], ['carrot', 100], ['onion', 50], ['potato', 200]], 'Freezes well in portions.'),
  M('chicken_tray', 'Chicken and potato tray bake', 'Dinner', [['chicken_raw', 200], ['potato', 300], ['carrot', 100], ['olive_oil', 10]], null),
  M('greek_oats', 'Greek yogurt with oats and honey', 'Snack', [['greek2', 250], ['oats', 40], ['honey', 10]], null),
  M('quark_berries', 'Quark with berries', 'Snack', [['magerquark', 300], ['blueberries', 100]], 'A slow-digesting protein before bed.'),
  M('cottage_bread', 'Cottage cheese on wholegrain bread', 'Snack', [['cottage', 200], ['bread_wg', 100], ['tomato', 100]], null),
];

export function mealTotals(meal) {
  return meal.items.reduce((acc, [id, g]) => {
    const f = foodById(id);
    if (!f) return acc;
    const m = macros(f, g);
    return { kcal: acc.kcal + m.kcal, p: acc.p + m.p, c: acc.c + m.c, f: acc.f + m.f };
  }, { kcal: 0, p: 0, c: 0, f: 0 });
}

export const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export function getDay(key) {
  return S.nutrition[key] || { date: key, items: [], water: 0 };
}

export function dayTotals(key) {
  const d = getDay(key);
  const t = d.items.reduce((a, it) => ({ kcal: a.kcal + it.kcal, p: a.p + it.p, c: a.c + it.c, f: a.f + it.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  return { ...t, water: d.water || 0 };
}

export async function addItem(key, item) {
  const d = structuredClone(getDay(key));
  d.items.push({ id: uid(), at: Date.now(), ...item });
  await saveNutritionDay(d);
}

export async function removeItem(key, id) {
  const d = structuredClone(getDay(key));
  d.items = d.items.filter((x) => x.id !== id);
  await saveNutritionDay(d);
}

export async function addWater(key, ml) {
  const d = structuredClone(getDay(key));
  d.water = Math.max(0, (d.water || 0) + ml);
  d.waterLog = [...(d.waterLog || []), ml].slice(-50);
  await saveNutritionDay(d);
}

export async function undoWater(key) {
  const d = structuredClone(getDay(key));
  const last = (d.waterLog || []).pop();
  if (last == null) return false;
  d.water = Math.max(0, (d.water || 0) - last);
  await saveNutritionDay(d);
  return true;
}

// ---------- targets ----------
export function latestWeight() {
  const w = [...S.measurements].reverse().find((m) => m.weight);
  return w ? w.weight : S.profile.startWeight;
}

/** Mifflin-St Jeor estimate. Needs age and sex; returns null without them. */
export function estimateMaintenance(p = S.profile, weight = latestWeight()) {
  if (!p.age || !p.sex || !weight || !p.height) return null;
  const bmr = 10 * weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  return { bmr: Math.round(bmr), tdee: Math.round(bmr * (p.activity || 1.55)) };
}

export const MAX_DEFICIT = 0.2;

export function computeTargets(t = S.targets, p = S.profile) {
  const weight = latestWeight();
  const est = estimateMaintenance(p, weight);
  const protein = Math.round((t.proteinPerKg || 1.8) * weight / 5) * 5;
  const fat = Math.round((t.fatPerKg || 0.8) * weight / 5) * 5;
  if (!est) return { ...t, protein: t.mode === 'auto' ? protein : t.protein, fat: t.mode === 'auto' ? fat : t.fat, est: null, weight };
  const deficit = Math.min(MAX_DEFICIT, Math.max(0, t.deficit ?? 0.15));
  const kcal = Math.round((est.tdee * (1 - deficit)) / 10) * 10;
  const carbs = Math.max(100, Math.round((kcal - protein * 4 - fat * 9) / 4 / 5) * 5);
  return { ...t, kcal, protein, fat, carbs, est, weight, deficit };
}

/** Active targets: computed in auto mode, as entered in manual mode. */
export function targets() {
  const t = S.targets;
  if (t.mode === 'auto') {
    const c = computeTargets(t);
    return { kcal: c.est ? c.kcal : null, protein: c.protein, carbs: c.est ? c.carbs : null, fat: c.fat, water: t.water, auto: true, needsProfile: !c.est, est: c.est };
  }
  return { kcal: t.kcal, protein: t.protein, carbs: t.carbs, fat: t.fat, water: t.water, auto: false, est: estimateMaintenance() };
}

export function manualWarning(kcal) {
  const est = estimateMaintenance();
  if (!est || !kcal) return null;
  if (kcal < est.bmr) return `That is below your estimated resting energy use (${est.bmr} kcal). It would cost muscle; the app will not recommend it.`;
  if (kcal < est.tdee * (1 - 0.25)) return `That is a deficit of more than 25% from your estimated maintenance of ${est.tdee} kcal. A smaller deficit protects muscle.`;
  return null;
}

/** Weekly review: compare 7-day average weight with the previous 7 days. */
export function weeklyReview(today = todayKey()) {
  const avg = (from, to) => {
    const xs = S.measurements.filter((m) => m.weight && m.date > from && m.date <= to).map((m) => m.weight);
    return xs.length >= 2 ? { v: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length } : null;
  };
  const a = avg(addDays(today, -7), today);
  const b = avg(addDays(today, -14), addDays(today, -7));
  if (!a || !b) return { ready: false, text: 'Weigh in at least twice a week for two weeks to get an adjustment based on your trend.' };
  const rate = a.v - b.v;
  const w = a.v;
  const t = targets();
  let advice = null, delta = 0;
  if (rate < -0.01 * w) { advice = `You lost ${Math.abs(rate).toFixed(1)} kg this week, faster than 1% of bodyweight. Add about 150 kcal to protect muscle.`; delta = 150; }
  else if (rate > 0.3) { advice = `Your average rose by ${rate.toFixed(1)} kg. Reduce by about 150 kcal, keeping protein the same.`; delta = -150; }
  else if (rate > -0.1) {
    const deficit = S.targets.deficit ?? 0.15;
    if (t.auto && deficit >= MAX_DEFICIT) advice = 'Weight is flat but the deficit is already at the 20% limit. Keep calories and add daily walking instead.';
    else { advice = 'Weight is flat this week. If it stays flat next week too and your waist has not changed, reduce by about 100 kcal.'; delta = 0; }
  } else advice = `You lost ${Math.abs(rate).toFixed(1)} kg this week: on target for steady fat loss while keeping muscle. Keep everything as it is.`;
  return { ready: true, rate, current: a.v, previous: b.v, advice, delta };
}

export function nutritionStreak(days = 7, today = todayKey()) {
  const t = targets();
  let logged = 0, protein = 0;
  for (let i = 0; i < days; i++) {
    const k = addDays(today, -i);
    const d = S.nutrition[k];
    if (d && d.items.length) {
      logged++;
      if (t.protein && dayTotals(k).p >= t.protein * 0.9) protein++;
    }
  }
  return { logged, protein, days };
}

/** Foods you logged most recently (newest first, one entry per food), for one-tap logging. */
export function recentFoods(limit = 8, today = todayKey()) {
  const seen = new Set();
  const out = [];
  const keys = Object.keys(S.nutrition).filter((k) => k <= today).sort().reverse();
  for (const k of keys) {
    const items = [...(S.nutrition[k].items || [])].sort((a, b) => (b.at || 0) - (a.at || 0));
    for (const it of items) {
      const id = it.foodId || `name:${it.name}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, foodId: it.foodId || null, name: it.name, grams: it.grams || null, kcal: it.kcal, p: it.p, c: it.c, f: it.f });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/** The meal slot that fits the time of day. */
export function slotNow(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  return h < 10.5 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 21 ? 'Dinner' : 'Snack';
}
