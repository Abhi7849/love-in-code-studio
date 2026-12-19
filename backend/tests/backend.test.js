'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { encryptSecret, decryptSecret, detectProvider, mask } = require('../src/crypto');
const { createMemoryStore } = require('../src/store');
const { createAuth } = require('../src/auth');
const { createRoutes, createServer } = require('../src/app');
const { createRateLimiter } = require('../src/rateLimit');
const { loadConfig, assertProductionConfig, validatePublicSupabaseConfig } = require('../src/config');

const KEY = crypto.randomBytes(32).toString('base64');
const config = { env: 'test', corsOrigins: [], supabaseConfigured: false, encryptionKey: KEY, rateLimitPerMinute: 1000, allowDevAuth: true, supabaseJwtSecret: 'test-secret' };
function setup(cfg = config) {
  const store = createMemoryStore();
  const { handle } = createRoutes({ config: cfg, store, authenticate: createAuth({ config: cfg }) });
  const call = (method, p, { user = 'u1', body, headers = {} } = {}) =>
    handle({ method, path: p, body, headers: { ...(user ? { authorization: 'Bearer dev:' + user } : {}), ...headers } });
  return { store, handle, call };
}

test('crypto roundtrip, tamper fails, provider detect', () => {
  const enc = encryptSecret('sk-test-1234567890', KEY);
  assert.ok(!enc.includes('sk-test'));
  assert.strictEqual(decryptSecret(enc, KEY), 'sk-test-1234567890');
  assert.throws(() => decryptSecret(enc.slice(0, -2) + 'AA', KEY));
  assert.throws(() => encryptSecret('x', 'short'));
  assert.strictEqual(detectProvider('gsk_abc'), 'groq');
  assert.strictEqual(detectProvider('sk-or-abc'), 'openrouter');
  assert.strictEqual(detectProvider('AIzaabc'), 'gemini');
  assert.ok(!mask('sk-1234567890').includes('567890'));
});

test('health public, api requires auth', async () => {
  const { call } = setup();
  assert.strictEqual((await call('GET', '/health', { user: null })).status, 200);
  assert.strictEqual((await call('GET', '/api/projects', { user: null })).status, 401);
});

test('connections: encrypted at rest, never returned, user-scoped delete', async () => {
  const { call, store } = setup();
  const created = await call('POST', '/api/connections', { body: { apiKey: 'gsk_secretvalue1234', label: 'Groq main' } });
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.json.provider, 'groq');
  assert.ok(!JSON.stringify(created.json).includes('secretvalue'));
  const rows = await store.list('api_connections', 'u1');
  assert.ok(rows[0].encrypted_key.startsWith('v1.'));
  assert.ok(!rows[0].encrypted_key.includes('secretvalue'));
  assert.strictEqual(decryptSecret(rows[0].encrypted_key, KEY), 'gsk_secretvalue1234');
  assert.strictEqual((await call('GET', '/api/connections', { user: 'u2' })).json.items.length, 0);
  assert.strictEqual((await call('DELETE', '/api/connections/' + created.json.id, { user: 'u2' })).status, 404);
  assert.strictEqual((await call('DELETE', '/api/connections/' + created.json.id)).status, 204);
});

test('projects/lyrics/presets/cipher CRUD + cross-user isolation + validation', async () => {
  const { call } = setup();
  assert.strictEqual((await call('POST', '/api/projects', { body: {} })).status, 400);
  const p = await call('POST', '/api/projects', { body: { title: 'Kesariya reel', data: { len: 30 } } });
  assert.strictEqual(p.status, 201);
  const l = await call('POST', '/api/lyrics', { body: { project_id: p.json.id, content: 'kesariya tera', language: 'hi' } });
  assert.strictEqual(l.status, 201);
  assert.strictEqual((await call('GET', '/api/projects/' + p.json.id, { user: 'u2' })).status, 404);
  const upd = await call('PUT', '/api/projects/' + p.json.id, { body: { title: 'Kesariya v2' } });
  assert.strictEqual(upd.json.title, 'Kesariya v2');
  for (const [pathName, body] of [['/api/presets', { name: 'Rose', config: {} }], ['/api/cipher/tasks', { title: 'fix sync', agent: 'music' }], ['/api/cipher/jobs', { kind: 'render' }]]) {
    assert.strictEqual((await call('POST', pathName, { body })).status, 201, pathName);
    assert.strictEqual((await call('GET', pathName)).json.items.length, 1, pathName);
  }
  assert.strictEqual((await call('DELETE', '/api/projects/' + p.json.id)).status, 204);
});

