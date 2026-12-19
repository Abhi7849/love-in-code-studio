// Love in Code Studio service worker v65 (PWA app + offline).
// v65: app band ho toh kuch nahi hoga — SW me koi push / periodic-sync /
// background kaam nahi hai, woh sirf app open hone par cache se file deta
// hai. Agents/skills page ke andar hain aur sirf app open par active hote hain.
// NOTE: cache clear se localStorage ki saved API keys kabhi delete nahi
// hoti — SW sirf Cache Storage saaf karta hai, keys waise ke waise rehte hain.
// Install par app shell precache hota hai taaki app offline bhi khule;
// online par network-first hai taaki naya version turant mile.
const CACHE = 'love-in-code-cache-v135';
// Precache sirf app shell (HTML/CSS/app.js/engine/app-utils + manifest
// + essential 192/maskable icons): install par heavy modules dobara
// download nahi hote. Baaki sab (lcv-core, roman, synced, mp4mux,
// exporter, mood, trending, filters, quality-judge, music-sync,
// audio-engine, emoji-pack, recovery, final-validate, backend-client,
// independent-asr, ui3d, presets/trends, icon.svg/180/512) page load
// par fetch handler se runtime-cache ho jate hain
// (stale-while-revalidate), isliye pehli online visit ke baad offline
// bhi milte hain. v135 feature modules (gif-export, hook-cover,
// best-part, loudness, mashup) precache NAHI — button par on-demand
// load + runtime-cache hote hain. app-utils chhota hai aur app.js uspar depend karta
// hai, isliye shell me rakha hai. './' alag se nahi rakha — woh
// index.html ke hi bytes dobara download karta tha; offline navigate
// fallback neeche index.html se hi milta hai.
const CORE = [
  'index.html', 'manifest.json?v=135',
  'icon-192.png', 'icon-maskable-512.png',
  'studio.css?v=135', 'theme.js?v=135', 'engine.js?v=135', 'app-utils.js?v=135', 'private-access.js?v=135', 'app.js?v=135'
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
