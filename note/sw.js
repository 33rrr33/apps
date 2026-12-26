// さらさらノート：一度開けば、電波がなくても使えるようにする
const CACHE = 'sarasara-note-v1';
const APP = ['./', './index.html', './style.css', './app.js', './editor.js', './core.js', './ui.js', './io.js', './manifest.json', './icon-192.png'];
const LIB = ['./lib/freehand.js', './lib/pdf.min.js', './lib/pdf.worker.min.js', './lib/pdf-lib.min.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...APP, ...LIB].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('sarasara-note-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = (r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((x) => x.put(e.request, c))); } return r; };
  if (u.pathname.includes('/lib/')) { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(keep))); return; }
  // 本体は、つながれば最新・つながらない（または4秒待っても来ない）ときは控えを使う
  e.respondWith((async () => {
    const net = fetch(e.request.url, { cache: 'no-cache' }).then(keep), hit = await caches.match(e.request, { ignoreSearch: true }); net.catch(() => {});
    if (!hit) return net; return Promise.race([net.catch(() => hit), new Promise((r) => setTimeout(() => r(hit), 4000))]);
  })());
});
