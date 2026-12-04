/* Shroom Buddies: mushrooms on the Tracker calendar (and the week strip on Home).
   A day with a dose logged shows a mushroom instead of tiny emoji marks, and it replaces the ⏰ alarm on that day:
     small mushroom = microdose
     bigger mushroom with the grams = any other dose
   Loaded after reminders-v1.js. */
'use strict';

const shroomImg = cls => `<img class="dm-shroom ${cls}" src="img/logo.svg" alt="">`;

function doseShroom(ds) {
  if (ds.micro) return `<span class="dm micro" title="Microdose">${shroomImg('micro')}</span>`;
  return `<span class="dm big" title="${esc(doseText(ds))}">${shroomImg('big')}<b>${esc(doseText(ds))}</b></span>`;
}

const trackerViewBeforeShrooms = views.tracker;
views.tracker = () => {
  const h = trackerViewBeforeShrooms();
  return h.replace(/(data-day="(\d{4}-\d\d-\d\d)"[^>]*>\d+)<span class="marks">[\s\S]*?<\/span><\/button>/g, (all, head, k) => {
    const ds = S.doses[k];
    return ds ? `${head}<span class="marks dose">${doseShroom(ds)}</span></button>` : all;
  });
};

document.head.insertAdjacentHTML('beforeend', `<style>
  .month .marks.dose { height: 17px; overflow: visible; line-height: 1; letter-spacing: 0; display: flex; justify-content: center; align-items: center; }
  .month .dm { display: inline-flex; align-items: center; gap: 1px; line-height: 1; }
  .month .dm-shroom { display: block; width: auto; filter: drop-shadow(0 0 3px rgba(255, 150, 60, .6)); }
  .month .dm-shroom.micro { height: 12px; }
  .month .dm-shroom.big { height: 18px; }
  .month .dm.big b { font-size: .54rem; font-weight: 700; color: var(--gold-hi, #f4cf6e); letter-spacing: 0; }
</style>`);
