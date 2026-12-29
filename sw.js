const SCOPE = self.registration.scope;
const CACHE_PREFIX = `pocket-arcade:${SCOPE}:`;
const CACHE_NAME = CACHE_PREFIX + 'v2';
const HOME = new URL('index.html', SCOPE).href;
const ASSETS = new Set([
  'index.html',
  'css/main.css',
  'offline.js',
  'games/snake.html',
  'games/minesweeper.html',
  'games/spaceinvaders.html',
  'manifest.json',
  ...[72, 96, 128, 144, 152, 192, 384, 512].map(size => `icons/icon-${size}.png`)
].map(path => new URL(path, SCOPE).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Only activate a complete set. Never replace a working version with a partial download.
    await cache.addAll([...ASSETS].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // All projects on this GitHub Pages host share Cache Storage.
    const names = await caches.keys();
    const obsolete = names.filter(name => name === 'pocket-arcade-v1' ||
      (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME));
    await Promise.all(obsolete.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;

  // The directory and index.html are two addresses for the same menu.
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === SCOPE ? HOME : url.href;
  if (ASSETS.has(key)) {
    event.respondWith((async () => {
      const cached = await caches.match(key, { cacheName: CACHE_NAME });
      return cached || fetch(request);
    })());
  } else if (request.mode === 'navigate') {
    // Redirect so relative links still resolve from the menu on nested URLs.
    event.respondWith(fetch(request).catch(() => Response.redirect(HOME)));
  }
});
