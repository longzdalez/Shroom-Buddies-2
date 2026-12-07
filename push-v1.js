/* Shroom Buddies: push notifications ("🔔 tell me when there's something new").
   Switched off until site.json has "pushKey" (the Web Push key pair's PUBLIC key from the Firebase console:
   Project settings > Cloud Messaging > Web Push certificates > Generate key pair).
   People opt in themselves (Settings > 🔔 Notifications, or from the "New in Shroom Buddies" pop-up).
   You send a message from the Firebase console: Messaging > New campaign > Notifications > target the web app.
   Nothing is stored by us: Firebase keeps the device list. Loaded after whatsnew-v1.js. */
'use strict';

const pushSupported = () => !!(ui.site && ui.site.pushKey && ui.site.firebase && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window);
const pushOn = () => S.prefs.push === 'on' && typeof Notification !== 'undefined' && Notification.permission === 'granted';

let pushMsg = null;
async function pushMessaging() {
  if (pushMsg) return pushMsg;
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
  if (typeof firebase === 'undefined' || !firebase.apps) await loadScript(base + 'firebase-app-compat.js');
  await loadScript(base + 'firebase-messaging-compat.js');
  if (!firebase.apps.length) firebase.initializeApp(ui.site.firebase);
  return (pushMsg = firebase.messaging());
}

async function pushToken() {
  const m = await pushMessaging(), reg = await navigator.serviceWorker.ready;
  return m.getToken({ vapidKey: ui.site.pushKey, serviceWorkerRegistration: reg });
}

async function pushEnable() {
  if (!pushSupported()) return toast('Notifications are not available on this phone or browser.');
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { S.prefs.push = 'off'; save('prefs'); toast('No problem. You can turn them on later in Settings.'); return refreshPushUI(); }
    const t = await pushToken();
    if (!t) throw new Error('no token');
    S.prefs.push = 'on'; S.prefs.pushToken = t; S.prefs.pushAt = Date.now(); save('prefs');
    toast('🔔 Notifications are on');
  } catch (e) { toast('Could not turn notifications on. Please try again.'); }
  refreshPushUI();
}

async function pushDisable() {
  try { const m = await pushMessaging(); await m.deleteToken(); } catch {}
  S.prefs.push = 'off'; delete S.prefs.pushToken; save('prefs');
  toast('Notifications are off'); refreshPushUI();
}

function refreshPushUI() {
  if (ui.sheet && ui.sheet.type === 'settings') drawAll('sheet');
  const b = document.getElementById('pushAskBox'); if (b) b.remove();
}

/* ---------- Settings card ---------- */
function pushCard() {
  if (!pushSupported()) return '';
  const denied = Notification.permission === 'denied', on = pushOn();
  return `<div class="card"><h2>🔔 Notifications</h2>
    <p class="muted">Get a short message on your phone when there's something new in the app. No spam, only updates.</p>
    ${denied ? '<p class="small-text" style="color:var(--orange)">Notifications are blocked for this app in your phone settings. Allow them there, then come back.</p>'
      : on ? `<p class="small-text">✓ Notifications are on.</p><button class="ghost" data-do="pushOff">Turn off</button>`
      : '<button data-do="pushOn">🔔 Turn on notifications</button>'}
    ${isAdmin() && on && S.prefs.pushToken ? '<button class="ghost mt" data-do="pushCopy">Copy my test token</button>' : ''}</div>`;
}
const settingsBodyBeforePush = settingsBody;
settingsBody = function () { return settingsBodyBeforePush().replace('<div class="card"><h2>💾 Backup</h2>', pushCard() + '<div class="card"><h2>💾 Backup</h2>'); };

/* ---------- ask gently from the "New in Shroom Buddies" pop-up ---------- */
const whatsNewHTMLBeforePush = whatsNewHTML;
whatsNewHTML = function (list) {
  const h = whatsNewHTMLBeforePush(list);
  if (!pushSupported() || pushOn() || S.prefs.push === 'off' || Notification.permission === 'denied') return h;
  return h.replace('<button class="wide mt" data-do="newClose">',
    '<div id="pushAskBox" class="wn-push"><span>🔔 Want a heads-up next time?</span><button class="small" data-do="pushOn">Turn on notifications</button></div><button class="wide mt" data-do="newClose">');
};

/* ---------- actions ---------- */
Object.assign(actions, {
  pushOn: () => { pushEnable(); return true; },
  pushOff: () => { pushDisable(); return true; },
  pushCopy: () => { try { navigator.clipboard.writeText(S.prefs.pushToken); toast('Test token copied'); } catch { toast('Could not copy'); } return true; },
});

/* ---------- a message arrives while the app is open: the service worker passes it on ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'sb-push') return;
  toast(`🔔 ${d.title || 'Shroom Buddies'}${d.body ? ': ' + d.body : ''}`);
  newItems = null; checkWhatsNew();   // if it was about an update, the pop-up appears
});

/* ---------- keep the device registered (refresh the token about once a week) ---------- */
setTimeout(async () => {
  try {
    if (!pushSupported() || !pushOn() || Date.now() - (S.prefs.pushAt || 0) < 6048e5) return;
    const t = await pushToken();
    if (t) { S.prefs.pushToken = t; S.prefs.pushAt = Date.now(); save('prefs'); }
  } catch {}
}, 6000);

document.head.insertAdjacentHTML('beforeend', `<style>
  .wn-push { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; padding: 10px 12px; border-radius: 14px; background: rgba(244, 207, 110, .1); border: 1px dashed rgba(244, 207, 110, .5); font-size: .88rem; }
  .wn-push button { flex: 0 0 auto; }
</style>`);
