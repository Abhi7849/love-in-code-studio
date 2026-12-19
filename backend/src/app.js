'use strict';
const crypto = require('node:crypto');
const { encryptSecret, fingerprint, mask, detectProvider } = require('./crypto');
const { createRateLimiter } = require('./rateLimit');
const { validatePublicSupabaseConfig } = require('./config');
const { createSharedAccess } = require('./sharedAccess');

const str = (v, max = 500) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const optStr = (v, max) => v === undefined || v === null || (typeof v === 'string' && v.length <= max);
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = v => typeof v === 'string' && UUID.test(v);
// JSON depth cap: deeply nested body (20k levels) recursive
// stable()/stringify ko stack-overflow crash kar sakta tha
// (authenticated DoS). Iterative check — khud recursion nahi karta,
// circular object par bhi depth badhte-badhte ruk jata hai.
const MAX_JSON_DEPTH = 32;
const depthOk = (v, max = MAX_JSON_DEPTH) => {
  if (!v || typeof v !== 'object') return true;
  const stack = [[v, 1]];
  while (stack.length) {
    const [cur, d] = stack.pop();
    if (d > max) return false;
    for (const child of Object.values(cur))
      if (child && typeof child === 'object') stack.push([child, d + 1]);
  }
  return true;
};
// JSON field size cap: 1MB body ke andar bhi ek field poora bhar ke
// DB/response bloat nahi karega.
const jsonOk = (v, maxBytes = 65536) => {
  if (v === undefined) return true;
  if (!depthOk(v)) return false;
  try { return JSON.stringify(v).length <= maxBytes; } catch { return false; }
};
const PROVIDERS = ['openai', 'anthropic', 'gemini', 'groq', 'openrouter', 'xai', 'other'];
const STATUSES = ['queued', 'running', 'done', 'failed', 'cancelled', 'stored'];
// v131: fingerprint (key ka SHA-256 prefix) response me nahi jaata —
// frontend use hi nahi karta tha, aur key-derived hash bahar dena
// offline guess-check ka raasta kholta hai. Dedupe ke liye fingerprint
// DB me rehta hai aur filter se match hota hai, select/response me nahi.
const CONNECTION_COLS = ['id', 'provider', 'label', 'masked', 'status', 'created_at', 'updated_at'];
const publicConnection = r => ({ id: r.id, provider: r.provider, label: r.label, masked: r.masked, status: r.status, created_at: r.created_at, updated_at: r.updated_at });
const limitOf = q => Math.min(500, Math.max(1, Math.floor(Number(q && q.limit) || 100)));
// Per-user row quota (POST par): ek user poori DB bhar nahi sakta.
// Caps store.list ke 500-clamp ke andar hain kyunki count() store me
// hai hi nahi — quota check lean ['id'] list se hota hai, isliye
// 500 se upar ka cap enforce hi nahi ho sakta (config me diya toh
// 500 par clamp). Hard cap ke liye DB constraint chahiye hoga;
// yahan instance-local lock concurrent burst ko rokta hai, lekin
// serverless ke alag instances ke beech race phir bhi soft hai.
const ROW_QUOTAS = {
  projects: 200, lyrics: 500, presets: 100,
  cipher_tasks: 500, cipher_jobs: 500,
  api_connections: 20, history_events: 500, usage_events: 500,
};
const quotaOf = (config, table) => {
  const v = config && config.quotas && config.quotas[table];
  return Number.isFinite(v) && v >= 1 ? Math.min(500, Math.floor(v)) : ROW_QUOTAS[table];
};
// Structured request log: sirf method/route-pattern/status/duration
// aur user-id ka hash. Body, query, headers, token, apiKey, email,
// raw path (uuid/secret ho sakta hai) — kabhi log nahi. Logger
// injectable hai (deps.logger ya config.logger: function ya
// {info}/{log}); null/false = band; test env me default quiet,
// warna ek JSON line console par (Vercel logs me dikhegi).
const userHash = id => crypto.createHash('sha256').update(String(id)).digest('hex').slice(0, 16);
function resolveLogger(config, injected) {
  const l = injected !== undefined ? injected : config && config.logger;
  if (l === null || l === false) return null;
  if (typeof l === 'function') return l;
  if (l && typeof l.info === 'function') return e => l.info(e);
  if (l && typeof l.log === 'function') return e => l.log(e);
  if (config && config.env === 'test') return null;
  return e => console.log(JSON.stringify(e));
}

