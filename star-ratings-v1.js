/* Shroom Buddies: ⭐ on every rating, and automatic Star Days.
   Each rating row (Mood, Energy, Focus, Motivation, ...) is 1 to 5, and now has a ⭐ at the end on the right.
   ⭐ means "outstanding" and counts as a 5.
   When every measure on the Home screen has a ⭐ for a day, that day automatically becomes a ⭐ Star Day.
   (Measures where lower is better, like Stress, are left out of this.)
   Loaded after cal-shrooms-v1.js. */
'use strict';

S.mstar = store.get('mstar', {});   // {'YYYY-MM-DD': {mood: {am: true}, energy: {pm: true}}}
KEYS.push('mstar');

const starEligible = m => !(defOf(m) && defOf(m).low);
const frontMeasures = () => [...shownMeasures(), ...S.tracked.filter(isExtra)].filter(starEligible);
const mstarOn = (k, m) => Object.keys(((S.mstar[k] || {})[m]) || {}).length > 0;
const mstarSlot = (k, m, p) => !!(((S.mstar[k] || {})[m]) || {})[p];

function mstarClean(k, m) {
  const e = (S.mstar[k] || {})[m];
  if (e && !Object.keys(e).length) delete S.mstar[k][m];
  if (S.mstar[k] && !Object.keys(S.mstar[k]).length) delete S.mstar[k];
}

// A day becomes a Star Day by itself once every front-screen measure has a ⭐ (and drops back if one is removed)
function checkStarDay(k) {
  const need = frontMeasures(), complete = need.length > 0 && need.every(m => mstarOn(k, m));
  if (complete && !S.stars[k]) {
    S.stars[k] = 'auto'; save('stars');
    starBurst(); toast('⭐ Every ⭐ earned: it\'s a Star Day!');
  } else if (!complete && S.stars[k] === 'auto') {
    delete S.stars[k]; save('stars');
  }
}

/* ---------- the ⭐ button at the end of every 1 to 5 row ---------- */
const sheetBeforeStars = sheets.measure;
sheets.measure = s => {
  const out = sheetBeforeStars(s);
  out.body = out.body.replace(/<div class="scale">([\s\S]*?)<\/div>/g, (all, inner) => {
    const a = inner.match(/data-do="checkin" data-day="([^"]+)" data-when="([^"]+)" data-field="([^"]+)"/);
    if (!a) return all;
    const [, k, p, m] = a;
    if (!starEligible(m)) return all;
    const on = mstarSlot(k, m, p);
    return `<div class="scale has-star">${inner}<button type="button" class="star-btn ${on ? 'sel' : ''}" data-do="starRate" data-day="${k}" data-when="${p}" data-field="${m}" aria-label="Star: outstanding" aria-pressed="${on}">⭐</button></div>`;
  });
  const hint = `<p class="muted small-text center star-hint">⭐ = outstanding (counts as a 5). Give every measure on your Home screen a ⭐ and the day becomes a Star Day.</p>`;
  out.body = out.body.includes('<button class="wide mt" data-do="closeSheet">')
    ? out.body.replace('<button class="wide mt" data-do="closeSheet">', hint + '<button class="wide mt" data-do="closeSheet">')
    : out.body + hint;
  return out;
};

/* ---------- actions ---------- */
const checkinBeforeStars = actions.checkin;
actions.checkin = (d, el) => {
  const r = checkinBeforeStars(d, el);
  const k = d.day || today(), v = ((S.checkins[k] || {})[d.when] || {})[d.field];
  if (v !== 5 && mstarSlot(k, d.field, d.when)) {      // the ⭐ goes if the rating is no longer a 5
    delete S.mstar[k][d.field][d.when]; mstarClean(k, d.field); save('mstar');
  }
  checkStarDay(k);
  return r;
};

actions.starRate = d => {
  const k = d.day || today(), m = d.field, p = d.when;
  if (mstarSlot(k, m, p)) {
    delete S.mstar[k][m][p]; mstarClean(k, m);
  } else {
    const day = S.checkins[k] = S.checkins[k] || {}, slot = day[p] = day[p] || {};
    slot[m] = 5; save('checkins');
    S.mstar[k] = S.mstar[k] || {}; (S.mstar[k][m] = S.mstar[k][m] || {})[p] = true;
  }
  save('mstar');
  checkStarDay(k);
};

/* ---------- ⭐ on the Home tile ---------- */
const withTileStar = (h, m) => h && mstarOn(today(), m) && !/tile-val[^"]*">⭐/.test(h) ? h.replace(/(<span class="tile-val[^"]*">)/, '$1⭐ ') : h;
const measureTileBeforeStars = measureTile;
measureTile = function (m) { return withTileStar(measureTileBeforeStars(m), m); };
const extraTileBeforeStars = extraTile;
extraTile = function (m) { return withTileStar(extraTileBeforeStars(m), m); };

/* ---------- ⭐ on the Tracker calendar for Star Days ---------- */
const trackerViewBeforeStars = views.tracker;
views.tracker = () => trackerViewBeforeStars().replace(/(<button class="day[^"]*" data-do="pickDay" data-day="(\d{4}-\d\d-\d\d)">)(\d+)/g,
  (all, open, k, n) => S.stars[k] ? `${open}${n}<i class="cal-star">⭐</i>` : all);

document.head.insertAdjacentHTML('beforeend', `<style>
  .scale.has-star { gap: 5px; }
  .scale .star-btn { flex: 0 0 15%; }
  .scale .star-btn:not(.sel) { filter: grayscale(.85) opacity(.75); }
  .scale .star-btn.sel { background: linear-gradient(180deg, #ffe48a, #f1a928); box-shadow: 0 0 16px rgba(255, 210, 90, .8); }
  .star-hint { margin: 14px 0 8px; }
  .month .day { position: relative; }
  .month .cal-star { position: absolute; top: 1px; right: 2px; font-style: normal; font-size: .5rem; line-height: 1; }
</style>`);
