/* Shroom Buddies: extras (loaded after stories-v1.js)
   - More things to track (stress, sleep quality, productivity…), each with its own times of day
   - Focus: morning and afternoon only
   - Graph: one "Lines" button to add or remove lines (nothing crowded by default)
   - ⭐ Star Day for exceptional days (on the check-in panel, the graph and Home)
   - 💡 Suggestions for practices, intentions, supplements and food
   - 📝 How to journal */
'use strict';

/* ================= Things to track ================= */
// slots: which times of day it's checked. low: lower is better (shown as a hint only).
const EXTRA_MEASURES = {
  stress:       { label: 'Stress',             icon: '😣', colour: '#ff8f8f', slots: ['am', 'pm', 'eve'], low: true },
  sleep:        { label: 'Sleep quality',      icon: '🛌', colour: '#8fb8ff', slots: ['eve'], names: { eve: ['🌙', 'Night'] } },
  productivity: { label: 'Productivity',       icon: '💼', colour: '#ffb86b', slots: ['am', 'pm'] },
  anxiety:      { label: 'Anxiety',            icon: '😰', colour: '#d18cff', slots: ['am', 'pm', 'eve'], low: true },
  calm:         { label: 'Calm',               icon: '🕊️', colour: '#9fe7c9', slots: ['am', 'pm', 'eve'] },
  connection:   { label: 'Connection',         icon: '🤝', colour: '#ffcf9e', slots: ['eve'] },
  gratitude:    { label: 'Gratitude',          icon: '🙏', colour: '#f7e08a', slots: ['eve'] },
  motivation:   { label: 'Motivation',         icon: '🔥', colour: '#ff9f5a', slots: ['am', 'pm'] },
  creativity:   { label: 'Creativity',         icon: '🎨', colour: '#ff9ed2', slots: ['pm', 'eve'] },
  kindness:     { label: 'Kindness to myself', icon: '💛', colour: '#ffe066', slots: ['eve'] },
  pain:         { label: 'Physical pain',      icon: '🩹', colour: '#e8a0a0', slots: ['am', 'eve'], low: true },
  appetite:     { label: 'Appetite',           icon: '🍽️', colour: '#c9e58f', slots: ['pm'] },
  social:       { label: 'Social battery',     icon: '🔋', colour: '#7fe0b0', slots: ['pm', 'eve'] },
  optimism:     { label: 'Optimism',           icon: '🌅', colour: '#ffd59e', slots: ['am', 'eve'] },
  presence:     { label: 'Presence',           icon: '🧘', colour: '#a8d8ff', slots: ['pm', 'eve'] },
};
const DAY_ONLY = { focus: ['am', 'pm'], energy: ['am', 'pm'] };   // Focus and Energy: no evening
// Your own things to track: [{k, label, icon, slots}]
const MY_COLOURS = ['#f6a6ff', '#9ad0ff', '#ffd27f', '#a6f0c6', '#ffb3a7', '#c8b6ff', '#ffe9a3', '#8ee6e6'];
S.myMeasures = store.get('myMeasures', []);
const addMyMeasure = (x, n) => { EXTRA_MEASURES[x.k] = { label: x.label, icon: x.icon || '⭐', colour: MY_COLOURS[n % MY_COLOURS.length], slots: x.slots, mine: true }; };
S.myMeasures.forEach(addMyMeasure);
ui.newMeasure = { slots: ['am', 'pm', 'eve'] };

S.tracked = store.get('tracked', []);   // keys from EXTRA_MEASURES the person chose to track
S.stars = store.get('stars', {});       // {'YYYY-MM-DD': true} Star Days
KEYS.push('tracked', 'stars', 'myMeasures');
if (S.prefs.graphShow) Object.assign(ui.graph.show, S.prefs.graphShow);