test('settings upsert, history, usage summary', async () => {
  const { call } = setup();
  await call('PUT', '/api/settings', { body: { preferences: { bubble: false } } });
  const s = await call('PUT', '/api/settings', { body: { preferences: { bubble: true } } });
  assert.strictEqual(s.json.preferences.bubble, true);
  await call('POST', '/api/history', { body: { event: 'export', detail: { score: 96 } } });
  assert.strictEqual((await call('GET', '/api/history')).json.items.length, 1);
  await call('POST', '/api/usage', { body: { kind: 'llm', provider: 'groq', tokens: 120 } });
  await call('POST', '/api/usage', { body: { kind: 'llm', tokens: 30 } });
  const u = await call('GET', '/api/usage');
  assert.strictEqual(u.json.totalTokens, 150); assert.strictEqual(u.json.byKind.llm, 2);
});

test('HS256 JWT verify: good, bad signature, expired', async () => {
  const cfg = { ...config, allowDevAuth: false };
  const auth = createAuth({ config: cfg });
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const mk = (payload, secret) => { const h = b64({ alg: 'HS256' }) + '.' + b64(payload); return h + '.' + crypto.createHmac('sha256', secret).update(h).digest('base64url'); };
  const good = mk({ sub: 'user-9', email: 'a@b.c', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }, 'test-secret');
  assert.strictEqual((await auth({ headers: { authorization: 'Bearer ' + good } })).id, 'user-9');
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ sub: 'x' }, 'wrong') } }), null);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ sub: 'x', exp: 1 }, 'test-secret') } }), null);
});

test('rate limiter blocks over limit', () => {
  const check = createRateLimiter({ limit: 2, windowMs: 60000, now: () => 1000 });
  assert.ok(check('a').allowed); assert.ok(check('a').allowed); assert.ok(!check('a').allowed);
  assert.ok(check('b').allowed);
});

test('migration has RLS + owner policies + no plaintext key column', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '202612180001_init.sql'), 'utf8');
  for (const t of ['profiles', 'user_settings', 'api_connections', 'projects', 'lyrics', 'presets', 'history_events', 'cipher_tasks', 'cipher_jobs', 'usage_events'])
    assert.ok(sql.includes('public.' + t), t);
  assert.ok(sql.includes('enable row level security'));
  assert.ok(sql.includes('auth.uid() = user_id'));
  assert.ok(sql.includes('encrypted_key'));
  assert.ok(!/^\s*api_key\s+text/m.test(sql));
});

test('v106 public-config: anon only, no secrets; lyrics cross-user project 403', async () => {
  const cfg = { ...config, supabaseUrl: 'https://abcdefghijklmnopqrst.supabase.co', supabaseAnonKey: 'sb_publishable_abcdefghijklmnopqrstuv', supabaseServiceRoleKey: 'SERVICE-SECRET', encryptionKey: KEY };
  const { call } = setup(cfg);
  const pc = await call('GET', '/api/public-config', { user: null });
  assert.strictEqual(pc.status, 200);
  assert.strictEqual(pc.json.authConfigured, true);
  assert.ok(!JSON.stringify(pc.json).includes('SERVICE-SECRET'));
  assert.ok(!JSON.stringify(pc.json).includes(KEY));
  const p = await call('POST', '/api/projects', { body: { title: 'Mine' } });
  const bad = await call('POST', '/api/lyrics', { user: 'u2', body: { project_id: p.json.id, content: 'hijack' } });
  assert.strictEqual(bad.status, 403);
  const good = await call('POST', '/api/lyrics', { body: { project_id: p.json.id, content: 'mine' } });
  assert.strictEqual(good.status, 201);
});

test('v106 HS256 iss/aud/alg enforced', async () => {
  const cfg = { ...config, allowDevAuth: false, supabaseUrl: 'https://x.supabase.co' };
  const auth = createAuth({ config: cfg });
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const mk = (payload, alg = 'HS256') => { const h = b64({ alg }) + '.' + b64(payload); return h + '.' + crypto.createHmac('sha256', 'test-secret').update(h).digest('base64url'); };
  const base = { sub: 'u9', exp: Math.floor(Date.now() / 1000) + 3600, aud: 'authenticated', iss: 'https://x.supabase.co/auth/v1' };
  assert.strictEqual((await auth({ headers: { authorization: 'Bearer ' + mk(base) } })).id, 'u9');
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ ...base, iss: 'https://evil.example/auth/v1' }) } }), null);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ ...base, aud: 'anon' }) } }), null);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk(base, 'none') } }), null);
});

