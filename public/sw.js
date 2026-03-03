// ─────────────────────────────────────────────────────────────
//  KAAVAL — Service Worker
//  Manual SW for offline caching of core app shell + map tiles.
//  Placed in /public so Next.js serves it statically.
// ─────────────────────────────────────────────────────────────

const CACHE_NAME = 'kaaval-v5';
const TILE_CACHE = 'kaaval-map-tiles';

// Core app shell files to pre-cache
const PRECACHE_URLS = [
    '/',
    '/login',
    '/manifest.json',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
];

// Install: pre-cache core shell
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(PRECACHE_URLS).catch((err) => {
                console.warn('[KAAVAL SW] Pre-cache failed (some URLs may need auth):', err);
            });
        })
    );
    self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((names) =>
            Promise.all(
                names
                    .filter((name) => name !== CACHE_NAME && name !== TILE_CACHE)
                    .map((name) => caches.delete(name))
            )
        )
    );
    self.clients.claim();
});

// Fetch: cache-first for tiles, network-first for app
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Cache-First for satellite map tiles (Esri + CartoDB labels)
    if (
        url.hostname === 'server.arcgisonline.com' ||
        url.hostname.endsWith('.basemaps.cartocdn.com')
    ) {
        event.respondWith(
            caches.open(TILE_CACHE).then((cache) =>
                cache.match(event.request).then((cached) => {
                    if (cached) return cached;
                    return fetch(event.request).then((response) => {
                        if (response.ok) {
                            cache.put(event.request, response.clone());
                        }
                        return response;
                    });
                })
            )
        );
        return;
    }

    // Network-First for app pages (with cache fallback)
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    return response;
                })
                .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/')))
        );
        return;
    }
});
