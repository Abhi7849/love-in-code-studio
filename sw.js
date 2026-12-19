// Love in Code Studio service worker v65 (PWA app + offline).
// v65: app band ho toh kuch nahi hoga — SW me koi push / periodic-sync /
// background kaam nahi hai, woh sirf app open hone par cache se file deta
// hai. Agents/skills page ke andar hain aur sirf app open par active hote hain.
// NOTE: cache clear se localStorage ki saved API keys kabhi delete nahi
// hoti — SW sirf Cache Storage saaf karta hai, keys waise ke waise rehte hain.
// Install par app shell precache hota hai taaki app offline bhi khule;
// online par network-first hai taaki naya version turant mile.
const CACHE = 'love-in-code-cache-v124';
const CORE = [
  './', 'index.html', 'manifest.json?v=124', 'icon.svg?v=124',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png',
  'studio.css?v=124', 'engine.js?v=124', 'lcv-core.js?v=124', 'roman.js?v=124',
  'synced.js?v=124', 'mp4mux.js?v=124', 'exporter.js?v=124', 'mood.js?v=124', 'trending.js?v=124', 'filters.js?v=124',
  'quality-judge.js?v=124', 'music-sync.js?v=124', 'audio-engine.js?v=124', 'emoji-pack.js?v=124', 'recovery.js?v=124', 'final-validate.js?v=124', 'backend-client.js?v=124', 'independent-asr.js?v=124', 'app-utils.js?v=124', 'app.js?v=124', 'ui3d.js?v=124',
  // v107 lazy: agents/cipher/whisper/bg/architecture precache nahi —
  // app open/idle par load hote hain, tab runtime-cache ho jayenge.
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
