/* Shroom Buddies: suggestions for everyone, checked by an admin first (loaded after badge-v1.js)
   - Anyone can suggest a reel, book, film, study… for everyone. It waits in the admins' inbox.
   - Admins approve (it then shows for everyone) or decline, from 📥 Admin inbox in Settings.
   - Admins can add other admins by username or with an invite link, and remove them.
   Needs the forum (Firebase) switched on. */
'use strict';

const SH = { inbox: null, admins: null, approved: [], pending: 0, msg: '' };
const shOn = () => !!forumConfig();
const KIND_NAME = { reel: ['🎬', 'Reel'] };
const kindLabel = x => {
  if (x.kind === 'reel') { const f = reelFolders().find(r => r.id === x.cat); return ['🎬', 'Reel' + (f ? ' · ' + f.name : '')]; }
  const L = linkFolders().find(l => l.id === x.cat) || LINK_LISTS.find(l => l.id === x.cat) || { icon: '🔗', title: 'Related Material' }; return [L.icon, L.title];
};
const myName = () => S.forum.name || '';

/* ================= Suggesting ================= */
async function suggest(item) {
  try {
    await forumConnect();
    await F.db.collection('submissions').add({ ...item, uid: F.uid, name: myName(), created: FV().serverTimestamp() });
    toast('🌍 Sent. An admin will check it, then everyone can see it.');
  } catch (e) { toast(e && e.message === 'off' ? 'Sharing with everyone isn\'t switched on yet.' : 'Could not send. Check your internet and try again.'); }
}
const suggestBox = id => shOn() ? `<label class="check-line"><input type="checkbox" id="${id}"> 🌍 Suggest it for everyone <small class="muted">(an admin checks it first)</small></label>` : '';

// reels: a tick box under "Add a reel" (inside a reel folder)
const reelsSheetBeforeShared = sheets.reels;
sheets.reels = s => {
  const out = reelsSheetBeforeShared(s);
  out.body = out.body.replace(/<button class="wide" data-do="reelAdd"/, suggestBox('reelSuggest') + '<button class="wide" data-do="reelAdd"');
  const fid = ui.reelFolder, mine = fid ? SH.approved.filter(x => x.kind === 'reel' && (x.cat || DEFAULT_REEL_FOLDER) === fid) : [];
  if (F.isAdmin && mine.length) out.body += `<div class="card admin-shared"><h2>🛡️ Community reels</h2><p class="muted small-text">Approved suggestions in this folder. Remove one to take it away for everyone.</p>
    ${mine.map(x => `<div class="sh-row"><span>${esc(x.title || x.url)}</span><button class="ghost small" data-do="shRemove" data-id="${x._sid}">🗑</button></div>`).join('')}</div>`;
  return out;
};
const reelAddBeforeShared = actions.reelAdd;
actions.reelAdd = (d, el) => {
  const box = $('#reelSuggest'), send = box && box.checked, url = $('#reelUrl').value.trim(), title = $('#reelTitle').value.trim();
  const folder = d.folder || ui.reelFolder || DEFAULT_REEL_FOLDER;
  const r = reelAddBeforeShared(d, el);
  if (send && reelInfo(url)) suggest({ kind: 'reel', cat: String(folder).slice(0, 40), url, title: title.slice(0, 120), material: '', author: '', notes: '' });
  return r;
};

// books, films, studies…: a tick box in "Add an entry"
const linksBodyBeforeShared = linksBody;
linksBody = function (cat) {
  let h = linksBodyBeforeShared(cat);
  if (!ui.linkEdit) h = h.replace('<div class="row"><button class="ghost" data-do="linkCancel">', suggestBox('lSuggest') + '<div class="row"><button class="ghost" data-do="linkCancel">');
  const mine = SH.approved.filter(x => x.kind === 'link' && x.cat === cat);
  if (F.isAdmin && mine.length) h += `<div class="card admin-shared mt"><h2>🛡️ Community additions</h2><p class="muted small-text">Approved suggestions. Remove one to take it away for everyone.</p>
    ${mine.map(x => `<div class="sh-row"><span>${esc(x.material)}</span><button class="ghost small" data-do="shRemove" data-id="${x._sid}">🗑</button></div>`).join('')}</div>`;
  return h;
};
const linkSaveBeforeShared = actions.linkSave;
actions.linkSave = (d, el) => {
  const box = $('#lSuggest'), send = box && box.checked;
  const x = { material: $('#lMat').value.trim(), author: $('#lAuth').value.trim(), url: $('#lUrl').value.trim(), notes: $('#lNotes').value.trim() };
  const r = linkSaveBeforeShared(d, el);
  if (send && x.material && (!x.url || okLink(x.url))) suggest({ kind: 'link', cat: String(d.cat).slice(0, 40), title: '', material: x.material.slice(0, 200), author: x.author.slice(0, 200), url: x.url.slice(0, 500), notes: x.notes.slice(0, 1000) });
  return r;
};

