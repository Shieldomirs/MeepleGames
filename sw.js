// Сначала сеть, чтобы полки и цены были свежими. Нет сети — отдаём последнюю сохранённую копию.
const CACHE = 'meeple-4';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(url.origin === location.origin || /(^|\.)(gstatic|googleapis|google)\.com$/.test(url.hostname) || url.hostname === 'telegram.org')) return;
  // Свои файлы всегда сверяем с сервером: иначе после обновления старый код встретится с новой таблицей.
  e.respondWith(fetch(e.request, url.origin === location.origin ? { cache: 'no-cache' } : {}).then((res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); } return res; }).catch(async () => (await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })) || Response.error()));
});
