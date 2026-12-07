/* Shroom Buddies: Habits. Log other things (tobacco, alcohol, weed and so on) with an amount, and
   see them as lines on the graph and in how they connect with how you feel.
   They live on the 📈 Graph page only (never on Home). Add, rename, change the unit, or delete any of them.
   Loaded after push-v1.js. */
'use strict';

const HABIT_DEFAULTS = [
  ['Tobacco', '🚬', 'cigarettes'], ['Alcohol', '🍷', 'drinks'], ['Weed', '🌿', 'joints'], ['Cocaine', '❄️', 'g'],
  ['MDMA', '💎', 'mg'], ['2C-B', '🔮', 'mg'], ['Sugary foods', '🍬', 'portions'], ['Fatty foods', '🍟', 'portions'],
];
const HABIT_IDEAS = [
  ['Vape', '💨', 'puffs'], ['Caffeine', '☕', 'cups'], ['Energy drinks', '🥤', 'cans'], ['Ketamine', '🔸', 'mg'],
  ['LSD', '🌈', 'µg'], ['Nitrous', '🎈', 'balloons'], ['Poppers', '🧪', 'sniffs'], ['Fast food', '🍔', 'meals'], ['Late nights', '🌙', 'hours'],
];
const HABIT_COLOURS = ['#ff6b6b', '#ff9f43', '#feca57', '#1dd1a1', '#54a0ff', '#a29bfe', '#ff9ff3', '#c8d6e5', '#fd79a8', '#55efc4'];

const habitStep = unit => /^(mg|µg|ug)/i.test(unit) ? 10 : /^g\b/i.test(unit) ? 0.1 : 1;
const mkHabit = ([name, icon, unit], i) => ({ id: 'hb' + i + uid().slice(-4), name, icon, unit, step: habitStep(unit) });

S.habits = store.get('habits', null) || HABIT_DEFAULTS.map(mkHabit);
S.habitLog = store.get('habitLog', {});            // {'YYYY-MM-DD': {habitId: amount}}
KEYS.push('habits', 'habitLog');
if (!store.get('habits', null)) save('habits');

ui.habitDay = null;     // the day being logged (null = today)
ui.habitEdit = false;

const hDay = () => ui.habitDay || today();
const hAmt = (k, id) => +((S.habitLog[k] || {})[id]) || 0;
const hNum = n => String(+(+n).toFixed(2));
const hSet = (k, id, v) => {
  v = Math.max(0, Math.min(99999, Math.round((+v || 0) * 100) / 100));
  const day = S.habitLog[k] = S.habitLog[k] || {};
  if (v > 0) day[id] = v; else delete day[id];
  if (!Object.keys(day).length) delete S.habitLog[k];
  save('habitLog');
};
const hColour = h => HABIT_COLOURS[Math.max(0, S.habits.indexOf(h)) % HABIT_COLOURS.length];
const hShown = () => S.habits.filter(h => ui.graph.show['h:' + h.id]);

/* ---------- the Habits section on the Graph page ---------- */
function habitRow(h, k) {
  const a = hAmt(k, h.id);
  return `<div class="hb-row ${a ? 'has' : ''}">
    <span class="hb-name">${esc(h.icon || '📌')} ${esc(h.name)}</span>
    <span class="hb-ctl">
      <button class="hb-btn" data-do="habitStep" data-id="${h.id}" data-v="-1" ${a ? '' : 'disabled'} aria-label="Less ${esc(h.name)}">−</button>
      <input class="hb-amt" type="text" inputmode="decimal" value="${a ? hNum(a) : ''}" placeholder="0" data-change="habitAmt" data-id="${h.id}" aria-label="${esc(h.name)} amount">
      <span class="hb-unit">${esc(h.unit || '')}</span>
      <button class="hb-btn" data-do="habitStep" data-id="${h.id}" data-v="1" aria-label="More ${esc(h.name)}">+</button>
    </span></div>`;
}

