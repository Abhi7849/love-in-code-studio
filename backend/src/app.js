'use strict';
const { encryptSecret, fingerprint, mask, detectProvider } = require('./crypto');
const { createRateLimiter } = require('./rateLimit');

const str = (v, max = 500) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const publicConnection = r => ({ id: r.id, provider: r.provider, label: r.label, masked: r.masked, fingerprint: r.fingerprint, status: r.status, created_at: r.created_at, updated_at: r.updated_at });

// Route table shared by Express (production) and the built-in http fallback (tests/dev
// without node_modules). Handler signature: async ({user, params, body, query}) => {status, json}
function createRoutes({ config, store, authenticate }) {
  const crud = (table, validate, pick) => ({
    list: async ({ user, query }) => ({ status: 200, json: { items: await store.list(table, user.id, query.project_id ? { project_id: query.project_id } : {}) } }),
    create: async ({ user, body }) => {
      const err = validate(body); if (err) return { status: 400, json: { error: err } };
      return { status: 201, json: await store.insert(table, user.id, pick(body)) };
    },
    get: async ({ user, params }) => { const r = await store.get(table, user.id, params.id); return r ? { status: 200, json: r } : { status: 404, json: { error: 'not found' } }; },
    update: async ({ user, params, body }) => {
      const err = validate(body, true); if (err) return { status: 400, json: { error: err } };
      const r = await store.update(table, user.id, params.id, pick(body));
      return r ? { status: 200, json: r } : { status: 404, json: { error: 'not found' } };
    },
    remove: async ({ user, params }) => (await store.remove(table, user.id, params.id)) ? { status: 204, json: null } : { status: 404, json: { error: 'not found' } },
  });

  const projects = crud('projects',
    (b, partial) => (!obj(b) || (!partial && !str(b.title, 200)) || (b.data !== undefined && !obj(b.data))) ? 'title required, data must be object' : null,
    b => ({ ...(b.title !== undefined && { title: b.title.trim() }), ...(b.song_title !== undefined && { song_title: String(b.song_title).slice(0, 300) }), ...(b.artist !== undefined && { artist: String(b.artist).slice(0, 300) }), ...(b.data !== undefined && { data: b.data }) }));
  const lyrics = crud('lyrics',
    (b, partial) => (!obj(b) || (!partial && (!str(b.project_id, 100) || !str(b.content, 100000)))) ? 'project_id and content required' : null,
    b => ({ ...(b.project_id !== undefined && { project_id: b.project_id }), ...(b.content !== undefined && { content: b.content }), ...(b.language !== undefined && { language: String(b.language).slice(0, 20) }), ...(b.timing !== undefined && { timing: b.timing }) }));
  const presets = crud('presets',
    (b, partial) => (!obj(b) || (!partial && !str(b.name, 200)) || (b.config !== undefined && !obj(b.config))) ? 'name required, config must be object' : null,
    b => ({ ...(b.name !== undefined && { name: b.name.trim() }), ...(b.config !== undefined && { config: b.config }) }));
  const cipherTasks = crud('cipher_tasks',
    (b, partial) => (!obj(b) || (!partial && !str(b.title, 300))) ? 'title required' : null,
    b => ({ ...(b.title !== undefined && { title: b.title.trim() }), ...(b.agent !== undefined && { agent: String(b.agent).slice(0, 100) }), ...(b.status !== undefined && { status: String(b.status).slice(0, 50) }), ...(b.payload !== undefined && { payload: b.payload }), ...(b.result !== undefined && { result: b.result }) }));
  const cipherJobs = crud('cipher_jobs',
    (b, partial) => (!obj(b) || (!partial && !str(b.kind, 100))) ? 'kind required' : null,
    b => ({ ...(b.kind !== undefined && { kind: b.kind.trim() }), ...(b.status !== undefined && { status: String(b.status).slice(0, 50) }), ...(b.payload !== undefined && { payload: b.payload }), ...(b.result !== undefined && { result: b.result }), ...(b.error !== undefined && { error: b.error ? String(b.error).slice(0, 1000) : null }) }));

  const routes = [];
  const add = (method, pattern, handler, auth = true) => routes.push({ method, parts: pattern.split('/').filter(Boolean), handler, auth });

  add('GET', '/', async () => ({ status: 200, json: { ok: true, service: 'love-in-code-studio-backend', store: store.kind, supabaseConfigured: config.supabaseConfigured, endpoints: ['/health', '/health/ready', '/api/public-config'] } }), false);
  add('GET', '/health', async () => ({ status: 200, json: { ok: true, service: 'love-in-code-studio-backend', store: store.kind, supabaseConfigured: config.supabaseConfigured } }), false);
  add('GET', '/health/ready', async () => { const h = await store.health(); return { status: h.ok ? 200 : 503, json: h }; }, false);
  // Publishable config only: anon key RLS ke saath public hai by design.
  // Service-role / encryption / JWT secret kabhi frontend ko nahi.
  add('GET', '/api/public-config', async () => ({ status: 200, json: {
    supabaseUrl: config.supabaseUrl || null,
    supabaseAnonKey: config.supabaseAnonKey || null,
    authConfigured: Boolean(config.supabaseUrl && config.supabaseAnonKey),
    store: store.kind,
  } }), false);

  add('GET', '/api/settings', async ({ user }) => ({ status: 200, json: (await store.list('user_settings', user.id))[0] || { user_id: user.id, preferences: {} } }));
  add('PUT', '/api/settings', async ({ user, body }) => {
    if (!obj(body) || (body.preferences !== undefined && !obj(body.preferences))) return { status: 400, json: { error: 'preferences must be object' } };
    return { status: 200, json: await store.upsertSettings(user.id, { preferences: body.preferences || {} }) };
  });

  // Encrypted API-key manager: plaintext is encrypted immediately, never stored/returned/logged.
  add('GET', '/api/connections', async ({ user }) => ({ status: 200, json: { items: (await store.list('api_connections', user.id)).map(publicConnection) } }));
  add('POST', '/api/connections', async ({ user, body }) => {
    if (!obj(body) || !str(body.apiKey, 500)) return { status: 400, json: { error: 'apiKey required' } };
    const key = body.apiKey.trim();
    const provider = str(body.provider, 50) ? body.provider.trim().toLowerCase() : detectProvider(key);
    const row = await store.insert('api_connections', user.id, {
      provider, label: str(body.label, 100) ? body.label.trim() : provider,
      encrypted_key: encryptSecret(key, config.encryptionKey),
      masked: mask(key), fingerprint: fingerprint(key), status: 'stored',
    });
    return { status: 201, json: publicConnection(row) };
  });
  add('DELETE', '/api/connections/:id', async ({ user, params }) =>
    (await store.remove('api_connections', user.id, params.id)) ? { status: 204, json: null } : { status: 404, json: { error: 'not found' } });

  // Lyrics cross-user guard: project apna hona chahiye, warna 403.
  const ownProject = async (user, projectId) => !projectId || Boolean(await store.get('projects', user.id, projectId));
  const lyricsGuarded = { ...lyrics,
    create: async (ctx) => (await ownProject(ctx.user, ctx.body && ctx.body.project_id))
      ? lyrics.create(ctx) : { status: 403, json: { error: 'project not owned by user' } },
    update: async (ctx) => (await ownProject(ctx.user, ctx.body && ctx.body.project_id))
      ? lyrics.update(ctx) : { status: 403, json: { error: 'project not owned by user' } },
  };
  for (const [name, c] of [['projects', projects], ['lyrics', lyricsGuarded], ['presets', presets], ['cipher/tasks', cipherTasks], ['cipher/jobs', cipherJobs]]) {
    add('GET', '/api/' + name, c.list); add('POST', '/api/' + name, c.create);
    add('GET', '/api/' + name + '/:id', c.get); add('PUT', '/api/' + name + '/:id', c.update);
    add('DELETE', '/api/' + name + '/:id', c.remove);
  }

  add('GET', '/api/history', async ({ user }) => ({ status: 200, json: { items: await store.list('history_events', user.id) } }));
  add('POST', '/api/history', async ({ user, body }) => {
    if (!obj(body) || !str(body.event, 100)) return { status: 400, json: { error: 'event required' } };
    return { status: 201, json: await store.insert('history_events', user.id, { event: body.event.trim(), detail: obj(body.detail) ? body.detail : {} }) };
  });
  add('GET', '/api/usage', async ({ user }) => {
    const items = await store.list('usage_events', user.id);
    const byKind = {}; let totalTokens = 0;
    for (const i of items) { byKind[i.kind] = (byKind[i.kind] || 0) + 1; totalTokens += Number(i.tokens || 0); }
    return { status: 200, json: { totalEvents: items.length, totalTokens, byKind } };
  });
  add('POST', '/api/usage', async ({ user, body }) => {
    if (!obj(body) || !str(body.kind, 100)) return { status: 400, json: { error: 'kind required' } };
    return { status: 201, json: await store.insert('usage_events', user.id, { kind: body.kind.trim(), provider: body.provider ? String(body.provider).slice(0, 50) : null, tokens: Math.max(0, Number(body.tokens || 0)), detail: obj(body.detail) ? body.detail : {} }) };
  });

  const limiter = createRateLimiter({ limit: config.rateLimitPerMinute });

  async function handle({ method, path, query = {}, body = {}, headers = {}, ip = 'unknown' }) {
    const parts = path.split('/').filter(Boolean);
    for (const r of routes) {
      if (r.method !== method || r.parts.length !== parts.length) continue;
      const params = {}; let ok = true;
      r.parts.forEach((p, i) => { if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(parts[i]); else if (p !== parts[i]) ok = false; });
      if (!ok) continue;
      let user = null;
      if (r.auth) {
        user = await authenticate({ headers });
        if (!user) return { status: 401, json: { error: 'unauthorized' } };
      }
      const rl = limiter((user && user.id) || ip);
      if (!rl.allowed) return { status: 429, json: { error: 'rate limited', retryAfterSec: rl.retryAfterSec } };
      try { return await r.handler({ user, params, body: body || {}, query }); }
      catch (e) { return { status: 500, json: { error: 'internal error' } }; }
    }
    return { status: 404, json: { error: 'not found' } };
  }
  return { handle, routes };
}

