/* Shroom Buddies: things Google Play asks for.
   - A one-time "18 or over" check when the app is first opened (Shroom Buddies is for adults only).
   - "Delete my account" in Message Centre → You: removes the username, membership, the posts and
     replies made from this phone, and the anonymous sign-in itself.
   - A note on the Tracker saying it is for people who already use mushrooms (harm reduction).
   - Links to the full privacy policy and the account deletion page in Settings → About & legal → Privacy.
   Loaded last. */
'use strict';

const PLAY_PRIVACY_URL = 'privacy.html';
const PLAY_DELETE_URL = 'delete-account.html';

/* ================= 18 or over ================= */

function ageGateHTML(under) {
  if (under) return `<p>Shroom Buddies is for adults aged 18 and over, so it isn't available to you.</p>
    <p>If you'd like someone to talk to, <b>Childline</b> is free and confidential: call <b>0800 1111</b> or visit <a href="https://www.childline.org.uk" target="_blank" rel="noopener">childline.org.uk</a>.</p>
    <button class="ghost wide mt" data-do="ageBack">Go back</button>`;
  return `<p>Shroom Buddies shares harm reduction information, reflection tools and a community for <b>adults</b>.</p>
    <p>Please confirm your age to carry on.</p>
    <button class="wide mt" data-do="ageYes">I'm 18 or over</button>
    <button class="ghost wide mt" data-do="ageNo">I'm under 18</button>
    <p class="muted small-text mt">By carrying on you agree to the waiver and <a href="${PLAY_PRIVACY_URL}" target="_blank" rel="noopener">privacy policy</a> in ⚙️ Settings → About & legal.</p>`;
}

let ageUnder = false;
function showAgeGate(n = 0) {
  if (S.prefs.adult) { document.body.classList.remove('agegate'); return; }
  if (document.body.classList.contains('splashing') || (ui.popup && !document.body.classList.contains('agegate'))) {
    if (n < 200) setTimeout(() => showAgeGate(n + 1), 300);
    return;
  }
  document.body.classList.add('agegate');
  if (!ui.popup) openPopup('🌿 Welcome', ageGateHTML(ageUnder));
  setTimeout(() => showAgeGate(n + 1), 600);   // comes back if it was closed some other way
}

