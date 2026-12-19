/* v131 backend-first: stored-key response se fingerprint hataya.
   Dynamic version + asal route behaviour (memory store). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..'); const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0; const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const V = JSON.parse(read('version.json')).version, index = read('index.html'), app = read('app.js'), sw = read('sw.js');
t('version>=131 consistent', +V >= 131 && index.includes('>v' + V + '<') && app.includes("APP_VERSION = '" + V + "'") && sw.includes('love-in-code-cache-v' + V));
t('no stale ?v refs', ![...index.matchAll(/\?v=(\d+)/g)].some(m => m[1] !== V));
const backendApp = read('backend/src/app.js');
t('publicConnection fingerprint-free', !/publicConnection = [^\n]*fingerprint/.test(backendApp));
t('CONNECTION_COLS fingerprint-free', !/CONNECTION_COLS = \[[^\]]*'fingerprint'/.test(backendApp));
t('dedupe filter barkarar', backendApp.includes("{ fingerprint: fp }"));
(async () => {
  const { createRoutes } = require(path.join(R, 'backend/src/app.js'));
  const { createMemoryStore } = require(path.join(R, 'backend/src/store.js'));
  const { createAuth } = require(path.join(R, 'backend/src/auth.js'));
  const config = { env: 'test', corsOrigins: [], supabaseConfigured: false, encryptionKey: crypto.randomBytes(32).toString('base64'), rateLimitPerMinute: 1000, allowDevAuth: true, supabaseJwtSecret: 'test-secret' };
  const store = createMemoryStore();
  const { handle } = createRoutes({ config, store, authenticate: createAuth({ config }) });
  const call = (method, p, body) => handle({ method, path: p, body, headers: { authorization: 'Bearer dev:u1' } });
  const created = await call('POST', '/api/connections', { apiKey: 'gsk_v131check7777' });
  t('create 201 bina fingerprint/encrypted', created.status === 201 && !('fingerprint' in created.json) && !('encrypted_key' in created.json));
  t('masked pehchan bachi', typeof created.json.masked === 'string' && created.json.masked.includes('7777'));
  const dup = await call('POST', '/api/connections', { apiKey: 'gsk_v131check7777' });
  t('duplicate 409 dedupe barkarar', dup.status === 409 && !('fingerprint' in dup.json.connection));
  const list = await call('GET', '/api/connections');
  t('list bina fingerprint/secret', list.json.items.length === 1 && !('fingerprint' in list.json.items[0]) && !JSON.stringify(list.json).includes('v131check'));
  const rows = await store.list('api_connections', 'u1');
  t('fingerprint sirf DB internal', Boolean(rows[0].fingerprint) && rows[0].encrypted_key.startsWith('v1.'));
  t('keys preserve', app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));
  console.log(`v131_check: ${pass}/${pass + fail} PASS`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL exception', e.message); process.exit(1); });
