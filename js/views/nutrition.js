// Nutrition tracker: daily log, water, food search, meal suggestions and targets.
import { S, saveTargets, saveFood, deleteFood, uid } from '../store.js';
import { todayKey, fmt, addDays } from '../dates.js';
import * as N from '../nutrition.js';
import { esc, icon, num, bar, toast, openSheet, formData, numOrNull, confirmSheet } from '../ui.js';
import { header, panel, note, seg } from './common.js';
import { decodePhoto, lookup, savedFood, validCode } from '../barcode.js';
import { rerender } from '../router.js';

let day = null;
const key = () => day || todayKey();

function itemRow(it) {
  return `<li><span class="fi-name">${esc(it.name)}<small>${it.grams ? `${num(it.grams)} g` : 'manual entry'}</small></span>
    <span class="fi-mac">${num(it.kcal)} kcal<small>P ${num(it.p)} · C ${num(it.c)} · F ${num(it.f)}</small></span>
    <button class="icon-btn" data-act="removeItem" data-id="${it.id}" aria-label="Remove ${esc(it.name)}">${icon('x')}</button></li>`;
}

function macroRow(label, v, t, unit) {
  return `<div class="macro"><div class="fuel-row"><span>${label}</span><span>${num(v)}${t ? ` / ${num(t)}` : ''} ${unit}</span></div>${bar(v, t || Math.max(v, 1), t && v > t * 1.08 && label !== 'Protein' ? 'over' : '')}</div>`;
}

