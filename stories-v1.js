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
ui.storyView = 'list';     // list | write
ui.stories = null;         // loaded stories, or null while loading
ui.storyAnon = false;

const forumIsOn = () => !!(typeof forumConfig === 'function' && forumConfig());
const storyText = d => STORY_PROMPTS.filter(p => (d[p.k] || '').trim()).map(p => `${p.icon} ${p.title}\n${d[p.k].trim()}`).join('\n\n');
const draftLength = () => storyText(S.storyDraft).length;

/* ----- Guides page: the tile at the bottom ----- */
const guidesViewBeforeStories = views.guides;
views.guides = () => guidesViewBeforeStories() + `<div class="heading">Personal Experiences</div>
  <button class="card tile-card big-tile story-tile" data-do="openSheet" data-sheet="stories"><span class="tile-icon">🌱</span>
    <span class="tile-main"><span class="tile-label">Personal Experiences</span><span class="tile-sub">How mushrooms have helped people. Read, or share your own, anonymously if you like.</span></span><span class="chev">›</span></button>`;

/* ----- The Personal Experiences panel ----- */
sheets.stories = () => ({
  title: '🌱 Personal Experiences',
  body: ui.storyView === 'write' ? storyWriteBody() : storyListBody(),
  back: ui.storyView === 'write' ? 'storyBack' : null,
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
        <span class="story-snip">${esc(String(t.body || '').replace(/^\S+ [^\n]+\n/, '').slice(0, 140))}…</span></span><span class="chev">›</span></button>`).join('');
  return `<div class="card story-intro">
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
  if (s && s.type === 'stories') { ui.storyView = 'list'; ui.stories = null; setTimeout(() => forumIsOn() ? loadStories() : null, 0); }
  return openSheetBeforeStories(s, fromEl);
};

Object.assign(actions, {
  storyWrite: () => { ui.storyView = 'write'; drawSheet(true); $('#sheetBody').scrollTop = 0; return true; },
  storyBack: () => { ui.storyView = 'list'; drawSheet(true); if (forumIsOn() && ui.stories === null) loadStories(); return true; },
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
</style>`);
