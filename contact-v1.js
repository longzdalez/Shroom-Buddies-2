/* Shroom Buddies: ✉️ Contact Shroom Buddies (loaded after colours-v1.js)
   A private conversation with the team, from the Message Centre. Only admins can read it.
   You can send it anonymously (your username isn't shown), and admins can reply.
   Needs the forum (Firebase) switched on; a username isn't needed. */
'use strict';

const CT = { mine: null, all: null, id: null, conv: null, msgs: null, from: 'contact', draft: '', anon: true, unread: 0 };
const CT_VIEWS = ['contact', 'contactNew', 'contactThread', 'contactAdmin'];
const ctName = c => c.anon || !c.name ? '🕶️ Anonymous' : esc(c.name);

/* ----- Loading ----- */
async function ctLoadMine() {
  try { const s = await F.db.collection('contact').where('uid', '==', F.uid).get(); CT.mine = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => tsMs(b.lastAt) - tsMs(a.lastAt)); }
  catch { CT.mine = CT.mine || []; }
  if (F.view === 'contact') drawSheet(true);
}
async function ctLoadAll() {
  try { const s = await F.db.collection('contact').orderBy('lastAt', 'desc').limit(60).get(); CT.all = s.docs.map(d => ({ id: d.id, ...d.data() })); }
  catch { CT.all = CT.all || []; }
  if (F.view === 'contactAdmin') drawSheet(true);
}
async function ctLoadThread() {
  const ref = F.db.collection('contact').doc(CT.id);
  try {
    const [c, m] = await Promise.all([ref.get(), ref.collection('msgs').orderBy('created', 'asc').get()]);
    CT.conv = c.exists ? { id: c.id, ...c.data() } : null; CT.msgs = m.docs.map(d => d.data()).sort((a, b) => tsMs(a.created) - tsMs(b.created));
    // mark as read for whoever is looking
    const admin = F.isAdmin && CT.conv && CT.conv.uid !== F.uid, key = admin ? 'unreadAdmin' : 'unreadUser';
    if (CT.conv && CT.conv[key]) { await ref.update({ [key]: false }).catch(() => {}); CT.conv[key] = false; ctCount(); }
  } catch { CT.conv = null; CT.msgs = []; }
  if (F.view === 'contactThread') drawSheet(true);
}
// the unread count joins the 💬 number
async function ctCount() {
  try {
    await forumConnect();
    let n = 0;
    const mine = await F.db.collection('contact').where('uid', '==', F.uid).get();
    mine.forEach(d => { if (d.data().unreadUser) n++; });
    if (F.isAdmin) { const a = await F.db.collection('contact').where('unreadAdmin', '==', true).get(); n += a.size; CT.adminNew = a.size; }
    CT.unread = n; F.contactUnread = n; setForumCount(); forumDot();
    if (ui.sheet && ui.sheet.type === 'forum' && (F.view === 'home' || !S.forum.name)) drawSheet(true);
  } catch {}
}

