/* Shroom Buddies: 📅 the whole day (loaded after reminders-v1.js)
   Tap a day on the Tracker calendar: everything about that day opens in one place —
   Star Day, mushrooms, mood / energy / focus and everything else tracked, practices,
   supplements, food and journal. Tap any row to change it. */
'use strict';

const dayMeasureList = k => {
  // mood, energy, focus, what you track now, and anything else that has an entry that day
  const has = m => slotsOf(m).some(p => checkin(k, p)[m]);
  const list = [...shownMeasures(), ...S.tracked.filter(isExtra)];
  ['focus', ...Object.keys(EXTRA_MEASURES)].forEach(m => { if (!list.includes(m) && has(m)) list.push(m); });
  return list;
};
const nameList = (items, ids, key = 'name') => items.filter(i => (ids || []).includes(i.id)).map(i => esc(i[key]));

function dayRow(m, k, future) {
  const M = defOf(m), vals = slotsOf(m).map(p => [periodInfo(m, p), checkin(k, p)[m]]);
  return `<button class="day-row" data-do="dayMeasure" data-m="${m}" data-day="${k}" ${future ? 'disabled' : ''}>
    <span class="dr-name">${M.icon} ${M.label}</span>
    <span class="dr-vals">${vals.map(([P, v]) => `<span class="dr-val ${v ? '' : 'empty'}"><small>${P[1]}</small>${v ? showValue(m, v) : '–'}</span>`).join('')}</span></button>`;
}

function dayBody(k) {
  const future = k > today(), dose = S.doses[k];
  const done = nameList(S.practices, S.done[k]), supps = nameList(S.supps, S.suppLog[k]), foods = nameList(S.foods, S.foodLog[k]);
  const entries = S.journal.filter(e => e.date === k);
  const rems = typeof remsOn === 'function' && k >= today() ? remsOn(k) : [];
  const section = (icon, title, inner) => `<div class="day-sec"><div class="sec">${icon} ${title}</div>${inner}</div>`;
  const chips = list => list.length ? `<div class="day-chips">${list.map(x => `<span class="chip">${x}</span>`).join('')}</div>` : '<p class="muted small-text">Nothing ticked</p>';
  return `<div class="stepper day-step"><button class="ghost small" data-do="dayStep" data-step="-1" aria-label="Day before">‹</button>
      <h2>${k === today() ? 'Today' : niceDate(k)}</h2>
      <button class="ghost small" data-do="dayStep" data-step="1" aria-label="Day after">›</button></div>
    ${future ? '' : starButton(k)}
    ${rems.length ? `<div class="rem-today">⏰ ${rems.map(r => `${remTitle(r)} at ${r.time}`).join(' · ')}</div>` : ''}
    ${section('🍄', 'Mushrooms', `<p class="day-dose">${dose ? '✨ ' + doseText(dose) : '<span class="muted">Nothing logged</span>'}</p>${doseControls(k, 'dayGrams')}`)}
    ${future ? '<p class="muted center mt">This day hasn\'t happened yet. Check-ins open on the day.</p>' : `
    ${section('💫', 'How the day was', `<div class="day-rows">${dayMeasureList(k).map(m => dayRow(m, k)).join('')}</div>
      <p class="muted small-text">Tap any row to add or change it.</p>`)}
    ${section('🧘', `Practices <small class="muted">${done.length} of ${S.practices.length}</small>`, chips(done))}
    ${S.supps.length ? section('💊', 'Supplements', chips(supps)) : ''}
    ${S.foods.length ? section('🥗', 'Food', chips(foods)) : ''}
    ${section('📓', 'Journal', entries.length ? entries.map(e => `<button class="day-entry" data-do="dayJournal" data-id="${e.id}">${esc(String(e.text || '').slice(0, 140))}${String(e.text || '').length > 140 ? '…' : ''}<small>Tap to open</small></button>`).join('')
      : '<p class="muted small-text">No entry for this day</p>')}`}
    <button class="wide mt" data-do="closeSheet">Done</button>`;
}

sheets.day = s => ({ title: '📅 Your day', body: dayBody(s.day) });

// a check-in opened from the day view gets a ‹ Back to the day
const measureSheetBeforeDay = sheets.measure;
sheets.measure = s => { const out = measureSheetBeforeDay(s); if (s.from === 'day') out.back = 'backToDay'; return out; };

// tapping a date on the Tracker calendar opens the whole day
const pickDayBeforeDay = actions.pickDay;
actions.pickDay = (d, el) => {
  pickDayBeforeDay(d, el);
  draw('tracker', true);
  openSheet({ type: 'day', day: d.day }, el);
  return true;
};

Object.assign(actions, {
  dayStep: d => {
    const s = ui.sheet; if (!s || s.type !== 'day') return true;
    s.day = addDays(s.day, +d.step); ui.day = s.day; ui.trMonth = firstOfMonth(dateOf(s.day));
    drawAll('sheet'); return true;
  },
  dayMeasure: (d, el) => { openSheet({ type: 'measure', m: d.m, day: d.day, from: 'day' }, el); return true; },
  backToDay: () => { const k = ui.sheet ? ui.sheet.day : ui.day; ui.sheet = { type: 'day', day: k }; },
  dayJournal: d => { closeSheet(); actions.entryEdit({ id: d.id }); return true; },
});

document.head.insertAdjacentHTML('beforeend', `<style>
  .day-sec { margin: 12px 0; }
  .day-sec .sec small { font-family: inherit; letter-spacing: 0; text-transform: none; }
  .day-dose { margin: 2px 0 8px; }
  .day-rows { display: grid; gap: 6px; }
  .day-row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 9px 12px; border-radius: 14px; text-align: left;
    background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); box-shadow: none; color: inherit; }
  .dr-name { flex: 1; min-width: 0; font-size: .92rem; }
  .dr-vals { display: flex; gap: 6px; }
  .dr-val { min-width: 42px; display: flex; align-items: center; justify-content: center; gap: 3px; padding: 3px 6px; border-radius: 10px; background: rgba(244, 207, 110, .1); font-weight: 700; color: var(--gold-hi, #fff2c2); }
  .dr-val small { font-size: .7rem; font-weight: 400; }
  .dr-val.empty { background: none; color: var(--muted, #b9c3dd); font-weight: 400; }
  .day-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .day-entry { display: block; width: 100%; text-align: left; padding: 10px 12px; border-radius: 14px; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); box-shadow: none; color: inherit; line-height: 1.45; margin-bottom: 6px; }
  .day-entry small { display: block; margin-top: 4px; color: var(--muted, #b9c3dd); font-size: .74rem; }
</style>`);
