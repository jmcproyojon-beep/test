// Korkosh service worker: installable app, works offline after the first visit,
// and receives audio shared from other apps (share_target).
// deploy/build.sh replaces 'dev' with the commit, so each release has its own cache.
const BUILD = 'dev';
const CACHE = `korkosh-${BUILD}`;
// Needed to start. Installed all together, so a phone never holds half a version.
const CORE = ['/', '/css/korkosh.css', '/js/app.js', '/js/engine.js', '/js/dsp.js', '/js/analyse.js', '/js/worker.js', '/js/mp3worker.js', '/icon.svg', '/icons/icon-192.png', '/manifest.json'];
// Bigger files for noise removal, MP3 and the sample: saved too, but not required.
const EXTRA = ['/vendor/rnnoise/rnnoise.js', '/vendor/lame/lame.min.js', '/sample/korkosh-sample.mp3'];
const fresh = (u) => new Request(u, { cache: 'no-cache' });

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE.map(fresh)); // rejects on any 403/404, and the browser tries again on a later visit
    await Promise.allSettled(EXTRA.map((u) => c.add(fresh(u))));
  }).then(() => self.skipWaiting()));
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
  // the host's own traffic (its browser check lives under /.well-known/) is never ours to answer
  if (req.method !== 'GET' || req.headers.has('range') || url.pathname.startsWith('/.well-known/')) return;
  const page = req.mode === 'navigate';
  if (page && url.pathname !== '/' && url.pathname !== '/index.html') return;
  const key = page ? '/' : url.pathname;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const saved = await c.match(key);
    if (saved && BUILD !== 'dev') return saved; // a release never changes, so the saved copy is right and instant
    try {
      const r = await fetch(req);
      if (r.ok && r.type === 'basic') { if (!page) c.put(key, r.clone()); return r; }
      return saved || r; // a refused request (403, 5xx) must not break a working app
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  }));
});