/* ================= Showing approved suggestions to everyone ================= */
async function loadApproved() {
  if (!shOn()) return;
  try {
    await forumConnect();
    const snap = await F.db.collection('shared').orderBy('approved', 'desc').limit(300).get();
    SH.approved = snap.docs.map(d => ({ ...d.data(), _sid: d.id }));
  } catch { return; }
  if (ui.sheet && (ui.sheet.type === 'reels' || ui.sheet.type === 'links')) drawSheet();
  draw('guides');
}
const approvedReels = id => SH.approved.filter(x => x.kind === 'reel' && (x.cat || DEFAULT_REEL_FOLDER) === id).map(x => ({ url: x.url, title: x.title, folder: id }));
const approvedLinks = cat => SH.approved.filter(x => x.kind === 'link' && x.cat === cat)
  .map(x => ({ id: 'appr:' + x._sid, material: x.material, author: x.author, url: x.url, notes: x.notes, shared: true }));
const reelsInBeforeShared = reelsIn;
reelsIn = function (id) {
  const list = reelsInBeforeShared(id), urls = new Set(list.map(r => r.url));
  return [...approvedReels(id).filter(r => !urls.has(r.url)), ...list];
};
const linkRowsBeforeShared = linkRows;
linkRows = function (cat) {
  const list = linkRowsBeforeShared(cat), seen = new Set(list.map(linkKey));
  return [...list, ...approvedLinks(cat).filter(x => !seen.has(linkKey(x)))];
};
const findLinkBeforeShared = findLink;
findLink = function (cat, id) { return String(id).startsWith('appr:') ? approvedLinks(cat).find(x => x.id === id) : findLinkBeforeShared(cat, id); };
const loadSharedBeforeApproved = loadShared;
loadShared = async function () { await loadSharedBeforeApproved(); loadApproved(); };