// Express adapter (production). Falls back to node:http when express isn't installed,
// so local tests/dev work before `npm install`.
function createServer(deps) {
  const { handle } = createRoutes(deps);
  const { config } = deps;
  const cors = (req, res) => {
    const origin = req.headers.origin;
    if (origin && config.corsOrigins.includes(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
  };
  let express = null;
  try { express = require('express'); } catch { /* fallback below */ }
  if (express) {
    const app = express();
    app.disable('x-powered-by');
    app.use((req, res, next) => { cors(req, res); if (req.method === 'OPTIONS') return res.sendStatus(204); next(); });
    app.use(express.json({ limit: '1mb' }));
    app.all('*', async (req, res) => {
      const out = await handle({ method: req.method, path: req.path, query: req.query, body: req.body, headers: req.headers, ip: req.ip });
      if (out.status === 204) return res.sendStatus(204);
      res.status(out.status).json(out.json);
    });
    return app;
  }
  const http = require('node:http');
  return http.createServer((req, res) => {
    cors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', async () => {
      const url = new URL(req.url, 'http://localhost');
      let body = {}; try { body = raw ? JSON.parse(raw) : {}; } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end('{"error":"bad json"}'); }
      const out = await handle({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), body, headers: req.headers, ip: req.socket.remoteAddress });
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(out.json ? JSON.stringify(out.json) : '');
    });
  });
}
module.exports = { createRoutes, createServer };
