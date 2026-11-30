/* Shroom Buddies: the number on the 💬 button = new posts by anyone since you last opened the Message Centre.
   New topics and replies both count. It clears as soon as you open it (no need to read them).
   Loaded after forum-v1.js. */
'use strict';

F.newPosts = 0;
const showForumCount = setForumCount;
setForumCount = () => showForumCount(F.newPosts);   // older checks (replies to your posts) now just show this number

// the badge can show up to 99
const forumDot = () => { const dot = document.querySelector('#forumBtn .chat-dot'); if (dot && F.newPosts > 9) dot.textContent = F.newPosts > 99 ? '99+' : F.newPosts; };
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
    F.newPosts = n; showForumCount(n); forumDot();
  } catch {}
}

function clearForumCount() {
  S.forum.opened = Date.now(); saveForum();
  F.newPosts = 0; showForumCount(0);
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

(async () => {
  if (!(await forumConfigLoaded())) return;
  setTimeout(countNewPosts, 5000);
  setInterval(countNewPosts, 3 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) countNewPosts(); });
})();