/* ================= 📥 Admin inbox, in Settings ================= */
async function loadInbox() {
  try {
    await forumConnect();
    if (!F.isAdmin) { SH.inbox = []; return; }
    const snap = await F.db.collection('submissions').orderBy('created', 'asc').limit(100).get();
    SH.inbox = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    setPending(SH.inbox.length);
  } catch { SH.inbox = SH.inbox || []; }
}
async function loadAdmins() {
  try { const snap = await F.db.collection('admins').get(); SH.admins = snap.docs.map(d => ({ ...d.data(), id: d.id })); } catch { SH.admins = []; }
}
function setPending(n) {
  SH.pending = n;
  const b = $('#settingsBtn'); if (!b) return;
  let dot = b.querySelector('.admin-dot');
  if (!dot) { dot = document.createElement('i'); dot.className = 'admin-dot'; b.appendChild(dot); }
  dot.textContent = n > 99 ? '99+' : n; b.classList.toggle('has-pending', n > 0);
}
function inboxItem(x) {
  const [icon, what] = kindLabel(x), title = x.kind === 'reel' ? (x.title || 'A reel') : x.material;
  return `<div class="inbox-item"><div class="ii-what">${icon} ${esc(what)} · <span class="muted">from ${esc(x.name || 'someone without a username')} · ${ago(x.created)}</span></div>
    <div class="ii-title">${esc(title)}</div>
    ${x.author ? `<div class="muted small-text">${esc(x.author)}</div>` : ''}
    ${x.notes ? `<div class="small-text ii-notes">${esc(x.notes)}</div>` : ''}
    ${okLink(x.url) ? `<a class="btn small ii-open" href="${esc(x.url)}" target="_blank" rel="noopener">${x.kind === 'reel' ? '▶ Watch' : '🔗 Open link'}</a>` : ''}
    <div class="row mt"><button class="ghost" data-do="shDecline" data-id="${x.id}">✕ Decline</button><button data-do="shApprove" data-id="${x.id}">✓ Approve for everyone</button></div></div>`;
}
function adminInboxCards() {
  if (!shOn()) return '';
  if (!F.isAdmin) return isAdmin() ? `<div class="card"><h2>📥 Admin inbox</h2><p class="muted">Suggestions from users will arrive here once you're set up as admin in Firebase. Your forum ID: <code>${esc(F.uid || 'connecting…')}</code></p></div>` : '';
  const list = SH.inbox, admins = SH.admins || [];
  return `<div class="card inbox-card"><h2>📥 Admin inbox ${list && list.length ? `<span class="inbox-count">${list.length}</span>` : ''}</h2>
      <p class="muted small-text">Reels, books, films and more that people have suggested for everyone. Nothing shows to others until an admin approves it.</p>
      ${list === null ? '<p class="muted">Loading…</p>' : list.length ? list.map(inboxItem).join('') : '<p class="muted">All clear: nothing waiting ✨</p>'}
      <button class="ghost wide mt" data-do="shRefresh">↻ Check again</button></div>
    <div class="card"><h2>🛡️ Admins</h2><p class="muted small-text">Admins can check suggestions and look after the forum.</p>
      ${admins.map(a => `<div class="sh-row"><span>${esc(a.name || (a.by ? 'No username' : 'Owner'))}${a.id === F.uid ? ' <small class="muted">(you)</small>' : ''}</span>
        ${a.by && a.id !== F.uid ? `<button class="ghost small" data-do="shAdminRemove" data-id="${a.id}">Remove</button>` : ''}</div>`).join('')}
      <div class="label-small mt">Add someone by their forum username</div>
      <div class="row"><input id="shAdminName" placeholder="Username" autocomplete="off" autocapitalize="off"><button class="fit" data-do="shAdminAdd">Add</button></div>
      <div class="label-small mt">Or send them an admin link (works once, for 7 days)</div>
      <button class="ghost wide" data-do="shInvite">🔗 Create an admin link</button>
      ${SH.msg ? `<p class="small-text mt">${SH.msg}</p>` : ''}</div>`;
}
const settingsBodyBeforeShared = settingsBody;
settingsBody = function () {
  const h = settingsBodyBeforeShared(), at = h.lastIndexOf('<div class="card"><h2>🔐 Admin</h2>');
  return at >= 0 ? h.slice(0, at) + adminInboxCards() + h.slice(at) : h + adminInboxCards();
};
const openSheetBeforeShared = openSheet;
openSheet = function (s, el) {
  const r = openSheetBeforeShared(s, el);
  if (s.type === 'settings' && shOn()) { SH.msg = ''; Promise.all([loadInbox(), F.isAdmin ? loadAdmins() : null]).then(() => F.isAdmin && !SH.admins ? loadAdmins() : null).then(() => { if (ui.sheet && ui.sheet.type === 'settings') drawSheet(true); }); }
  return r;
};
const redrawSettings = () => { if (ui.sheet && ui.sheet.type === 'settings') drawSheet(true); };

Object.assign(actions, {
  shRefresh: () => { SH.inbox = null; redrawSettings(); loadInbox().then(redrawSettings); return true; },
  shApprove: async (d, el) => {
    const x = (SH.inbox || []).find(i => i.id === d.id); if (!x) return true;
    try {
      const batch = F.db.batch();
      batch.set(F.db.collection('shared').doc(), { kind: x.kind, cat: x.cat || '', url: x.url || '', title: x.title || '', material: x.material || '', author: x.author || '',
        notes: x.notes || '', from: x.name || '', approved: FV().serverTimestamp(), by: F.uid });
      batch.delete(F.db.collection('submissions').doc(x.id));
      await batch.commit();
      SH.inbox = SH.inbox.filter(i => i.id !== x.id); setPending(SH.inbox.length);
      sparkleFrom(el, 14, 50); buzz(); toast('✓ Approved. Everyone can see it now.');
      loadApproved();
    } catch { toast('Could not approve. Check your internet and try again.'); }
    redrawSettings(); return true;
  },
  shDecline: async d => {
    if (!confirmDel('this suggestion')) return true;
    try { await F.db.collection('submissions').doc(d.id).delete(); SH.inbox = SH.inbox.filter(i => i.id !== d.id); setPending(SH.inbox.length); toast('Declined'); }
    catch { toast('Could not decline. Check your internet and try again.'); }
    redrawSettings(); return true;
  },
  shRemove: async d => {
    if (!confirmDel('it for everyone')) return true;
    try { await F.db.collection('shared').doc(d.id).delete(); SH.approved = SH.approved.filter(x => x._sid !== d.id); toast('Removed for everyone'); }
    catch { toast('Could not remove. Check your internet and try again.'); return true; }
    drawSheet(true); return true;
  },
  shAdminAdd: async () => {
    const name = ($('#shAdminName').value || '').trim(); if (!name) { toast('Type their username first'); return true; }
    try {
      const u = await F.db.collection('usernames').doc(name.toLowerCase()).get();
      if (!u.exists) { SH.msg = `There's no username "${esc(name)}". Check the spelling, or send them an admin link instead.`; redrawSettings(); return true; }
      await F.db.collection('admins').doc(u.data().uid).set({ name: u.data().name, by: F.uid, added: FV().serverTimestamp() });
      SH.msg = `🛡️ ${esc(u.data().name)} is now an admin.`; await loadAdmins();
    } catch { SH.msg = 'Could not add them. Check your internet and try again.'; }
    redrawSettings(); return true;
  },
  shAdminRemove: async d => {
    const a = (SH.admins || []).find(x => x.id === d.id); if (!a || !confirmDel(a.name || 'this admin')) return true;
    try { await F.db.collection('admins').doc(d.id).delete(); await loadAdmins(); toast('Admin removed'); } catch { toast('Could not remove. Check your internet and try again.'); }
    redrawSettings(); return true;
  },
  shInvite: async () => {
    try {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
      await F.db.collection('invites').doc(code).set({ by: F.uid, expires: firebase.firestore.Timestamp.fromMillis(Date.now() + 7 * 864e5) });
      const link = location.origin + location.pathname + '?admin=' + code;
      if (navigator.share) { try { await navigator.share({ title: 'Shroom Buddies admin', text: 'Open this to become a Shroom Buddies admin:', url: link }); } catch {} }
      const copied = await copyText(link);
      SH.msg = `${copied ? '📋 Link copied. ' : ''}Send this to the person you want as admin. It works once, for 7 days:<br><code class="sh-link">${esc(link)}</code>`;
    } catch { SH.msg = 'Could not create a link. Check your internet and try again.'; }
    redrawSettings(); return true;
  },
});