const isExtra = m => !!EXTRA_MEASURES[m];
// Mood and Energy are always on Home; Focus only once it's added from "Track something new"
const focusOn = () => S.tracked.includes('focus');
const shownMeasures = () => Object.keys(MEASURES).filter(m => m !== 'focus' || focusOn());
const slotsOf = m => DAY_ONLY[m] ? DAY_ONLY[m] : isExtra(m) ? EXTRA_MEASURES[m].slots : PERIODS.map(p => p[0]);
const defOf = m => EXTRA_MEASURES[m] || MEASURES[m];
dayAvg = function (k, m) { const v = slotsOf(m).map(p => checkin(k, p)[m]).filter(Boolean); return v.length ? v.reduce((a, b) => a + b) / v.length : 0; };
const periodInfo = (m, p) => { const base = PERIODS.find(x => x[0] === p); const n = isExtra(m) && EXTRA_MEASURES[m].names && EXTRA_MEASURES[m].names[p]; return n ? [p, n[0], n[1]] : base; };
// the time of day to show now: the current one if it's tracked, otherwise the latest earlier one
function slotNow(m) {
  const order = ['am', 'pm', 'eve'], now = periodNow(), slots = slotsOf(m);
  if (slots.includes(now)) return now;
  const earlier = slots.filter(s => order.indexOf(s) < order.indexOf(now));
  return earlier.length ? earlier[earlier.length - 1] : slots[0];
}

/* ----- Home tiles ----- */
function extraTile(m) {
  const M = defOf(m), k = today(), now = slotNow(m), P = periodInfo(m, now), v = checkin(k, now)[m];
  return `<button class="tile" data-do="openSheet" data-sheet="measure" data-m="${m}" data-day="${k}">
    <span class="tile-icon">${M.icon}</span>
    <span class="tile-main"><span class="tile-label">${M.label}</span><span class="tile-sub">${P[1]} ${P[2]}</span></span>
    <span class="tile-val ${v ? '' : 'empty'}">${v ? showValue(m, v) : 'Tap to add'}</span>
    <span class="pips">${slotsOf(m).map(p => `<i class="${checkin(k, p)[m] ? 'on' : ''} ${p === now ? 'now' : ''}"></i>`).join('')}</span></button>`;
}
const measureTileBeforeExtras = measureTile;
measureTile = function (m) { if (m === 'focus' && !focusOn()) return ''; return DAY_ONLY[m] || isExtra(m) ? extraTile(m) : measureTileBeforeExtras(m); };

const homeViewBeforeExtras = views.home;
views.home = () => {
  let html = homeViewBeforeExtras();
  const starCount = Object.keys(S.stars).filter(d => S.stars[d]).length;
  if (starCount) html = html.replace('<span class="chip">🍄', `<span class="chip star-chip">⭐ ${plural(starCount, 'Star Day')}</span><span class="chip">🍄`);
  if (S.stars[today()]) html = html.replace('<h2>How are you today?</h2>', `<h2>How are you today?</h2><div class="star-day on star-home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg><span><b>Star Day</b><small>Today is an exceptional day ✨</small></span></div>`);
  const extras = S.tracked.filter(isExtra).map(extraTile).join('');
  return html.replace('<button class="tile week"', `${extras}<button class="ghost wide track-add" data-do="trackPicker">＋ Track something new</button><button class="tile week"`);
};

/* ----- The check-in panel ----- */
function starButton(k) {
  const on = !!S.stars[k];
  return `<button class="star-day ${on ? 'on' : ''}" data-do="starDay" data-day="${k}" aria-pressed="${on}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>
    <span><b>${on ? 'A Star Day!' : 'Star Day'}</b><small>${on ? 'Tap again to undo' : 'For an exceptional day'}</small></span></button>`;
}
const otherMeasureButtons = (m, k) => [...shownMeasures(), ...S.tracked.filter(isExtra)].filter(x => x !== m)
  .map(x => `<button class="ghost" data-do="openSheet" data-sheet="measure" data-m="${x}" data-day="${k}">${defOf(x).icon} ${defOf(x).label}</button>`).join('');

