const CACHE = 'noctis-shell-v1';
const APP_URL = new URL('./noctis-preview-v4.html', self.registration.scope).href;
const SHELL_URLS = [
  APP_URL,
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./icon.svg', self.registration.scope).href
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('noctis-shell-') && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (!response.ok) return response;
        return caches.open(CACHE)
          .then(cache => cache.put(APP_URL, response.clone()))
          .then(() => response);
      }).catch(async () => (await caches.match(request)) || (await caches.match(APP_URL)) || Response.error())
    );
    return;
  }

  event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
});
