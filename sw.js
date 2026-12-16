// Love in Code Studio service worker v58 (PWA app + offline).
// NOTE: cache clear se localStorage ki saved API keys kabhi delete nahi
// hoti — SW sirf Cache Storage saaf karta hai, keys waise ke waise rehte hain.
// Install par app shell precache hota hai taaki app offline bhi khule;
// online par network-first hai taaki naya version turant mile.
const CACHE = 'love-in-code-cache-v58';
const CORE = [
  './', 'index.html', 'manifest.json?v=58', 'icon.svg?v=58',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png',
  'studio.css?v=58', 'engine.js?v=58', 'lcv-core.js?v=58', 'roman.js?v=58',
  'synced.js?v=58', 'mp4mux.js?v=58', 'exporter.js?v=58', 'mood.js?v=58',
  'app.js?v=58', 'agents-api.js?v=58', 'cipher-core.js?v=58',
  'whisper-chain.js?v=58', 'transcript.js?v=58', 'bg-skills.js?v=58',
  'bg-engine.js?v=58', 'keystore-fallback.js?v=58', 'agenttask-fallback.js?v=58',
  'presets.json'
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(CORE.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // lyrics/audio/provider APIs untouched
  if (e.request.mode === 'navigate') { // page: network-first, offline par cached app
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then((cache) => cache.put('index.html', c)).catch(() => {}); }
          return res;
        })
        .catch(() => caches.match('index.html', { ignoreSearch: true })
          .then((hit) => hit || caches.match('./', { ignoreSearch: true })))
    );
    return;
  }
  // static files: cache se turant (offline bhi), peeche network se fresh
  e.respondWith(
    caches.match(e.request, { ignoreSearch: false }).then((hit) => {
      const net = fetch(e.request)
        .then((res) => {
          if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then((cache) => cache.put(e.request, c)).catch(() => {}); }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