test('v116 JWT: no-exp / no-aud / future nbf rejected', async () => {
  const cfg = { ...config, allowDevAuth: false };
  const auth = createAuth({ config: cfg });
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const mk = payload => { const h = b64({ alg: 'HS256' }) + '.' + b64(payload); return h + '.' + crypto.createHmac('sha256', 'test-secret').update(h).digest('base64url'); };
  const now = Math.floor(Date.now() / 1000);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ sub: 'x', aud: 'authenticated' }) } }), null);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ sub: 'x', exp: now + 3600 }) } }), null);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + mk({ sub: 'x', aud: 'authenticated', exp: now + 3600, nbf: now + 3600 }) } }), null);
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer ' + 'a'.repeat(5000) } }), null);
});

test('v116 validation: partial type crash band, uuid, provider/status/tokens, empty update', async () => {
  const { call } = setup();
  const p = await call('POST', '/api/projects', { body: { title: 'T' } });
  assert.strictEqual((await call('PUT', '/api/projects/' + p.json.id, { body: { title: 42 } })).status, 400);
  assert.strictEqual((await call('PUT', '/api/projects/' + p.json.id, { body: {} })).status, 400);
  assert.strictEqual((await call('PUT', '/api/projects/' + p.json.id, { body: { user_id: 'u2' } })).status, 400);
  assert.strictEqual((await call('GET', '/api/projects/not-a-uuid')).status, 404);
  assert.strictEqual((await call('POST', '/api/lyrics', { body: { project_id: 'nope', content: 'x' } })).status, 400);
  assert.strictEqual((await call('POST', '/api/connections', { body: { apiKey: 'gsk_abc123', provider: 'evil' } })).status, 400);
  assert.strictEqual((await call('POST', '/api/connections', { body: { apiKey: 'gsk has space' } })).status, 400);
  const c1 = await call('POST', '/api/connections', { body: { apiKey: 'gsk_dup123456' } });
  assert.strictEqual(c1.status, 201);
  assert.strictEqual((await call('POST', '/api/connections', { body: { apiKey: 'gsk_dup123456' } })).status, 409);
  assert.strictEqual((await call('POST', '/api/cipher/tasks', { body: { title: 'x', status: 'pwned' } })).status, 400);
  assert.strictEqual((await call('POST', '/api/usage', { body: { kind: 'llm', tokens: 'NaN-ish' } })).status, 400);
  assert.strictEqual((await call('POST', '/api/usage', { body: { kind: 'llm', tokens: 1e12 } })).status, 400);
  assert.strictEqual((await call('PUT', '/api/settings', { body: {} })).status, 400);
  assert.strictEqual((await call('GET', '/api/me')).json.id, 'u1');
});

test('v116 pagination limit + presets project_id filter 500 nahi', async () => {
  const { call, handle } = setup();
  for (let i = 0; i < 5; i++) await call('POST', '/api/presets', { body: { name: 'P' + i } });
  const r = await handle({ method: 'GET', path: '/api/presets', query: { limit: '2', project_id: 'junk' }, headers: { authorization: 'Bearer dev:u1' } });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.items.length, 2);
  const bad = await handle({ method: 'GET', path: '/api/lyrics', query: { project_id: 'junk' }, headers: { authorization: 'Bearer dev:u1' } });
  assert.strictEqual(bad.status, 400);
});

test('v116 pre-auth IP rate limit + Retry-After', async () => {
  const cfg = { ...config, rateLimitPerMinute: 2 };
  const { handle } = setup(cfg);
  const hit = () => handle({ method: 'GET', path: '/api/projects', headers: {}, ip: '1.2.3.4' });
  assert.strictEqual((await hit()).status, 401);
  assert.strictEqual((await hit()).status, 401);
  assert.strictEqual((await hit()).status, 401);
  assert.strictEqual((await hit()).status, 401);
  const blocked = await hit();
  assert.strictEqual(blocked.status, 429);
  assert.ok(blocked.headers['Retry-After']);
});

test('v116 store owner fields override nahi, health error leak nahi', async () => {
  const { createSupabaseStore } = require('../src/store');
  const store = createMemoryStore();
  const row = await store.insert('projects', 'u1', { title: 'T', user_id: 'u2', id: 'fixed' });
  assert.strictEqual(row.user_id, 'u1'); assert.notStrictEqual(row.id, 'fixed');
  const upd = await store.update('projects', 'u1', row.id, { user_id: 'u2', title: 'T2' });
  assert.strictEqual(upd.user_id, 'u1');
  const sb = createSupabaseStore({ supabaseUrl: 'https://x.supabase.co', supabaseServiceRoleKey: 'k' },
    { from: () => ({ select: () => ({ limit: async () => ({ data: null, error: { message: 'secret db detail' } }) }) }) });
  const h = await sb.health();
  assert.strictEqual(h.ok, false);
  assert.ok(!JSON.stringify(h).includes('secret'));
});

