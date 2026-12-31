/**
 * Service Worker — Nosy Landlord: Full House (v0.3.42)
 * Network-first with offline cache fallback for same-origin static assets.
 * Never caches version.json, non-GET requests, Supabase /auth/v1/ or /rest/v1/, or cross-origin URLs.
 * Guide PNGs (assets/guide/*.png, ~1.53 MB total) are runtime-cached on first view to keep PWA install fast.
 */

const CACHE_NAME = 'nlfh-v0.3.42';
const CACHE_PREFIX = 'nlfh-';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './manifest.webmanifest?v=0.3.42',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon-180.png',
  './assets/icons/apple-touch-icon-180.png?v=0.3.42',
  './assets/donate-qr.jpg',
  './src/core/paper-base.css',
  './src/core/paper-base.css?v=0.3.42',
  './src/core/quarrel-stage.css',
  './src/core/quarrel-stage.css?v=0.3.42',
  './src/paper.css',
  './src/paper.css?v=0.3.42',
  './src/main.js',
  './src/main.js?v=0.3.42',
  './src/anim.js',
  './src/cloud-config.js',
  './src/cloud-save.js',
  './src/guide.js',
  './src/pets.js',
  './src/vehicles.js',
  './src/data-store.js',
  './src/engine.js',
  './src/soi.js',
  './src/soi9.js',
  './src/soi9-play.js',
  './src/soi9-play-ui.js',
  './src/soi9-ui.js',
  './src/soi9-view.js',
  './src/secrets.js',
  './src/secrets-ui.js',
  './src/core/quarrel-stage.js',
  './src/theme/quarrel-props.js',
  './src/theme/quarrel-backdrops.js',
  './src/theme/quarrel-poses.js',
  './src/core/aim-throw.js',
  './src/core/timing-cook.js',
  './src/pokdeng.js',
  './src/mama-cup.js',
  './src/billboard-fx.js',
  './src/genetics.js',
  './src/rng.js',
  './src/save.js',
  './src/save-vault.js',
  './src/time.js',
  './src/art.js',
  './src/avatar.js',
  './src/audio-sfx.js',
  './src/audio-bgm.js',
  './src/notices.js',
  './src/redraw.js',
  './src/scene-kit.js',
  './src/ui-icons.js',
  './src/ui.js',
  './src/core/actor-motion.js',
  './src/core/anim-pacer.js',
  './src/core/diorama.js',
  './src/core/frame-limiter.js',
  './src/core/quiet-view.js',
  './src/core/piece-cache.js',
  './src/core/text-pack.js',
  './src/core/loading-gate.js',
  './src/core/avatar-base.js',
  './src/core/avatar-signature.js',
  './src/core/banter.js',
  './src/core/layer-baker.js',
  './src/core/scene-kit.js',
  './src/core/shadowbox-kit.js',
  './src/theme/dorm-scenes.js',
  './src/core/stage-walkers.js',
  './src/core/paper-burst.js',
  './src/core/split-picture.js',
  './src/theme/soi9-cards.js',
  './src/theme/soi9-darts.js',
  './src/theme/soi9-dolls.js',
  './src/theme/soi9-gate-art.js',
  './src/theme/soi9-grill.js',
  './src/theme/soi9-market-decor.js',
  './src/theme/soi9-market-gate-art.js',
  './src/theme/soi9-market-scene.js',
  './src/theme/soi9-market-stalls.js',
  './src/theme/soi9-market-themes.js',
  './src/theme/soi9-scene.js',
  './src/theme/soi9-shops.js',
  './src/theme/soi9-street-art.js',
  './src/theme/basement-scenes.js',
  './data/catalog.json',
  './data/traits.json',
  './data/arcs.json',
  './data/interviews.json',
  './data/chats.json',
  './data/banter.json',
  './data/soi.json',
  './data/soi9.json',
  './data/secrets.json',
  './data/whatsNew.json',
];

function isBypassRequest(request, url) {
  if (!request || request.method !== 'GET') return true;
  if (!url || url.origin !== self.location.origin) return true;
  const path = url.pathname.toLowerCase();
  if (path.endsWith('/version.json') || path === 'version.json') return true;
  if (path.includes('/auth/v1/') || path.includes('/rest/v1/')) return true;
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_URLS.map(async (relUrl) => {
          try {
            const req = new Request(relUrl, { cache: 'reload' });
            const res = await fetch(req);
            if (res && res.ok) {
              await cache.put(relUrl, res.clone());
            }
          } catch {
            // Skip individual asset failure so install never aborts
          }
        })
      );
    }).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
        .map((k) => caches.delete(k))
    )).then(() => self.clients.claim()).catch(() => {})
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (isBypassRequest(request, url)) return;

  event.respondWith((async () => {
    try {
      const networkRes = await fetch(request);
      if (networkRes && networkRes.ok && networkRes.type === 'basic') {
        const clone = networkRes.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
      }
      return networkRes;
    } catch {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request) || await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const indexFallback = await cache.match('./index.html') || await cache.match('./');
        if (indexFallback) return indexFallback;
      }
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
