/* Shroom Buddies: Personal Experiences (bottom of the Guides page).
   Loaded after folders-v1.js. Stories are forum posts in the "stories" topic, so they get replies,
   reporting and moderation for free, and can be shared by username or anonymously.
   Writing works without the forum: the draft is kept on the phone and can be saved to the Journal. */
'use strict';

// Gentle prompts, not questions. Every one is optional.
const STORY_PROMPTS = [
  { k: 'before', icon: '🌑', title: 'Where I was', starters: ['Before this, life felt like…', 'What brought me to mushrooms was…', 'I was carrying…'] },
  { k: 'hope', icon: '🕯️', title: 'What I was hoping for', starters: ['I hoped to…', 'My intention was…', 'Part of me wanted to understand…'] },
  { k: 'journey', icon: '🌀', title: 'The experience', starters: ['What I remember most is…', 'The moment that stayed with me was…', 'I felt… and then…'] },
  { k: 'shift', icon: '🌱', title: 'What shifted', starters: ['Since then, I\'ve noticed…', 'Something that feels different now is…', 'People around me have said…'] },
  { k: 'support', icon: '🧘', title: 'What helped me along the way', starters: ['What helped me make sense of it was…', 'Practices that supported me…', 'The people who were there…'] },
  { k: 'words', icon: '💛', title: 'For someone just starting out', starters: ['If you\'re where I was…', 'Something I wish I\'d known…', 'Be gentle with yourself because…'] },
];
const STORY_MAX = 3800;   // leaves room for headings inside the forum's 4000-character limit

// the matching forum topic (placed after Progress & Graphs)
if (typeof FORUM_TOPICS !== 'undefined' && !FORUM_TOPICS.some(t => t.id === 'stories')) {
  const at = FORUM_TOPICS.findIndex(t => t.id === 'progress') + 1;
  FORUM_TOPICS.splice(at || FORUM_TOPICS.length, 0, { id: 'stories', icon: '🌱', title: 'Personal Experiences', about: 'How mushrooms have helped people. Write yours from Guides → Personal Experiences.' });
}

S.storyDraft = store.get('storyDraft', {});   // {title, before, hope, ...} kept on this phone until shared or saved
const saveDraft = () => save('storyDraft');
ui.storyView = 'list';     // list | write | founders | founder | founderEdit
ui.founders = null;        // founders.json {stories: [{title, text}, {title, text}]}
ui.founderAt = 0;          // which founder story is open
S.founderDrafts = store.get('founderDrafts', [{}, {}]);   // the admin's drafts, on this phone only
ui.stories = null;         // loaded stories, or null while loading
ui.storyAnon = false;

const forumIsOn = () => !!(typeof forumConfig === 'function' && forumConfig());
const storyText = d => STORY_PROMPTS.filter(p => (d[p.k] || '').trim()).map(p => `${p.icon} ${p.title}\n${d[p.k].trim()}`).join('\n\n');
const draftLength = () => storyText(S.storyDraft).length;
// a short preview without the prompt headings
const snippet = (text, n) => { const heads = new Set(STORY_PROMPTS.map(p => `${p.icon} ${p.title}`));
  return String(text || '').split('\n').filter(l => l.trim() && !heads.has(l.trim())).join(' ').slice(0, n); };

/* ----- Guides page: the tile at the bottom ----- */
const guidesViewBeforeStories = views.guides;
views.guides = () => guidesViewBeforeStories() + `<div class="heading">Personal Experiences</div>
  <button class="card tile-card big-tile story-tile" data-do="openSheet" data-sheet="stories"><span class="tile-icon">🌱</span>
    <span class="tile-main"><span class="tile-label">Personal Experiences</span><span class="tile-sub">How mushrooms have helped people. Read, or share your own, anonymously if you like.</span></span><span class="chev">›</span></button>`;

/* ----- The Personal Experiences panel ----- */
sheets.stories = () => {
  const v = ui.storyView;
  const body = v === 'write' ? storyWriteBody() : v === 'founders' ? foundersBody() : v === 'founder' ? founderReadBody()
    : v === 'founderEdit' ? founderEditBody() : storyListBody();
  return { title: v.startsWith('founder') ? '✨ From the Founders' : '🌱 Personal Experiences', body, back: v === 'list' ? null : 'storyBack' };
};

