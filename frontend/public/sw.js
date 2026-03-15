const TILE_CACHE = 'triply-map-tiles-v1';
const TILE_REGEX = /basemaps\.cartocdn\.com|tile\.openstreetmap\.org|router\.project-osrm\.org/;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const requestUrl = request.url;
  if (!TILE_REGEX.test(requestUrl)) return;

  event.respondWith(
    caches.open(TILE_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.status === 200) {
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    })
  );
});
