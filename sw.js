const CACHE_VERSION = 'golden-harvest-v4.8.2';
const VENDOR_CACHE = 'golden-harvest-vendor-v4.8.2';

const PRECACHE_URLS = [
  './',
  './index.html',
  './css/style.css?v=4.8.2',
  './js/main.js?v=4.8.2',
  './js/config/balance.js',
  './js/config/graphics.js',
  './js/state/GameState.js',
  './js/ui/UIManager.js',
  './js/ui/ArtifactViewer3D.js',
  './js/systems/FishingSystem.js',
  './js/systems/RainSystem.js',
  './js/systems/FireworksSystem.js',
  './js/world/FinaleModels340.js',
  './js/render/StaticBatcher.js',
  './js/render/OutlineHelper.js',
  './js/render/CartoonTextures300.js',
  './js/world/Models300.js',
  './js/world/Models310.js',
  './js/world/Artifacts300.js',
  './js/render/AmpModels440.js',
  './js/render/GuitarModels440.js',
  './js/render/ShootingGalleryModels450.js',
  './js/render/CorkRifleModels450.js',
  './js/world/HubClock452.js',
  './js/config/observatoryConfig.js',
  './js/render/ObservatoryTextures460.js',
  './js/world/Observatory460.js',
  './js/config/mailboxLetters.js',
  './js/render/MailboxTextures470.js',
  './js/world/Mailbox470.js',
  './js/systems/ObservatorySystem.js',
  './js/world/FarmWorld.js',
  './js/world/RemotePlayerManager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_VERSION && k !== VENDOR_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Не перехватываем Range-запросы (<audio> стрим музыки), иначе Cache API падает на 206 Partial Content
  if (event.request.headers.has('range')) return;

  if (url.pathname.includes('/vendor/') || url.pathname.includes('/assets/fonts/') || url.pathname.includes('/assets/audio/') || url.pathname.includes('/assets/textures/')) {
    event.respondWith(
      caches.open(VENDOR_CACHE).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((resp) => {
            if (resp && resp.status === 200) cache.put(event.request, resp.clone());
            return resp;
          });
        })
      )
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
