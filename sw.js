// Lets the app open with no connection. Browsers run this only over https or on localhost.
// The page itself fills the "pics" cache with today's works and the favorites.
const SHELL = 'shell', FILES = ['./', 'data.json', 'manifest.webmanifest', 'icon-180.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/[tp]\/[^/]+\.jpg$/.test(url.pathname)) {
    e.respondWith(caches.match(e.request, { cacheName: 'pics' }).then(r => r || fetch(e.request)));
  } else e.respondWith(fresh(e.request));
});

// The newest copy if the network answers within 4 seconds, otherwise the saved one.
async function fresh(request) {
  const shell = await caches.open(SHELL);
  const saved = await shell.match(request, { ignoreSearch: true });
  const network = fetch(request).then(async r => {
    if (r.ok) await shell.put(request, r.clone());
    return r;
  });
  if (!saved) return network;
  const late = new Promise(done => setTimeout(done, 4000, saved));
  return Promise.race([network.then(r => r.ok ? r : saved, () => saved), late]);
}