/* ----- Views ----- */
function contactCards() {
  return `<button class="card tile-card contact-card" data-do="contactOpen"><span class="tile-icon">✉️</span>
      <span class="tile-main"><span class="tile-label">Contact Shroom Buddies</span><span class="tile-sub">A private message to the team. Only admins can see it, and you can stay anonymous.</span></span>
      ${CT.unread - (CT.adminNew || 0) > 0 ? `<span class="fnew">${CT.unread - (CT.adminNew || 0)} new</span>` : '<span class="chev">›</span>'}</button>
    ${F.isAdmin ? `<button class="card tile-card contact-card admin" data-do="contactAdmin"><span class="tile-icon">📨</span>
      <span class="tile-main"><span class="tile-label">Private messages</span><span class="tile-sub">🛡️ Admins only: messages sent to the team</span></span>
      ${CT.adminNew ? `<span class="fnew">${CT.adminNew} new</span>` : '<span class="chev">›</span>'}</button>` : ''}`;
}
function contactList() {
  const list = CT.mine;
  return `<h2 class="ct-h">✉️ Contact Shroom Buddies</h2>
    <p class="muted small-text">Questions, worries, feedback or anything you'd rather not post in the forum. Only the Shroom Buddies admins can read these.</p>
    <button class="wide" data-do="contactNew">✍️ New message</button>
    ${list === null ? loadingHTML : list.length ? `<div class="sec">Your messages</div>${list.map(c => `<button class="card tile-card ${c.unreadUser ? 'new' : ''}" data-do="contactThread" data-id="${esc(c.id)}">
      <span class="tile-main"><span class="tile-label">${esc(c.preview || 'Message')}</span><span class="tile-sub">${c.anon ? '🕶️ Sent anonymously' : 'As ' + esc(c.name)} · ${c.lastBy === 'admin' ? '🍄 Team replied' : 'Sent'} · ${ago(c.lastAt)}</span></span>
      ${c.unreadUser ? '<span class="fnew">reply</span>' : '<span class="chev">›</span>'}</button>`).join('')}` : ''}`;
}
function contactNewHTML() {
  const named = !!S.forum.name, anon = !named || CT.anon;
  return `<h2 class="ct-h">✍️ New message to Shroom Buddies</h2>
    <p class="muted small-text">Only the Shroom Buddies admins will see this. Please don't include anything that could identify you if you want to stay anonymous.</p>
    <textarea id="ctBody" data-ctkeep="1" placeholder="Write your message…" maxlength="2000" style="min-height:140px">${esc(CT.draft)}</textarea>
    ${named ? `<label class="check-line"><input type="checkbox" id="ctAnon" ${anon ? 'checked' : ''} data-change="contactAnon"> 🕶️ Send anonymously <small class="muted">(your username isn't shown)</small></label>`
      : '<p class="small-text muted">🕶️ This will be sent anonymously.</p>'}
    <button class="wide mt" data-do="contactSend">📨 Send privately</button>`;
}
function bubble(m, adminView) {
  const team = m.from === 'admin';
  const who = team ? `🍄 Shroom Buddies${adminView && m.by ? ` <small class="muted">(${esc(m.by)})</small>` : ''}` : adminView ? ctName(CT.conv || {}) : 'You';
  const right = adminView ? team : !team;
  return `<div class="ct-msg ${right ? 'me' : ''} ${team ? 'team' : ''}"><div class="fmeta">${who} · ${ago(m.created)}</div><div class="ct-text">${esc(m.body)}</div></div>`;
}
function contactThreadHTML() {
  const c = CT.conv, adminView = F.isAdmin && c && c.uid !== F.uid;
  if (CT.msgs === null) return loadingHTML;
  if (!c) return '<div class="card muted">This conversation has been removed.</div>';
  return `<h2 class="ct-h">${adminView ? `📨 From ${ctName(c)}` : '✉️ Shroom Buddies'}</h2>
    <p class="muted small-text">${adminView ? '🛡️ Private: only admins can see this. Your reply shows as "Shroom Buddies".' : 'Private: only the Shroom Buddies admins can see this conversation.'}</p>
    <div class="ct-thread">${CT.msgs.map(m => bubble(m, adminView)).join('')}</div>
    <textarea id="ctBody" data-ctkeep="1" placeholder="${adminView ? 'Reply as Shroom Buddies…' : 'Write a reply…'}" maxlength="2000">${esc(CT.draft)}</textarea>
    <button class="wide mt" data-do="contactReply">📨 Send</button>
    ${adminView ? '<button class="ghost wide mt" data-do="contactDelete">🗑 Delete this conversation</button>' : ''}`;
}
function contactAdminHTML() {
  const list = CT.all;
  return `<h2 class="ct-h">📨 Private messages</h2><p class="muted small-text">🛡️ Messages sent to the team. Only admins can see these.</p>
    ${list === null ? loadingHTML : list.length ? list.map(c => `<button class="card tile-card ${c.unreadAdmin ? 'new' : ''}" data-do="contactThread" data-id="${esc(c.id)}" data-from="admin">
      <span class="tile-main"><span class="tile-label">${esc(c.preview || 'Message')}</span><span class="tile-sub">${ctName(c)} · ${c.lastBy === 'admin' ? 'replied' : 'waiting for a reply'} · ${ago(c.lastAt)}</span></span>
      ${c.unreadAdmin ? '<span class="fnew">new</span>' : '<span class="chev">›</span>'}</button>`).join('') : '<div class="card muted">No messages yet.</div>'}`;
}

const forumBodyBeforeContact = forumBody;
forumBody = function () {
  if (F.db && !F.error && CT_VIEWS.includes(F.view)) {
    if (F.view === 'contactNew') return contactNewHTML();
    if (F.view === 'contactThread') return contactThreadHTML();
    if (F.view === 'contactAdmin') return F.isAdmin ? contactAdminHTML() : '';
    return contactList();
  }
  const h = forumBodyBeforeContact();
  if (!F.db || F.error) return h;
  if (!S.forum.name) return contactCards() + h;   // no username needed to contact the team
  return F.view === 'home' ? h.replace('<div class="sec">Topics</div>', contactCards() + '<div class="sec">Topics</div>') : h;
};
const forumSheetBeforeContact = sheets.forum;
sheets.forum = () => { const out = forumSheetBeforeContact(); if (CT_VIEWS.includes(F.view)) out.back = 'contactBack'; return out; };

/* ----- Actions ----- */
const ctGo = view => { stopLive(); CT.draft = ''; F.view = view; drawSheet(true); $('#sheetBody') && ($('#sheetBody').scrollTop = 0); };
const keepDraft = () => { const b = $('#ctBody'); if (b) CT.draft = b.value; };
Object.assign(actions, {
  contactOpen: () => { CT.mine = null; ctGo('contact'); ctLoadMine(); return true; },
  contactAdmin: () => { CT.all = null; ctGo('contactAdmin'); ctLoadAll(); return true; },
  contactNew: () => { CT.anon = true; ctGo('contactNew'); setTimeout(() => $('#ctBody') && $('#ctBody').focus(), 60); return true; },
  contactThread: d => { CT.id = d.id; CT.from = d.from === 'admin' ? 'contactAdmin' : 'contact'; CT.conv = null; CT.msgs = null; ctGo('contactThread'); ctLoadThread(); return true; },
  contactBack: () => {
    keepDraft();
    if (F.view === 'contactThread') { F.view = CT.from; CT.draft = ''; CT.from === 'contactAdmin' ? ctLoadAll() : ctLoadMine(); }
    else if (F.view === 'contactNew') { F.view = 'contact'; ctLoadMine(); }
    else { F.view = 'home'; if (S.forum.name) loadLatest(); }
    drawSheet(true); return true;
  },
  contactSend: async (d, el) => {
    const body = ($('#ctBody').value || '').trim(); if (!body) { toast('Write your message first'); return true; }
    const anon = !S.forum.name || ($('#ctAnon') ? $('#ctAnon').checked : true);
    el.disabled = true;
    try {
      const ref = F.db.collection('contact').doc(), batch = F.db.batch(), now = FV().serverTimestamp();
      batch.set(ref, { uid: F.uid, name: anon ? '' : S.forum.name, anon, created: now, lastAt: now, lastBy: 'user', unreadAdmin: true, unreadUser: false, preview: body.slice(0, 120) });
      batch.set(ref.collection('msgs').doc(), { from: 'user', body, by: '', created: now });
      await batch.commit();
      CT.draft = ''; sparkleFrom(el, 14, 50); buzz(); toast('📨 Sent privately to the Shroom Buddies team');
      CT.id = ref.id; CT.from = 'contact'; F.view = 'contactThread'; CT.msgs = null; drawSheet(true); ctLoadThread();
    } catch { el.disabled = false; toast('Could not send. Check your internet and try again.'); }
    return true;
  },
  contactReply: async (d, el) => {
    const body = ($('#ctBody').value || '').trim(); if (!body || !CT.conv) { toast('Write your reply first'); return true; }
    const admin = F.isAdmin && CT.conv.uid !== F.uid, ref = F.db.collection('contact').doc(CT.id), now = FV().serverTimestamp();
    el.disabled = true;
    try {
      const batch = F.db.batch();
      batch.set(ref.collection('msgs').doc(), { from: admin ? 'admin' : 'user', body, by: admin ? (S.forum.name || '').slice(0, 30) : '', created: now });
      batch.update(ref, admin ? { lastAt: now, lastBy: 'admin', unreadUser: true, unreadAdmin: false, preview: body.slice(0, 120) }
        : { lastAt: now, lastBy: 'user', unreadAdmin: true, unreadUser: false, preview: body.slice(0, 120) });
      await batch.commit();
      CT.draft = ''; buzz(); toast('📨 Sent'); ctLoadThread();
    } catch { el.disabled = false; toast('Could not send. Check your internet and try again.'); }
    return true;
  },
  contactDelete: async () => {
    if (!confirmDel('this conversation')) return true;
    try {
      const ref = F.db.collection('contact').doc(CT.id), msgs = await ref.collection('msgs').get(), batch = F.db.batch();
      msgs.forEach(m => batch.delete(m.ref)); batch.delete(ref); await batch.commit();
      toast('Conversation deleted'); F.view = 'contactAdmin'; ctLoadAll(); ctCount();
    } catch { toast('Could not delete. Check your internet and try again.'); }
    return true;
  },
});
changes.contactAnon = (d, el) => { CT.anon = el.checked; return true; };

// keep what's typed when the sheet redraws
const drawSheetBeforeContact = drawSheet;
drawSheet = function (...a) { keepDraft(); return drawSheetBeforeContact(...a); };

(async () => {
  if (!(await forumConfigLoaded())) return;
  setTimeout(ctCount, 5500); setInterval(ctCount, 3 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ctCount(); });
})();

document.head.insertAdjacentHTML('beforeend', `<style>
  .contact-card { border-color: rgba(244, 207, 110, .6); background: linear-gradient(135deg, rgba(244, 207, 110, .14), rgba(8, 18, 40, .3)); }
  .contact-card.admin { border-style: dashed; }
  .ct-h { margin: 4px 0 6px; }
  .ct-thread { display: flex; flex-direction: column; gap: 8px; margin: 12px 0; }
  .ct-msg { max-width: 86%; align-self: flex-start; padding: 10px 12px; border-radius: 16px 16px 16px 4px; background: rgba(8, 18, 40, .45); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); }
  .ct-msg.me { align-self: flex-end; border-radius: 16px 16px 4px 16px; background: rgba(244, 207, 110, .14); border-color: rgba(244, 207, 110, .45); }
  .ct-msg.team .fmeta { color: var(--gold, #f4cf6e); }
  .ct-text { white-space: pre-wrap; line-height: 1.45; overflow-wrap: anywhere; }
</style>`);
