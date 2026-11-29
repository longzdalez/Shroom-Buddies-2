/* Shroom Buddies: ⏰ dose reminders on the Tracker (loaded after extras-v1.js, uses its helpers) */
'use strict';
/* ================= ⏰ Dose reminders on the Tracker ================= */
// Saved here and sent to the phone's calendar (.ics with an alarm), so the alert pops up even when the app is closed.
const DOSE_KINDS = { micro: ['🍄', 'Microdose'], flood: ['🌀', 'Flood dose'] };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
S.doseReminders = store.get('doseReminders', []);   // [{id, kind, start, time, repeat: 'once'|'every'|'days', every, days}]
KEYS.push('doseReminders');
ui.remForm = null;

function remDue(r, k) {
  if (k < r.start) return false;
  if (r.repeat === 'once') return k === r.start;
  if (r.repeat === 'days') return (r.days || []).includes(weekday(k));
  return daysBetween(r.start, k) % Math.max(1, +r.every || 1) === 0;
}
const remsOn = k => S.doseReminders.filter(r => remDue(r, k));
const remRepeatText = r => r.repeat === 'once' ? `once, ${niceDate(r.start)}` : r.repeat === 'days' ? 'every ' + (r.days || []).slice().sort().map(i => WEEKDAYS[i]).join(', ') : +r.every === 1 ? 'every day' : `every ${r.every} days`;
const remTitle = r => `${DOSE_KINDS[r.kind][0]} ${DOSE_KINDS[r.kind][1]}`;

