// Shroom Buddies service worker: makes the app work offline.
// Change the number in CACHE every time any file changes, so phones pick up the new version.
const CACHE = 'sb-v63';
const FILES = [
  './', 'index.html', 'style-v3.css', 'style-v5-extra.css', 'app-v6.js', 'forum-v1.js', 'about-v1.js', 'folders-v1.js', 'stories-v1.js', 'extras-v1.js', 'reminders-v1.js', 'day-v1.js', 'badge-v1.js', 'shared-v1.js', 'colours-v1.js', 'contact-v1.js', 'food-v1.js', 'welcome-v1.js', 'linksync-v1.js', 'play-v1.js', 'practice-info-v1.js', 'cal-shrooms-v1.js', 'star-ratings-v1.js', 'whatsnew-v1.js', 'push-v1.js', 'habits-v1.js', 'graph-range-v1.js', 'whats-new.json', 'privacy.html', 'delete-account.html', 'founders.json', 'manifest.json', 'site.json', 'quotes.json', 'reels.json', 'links.json', 'guides/guides.json',
  'img/logo.svg', 'img/icon-v2-192.png', 'img/icon-v2-512.png', 'img/icon-white-maskable.png', 'img/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first, so new guides and reels show up; the saved copy is used when offline.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

// Push messages (sent from the Firebase console). If the app is open on screen, the app shows it as a banner;
// otherwise it appears as a normal notification on the phone.
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch { try { p = { notification: { body: e.data.text() } }; } catch {} }
  const n = Object.assign({}, p.data || {}, p.notification || {});
  const title = n.title || 'Shroom Buddies', body = n.body || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.visibilityState === 'visible');
    if (open) { list.forEach(c => c.postMessage({ type: 'sb-push', title, body })); return; }
    return self.registration.showNotification(title, { body, icon: 'img/icon-v2-192.png', badge: 'img/icon-v2-192.png', tag: 'sb-update', data: { url: n.url || './' } });
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(w => 'focus' in w);
    return c ? c.focus() : self.clients.openWindow(url);
  }));
});
