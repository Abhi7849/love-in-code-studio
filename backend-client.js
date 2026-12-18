/* Love in Code Studio v106 — backend health + Supabase auth + CRUD client.
   Backend (Vercel + Supabase) sirf Advanced > Update me status dikhata hai.
   Main frontend par kuch nahi badla: koi naya button/tab/option nahi.
   Saved API keys (lcv_api_keys_v1) ko ye file kabhi nahi chhuti —
   sirf apni queue key (lcv_backend_queue_v1) aur sessionStorage
   session key use hoti hai. Auth nahi hai toh CRUD fake success
   nahi dega: local queue + honest 'auth-required' status.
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
    var authEl = doc.getElementById('backendauthstatus');
    var emailEl = doc.getElementById('backendemail');
    var signBtn = doc.getElementById('backendsignin');
    var syncBtn = doc.getElementById('backendsync');
    function renderAuth(msg) { if (authEl) authEl.textContent = msg || authStatusText(); }
    if (root.location && root.location.hash && root.location.hash.indexOf('access_token=') > -1) {
      if (parseAuthCallback(root.location.hash)) {
        try { root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) {}
        flushQueue().then(function () { renderAuth(); });
      }
    }
    renderAuth();
    if (signBtn) signBtn.addEventListener('click', function () {
      renderAuth('⏳ Magic link bhej raha hai…');
      signInMagicLink(emailEl ? emailEl.value : '').then(function (r) {
        renderAuth((r.ok ? '✅ ' : '⚠️ ') + r.reason); });
    });
    if (syncBtn) syncBtn.addEventListener('click', function () {
      flushQueue().then(function (r) {
        renderAuth(r.ok ? '✅ Sync ho gaya (' + r.flushed + ' item)' :
          '⚠️ Sync nahi hua: ' + (r.reason || '') + ' · ' + r.remaining + ' baaki'); });
    });
    return true;
  }


  /* ---- v106 auth + CRUD (Advanced only UI, main frontend simple) ---- */
  var QUEUE_KEY = 'lcv_backend_queue_v1';
  var SESSION_KEY = 'lcv_backend_session_v1';
  var publicConfig = null;
  function storage(kind, opts) {
    if (opts && opts.storage) return opts.storage;
    try { return kind === 'session' ? root.sessionStorage : root.localStorage; } catch (e) { return null; }
  }
  function getSession(opts) {
    var st = storage('session', opts); if (!st) return null;
    try { var s = JSON.parse(st.getItem(SESSION_KEY) || 'null');
      if (s && s.accessToken && (!s.expiresAt || s.expiresAt > Date.now())) return s;
    } catch (e) {}
    return null;
  }
  function setSession(sess, opts) {
    var st = storage('session', opts); if (!st) return false;
    if (!sess) { st.removeItem(SESSION_KEY); return true; }
    st.setItem(SESSION_KEY, JSON.stringify(sess)); return true;
  }
  // Magic-link redirect hash parse: #access_token=...&expires_in=...
  function parseAuthCallback(hash, opts) {
    hash = String(hash || '').replace(/^#/, '');
    var q = {}; hash.split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i > 0) q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
    if (!q.access_token) return null;
    var sess = { accessToken: q.access_token,
      expiresAt: Date.now() + (parseInt(q.expires_in || '3600', 10) * 1000) };
    setSession(sess, opts); return sess;
  }
  function fetchJson(url, req, opts) {
    var fetchFn = (opts && opts.fetchFn) || (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) return Promise.resolve({ ok: false, status: 0, reason: 'no-fetch', body: null });
    return fetchFn(url, req).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (body) {
        return { ok: !!res.ok, status: res.status, body: body,
          reason: res.ok ? 'ok' : ((body && body.error) || ('http-' + res.status)) };
      });
    }).catch(function () { return { ok: false, status: 0, reason: 'offline', body: null }; });
  }
  function getPublicConfig(opts) {
    if (publicConfig && !(opts && opts.force)) return Promise.resolve(publicConfig);
    return fetchJson(BASE_URL + '/api/public-config', { method: 'GET', credentials: 'omit' }, opts)
      .then(function (r) {
        publicConfig = r.ok && r.body ? r.body
          : { supabaseUrl: null, supabaseAnonKey: null, authConfigured: false, reason: r.reason };
        return publicConfig;
      });
  }
  // Email magic link (Supabase Auth OTP). Password chat me kabhi nahi.
  function signInMagicLink(email, opts) {
    opts = opts || {};
    if (!email || String(email).indexOf('@') < 1)
      return Promise.resolve({ ok: false, reason: 'valid email chahiye' });
    return getPublicConfig(opts).then(function (cfg) {
      if (!cfg.authConfigured)
        return { ok: false, reason: 'auth-not-configured — backend public-config me Supabase anon key nahi (deploy update baaki)' };
      var redirect = opts.redirectTo || (root.location ? root.location.origin + root.location.pathname : undefined);
      return fetchJson(cfg.supabaseUrl.replace(/\/$/, '') + '/auth/v1/otp' +
        (redirect ? '?redirect_to=' + encodeURIComponent(redirect) : ''), {
        method: 'POST', credentials: 'omit',
        headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email).trim(), create_user: true })
      }, opts).then(function (r) {
        return { ok: r.ok, status: r.status,
          reason: r.ok ? 'magic link email par bheja — link kholo, session yahi set hoga' : r.reason };
      });
    });
  }
  function signOut(opts) { setSession(null, opts); return { ok: true, reason: 'signed-out (local session saaf, keys safe)' }; }
  function queueRead(opts) {
    var st = storage('local', opts); if (!st) return [];
    try { return JSON.parse(st.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function queueWrite(items, opts) {
    var st = storage('local', opts); if (!st) return false;
    st.setItem(QUEUE_KEY, JSON.stringify(items.slice(-100))); return true;
  }
  function apiCall(method, path, body, opts) {
    opts = opts || {};
    var sess = getSession(opts);
    if (!sess) {
      // Write ho toh local queue (dedupe opId se), read ho toh honest fail.
      if (method !== 'GET') {
        var opId = opts.opId || (method + ' ' + path + ' ' + JSON.stringify(body || {}));
        var q = queueRead(opts);
        if (!q.some(function (x) { return x.opId === opId; }))
          { q.push({ opId: opId, method: method, path: path, body: body || null, at: Date.now() }); queueWrite(q, opts); }
        return Promise.resolve({ ok: false, queued: true, reason: 'auth-required — local queue me rakha, sign-in ke baad sync hoga' });
      }
      return Promise.resolve({ ok: false, queued: false, reason: 'auth-required — sign-in bina backend data nahi milega' });
    }
    return fetchJson(BASE_URL + path, {
      method: method, credentials: 'omit',
      headers: { Authorization: 'Bearer ' + sess.accessToken, 'Content-Type': 'application/json' },
      body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(body || {})
    }, opts);
  }
  function flushQueue(opts) {
    var q = queueRead(opts);
    if (!q.length) return Promise.resolve({ ok: true, flushed: 0, remaining: 0 });
    if (!getSession(opts)) return Promise.resolve({ ok: false, flushed: 0, remaining: q.length, reason: 'auth-required' });
    var done = 0;
    function next(i) {
      if (i >= q.length) { queueWrite([], opts); return { ok: true, flushed: done, remaining: 0 }; }
      return apiCall(q[i].method, q[i].path, q[i].body, opts).then(function (r) {
        if (!r.ok) { queueWrite(q.slice(i), opts);
          return { ok: false, flushed: done, remaining: q.length - i, reason: r.reason }; }
        done++; return next(i + 1);
      });
    }
    return Promise.resolve(next(0));
  }
  var crud = {
    listProjects: function (o) { return apiCall('GET', '/api/projects', null, o); },
    createProject: function (b, o) { return apiCall('POST', '/api/projects', b, o); },
    updateProject: function (id, b, o) { return apiCall('PUT', '/api/projects/' + encodeURIComponent(id), b, o); },
    deleteProject: function (id, o) { return apiCall('DELETE', '/api/projects/' + encodeURIComponent(id), null, o); },
    createLyrics: function (b, o) { return apiCall('POST', '/api/lyrics', b, o); },
    listPresets: function (o) { return apiCall('GET', '/api/presets', null, o); },
    createPreset: function (b, o) { return apiCall('POST', '/api/presets', b, o); },
    getSettings: function (o) { return apiCall('GET', '/api/settings', null, o); },
    putSettings: function (b, o) { return apiCall('PUT', '/api/settings', b, o); },
    addHistory: function (b, o) { return apiCall('POST', '/api/history', b, o); },
    addUsage: function (b, o) { return apiCall('POST', '/api/usage', b, o); },
    createCipherTask: function (b, o) { return apiCall('POST', '/api/cipher/tasks', b, o); }
  };
  function authStatusText(opts) {
    var sess = getSession(opts), q = queueRead(opts).length;
    if (sess) return '🔐 Backend: signed in' + (q ? ' · ' + q + ' queued sync baaki' : ' · sync ready');
    return '🔐 Backend: sign-in nahi — studio local chalega' + (q ? ' · ' + q + ' item queue me' : '');
  }

  var api = {
    baseUrl: BASE_URL,
    healthPath: HEALTH_PATH,
    health: health,
    statusText: statusText,
    render: render,
    bind: bind,
    _resetCache: function () { last = null; inflight = null; publicConfig = null; },
    getPublicConfig: getPublicConfig, signInMagicLink: signInMagicLink,
    parseAuthCallback: parseAuthCallback, getSession: getSession, signOut: signOut,
    api: apiCall, crud: crud, flushQueue: flushQueue, queueRead: queueRead,
    authStatusText: authStatusText, queueKey: QUEUE_KEY
  };
  root.LCVBackend = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { bind(); });
    } else { bind(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