function remFormHTML() {
  const f = ui.remForm;
  return `<p class="muted">Choose when you'd like a reminder. Your phone will ask to add it to your calendar: tap <b>Add</b>, and the alert pops up at that time, even when the app is closed.</p>
    <div class="sec">What for</div>
    <div class="row rem-pick">${Object.entries(DOSE_KINDS).map(([k, [i, n]]) => `<button class="pick ${f.kind === k ? 'on' : ''}" data-do="remSet" data-f="kind" data-v="${k}"><span>${i} ${n}</span></button>`).join('')}</div>
    <div class="row rem-when"><label>Starting<input id="remStart" type="date" value="${f.start}" min="${today()}"></label><label>Time<input id="remTime" type="time" value="${f.time}"></label></div>
    <div class="sec">Repeat</div>
    <div class="row rem-pick">${[['once', 'Just once'], ['every', 'Every few days'], ['days', 'Set days']].map(([k, n]) => `<button class="pick ${f.repeat === k ? 'on' : ''}" data-do="remSet" data-f="repeat" data-v="${k}"><span>${n}</span></button>`).join('')}</div>
    ${f.repeat === 'every' ? `<div class="rem-every">Every <input id="remEvery" type="number" inputmode="numeric" min="1" max="60" value="${f.every}"> days <span class="muted small-text">(e.g. 3 = one day on, two days off)</span></div>` : ''}
    ${f.repeat === 'days' ? `<div class="row rem-days">${WEEKDAYS.map((d, i) => `<button class="pick ${f.days.includes(i) ? 'on' : ''}" data-do="remDay" data-i="${i}"><span>${d}</span></button>`).join('')}</div>` : ''}
    <button class="wide mt" data-do="remSave">⏰ Save and add to my phone</button>
    <button class="ghost wide mt" data-do="closePopup">Cancel</button>`;
}
function remListHTML() {
  if (!S.doseReminders.length) return '';
  return `<div class="rem-list">${S.doseReminders.map(r => `<div class="rem-item"><span><b>${remTitle(r)}</b> at ${r.time}<small>${remRepeatText(r)}</small></span>
    <button class="ghost small" data-do="remIcs" data-id="${r.id}" aria-label="Add to phone again">📅</button><button class="ghost small" data-do="remDel" data-id="${r.id}" aria-label="Delete">🗑️</button></div>`).join('')}</div>`;
}
function remIcs(r) {
  const [hh, mm] = r.time.split(':'), BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  let first = r.start;
  for (let n = 0; n < 400 && !remDue(r, first); n++) first = addDays(first, 1);
  const rule = r.repeat === 'once' ? '' : r.repeat === 'days' ? 'RRULE:FREQ=WEEKLY;BYDAY=' + (r.days || []).slice().sort().map(i => BYDAY[i]).join(',') : 'RRULE:FREQ=DAILY;INTERVAL=' + Math.max(1, +r.every || 1);
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), name = DOSE_KINDS[r.kind][1];
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shroom Buddies//EN', 'BEGIN:VEVENT',
    `UID:${r.id}@shroombuddies`, `DTSTAMP:${stamp}`, `DTSTART:${first.replace(/-/g, '')}T${hh}${mm}00`, 'DURATION:PT5M', rule,
    `SUMMARY:${DOSE_KINDS[r.kind][0]} ${name} reminder`, 'DESCRIPTION:Reminder from Shroom Buddies',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${name} reminder`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
  download(`${name.toLowerCase().replace(/ /g, '-')}-reminder.ics`, ics, 'text/calendar');
}

const trackerViewBeforeRems = views.tracker;
views.tracker = () => {
  let h = trackerViewBeforeRems();
  // ⏰ on upcoming reminder days
  h = h.replace(/data-day="(\d{4}-\d\d-\d\d)">(\d+)<span class="marks">/g, (all, k, d) => k >= today() && remsOn(k).length ? `data-day="${k}">${d}<span class="marks"><i class="rem-mark">⏰</i>` : all);
  const k = ui.day, due = k >= today() ? remsOn(k) : [];
  const block = `<div class="rem-box">${due.length ? `<div class="rem-today">⏰ ${due.map(r => `${remTitle(r)} at ${r.time}`).join(' · ')}</div>` : ''}
    <button class="ghost wide rem-add" data-do="remOpen" data-day="${k}">⏰ Set a dose reminder</button>${remListHTML()}</div>`;
  return h.replace(/<\/div><\/div>\s*$/, block + '</div></div>');
};
const homeViewBeforeRems = views.home;
views.home = () => {
  const h = homeViewBeforeRems(), due = remsOn(today());
  return due.length ? h.replace('<div class="chips">', `<div class="chips"><span class="chip rem-chip">⏰ ${due.map(r => `${DOSE_KINDS[r.kind][1]} ${r.time}`).join(', ')}</span>`) : h;
};

const keepRemInputs = () => { const f = ui.remForm, s = $('#remStart'), t = $('#remTime'), e = $('#remEvery'); if (s && s.value) f.start = s.value; if (t && t.value) f.time = t.value; if (e) f.every = e.value; };
Object.assign(actions, {
  remOpen: d => {
    ui.remForm = { kind: 'micro', start: d.day && d.day >= today() ? d.day : today(), time: '09:00', repeat: 'once', every: 3, days: [] };
    openPopup('⏰ Dose reminder', remFormHTML()); return true;
  },
  remSet: d => { keepRemInputs(); ui.remForm[d.f] = d.v; refreshPopup(remFormHTML()); return true; },
  remDay: d => { keepRemInputs(); const f = ui.remForm, i = +d.i; f.days = f.days.includes(i) ? f.days.filter(x => x !== i) : [...f.days, i]; refreshPopup(remFormHTML()); return true; },
  remSave: (d, el) => {
    keepRemInputs(); const f = ui.remForm;
    if (!f.time) { toast('Choose a time'); return true; }
    if (f.repeat === 'days' && !f.days.length) { toast('Choose at least one day'); return true; }
    if (f.repeat === 'every' && !(+f.every >= 1)) { toast('Choose how many days'); return true; }
    const r = { id: uid(), kind: f.kind, start: f.start, time: f.time, repeat: f.repeat, every: Math.round(+f.every) || 1, days: f.days };
    S.doseReminders.push(r); save('doseReminders');
    closePopup(); sparkleFrom(el, 12, 50); buzz();
    remIcs(r);
    toast('⏰ Saved. Tap Add on your phone\'s calendar to get the alert.');
  },
  remIcs: d => { const r = S.doseReminders.find(x => x.id === d.id); if (r) remIcs(r); return true; },
  remDel: d => {
    if (!confirmDel('this reminder')) return true;
    S.doseReminders = S.doseReminders.filter(x => x.id !== d.id); save('doseReminders');
    toast('Removed. If it\'s in your phone\'s calendar, delete it there too.');
  },
});

document.head.insertAdjacentHTML('beforeend', `<style>
  .rem-box { margin-top: 10px; }
  .rem-add { font-size: .9rem; }
  .rem-today { margin-bottom: 8px; padding: 8px 12px; border-radius: 14px; text-align: center; color: #fff4c8; background: rgba(244, 207, 110, .12); border: 1px solid rgba(244, 207, 110, .55); }
  .rem-list { display: grid; gap: 6px; margin-top: 8px; }
  .rem-item { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 14px; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); }
  .rem-item span { flex: 1; display: flex; flex-direction: column; }
  .rem-item small { color: var(--muted, #b9c3dd); font-size: .76rem; }
  .rem-mark { font-style: normal; font-size: .6rem; line-height: 1; }
  .rem-pick, .rem-days { gap: 6px; flex-wrap: nowrap; }
  .rem-pick .pick, .rem-days .pick { flex: 1 1 auto; min-width: 0; justify-content: center; padding: 9px 10px; font-size: .82rem; }
  .rem-pick .pick span, .rem-days .pick span { flex: none; white-space: nowrap; }
  .rem-days .pick { padding: 8px 0; font-size: .74rem; }
  .rem-when { gap: 8px; margin: 10px 0 4px; flex-wrap: nowrap; }
  .rem-when label { flex: 1; min-width: 0; display: grid; gap: 4px; font-size: .82rem; color: var(--muted, #b9c3dd); }
  .rem-when input { width: 100%; min-width: 0; }
  .rem-every { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 8px 0; }
  .rem-every input { width: 70px; text-align: center; }
  .rem-chip { border-color: rgba(244, 207, 110, .8) !important; }
</style>`);
