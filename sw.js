// Keeps the app on the device, so it opens without internet once installed.
const BOX = 'coach', FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), own = u.origin === self.location.origin; if (r.method !== 'GET' || !(own || FONT.test(r.url))) return;
  const page = r.mode === 'navigate', key = page ? new URL('./', self.registration.scope).href : own ? u.origin + u.pathname : r.url;
  const live = page || /\/(version|keys|manifest)\.json$|\/gate\.js$/.test(u.pathname);
  e.respondWith((async () => {
    const box = await caches.open(BOX), old = await box.match(key), net = () => fetch(r).then(x => { if (x.ok) box.put(key, x.clone()); return x; });
    if (!live) return old || net();
    try { return await net(); } catch (x) { if (old) return old; throw x; }
  })());
});
