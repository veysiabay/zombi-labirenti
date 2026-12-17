// Çevrimdışı açılış: önce ağ, ağ yoksa son kopya. Arka plan eşitleme ve Windows pencere öğesi (widget) de burada
const CACHE = 'zombi-v2', CORE = ['./', 'index.html', 'lang.js', 'manifest.webmanifest', 'img/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); return res; })
    .catch(() => caches.match(r, { ignoreSearch: true })));
});
const refresh = () => caches.open(CACHE).then(c => c.addAll(CORE)); // bağlantı gelince oyunun son sürümünü önbelleğe al
self.addEventListener('sync', e => { if (e.tag === 'guncelle') e.waitUntil(refresh()); });
self.addEventListener('periodicsync', e => { if (e.tag === 'guncelle') e.waitUntil(refresh()); });
const widget = w => Promise.all([fetch(w.definition.msAcTemplate).then(r => r.text()), fetch(w.definition.data).then(r => r.text())])
  .then(([template, data]) => self.widgets.updateByTag(w.definition.tag, { template, data }));
self.addEventListener('widgetinstall', e => e.waitUntil(widget(e.widget)));
self.addEventListener('widgetresume', e => e.waitUntil(widget(e.widget)));