function measureBody(m, k) {
  const M = defOf(m), now = k === today() ? periodNow() : '', labels = [1, 2, 3, 4, 5];
  return `${starButton(k)}<div class="stepper day-step"><button class="ghost small" data-do="measureDay" data-step="-1" aria-label="Day before">‹</button>
      <h2>${k === today() ? 'Today' : niceDate(k)}</h2>
      <button class="ghost small" data-do="measureDay" data-step="1" aria-label="Day after" ${k >= today() ? 'disabled' : ''}>›</button></div>
    ${slotsOf(m).map(p => { const [, icon, name] = periodInfo(m, p); return `<div class="checkin ${p === now ? 'now' : ''}"><div class="when">${icon} ${name}${p === now ? ' <small class="muted">(now)</small>' : ''}</div>
      ${scaleButtons([1, 2, 3, 4, 5], labels, checkin(k, p)[m], `data-do="checkin" data-day="${k}" data-when="${p}" data-field="${m}"`)}</div>`; }).join('')}
    <p class="muted small-text center">1 = very low · 5 = very high${M.low ? ' (lower is better)' : ''}. Tap again to clear.</p>
    <div class="row mt measure-others">${otherMeasureButtons(m, k)}</div>
    <button class="wide mt" data-do="closeSheet">Done</button>`;
}
const measureSheetBeforeExtras = sheets.measure;
sheets.measure = s => {
  if (DAY_ONLY[s.m] || isExtra(s.m)) { const M = defOf(s.m); return { title: `${M.icon} ${M.label}`, body: measureBody(s.m, s.day) }; }
  const out = measureSheetBeforeExtras(s);   // mood: add the star and the extra measures
  if (!focusOn()) out.body = out.body.replace(/<button class="ghost" data-do="openSheet" data-sheet="measure" data-m="focus"[^>]*>[\s\S]*?<\/button>/, '');
  out.body = starButton(s.day) + out.body.replace('<div class="row mt">', `<div class="row mt measure-others">${S.tracked.filter(isExtra).map(x => `<button class="ghost" data-do="openSheet" data-sheet="measure" data-m="${x}" data-day="${s.day}">${defOf(x).icon} ${defOf(x).label}</button>`).join('')}`);
  return out;
};

/* ----- Choose what to track ----- */
function trackPickerHTML() {
  return `<p class="muted">Choose what you'd like to check in on. Each one appears on Home, and you can add it to the graph on the 📈 Graph page.</p>
    <div class="pick-list">${[['focus', { ...MEASURES.focus, slots: DAY_ONLY.focus }], ...Object.entries(EXTRA_MEASURES)].map(([k, M]) => { const on = S.tracked.includes(k);
      return `<button class="pick ${on ? 'on' : ''}" data-do="trackToggle" data-k="${k}"><span>${M.icon} ${M.label}</span>
        <small>${M.slots.map(p => periodInfo(k, p)[2]).join(', ')}</small><b>${on ? '✓' : '＋'}</b></button>${M.mine ? `<button class="ghost small my-del" data-do="myMeasureDel" data-k="${k}" aria-label="Delete ${esc(M.label)}">🗑️</button>` : ''}`; }).join('')}</div>
    <p class="muted small-text">Tap again to stop tracking. Anything you've already entered is kept.</p>
    <div class="my-measure"><div class="sec">✨ Create your own</div>
      <div class="row"><input id="nmIcon" class="nm-icon" maxlength="4" placeholder="⭐" aria-label="Emoji (optional)"><input id="nmName" maxlength="28" placeholder="e.g. Patience, Confidence, Hope" aria-label="Name"></div>
      <div class="muted small-text">When would you like to check in?</div>
      <div class="row nm-slots">${PERIODS.map(([p, i, n]) => `<button class="pick ${ui.newMeasure.slots.includes(p) ? 'on' : ''}" data-do="myMeasureSlot" data-p="${p}"><span>${i} ${n}</span></button>`).join('')}</div>
      <button class="wide" data-do="myMeasureAdd">＋ Add and track it</button></div>
    <button class="wide mt" data-do="closePopup">Done</button>`;
}

