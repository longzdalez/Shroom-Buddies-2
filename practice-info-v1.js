/* Shroom Buddies: info for each Practice idea.
   In 💡 Practice ideas, every idea has an ⓘ Info button next to it. It opens three tabs:
     🌿 Why  (what it is, why people do it, and links to read: books and websites)
     🧭 How  (simple steps)
     🎬 Watch (video and reel searches, and any direct video guide)
   with "＋ Add to my practices" at the bottom.
   Loaded after extras-v1.js. Wording is deliberately careful: "people describe", "research suggests", "may". */
'use strict';

const OL = q => 'https://openlibrary.org/search?q=' + encodeURIComponent(q);
const YT = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const IG = tag => 'https://www.instagram.com/explore/tags/' + tag + '/';
const TT = q => 'https://www.tiktok.com/search?q=' + encodeURIComponent(q);

const PRACTICE_INFO = {
  'Journaling (10 min)': {
    about: 'Writing down your thoughts and feelings, without judging or editing them. Use the Journal tab in this app, or a notebook.',
    why: ['People describe feeling clearer and calmer after writing things out.', 'Research on expressive writing suggests it may help with stress and mood.', 'Reading back over weeks makes patterns easier to spot, which many people find useful for integration.'],
    how: ['Set a 10-minute timer, at about the same time each day.', 'Start with one line: how do I feel right now?', 'Keep the pen moving. Don\'t stop to fix spelling or wording.', 'Finish with one small intention for tomorrow.', 'Once a week, read back over what you wrote.'],
    books: [['The Artist\'s Way', 'Julia Cameron'], ['Opening Up by Writing It Down', 'James Pennebaker and Joshua Smyth']],
    sites: [['How to journal for mental health', 'Psychology Today', 'https://www.psychologytoday.com/gb/blog/conquering-codependency/202408/how-to-journal-for-mental-health']],
    watch: { yt: 'how to start journaling for beginners', ig: 'journaling', tt: 'journaling for beginners' },
  },
  'Yoga or stretching': {
    about: 'Gentle movement and stretching linked with slow breathing. You don\'t need to be flexible: it works from wherever you are.',
    why: ['The NHS says yoga focuses on strength, flexibility and breathing, and that most studies suggest it is a safe way to be more active.', 'There is some evidence it may help with aches and pains, including lower back pain, and with stress.', 'People describe feeling calmer, looser and more in their body afterwards.'],
    how: ['Clear a small space and use a mat or soft carpet.', 'Start with 5 minutes: gentle neck rolls, cat-cow, child\'s pose, a slow forward fold.', 'Breathe slowly through your nose and move with your breath.', 'Never push into pain. Stretching should feel like a gentle pull.', 'Build up to 15 to 20 minutes over a few weeks.'],
    books: [['Light on Yoga', 'B.K.S. Iyengar'], ['Yoga Anatomy', 'Leslie Kaminoff and Amy Matthews']],
    sites: [['The physical benefits of yoga', 'Harvard Health', 'https://www.health.harvard.edu/healthy-aging-and-longevity/the-physical-benefits-of-yoga']],
    watch: { yt: 'yoga for beginners 15 minutes', ig: 'yoga', tt: 'yoga for beginners', direct: [['NHS Fitness Studio: vinyasa flow yoga (50 min)', 'https://www.nhs.uk/live-well/exercise/pilates-and-yoga/yoga-with-lj/']] },
  },
  'Cold shower': {
    about: 'Ending your usual warm shower with 30 to 60 seconds of cold water.',
    why: ['People describe feeling more awake and invigorated afterwards.', 'Cleveland Clinic reports that research suggests people feel more alert and attentive after cold water.', 'Evidence for bigger health claims is limited, so treat it as a way to wake up, not a treatment.'],
    how: ['Have your normal warm shower first.', 'Turn the water to cool, then colder, for about 30 seconds.', 'Breathe slowly with long breaths out. Panting makes it harder.', 'Over a few weeks, build up towards a minute or two.', 'Stop if you feel dizzy, or have chest pain or an irregular heartbeat.'],
    note: 'Cold water can be risky for people with heart conditions or high blood pressure. Check with your doctor if unsure, and never go into cold open water on your own.',
    books: [['The Wim Hof Method', 'Wim Hof'], ['What Doesn\'t Kill Us', 'Scott Carney']],
    sites: [['Are cold showers good for you?', 'Cleveland Clinic', 'https://health.clevelandclinic.org/are-cold-showers-good-for-you'], ['Cold water therapy: evidence and safety', 'Mind', 'https://www.mind.org.uk/information-support/drugs-and-treatments/complementary-and-alternative-therapies/types-of-complementary-and-alternative-therapies/']],
    watch: { yt: 'cold shower for beginners', ig: 'coldshower', tt: 'cold shower beginners' },
  },
  'Time outdoors / sunlight': {
    about: 'Spending time outside in daylight. Cloudy days count too.',
    why: ['Mind says time outdoors and everyday contact with nature can support emotional wellbeing.', 'Morning daylight may help your body clock and sleep.', 'People describe feeling lighter and less wound up after even a short walk.'],
    how: ['Go outside within an hour or two of waking, if you can.', 'Aim for 10 to 20 minutes. A walk, a bench or your garden all work.', 'Leave your headphones out for a while and notice sounds, smells and the sky.', 'Look at the sky in general. Never look straight at the sun.', 'In strong sun, protect your skin.'],
    books: [['The Nature Fix', 'Florence Williams'], ['Forest Bathing', 'Dr Qing Li']],
    sites: [['Nature and mental health', 'Mind', 'https://www.mind.org.uk/information-support/tips-for-everyday-living/nature-and-mental-health/']],
    watch: { yt: 'forest bathing guided walk', ig: 'forestbathing', tt: 'nature walk wellbeing' },
  },
  'Exercise': {
    about: 'Any movement that gets your heart rate up a little: brisk walking, cycling, swimming, dancing, a home workout.',
    why: ['The NHS says there is strong scientific evidence that being active can help you lead a healthier, happier life.', 'It can lower the risk of major illnesses such as heart disease, type 2 diabetes and some cancers.', 'People describe a lift in mood, energy and sleep.'],
    how: ['Pick something you actually enjoy.', 'Aim for about 20 to 30 minutes on most days. The NHS suggests 150 minutes of moderate activity a week.', 'Moderate means you can talk but couldn\'t sing.', 'Start easier than you think you need to, and build slowly.', 'Put it in your diary like an appointment.'],
    note: 'If you\'re new to exercise, or have a health condition, check with your GP first.',
    books: [['Spark', 'John Ratey'], ['Exercised', 'Daniel Lieberman']],
    sites: [['Benefits of exercise', 'NHS', 'https://www.nhs.uk/live-well/exercise/exercise-health-benefits/'], ['Get active', 'NHS Better Health', 'https://www.nhs.uk/better-health/get-active/']],
    watch: { yt: 'beginner home workout 20 minutes', ig: 'homeworkout', tt: 'beginner workout' },
  },
  'Body scan': {
    about: 'A guided meditation where you slowly move your attention through your body, from your toes to your head, noticing what\'s there without trying to change it.',
    why: ['Mindful describes it as a way to train attention and get back in touch with the body.', 'People describe feeling calmer, and it\'s popular for winding down before sleep.', 'Many find it helps them notice tension, tiredness or feelings earlier.'],
    how: ['Lie down or sit comfortably, and close your eyes if that feels okay.', 'Take three slow breaths.', 'Bring your attention to your toes. Notice warmth, tingling, pressure or nothing at all.', 'Move slowly upwards: feet, legs, hips, belly, chest, hands, arms, shoulders, face.', 'If your mind wanders, gently bring it back. Finish by feeling your whole body.'],
    note: 'Sometimes strong feelings come up. You can open your eyes or stop at any time.',
    books: [['Full Catastrophe Living', 'Jon Kabat-Zinn'], ['Wherever You Go, There You Are', 'Jon Kabat-Zinn']],
    sites: [['A 10-minute body scan', 'Mindful', 'https://www.mindful.org/a-10-minute-body-scan-practice/'], ['Beginner\'s body scan meditation', 'Mindful', 'https://www.mindful.org/beginners-body-scan-meditation/']],
    watch: { yt: '10 minute body scan meditation', ig: 'bodyscan', tt: 'body scan meditation' },
  },
  'No phone first hour': {
    about: 'Leaving your phone alone for the first hour after you wake up.',
    why: ['Cleveland Clinic says breaks from devices can help with compulsive use.', 'People describe calmer, less rushed mornings.', 'It frees up time for your other practices: water, light, movement, journaling.'],
    how: ['Charge your phone across the room and use a simple alarm clock.', 'Start with water, daylight and a stretch or a few slow breaths.', 'Write three lines in your journal, or just sit with a drink.', 'After the hour, check your messages.', 'Start with 20 minutes and build up to the full hour.'],
    books: [['Digital Minimalism', 'Cal Newport'], ['How to Break Up With Your Phone', 'Catherine Price']],
    sites: [['How to do a digital detox', 'Cleveland Clinic', 'https://health.clevelandclinic.org/digital-detox']],
    watch: { yt: 'phone free morning routine', ig: 'digitaldetox', tt: 'no phone morning routine' },
  },
  'Read for 20 min': {
    about: 'Reading a book for pleasure or learning for 20 minutes. Paper books are easiest on the eyes and attention.',
    why: ['The Reading Agency says research shows reading for pleasure can promote better health and wellbeing.', 'It\'s linked with better sleep, and many people find it a calm way to wind down.', 'It\'s a quiet way to learn and reflect.'],
    how: ['Pick a book you actually want to read.', 'Choose a regular time, such as before bed or after breakfast.', 'Put your phone in another room.', 'Set a 20-minute timer, then stop or keep going.', 'Keep the book where you\'ll see it, like on your pillow.'],
    books: [['Reader, Come Home', 'Maryanne Wolf'], ['How to Read a Book', 'Mortimer Adler']],
    sites: [['How to get into reading', 'The Reading Agency', 'https://readingagency.org.uk/how-to-get-into-reading/']],
    watch: { yt: 'how to build a daily reading habit', ig: 'readingroutine', tt: 'reading habit' },
  },
  'Healthy meal': {
    about: 'A balanced meal with plenty of vegetables, some protein and slow-release carbohydrates.',
    why: ['Mind says some studies suggest what we eat and drink can affect how we feel.', 'Eating regularly, and foods that release energy slowly, can help keep your blood sugar steady, and low blood sugar can leave people tired and irritable.', 'People describe steadier energy and mood on days they eat well.'],
    how: ['Fill about half your plate with vegetables.', 'Add protein: fish, eggs, beans, lentils, meat or tofu.', 'Add slow-release carbs: wholegrain bread, brown rice, oats or potatoes with skins.', 'Include healthy fats: oily fish, nuts, seeds or olive oil.', 'Eat slowly and sit down if you can.'],
    books: [['In Defense of Food', 'Michael Pollan'], ['The Mind-Gut Connection', 'Emeran Mayer']],
    sites: [['Food and mental health', 'Mind', 'https://www.mind.org.uk/information-support/tips-for-everyday-living/food-and-mood/about-food-and-mood/']],
    watch: { yt: 'easy healthy dinner ideas', ig: 'healthymeals', tt: 'healthy dinner ideas' },
  },
  'Music or sound bath': {
    about: 'Listening closely to calm music, or a recording of gongs, bowls and chimes (a "sound bath"), usually lying down with your eyes closed.',
    why: ['Cleveland Clinic says people report feeling calmer and less stressed after a sound bath.', 'Research suggests music can affect processes in the body that support wellbeing.', 'Research on sound baths themselves is still early, so see it as a gentle way to relax.'],
    how: ['Choose slow, calm music or a sound bath recording.', 'Lie down somewhere comfortable and put your phone on silent.', 'Listen for 15 to 30 minutes with your eyes closed.', 'Notice your breath, your body and any feelings, without trying to change them.', 'Come back slowly, with a stretch and a drink of water.'],
    books: [['This Is Your Brain on Music', 'Daniel Levitin'], ['Musicophilia', 'Oliver Sacks']],
    sites: [['What is a sound bath?', 'Cleveland Clinic', 'https://health.clevelandclinic.org/sound-bath'], ['Music, mental health, and immunity', 'PubMed Central (research review)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8566759/']],
    watch: { yt: 'sound bath meditation 20 minutes', ig: 'soundbath', tt: 'sound bath' },
  },
  'Screen-free evening': {
    about: 'Switching off TV, phone and laptop for the last hour or two before bed.',
    why: ['The Sleep Foundation says blue light can suppress melatonin, and stimulating content can make it harder to relax before bed.', 'It says cutting screen time in the hour before bed may help, though stopping altogether is generally more effective.', 'People describe falling asleep more easily and feeling more present in the evening.'],
    how: ['Choose a time, such as 9pm, when screens go off.', 'Charge your phone outside the bedroom if you can.', 'Swap in something gentle: reading, a bath, stretching, journaling, talking.', 'Dim the lights as the evening goes on.', 'If you must use a screen, turn on night mode and keep the brightness low.'],
    books: [['Digital Minimalism', 'Cal Newport'], ['Why We Sleep', 'Matthew Walker']],
    sites: [['How electronics affect sleep', 'Sleep Foundation', 'https://www.sleepfoundation.org/how-sleep-works/how-electronics-affect-sleep']],
    watch: { yt: 'evening wind down routine', ig: 'eveningroutine', tt: 'evening wind down routine' },
  },
  'Grounding (bare feet on earth)': {
    about: 'Standing or walking barefoot on grass, soil or sand, and paying attention to how it feels.',
    why: ['People describe feeling calm, present and connected to nature.', 'Healthline notes some small studies suggest it may help with stress, pain, fatigue and mood, but the research is limited and relies on self-reports.', 'Even if the "earth electrons" idea isn\'t proven, time outdoors and slowing down are good for most people.'],
    how: ['Find clean grass, soil or sand in dry weather, away from glass and sharp things.', 'Stand or walk slowly for 5 to 10 minutes.', 'Notice the textures, temperature and your balance.', 'Breathe slowly and let your shoulders drop.', 'Dry and warm your feet afterwards.'],
    note: 'If you have diabetes or numb feet, check with your doctor first, and look after your feet.',
    books: [['The Nature Fix', 'Florence Williams']],
    sites: [['Grounding: can walking barefoot heal you?', 'Healthline', 'https://www.healthline.com/health/grounding']],
    watch: { yt: 'grounding barefoot walk meditation', ig: 'grounding', tt: 'grounding barefoot' },
  },
};

