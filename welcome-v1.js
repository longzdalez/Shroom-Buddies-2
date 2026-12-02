/* Shroom Buddies: a welcome message from the founder.
   Shown once to everyone (new and existing users) the next time they open the app,
   but only after site.json has "welcome" set to this message's number.
   To send a new version later: change the text, raise WELCOME_VERSION and the number in site.json. */
'use strict';

const WELCOME_VERSION = 1;
const WELCOME_TITLE = '👋 Welcome to Shroom Buddies';
const WELCOME_TEXT = `
<p>Welcome to Shroom Buddies. 💛</p>
<p>We are really glad you've decided to take this journey with us. We created this app because of the experiences that we have had using psilocybin magic mushrooms and the beneficial effects that we have had. And it's not just us. There is an ever-growing community of people who are turning away from mainstream medicines to something more natural, more healing, more real. We wanted to make something that helps other people do it safely, without ever feeling like they're on their own.</p>
<p>Everything in here is free. There's nothing to buy and nothing to sell. It's just guidance, a few handy tools and a community of people who get it.</p>
<p>There's one small thing we would ask you to do: <b>please register as a member.</b> It only takes a username, and you can be <b>completely private</b>, so nobody will ever know who you are. You never have to post, and you never have to look at the forum if you don't want to. It just shows there's a real community out there, and that you're part of it.</p>
<p>Your tracker, journal and everything else stays on your phone, just for you.</p>
<p>Take it slow, be kind to yourself, and look after each other.</p>
<p><i>Heal yourself, then help heal others.</i> 🍄</p>
<p class="welcome-sign">Pete, co-founder of Shroom Buddies</p>`;

function welcomeHTML() {
  const joined = !!(S.forum && S.forum.name);
  return `<div class="welcome-msg">${WELCOME_TEXT}</div>
    ${joined
      ? '<button class="wide mt" data-do="welcomeClose">Thank you 💛</button>'
      : `<div class="row mt"><button class="ghost" data-do="welcomeClose">Maybe later</button><button data-do="welcomeJoin">🔒 Register privately</button></div>
         <p class="muted small-text mt">You can register any time from the 💬 button at the top.</p>`}`;
}

function maybeWelcome() {
  const live = +((ui.site || {}).welcome || 0);
  if (!live || live < WELCOME_VERSION || (S.prefs.welcomeSeen || 0) >= WELCOME_VERSION) return;
  // the welcome takes the place of the "choose a username" prompt, so people only see one
  if (S.forum && !S.forum.name && !S.forum.asked) { S.forum.asked = true; saveForum(); }
  const tryShow = (n = 0) => {
    if ((S.prefs.welcomeSeen || 0) >= WELCOME_VERSION || n > 60) return;
    if (ui.popup || ui.sheet || document.body.classList.contains('splashing')) return setTimeout(() => tryShow(n + 1), 1500);
    S.prefs.welcomeSeen = WELCOME_VERSION; save('prefs');
    openPopup(WELCOME_TITLE, welcomeHTML());
  };
  setTimeout(tryShow, 1200);
}

Object.assign(actions, {
  welcomeClose: () => { closePopup(); return true; },
  welcomeJoin: () => {
    closePopup();
    setTimeout(() => {
      askToJoin();
      const priv = document.querySelector('input[name="fVis"][value="private"]');
      if (priv) priv.checked = true;
    }, 350);
    return true;
  },
});

// site.json arrives a moment after the app starts
(function waitForSite(n = 0) {
  if (ui.site && Object.keys(ui.site).length) return maybeWelcome();
  if (n < 40) setTimeout(() => waitForSite(n + 1), 500);
})();

document.head.insertAdjacentHTML('beforeend', `<style>
  .welcome-msg p { margin: 0 0 10px; line-height: 1.55; }
  .welcome-sign { color: var(--gold-hi); font-family: var(--serif); text-align: right; margin-top: 4px; }
</style>`);
