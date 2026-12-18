// Love in Code Studio service worker v65 (PWA app + offline).
// v65: app band ho toh kuch nahi hoga — SW me koi push / periodic-sync /
// background kaam nahi hai, woh sirf app open hone par cache se file deta
// hai. Agents/skills page ke andar hain aur sirf app open par active hote hain.
// NOTE: cache clear se localStorage ki saved API keys kabhi delete nahi
// hoti — SW sirf Cache Storage saaf karta hai, keys waise ke waise rehte hain.
// Install par app shell precache hota hai taaki app offline bhi khule;
// online par network-first hai taaki naya version turant mile.
const CACHE = 'love-in-code-cache-v105';
const CORE = [
  './', 'index.html', 'manifest.json?v=105', 'icon.svg?v=105',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png',
  'studio.css?v=105', 'engine.js?v=105', 'lcv-core.js?v=105', 'roman.js?v=105',
  'synced.js?v=105', 'mp4mux.js?v=105', 'exporter.js?v=105', 'mood.js?v=105', 'trending.js?v=105', 'filters.js?v=105',
  'quality-judge.js?v=105', 'music-sync.js?v=105', 'audio-engine.js?v=105', 'emoji-pack.js?v=105', 'backend-client.js?v=105', 'app.js?v=105', 'ui3d.js?v=105', 'agents-api.js?v=105', 'cipher-core.js?v=105',
  'whisper-chain.js?v=105', 'transcript.js?v=105', 'bg-skills.js?v=105',
  'bg-engine.js?v=105', 'keystore-fallback.js?v=105', 'agenttask-fallback.js?v=105', 'architecture.js?v=105',
  'presets.json', 'trends.json'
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