ui.pracInfo = null;   // { n, tab }

function pracInfoNames() { return SUGGEST.practices.list; }

/* ---------- the idea list: add an ⓘ Info button on each row ---------- */
const suggestHTMLBeforePracInfo = suggestHTML;
suggestHTML = function (kind) {
  const h = suggestHTMLBeforePracInfo(kind);
  if (kind !== 'practices') return h;
  return h
    .replace('<p class="muted">Tap any to add it to your list.</p>', '<p class="muted">Tap an idea to add it. Tap <b>ⓘ Info</b> to see why people do it, how, and links to learn more.</p>')
    .replace(/<button class="pick[^"]*" data-do="suggestAdd" data-kind="practices" data-n="(\d+)"[^>]*>[\s\S]*?<\/button>/g,
      (btn, n) => `<div class="pick-row">${btn}<button class="pick-info" data-do="pracInfo" data-n="${n}" aria-label="Info about ${esc(pracInfoNames()[+n] || '')}">ⓘ Info</button></div>`);
};

/* ---------- the info view ---------- */
const extLink = (label, sub, url, icon) => `<a class="pi-link" href="${esc(url)}" target="_blank" rel="noopener"><span>${icon} ${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b>↗</b></a>`;

function pracInfoBody(name, I, tab) {
  if (tab === 'how') {
    return `<ol class="pi-steps">${I.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      ${I.note ? `<p class="pi-note">⚠️ ${esc(I.note)}</p>` : ''}
      <p class="muted small-text">Short on time? Even 5 minutes counts.</p>`;
  }
  if (tab === 'watch') {
    const W = I.watch;
    return `<p class="muted small-text">Visual guides. These open YouTube, Instagram or TikTok in a new tab.</p>
      <div class="pi-links">
        ${(W.direct || []).map(([t, u]) => extLink(t, 'Direct video guide', u, '▶️')).join('')}
        ${extLink('Watch guides on YouTube', 'Search: ' + W.yt, YT(W.yt), '▶️')}
        ${extLink('Find reels on Instagram', '#' + W.ig, IG(W.ig), '📱')}
        ${extLink('Find videos on TikTok', 'Search: ' + W.tt, TT(W.tt), '🎵')}
      </div>
      ${I.note ? `<p class="pi-note">⚠️ ${esc(I.note)}</p>` : ''}
      <p class="muted small-text">Anyone can post these, so use your own judgement.</p>`;
  }
  return `<p>${esc(I.about)}</p>
    <h4 class="pi-h">Why people do it</h4>
    <ul class="pi-list">${I.why.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    ${I.note ? `<p class="pi-note">⚠️ ${esc(I.note)}</p>` : ''}
    <h4 class="pi-h">Read more</h4>
    <div class="pi-links">
      ${I.sites.map(([t, src, u]) => extLink(t, src, u, '🌐')).join('')}
      ${I.books.map(([t, a]) => extLink(t, 'Book by ' + a + ' · find a copy', OL(t + ' ' + a), '📚')).join('')}
    </div>`;
}

