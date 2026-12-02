/* Shroom Buddies: quicker food & drink logging, and "Food & how you feel".
   Loaded after the other modules. Type what you had (or several, with commas) and it's
   added and ticked in one go. Step back to earlier days with the arrows.
   The insights card compares days with and without each food against your check-ins. */
'use strict';

ui.foodDay = null;        // null = today
ui.foodWhen = 'same';     // 'same' day or 'next' day
ui.foodAll = false;       // show every food in the insights, not just the top few

const FOOD_QUICK = ['💧 Water', '☕ Coffee', '🍵 Tea', '🥬 Vegetables', '🍎 Fruit', '🐟 Oily fish', '🥜 Nuts & seeds',
  '🥣 Porridge', '🍞 Bread & pasta', '🍬 Sugary snacks', '🍔 Takeaway', '🍺 Alcohol', '🥤 Fizzy drinks', '⚡ Energy drink'];
const foodNorm = s => { const n = String(s).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim(); return n || String(s).toLowerCase().trim(); };
const foodDay = () => { const k = ui.foodDay || today(); return k > today() ? today() : k; };
const foodDayLabel = k => k === today() ? 'Today' : k === addDays(today(), -1) ? 'Yesterday' : niceDate(k);
const fMean = a => a.reduce((s, v) => s + v, 0) / a.length;

// how often each food has been ticked lately, so the usual ones come first
function foodUse() {
  const use = {};
  for (let i = 0; i < 60; i++) for (const id of S.foodLog[addDays(today(), -i)] || []) use[id] = (use[id] || 0) + 1;
  return use;
}

function logFoods(names, k) {
  const set = new Set(S.foodLog[k] || []);
  let added = 0;
  for (const raw of names) {
    const name = raw.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!name) continue;
    let f = S.foods.find(x => foodNorm(x.name) === foodNorm(name));
    if (!f) { f = { id: uid(), name, freq: { type: 'daily', days: [], every: 2, start: today() }, time: '' }; S.foods.push(f); }
    if (!set.has(f.id)) { set.add(f.id); added++; }
  }
  S.foodLog[k] = [...set]; save('foods'); save('foodLog');
  return added;
}

