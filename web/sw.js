// Service worker Literomancji: wszystko z pamięci podręcznej, żeby gra działała offline.
// Wersję i listę plików wstawia build.py. Adresy w FILES mają skrót treści (?v=…), więc przy aktualizacji
// pliki bez zmian przechodzą ze starej pamięci, a z sieci pobierane są tylko zmienione.
const CACHE = 'literomancja-__VERSION__';
const FILES = __FILES__;
async function store(cache, f) {
  const res = await caches.match(f) || await fetch(f, { cache: 'reload' });
  if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
  await cache.put(f, res);
}
const cached = req => caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => store(c, f)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('literomancja-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(cached(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => cached('./'))));
});