function habitEditRows() {
  const have = new Set(S.habits.map(h => h.name.toLowerCase()));
  const ideas = HABIT_IDEAS.filter(([n]) => !have.has(n.toLowerCase()));
  return `${S.habits.map(h => `<div class="hb-edit">
      <input class="hb-ic" maxlength="4" value="${esc(h.icon || '')}" placeholder="📌" data-change="habitEdit" data-f="icon" data-id="${h.id}" aria-label="Emoji">
      <input class="hb-nm" maxlength="24" value="${esc(h.name)}" data-change="habitEdit" data-f="name" data-id="${h.id}" aria-label="Name">
      <input class="hb-un" maxlength="12" value="${esc(h.unit || '')}" placeholder="unit" data-change="habitEdit" data-f="unit" data-id="${h.id}" aria-label="Unit">
      <button class="ghost small" data-do="habitDelete" data-id="${h.id}" aria-label="Delete ${esc(h.name)}">🗑️</button></div>`).join('')}
    <div class="sec">＋ Add a habit</div>
    <div class="hb-edit"><input id="hbNewIc" class="hb-ic" maxlength="4" placeholder="📌" aria-label="Emoji (optional)"><input id="hbNewNm" class="hb-nm" maxlength="24" placeholder="Name" aria-label="Name"><input id="hbNewUn" class="hb-un" maxlength="12" placeholder="unit" aria-label="Unit, for example cups, g, mg"><button class="small" data-do="habitAdd">Add</button></div>
    ${ideas.length ? `<div class="toggles">${ideas.map(([n, i, u]) => `<button data-do="habitIdea" data-n="${esc(n)}" data-i="${esc(i)}" data-u="${esc(u)}">${i} ${esc(n)}</button>`).join('')}</div>` : ''}
    <p class="muted small-text mt">The unit is whatever you like to count in: cigarettes, drinks, g, mg, cups.</p>`;
}

function habitConnect() {
  const D = graphData(ui.graph.range), mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const cell = c => c === null ? '<span class="muted">–</span>' : `<span class="${c > .05 ? 'up' : c < -.05 ? 'down' : ''}">${c > 0 ? '+' : ''}${c.toFixed(1)} ${c > .05 ? '↑' : c < -.05 ? '↓' : ''}</span>`;
  const rows = S.habits.map(h => {
    const cells = Object.keys(SERIES).map(m => {
      const days = D.filter(x => x[m]), yes = days.filter(x => hAmt(x.k, h.id) > 0).map(x => x[m]), no = days.filter(x => !(hAmt(x.k, h.id) > 0)).map(x => x[m]);
      return yes.length < 2 || no.length < 2 ? null : mean(yes) - mean(no);
    });
    return cells.every(c => c === null) ? '' : `<div class="trow"><span>${esc(h.icon || '📌')} ${esc(h.name)}</span>${cells.map(cell).join('')}</div>`;
  }).join('');
  if (!rows) return '<p class="muted small-text mt">Keep logging. Once there are a few days with and without a habit, you will see how it connects with how you feel here. It shows patterns, not proof.</p>';
  return `<div class="sec">🔗 How they connect</div>
    <div class="ttable"><div class="trow head"><span></span>${Object.values(SERIES).map(M => `<span title="${M.label}">${M.icon}</span>`).join('')}</div>${rows}</div>
    <p class="muted small-text">Compares days you logged it with days you didn't. <span class="up">+1.0 ↑</span> means you felt a point higher on those days. It shows patterns, not proof.</p>`;
}

function habitsHTML() {
  const k = hDay(), isToday = k === today();
  return `<div class="sec">🧾 Habits</div>
    <div class="inner habit-card">
      <p class="muted small-text">Log other things so you can see how they connect with how you feel. They are only shown here, never on Home, and you can add them to the graph with ✏️ Lines.</p>
      <div class="hb-day"><button class="ghost small" data-do="habitDayGo" data-v="-1" aria-label="Previous day">‹</button>
        <b>${isToday ? 'Today' : niceDate(k)}</b>
        <button class="ghost small" data-do="habitDayGo" data-v="1" ${isToday ? 'disabled' : ''} aria-label="Next day">›</button></div>
      ${ui.habitEdit ? habitEditRows() : (S.habits.length ? S.habits.map(h => habitRow(h, k)).join('') : '<div class="empty">No habits yet. Tap Change habits to add some.</div>')}
      <button class="ghost wide mt" data-do="habitEditToggle">${ui.habitEdit ? '✓ Done changing' : '✎ Change habits'}</button>
      ${ui.habitEdit ? '' : habitConnect()}
      <p class="muted small-text mt">⚠️ Mixing substances with mushrooms can carry extra risks. Check the Guides before combining anything. This is for your own awareness and is not medical advice.</p>
    </div>`;
}

