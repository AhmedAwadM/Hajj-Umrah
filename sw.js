/* Service Worker for رفيق الحج والعمرة — 100% Offline PWA (iOS & Android)
   Network-First for HTML/CSS/JS so updates appear immediately when online,
   with instant cache fallback when offline inside the Haram. */
const CACHE_NAME = 'hajj-umrah-rafiq-pwa-v2.0.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './assets/tawaf-diagram.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache APK downloads in SW cache
  if (url.pathname.endsWith('.apk')) return;

  // Same-origin requests
  if (url.origin === self.location.origin) {
    const isCodeAsset =
      req.mode === 'navigate' ||
      url.pathname.endsWith('/') ||
      url.pathname.endsWith('.html') ||
      url.pathname.endsWith('.js') ||
      url.pathname.endsWith('.css') ||
      url.pathname.endsWith('.webmanifest');

    if (isCodeAsset) {
      // Network-First: always get latest version when online; instant offline fallback
      event.respondWith(
        fetch(req, { cache: 'no-cache' })
          .then((resp) => {
            if (resp && resp.status === 200) {
              const copy = resp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return resp;
          })
          .catch(() =>
            caches.match(req).then((cached) => cached || caches.match('./index.html'))
          )
      );
      return;
    }

    // Images & icons: Cache-First with background refresh
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((resp) => {
            if (resp && resp.status === 200) {
              const copy = resp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return resp;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
    return;
  }

  // Opportunistically cache Google Fonts for offline Arabic typography
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((resp) => {
            if (resp && resp.status === 200) {
              const copy = resp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return resp;
          })
          .catch(() => new Response('', { status: 204 }));
      })
    );
  }
});