/* ================= Graph: one Lines button ================= */
const GRAPH_GEO = { W: 360, H: 230, left: 20, right: 6, top: 12, bottom: 40 };
const baseLines = () => [...Object.keys(SERIES).filter(m => m !== 'focus' || focusOn()).map(m => [m, SERIES[m].icon, SERIES[m].label]), ['practices', '🧘', 'Practices'], ['shrooms', '🍄', 'Mushroom days']];
const extraLines = () => S.tracked.filter(isExtra).map(m => [m, EXTRA_MEASURES[m].icon, EXTRA_MEASURES[m].label]);
function linesButton() {
  const on = [...baseLines(), ...extraLines()].filter(([k]) => ui.graph.show[k]);
  return `<button class="ghost wide lines-btn" data-do="graphLines"><span class="lines-on">${on.length ? on.map(([, i, l]) => `<em>${i} ${l}</em>`).join('') : '<em>No lines</em>'}</span><b>✏️ Lines</b></button>`;
}
function graphLinesHTML() {
  const row = ([k, i, l]) => `<button class="pick ${ui.graph.show[k] ? 'on' : ''}" data-do="graphLine" data-k="${k}"><span>${i} ${l}</span><b>${ui.graph.show[k] ? '✓' : '＋'}</b></button>`;
  const ex = extraLines();
  return `<p class="muted">Choose what's shown on the graph. Keep it simple: you can change it any time.</p>
    <div class="pick-list">${baseLines().map(row).join('')}</div>
    ${ex.length ? `<div class="sec">Things you track</div><div class="pick-list">${ex.map(row).join('')}</div>` : ''}
    <button class="ghost wide mt" data-do="trackPicker">＋ Track something new</button>
    <button class="wide mt" data-do="closePopup">Done</button>`;
}
function starPath(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`); }
  return `M${pts.join('L')}Z`;
}

const graphBodyBeforeExtras = graphBody;
graphBody = function () {
  let html = graphBodyBeforeExtras();
  const G = ui.graph, n = G.range, { W, H, left, right, top, bottom } = GRAPH_GEO, cw = (W - left - right) / n;
  const X = i => left + (i + .5) * cw, Y = v => top + (H - top - bottom) * (1 - (v - 1) / 4);
  const days = Array.from({ length: n }, (_, i) => addDays(today(), i - n + 1)), base = graphData(n);
  const shown = S.tracked.filter(m => isExtra(m) && G.show[m]);
  let g = '';
  for (const m of shown) {
    const M = EXTRA_MEASURES[m], pts = days.map((k, i) => [i, dayAvg(k, m)]).filter(p => p[1]);
    if (!pts.length) continue;
    g += `<path class="gline" pointer-events="none" stroke="${M.colour}" d="${pts.map(([i, v], j) => `${j ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}"/>`
      + pts.map(([i, v]) => `<circle pointer-events="none" cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${n > 30 ? 1.8 : 2.8}" fill="${M.colour}"/>`).join('');
  }
  // ⭐ Star Days, at the peak of that day
  days.forEach((k, i) => {
    if (!S.stars[k]) return;
    const vals = [...['overall', 'mood', 'energy', 'focus'].filter(m => G.show[m]).map(m => base[i][m]), ...shown.map(m => dayAvg(k, m))].filter(Boolean);
    const r = Math.min(9, Math.max(5, cw * .7)), cy = Math.max(r + 1, Y(vals.length ? Math.max(...vals) : 5) - r - 3);
    g += `<path class="gstar" pointer-events="none" d="${starPath(X(i), cy, r)}"/>`;
  });
  html = html.replace('</svg>', g + '</svg>');
  html = html.replace(/<div class="toggles center-row">[\s\S]*?<\/div>/, linesButton());
  const legendExtra = shown.map(m => `<span><i style="background:${EXTRA_MEASURES[m].colour}"></i>${EXTRA_MEASURES[m].label}</span>`).join('')
    + (days.some(k => S.stars[k]) ? '<span>⭐ Star Day</span>' : '');
  html = html.replace(/(<div class="legend">[\s\S]*?)(<\/div>\s*<p class="muted small-text">✨ Overall)/, `$1${legendExtra}$2`);
  html = html.replace('Tap the buttons above to add the separate lines.', 'Tap ✏️ Lines to add or remove lines.');
  // the chosen day: star, and the extra things tracked
  if (G.day) {
    if (S.stars[G.day]) html = html.replace(`<b>${niceDate(G.day)}</b>`, `<b>⭐ ${niceDate(G.day)}</b>`);
    if (!focusOn()) html = html.replace(/<div class="mini-line"><span>🎯 Focus<\/span>[\s\S]*?<\/div>/, '');
    // Focus and Energy: drop the evening slot from their rows
    for (const m of Object.keys(DAY_ONLY)) html = html.replace(new RegExp(`(<div class="mini-line"><span>${MEASURES[m].icon} ${MEASURES[m].label}<\\/span>(?:<span>[\\s\\S]*?<\\/span>){2})<span>[^<]*(?:<small>[^<]*<\\/small>)?<\\/span>`), '$1');
    const rows = S.tracked.filter(isExtra).map(m => `<div class="mini-line"><span>${EXTRA_MEASURES[m].icon} ${EXTRA_MEASURES[m].label}</span>${slotsOf(m).map(p => `<span>${periodInfo(m, p)[1]} ${showValue(m, checkin(G.day, p)[m])}</span>`).join('')}</div>`).join('');
    if (rows) html = html.replace('<div class="muted small-text mt">🍄', rows + '<div class="muted small-text mt">🍄');
  }
  return html;
};

