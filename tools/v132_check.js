/* v132 parallel integrate: ASR variant match + editor export frame
   + backend row quotas/structured logs. Dynamic version, asal
   behaviour run — string-only daava nahi. Cap 89/UNVERIFIED same. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const V = JSON.parse(read('version.json')).version;
const index = read('index.html'), app = read('app.js'), sw = read('sw.js');
t('version>=132 consistent', +V >= 132 && index.includes('>v' + V + '<') &&
  app.includes("APP_VERSION = '" + V + "'") && sw.includes('love-in-code-cache-v' + V));
t('no stale ?v refs', ![...index.matchAll(/\?v=(\d+)/g)].some(m => m[1] !== V));
t('keys preserve', app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));

// ASR: Roman variant fixture pura match, wrong song low, gate cap89
const M = require(path.join(R, 'music-sync.js'));
const w = s => s.split(' ').map((x, i) => ({ w: x, start: i, end: i + 0.8 }));
const ev = M.buildAsrEvidence({
  lyricWords: w('main yahan tum wahan hai kaisa ye sama kaun hai jo aise bulaye aur dil yahan'),
  asrWords: w('mein yaha tum waha hain kesa ye sama kon hain jo ese bulaye or dil yaha'),
  clipLen: 60 });
t('asr hindi variant fixture 1.0', ev.asr.matchRatio === 1 && ev.asr.coverage === 1);
const wrong = M.buildAsrEvidence({
  lyricWords: w('main yahan tum wahan hai kaisa ye sama'),
  asrWords: w('completely different english words here now today yes'), clipLen: 60 });
t('asr wrong song low', wrong.asr.matchRatio <= 0.25);

// Editor: parity + corrupt state finite
const E = require(path.join(R, 'exporter.js')).LCVExport;
const fr = E.editorFrame({ css: 'brightness(1.06)', cropZoom: 1.5, cropX: 0.5, cropY: 0.5,
  transition: 'fade', transitionDur: 0.6, duration: 30 }, 1920, 1080, 1920, 15);
t('editor crop parity', Math.abs(fr.sw - 1280) < 1e-9 && Math.abs(fr.sx - 320) < 1e-9 && fr.alpha === 1);
const bad = E.editorFrame({ css: 'x;behavior:url(evil)', cropZoom: NaN, cropX: 99, cropY: -1,
  transition: 'spin', transitionDur: Infinity, duration: NaN }, 1920, 1080, 1920, NaN);
t('editor corrupt state safe', [bad.sx, bad.sy, bad.sw, bad.sh, bad.alpha].every(Number.isFinite) &&
  bad.sw > 0 && bad.alpha >= 0 && bad.alpha <= 1 && !/behavior|url\(/.test(bad.css));

(async () => {
  const { createRoutes, ROW_QUOTAS } = require(path.join(R, 'backend/src/app.js'));
  const { createMemoryStore } = require(path.join(R, 'backend/src/store.js'));
  const { createAuth } = require(path.join(R, 'backend/src/auth.js'));
  t('quota caps sane', ROW_QUOTAS.projects === 200 && ROW_QUOTAS.api_connections === 20 &&
    Object.values(ROW_QUOTAS).every(v => v >= 1 && v <= 500));
  const logs = [];
  const config = { env: 'test', corsOrigins: [], supabaseConfigured: false,
    encryptionKey: crypto.randomBytes(32).toString('base64'),
    rateLimitPerMinute: 1000, allowDevAuth: true, supabaseJwtSecret: 'test-secret',
    quotas: { projects: 1 } };
  const store = createMemoryStore();
  const { handle } = createRoutes({ config, store,
    authenticate: createAuth({ config }), logger: e => logs.push(e) });
  const call = (method, p, body) => handle({ method, path: p, body,
    headers: { authorization: 'Bearer ' + 'dev' + ':u1' } });
  const first = await call('POST', '/api/projects', { title: 'Quota Song' });
  const over = await call('POST', '/api/projects', { title: 'Dusra' });
  t('quota cap 403 clear', first.status === 201 && over.status === 403 &&
    over.json.quota && over.json.quota.limit === 1);
  t('structured log redacted', logs.length >= 2 &&
    logs.every(e => e.event === 'request' && !JSON.stringify(e).includes('Quota Song') &&
      !JSON.stringify(e).includes('dev:u1')));
  console.log(`v132_check: ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL exception', e.message); process.exit(1); });
