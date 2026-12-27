// Serves the app from this computer. After installation it never goes to the network,
// except for requests the app marks while a person has Online turned on for an update.
const BASE = self.registration.scope, META = 'ws-meta', ACTIVE = BASE + 'active';
const active = async () => { const r = await (await caches.open(META)).match(ACTIVE); return r ? r.text() : null; };
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil((async () => {
  if (await active()) return;
  const v = await (await fetch(BASE + 'version.json', { cache: 'no-store' })).json(), c = await caches.open('ws-app-' + v.version);
  for (const f of Object.keys(v.files)) { const r = await fetch(BASE + f, { cache: 'no-store' }); if (!r.ok) throw new Error(f); await c.put(BASE + f, r); }
  await (await caches.open(META)).put(ACTIVE, new Response(v.version));
})()); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (u.origin !== location.origin) return e.respondWith(Response.error());
  if (!u.href.startsWith(BASE)) return;
  e.respondWith((async () => {
    if (q.headers.get('x-weekly-update') === '1') return fetch(q);
    const v = await active(); if (!v) return fetch(q);
    const c = await caches.open('ws-app-' + v), key = q.mode === 'navigate' ? BASE + 'index.html' : BASE + u.pathname.slice(new URL(BASE).pathname.length);
    return (await c.match(key)) || new Response('Offline', { status: 504 });
  })());
});
