// ═══════════════════════════════════════════
// Service Worker — Riz Local
// Cache-first strategy for offline support.
// Deploy this file at the root of your site.
// ═══════════════════════════════════════════

const CACHE_NAME = 'rizlocal-v1';

// Assets to cache on install
const PRECACHE_ASSETS = [
  '/',
  '/index.html'
];

// ═══════════════════════════════════════════
// INSTALL — Pre-cache shell assets
// ═══════════════════════════════════════════
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {
        // Individual asset failures shouldn't block install
      });
    })
  );
});

// ═══════════════════════════════════════════
// ACTIVATE — Clean old caches
// ═══════════════════════════════════════════
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// ═══════════════════════════════════════════
// FETCH — Cache-first, network fallback
// ═══════════════════════════════════════════
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        // Don't cache opaque responses or non-ok responses
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }

        // Cache successful responses
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, clone);
        });

        return response;
      }).catch(() => {
        // Offline fallback — return the cached homepage for navigation requests
        if (event.request.mode === 'navigate') {
          return caches.match('/');
        }
        // For images and other assets, just fail gracefully
      });
    })
  );
});