test('v116 migration hardening present', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '202612190002_hardening.sql'), 'utf8');
  assert.ok(sql.includes('lyrics_project_owner_fk'));
  assert.ok(sql.includes('idx_connections_user_fingerprint'));
  assert.ok(sql.includes('not valid'));
});

test('v125 idempotency: replay same row, body-conflict 409, user-scoped, fail retry', async () => {
  const { call, store } = setup();
  const h = { 'idempotency-key': 'op-project-1' };
  const a = await call('POST', '/api/projects', { body: { title: 'Kesariya' }, headers: h });
  const b = await call('POST', '/api/projects', { body: { title: 'Kesariya' }, headers: h });
  assert.strictEqual(a.status, 201); assert.strictEqual(b.status, 201);
  assert.strictEqual(b.json.id, a.json.id);
  assert.strictEqual(b.headers['Idempotency-Replayed'], 'true');
  assert.strictEqual((await store.list('projects', 'u1')).length, 1);
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'Other' }, headers: h })).status, 409);
  const other = await call('POST', '/api/projects', { user: 'u2', body: { title: 'Kesariya' }, headers: h });
  assert.strictEqual(other.status, 201); assert.notStrictEqual(other.json.id, a.json.id);
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'X' }, headers: { 'idempotency-key': 'bad key!' } })).status, 400);
  const hf = { 'idempotency-key': 'op-retry-1' };
  assert.strictEqual((await call('POST', '/api/projects', { body: {}, headers: hf })).status, 400);
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'Fixed' }, headers: hf })).status, 201);
  // bina key purana behavior: duplicate allowed (backward compatible)
  await call('POST', '/api/projects', { body: { title: 'Dup' } });
  await call('POST', '/api/projects', { body: { title: 'Dup' } });
  assert.strictEqual((await store.list('projects', 'u1')).filter(r => r.title === 'Dup').length, 2);
});

test('v125 idempotency concurrent duplicate: ek hi row', async () => {
  const { call, store } = setup();
  const h = { 'idempotency-key': 'op-concurrent-1' };
  const [a, b] = await Promise.all([
    call('POST', '/api/history', { body: { event: 'export' }, headers: h }),
    call('POST', '/api/history', { body: { event: 'export' }, headers: h }),
  ]);
  assert.strictEqual(a.json.id, b.json.id);
  assert.strictEqual((await store.list('history_events', 'u1')).length, 1);
});

test('v125 lean columns: connections list me encrypted_key fetch nahi', async () => {
  const { call, store } = setup();
  await call('POST', '/api/connections', { body: { apiKey: 'gsk_lean123456' } });
  const rows = await store.list('api_connections', 'u1', {}, 100,
    ['id', 'provider', 'label', 'masked', 'fingerprint', 'status', 'created_at', 'updated_at']);
  assert.ok(!('encrypted_key' in rows[0]));
  assert.strictEqual(rows[0].provider, 'groq');
  const dup = await call('POST', '/api/connections', { body: { apiKey: 'gsk_lean123456' } });
  assert.strictEqual(dup.status, 409); // fingerprint filter se mila
  await call('POST', '/api/usage', { body: { kind: 'llm', tokens: 7 } });
  assert.strictEqual((await call('GET', '/api/usage')).json.totalTokens, 7);
  // Supabase store select() ko sirf maange columns jaate hain
  const { createSupabaseStore } = require('../src/store');
  let seenSelect = null;
  const q = { eq: () => q, order: () => q, limit: () => q,
    then: (res, rej) => Promise.resolve({ data: [], error: null }).then(res, rej) };
  const sb = createSupabaseStore({ supabaseUrl: 'https://x.supabase.co', supabaseServiceRoleKey: 'k' },
    { from: () => ({ select: cols => { seenSelect = cols; return q; } }) });
  await sb.list('api_connections', 'u1', { fingerprint: 'fp' }, 1, ['id', 'provider']);
  assert.strictEqual(seenSelect, 'id,provider');
  await sb.list('projects', 'u1', {}, 10, ['id;drop', 'title']);
  assert.strictEqual(seenSelect, 'title'); // unsafe column naam filter
});