function pracInfoHTML() {
  const { n, tab } = ui.pracInfo, name = pracInfoNames()[n], I = PRACTICE_INFO[name];
  const has = hasItem('practices', name);
  const tabs = [['why', '🌿 Why'], ['how', '🧭 How'], ['watch', '🎬 Watch']];
  return `<div class="pi-tabs" role="tablist">${tabs.map(([t, l]) => `<button class="${tab === t ? 'on' : ''}" role="tab" aria-selected="${tab === t}" data-do="pracTab" data-tab="${t}">${l}</button>`).join('')}</div>
    <div class="pi-body">${pracInfoBody(name, I, tab)}</div>
    <div class="pi-foot">
      <button class="wide" data-do="pracAdd" data-n="${n}" ${has ? 'disabled' : ''}>${has ? '✓ In your practices' : '＋ Add to my practices'}</button>
      <button class="ghost wide mt" data-do="pracBack">‹ Back to ideas</button>
      <p class="muted small-text mt">General information, not medical advice.</p>
    </div>`;
}

function showPracInfo() {
  const name = pracInfoNames()[ui.pracInfo.n];
  $('#popupTitle').innerHTML = 'ⓘ ' + esc(name);
  refreshPopup(pracInfoHTML());
  const box = document.querySelector('.popup-box'); if (box) box.scrollTop = 0;
}

