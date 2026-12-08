/* Service worker til Padel Cup â€“ gÃ¸r appen installerbar og brugbar uden net.
   Sider hentes "netvÃ¦rk fÃ¸rst" (sÃ¥ man altid fÃ¥r nyeste version), Ã¸vrige filer
   og Google Fonts fra cachen. Live-data (Firebase) gÃ¥r altid direkte pÃ¥ nettet. */
const CACHE = 'padel-cup-v8'; // hÃ¦v nummeret ved stÃ¸rre opdateringer
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return; // fx Firebase: altid direkte

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }) // spÃ¸rg altid serveren om en nyere version
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Stale-while-revalidate for filer og fonts
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req);
    const fresh = fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => cached);
    return cached || fresh;
  }));
});