test('security JSON depth: 20k nested body 400, crash nahi, row nahi', async () => {
  const { call, store } = setup();
  // nest(k) = k nested objects; body ke saath total depth k+1.
  const nest = k => { let o = { leaf: 1 }; for (let i = 1; i < k; i++) o = { a: o }; return o; };
  const deep = { title: 'Deep', data: nest(20000) };
  // Audit crash path: Idempotency-Key ke saath stable() recursion.
  const withKey = await call('POST', '/api/projects', { body: deep, headers: { 'idempotency-key': 'op-deep-1' } });
  assert.strictEqual(withKey.status, 400);
  assert.ok(withKey.json.error.includes('too deep'));
  // Bina key bhi 400 (validator se pehle depth gate).
  assert.strictEqual((await call('POST', '/api/projects', { body: deep })).status, 400);
  // Array nesting bhi count hoti hai.
  let arr = [1]; for (let i = 0; i < 20000; i++) arr = [arr];
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'A', data: { arr } } })).status, 400);
  // PUT route par bhi gate hai.
  assert.strictEqual((await call('PUT', '/api/settings', { body: { preferences: nest(20000) } })).status, 400);
  assert.strictEqual((await store.list('projects', 'u1')).length, 0);
  // Boundary: total depth 32 allowed, 33 rejected.
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'Ok32', data: nest(31) } })).status, 201);
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'Bad33', data: nest(32) } })).status, 400);
  // Normal idempotency ab bhi kaam karta hai.
  const h = { 'idempotency-key': 'op-after-deep' };
  const a = await call('POST', '/api/projects', { body: { title: 'Normal' }, headers: h });
  const b = await call('POST', '/api/projects', { body: { title: 'Normal' }, headers: h });
  assert.strictEqual(a.status, 201); assert.strictEqual(b.json.id, a.json.id);
});

test('security JSON depth HTTP layer: raw deep body 400 JSON, key poison nahi, server alive', async () => {
  const store = createMemoryStore();
  const server = createServer({ config, store, authenticate: createAuth({ config }) });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (raw, headers = {}) => fetch(base + '/api/projects', {
    method: 'POST',
    headers: { 'content-type': 'application/json', connection: 'close', ...headers },
    body: raw,
  });
  try {
    const auth = { authorization: 'Bearer dev:u1', 'idempotency-key': 'op-deep-http-1' };
    // Raw text ~300KB (<1mb limit): parser se guzar ke depth gate par 400.
    const deepRaw = '{"title":"Deep","data":' + '{"a":'.repeat(50000) + '1' + '}'.repeat(50000) + '}';
    const deep = await post(deepRaw, auth);
    assert.strictEqual(deep.status, 400);
    assert.match(deep.headers.get('content-type'), /application\/json/);
    assert.ok((await deep.json()).error.includes('too deep'));
    // Top-level array nesting bhi 400.
    const arr = await post('['.repeat(50000) + ']'.repeat(50000), { authorization: 'Bearer dev:u1' });
    assert.strictEqual(arr.status, 400);
    await arr.text();
    // Unauthenticated deep body: hash/handler tak jaata hi nahi, 401.
    const unauth = await post(deepRaw, { 'idempotency-key': 'op-deep-http-2' });
    assert.strictEqual(unauth.status, 401);
    await unauth.text();
    assert.strictEqual((await store.list('projects', 'u1')).length, 0);
    // Deep 400 ne Idempotency-Key cache/poison nahi kiya: wahi key,
    // normal body -> 201, replay -> wahi row (server crash nahi hua).
    const ok = await post('{"title":"AfterDeep"}', auth);
    assert.strictEqual(ok.status, 201);
    const okJson = await ok.json();
    const replay = await post('{"title":"AfterDeep"}', auth);
    assert.strictEqual(replay.status, 201);
    assert.strictEqual((await replay.json()).id, okJson.id);
    assert.strictEqual(replay.headers.get('idempotency-replayed'), 'true');
    assert.strictEqual((await store.list('projects', 'u1')).length, 1);
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    await new Promise(r => server.close(r));
  }
});

test('security top-level wrap: authenticate throw kare toh 500 JSON, leak nahi', async () => {
  const store = createMemoryStore();
  const { handle } = createRoutes({ config, store,
    authenticate: async () => { throw new Error('boom-secret-detail'); } });
  const r = await handle({ method: 'GET', path: '/api/projects', headers: { authorization: 'Bearer x' } });
  assert.strictEqual(r.status, 500);
  assert.strictEqual(r.json.error, 'internal error');
  assert.ok(!JSON.stringify(r.json).includes('boom'));
});

