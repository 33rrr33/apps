/* 教室などで電波がないときも開けるように、最後に開いた内容を残しておく（つながるときは必ず新しい方を使う） */
const NAME = 'shuan-v1', FILES = ['./', 'style.css', 'core.js', 'sample.js', 'app.js', 'qrcode.js', 'shuan-renkei.gs', 'manifest.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shuan-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then(x => x.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch:true }).then(r => r || Response.error())));
});