function foodSheet(slot) {
  const k = key();
  let selected = null;
  const listHTML = (term = '') => {
    const t = term.trim().toLowerCase();
    const foods = N.allFoods().filter((f) => !t || f.name.toLowerCase().includes(t)).slice(0, 40);
    return foods.length ? foods.map((f) => `<li><button class="pick" data-act="choose" data-id="${f.id}"><span>${esc(f.name)}${f.builtin ? '' : ' <small>yours</small>'}</span><span class="muted small">${f.kcal} kcal · ${f.p} g protein /100 g</span></button></li>`).join('') : '<li class="muted">No food found. Add it as a custom food below.</li>';
  };
  openSheet({
    title: `Add to ${slot.toLowerCase()}`,
    size: 'wide',
    body: `<div class="tabs small" role="tablist"><button class="on" data-act="tab" data-t="search">Search</button><button data-act="tab" data-t="manual">Manual</button><button data-act="tab" data-t="custom">New food</button><button data-act="tab" data-t="scan">${icon('camera')} Scan barcode</button></div>
      <div data-pane="search"><input type="search" class="input" placeholder="Search: egg, quark, rice…" data-input="q" autofocus>
        <ul class="pick-list" id="food-list">${listHTML()}</ul>
        <form id="food-amount" data-submit="addFood" hidden class="stack"><p id="food-name" class="lead"></p>
          <label class="field"><span>Amount (g)</span><input type="number" name="grams" min="1" max="3000" step="1" inputmode="decimal" data-input="grams" required></label>
          <div id="food-serv"></div><p id="food-calc" class="calc"></p><button class="btn primary" type="submit">Add</button></form></div>
      <form data-pane="manual" hidden data-submit="addManual" class="stack">
        <label class="field"><span>Name</span><input name="name" required maxlength="80"></label>
        <div class="grid4"><label class="field"><span>kcal</span><input name="kcal" type="number" min="0" step="1" required></label><label class="field"><span>Protein g</span><input name="p" type="number" min="0" step="0.1" required></label><label class="field"><span>Carbs g</span><input name="c" type="number" min="0" step="0.1" value="0"></label><label class="field"><span>Fat g</span><input name="f" type="number" min="0" step="0.1" value="0"></label></div>
        <button class="btn primary" type="submit">Add</button></form>
      <div data-pane="scan" hidden class="stack">
        <p class="muted small">Photograph the barcode on the package. The photo is read on your phone and not uploaded; only the barcode number is sent to Open Food Facts, a free public food database, to look up the values.</p>
        <label class="btn primary file-btn">${icon('camera')} Photograph the barcode<input type="file" accept="image/*" capture="environment" data-change="scanPhoto"></label>
        <form data-submit="lookupCode" class="scan-code"><label class="field"><span>Or type the barcode number</span><input name="code" inputmode="numeric" autocomplete="off" pattern="[0-9 ]{8,17}" maxlength="17" required></label><button class="btn ghost" type="submit">Look up</button></form>
        <div id="scan-out" aria-live="polite"></div>
      </div>
      <form data-pane="custom" hidden data-submit="saveCustom" class="stack"><p class="muted small">Values per 100 g from the package label. Custom foods appear in search.</p>
        <input type="hidden" name="barcode" value="">
        <label class="field"><span>Name</span><input name="name" required maxlength="80"></label>
        <div class="grid4"><label class="field"><span>kcal</span><input name="kcal" type="number" min="0" step="1" required></label><label class="field"><span>Protein</span><input name="p" type="number" min="0" step="0.1" required></label><label class="field"><span>Carbs</span><input name="c" type="number" min="0" step="0.1" required></label><label class="field"><span>Fat</span><input name="f" type="number" min="0" step="0.1" required></label></div>
        <button class="btn primary" type="submit">Save food</button></form>`,
    actions: {
      tab(el, _, api) {
        api.el.querySelectorAll('[role=tablist] button').forEach((b) => b.classList.toggle('on', b === el));
        api.el.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== el.dataset.t; });
      },
      q(el, _, api) { api.el.querySelector('#food-list').innerHTML = listHTML(el.value); api.el.querySelector('#food-amount').hidden = true; },
      choose(el, _, api) {
        selected = N.foodById(el.dataset.id);
        const form = api.el.querySelector('#food-amount');
        form.hidden = false;
        api.el.querySelector('#food-name').textContent = selected.name;
        form.elements.grams.value = selected.serving?.g || 100;
        api.el.querySelector('#food-serv').innerHTML = selected.serving ? `<button type="button" class="chip" data-act="serv" data-g="${selected.serving.g}">${esc(selected.serving.label)} (${selected.serving.g} g)</button> <button type="button" class="chip" data-act="serv" data-g="${selected.serving.g * 2}">2 × ${esc(selected.serving.label.replace(/^1 /, ''))}</button>` : '';
        this.grams(form.elements.grams, null, api);
        form.elements.grams.focus();
      },
      serv(el, _, api) { const g = api.el.querySelector('#food-amount').elements.grams; g.value = el.dataset.g; this.grams(g, null, api); },
      grams(el, _, api) {
        if (!selected) return;
        const m = N.macros(selected, Number(el.value) || 0);
        api.el.querySelector('#food-calc').textContent = `${num(m.kcal)} kcal, ${num(m.p, 1)} g protein, ${num(m.c, 1)} g carbs, ${num(m.f, 1)} g fat`;
      },
      async addFood(form, _, api) {
        const g = Number(formData(form).grams);
        if (!selected || !g) return;
        const m = N.macros(selected, g);
        await N.addItem(k, { slot, name: selected.name, foodId: selected.id, grams: g, ...m });
        api.close(); toast(`${selected.name} added.`); rerender();
      },
      async addManual(form, _, api) {
        const d = formData(form);
        await N.addItem(k, { slot, name: d.name.trim(), kcal: Number(d.kcal) || 0, p: Number(d.p) || 0, c: Number(d.c) || 0, f: Number(d.f) || 0 });
        api.close(); toast('Added.'); rerender();
      },
      async scanPhoto(el, _, api) {
        const file = el.files?.[0];
        el.value = '';
        if (!file) return;
        const out = api.el.querySelector('#scan-out');
        out.innerHTML = '<p class="muted">Reading the barcode…</p>';
        let code = null;
        try { code = await decodePhoto(file); } catch (e) { out.innerHTML = note('caution', esc(e.message)); return; }
        if (!code) { out.innerHTML = note('caution', 'No barcode found in the photo. Hold the phone steady, let the barcode fill most of the picture and avoid glare. Or type the number below the bars.'); return; }
        api.el.querySelector('.scan-code input[name=code]').value = code;
        await this.lookupCode(api.el.querySelector('.scan-code'), null, api);
      },
      async lookupCode(form, _, api) {
        const code = String(formData(form).code || '').replace(/\D/g, '');
        const out = api.el.querySelector('#scan-out');
        if (!validCode(code)) { out.innerHTML = note('caution', 'That is not a valid product barcode. Check the digits.'); return; }
        const known = savedFood(code);
        if (known) { this.showFood(known, api); toast(`${known.name}: saved earlier.`); return; }
        out.innerHTML = `<p class="muted">Looking up ${esc(code)}…</p>`;
        const r = await lookup(code);
        if (r.error) { out.innerHTML = note('caution', esc(r.error)); return; }
        if (!r.found || !r.complete) {
          const f = r.food || {};
          const cf = api.el.querySelector('[data-pane=custom]');
          cf.elements.barcode.value = code;
          cf.elements.name.value = f.name || '';
          for (const k of ['kcal', 'p', 'c', 'f']) cf.elements[k].value = f[k] ?? '';
          api.el.querySelector('[data-t=custom]').click();
          cf.querySelector('p.muted').textContent = r.found ? 'Open Food Facts has this product but not all values. Fill in the missing ones from the label (per 100 g).' : 'This product is not in Open Food Facts yet. Enter the values from the label (per 100 g); it is saved with the barcode for next time.';
          return;
        }
        const f = r.food;
        out.innerHTML = `<div class="scan-card"><p class="lead">${esc(f.name)}</p><p>Per 100 g: ${f.kcal} kcal, ${f.p} g protein, ${f.c} g carbs, ${f.f} g fat${f.serving ? `. Serving ${f.serving.g} g` : ''}.</p>
          <p class="muted small">From Open Food Facts, barcode ${esc(code)}. Check it against the label.</p>
          <button class="btn primary" data-act="useScanned">Save and choose amount</button></div>`;
        api.scanned = f;
      },
      async useScanned(_, __, api) {
        const f = api.scanned;
        if (!f) return;
        const food = { id: `u_${uid()}`, name: f.name, kcal: f.kcal, p: f.p, c: f.c, f: f.f, barcode: f.barcode, serving: f.serving, group: 'custom', source: 'Open Food Facts' };
        await saveFood(food);
        this.showFood(food, api);
      },
      showFood(food, api) {
        api.el.querySelector('[data-t=search]').click();
        api.el.querySelector('#food-list').innerHTML = listHTML(food.name);
        this.choose({ dataset: { id: food.id } }, null, api);
      },
      async saveCustom(form, _, api) {
        const d = formData(form);
        await saveFood({ id: `u_${uid()}`, name: d.name.trim(), kcal: Number(d.kcal), p: Number(d.p), c: Number(d.c), f: Number(d.f), group: 'custom', ...(validCode(d.barcode) ? { barcode: d.barcode } : {}) });
        toast('Custom food saved.');
        api.el.querySelector('[data-t=search]').click();
        api.el.querySelector('#food-list').innerHTML = listHTML(d.name);
      },
    },
  });
}