// while the age check is showing, tapping outside it or the ✕ does nothing
addEventListener('click', e => {
  if (!document.body.classList.contains('agegate')) return;
  if (e.target.id === 'popup' || e.target.closest('#popupClose')) { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);

Object.assign(actions, {
  ageYes: () => { S.prefs.adult = true; save('prefs'); document.body.classList.remove('agegate'); closePopup(); return true; },
  ageNo: () => { ageUnder = true; $('#popupBody').innerHTML = ageGateHTML(true); return true; },
  ageBack: () => { ageUnder = false; $('#popupBody').innerHTML = ageGateHTML(false); return true; },
});

setTimeout(showAgeGate, 400);

/* ================= Delete my account ================= */

const forumProfileBeforePlay = forumProfile;
forumProfile = function () {
  return forumProfileBeforePlay().replace(
    /<button class="ghost wide mt" data-do="forumLeave">[^<]*<\/button>/,
    `<button class="ghost wide mt danger-text" data-do="forumLeave">🗑️ Delete my account</button>
     <p class="muted small-text mt">Removes your username and the posts and replies you made from this phone. <a href="${PLAY_DELETE_URL}" target="_blank" rel="noopener">More about deleting your account</a></p>`);
};

actions.forumLeave = async () => {
  if (!confirm('Delete your account?\n\nThis removes your username, your membership, and the posts and replies you made from this phone. It can\'t be undone.\n\nYour tracker, journal and lists stay on this phone.')) return true;
  toast('Deleting your account…');
  let ok = true;
  try {
    const uid = F.uid, mine = S.forum.mine || [];
    // posts started with your username
    const own = await F.db.collection('threads').where('uid', '==', uid).get();
    for (const d of own.docs) { try { await d.ref.delete(); } catch { ok = false; } }
    // anonymous posts this phone knows are yours
    for (const id of mine) {
      try { const ref = F.db.collection('threads').doc(id); const b = F.db.batch(); b.delete(ref); b.delete(ref.collection('owner').doc('o')); await b.commit(); } catch {}
    }
    // replies anywhere
    const all = await F.db.collection('threads').limit(1000).get();
    for (const t of all.docs) {
      try {
        const reps = await t.ref.collection('replies').where('uid', '==', uid).get();
        for (const r of reps.docs) { try { await r.ref.delete(); } catch { ok = false; } }
      } catch {}
    }
    // username, profile and membership
    if (S.forum.name) {
      const batch = F.db.batch();
      batch.delete(F.db.collection('usernames').doc(S.forum.name.toLowerCase()));
      batch.delete(F.db.collection('users').doc(uid));
      batch.delete(F.db.collection('members').doc(uid));
      batch.set(F.db.collection('stats').doc('community'), { members: FV().increment(-1) }, { merge: true });
      try { await batch.commit(); } catch { ok = false; }
    }
    // the anonymous sign-in itself
    try { if (F.auth && F.auth.currentUser) await F.auth.currentUser.delete(); } catch {}
  } catch { ok = false; }
  S.forum.name = ''; S.forum.public = false; S.forum.mine = []; S.forum.follow = []; saveForum();
  F.view = 'home'; F.uid = null; F.ready = null;
  toast(ok ? 'Your account has been deleted' : 'Your account was deleted, but a few posts could not be removed. Please ask us through Contact Shroom Buddies.');
  drawSheet(true);
  return true;
};

/* ================= Why the tracker is here ================= */

const TRACKER_NOTE = `<p><b>This tracker is for people who already use mushrooms.</b></p>
  <p>It helps you keep an honest record of when and how much you take, so you can space out your doses, avoid taking too much, and notice how they affect you, to help avoid negative effects.</p>
  <p>We don't encourage anyone to start. Information in Shroom Buddies is for harm reduction and education, not medical advice. Please know the law where you live.</p>`;
const trackerViewBeforePlay = views.tracker;
views.tracker = () => trackerViewBeforePlay().replace('<div class="card grow tracker-card">',
  `<div class="card grow tracker-card"><button class="tr-note" data-do="trackerNote">🛡️ For people who already use mushrooms, to track safely <span>ⓘ</span></button>`);
actions.trackerNote = () => { openPopup('🛡️ About the tracker', TRACKER_NOTE); return true; };

/* ================= Privacy links in Settings ================= */

(function addPrivacyLinks() {
  const p = ABOUT.find(a => a.id === 'privacy');
  if (p && !p.html.includes(PLAY_PRIVACY_URL)) p.html += `
    <h4>Deleting your account</h4>
    <p>Message Centre → 👤 You → <b>Delete my account</b> removes your username and the posts and replies made from this phone. Your tracker, journal and lists are only on your phone: Settings lets you clear them, or uninstall the app.</p>
    <p><a href="${PLAY_PRIVACY_URL}" target="_blank" rel="noopener">Read the full privacy policy</a> · <a href="${PLAY_DELETE_URL}" target="_blank" rel="noopener">Deleting your account</a></p>`;
})();

document.head.insertAdjacentHTML('beforeend', `<style>
  .agegate #popupClose { display: none; }
  .danger-text { color: #ff8a8a; }
  #popup a { color: var(--gold-hi, #f4cf6e); }
  .tr-note { display: block; width: 100%; margin: 0 0 10px; padding: 7px 12px; border-radius: 12px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); color: inherit; font: inherit; font-size: .8rem; text-align: left; box-shadow: none; }
  .tr-note span { float: right; opacity: .7; }
</style>`);