/* ----- From the Founders: two experiences, written only by the admin, published for everyone ----- */
const founderList = () => { const f = ui.founders && Array.isArray(ui.founders.stories) ? ui.founders.stories : []; return [0, 1].map(i => f[i] || { title: '', text: '' }); };
const founderReady = f => !!(f.text || '').trim();
// show a story with its prompt headings (lines like "🌑 Where I was") as small headings
function storyHTML(text) {
  const heads = new Set(STORY_PROMPTS.map(p => `${p.icon} ${p.title}`));
  return String(text || '').split('\n').map(l => heads.has(l.trim()) ? `<h3 class="story-h">${esc(l.trim())}</h3>` : l.trim() ? `<p>${esc(l)}</p>` : '').join('');
}

function foundersTile() {
  const n = founderList().filter(founderReady).length;
  return `<button class="card tile-card founders-tile" data-do="foundersOpen"><span class="tile-icon">✨</span>
    <span class="tile-main"><span class="tile-label">From the Founders</span><span class="tile-sub">${n ? `${n === 2 ? 'Two personal experiences' : 'A personal experience'} from the people who made Shroom Buddies` : 'Coming soon: personal experiences from the people who made Shroom Buddies'}</span></span><span class="chev">›</span></button>`;
}

function foundersBody() {
  return `<p class="muted center founders-lead">Personal experiences from the people behind Shroom Buddies.</p>
    ${founderList().map((f, i) => `<div class="card founder-card">
      ${founderReady(f) ? `<button class="founder-open" data-do="founderRead" data-i="${i}"><b>${esc(f.title || 'A personal experience')}</b>
          <span class="story-snip">${esc(snippet(f.text, 160))}…</span><span class="founder-more">Read ›</span></button>`
        : `<p class="muted"><b>Experience ${i + 1}</b><br>Coming soon.</p>`}
      ${isAdmin() ? `<button class="ghost small mt" data-do="founderEdit" data-i="${i}">✏️ ${founderReady(f) ? 'Edit' : 'Write'} experience ${i + 1}</button>` : ''}</div>`).join('')}
    ${isAdmin() ? '<p class="muted small-text center">Only you see the edit buttons (you\'re signed in as admin).</p>' : ''}`;
}

function founderReadBody() {
  const f = founderList()[ui.founderAt];
  return `<div class="card founder-read"><h2>${esc(f.title || 'A personal experience')}</h2>${storyHTML(f.text)}
    <p class="muted small-text mt">A personal experience, shared to help others. Not medical advice.</p></div>
    ${isAdmin() ? `<button class="ghost wide" data-do="founderEdit" data-i="${ui.founderAt}">✏️ Edit this experience</button>` : ''}`;
}

function founderEditBody() {
  const i = ui.founderAt, live = founderList()[i], d = S.founderDrafts[i] || (S.founderDrafts[i] = {});
  if (!d.started && founderReady(live)) {   // start from the published version
    d.title = live.title; STORY_PROMPTS.forEach(p => { d[p.k] = ''; });
    const parts = String(live.text).split(/\n(?=\S+ [^\n]+\n)/); let any = false;
    for (const part of parts) { const [h, ...rest] = part.split('\n'); const p = STORY_PROMPTS.find(q => `${q.icon} ${q.title}` === h.trim()); if (p) { d[p.k] = rest.join('\n').trim(); any = true; } }
    if (!any) d[STORY_PROMPTS[0].k] = live.text;
    d.started = true; save('founderDrafts');
  }
  return `<div class="card" data-form><h2>✏️ Experience ${i + 1}</h2>
      <p class="muted">Use the prompts as gentle guides. Skip any that don't fit. Saved on this phone as you type; nobody sees it until you publish.</p>
      <input id="fdTitle" data-fdkeep="title" placeholder="Title" maxlength="120" value="${esc(d.title || '')}"></div>
    ${STORY_PROMPTS.map(p => `<div class="card story-prompt"><div class="sp-head"><span class="sp-icon">${p.icon}</span><b>${p.title}</b></div>
      <textarea data-fdkeep="${p.k}" placeholder="${esc(p.starters[0])}">${esc(d[p.k] || '')}</textarea></div>`).join('')}
    <div class="card"><button class="wide" data-do="founderPublish">🌍 Publish for everyone</button><div id="founderSteps"></div></div>`;
}