test('fail-closed production: deployed host NODE_ENV bina bhi dev-auth/localhost band', async () => {
  // Vercel par NODE_ENV missing + ALLOW_DEV_AUTH=true: pehle dev:<id>
  // impersonation chal jata tha, ab nahi.
  const cfg = loadConfig({ VERCEL: '1', VERCEL_ENV: 'production', ALLOW_DEV_AUTH: 'true',
    CORS_ORIGINS: 'https://abhi7849.github.io,http://localhost:3000,http://127.0.0.1:8080' });
  assert.strictEqual(cfg.isProduction, true);
  assert.strictEqual(cfg.env, 'production');
  assert.strictEqual(cfg.allowDevAuth, false);
  assert.deepStrictEqual(cfg.corsOrigins, ['https://abhi7849.github.io']);
  const auth = createAuth({ config: cfg });
  assert.strictEqual(await auth({ headers: { authorization: 'Bearer dev:u1' } }), null);
  // Required env missing -> deploy fail, memory-store fallback nahi.
  assert.throws(() => assertProductionConfig(cfg), /Missing required env/);
  // Preview deployment bhi deployed hai -> fail closed.
  const preview = loadConfig({ VERCEL_ENV: 'preview', ALLOW_DEV_AUTH: 'true' });
  assert.strictEqual(preview.allowDevAuth, false);
  assert.throws(() => assertProductionConfig(preview), /Missing required env/);
  // Local dev: dev-auth + localhost ab bhi chalta hai.
  const dev = loadConfig({ ALLOW_DEV_AUTH: 'true', CORS_ORIGINS: 'http://localhost:3000' });
  assert.strictEqual(dev.isProduction, false);
  assert.strictEqual(dev.allowDevAuth, true);
  assert.deepStrictEqual(dev.corsOrigins, ['http://localhost:3000']);
  assert.doesNotThrow(() => assertProductionConfig(dev));
  const devAuth = createAuth({ config: dev });
  assert.strictEqual((await devAuth({ headers: { authorization: 'Bearer dev:u9' } })).id, 'u9');
  // Manually bana galat config: allowDevAuth true + production flag ->
  // auth layer khud dev token reject karega.
  const manual = createAuth({ config: { ...config, allowDevAuth: true, isProduction: true } });
  assert.strictEqual(await manual({ headers: { authorization: 'Bearer dev:u1' } }), null);
});

test('public-config key validation: service-role/secret/mismatch kabhi public nahi', async () => {
  const ref = 'abcdefghijklmnopqrst';
  const url = 'https://' + ref + '.supabase.co';
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const jwt = payload => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(payload) + '.fakesig';
  const anonJwt = jwt({ iss: 'supabase', ref, role: 'anon' });
  const serviceJwt = jwt({ iss: 'supabase', ref, role: 'service_role' });
  // Valid: publishable key + legacy anon JWT (ref match).
  assert.strictEqual(validatePublicSupabaseConfig({ supabaseUrl: url, supabaseAnonKey: 'sb_publishable_abcdefghijklmnopqrstuv' }).ok, true);
  assert.strictEqual(validatePublicSupabaseConfig({ supabaseUrl: url, supabaseAnonKey: anonJwt }).ok, true);
  // Invalid: secret key, service_role JWT, random string, dusre project
  // ki anon key, non-Supabase host, service-role ke barabar value.
  for (const bad of [
    { supabaseUrl: url, supabaseAnonKey: 'sb_secret_abcdefghijklmnopqrstuv' },
    { supabaseUrl: url, supabaseAnonKey: serviceJwt },
    { supabaseUrl: url, supabaseAnonKey: 'anon-publishable' },
    { supabaseUrl: url, supabaseAnonKey: jwt({ iss: 'supabase', ref: 'zzzzzzzzzzzzzzzzzzzz', role: 'anon' }) },
    { supabaseUrl: 'https://evil.example.com', supabaseAnonKey: anonJwt },
    { supabaseUrl: 'http://' + ref + '.supabase.co', supabaseAnonKey: anonJwt },
    { supabaseUrl: url, supabaseAnonKey: 'sb_publishable_abcdefghijklmnopqrstuv', supabaseServiceRoleKey: 'sb_publishable_abcdefghijklmnopqrstuv' },
  ]) assert.strictEqual(validatePublicSupabaseConfig(bad).ok, false, JSON.stringify(bad.supabaseUrl));
  // Route level: galat key present -> 503, key response me kahin nahi.
  const badCfg = { ...config, supabaseUrl: url, supabaseAnonKey: serviceJwt, supabaseServiceRoleKey: 'SERVICE-SECRET' };
  const pc = await setup(badCfg).call('GET', '/api/public-config', { user: null });
  assert.strictEqual(pc.status, 503);
  assert.strictEqual(pc.json.authConfigured, false);
  assert.ok(!JSON.stringify(pc.json).includes(serviceJwt));
  assert.ok(!JSON.stringify(pc.json).includes('SERVICE-SECRET'));
  // Config absent (local dev) -> 200, authConfigured false.
  const none = await setup().call('GET', '/api/public-config', { user: null });
  assert.strictEqual(none.status, 200);
  assert.strictEqual(none.json.authConfigured, false);
  // Production assert: galat anon key deploy par hi fail.
  const prod = loadConfig({ VERCEL: '1', SUPABASE_URL: url, SUPABASE_ANON_KEY: serviceJwt,
    SUPABASE_SERVICE_ROLE_KEY: 'SERVICE-SECRET', ENCRYPTION_KEY: KEY });
  assert.throws(() => assertProductionConfig(prod), /SUPABASE_ANON_KEY/);
  const prodOk = loadConfig({ VERCEL: '1', SUPABASE_URL: url, SUPABASE_ANON_KEY: anonJwt,
    SUPABASE_SERVICE_ROLE_KEY: 'SERVICE-SECRET', ENCRYPTION_KEY: KEY });
  assert.doesNotThrow(() => assertProductionConfig(prodOk));
});

