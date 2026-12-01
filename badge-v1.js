/* Shroom Buddies: the number on the 💬 button = new posts by anyone since you last opened the Message Centre.
   New topics and replies both count. It clears as soon as you open it (no need to read them).
   Loaded after forum-v1.js. */
'use strict';

F.newPosts = 0;
const countOn = () => S.prefs.forumCount !== false;   // can be switched off in Settings
const showForumCountRaw = setForumCount;
const showForumCount = n => showForumCountRaw(countOn() ? n : 0);
const forumTotal = () => (F.newPosts || 0) + (F.contactUnread || 0);   // new posts + unread private messages
setForumCount = () => showForumCount(forumTotal());   // older checks (replies to your posts) now just show this number

// the badge can show up to 99
const forumDot = () => { const dot = document.querySelector('#forumBtn .chat-dot'); if (dot && countOn() && forumTotal() > 9) dot.textContent = forumTotal() > 99 ? '99+' : forumTotal(); };
const lastOpened = () => { if (!S.forum.opened) { S.forum.opened = Date.now(); saveForum(); } return S.forum.opened; };
const mine = p => (p.uid && p.uid === F.uid) || (p.name && p.name === S.forum.name);

async function countNewPosts() {
  if (!S.forum.name || document.hidden || (ui.sheet && ui.sheet.type === 'forum')) return;
  try {
    await forumConnect();
    const since = firebase.firestore.Timestamp.fromMillis(lastOpened());
    const snap = await F.db.collection('threads').where('lastAt', '>', since).orderBy('lastAt', 'desc').limit(20).get();
    let n = 0;
    for (const doc of snap.docs) {
      const t = doc.data();
      if (t.hidden) continue;
      if (tsMs(t.created) > lastOpened() && !mine(t)) n++;   // a new topic
      if ((t.replyCount || 0) > 0) {
        const r = await doc.ref.collection('replies').where('created', '>', since).get();
        r.forEach(x => { const p = x.data(); if (!p.hidden && !mine(p)) n++; });   // new replies
      }
    }
    F.newPosts = n; setForumCount(); forumDot();
  } catch {}
}

function clearForumCount() {
  S.forum.opened = Date.now(); saveForum();
  F.newPosts = 0; setForumCount(); forumDot();
}

// opening the Message Centre clears the number; closing it again starts the count afresh
const openForumBeforeBadge = openForum;
openForum = function (fromEl) { clearForumCount(); return openForumBeforeBadge(fromEl); };
const closeSheetBeforeBadge = closeSheet;
closeSheet = function (fromBack) { const wasForum = ui.sheet && ui.sheet.type === 'forum'; const r = closeSheetBeforeBadge(fromBack); if (wasForum) clearForumCount(); return r; };
// the 💬 button was wired to the old openForum: rewire it
(() => {
  const b = document.getElementById('forumBtn'); if (!b) return;
  const fresh = b.cloneNode(true); b.replaceWith(fresh);
  fresh.addEventListener('click', e => { buzz(8); sparkleFrom(e.currentTarget, 8, 36); openForum(e.currentTarget); });
})();

/* ----- Settings: switch the number on or off ----- */
const settingsBodyBeforeCount = settingsBody;
settingsBody = function () {
  const h = settingsBodyBeforeCount(); if (!forumConfig()) return h;
  const on = countOn();
  const card = `<div class="card"><h2>🔢 Message Centre number</h2><p class="muted">Show a number on 💬 (and on the app icon) when there are new posts.</p>
    <button class="switch-row ${on ? 'on' : ''}" data-do="forumCountToggle" aria-pressed="${on}"><span>${on ? 'On: numbers show' : 'Off: no numbers'}</span><i class="sw"><b></b></i></button></div>`;
  const at = h.indexOf('<div class="card"><h2>💾 Backup</h2>');
  return at >= 0 ? h.slice(0, at) + card + h.slice(at) : h + card;
};
actions.forumCountToggle = () => {
  S.prefs.forumCount = !countOn(); save('prefs');
  setForumCount(); forumDot();
  toast(countOn() ? '🔢 Numbers on' : 'Numbers off. 💬 stays quiet.');
};
document.head.insertAdjacentHTML('beforeend', `<style>
  .switch-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 14px; border-radius: 16px; text-align: left; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.3)); box-shadow: none; color: inherit; }
  .switch-row span { flex: 1; }
  .switch-row .sw { position: relative; width: 50px; height: 28px; border-radius: 99px; background: rgba(255,255,255,.15); transition: .25s; flex: none; }
  .switch-row .sw b { position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; transition: .25s; }
  .switch-row.on .sw { background: var(--orange, #ff8a3d); box-shadow: 0 0 10px rgba(255, 138, 61, .6); }
  .switch-row.on .sw b { left: 25px; }
</style>`);

(async () => {
  if (!(await forumConfigLoaded())) return;
  setTimeout(countNewPosts, 5000);
  setInterval(countNewPosts, 3 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) countNewPosts(); });
})();
