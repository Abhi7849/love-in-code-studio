/* Love in Code Studio v133 — no-login direct access + private link.
   App bina login/signup/OTP khulta hai. Owner private link share kare
   toh token hash me aata hai (#k=...), URL se turant strip hota hai,
   sirf sessionStorage (tab band = gaya) me rehta hai, aur backend
   validation ke liye header me jaata hai — frontend source/config me
   koi secret nahi. Saved API keys (lcv_api_keys_v1) ko ye file kabhi
   nahi chhuti. Token na ho toh bhi studio local direct chalega;
   backend validation fail ho toh honest status, fake access nahi. */
(function (root) {
  'use strict';
  var TOKEN_KEY = 'lcv_private_access_v1';
  var ANON_KEY = 'lcv_anon_session_v1';
  var SESSION_URL = 'https://love-in-code-backend.vercel.app/api/shared-access/session';
  var state = { mode: 'direct', reason: 'no-token' };

  function parseToken(search, hash) {
    function from(str) {
      str = String(str || '').replace(/^[?#]/, '');
      var parts = str.split('&');
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf('=');
        if (eq < 1) continue;
        var k = parts[i].slice(0, eq);
        if (k === 'k' || k === 'access') {
          try {
            var v = decodeURIComponent(parts[i].slice(eq + 1));
            if (/^[A-Za-z0-9._~-]{8,256}$/.test(v)) return v;
          } catch (e) { return null; }
          return null;
        }
      }
      return null;
    }
    return from(hash) || from(search);
  }

  function stripTokenFromUrl(loc) {
    try {
      var url = new URL(loc.href);
      url.searchParams.delete('k');
      url.searchParams.delete('access');
      if (url.hash) {
        var h = url.hash.replace(/^#/, '').split('&').filter(function (p) {
          return p.indexOf('k=') !== 0 && p.indexOf('access=') !== 0;
        }).join('&');
        url.hash = h ? '#' + h : '';
      }
      return url.pathname + url.search + url.hash;
    } catch (e) { return null; }
  }

  function store(opts) {
    if (opts && opts.storage) return opts.storage;
    try { return root.sessionStorage; } catch (e) { return null; }
  }
  function getToken(opts) {
    var st = store(opts); if (!st) return null;
    try { return st.getItem(TOKEN_KEY) || null; } catch (e) { return null; }
  }
  function setToken(v, opts) {
    var st = store(opts); if (!st) return false;
    try {
      if (v) st.setItem(TOKEN_KEY, v); else st.removeItem(TOKEN_KEY);
      return true;
    } catch (e) { return false; }
  }
  function anonId(opts) {
    // Sirf backend-issued signed session. Local random id backend
    // kabhi accept nahi karega, isliye invent nahi karte.
    var st = store(opts); if (!st) return null;
    try { return st.getItem(ANON_KEY) || null; } catch (e) { return null; }
  }
  function setSession(v, opts) {
    var st = store(opts); if (!st) return false;
    try {
      if (v) st.setItem(ANON_KEY, v); else st.removeItem(ANON_KEY);
      return true;
    } catch (e) { return false; }
  }
  function sessionFresh(v) {
    var parts = String(v || '').split('.');
    return parts.length === 4 && /^\d+$/.test(parts[1]) &&
      Number(parts[1]) > Math.floor(Date.now() / 1000);
  }
  function headers(opts) {
    var h = {};
    var a = anonId(opts);
    if (a && sessionFresh(a)) h['X-Anon-Session'] = a;
    return h;
  }
  function statusText() {
    if (state.mode === 'private') return '🔒 Private link active — login nahi chahiye';
    if (state.mode === 'invalid') return '⚠️ Private link purana/band hai — studio local chalega, naya link maango';
    if (state.mode === 'pending') return '🔒 Private link mila — backend validation baaki, studio direct chalega';
    return '✅ Direct access — login nahi chahiye';
  }
  function render(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return;
    var el = doc.getElementById('privateaccessstatus');
    if (el) el.textContent = statusText();
  }

  function validate(opts) {
    opts = opts || {};
    var token = getToken(opts);
    if (!token) {
      var existing = anonId(opts);
      state = (existing && sessionFresh(existing))
        ? { mode: 'private', reason: 'session' }
        : { mode: 'direct', reason: 'no-token' };
      render(opts.doc); return Promise.resolve(state);
    }
    var fetchFn = opts.fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) { state = { mode: 'pending', reason: 'no-fetch' }; render(opts.doc); return Promise.resolve(state); }
    // Backend contract: POST {token} -> {sessionToken}. Raw link
    // token sirf is ek exchange me jaata hai, phir clear ho jaata hai;
    // aage sirf signed X-Anon-Session header chalta hai.
    return fetchFn(opts.url || SESSION_URL, {
      method: 'POST', cache: 'no-store', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token })
    }).then(function (res) {
      if (res && res.ok) {
        return res.json().catch(function () { return null; }).then(function (body) {
          if (body && body.sessionToken && sessionFresh(body.sessionToken)) {
            setSession(body.sessionToken, opts);
            setToken(null, opts);
            state = { mode: 'private', reason: 'validated' };
          } else state = { mode: 'pending', reason: 'bad-session-response' };
          render(opts.doc);
          return state;
        });
      }
      if (res && (res.status === 401 || res.status === 403)) {
        setToken(null, opts);
        setSession(null, opts);
        state = { mode: 'invalid', reason: 'rejected-' + res.status };
      } else state = { mode: 'pending', reason: 'backend-' + (res ? res.status : 0) };
      render(opts.doc);
      return state;
    }).catch(function () {
      state = { mode: 'pending', reason: 'offline' };
      render(opts.doc);
      return state;
    });
  }

  function init(opts) {
    opts = opts || {};
    var loc = opts.location || root.location;
    if (loc) {
      var token = parseToken(loc.search, loc.hash);
      if (token) {
        setToken(token, opts);
        var clean = stripTokenFromUrl(loc);
        if (clean && root.history && root.history.replaceState) {
          try { root.history.replaceState(null, '', clean); } catch (e) {}
        }
      }
    }
    render(opts.doc);
    return validate(opts);
  }

  var api = {
    parseToken: parseToken, stripTokenFromUrl: stripTokenFromUrl,
    getToken: getToken, setToken: setToken, anonId: anonId, setSession: setSession, sessionFresh: sessionFresh,
    headers: headers, validate: validate, init: init,
    statusText: statusText,
    state: function () { return state; },
    tokenKey: TOKEN_KEY, anonKey: ANON_KEY
  };
  root.LCVPrivateAccess = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(); });
    } else { init(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
