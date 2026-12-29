const base = self.registration.scope;
const prefix = `pine:${encodeURIComponent(base)}:`;
const version = prefix + '__VERSION__';
const files = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(
  (p) => new URL(p, base).href,
);
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(files.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== version) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  url.hash = '';
  const name = url.href === base ? files[0] : url.href;
  if (files.includes(name))
    event.respondWith(
      (async () => {
        const c = await caches.open(version);
        return (await c.match(name)) || fetch(event.request);
      })(),
    );
});
