// Loot Run service worker. Cache-first, refreshed quietly in the background. The cache name comes from build.py's VERSION.
// skipWaiting and clients.claim are safe in the middle of a Heist: nothing here reloads a page, the open game keeps running from memory
// and its own save, and the new version is simply what the NEXT load is served from.
const V = 'lootrun-v29', CORE = ["./", "loot-run.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lootrun-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  e.respondWith((async () => {
    const c = await caches.open(V), hit = await c.match(r, { ignoreSearch: true });
    // The refresh is handed to waitUntil so the worker is not stopped before the cache is updated.
    const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) return c.put(r, res.clone()).then(() => res); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (r.mode === 'navigate' ? c.match('loot-run.html') : Response.error());
  })());
});