/* ================= ⭐ Star Day magic ================= */
function starBurst() {
  const fx = document.createElement('div');
  fx.className = 'star-burst';
  fx.innerHTML = `<div class="sb-rays"></div><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="sbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8dc"/><stop offset=".5" stop-color="#ffd76a"/><stop offset="1" stop-color="#e09a2a"/></linearGradient></defs><path fill="url(#sbGold)" stroke="#fff6d6" stroke-width=".6" d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg><div class="sb-text">Star Day ✨</div>`;
  document.body.appendChild(fx);
  const w = innerWidth, h = innerHeight;
  for (let n = 0; n < 10; n++) setTimeout(() => { const a = n / 10 * Math.PI * 2; sparkleAt(w / 2 + Math.cos(a) * 90, h / 2.3 + Math.sin(a) * 90, 22, 140); }, 120 + n * 70);
  setTimeout(celebrate, 500);
  buzz([18, 40, 18, 40, 70]);
  setTimeout(() => fx.remove(), 2100);
}

/* ================= 💡 Suggestions ================= */
const SUGGEST = {
  practices: { title: '🧘 Practice ideas', list: ['Journaling (10 min)', 'Yoga or stretching', 'Cold shower', 'Time outdoors / sunlight', 'Exercise', 'Body scan', 'No phone first hour', 'Read for 20 min', 'Healthy meal', 'Music or sound bath', 'Screen-free evening', 'Grounding (bare feet on earth)'] },
  intentions: { title: '🎯 Intention ideas', list: ['Be kind to myself', 'Let go of what I can\'t control', 'Be present', 'Reconnect with people', 'Forgive myself', 'Find joy in small things', 'Help someone today', 'Trust the process', 'Be grateful for what I have'] },
  supps: { title: '💊 Supplement ideas', note: 'Popular for general wellbeing. Please check with your doctor or pharmacist before starting anything new, especially if you take any medication.',
    list: ['Lion\'s Mane', 'Omega-3 (fish or algae oil)', 'Vitamin D3', 'Magnesium glycinate', 'Vitamin B12 / B-complex', 'Niacin (vitamin B3)', 'Zinc', 'Vitamin C', 'Probiotics', 'L-theanine', 'Ashwagandha', 'Turmeric / curcumin', 'Rhodiola', 'Iron (only if low)', 'Creatine'] },
  foods: { title: '🥗 Food ideas', list: ['Water (8 glasses)', 'Oily fish', 'Nuts and seeds', 'Fermented foods (yoghurt, kefir, kimchi)', 'Leafy greens', 'Berries', 'Herbal tea', 'Processed food', 'Takeaway / fast food', 'Late-night eating'] },
};
const itemName = (kind, i) => kind === 'intentions' ? i.a : i.name;
const hasItem = (kind, name) => (S[kind] || []).some(i => String(itemName(kind, i) || '').toLowerCase() === name.toLowerCase());
function suggestHTML(kind) {
  const Sg = SUGGEST[kind];
  return `${Sg.note ? `<p class="muted small-text">${Sg.note}</p>` : '<p class="muted">Tap any to add it to your list.</p>'}
    <div class="pick-list">${Sg.list.map((name, n) => { const has = hasItem(kind, name);
      return `<button class="pick ${has ? 'on' : ''}" data-do="suggestAdd" data-kind="${kind}" data-n="${n}" ${has ? 'disabled' : ''}><span>${esc(name)}</span><b>${has ? '✓' : '＋'}</b></button>`; }).join('')}</div>
    <button class="wide mt" data-do="closePopup">Done</button>`;
}
const suggestBtn = (kind, label) => `<button class="ghost wide suggest-btn" data-do="suggest" data-kind="${kind}">💡 ${label}</button>`;
const intoCard = (html, extra) => html.replace(/<\/div>\s*$/, extra + '</div>');

const practicesViewBeforeExtras = views.practices;
views.practices = () => { const h = practicesViewBeforeExtras(); return ui.editList === 'practices' ? h : intoCard(h, suggestBtn('practices', 'Practice ideas')); };
const intentionsViewBeforeExtras = views.intentions;
views.intentions = () => intoCard(intentionsViewBeforeExtras(), suggestBtn('intentions', 'Intention ideas'));
const nourishViewBeforeExtras = views.nourish;
views.nourish = () => { const h = nourishViewBeforeExtras(); return ui.editList === 'nourish' ? h : intoCard(h, `<div class="row suggest-row">${suggestBtn('supps', 'Supplement ideas')}${suggestBtn('foods', 'Food ideas')}</div>`); };