test('v131 connections response: fingerprint/encrypted_key bahar nahi, dedupe phir bhi', async () => {
  const { call, store } = setup();
  const created = await call('POST', '/api/connections', { body: { apiKey: 'gsk_v131secret9999' } });
  assert.strictEqual(created.status, 201);
  assert.ok(!('fingerprint' in created.json));
  assert.ok(!('encrypted_key' in created.json));
  assert.ok(created.json.masked.includes('9999')); // pehchan ke liye masked bacha
  const dup = await call('POST', '/api/connections', { body: { apiKey: 'gsk_v131secret9999' } });
  assert.strictEqual(dup.status, 409); // DB fingerprint filter se dedupe ab bhi
  assert.ok(!('fingerprint' in dup.json.connection));
  const list = await call('GET', '/api/connections');
  assert.strictEqual(list.json.items.length, 1);
  assert.ok(!('fingerprint' in list.json.items[0]));
  assert.ok(!JSON.stringify(list.json).includes('v131secret'));
  // Fingerprint DB row me internal dedupe ke liye maujood hai.
  const rows = await store.list('api_connections', 'u1');
  assert.ok(rows[0].fingerprint);
});

test('quota: cap hit 403 clear error, per-user, delete frees slot, validator pehle', async () => {
  const { call, store } = setup({ ...config, quotas: { projects: 2 } });
  const a = await call('POST', '/api/projects', { body: { title: 'A' } });
  assert.strictEqual(a.status, 201);
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'B' } })).status, 201);
  const over = await call('POST', '/api/projects', { body: { title: 'C' } });
  assert.strictEqual(over.status, 403);
  assert.ok(over.json.error.includes('quota'));
  assert.deepStrictEqual(over.json.quota, { table: 'projects', limit: 2 });
  assert.strictEqual((await store.list('projects', 'u1')).length, 2); // row bana hi nahi
  // Dusra user apni quota me hai.
  assert.strictEqual((await call('POST', '/api/projects', { user: 'u2', body: { title: 'C' } })).status, 201);
  // Galat body quota full par bhi 400 (validator pehle), 403 nahi.
  assert.strictEqual((await call('POST', '/api/projects', { body: {} })).status, 400);
  // Delete ke baad slot khulta hai.
  assert.strictEqual((await call('DELETE', '/api/projects/' + a.json.id)).status, 204);
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'C' } })).status, 201);
});

test('quota: har POST table par cap (lyrics/presets/cipher/connections/history/usage)', async () => {
  const quotas = { projects: 5, lyrics: 1, presets: 1, cipher_tasks: 1, cipher_jobs: 1, api_connections: 1, history_events: 1, usage_events: 1 };
  const { call } = setup({ ...config, quotas });
  const p = await call('POST', '/api/projects', { body: { title: 'P' } });
  const cases = [
    ['/api/lyrics', { project_id: p.json.id, content: 'x' }],
    ['/api/presets', { name: 'Rose' }],
    ['/api/cipher/tasks', { title: 't' }],
    ['/api/cipher/jobs', { kind: 'render' }],
    ['/api/connections', { apiKey: 'gsk_quotaone123' }],
    ['/api/history', { event: 'export' }],
    ['/api/usage', { kind: 'llm', tokens: 1 }],
  ];
  for (const [pathName, body] of cases) {
    assert.strictEqual((await call('POST', pathName, { body })).status, 201, pathName);
    const secondBody = pathName === '/api/connections' ? { apiKey: 'gsk_quotatwo456' } : body;
    const over = await call('POST', pathName, { body: secondBody });
    assert.strictEqual(over.status, 403, pathName);
    assert.strictEqual(over.json.quota.limit, 1, pathName);
  }
  // Connections: quota full par duplicate key ka 409 hi milega (dedupe pehle).
  assert.strictEqual((await call('POST', '/api/connections', { body: { apiKey: 'gsk_quotaone123' } })).status, 409);
});

