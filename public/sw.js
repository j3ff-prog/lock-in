importScripts('/plan.js');
const CACHE = 'lockin-v1';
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
  const now = new Date(), hour = now.getHours(), plan = WEEK[now.getDay()];
  let done = 0;
  try { done = Object.keys((await loadState()).days[dayKey(now)] || {}).length; } catch {}
  if (done >= 5) return ['All five done', 'Good day. Get to bed on time.'];
  if (hour < 11) return ['Today: ' + plan.n, 'Minimum is 10 push-ups and 10 backpack curls. Start now.'];
  if (hour < 17) return ['Midday check', done + ' of 5 done. Make your money move and eat your protein.'];
  if (now.getDay() === 0) return ['Sunday check-in', 'Measure your waist in the morning, log your week, and tick today.'];
  return [(5 - done) + ' of 5 still open', 'Minimum versions count. Do them before bed.'];
}

self.addEventListener('push', (e) => e.waitUntil(message().then(([title, body]) =>
  self.registration.showNotification(title, { body, icon: '/icon-192.png', badge: '/badge.png', tag: 'lockin', renotify: true }))));

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : clients.openWindow('/'))));
});