function createRoutes({ config, store, authenticate, logger: injectedLogger, sharedAccess: injectedShared }) {
  const logger = resolveLogger(config, injectedLogger);
  const shared = injectedShared || createSharedAccess({ config });
  // Quota check + insert ek hi per-user-table lock me: bina iske
  // concurrent POSTs cap-1 par sab count pass karke cap tod dete.
  const createLocks = new Map();
  const withCreateLock = (key, fn) => {
    const prev = createLocks.get(key) || Promise.resolve();
    const run = prev.then(fn, fn);
    const tail = run.then(() => {}, () => {});
    createLocks.set(key, tail);
    tail.then(() => { if (createLocks.get(key) === tail) createLocks.delete(key); });
    return run;
  };
  // Validation ke BAAD chalta hai (galat body par 400 hi milega,
  // quota 403 nahi). Idempotent replay handler tak aata hi nahi,
  // isliye quota full hone par bhi purana 201 replay hota hai.
  const quotaExceeded = async (table, user) => {
    const cap = quotaOf(config, table);
    const rows = await store.list(table, user.id, {}, cap, ['id']);
    return rows.length >= cap
      ? { status: 403, json: { error: 'storage quota exceeded: ' + table + ' limit ' + cap + ' per user', quota: { table, limit: cap } } }
      : null;
  };
  const createWithQuota = (table, user, insertFn) => withCreateLock(user.id + '|' + table, async () => {
    const q = await quotaExceeded(table, user);
    return q || insertFn();
  });
  // filterKey: sirf lyrics par project_id filter (pehle har table par
  // lagta tha — presets/cipher par Supabase column error = 500).
  const crud = (table, validate, pick, filterKey) => ({
    list: async ({ user, query }) => {
      const filter = {};
      if (filterKey && query[filterKey]) {
        if (!isUuid(query[filterKey])) return { status: 400, json: { error: filterKey + ' must be uuid' } };
        filter[filterKey] = query[filterKey];
      }
      return { status: 200, json: { items: await store.list(table, user.id, filter, limitOf(query)) } };
    },
    create: async ({ user, body }) => {
      const err = validate(body); if (err) return { status: 400, json: { error: err } };
      return createWithQuota(table, user, async () =>
        ({ status: 201, json: await store.insert(table, user.id, pick(body)) }));
    },
    get: async ({ user, params }) => {
      if (!isUuid(params.id)) return { status: 404, json: { error: 'not found' } };
      const r = await store.get(table, user.id, params.id);
      return r ? { status: 200, json: r } : { status: 404, json: { error: 'not found' } };
    },
    update: async ({ user, params, body }) => {
      if (!isUuid(params.id)) return { status: 404, json: { error: 'not found' } };
      const err = validate(body, true); if (err) return { status: 400, json: { error: err } };
      const patch = pick(body);
      if (!Object.keys(patch).length) return { status: 400, json: { error: 'no updatable fields' } };
      const r = await store.update(table, user.id, params.id, patch);
      return r ? { status: 200, json: r } : { status: 404, json: { error: 'not found' } };
    },
    remove: async ({ user, params }) => {
      if (!isUuid(params.id)) return { status: 404, json: { error: 'not found' } };
      return (await store.remove(table, user.id, params.id)) ? { status: 204, json: null } : { status: 404, json: { error: 'not found' } };
    },
  });

  // v116 validators: partial update par bhi present field ka type/length
  // check (pehle title:number par .trim() crash = 500, content bina cap).
  const projects = crud('projects',
    (b, partial) => (!obj(b) || (!partial && !str(b.title, 200)) || (b.title !== undefined && !str(b.title, 200)) ||
      !optStr(b.song_title, 300) || !optStr(b.artist, 300) ||
      (b.data !== undefined && (!obj(b.data) || !jsonOk(b.data, 262144)))) ? 'title required (<=200), data must be object <=256KB' : null,
    b => ({ ...(b.title !== undefined && { title: b.title.trim() }), ...(b.song_title !== undefined && { song_title: b.song_title }), ...(b.artist !== undefined && { artist: b.artist }), ...(b.data !== undefined && { data: b.data }) }));
  const lyrics = crud('lyrics',
    (b, partial) => (!obj(b) || (!partial && (!isUuid(b.project_id) || !str(b.content, 100000))) ||
      (b.project_id !== undefined && !isUuid(b.project_id)) ||
      (b.content !== undefined && !str(b.content, 100000)) ||
      !optStr(b.language, 20) || !jsonOk(b.timing, 262144)) ? 'project_id (uuid) and content (<=100000) required' : null,
    b => ({ ...(b.project_id !== undefined && { project_id: b.project_id }), ...(b.content !== undefined && { content: b.content }), ...(b.language !== undefined && { language: b.language }), ...(b.timing !== undefined && { timing: b.timing }) }),
    'project_id');
  const presets = crud('presets',
    (b, partial) => (!obj(b) || (!partial && !str(b.name, 200)) || (b.name !== undefined && !str(b.name, 200)) ||
      (b.config !== undefined && (!obj(b.config) || !jsonOk(b.config)))) ? 'name required (<=200), config must be object <=64KB' : null,
    b => ({ ...(b.name !== undefined && { name: b.name.trim() }), ...(b.config !== undefined && { config: b.config }) }));
  const cipherVal = req => (b, partial) => (!obj(b) || (!partial && !str(b[req], req === 'title' ? 300 : 100)) ||
    (b[req] !== undefined && !str(b[req], req === 'title' ? 300 : 100)) ||
    !optStr(b.agent, 100) || (b.status !== undefined && !STATUSES.includes(b.status)) ||
    !jsonOk(b.payload) || !jsonOk(b.result) || !optStr(b.error, 1000))
    ? req + ' required, status must be one of ' + STATUSES.join('/') : null;
  const cipherTasks = crud('cipher_tasks', cipherVal('title'),
    b => ({ ...(b.title !== undefined && { title: b.title.trim() }), ...(b.agent !== undefined && { agent: b.agent }), ...(b.status !== undefined && { status: b.status }), ...(b.payload !== undefined && { payload: b.payload }), ...(b.result !== undefined && { result: b.result }) }));
  const cipherJobs = crud('cipher_jobs', cipherVal('kind'),
    b => ({ ...(b.kind !== undefined && { kind: b.kind.trim() }), ...(b.status !== undefined && { status: b.status }), ...(b.payload !== undefined && { payload: b.payload }), ...(b.result !== undefined && { result: b.result }), ...(b.error !== undefined && { error: b.error }) }));

  const routes = [];
  const add = (method, pattern, handler, auth = true) => routes.push({ method, parts: pattern.split('/').filter(Boolean), handler, auth });

  add('GET', '/', async () => ({ status: 200, json: { ok: true, service: 'love-in-code-studio-backend', store: store.kind, supabaseConfigured: config.supabaseConfigured, endpoints: ['/health', '/health/ready', '/api/public-config'] } }), false);
  add('GET', '/health', async () => ({ status: 200, json: { ok: true, service: 'love-in-code-studio-backend', store: store.kind, supabaseConfigured: config.supabaseConfigured } }), false);
  add('GET', '/health/ready', async () => { const h = await store.health(); return { status: h.ok ? 200 : 503, json: h }; }, false);
  // Public-config defence-in-depth: assertProductionConfig deploy par
  // validate karta hai, par manually bana galat config bhi yahan leak
  // nahi karega. Key/url present par invalid (service-role/secret key,
  // dusre project ki key, non-Supabase host) -> 503, kuch public nahi.
  // Config absent (local dev) -> pehle jaisa 200 + authConfigured false.
  add('GET', '/api/public-config', async () => {
    const check = validatePublicSupabaseConfig(config);
    if (check.ok) return { status: 200, json: {
      supabaseUrl: config.supabaseUrl,
      supabaseAnonKey: config.supabaseAnonKey,
      authConfigured: true,
      store: store.kind,
    } };
    if (check.reason === 'missing') return { status: 200, json: {
      supabaseUrl: null, supabaseAnonKey: null, authConfigured: false, store: store.kind,
    } };
    return { status: 503, json: {
      error: 'public config misconfigured',
      supabaseUrl: null, supabaseAnonKey: null, authConfigured: false, store: store.kind,
    } };
  }, false);
  // v116: session verify readiness — frontend signed-in sach me confirm kare.
  add('GET', '/api/me', async ({ user }) => ({ status: 200, json: { id: user.id, email: user.email || null, anonymous: Boolean(user.anonymous), store: store.kind } }), 'anon');

  // v133 private-link shared access. Visitor: link token -> signed
  // anonymous session (koi login/signup nahi). Galat token aur
  // disabled sharing ek hi generic 401 dete hain (oracle nahi).
  // Owner endpoints sirf SHARED_ACCESS_OWNER_ID wale authenticated
  // user ke liye hain; token sirf enable/rotate response me ek baar
  // owner ko milta hai, status/public response me kabhi nahi.
  add('POST', '/api/shared-access/session', async ({ body }) => {
    if (!obj(body) || !shared.validateToken(body.token))
      return { status: 401, json: { error: 'invalid or disabled shared link' } };
    return { status: 200, json: shared.issueSession() };
  }, false);
  add('GET', '/api/shared-access/status', async () => ({ status: 200, json: shared.status() }), 'owner');
  add('POST', '/api/shared-access/enable', async () => ({ status: 200, json: shared.enable() }), 'owner');
  add('POST', '/api/shared-access/rotate', async () => ({ status: 200, json: shared.rotate() }), 'owner');
  add('POST', '/api/shared-access/disable', async () => ({ status: 200, json: shared.disable() }), 'owner');

  add('GET', '/api/settings', async ({ user }) => ({ status: 200, json: (await store.list('user_settings', user.id, {}, 1))[0] || { user_id: user.id, preferences: {} } }), 'anon');
  add('PUT', '/api/settings', async ({ user, body }) => {
    if (!obj(body) || !obj(body.preferences) || !jsonOk(body.preferences, 32768))
      return { status: 400, json: { error: 'preferences object required (<=32KB)' } };
    return { status: 200, json: await store.upsertSettings(user.id, { preferences: body.preferences }) };
  }, 'anon');

  add('GET', '/api/connections', async ({ user, query }) => ({ status: 200, json: { items: (await store.list('api_connections', user.id, {}, limitOf(query), CONNECTION_COLS)).map(publicConnection) } }));
  add('POST', '/api/connections', async ({ user, body }) => {
    if (!obj(body) || !str(body.apiKey, 500) || /[\s\x00-\x1f\x7f]/.test(body.apiKey.trim()))
      return { status: 400, json: { error: 'apiKey required (no whitespace/control chars)' } };
    if (body.provider !== undefined && !PROVIDERS.includes(String(body.provider).toLowerCase()))
      return { status: 400, json: { error: 'provider must be one of ' + PROVIDERS.join('/') } };
    if (!optStr(body.label, 100)) return { status: 400, json: { error: 'label <=100 chars' } };
    const key = body.apiKey.trim();
    const provider = body.provider ? String(body.provider).toLowerCase() : detectProvider(key);
    const fp = fingerprint(key);
    // Dedupe quota se PEHLE (quota full par bhi duplicate ka 409
    // milega, 403 nahi) — dono ek hi lock me taaki concurrent
    // same-key POSTs do row na bana dein.
    return withCreateLock(user.id + '|api_connections', async () => {
      const existing = (await store.list('api_connections', user.id, { fingerprint: fp }, 1, CONNECTION_COLS))[0];
      if (existing) return { status: 409, json: { error: 'key already stored', connection: publicConnection(existing) } };
      const q = await quotaExceeded('api_connections', user);
      if (q) return q;
      const row = await store.insert('api_connections', user.id, {
        provider, label: str(body.label, 100) ? body.label.trim() : provider,
        encrypted_key: encryptSecret(key, config.encryptionKey),
        masked: mask(key), fingerprint: fp, status: 'stored',
      });
      return { status: 201, json: publicConnection(row) };
    });
  });
  add('DELETE', '/api/connections/:id', async ({ user, params }) =>
    (!isUuid(params.id) || !(await store.remove('api_connections', user.id, params.id)))
      ? { status: 404, json: { error: 'not found' } } : { status: 204, json: null });

  const ownProject = async (user, projectId) => !projectId || !isUuid(projectId) || Boolean(await store.get('projects', user.id, projectId)); // invalid uuid validation 400 dega
  const lyricsGuarded = { ...lyrics,
    create: async (ctx) => (await ownProject(ctx.user, ctx.body && ctx.body.project_id))
      ? lyrics.create(ctx) : { status: 403, json: { error: 'project not owned by user' } },
    update: async (ctx) => (await ownProject(ctx.user, ctx.body && ctx.body.project_id))
      ? lyrics.update(ctx) : { status: 403, json: { error: 'project not owned by user' } },
  };
  // Anon visitor ko sirf apne projects/lyrics/presets milte hain.
  // Connections (owner API keys) aur cipher (owner task records)
  // authenticated-user-only rehte hain — anon session wahan kabhi
  // accept nahi hota, isliye owner keys/history expose nahi hote.
  for (const [name, c, mode] of [['projects', projects, 'anon'], ['lyrics', lyricsGuarded, 'anon'], ['presets', presets, 'anon'], ['cipher/tasks', cipherTasks, true], ['cipher/jobs', cipherJobs, true]]) {
    add('GET', '/api/' + name, c.list, mode); add('POST', '/api/' + name, c.create, mode);
    add('GET', '/api/' + name + '/:id', c.get, mode); add('PUT', '/api/' + name + '/:id', c.update, mode);
    add('DELETE', '/api/' + name + '/:id', c.remove, mode);
  }

  add('GET', '/api/history', async ({ user, query }) => ({ status: 200, json: { items: await store.list('history_events', user.id, {}, limitOf(query)) } }), 'anon');
  add('POST', '/api/history', async ({ user, body }) => {
    if (!obj(body) || !str(body.event, 100) || (body.detail !== undefined && (!obj(body.detail) || !jsonOk(body.detail, 16384))))
      return { status: 400, json: { error: 'event required, detail object <=16KB' } };
    return createWithQuota('history_events', user, async () =>
      ({ status: 201, json: await store.insert('history_events', user.id, { event: body.event.trim(), detail: body.detail || {} }) }));
  }, 'anon');
  add('GET', '/api/usage', async ({ user }) => {
    const items = await store.list('usage_events', user.id, {}, 500, ['kind', 'tokens']);
    const byKind = {}; let totalTokens = 0;
    for (const i of items) { byKind[i.kind] = (byKind[i.kind] || 0) + 1; totalTokens += Number(i.tokens || 0) || 0; }
    // Sach: summary latest 500 events par hai, poori history ka daava nahi.
    return { status: 200, json: { totalEvents: items.length, totalTokens, byKind, window: 'latest-500' } };
  }, 'anon');
  add('POST', '/api/usage', async ({ user, body }) => {
    const tokens = body && body.tokens === undefined ? 0 : Number(body && body.tokens);
    if (!obj(body) || !str(body.kind, 100) || !Number.isFinite(tokens) || tokens < 0 || tokens > 10000000 ||
        (body.provider !== undefined && body.provider !== null && !PROVIDERS.includes(String(body.provider).toLowerCase())) ||
        (body.detail !== undefined && (!obj(body.detail) || !jsonOk(body.detail, 16384))))
      return { status: 400, json: { error: 'kind required, tokens 0..10000000, provider allowlist' } };
    return createWithQuota('usage_events', user, async () =>
      ({ status: 201, json: await store.insert('usage_events', user.id, { kind: body.kind.trim(), provider: body.provider ? String(body.provider).toLowerCase() : null, tokens: Math.floor(tokens), detail: body.detail || {} }) }));
  }, 'anon');

  // v125 idempotency: retry/queue-flush par duplicate POST row nahi
  // banega. Cache instance-local hai (serverless me har instance alag) —
  // isliye ye duplicate-window ghataata hai, DB unique constraint ka
  // daava nahi. Sirf 201 cache hota hai; fail par retry allowed.
  const idemCache = new Map();
  const IDEM_TTL_MS = 10 * 60 * 1000, IDEM_MAX = 1000;
  // depth guard defence-in-depth hai: handle() pehle hi >32 reject
  // karta hai, phir bhi stable() kabhi unbounded recurse nahi karega.
  const stable = (v, d = 0) => d > MAX_JSON_DEPTH ? '"[too-deep]"'
    : Array.isArray(v) ? '[' + v.map(x => stable(x, d + 1)).join(',') + ']'
    : v && typeof v === 'object'
      ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k], d + 1)).join(',') + '}'
      : JSON.stringify(v === undefined ? null : v);
  const bodyHash = b => crypto.createHash('sha256').update(stable(b || {})).digest('hex');
  const clone = o => JSON.parse(JSON.stringify(o));
  function idemPrune(now) {
    for (const [k, e] of idemCache) if (e.done && e.expires <= now) idemCache.delete(k);
    while (idemCache.size > IDEM_MAX) {
      let removed = false;
      for (const [k, e] of idemCache) if (e.done) { idemCache.delete(k); removed = true; break; }
      if (!removed) break;
    }
  }
  const limiter = createRateLimiter({ limit: config.rateLimitPerMinute });
  const ipLimiter = createRateLimiter({ limit: Math.max(config.rateLimitPerMinute * 2, 4) });

  // ctx sirf log ke liye hai (route pattern, user id, error name) —
  // response me kabhi nahi jaata.
  async function handleInner({ method, path, query = {}, body = {}, headers = {}, ip = 'unknown' }, ctx = {}) {
    const parts = String(path || '/').split('/').filter(Boolean);
    for (const r of routes) {
      if (r.method !== method || r.parts.length !== parts.length) continue;
      const params = {}; let ok = true;
      for (let i = 0; i < r.parts.length; i++) {
        if (r.parts[i].startsWith(':')) {
          try { params[r.parts[i].slice(1)] = decodeURIComponent(parts[i]); }
          catch { return { status: 400, json: { error: 'bad path encoding' } }; }
        } else if (r.parts[i] !== parts[i]) { ok = false; break; }
      }
      if (!ok) continue;
      ctx.route = '/' + r.parts.join('/');
      // v116: IP limit auth SE PEHLE — unauth flood Supabase Auth API
      // ko unthrottled nahi marega. Phir per-user limit.
      const iprl = ipLimiter('ip:' + ip);
      if (!iprl.allowed) return { status: 429, json: { error: 'rate limited', retryAfterSec: iprl.retryAfterSec }, headers: { 'Retry-After': String(iprl.retryAfterSec) } };
      let user = null;
      if (r.auth) {
        user = await authenticate({ headers });
        // 'anon' mode: authenticated user, ya private-link se mila
        // signed anonymous session. Identity signature se banti hai,
        // browser-supplied id kabhi nahi. Baaki modes (true/'owner')
        // anon session accept hi nahi karte.
        if (!user && r.auth === 'anon')
          user = shared.verifySession(headers['x-anon-session'] || headers['X-Anon-Session']);
        if (!user) return { status: 401, json: { error: 'unauthorized' }, headers: { 'WWW-Authenticate': 'Bearer' } };
        if (r.auth === 'owner' && !shared.isOwner(user))
          return { status: 403, json: { error: 'owner only' } };
        ctx.userId = user.id;
        const rl = limiter('user:' + user.id);
        if (!rl.allowed) return { status: 429, json: { error: 'rate limited', retryAfterSec: rl.retryAfterSec }, headers: { 'Retry-After': String(rl.retryAfterSec) } };
      }
      // Depth check IP-limit + auth ke baad, handler/idempotency-hash
      // se pehle: deep body 400, crash kabhi nahi, row bhi nahi banta.
      if (body && typeof body === 'object' && !depthOk(body))
        return { status: 400, json: { error: 'json too deep (max ' + MAX_JSON_DEPTH + ')' } };
      const run = async () => {
        try { return await r.handler({ user, params, body: body || {}, query }); }
        // Error swallow response ke liye hai, log ke liye nahi: sirf
        // error ka NAME log hoga — message/stack me secret/DB detail
        // ho sakta hai, wo kabhi nahi.
        catch (err) { ctx.errorName = err && err.name; return { status: 500, json: { error: 'internal error' } }; }
      };
      const idemKey = method === 'POST' && r.auth
        ? (headers['idempotency-key'] || headers['Idempotency-Key']) : null;
      if (!idemKey) return run();
      if (typeof idemKey !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(idemKey))
        return { status: 400, json: { error: 'Idempotency-Key must be 8-128 chars [A-Za-z0-9._:-]' } };
      const scope = user.id + '|' + method + '|' + parts.join('/') + '|' + idemKey;
      const hash = bodyHash(body);
      const now = Date.now();
      idemPrune(now);
      const existing = idemCache.get(scope);
      if (existing && existing.expires > now) {
        if (existing.hash !== hash)
          return { status: 409, json: { error: 'Idempotency-Key reused with different body' } };
        const out = await existing.promise;
        if (out.status !== 201) return clone(out);
        return { ...clone(out), headers: { ...(out.headers || {}), 'Idempotency-Replayed': 'true' } };
      }
      const entry = { hash, expires: now + IDEM_TTL_MS, done: false, promise: null };
      entry.promise = run().then(out => { entry.done = true; return out; });
      idemCache.set(scope, entry);
      idemPrune(now);
      const out = await entry.promise;
      if (out.status !== 201) idemCache.delete(scope); // fail par retry band nahi
      return out;
    }
    return { status: 404, json: { error: 'not found' } };
  }
  // Top-level wrap: auth/store/hash kahin bhi throw kare toh saaf 500
  // JSON — Express 4 async rejection pakadta nahi, invocation crash
  // (DoS/cost) hota tha.
  async function handle(args) {
    const started = Date.now();
    const ctx = {};
    let out;
    try { out = await handleInner(args, ctx); }
    catch (err) { ctx.errorName = err && err.name; out = { status: 500, json: { error: 'internal error' } }; }
    if (logger) {
      // Logger throw kare toh request fail nahi hogi — log best-effort hai.
      try {
        const entry = {
          ts: new Date().toISOString(),
          level: out.status >= 500 ? 'error' : out.status >= 400 ? 'warn' : 'info',
          event: 'request',
          method: /^[A-Z]{1,10}$/.test(args && args.method) ? args.method : 'UNKNOWN',
          path: ctx.route || '(unmatched)',
          status: out.status,
          durationMs: Math.max(0, Date.now() - started),
          user: ctx.userId ? userHash(ctx.userId) : null,
        };
        if (ctx.errorName)
          entry.error = /^[A-Za-z][A-Za-z0-9]{0,49}$/.test(ctx.errorName) ? ctx.errorName : 'Error';
        logger(entry);
      } catch { /* logging kabhi request nahi todega */ }
    }
    return out;
  }
  return { handle, routes };
}