/* ================= Opening an admin link ================= */
(async () => {
  const code = new URLSearchParams(location.search).get('admin');
  if (!code) return;
  history.replaceState(null, '', location.pathname);
  try {
    await forumConnect();
    if (!F.isAdmin) {
      await F.db.collection('admins').doc(F.uid).set({ name: myName(), by: 'invite', invite: code, added: FV().serverTimestamp() });
      await F.db.collection('invites').doc(code).delete().catch(() => {});
      F.isAdmin = true;
    }
    openPopup('🛡️ You\'re an admin', `<p>Welcome! You can now check suggestions from other users in <b>⚙️ Settings → 📥 Admin inbox</b>, and look after the forum.</p><button class="wide mt" data-do="closePopup">Lovely</button>`);
  } catch (e) { toast(e && e.message === 'off' ? 'Admin links work once the forum is switched on.' : 'That admin link has expired or was already used. Ask for a new one.'); }
})();

/* ================= The number on ⚙️ for admins ================= */
(async () => {
  if (!(await forumConfigLoaded())) return;
  const check = async () => { if (document.hidden) return; try { await forumConnect(); if (!F.isAdmin) return; const s = await F.db.collection('submissions').limit(100).get(); setPending(s.size); } catch {} };
  setTimeout(check, 6000); setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();

document.head.insertAdjacentHTML('beforeend', `<style>
  #settingsBtn { position: relative; }
  #settingsBtn .admin-dot { position: absolute; top: -3px; right: -4px; min-width: 18px; padding: 2px 5px; border-radius: 99px; font: 700 10px/14px system-ui, sans-serif; font-style: normal; color: #fff; text-align: center;
    background: var(--orange, #ff8a3d); box-shadow: 0 0 8px var(--orange, #ff8a3d), 0 0 0 2px rgba(10, 22, 48, .9); opacity: 0; transform: scale(0); transition: .3s; }
  #settingsBtn.has-pending .admin-dot { opacity: 1; transform: scale(1); }
  .inbox-count { display: inline-block; min-width: 22px; padding: 1px 7px; margin-left: 6px; border-radius: 99px; background: var(--orange, #ff8a3d); color: #fff; font: 700 .8rem/1.4 system-ui, sans-serif; vertical-align: middle; }
  .inbox-item { padding: 12px; margin: 10px 0; border-radius: 16px; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.3)); }
  .ii-what { font-size: .8rem; margin-bottom: 4px; }
  .ii-title { font-weight: 700; font-size: 1.02rem; color: var(--gold-hi, #fff2c2); }
  .ii-notes { margin-top: 6px; line-height: 1.45; white-space: pre-wrap; }
  .ii-open { margin-top: 8px; display: inline-block; }
  .sh-row { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--line-soft, rgba(244,207,110,.15)); }
  .sh-row span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .sh-link { display: block; margin-top: 6px; padding: 8px; border-radius: 10px; background: rgba(0,0,0,.25); overflow-wrap: anywhere; font-size: .78rem; }
  .check-line small { font-size: .76rem; }
</style>`);