function targetsPanel() {
  const t = S.targets;
  const c = N.computeTargets(t);
  const est = c.est;
  const auto = t.mode === 'auto';
  return panel('Targets', `<form data-submit="saveTargets" class="stack">
    ${seg('mode', [['auto', 'Calculated'], ['manual', 'Manual']], t.mode, 'tmode')}
    ${auto ? `
      ${est ? `<p class="muted small">Estimated maintenance ${num(est.tdee)} kcal (resting ${num(est.bmr)} kcal × activity ${S.profile.activity}), at ${num(c.weight, 1)} kg.</p>` : note('caution', 'Add your age and sex in <a href="#/profile">Profile</a> to calculate the calorie target. Protein and fat are already set from your weight.')}
      <div class="field"><span>Fat-loss pace</span>${seg('deficit', [['0', 'Maintain'], ['0.1', 'Gentle −10%'], ['0.15', 'Moderate −15%'], ['0.2', 'Firm −20%']], String(t.deficit ?? 0.15))}</div>
      <label class="field"><span>Protein per kg bodyweight</span><select name="proteinPerKg">${[1.6, 1.8, 2.0, 2.2].map((v) => `<option${v === t.proteinPerKg ? ' selected' : ''}>${v.toFixed(1)}</option>`).join('')}</select></label>
      <p class="muted small">The deficit is capped at 20%: larger deficits cost muscle, which is your first priority.</p>`
    : `<div class="grid4">
        <label class="field"><span>kcal</span><input name="kcal" type="number" min="1200" max="6000" step="10" value="${t.kcal ?? ''}" data-input="kcalWarn"></label>
        <label class="field"><span>Protein g</span><input name="protein" type="number" min="50" max="400" value="${t.protein ?? ''}"></label>
        <label class="field"><span>Carbs g</span><input name="carbs" type="number" min="0" max="900" value="${t.carbs ?? ''}"></label>
        <label class="field"><span>Fat g</span><input name="fat" type="number" min="20" max="300" value="${t.fat ?? ''}"></label></div>
      <p id="kcal-warn" class="note caution"${N.manualWarning(t.kcal) ? '' : ' hidden'}>${esc(N.manualWarning(t.kcal) || '')}</p>`}
    <label class="field"><span>Water target (ml)</span><input name="water" type="number" min="1000" max="8000" step="250" value="${t.water}"></label>
    <button class="btn primary" type="submit">Save targets</button></form>`);
}

