/* Shroom Buddies: "✨ New in Shroom Buddies" pop-up.
   Whenever whats-new.json has a newer entry than the one this phone has already seen, a short pop-up
   explains the new features. It shows when the app is opened, and also if the app is already open
   (or comes back to the screen) after an update goes out. It shows once per update.
   To announce something: add a new entry at the TOP of "items" in whats-new.json (new id, a few features).
   Loaded after cal-shrooms-v1.js and star-ratings-v1.js. */
'use strict';

let newItems = null, newShowing = false, newLastCheck = 0;

function isFreshInstall() {
  return !Object.keys(S.checkins || {}).length && !Object.keys(S.doses || {}).length && !(S.journal || []).length;
}

async function loadWhatsNew() {
  try {
    const r = await fetch('whats-new.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j.items) ? j.items.filter(i => i && i.id && (i.features || []).length) : null;
  } catch { return null; }
}

// the entries this phone hasn't seen yet (newest first, at most 3)
function unseenNew(items) {
  const seen = S.prefs.newSeen, at = items.findIndex(i => i.id === seen);
  return (at === -1 ? items : items.slice(0, at)).slice(0, 3);
}

function whatsNewHTML(list) {
  return `<div class="wn">${list.map(it => `${list.length > 1 ? `<div class="wn-date">${esc(it.date || it.id)}</div>` : ''}
    ${it.features.map(f => `<div class="wn-item"><span class="wn-ico">${esc(f.icon || '✨')}</span><span><b>${esc(f.title)}</b><small>${esc(f.text)}</small></span></div>`).join('')}`).join('')}</div>
    <button class="wide mt" data-do="newClose">Got it ✨</button>`;
}

async function checkWhatsNew(tries = 0) {
  if (newShowing || tries > 60) return;
  newLastCheck = Date.now();
  if (!newItems) newItems = await loadWhatsNew();
  if (!newItems || !newItems.length) return;
  if (!S.prefs.newSeen && isFreshInstall()) { S.prefs.newSeen = newItems[0].id; save('prefs'); return; }   // brand-new people just got the welcome
  const list = unseenNew(newItems);
  if (!list.length) return;
  // wait until nothing else is on screen
  if (ui.popup || ui.sheet || document.body.classList.contains('splashing')) return setTimeout(() => checkWhatsNew(tries + 1), 1500);
  newShowing = true;
  S.prefs.newSeen = newItems[0].id; save('prefs');
  openPopup('✨ New in Shroom Buddies', whatsNewHTML(list));
  buzz && buzz(12);
}

Object.assign(actions, { newClose: () => { newShowing = false; closePopup(); return true; } });
document.getElementById('popupClose')?.addEventListener('click', () => { newShowing = false; });

// every time the app comes back to the screen (checked at most every 2 minutes)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - newLastCheck > 120000) { newItems = null; checkWhatsNew(); }
});
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - newLastCheck > 300000) { newItems = null; checkWhatsNew(); } }, 60000);
setTimeout(checkWhatsNew, 2500);

document.head.insertAdjacentHTML('beforeend', `<style>
  .wn { display: grid; gap: 10px; margin-top: 4px; }
  .wn-date { font-family: var(--serif, Georgia, serif); color: var(--gold-hi, #f4cf6e); font-size: .8rem; margin-top: 4px; }
  .wn-item { display: flex; gap: 12px; align-items: flex-start; padding: 10px 12px; border-radius: 14px; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); }
  .wn-ico { font-size: 1.5rem; line-height: 1.1; flex: 0 0 auto; }
  .wn-item b { display: block; color: var(--gold-hi, #f4cf6e); margin-bottom: 2px; }
  .wn-item small { display: block; font-size: .86rem; line-height: 1.4; color: var(--text, #fff); opacity: .9; }
</style>`);