/* ================= 📝 How to journal ================= */
ui.journalGuide = false;
function journalGuideHTML() {
  const open = ui.journalGuide;
  return `<div class="card journal-guide ${open ? 'open' : ''}">
    <button class="why-head" data-do="journalGuide" aria-expanded="${open}"><span class="why-folder">📝</span>
      <span class="why-title">How to journal<small>${open ? 'Tap to close' : 'A simple guide: tap to open'}</small></span><span class="chev">${open ? '⌄' : '›'}</span></button>
    ${open ? `<div class="folder-body why-body">
      <p><b>Take 10–15 minutes</b>, ideally at the same time each day: morning to set your intention, or evening to reflect.</p>
      <p><b>Start with a check-in:</b> how you feel right now, in a word or two.</p>
      <p><b>Then just write.</b> Don't edit or judge it, and spelling doesn't matter. Some ideas:</p>
      <ul><li>What's on my mind today?</li><li>What am I grateful for?</li><li>What did I notice in my body, mood or thoughts?</li>
        <li>On mushroom days, and the days after: what came up, what felt meaningful, what do I want to remember?</li></ul>
      <p><b>End with one small intention</b> for tomorrow.</p>
      <p><b>Read back each week.</b> Patterns often show up over time.</p></div>` : ''}</div>`;
}
const journalViewBeforeExtras = views.journal;
views.journal = () => journalGuideHTML() + journalViewBeforeExtras();

/* ================= Actions ================= */
let delPending = null;
function confirmDel(label) { if (delPending === label) { delPending = null; return true; } delPending = label; toast(`Tap 🗑️ again to delete ${label}`); setTimeout(() => { if (delPending === label) delPending = null; }, 4000); return false; }
const refreshPopup = html => { const b = $('#popupBody'); if (b) b.innerHTML = withLogo(html); };
Object.assign(actions, {
  starDay: (d, el) => {
    const k = d.day || today(), on = !S.stars[k];
    if (on) S.stars[k] = true; else delete S.stars[k];
    save('stars');
    if (on) { starBurst(); toast('⭐ A Star Day! Treasure it.'); }
  },
  trackPicker: () => { openPopup('📊 Track something new', trackPickerHTML()); return true; },
  trackToggle: (d, el) => {
    const k = d.k, on = S.tracked.includes(k);
    S.tracked = on ? S.tracked.filter(x => x !== k) : [...S.tracked, k]; save('tracked');
    if (on && ui.graph.show[k]) { ui.graph.show[k] = false; S.prefs.graphShow = { ...ui.graph.show }; save('prefs'); }
    if (!on) sparkleFrom(el, 10, 40);
    refreshPopup(trackPickerHTML()); drawAll(ui.sheet ? 'sheet' : ui.page);
    return true;
  },
  graphLines: () => { openPopup('📈 Lines on the graph', graphLinesHTML()); return true; },
  graphLine: (d, el) => {
    ui.graph.show[d.k] = !ui.graph.show[d.k];
    S.prefs.graphShow = { ...ui.graph.show }; save('prefs');
    refreshPopup(graphLinesHTML()); drawAll(ui.page);
    return true;
  },
  suggest: d => { openPopup(SUGGEST[d.kind].title, suggestHTML(d.kind)); return true; },
  suggestAdd: (d, el) => {
    const kind = d.kind, name = SUGGEST[kind].list[+d.n];
    if (!name || hasItem(kind, name)) return true;
    if (kind === 'intentions') S.intentions.push({ id: uid(), a: name, b: '', ticked: false });
    else if (kind === 'supps') S.supps.push({ id: uid(), name, freq: { type: 'daily', days: [], every: 1, start: today() }, time: '' });
    else S[kind].push({ id: uid(), name });
    save(kind); sparkleFrom(el, 10, 40); buzz();
    toast(kind === 'supps' ? `💊 ${name} added. Press and hold the list to set a reminder time.` : `✨ ${name} added`);
    refreshPopup(suggestHTML(kind)); drawAll(ui.sheet ? 'sheet' : ui.page);
    return true;
  },
  myMeasureSlot: d => {
    const sl = ui.newMeasure.slots, keep = { name: ($('#nmName') || {}).value || '', icon: ($('#nmIcon') || {}).value || '' };
    ui.newMeasure.slots = sl.includes(d.p) ? sl.filter(x => x !== d.p) : PERIODS.map(p => p[0]).filter(p => p === d.p || sl.includes(p));
    refreshPopup(trackPickerHTML()); $('#nmName').value = keep.name; $('#nmIcon').value = keep.icon;
    return true;
  },
  myMeasureAdd: (d, el) => {
    const label = ($('#nmName').value || '').trim(), icon = ($('#nmIcon').value || '').trim();
    if (!label) { toast('Give it a name first'); $('#nmName').focus(); return true; }
    if (!ui.newMeasure.slots.length) { toast('Choose at least one time of day'); return true; }
    if (Object.values(EXTRA_MEASURES).some(M => M.label.toLowerCase() === label.toLowerCase())) { toast('That one is already in the list'); return true; }
    const x = { k: 'my_' + uid(), label, icon, slots: [...ui.newMeasure.slots] };
    S.myMeasures.push(x); addMyMeasure(x, S.myMeasures.length - 1); save('myMeasures');
    S.tracked = [...S.tracked, x.k]; save('tracked');
    ui.newMeasure = { slots: ['am', 'pm', 'eve'] };
    sparkleFrom(el, 14, 50); buzz(); toast(`✨ ${label} added to Home`);
    refreshPopup(trackPickerHTML()); drawAll(ui.sheet ? 'sheet' : ui.page);
    return true;
  },
  myMeasureDel: d => {
    const M = EXTRA_MEASURES[d.k]; if (!M || !confirmDel(M.label)) return true;
    S.myMeasures = S.myMeasures.filter(x => x.k !== d.k); save('myMeasures');
    S.tracked = S.tracked.filter(x => x !== d.k); save('tracked');
    delete EXTRA_MEASURES[d.k]; delete ui.graph.show[d.k];
    refreshPopup(trackPickerHTML()); drawAll(ui.sheet ? 'sheet' : ui.page);
    return true;
  },
  journalGuide: () => { ui.journalGuide = !ui.journalGuide; drawAll(ui.page); return true; },
});

