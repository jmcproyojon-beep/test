// Korkosh service worker: installable app, works offline after the first visit,
// and receives audio shared from other apps (share_target).
const CACHE = 'korkosh-v1';
const SHELL = ['/', '/css/korkosh.css', '/js/app.js', '/js/engine.js', '/js/dsp.js', '/js/analyse.js', '/js/worker.js', '/js/mp3worker.js', '/icon.svg', '/icons/icon-192.png', '/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('korkosh-') && k !== CACHE && k !== 'korkosh-share').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const shareTarget = async (request) => {
  try {
    const form = await request.formData();
    const file = form.getAll('audio').find((f) => f && typeof f === 'object' && f.size);
    if (file) {
      const c = await caches.open('korkosh-share');
      await c.put('/shared-file', new Response(file, { headers: { 'content-type': file.type || 'application/octet-stream', 'x-name': encodeURIComponent(file.name || 'shared-audio') } }));
    }
  } catch { /* fall through to the app */ }
  return Response.redirect('/?shared=1&source=share', 303);
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.method === 'POST' && url.pathname === '/share-target') { e.respondWith(shareTarget(req)); return; }
  if (req.method !== 'GET' || req.headers.has('range')) return;
  if (req.mode === 'navigate') {
    // newest page when online, cached page when offline
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('/', copy)); return r; }).catch(() => caches.match('/')));
    return;
  }
  // everything else: newest copy when online, saved copy when offline
  e.respondWith(fetch(req).then((r) => { if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req)));
});
