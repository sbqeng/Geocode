// Runs only while "Works with no signal" is on. The internet comes first; the saved copy answers when it fails.
const CACHE = 'offline-v1'; // the same name as in offline.js
const ANY = { ignoreSearch: true, ignoreVary: true };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || /^\/(api|docs|openapi)/.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(request);
      if (res.ok && (await cache.match(request, ANY))) await cache.put(request, res.clone());
      return res;
    } catch (e) {
      const saved = await cache.match(request, ANY);
      if (saved) return saved;
      throw e;
    }
  })());
});