/* ---------- the graph: habit lines, drawn on their own scale ---------- */
const graphBodyBeforeHabits = graphBody;
graphBody = function () {
  let html = graphBodyBeforeHabits();
  const G = ui.graph, n = G.range, { W, H, left, right, top, bottom } = GRAPH_GEO, cw = (W - left - right) / n;
  const X = i => left + (i + .5) * cw, base = H - bottom, span = H - top - bottom;
  const days = Array.from({ length: n }, (_, i) => addDays(today(), i - n + 1));
  let g = '', legend = '';
  for (const h of hShown()) {
    const amts = days.map(k => hAmt(k, h.id)), max = Math.max(...amts);
    if (!max) continue;
    const c = hColour(h), Y = a => base - span * (a / max);
    g += `<path class="gline hb-line" pointer-events="none" stroke="${c}" style="stroke-dasharray:5 3" d="${amts.map((a, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(a).toFixed(1)}`).join('')}"/>`
      + amts.map((a, i) => a ? `<circle pointer-events="none" cx="${X(i).toFixed(1)}" cy="${Y(a).toFixed(1)}" r="${n > 30 ? 2.2 : 3.4}" fill="${c}" stroke="#081226" stroke-width="1"/>` : '').join('');
    legend += `<span><i style="background:${c}"></i>${esc(h.icon || '')} ${esc(h.name)} (most: ${hNum(max)} ${esc(h.unit || '')})</span>`;
  }
  html = html.replace('</svg>', g + '</svg>');
  if (legend) {
    html = html.replace(/(<div class="legend">[\s\S]*?)(<\/div>\s*<p class="muted small-text">✨ Overall)/, `$1${legend}$2`);
    html = html.replace('Tap ✏️ Lines to add or remove lines.</p>', 'Tap ✏️ Lines to add or remove lines.</p><p class="muted small-text">Dashed habit lines use their own scale: the top is your highest day in this period.</p>');
  }
  // the chosen day: show what was logged
  if (G.day) {
    const logged = S.habits.filter(h => hAmt(G.day, h.id) > 0).map(h => `${esc(h.icon || '')} ${esc(h.name)} ${hNum(hAmt(G.day, h.id))} ${esc(h.unit || '')}`);
    if (logged.length) html = html.replace('<button class="ghost small mt" data-do="openDay"', `<div class="muted small-text mt">🧾 ${logged.join(' · ')}</div><button class="ghost small mt" data-do="openDay"`);
  }
  // the Habits section, above "Best time of day"
  return html.replace('<div class="sec">🕐 Best time of day</div>', habitsHTML() + '<div class="sec">🕐 Best time of day</div>');
};

/* ---------- ✏️ Lines: a Habits section, and chips in the button ---------- */
const graphLinesHTMLBeforeHabits = graphLinesHTML;
graphLinesHTML = function () {
  const h = graphLinesHTMLBeforeHabits();
  if (!S.habits.length) return h;
  const rows = S.habits.map(x => `<button class="pick ${ui.graph.show['h:' + x.id] ? 'on' : ''}" data-do="graphLine" data-k="h:${x.id}"><span><i class="ln-dot" style="background:${hColour(x)}"></i>${esc(x.icon || '')} ${esc(x.name)}</span><b>${ui.graph.show['h:' + x.id] ? '✓' : '＋'}</b></button>`).join('');
  return h.replace('<button class="wide mt" data-do="closePopup">', `<div class="sec">🧾 Habits</div><div class="pick-list">${rows}</div><p class="muted small-text">Habit lines use their own scale and are drawn dashed. Log them in the Habits section lower down this page.</p><button class="wide mt" data-do="closePopup">`);
};
const linesButtonBeforeHabits = linesButton;
linesButton = function () {
  let h = linesButtonBeforeHabits();
  const chips = hShown().map(x => `<em><i class="ln-dot" style="background:${hColour(x)}"></i>${esc(x.icon || '')} ${esc(x.name)}</em>`).join('');
  if (!chips) return h;
  return h.replace('<em>No lines</em>', '').replace('</span><b>✏️ Lines</b>', chips + '</span><b>✏️ Lines</b>');
};

/* ---------- actions ---------- */
const graphDayBeforeHabits = actions.graphDay;
actions.graphDay = (d, el) => { const r = graphDayBeforeHabits(d, el); ui.habitDay = ui.graph.day || null; return r; };

