// Love in Code Studio service worker v38.
// Root-cause fix: purana SW fetch(e.request) HTTP cache se purana
// index.html/app.js utha raha tha. NOTE: cache clear se localStorage ki
// saved API keys kabhi delete nahi hoti — SW sirf Cache Storage saaf karta hai.
// pahunch hi nahi raha tha. Ab har same-origin GET cache:'no-store' se
// network se aata hai; cache sirf offline fallback hai.
const CACHE = 'lcv-cache-v38';
self.addEventListener('install', () => { self.skipWaiting(); });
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
  if (url.origin !== location.origin) return; // lyrics/provider APIs untouched
  const versioned = /[?&]v=38\b/.test(url.search) && /\.(?:js|css|json|png)$/.test(url.pathname);
  if (versioned) { // v26 speed: versioned static cache-first, background refresh
    e.respondWith(caches.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => { if (res && res.ok) { const c=res.clone(); caches.open(CACHE).then((cache)=>cache.put(e.request,c)).catch(()=>{}); } return res; }).catch(() => hit);
      return hit || net;
    })); return;
  }
  e.respondWith(
    fetch(e.request, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match('index.html', { ignoreSearch: true })))
  );
});
