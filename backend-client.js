/* Love in Code Studio v116 — backend health + Supabase auth + CRUD client.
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
      var accepted = parseAuthCallback(root.location.hash);
      // Token hash URL me kabhi mat chhodo, accept ho ya reject.
      try { root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) {}
      if (accepted) flushQueue().then(function () { renderAuth(); });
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
  var PENDING_KEY = 'lcv_backend_pending_signin_v1';
  var QUEUE_MAX_BYTES = 262144;
  var refreshInflight = null;
  var publicConfig = null;
  function storage(kind, opts) {
    if (opts && opts.storage) return opts.storage;
    try { return kind === 'session' ? root.sessionStorage : root.localStorage; } catch (e) { return null; }
  }
  function getSession(opts) {
    var st = storage('session', opts); if (!st) return null;
    try { var s = JSON.parse(st.getItem(SESSION_KEY) || 'null');
      if (s && s.accessToken) {
        if (!s.expiresAt || s.expiresAt > Date.now()) return s;
        if (s.refreshToken) return s; // expired par refresh ho sakta hai
        st.removeItem(SESSION_KEY); // dead session saaf
      }
    } catch (e) {}
    return null;
  }
  function sessionFresh(sess) {
    return !!sess && (!sess.expiresAt || sess.expiresAt > Date.now() + 60000);
  }
  function setSession(sess, opts) {
    var st = storage('session', opts); if (!st) return false;
    if (!sess) { st.removeItem(SESSION_KEY); return true; }
    st.setItem(SESSION_KEY, JSON.stringify(sess)); return true;
  }
  // v116 session-fixation guard: hash token sirf tab accept jab sign-in
  // yahi se shuru hua tha (pending flag, 30 min). Kisi aur ka bheja link
  // session set nahi karega. opts.allowUnsolicited sirf tests ke liye.
  function parseAuthCallback(hash, opts) {
    opts = opts || {};
    hash = String(hash || '').replace(/^#/, '');
    var q = {};
    try { hash.split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i > 0) q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
    } catch (e) { return null; }
    if (!q.access_token || q.access_token.length > 4096) return null;
    if (q.token_type && String(q.token_type).toLowerCase() !== 'bearer') return null;
    var st = storage('session', opts);
    var pending = 0;
    try { pending = parseInt(st && st.getItem(PENDING_KEY) || '0', 10); } catch (e) {}
    if (!opts.allowUnsolicited && !(pending && Date.now() - pending < 1800000)) return null;
    try { if (st) st.removeItem(PENDING_KEY); } catch (e) {}
    var expIn = Math.min(86400, Math.max(60, parseInt(q.expires_in || '3600', 10) || 3600));
    var sess = { accessToken: q.access_token,
      refreshToken: q.refresh_token || null,
      expiresAt: Date.now() + expIn * 1000 };
    setSession(sess, opts); return sess;
  }
  // Access token expire ho toh refresh token se naya (Supabase token grant).
  function refreshSession(opts) {
    opts = opts || {};
    if (refreshInflight) return refreshInflight;
    var sess = getSession(opts);
    if (!sess || !sess.refreshToken)
      return Promise.resolve({ ok: false, reason: 'no-refresh-token — dobara sign in karo' });
    refreshInflight = getPublicConfig(opts).then(function (cfg) {
      if (!cfg.authConfigured) return { ok: false, reason: 'auth-not-configured' };
      return fetchJson(cfg.supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', credentials: 'omit',
        headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: sess.refreshToken })
      }, opts).then(function (r) {
        if (!r.ok || !r.body || !r.body.access_token) {
          setSession(null, opts);
          return { ok: false, status: r.status, reason: 'session-expired — dobara sign in karo' };
        }
        var expIn = Math.min(86400, Math.max(60, parseInt(r.body.expires_in || '3600', 10) || 3600));
        setSession({ accessToken: r.body.access_token,
          refreshToken: r.body.refresh_token || sess.refreshToken,
          expiresAt: Date.now() + expIn * 1000 }, opts);
        return { ok: true, reason: 'refreshed' };
      });
    }).then(function (r) { refreshInflight = null; return r; },
      function () { refreshInflight = null; return { ok: false, reason: 'offline' }; });
    return refreshInflight;
  }
  function fetchJson(url, req, opts) {
    var fetchFn = (opts && opts.fetchFn) || (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) return Promise.resolve({ ok: false, status: 0, reason: 'no-fetch', body: null });
    req = req || {};
    var timer = null;
    try {
      if (!req.signal && typeof AbortController !== 'undefined') {
        var ctrl = new AbortController(); req.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} },
          (opts && opts.timeoutMs) || 10000);
      }
    } catch (e) {}
    return fetchFn(url, req).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.json().catch(function () { return null; }).then(function (body) {
        return { ok: !!res.ok, status: res.status, body: body,
          reason: res.ok ? 'ok' : ((body && body.error) || ('http-' + res.status)) };
      });
    }).catch(function (err) { if (timer) clearTimeout(timer);
      return { ok: false, status: 0, reason: (err && err.name === 'AbortError') ? 'timeout' : 'offline', body: null }; });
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
    email = String(email || '').trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return Promise.resolve({ ok: false, reason: 'valid email chahiye' });
    return getPublicConfig(opts).then(function (cfg) {
      if (!cfg.authConfigured)
        return { ok: false, reason: 'auth-not-configured — backend public-config me Supabase anon key nahi (deploy update baaki)' };
      var redirect = opts.redirectTo || (root.location ? root.location.origin + root.location.pathname : undefined);
      return fetchJson(cfg.supabaseUrl.replace(/\/$/, '') + '/auth/v1/otp' +
        (redirect ? '?redirect_to=' + encodeURIComponent(redirect) : ''), {
        method: 'POST', credentials: 'omit',
        headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, create_user: true })
      }, opts).then(function (r) {
        if (r.ok) { var st = storage('session', opts);
          try { if (st) st.setItem(PENDING_KEY, String(Date.now())); } catch (e) {} }
        return { ok: r.ok, status: r.status,
          reason: r.ok ? 'magic link email par bheja — link kholo, session yahi set hoga' : r.reason };
      });
    });
  }
  function signOut(opts) {
    opts = opts || {};
    var sess = getSession(opts);
    setSession(null, opts);
    if (!sess) return Promise.resolve({ ok: true, reason: 'signed-out (local session saaf, keys safe)' });
    // Server par bhi revoke best-effort; fail ho toh bhi local saaf hai.
    return getPublicConfig(opts).then(function (cfg) {
      if (!cfg.authConfigured) return { ok: true, reason: 'signed-out (local session saaf, keys safe)' };
      return fetchJson(cfg.supabaseUrl.replace(/\/$/, '') + '/auth/v1/logout', {
        method: 'POST', credentials: 'omit',
        headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + sess.accessToken }
      }, opts).then(function () { return { ok: true, reason: 'signed-out (session revoke, keys safe)' }; });
    }).catch(function () { return { ok: true, reason: 'signed-out (local session saaf, keys safe)' }; });
  }
  function queueRead(opts) {
    var st = storage('local', opts); if (!st) return [];
    try { return JSON.parse(st.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function queueWrite(items, opts) {
    var st = storage('local', opts); if (!st) return false;
    try {
      var kept = items.slice(-100);
      while (kept.length && JSON.stringify(kept).length > QUEUE_MAX_BYTES) kept.shift();
      st.setItem(QUEUE_KEY, JSON.stringify(kept)); return true;
    } catch (e) { return false; } // quota full par crash nahi
  }
  // Secret kabhi localStorage queue me nahi: connections path ya
  // apiKey/password/token wala body queue-blocked hai.
  function hasSecret(v, depth) {
    if (!v || typeof v !== 'object' || depth > 4) return false;
    return Object.keys(v).some(function (k) {
      return /^(api_?key|password|token|access_?token|refresh_?token|secret)$/i.test(k) ||
        hasSecret(v[k], depth + 1);
    });
  }
  // v125: opId hi Idempotency-Key hai — direct send, network-fail
  // queue aur flush-retry teeno par wahi key, duplicate row nahi.
  function idemKeyOf(opId) {
    var k = String(opId || '').replace(/[^A-Za-z0-9._:-]/g, '-').slice(0, 128);
    while (k.length < 8) k += '-op';
    return k;
  }
  function apiCall(method, path, body, opts) {
    opts = opts || {};
    var sess = getSession(opts);
    var opId = opts.opId || (method + '-' + path.replace(/[^A-Za-z0-9]+/g, '-') +
      '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
    function queueIt() {
      if (path.indexOf('/api/connections') === 0 || hasSecret(body, 0))
        return Promise.resolve({ ok: false, queued: false,
          reason: 'auth-required — secret wala item queue me nahi rakha, sign-in ke baad dobara bhejo' });
      var q = queueRead(opts);
      if (q.some(function (x) { return x.opId === opId; }))
        return Promise.resolve({ ok: false, queued: true, deduped: true, reason: 'auth-required — pehle se queue me hai' });
      q.push({ opId: opId, method: method, path: path, body: body || null, at: Date.now() });
      if (!queueWrite(q, opts))
        return Promise.resolve({ ok: false, queued: false, reason: 'queue-full — local storage me jagah nahi' });
      return Promise.resolve({ ok: false, queued: true, reason: 'auth-required — local queue me rakha, sign-in ke baad sync hoga' });
    }
    if (!sess) {
      // v133 private-link visitor: signed anon session se apna
      // isolated data. Owner-only routes (connections/cipher) anon
      // par kabhi nahi jayenge.
      var anon = (!opts.noAnon && root.LCVPrivateAccess &&
        path.indexOf('/api/connections') !== 0 &&
        path.indexOf('/api/cipher/') !== 0)
        ? root.LCVPrivateAccess.headers(opts) : {};
      if (anon['X-Anon-Session']) {
        var ah = { 'Content-Type': 'application/json',
          'X-Anon-Session': anon['X-Anon-Session'] };
        if (method === 'POST') ah['Idempotency-Key'] = idemKeyOf(opId);
        return fetchJson(BASE_URL + path, {
          method: method, credentials: 'omit', headers: ah,
          body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(body || {})
        }, opts).then(function (res) {
          if (res.status === 0 && method === 'POST') return queueIt();
          return res;
        });
      }
      if (method !== 'GET') return queueIt();
      return Promise.resolve({ ok: false, queued: false, reason: 'auth-required — sign-in bina backend data nahi milega' });
    }
    function send(token) {
      var headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
      if (method === 'POST') headers['Idempotency-Key'] = idemKeyOf(opId);
      return fetchJson(BASE_URL + path, {
        method: method, credentials: 'omit', headers: headers,
        body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(body || {})
      }, opts);
    }
    var start = sessionFresh(sess) ? Promise.resolve({ ok: true })
      : refreshSession(opts);
    return start.then(function (r) {
      if (!r.ok) {
        if (method !== 'GET') return queueIt();
        return { ok: false, queued: false, reason: r.reason };
      }
      var cur = getSession(opts);
      return send(cur.accessToken).then(function (res) {
        if (res.status === 0 && method === 'POST') return queueIt();
        if (res.status !== 401 || opts._retried) return res;
        // Token server par expire/revoke: ek refresh + ek retry.
        return refreshSession(opts).then(function (rr) {
          if (!rr.ok) return res;
          var next = getSession(opts);
          return next ? send(next.accessToken) : res;
        });
      });
    });
  }
  function flushQueue(opts) {
    var q = queueRead(opts);
    if (!q.length) return Promise.resolve({ ok: true, flushed: 0, remaining: 0, dropped: 0 });
    if (!getSession(opts)) return Promise.resolve({ ok: false, flushed: 0, remaining: q.length, dropped: 0, reason: 'auth-required' });
    var done = 0, dropped = 0;
    function next(i) {
      if (i >= q.length) { queueWrite([], opts); return { ok: true, flushed: done, remaining: 0, dropped: dropped }; }
      var o2 = {}; for (var k in opts) o2[k] = opts[k]; o2.opId = q[i].opId;
      return apiCall(q[i].method, q[i].path, q[i].body, o2).then(function (r) {
        if (r.ok || (q[i].method === 'DELETE' && r.status === 404)) { done++; return next(i + 1); }
        // Permanent 4xx (validation/not-found) queue ko hamesha block
        // nahi karega: drop + count. Auth/rate/server/offline par ruko.
        if (r.status >= 400 && r.status < 500 && [401, 403, 408, 429].indexOf(r.status) < 0) {
          dropped++; return next(i + 1);
        }
        queueWrite(q.slice(i), opts);
        return { ok: false, flushed: done, remaining: q.length - i, dropped: dropped, reason: r.reason };
      });
    }
    return Promise.resolve(next(0));
  }
  var crud = {
    me: function (o) { return apiCall('GET', '/api/me', null, o); },
    listProjects: function (o) { return apiCall('GET', '/api/projects', null, o); },
    getProject: function (id, o) { return apiCall('GET', '/api/projects/' + encodeURIComponent(id), null, o); },
    createProject: function (b, o) { return apiCall('POST', '/api/projects', b, o); },
    updateProject: function (id, b, o) { return apiCall('PUT', '/api/projects/' + encodeURIComponent(id), b, o); },
    deleteProject: function (id, o) { return apiCall('DELETE', '/api/projects/' + encodeURIComponent(id), null, o); },
    listLyrics: function (projectId, o) { return apiCall('GET', '/api/lyrics' + (projectId ? '?project_id=' + encodeURIComponent(projectId) : ''), null, o); },
    createLyrics: function (b, o) { return apiCall('POST', '/api/lyrics', b, o); },
    updateLyrics: function (id, b, o) { return apiCall('PUT', '/api/lyrics/' + encodeURIComponent(id), b, o); },
    deleteLyrics: function (id, o) { return apiCall('DELETE', '/api/lyrics/' + encodeURIComponent(id), null, o); },
    listPresets: function (o) { return apiCall('GET', '/api/presets', null, o); },
    createPreset: function (b, o) { return apiCall('POST', '/api/presets', b, o); },
    updatePreset: function (id, b, o) { return apiCall('PUT', '/api/presets/' + encodeURIComponent(id), b, o); },
    deletePreset: function (id, o) { return apiCall('DELETE', '/api/presets/' + encodeURIComponent(id), null, o); },
    getSettings: function (o) { return apiCall('GET', '/api/settings', null, o); },
    putSettings: function (b, o) { return apiCall('PUT', '/api/settings', b, o); },
    listConnections: function (o) { return apiCall('GET', '/api/connections', null, o); },
    createConnection: function (b, o) { return apiCall('POST', '/api/connections', b, o); },
    deleteConnection: function (id, o) { return apiCall('DELETE', '/api/connections/' + encodeURIComponent(id), null, o); },
    listHistory: function (o) { return apiCall('GET', '/api/history', null, o); },
    addHistory: function (b, o) { return apiCall('POST', '/api/history', b, o); },
    getUsage: function (o) { return apiCall('GET', '/api/usage', null, o); },
    addUsage: function (b, o) { return apiCall('POST', '/api/usage', b, o); },
    listCipherTasks: function (o) { return apiCall('GET', '/api/cipher/tasks', null, o); },
    createCipherTask: function (b, o) { return apiCall('POST', '/api/cipher/tasks', b, o); },
    updateCipherTask: function (id, b, o) { return apiCall('PUT', '/api/cipher/tasks/' + encodeURIComponent(id), b, o); },
    listCipherJobs: function (o) { return apiCall('GET', '/api/cipher/jobs', null, o); },
    createCipherJob: function (b, o) { return apiCall('POST', '/api/cipher/jobs', b, o); },
    updateCipherJob: function (id, b, o) { return apiCall('PUT', '/api/cipher/jobs/' + encodeURIComponent(id), b, o); }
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
    parseAuthCallback: parseAuthCallback, getSession: getSession, signOut: signOut, refreshSession: refreshSession,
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