async function loadFounders() {
  try { ui.founders = await getJSON('founders.json'); } catch { ui.founders = ui.founders || { stories: [] }; }
  if (ui.sheet && ui.sheet.type === 'stories') drawSheet(true);
}

document.body.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.fdkeep; if (!k) return;
  const d = S.founderDrafts[ui.founderAt] || (S.founderDrafts[ui.founderAt] = {});
  d[k] = e.target.value; d.started = true; save('founderDrafts');
});

function storyListBody() {
  const hasDraft = draftLength() > 0;
  let list;
  if (!forumIsOn()) list = '<div class="card muted">Experiences from the community will appear here once the community is switched on. You can still write yours now: it\'s kept safely on your phone.</div>';
  else if (ui.stories === null) list = '<div class="card muted center">Loading experiences…</div>';
  else if (!ui.stories.length) list = '<div class="card muted">No experiences shared yet. Yours could be the first to help someone. 💛</div>';
  else list = ui.stories.map(t => `<button class="card tile-card story-row" data-do="storyOpen" data-id="${esc(t.id)}">
      <span class="tile-main"><span class="tile-label">${esc(t.title)}</span>
        <span class="tile-sub">${t.uid === 'anon' ? '🕶️ ' : ''}${esc(t.name || 'someone')} · 💬 ${t.replyCount || 0} · ${ago(t.created)}</span>
        <span class="story-snip">${esc(snippet(t.body, 140))}…</span></span><span class="chev">›</span></button>`).join('');
  return `${foundersTile()}<div class="card story-intro">
      <p>Real experiences from people who have used psilocybin mushrooms on their healing journey: where they were, what they experienced, and what shifted.</p>
      <p class="muted small-text">Everyone's journey is different. These are personal experiences, not medical advice.</p>
      <button class="wide" data-do="storyWrite">✍️ ${hasDraft ? 'Carry on writing your experience' : 'Share your experience'}</button></div>
    <div class="sec">From the community</div>${list}`;
}