/* ----- The food part of the Food & Supplements page ----- */
function foodSection() {
  const k = foodDay(), logged = new Set(S.foodLog[k] || []), use = foodUse();
  const items = [...S.foods].sort((a, b) => (logged.has(b.id) - logged.has(a.id)) || ((use[b.id] || 0) - (use[a.id] || 0)));
  const have = new Set(S.foods.map(f => foodNorm(f.name)));
  const quick = S.foods.length >= 14 ? [] : FOOD_QUICK.filter(q => !have.has(foodNorm(q))).slice(0, 8);
  return `<div class="group-title"><span>🥗 Food & drink</span></div>
    <div class="food-day"><button class="ghost small" data-do="foodDayStep" data-v="-1" aria-label="Day before">‹</button>
      <b>${foodDayLabel(k)}</b>${logged.size ? `<span class="muted small-text">${plural(logged.size, 'item')}</span>` : ''}
      <button class="ghost small" data-do="foodDayStep" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div>
    <div class="row food-add"><input id="foodQuick" placeholder="What did you eat or drink?" list="foodNames" autocomplete="off" enterkeyhint="done" maxlength="200">
      <button class="fit" data-do="foodQuickAdd">＋ Add</button></div>
    <datalist id="foodNames">${[...new Set([...S.foods.map(f => f.name), ...FOOD_QUICK])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <p class="muted small-text food-tip">Add a few at once with commas, e.g. <i>porridge, coffee, banana</i>.</p>
    ${items.length ? `<div class="toggles food-chips">${items.map(i => `<button class="${logged.has(i.id) ? 'on' : ''}" data-do="toggleLog" data-log="foodLog" data-id="${i.id}" data-day="${k}">${logged.has(i.id) ? '✓ ' : ''}${esc(i.name)}</button>`).join('')}</div>
      <p class="muted small-text">Tap to tick what you've had. Tap again to untick.</p>` : ''}
    ${quick.length ? `<div class="label-small">Quick add</div><div class="toggles food-quick">${quick.map(q => `<button class="ghost" data-do="foodQuickPick" data-name="${esc(q)}">＋ ${esc(q)}</button>`).join('')}</div>` : ''}`;
}

/* ----- Food & how you feel ----- */
function foodInsights() {
  const range = 30, next = ui.foodWhen === 'next';
  const days = Array.from({ length: range }, (_, i) => addDays(today(), i - range + 1))
    .filter(k => (S.foodLog[k] || []).length && (!next || k < today()));        // only days with food logged
  const ms = [...shownMeasures(), ...S.tracked.filter(isExtra)];
  const rows = [];
  for (const f of S.foods) {
    const cells = ms.map(m => {
      const scored = days.map(k => ({ k, v: dayAvg(next ? addDays(k, 1) : k, m) })).filter(x => x.v);
      const yes = scored.filter(x => S.foodLog[x.k].includes(f.id)).map(x => x.v), no = scored.filter(x => !S.foodLog[x.k].includes(f.id)).map(x => x.v);
      if (yes.length < 2 || no.length < 2) return null;
      const diff = fMean(yes) - fMean(no);
      return { m, diff, good: defOf(m).low ? -diff : diff, n: yes.length };
    }).filter(Boolean);
    if (cells.length) rows.push({ f, cells, n: Math.max(...cells.map(c => c.n)), size: Math.max(...cells.map(c => Math.abs(c.diff))) });
  }
  rows.sort((a, b) => b.size - a.size);

  const cellHTML = c => { const M = defOf(c.m), cls = c.good > .05 ? 'up' : c.good < -.05 ? 'down' : '';
    return `<span class="fi-cell ${cls}">${M.icon} ${esc(M.label)} <b>${c.diff > 0 ? '+' : ''}${c.diff.toFixed(1)}</b>${c.diff > .05 ? ' ↑' : c.diff < -.05 ? ' ↓' : ''}</span>`; };
  const best = rows.map(r => ({ r, c: r.cells.reduce((a, b) => b.good > a.good ? b : a) })).filter(x => x.c.good >= .3).sort((a, b) => b.c.good - a.c.good)[0];
  const worst = rows.map(r => ({ r, c: r.cells.reduce((a, b) => b.good < a.good ? b : a) })).filter(x => x.c.good <= -.3).sort((a, b) => a.c.good - b.c.good)[0];
  const sumLine = (x, icon, text) => x ? `<div class="fi-sum">${icon} ${text}: <b>${esc(x.r.f.name)}</b> (${defOf(x.c.m).icon} ${esc(defOf(x.c.m).label)} ${x.c.diff > 0 ? '+' : ''}${x.c.diff.toFixed(1)}${next ? ' the next day' : ''})</div>` : '';
  const shown = ui.foodAll ? rows : rows.slice(0, 5);

  return `<div class="card food-insights"><h2>🔗 Food & how you feel</h2>
    <p class="muted small-text">How your check-ins compare on days you had each thing versus days you didn't, over the last 30 days. Only days you logged food count. It shows patterns, not proof.</p>
    <div class="tabs"><button class="${next ? '' : 'on'}" data-do="foodWhen" data-v="same">Same day</button><button class="${next ? 'on' : ''}" data-do="foodWhen" data-v="next">Next day</button></div>
    ${rows.length ? `${sumLine(best, '🌟', 'Seems to suit you')}${sumLine(worst, '⚠️', 'Worth keeping an eye on')}
      ${shown.map(r => `<div class="fi-row"><div class="fi-name">${esc(r.f.name)} <span class="muted small-text">· ${plural(r.n, 'day')}</span></div>
        <div class="fi-cells">${r.cells.map(cellHTML).join('')}</div></div>`).join('')}
      ${rows.length > 5 ? `<button class="ghost small wide mt" data-do="foodAllToggle">${ui.foodAll ? 'Show fewer' : `Show all ${rows.length}`}</button>` : ''}
      <p class="muted small-text mt"><span class="up">Green</span> means you felt better on those days, <span class="down">red</span> means worse. For things like stress, lower is better, so the colours swap.</p>`
    : `<p class="muted">Tick what you eat and drink and check in for a week or so. Once each food has a few days with it and a few without, you'll see here how it lines up with your ${shownMeasures().map(m => defOf(m).label.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>`}
    ${S.tracked.includes('productivity') ? '' : '<button class="ghost small wide mt" data-do="trackToggle" data-k="productivity">＋ Also track 💼 Productivity</button>'}</div>`;
}

const nourishViewBeforeFood = views.nourish;
views.nourish = () => {
  const h = nourishViewBeforeFood();
  if (ui.editList === 'nourish') return h;
  const re = /<div class="group-title"><span>🥗 Food today<\/span><\/div>\s*(<div class="toggles">[\s\S]*?<\/div>|<div class="empty">No food types yet\.<\/div>)/;
  return (re.test(h) ? h.replace(re, () => foodSection()) : h) + foodInsights();
};

Object.assign(actions, {
  foodQuickAdd: (d, el) => {
    const inp = $('#foodQuick'), names = (inp ? inp.value : '').split(/[,\n;]+/).filter(s => s.trim());
    if (!names.length) { toast('Type what you ate or drank first.'); if (inp) inp.focus(); return true; }
    const k = foodDay(), added = logFoods(names, k);
    if (inp) inp.value = '';
    if (added) { sparkleFrom(el, 10, 50); buzz(); }
    toast(added ? `🥗 ${plural(added, 'item')} ticked for ${foodDayLabel(k).toLowerCase() === 'today' ? 'today' : foodDayLabel(k)}` : 'Already ticked');
    if (k === today()) maybeCelebrate();
  },
  foodQuickPick: (d, el) => {
    const k = foodDay();
    logFoods([d.name], k); sparkleFrom(el, 8, 40); buzz();
    if (k === today()) maybeCelebrate();
  },
  foodDayStep: d => { const k = addDays(foodDay(), +d.v); ui.foodDay = k >= today() ? null : k; },
  foodWhen: d => { ui.foodWhen = d.v; },
  foodAllToggle: () => { ui.foodAll = !ui.foodAll; },
});

// Enter in the box adds straight away
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target || e.target.id !== 'foodQuick') return;
  e.preventDefault();
  const btn = document.querySelector('[data-do="foodQuickAdd"]');
  if (btn) btn.click();
});

document.head.insertAdjacentHTML('beforeend', `<style>
  .food-day { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 2px 0 8px; }
  .food-day b { min-width: 7.5em; text-align: center; }
  .food-day button[disabled] { opacity: .3; }
  .food-add { gap: 8px; }
  .food-add input { flex: 1; min-width: 0; margin: 0; }
  .food-tip { margin: 6px 0 10px; }
  .food-chips button.on { font-weight: 700; }
  .food-quick button { font-size: .82rem; }
  .food-insights .tabs { margin: 8px 0 10px; }
  .fi-sum { margin: 6px 0; font-size: .92rem; }
  .fi-row { padding: 10px 0; border-top: 1px solid var(--line-soft); }
  .fi-name { font-weight: 700; color: var(--gold-hi); margin-bottom: 6px; }
  .fi-cells { display: flex; flex-wrap: wrap; gap: 6px; }
  .fi-cell { font-size: .8rem; padding: 3px 9px; border-radius: 99px; background: rgba(255, 255, 255, .06); border: 1px solid var(--line-soft); }
  .fi-cell.up { color: #a7f0a7; border-color: rgba(167, 240, 167, .35); }
  .fi-cell.down { color: #ff9f9f; border-color: rgba(255, 159, 159, .35); }
</style>`);
