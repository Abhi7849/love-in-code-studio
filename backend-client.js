/* Love in Code Studio v104 — backend health client.
   Backend (Vercel + Supabase) sirf Advanced > Update me status dikhata hai.
   Main frontend par kuch nahi badla: koi naya button/tab/option nahi.
   Ye file localStorage ko haath hi nahi lagati — saved API keys
   (lcv_api_keys_v1) hamesha safe rehti hain, kabhi delete nahi hoti.
   Backend band ho toh bhi studio local waise hi chalta hai. */
(function (root) {
  'use strict';
  var BASE_URL = 'https://love-in-code-backend.vercel.app';
  var HEALTH_PATH = '/health/ready';
  var TIMEOUT_MS = 6000;
  var CACHE_MS = 60000; // ek minute me dobara network nahi, sirf memory cache
  var last = null;      // {at, result} — memory only, storage me kuch nahi
  var inflight = null;

  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now() : Date.now();
  }

  // fetchFn injectable hai taaki local test bina network ke chal sake.
  function health(opts) {
    opts = opts || {};
    var fetchFn = opts.fetchFn ||
      (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) {
      return Promise.resolve({ ok: false, reason: 'no-fetch', ms: 0 });
    }
    if (!opts.force && last && (Date.now() - last.at) < CACHE_MS) {
      return Promise.resolve(last.result);
    }
    if (inflight) return inflight;
    var started = nowMs();
    var ctrl = null, timer = null;
    try {
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} },
          opts.timeoutMs || TIMEOUT_MS);
      }
    } catch (e) { ctrl = null; }
    var req = { method: 'GET', cache: 'no-store', credentials: 'omit' };
    if (ctrl) req.signal = ctrl.signal;
    inflight = fetchFn(BASE_URL + HEALTH_PATH, req)
      .then(function (res) {
        return res.json().catch(function () { return null; })
          .then(function (body) {
            var ok = !!(res && res.ok && body && body.ok === true);
            return {
              ok: ok,
              status: res ? res.status : 0,
              store: body && body.store ? String(body.store) : null,
              ms: Math.round(nowMs() - started),
              reason: ok ? 'ready' : 'not-ready'
            };
          });
      })
      .catch(function (err) {
        return {
          ok: false, status: 0, store: null,
          ms: Math.round(nowMs() - started),
          reason: (err && err.name === 'AbortError') ? 'timeout' : 'offline'
        };
      })
      .then(function (result) {
        if (timer) clearTimeout(timer);
        inflight = null;
        last = { at: Date.now(), result: result };
        return result;
      });
    return inflight;
  }

  function statusText(result) {
    if (!result) return '⏳ Backend: check ho raha hai…';
    if (result.ok) {
      return '✅ Backend: live' +
        (result.store ? ' · ' + result.store + ' ready' : ' · ready') +
        (result.ms ? ' · ' + result.ms + 'ms' : '');
    }
    return '⚠️ Backend: abhi jawab nahi — studio local chalega, keys safe hain';
  }

  function render(el, result) {
    if (!el) return;
    el.textContent = statusText(result); // textContent only, koi HTML inject nahi
    el.dataset.state = !result ? 'checking' : (result.ok ? 'ok' : 'down');
  }

  // Advanced khulne par hi check hoga — page load par network/clutter nahi.
  function bind(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return false;
    var box = doc.getElementById('advancedbox');
    var el = doc.getElementById('backendstatus');
    var btn = doc.getElementById('backendcheck');
    if (!el) return false;
    function run(force) {
      // App gate: app band/hidden ho toh koi network nahi.
      if (root.__lcvAppGate && !root.__lcvAppGate.isOpen()) {
        root.__lcvAppGate.whenOpen(function () { run(force); });
        return;
      }
      render(el, null);
      health({ force: !!force }).then(function (r) { render(el, r); });
    }
    if (box) {
      box.addEventListener('toggle', function () { if (box.open) run(false); });
      if (box.open) run(false);
    }
    if (btn) btn.addEventListener('click', function () { run(true); });
    return true;
  }

  var api = {
    baseUrl: BASE_URL,
    healthPath: HEALTH_PATH,
    health: health,
    statusText: statusText,
    render: render,
    bind: bind,
    _resetCache: function () { last = null; inflight = null; }
  };
  root.LCVBackend = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { bind(); });
    } else { bind(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