function createServer(deps) {
  const { handle } = createRoutes(deps);
  const { config } = deps;
  const prodLike = Boolean(config.isProduction || config.deployed || config.env === 'production');
  const cors = (req, res) => {
    const origin = req.headers.origin;
    // Defence-in-depth: production me localhost origin config me galti
    // se aa bhi jaye toh allow nahi hoga.
    const localhostOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
    if (origin && config.corsOrigins.includes(origin) && !(prodLike && localhostOrigin))
      res.setHeader('Access-Control-Allow-Origin', origin);
    if (prodLike) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Idempotency-Key, X-Anon-Session');
    res.setHeader('Access-Control-Expose-Headers', 'Idempotency-Replayed, Retry-After');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store'); // authenticated JSON cache nahi
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  };
  const send = (res, out) => {
    for (const [k, v] of Object.entries(out.headers || {})) res.setHeader(k, v);
    if (out.status === 204) { res.statusCode = 204; return res.end(); }
    res.statusCode = out.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(out.json));
  };
  let express = null;
  try { express = require('express'); } catch { /* fallback below */ }
  if (express) {
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', 1); // Vercel proxy ke peeche asal client IP
    app.use((req, res, next) => { cors(req, res); if (req.method === 'OPTIONS') return res.sendStatus(204); next(); });
    app.use(express.json({ limit: '1mb' }));
    app.all('*', async (req, res) => {
      try {
        send(res, await handle({ method: req.method, path: req.path, query: req.query, body: req.body, headers: req.headers, ip: req.ip }));
      } catch {
        if (!res.headersSent) { res.statusCode = 500; res.setHeader('Content-Type', 'application/json'); res.end('{"error":"internal error"}'); }
        else res.end();
      }
    });
    // Bad/oversize JSON: HTML stack page nahi, saaf JSON error.
    app.use((err, req, res, next) => {
      if (res.headersSent) return next(err);
      const status = err && err.type === 'entity.too.large' ? 413 : 400;
      send(res, { status, json: { error: status === 413 ? 'body too large' : 'bad json' } });
    });
    return app;
  }
  const http = require('node:http');
  return http.createServer((req, res) => {
    cors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const chunks = []; let bytes = 0, tooBig = false;
    req.on('data', c => { bytes += c.length; if (bytes > 1e6) { tooBig = true; req.destroy(); } else chunks.push(c); });
    req.on('end', async () => {
      if (tooBig) return;
      try {
        const url = new URL(req.url, 'http://localhost');
        let body = {};
        try { const raw = Buffer.concat(chunks).toString('utf8'); body = raw ? JSON.parse(raw) : {}; }
        catch { return send(res, { status: 400, json: { error: 'bad json' } }); }
        send(res, await handle({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), body, headers: req.headers, ip: req.socket.remoteAddress }));
      } catch {
        if (!res.headersSent) { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end('{"error":"internal error"}'); }
        else res.end();
      }
    });
  });
}
module.exports = { createRoutes, createServer, ROW_QUOTAS };