/* ================= Styles ================= */
document.head.insertAdjacentHTML('beforeend', `<style>
  .track-add { margin: 4px 0 8px; font-size: .9rem; }
  .star-banner { margin: -2px 0 10px; padding: 8px 12px; border-radius: 14px; text-align: center; font-family: Cinzel, Georgia, serif; font-weight: 700; color: #fff4c8;
    background: linear-gradient(90deg, rgba(255, 200, 80, .15), rgba(255, 215, 106, .35), rgba(255, 200, 80, .15)); border: 1px solid rgba(255, 215, 106, .7);
    box-shadow: 0 0 18px rgba(255, 190, 70, .45); animation: starGlow 2.6s ease-in-out infinite; }
  .star-chip { border-color: rgba(255, 215, 106, .8) !important; color: #fff4c8; }
  @keyframes starGlow { 0%, 100% { box-shadow: 0 0 12px rgba(255, 190, 70, .35); } 50% { box-shadow: 0 0 24px rgba(255, 200, 90, .75); } }
  .star-day { display: flex; align-items: center; gap: 12px; width: 100%; margin: 0 0 12px; padding: 10px 14px; border-radius: 18px; text-align: left;
    background: rgba(255, 215, 106, .04); border: 1px dashed rgba(255, 215, 106, .55); box-shadow: none; color: var(--gold-hi, #fff2c2); }
  .star-day svg { width: 38px; height: 38px; flex: 0 0 38px; fill: transparent; stroke: #ffd76a; stroke-width: 1.4; stroke-linejoin: round; filter: drop-shadow(0 0 4px rgba(255, 200, 90, .6)); transition: .3s; }
  .star-day span { display: flex; flex-direction: column; }
  .star-day b { font-family: Cinzel, Georgia, serif; font-size: 1.05rem; }
  .star-day small { color: var(--muted, #b9c3dd); font-size: .78rem; }
  .star-day.on { border-style: solid; border-color: rgba(255, 215, 106, .9); background: linear-gradient(90deg, rgba(255, 200, 80, .18), rgba(255, 215, 106, .06)); box-shadow: 0 0 20px rgba(255, 190, 70, .4); }
  .star-day.on svg { fill: #ffd76a; stroke: #fff6d6; filter: drop-shadow(0 0 10px rgba(255, 200, 90, 1)); animation: starPulse 2.4s ease-in-out infinite; }
  @keyframes starPulse { 0%, 100% { transform: scale(1) rotate(0); } 50% { transform: scale(1.12) rotate(8deg); } }
  .star-burst { position: fixed; inset: 0; z-index: 9999; pointer-events: none; display: flex; flex-direction: column; align-items: center; justify-content: center; padding-bottom: 12vh; }
  .star-burst svg { width: 170px; height: 170px; filter: drop-shadow(0 0 30px rgba(255, 200, 90, 1)) drop-shadow(0 0 60px rgba(255, 150, 40, .8)); animation: sbStar 2s cubic-bezier(.2, 1.4, .4, 1) forwards; }
  .star-burst .sb-rays { position: absolute; top: calc(50% - 6vh); left: 50%; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%;
    background: repeating-conic-gradient(rgba(255, 220, 120, .38) 0 6deg, transparent 6deg 22deg); -webkit-mask: radial-gradient(circle, #000 18%, transparent 68%); mask: radial-gradient(circle, #000 18%, transparent 68%);
    animation: sbRays 2s ease-out forwards; }
  .star-burst .sb-text { margin-top: 8px; font-family: Cinzel, Georgia, serif; font-weight: 700; font-size: 1.6rem; color: #fff4c8; text-shadow: 0 0 18px rgba(255, 180, 60, 1); animation: sbText 2s ease-out forwards; }
  @keyframes sbStar { 0% { transform: scale(0) rotate(-120deg); opacity: 0; } 35% { transform: scale(1.15) rotate(10deg); opacity: 1; } 70% { transform: scale(1) rotate(0); opacity: 1; } 100% { transform: scale(.6) translateY(-30px); opacity: 0; } }
  @keyframes sbRays { 0% { transform: scale(.2) rotate(0); opacity: 0; } 30% { opacity: 1; } 100% { transform: scale(1.3) rotate(60deg); opacity: 0; } }
  @keyframes sbText { 0%, 25% { opacity: 0; transform: translateY(10px); } 45%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; } }
  .graph .gstar { fill: #ffd76a; stroke: #fff6d6; stroke-width: .8; filter: drop-shadow(0 0 4px rgba(255, 200, 90, .95)); }
  .lines-btn { display: flex; align-items: center; gap: 8px; margin: 8px 0; padding: 8px 10px; text-align: left; }
  .lines-on { flex: 1; display: flex; flex-wrap: wrap; gap: 4px; }
  .lines-on em { font-style: normal; font-size: .76rem; padding: 2px 8px; border-radius: 99px; background: rgba(244, 207, 110, .12); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); }
  .lines-btn b { white-space: nowrap; color: var(--gold, #f4cf6e); }
  .pick-list { display: grid; gap: 6px; margin: 6px 0; }
  .pick { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; text-align: left; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); box-shadow: none; color: inherit; }
  .pick span { flex: 1; }
  .pick small { color: var(--muted, #b9c3dd); font-size: .74rem; }
  .pick b { color: var(--gold, #f4cf6e); font-size: 1.1rem; }
  .pick.on { border-color: rgba(244, 207, 110, .7); background: rgba(244, 207, 110, .12); }
  .pick[disabled] { opacity: .65; }
  .suggest-btn { margin-top: 10px; font-size: .88rem; }
  .suggest-row { gap: 8px; }
  .suggest-row .suggest-btn { flex: 1; }
  .journal-guide ul { margin: 4px 0 10px; padding-left: 20px; line-height: 1.5; }
  .journal-guide p { margin: 0 0 8px; line-height: 1.5; }
  .measure-others { flex-wrap: wrap; }
  .star-home { cursor: default; }
  .pick-list > .my-del { justify-self: end; margin-top: -4px; padding: 4px 10px; font-size: .8rem; }
  .my-measure { margin-top: 12px; padding: 10px; border-radius: 16px; border: 1px dashed var(--line-soft, rgba(244,207,110,.35)); display: grid; gap: 8px; }
  .my-measure .row { gap: 8px; flex-wrap: nowrap; }
  .my-measure input { flex: 1; min-width: 0; }
  .my-measure .nm-icon { flex: 0 0 56px; text-align: center; }
  .nm-slots .pick { flex: 1; min-width: 0; justify-content: center; padding: 8px 2px; font-size: .78rem; }
  .nm-slots .pick span { flex: none; white-space: nowrap; text-align: center; }
</style>`);