Object.assign(actions, {
  habitDayGo: d => { const k = addDays(hDay(), +d.v); ui.habitDay = k >= today() ? null : k; },
  habitEditToggle: () => { ui.habitEdit = !ui.habitEdit; },
  habitStep: d => {
    const h = S.habits.find(x => x.id === d.id); if (!h) return;
    const k = hDay(), a = hAmt(k, h.id), s = h.step || habitStep(h.unit);
    hSet(k, h.id, +d.v > 0 ? a + s : a - s);
  },
  habitAdd: () => {
    const name = ($('#hbNewNm').value || '').trim().slice(0, 24); if (!name) return toast('Type a name first');
    if (S.habits.some(h => h.name.toLowerCase() === name.toLowerCase())) return toast('You already have that one');
    const unit = ($('#hbNewUn').value || '').trim().slice(0, 12), icon = ($('#hbNewIc').value || '').trim() || '📌';
    S.habits.push({ id: 'hb' + uid(), name, icon, unit, step: habitStep(unit) }); save('habits'); toast(`${icon} ${name} added`);
  },
  habitIdea: d => {
    if (S.habits.some(h => h.name.toLowerCase() === d.n.toLowerCase())) return;
    S.habits.push({ id: 'hb' + uid(), name: d.n, icon: d.i, unit: d.u, step: habitStep(d.u) }); save('habits'); toast(`${d.i} ${d.n} added`);
  },
  habitDelete: d => {
    const h = S.habits.find(x => x.id === d.id); if (!h) return;
    const logs = {}; for (const k of Object.keys(S.habitLog)) if (S.habitLog[k][h.id]) logs[k] = S.habitLog[k][h.id];
    const wasShown = ui.graph.show['h:' + h.id];
    removeWithUndo(S.habits, h.id, `${h.name} removed`, () => save('habits'));
    for (const k of Object.keys(logs)) hSet(k, h.id, 0);
    delete ui.graph.show['h:' + h.id]; S.prefs.graphShow = { ...ui.graph.show }; save('prefs');
    const undo = $('#toastBtn');   // restore the amounts too if Undo is tapped
    const once = () => { for (const k of Object.keys(logs)) hSet(k, h.id, logs[k]); if (wasShown) { ui.graph.show['h:' + h.id] = true; S.prefs.graphShow = { ...ui.graph.show }; save('prefs'); } undo.removeEventListener('click', once); };
    undo.addEventListener('click', once); setTimeout(() => undo.removeEventListener('click', once), 5200);
  },
});

Object.assign(changes, {
  habitAmt: (d, el) => { hSet(hDay(), d.id, parseFloat(String(el.value).replace(',', '.'))); },
  habitEdit: (d, el) => {
    const h = S.habits.find(x => x.id === d.id); if (!h) return true;
    const v = el.value.trim();
    if (d.f === 'name') { if (!v) { el.value = h.name; return true; } h.name = v.slice(0, 24); }
    else if (d.f === 'unit') { h.unit = v.slice(0, 12); h.step = habitStep(h.unit); }
    else h.icon = v || '📌';
    save('habits'); return true;
  },
});

document.head.insertAdjacentHTML('beforeend', `<style>
  .habit-card { padding-bottom: 12px; }
  .hb-day { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0; }
  .hb-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 2px; border-bottom: 1px solid var(--line-soft, rgba(255,255,255,.1)); }
  .hb-row.has .hb-name { color: var(--gold-hi, #f4cf6e); font-weight: 700; }
  .hb-name { min-width: 0; flex: 1; font-size: .92rem; }
  .hb-ctl { display: flex; align-items: center; gap: 5px; flex: 0 0 auto; }
  .hb-btn { width: 34px; height: 34px; padding: 0; border-radius: 12px; font-size: 1.2rem; line-height: 1; }
  .hb-btn:disabled { opacity: .35; }
  .hb-amt { width: 58px; margin: 0; padding: 7px 4px; text-align: center; font-weight: 700; }
  .hb-unit { min-width: 52px; font-size: .74rem; color: var(--muted, #b9c3dd); }
  .hb-edit { display: flex; gap: 6px; align-items: center; margin: 6px 0; }
  .hb-edit input { margin: 0; min-width: 0; padding: 8px 8px; }
  .hb-ic { flex: 0 0 46px; text-align: center; }
  .hb-nm { flex: 1; }
  .hb-un { flex: 0 0 76px; }
  .hb-edit button { flex: 0 0 auto; }
  .hb-line { stroke-width: 1.6; fill: none; opacity: .95; }
</style>`);
