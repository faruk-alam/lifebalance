/* DailyBalance service worker.
 * Placeholders below are replaced at build time by scripts/pwa-integration.mjs.
 * Strategy:
 *  - HTML pages: network-first (fresh content after each deploy), cached copy when offline, then /offline/.
 *  - Hashed /_astro/ bundles: cache-first (file names change whenever content changes).
 *  - Other same-origin static files: stale-while-revalidate.
 *  - Third-party requests (ads, analytics) are never intercepted or cached.
 * User schedules are stored in localStorage by the page and are never written to these caches.
 */
const VERSION = '__BUILD_VERSION__';
const PRECACHE_URLS = '__PRECACHE_URLS__';
const CACHE_PREFIX = 'dailybalance-';
const PRECACHE = `${CACHE_PREFIX}precache-${VERSION}`;
const RUNTIME = `${CACHE_PREFIX}runtime-${VERSION}`;
const MAX_RUNTIME_ENTRIES = 60;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) =>
      Promise.all(
        (Array.isArray(PRECACHE_URLS) ? PRECACHE_URLS : []).map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined),
        ),
      ),
    ),
  );
  // Do not skipWaiting automatically: the page asks the user before activating a new version.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== PRECACHE && k !== RUNTIME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function networkFirstPage(request) {
  const cache = await caches.open(RUNTIME);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      cache.put(request, response.clone()).then(() => trimCache(RUNTIME, MAX_RUNTIME_ENTRIES));
    }
    return response;
  } catch {
    const cached = (await caches.match(request, { ignoreSearch: true })) || (await caches.match(new URL('offline/', self.registration.scope).href));
    return cached || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(RUNTIME)).put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME);
  const cached = await caches.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok && response.type === 'basic') cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const base = new URL(self.registration.scope).pathname;
  if (url.pathname === `${base}sw.js`) return;

  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith(`${base}_astro/`)) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
