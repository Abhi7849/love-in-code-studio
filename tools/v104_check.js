// v104 backend integration check — node tools/v104_check.js (repo root se)
const fs = require('fs');
let pass = 0, fail = 0;
const t = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const index = fs.readFileSync('index.html', 'utf8'),
  app = fs.readFileSync('app.js', 'utf8'),
  sw = fs.readFileSync('sw.js', 'utf8'),
  client = fs.readFileSync('backend-client.js', 'utf8'),
  ver = JSON.parse(fs.readFileSync('version.json', 'utf8'));
const B = require('../backend-client.js');

// version bump, purane storage naam preserve
t('version 104', +ver.version >= 104 && app.includes("APP_VERSION = '"+ver.version+"'") && sw.includes('cache-v'+ver.version) && index.includes('app.js?v='+ver.version));
t('no stale v103 in index/sw', !index.includes('v103') && !sw.includes('v103'));
t('storage keys preserved', app.includes("SESSION_KEY = 'lcv_last_session_v103'") &&
  app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !app.includes("localStorageRemove('lcv_api_keys_v1')"));

// status sirf Advanced ke andar, main frontend par nahi
const advStart = index.indexOf('id="advancedbox"');
const advEnd = index.indexOf('</details>', index.indexOf('id="simprove"'));
const statusAt = index.indexOf('id="backendstatus"');
t('backend status inside Advanced', advStart > -1 && statusAt > advStart && statusAt < advEnd);
t('backend check button inside Advanced',
  index.indexOf('id="backendcheck"') > advStart && index.indexOf('id="backendcheck"') < advEnd);
t('script wired + sw precache', index.includes('backend-client.js?v='+ver.version) && sw.includes('backend-client') && !sw.split('CORE')[1].split('];')[0].includes('backend-client'));
t('bubble off preserved', index.includes('Bubble emoji: Off'));
t('desktop default preserved', index.includes('Desktop VS Code · 16:9'));

// client safety: keys/storage ko haath nahi, koi secret nahi
t('client only own storage keys', client.includes('lcv_backend_queue_v1') && !/getItem\('lcv_api_keys|removeItem\('lcv_api_keys/.test(client));
t('client no secret values', !/service_role|ENCRYPTION_KEY/i.test(client));
t('client base url', B.baseUrl === 'https://love-in-code-backend.vercel.app' &&
  B.healthPath === '/health/ready');
t('status text ok/down/checking',
  B.statusText({ ok: true, store: 'supabase', ms: 42 }).includes('supabase ready') &&
  B.statusText({ ok: false }).includes('keys safe') &&
  B.statusText(null).includes('check ho raha'));

(async () => {
  // mock healthy backend
  let calls = 0, seenUrl = '', seenOpts = null;
  const okFetch = async (url, opts) => {
    calls++; seenUrl = url; seenOpts = opts;
    return { ok: true, status: 200, json: async () => ({ ok: true, store: 'supabase' }) };
  };
  B._resetCache();
  const r1 = await B.health({ fetchFn: okFetch });
  t('health ok supabase', r1.ok && r1.store === 'supabase' && r1.status === 200);
  t('health url + no credentials', seenUrl === 'https://love-in-code-backend.vercel.app/health/ready' &&
    seenOpts.credentials === 'omit' && seenOpts.method === 'GET');
  const r2 = await B.health({ fetchFn: okFetch });
  t('health cached 60s (no repeat network)', r2.ok && calls === 1);
  const r3 = await B.health({ fetchFn: okFetch, force: true });
  t('force recheck hits network', r3.ok && calls === 2);

  // backend down / not-ready: studio local chalega wala honest status
  B._resetCache();
  const down = await B.health({ fetchFn: async () => { throw new Error('offline'); } });
  t('health offline graceful', !down.ok && down.reason === 'offline');
  B._resetCache();
  const notReady = await B.health({
    fetchFn: async () => ({ ok: false, status: 503, json: async () => ({ ok: false }) })
  });
  t('health 503 not-ready', !notReady.ok && notReady.status === 503);

  // render textContent only
  const el = { textContent: '', dataset: {} };
  B.render(el, { ok: true, store: 'supabase', ms: 10 });
  t('render ok state', el.dataset.state === 'ok' && el.textContent.includes('Backend: live'));
  B.render(el, { ok: false });
  t('render down state', el.dataset.state === 'down');

  console.log(`v104_check ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
})();