function storyWriteBody() {
  const d = S.storyDraft, len = draftLength(), joined = !!(S.forum && S.forum.name);
  return `<div class="card" data-form>
      <h2>✍️ Your experience</h2>
      <p class="muted">There's no right way to tell it. Use the prompts below as gentle guides: write as much or as little as you like, and skip any that don't fit. Your words are saved on this phone as you type.</p>
      <input id="stTitle" data-skeep="title" placeholder="Give it a title (for example: Finding my way back)" maxlength="120" value="${esc(d.title || '')}"></div>
    ${STORY_PROMPTS.map(p => `<div class="card story-prompt">
      <div class="sp-head"><span class="sp-icon">${p.icon}</span><b>${p.title}</b></div>
      <div class="sp-starters">${p.starters.map(s => `<button class="ghost tiny" data-do="storyStarter" data-k="${p.k}" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <textarea id="st_${p.k}" data-skeep="${p.k}" placeholder="${esc(p.starters[0])}" maxlength="${STORY_MAX}">${esc(d[p.k] || '')}</textarea></div>`).join('')}
    <div class="card">
      <p class="muted small-text story-len ${len > STORY_MAX ? 'over' : ''}" id="stLen">${len} of ${STORY_MAX} characters</p>
      <p class="muted small-text">Please keep it about your own journey: no buying, selling or sourcing, and no real names or contact details. If writing brings up difficult feelings, it's OK to stop. You can talk to Samaritans free, any time, on 116 123.</p>
      ${forumIsOn() ? `<div class="label-small">Share as</div>
        <div class="tabs post-as"><button class="${ui.storyAnon ? '' : 'on'}" data-do="storyAnon" data-v="0">👤 ${joined ? esc(S.forum.name) : 'My username'}</button><button class="${ui.storyAnon ? 'on' : ''}" data-do="storyAnon" data-v="1">🕶️ Anonymous</button></div>
        <p class="muted small-text">${ui.storyAnon ? 'Shown as <b>Anonymous buddy</b>. Other members can\'t see it\'s you; only the moderators can, to keep everyone safe.' : 'Shown with your username.'}</p>
        <button class="wide" data-do="storyShare">🌍 Share my experience</button>` : '<p class="muted small-text">Sharing with the community will be possible once it\'s switched on. For now you can keep it in your Journal.</p>'}
      <button class="ghost wide mt" data-do="storyToJournal">📓 Keep it private in my Journal</button>
      ${len ? '<button class="ghost wide mt" data-do="storyClear">🗑 Start again</button>' : ''}</div>`;
}

async function loadStories() {
  ui.stories = null; drawSheet(true);
  try {
    await forumConnect();
    const snap = await F.db.collection('threads').where('topic', '==', 'stories').limit(100).get();
    const list = []; snap.forEach(x => list.push({ id: x.id, ...x.data() }));
    ui.stories = list.filter(t => !t.hidden || F.isAdmin).sort((a, b) => tsMs(b.created) - tsMs(a.created));
  } catch { ui.stories = []; toast('Could not load experiences. Check your internet.'); }
  if (ui.sheet && ui.sheet.type === 'stories' && ui.storyView === 'list') drawSheet(true);
}

// keep the draft as you type
document.body.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.skeep; if (!k) return;
  S.storyDraft[k] = e.target.value; saveDraft();
  const l = $('#stLen'); if (l) { const n = draftLength(); l.textContent = `${n} of ${STORY_MAX} characters`; l.classList.toggle('over', n > STORY_MAX); }
});

// fresh list each time the panel opens
const openSheetBeforeStories = openSheet;
openSheet = function (s, fromEl) {
  if (s && s.type === 'stories') { ui.storyView = 'list'; ui.stories = null; setTimeout(() => { loadFounders(); if (forumIsOn()) loadStories(); }, 0); }
  return openSheetBeforeStories(s, fromEl);
};

Object.assign(actions, {
  storyWrite: () => { ui.storyView = 'write'; drawSheet(true); $('#sheetBody').scrollTop = 0; return true; },
  storyBack: () => {
    ui.storyView = ui.storyView === 'founder' || ui.storyView === 'founderEdit' ? 'founders' : 'list';
    drawSheet(true); $('#sheetBody').scrollTop = 0;
    if (ui.storyView === 'list' && forumIsOn() && ui.stories === null) loadStories();
    return true;
  },
  foundersOpen: () => { ui.storyView = 'founders'; drawSheet(true); $('#sheetBody').scrollTop = 0; return true; },
  founderRead: d => { ui.founderAt = +d.i; ui.storyView = 'founder'; drawSheet(true); $('#sheetBody').scrollTop = 0; return true; },
  founderEdit: d => { if (!isAdmin()) return true; ui.founderAt = +d.i; ui.storyView = 'founderEdit'; drawSheet(true); $('#sheetBody').scrollTop = 0; return true; },
  founderPublish: async () => {
    if (!isAdmin()) return true;
    const d = S.founderDrafts[ui.founderAt] || {}, text = storyText(d);
    if (!text) { toast('Write a little first, under any prompt.'); return true; }
    const stories = founderList().map(f => ({ title: f.title || '', text: f.text || '' }));
    stories[ui.founderAt] = { title: (d.title || '').trim() || 'A personal experience', text };
    const json = JSON.stringify({ stories }, null, 2) + '\n';
    $('#founderSteps').innerHTML = publishSteps(await copyText(json), json, 'founders.json', 'founders\' experiences');
    ui.founders = { stories };   // show it on this phone straight away
    return true;
  },
  storyAnon: d => { ui.storyAnon = d.v === '1'; drawSheet(true); return true; },
  storyStarter: d => {
    const box = $('#st_' + d.k); if (!box) return true;
    const cur = box.value.trim();
    box.value = (cur ? cur + (/[.!?…]$/.test(cur) ? ' ' : '\n') : '') + d.s.replace(/…$/, ' ');
    S.storyDraft[d.k] = box.value; saveDraft();
    box.focus(); box.setSelectionRange(box.value.length, box.value.length);
    return true;
  },
  storyClear: () => {
    if (!confirm('Clear what you\'ve written and start again?')) return true;
    S.storyDraft = {}; saveDraft(); drawSheet(true); return true;
  },
  storyToJournal: () => {
    const text = storyText(S.storyDraft);
    if (!text) { toast('Write a little first, under any prompt.'); return true; }
    const title = (S.storyDraft.title || '').trim();
    S.journal.push({ id: uid(), date: today(), mood: 0, energy: 0, intention: title ? '🌱 ' + title : '🌱 My personal experience', text });
    save('journal'); toast('📓 Saved to your Journal');
    return true;
  },
  storyShare: async (d, el) => {
    const text = storyText(S.storyDraft), title = (S.storyDraft.title || '').trim() || 'My personal experience';
    if (text.length < 40) { toast('Write a little more first: even a few lines under one prompt is enough.'); return true; }
    if (text.length > STORY_MAX) { toast('It\'s a little long to share. Please shorten it a bit.'); return true; }
    try { await forumConnect(); } catch { toast('Sharing needs the internet. What you wrote is still saved on this phone.'); return true; }
    if (!S.forum.name) { toast('First, choose a username for the community. What you wrote is saved.'); askToJoin(); return true; }
    if (!forumGuard() || tooSoon() || badWords(title + ' ' + text)) return true;
    try {
      const now = FV().serverTimestamp(), base = { topic: 'stories', title, body: text, created: now, lastAt: now, replyCount: 0, hidden: false };
      let id;
      if (ui.storyAnon) {
        const ref = F.db.collection('threads').doc(), batch = F.db.batch();
        batch.set(ref.collection('owner').doc('o'), { uid: F.uid });
        batch.set(ref, { ...base, uid: 'anon', name: ANON, lastName: ANON, anon: true });
        await batch.commit(); id = ref.id;
        S.forum.mine = [id, ...(S.forum.mine || [])].slice(0, 200);
      } else {
        id = (await F.db.collection('threads').add({ ...base, uid: F.uid, name: S.forum.name, lastName: S.forum.name })).id;
      }
      S.forum.lastPost = Date.now(); follow(id);
      S.storyDraft = {}; saveDraft(); ui.storyView = 'list';
      celebrate(); toast('💛 Thank you for sharing your experience');
      F.topic = 'stories'; openSheet({ type: 'forum' }); openThread(id);
    } catch { toast('Could not share. Check your internet and try again. What you wrote is still saved.'); }
    return true;
  },
  // read a story: opens it in the Message Centre, with replies
  storyOpen: async d => {
    try { await forumConnect(); } catch { toast('Experiences need the internet.'); return true; }
    F.topic = 'stories'; openSheet({ type: 'forum' }); openThread(d.id);
    return true;
  },
});

/* ----- Styles ----- */
document.head.insertAdjacentHTML('beforeend', `<style>
  .story-tile .tile-sub { white-space: normal; }
  .story-intro p { margin: 0 0 10px; line-height: 1.5; }
  .story-row .tile-main { gap: 3px; }
  .story-snip { display: block; color: var(--muted, #b9c3dd); font-size: .82rem; line-height: 1.4; margin-top: 2px; white-space: normal; }
  .story-prompt { padding: 12px 14px; }
  .sp-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-family: Cinzel, Georgia, serif; color: var(--gold-hi, #fff2c2); }
  .sp-icon { font-size: 1.3rem; }
  .sp-starters { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
  .sp-starters button { font-size: .76rem; padding: 5px 9px; font-style: italic; }
  .story-prompt textarea { min-height: 96px; margin: 0; }
  .story-len.over { color: var(--orange, #ff8a2a); font-weight: 700; }
  .founders-tile { border: 1px solid rgba(244, 207, 110, .75); box-shadow: 0 0 22px rgba(255, 170, 60, .35), inset 0 0 18px rgba(244, 207, 110, .12); background: linear-gradient(135deg, rgba(244, 207, 110, .22), rgba(20, 38, 74, .9) 60%); }
  .founders-tile .tile-label { font-family: Cinzel, Georgia, serif; color: var(--gold-hi, #fff2c2); font-weight: 700; }
  .founders-tile .tile-sub { white-space: normal; }
  .founders-tile .tile-icon { filter: drop-shadow(0 0 8px rgba(255, 200, 90, .9)); }
  .founders-lead { margin: 2px 0 12px; }
  .founder-card { padding: 14px; }
  .founder-open { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; width: 100%; padding: 0; background: none; border: 0; box-shadow: none; color: inherit; text-align: left; }
  .founder-open b { font-family: Cinzel, Georgia, serif; color: var(--gold-hi, #fff2c2); font-size: 1.02rem; }
  .founder-more { color: var(--gold, #f4cf6e); font-size: .85rem; font-weight: 600; }
  .founder-read p { margin: 0 0 10px; line-height: 1.6; }
  .story-h { margin: 16px 0 6px; font-size: .95rem; color: var(--gold, #f4cf6e); }
</style>`);
