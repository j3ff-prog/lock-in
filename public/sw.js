importScripts('/plan.js');
const CACHE = 'lockin-v2';
const FILES = ['/', '/styles.css', '/plan.js', '/figures.js', '/app.js', '/manifest.webmanifest', '/icon-192.png', '/badge.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

// Network first so new deploys show up, cache when offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/'))));
});

async function message() {
  const now = new Date(), hour = now.getHours();
  let state = { days: {}, settings: {}, tests: {} };
  try { state = await loadState(); } catch {}
  const done = ['train', 'walk', 'food', 'sleep'].filter((i) => (state.days[dayKey(now)] || {})[i]).length;
  const rest = now.getDay() === 0;
  if (!state.settings.start) return ['Start Day 1', 'Open the app and do your first test.'];
  if (done >= 4) return ['All done', 'Good day. Get to bed on time.'];
  if (hour < 11) return [rest ? 'Rest day' : 'Training day', rest ? 'Take your walk.' : 'Minimum is 1 set of everything. Start now.'];
  if (hour < 17) return ['Midday check', done + ' of 4 done. Eat your protein.'];
  return [(4 - done) + ' of 4 still open', 'Minimum versions count. Do them before bed.'];
}

self.addEventListener('push', (e) => e.waitUntil(message().then(([title, body]) =>
  self.registration.showNotification(title, { body, icon: '/icon-192.png', badge: '/badge.png', tag: 'lockin', renotify: true }))));

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : clients.openWindow('/'))));
});