Object.assign(actions, {
  pracInfo: d => { if (!PRACTICE_INFO[pracInfoNames()[+d.n]]) return true; ui.pracInfo = { n: +d.n, tab: 'why' }; showPracInfo(); return true; },
  pracTab: d => { if (ui.pracInfo) { ui.pracInfo.tab = d.tab; showPracInfo(); } return true; },
  pracBack: () => { ui.pracInfo = null; $('#popupTitle').innerHTML = SUGGEST.practices.title; refreshPopup(suggestHTML('practices')); return true; },
  pracAdd: (d, el) => {
    const name = pracInfoNames()[+d.n];
    if (!name || hasItem('practices', name)) return true;
    S.practices.push({ id: uid(), name }); save('practices');
    sparkleFrom(el, 10, 40); buzz(); toast(`✨ ${name} added`);
    const keep = document.querySelector('.popup-box'), y = keep ? keep.scrollTop : 0;
    refreshPopup(pracInfoHTML()); if (keep) keep.scrollTop = y;
    drawAll(ui.sheet ? 'sheet' : ui.page);
    return true;
  },
});

document.head.insertAdjacentHTML('beforeend', `<style>
  .pick-row { display: flex; gap: 6px; align-items: stretch; }
  .pick-row .pick { flex: 1; min-width: 0; }
  .pick-info { flex: 0 0 auto; padding: 0 12px; border-radius: 14px; font-size: .8rem; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); color: var(--gold-hi, #f4cf6e); box-shadow: none; white-space: nowrap; }
  .pi-tabs { display: flex; gap: 6px; margin: 8px 0 12px; position: sticky; top: 0; z-index: 2; padding: 6px 0; background: linear-gradient(180deg, var(--card-top, #17295a) 70%, transparent); }
  .pi-tabs button { flex: 1; padding: 9px 4px; font-size: .86rem; border-radius: 12px; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); color: inherit; box-shadow: none; }
  .pi-tabs button.on { background: rgba(244, 207, 110, .16); border-color: rgba(244, 207, 110, .7); color: var(--gold-hi, #f4cf6e); font-weight: 700; }
  .pi-body p { margin: 0 0 8px; line-height: 1.5; }
  .pi-h { margin: 14px 0 6px; font-family: var(--serif, Georgia, serif); color: var(--gold-hi, #f4cf6e); font-size: .95rem; }
  .pi-list, .pi-steps { margin: 0 0 8px; padding-left: 20px; line-height: 1.5; }
  .pi-list li, .pi-steps li { margin: 5px 0; }
  .pi-steps li::marker { color: var(--gold, #f4cf6e); font-weight: 700; }
  .pi-note { padding: 8px 10px; border-radius: 12px; background: rgba(255, 159, 28, .12); border: 1px solid rgba(255, 159, 28, .35); font-size: .86rem; }
  .pi-links { display: grid; gap: 6px; margin: 6px 0; }
  .pi-link { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: rgba(8, 18, 40, .35); border: 1px solid var(--line-soft, rgba(244,207,110,.25)); color: inherit; text-decoration: none; }
  .pi-link span { flex: 1; min-width: 0; line-height: 1.3; }
  .pi-link small { display: block; color: var(--muted, #b9c3dd); font-size: .74rem; margin-top: 2px; }
  .pi-link b { color: var(--gold, #f4cf6e); }
  .pi-foot { margin-top: 14px; }
</style>`);