test('quota + idempotency: replay quota full par bhi 201, 403 cache nahi hota', async () => {
  const { call, store } = setup({ ...config, quotas: { projects: 1 } });
  const h = { 'idempotency-key': 'op-quota-1' };
  const a = await call('POST', '/api/projects', { body: { title: 'One' }, headers: h });
  assert.strictEqual(a.status, 201);
  const replay = await call('POST', '/api/projects', { body: { title: 'One' }, headers: h });
  assert.strictEqual(replay.status, 201);
  assert.strictEqual(replay.json.id, a.json.id);
  const h2 = { 'idempotency-key': 'op-quota-2' };
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'Two' }, headers: h2 })).status, 403);
  await call('DELETE', '/api/projects/' + a.json.id);
  // Wahi key retry: 403 cached nahi tha, ab banega.
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'Two' }, headers: h2 })).status, 201);
  assert.strictEqual((await store.list('projects', 'u1')).length, 1);
});

test('quota concurrent burst: cap se zyada row nahi', async () => {
  const { call, store } = setup({ ...config, quotas: { projects: 2 } });
  const results = await Promise.all([0, 1, 2, 3, 4].map(i =>
    call('POST', '/api/projects', { body: { title: 'P' + i } })));
  assert.strictEqual(results.filter(r => r.status === 201).length, 2);
  assert.strictEqual(results.filter(r => r.status === 403).length, 3);
  assert.strictEqual((await store.list('projects', 'u1')).length, 2);
});

test('structured log: method/route/status/duration/user-hash, secret kabhi nahi', async () => {
  const entries = [];
  const store = createMemoryStore();
  const { handle } = createRoutes({ config, store, authenticate: createAuth({ config }), logger: e => entries.push(e) });
  const secret = 'gsk_logsecret9876';
  const created = await handle({ method: 'POST', path: '/api/connections',
    body: { apiKey: secret, label: 'main' },
    headers: { authorization: 'Bearer dev:u1', 'idempotency-key': 'op-log-secret-1' } });
  assert.strictEqual(created.status, 201);
  await handle({ method: 'GET', path: '/api/projects', headers: {} }); // 401, user null
  await handle({ method: 'GET', path: '/api/projects/' + created.json.id, headers: { authorization: 'Bearer dev:u1' } }); // uuid path
  await handle({ method: 'GET', path: '/nope/' + secret, headers: {} }); // unmatched raw path
  assert.strictEqual(entries.length, 4);
  const [first, unauth, byId, unmatched] = entries;
  assert.strictEqual(first.method, 'POST');
  assert.strictEqual(first.path, '/api/connections');
  assert.strictEqual(first.status, 201);
  assert.strictEqual(first.level, 'info');
  assert.ok(Number.isFinite(first.durationMs) && first.durationMs >= 0);
  assert.match(first.user, /^[0-9a-f]{16}$/);
  assert.strictEqual(unauth.status, 401); assert.strictEqual(unauth.user, null); assert.strictEqual(unauth.level, 'warn');
  assert.strictEqual(byId.path, '/api/projects/:id'); // raw uuid nahi
  assert.strictEqual(unmatched.path, '(unmatched)');
  const all = JSON.stringify(entries);
  for (const leak of [secret, 'logsecret', 'dev:u1', 'op-log-secret-1', created.json.id, 'Bearer'])
    assert.ok(!all.includes(leak), 'log leak: ' + leak);
});

test('structured log: 500 par error name, message secret nahi; logger throw safe', async () => {
  const entries = [];
  const store = createMemoryStore();
  const boom = createRoutes({ config, store,
    authenticate: async () => { throw new TypeError('boom-secret-detail'); },
    logger: e => entries.push(e) });
  const r = await boom.handle({ method: 'GET', path: '/api/projects', headers: { authorization: 'Bearer x' } });
  assert.strictEqual(r.status, 500);
  assert.strictEqual(entries.length, 1);
  assert.strictEqual(entries[0].level, 'error');
  assert.strictEqual(entries[0].error, 'TypeError');
  assert.ok(!JSON.stringify(entries).includes('boom-secret'));
  // Logger khud throw kare toh request phir bhi chalegi.
  const { call } = setup({ ...config, logger: () => { throw new Error('logger down'); } });
  assert.strictEqual((await call('POST', '/api/projects', { body: { title: 'T' } })).status, 201);
});

test('structured log default: test env quiet, non-test ek JSON line', async () => {
  const lines = [];
  const orig = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    await setup().call('GET', '/health', { user: null }); // env=test: quiet
    assert.strictEqual(lines.length, 0);
    await setup({ ...config, env: 'development' }).call('GET', '/health', { user: null });
    assert.strictEqual(lines.length, 1);
    const entry = JSON.parse(lines[0]);
    assert.strictEqual(entry.event, 'request');
    assert.strictEqual(entry.path, '/health');
    assert.strictEqual(entry.status, 200);
    assert.strictEqual(entry.user, null);
  } finally { console.log = orig; }
});