export default {
  id: 'nutrition',
  render() {
    const k = key();
    const today = todayKey();
    const d = N.getDay(k);
    const tot = N.dayTotals(k);
    const t = N.targets();
    const review = N.weeklyReview(today);
    const st = N.nutritionStreak(7, today);
    const slots = N.MEAL_SLOTS.map((slot) => {
      const items = d.items.filter((i) => i.slot === slot);
      const kcal = items.reduce((a, i) => a + i.kcal, 0);
      return `<section class="meal"><div class="meal-head"><h3>${slot}</h3><span class="muted">${items.length ? `${num(kcal)} kcal` : ''}</span><button class="btn ghost sm" data-act="add" data-slot="${slot}">${icon('plus')} Add</button></div>
        ${items.length ? `<ul class="food-items">${items.map(itemRow).join('')}</ul>` : ''}</section>`;
    }).join('');
    return `<div class="screen">
      ${header('Nutrition', { sub: 'Enough protein and energy to build muscle, with a moderate deficit to lose fat.' })}
      <div class="day-nav"><button class="icon-btn" data-act="prevDay" aria-label="Previous day">${icon('left')}</button><h2>${k === today ? 'Today' : fmt.day(k)}</h2><button class="icon-btn" data-act="nextDay" aria-label="Next day"${k >= today ? ' disabled' : ''}>${icon('right')}</button></div>
      ${panel('', `${macroRow('Protein', tot.p, t.protein, 'g')}${macroRow('Energy', tot.kcal, t.kcal, 'kcal')}${macroRow('Carbohydrates', tot.c, t.carbs, 'g')}${macroRow('Fat', tot.f, t.fat, 'g')}
        ${t.protein ? `<p class="muted small">${tot.p >= t.protein ? 'Protein target reached.' : `${num(t.protein - tot.p)} g protein to go.`}${t.kcal ? ` ${tot.kcal <= t.kcal ? `${num(t.kcal - tot.kcal)} kcal left.` : `${num(tot.kcal - t.kcal)} kcal over.`}` : ''}</p>` : ''}`, { cls: 'macros' })}
      ${panel('Water', `<div class="water"><div class="water-num"><strong>${num(tot.water / 1000, 2)}</strong> / ${num(t.water / 1000, 1)} L</div>${bar(tot.water, t.water, 'water')}
        <div class="btn-row"><button class="btn ghost sm" data-act="water" data-ml="250">+250 ml</button><button class="btn ghost sm" data-act="water" data-ml="500">+500 ml</button><button class="btn ghost sm" data-act="water" data-ml="750">+750 ml</button><button class="btn link sm" data-act="undoWater">Undo</button></div></div>`)}
      ${panel('Meals', slots)}
      ${panel('Meal suggestions', `<ul class="meal-sugg">${N.MEALS.map((m) => { const mt = N.mealTotals(m); return `<li><div><strong>${esc(m.name)}</strong><small>${m.slot}. ${m.items.map(([id, g]) => `${esc(N.foodById(id).name.toLowerCase())} ${g} g`).join(', ')}.${m.note ? ` ${esc(m.note)}` : ''}</small></div>
        <div class="ms-mac">${num(mt.kcal)} kcal<small>${num(mt.p)} g protein</small></div><button class="btn ghost sm" data-act="addMeal" data-id="${m.id}">${icon('plus')} Add</button></li>`; }).join('')}</ul>
        <p class="muted small">Values are averages per 100 g; check package labels for exact numbers.</p>`)}
      ${panel('Weekly review', `<p>${esc(review.ready ? review.advice : review.text)}</p>${review.ready ? `<p class="muted small">7-day average ${num(review.current, 1)} kg, previous week ${num(review.previous, 1)} kg.</p>` : ''}
        ${review.ready && review.delta && S.targets.mode === 'auto' ? `<button class="btn ghost sm" data-act="applyDelta" data-d="${review.delta}">Apply ${review.delta > 0 ? '+' : ''}${review.delta} kcal</button>` : ''}
        <p class="muted small">Last 7 days: ${st.logged} days logged, protein target on ${st.protein}.</p>`)}
      ${targetsPanel()}
    </div>`;
  },
  actions: {
    prevDay() { day = addDays(key(), -1); rerender(); },
    nextDay() { const n = addDays(key(), 1); day = n >= todayKey() ? null : n; rerender(); },
    add(el) { foodSheet(el.dataset.slot); },
    async removeItem(el) { await N.removeItem(key(), el.dataset.id); rerender(); },
    async water(el) { await N.addWater(key(), Number(el.dataset.ml)); rerender(); },
    async undoWater() { if (!(await N.undoWater(key()))) toast('Nothing to undo.'); rerender(); },
    async addMeal(el) {
      const m = N.MEALS.find((x) => x.id === el.dataset.id);
      for (const [id, g] of m.items) {
        const f = N.foodById(id);
        await N.addItem(key(), { slot: m.slot, name: f.name, foodId: id, grams: g, ...N.macros(f, g), meal: m.name });
      }
      toast(`${m.name} added to ${m.slot.toLowerCase()}.`);
      rerender();
    },
    async tmode(el) { await saveTargets({ ...S.targets, mode: el.value, ...(el.value === 'manual' ? (() => { const t = N.targets(); return { kcal: t.kcal ?? S.targets.kcal, protein: t.protein, carbs: t.carbs ?? S.targets.carbs, fat: t.fat }; })() : {}) }); rerender(); },
    kcalWarn(el) { const w = N.manualWarning(Number(el.value)); const p = document.getElementById('kcal-warn'); p.hidden = !w; p.textContent = w || ''; },
    async saveTargets(form) {
      const d = formData(form);
      const t = { ...S.targets, water: Number(d.water) || S.targets.water };
      if (S.targets.mode === 'auto') {
        if (d.deficit != null && d.deficit !== '') t.deficit = Math.min(N.MAX_DEFICIT, Number(d.deficit));
        t.proteinPerKg = Number(d.proteinPerKg) || t.proteinPerKg;
      }
      else { t.kcal = numOrNull(d.kcal); t.protein = numOrNull(d.protein); t.carbs = numOrNull(d.carbs); t.fat = numOrNull(d.fat); }
      await saveTargets(t);
      toast('Targets saved.');
      rerender();
    },
    async applyDelta(el) {
      const delta = Number(el.dataset.d);
      const c = N.computeTargets();
      if (!c.est) return;
      const newDef = Math.min(N.MAX_DEFICIT, Math.max(0, 1 - (c.kcal + delta) / c.est.tdee));
      await saveTargets({ ...S.targets, deficit: Math.round(newDef * 1000) / 1000 });
      toast('Calorie target adjusted.');
      rerender();
    },
  },
};
