// 15 Ghante Log — offline cache.
// Internet ho to hamesha nayi app (latest version) laata hai; internet na ho to saved copy chalata hai.
const CACHE = 'ghante-log-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const isPage = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html');
  e.respondWith(caches.open(CACHE).then(async c => {
    const cached = () => c.match(e.request, { ignoreSearch: true }).then(r => r || (isPage ? c.match('./index.html') : null));
    if (isPage) {
      // Network pehle (4 second tak), phir saved copy.
      try {
        const r = await Promise.race([fetch(e.request, { cache: 'no-store' }), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000))]);
        if (r.ok) { c.put(e.request, r.clone()); c.put('./index.html', r.clone()); }
        return r;
      } catch (err) { return (await cached()) || Response.error(); }
    }
    const hit = await cached();
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
