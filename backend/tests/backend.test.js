'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { encryptSecret, decryptSecret, detectProvider, mask } = require('../src/crypto');
const { createMemoryStore } = require('../src/store');
const { createAuth } = require('../src/auth');
const { createRoutes } = require('../src/app');
const { createRateLimiter } = require('../src/rateLimit');

const KEY = crypto.randomBytes(32).toString('base64');
const config = { env: 'test', corsOrigins: [], supabaseConfigured: false, encryptionKey: KEY, rateLimitPerMinute: 1000, allowDevAuth: true, supabaseJwtSecret: 'test-secret' };
function setup(cfg = config) {
  const store = createMemoryStore();
  const { handle } = createRoutes({ config: cfg, store, authenticate: createAuth({ config: cfg }) });
  const call = (method, p, { user = 'u1', body } = {}) =>
    handle({ method, path: p, body, headers: user ? { authorization: 'Bearer dev:' + user } : {} });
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
  const good = mk({ sub: 'user-9', email: 'a@b.c', exp: Math.floor(Date.now() / 1000) + 3600 }, 'test-secret');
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
  const cfg = { ...config, supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon-publishable', supabaseServiceRoleKey: 'SERVICE-SECRET', encryptionKey: KEY };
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
