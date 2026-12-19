/* v125 master backend-first: Idempotency-Key dedupe + lean list columns.
   Behaviour asal backend/tests me hai; yahan client wiring + guards. */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const V = JSON.parse(read('version.json')).version;
const index = read('index.html'), app = read('app.js'), sw = read('sw.js');
const client = read('backend-client.js'), bapp = read('backend/src/app.js'),
  bstore = read('backend/src/store.js');
const B = require(path.join(R, 'backend-client.js'));

t('version consistent (dynamic)', +V >= 125 &&
  app.includes("APP_VERSION = '" + V + "'") && index.includes('app.js?v=' + V) &&
  index.includes('>v' + V + '<') && sw.includes('cache-v' + V));
t('backend idempotency: replay + conflict + fail-retry',
  bapp.includes("'Idempotency-Replayed'") &&
  bapp.includes('Idempotency-Key reused with different body') &&
  bapp.includes('if (out.status !== 201) idemCache.delete(scope)'));
t('lean columns: connections/usage, encrypted fetch nahi',
  bapp.includes('CONNECTION_COLS') &&
  bapp.includes("{ fingerprint: fp }, 1, CONNECTION_COLS") &&
  bapp.includes("['kind', 'tokens']") && bstore.includes('safeCols'));
t('client: POST header + flush opId + network-fail queue',
  client.includes("headers['Idempotency-Key'] = idemKeyOf(opId)") &&
  client.includes('o2.opId = q[i].opId') &&
  client.includes("res.status === 0 && method === 'POST'"));
t('keys/layout preserve', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !/removeItem\(['"]lcv_api_keys/.test(app) &&
  !/(setItem|removeItem)\(['"]lcv_api_keys/.test(client) &&
  index.indexOf('hero hero-simple') < index.indexOf('id="cardslot"') &&
  index.indexOf('id="cardslot"') < index.indexOf('id="taskpanel"') &&
  index.includes('Bubble emoji: Off'));

function mem() { const m = {}; return { getItem: k => (k in m ? m[k] : null),
  setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; }
const jsonRes = (status, body) => ({ ok: status < 300, status, json: async () => body });

(async () => {
  const st = mem();
  st.setItem('lcv_backend_session_v1', JSON.stringify(
    { accessToken: 'tok', refreshToken: 'ref', expiresAt: Date.now() + 3600000 }));
  const seen = [];
  // pehle network fail (response kho gaya), phir flush success —
  // dono par SAME Idempotency-Key jaana chahiye.
  let first = true;
  const fetchFn = async (url, req) => {
    seen.push(req.headers['Idempotency-Key']);
    if (first) { first = false; throw new Error('network down'); }
    return jsonRes(201, { id: 'p1' });
  };
  const r1 = await B.api('POST', '/api/projects', { title: 'Kesariya' },
    { storage: st, fetchFn, opId: 'op kesariya/1' });
  t('network-fail POST queued (same opId)', r1.queued === true &&
    B.queueRead({ storage: st }).length === 1 &&
    B.queueRead({ storage: st })[0].opId === 'op kesariya/1');
  const r2 = await B.flushQueue({ storage: st, fetchFn });
  t('flush same idempotency key, sanitized', r2.ok === true &&
    seen.length === 2 && seen[0] === seen[1] &&
    /^[A-Za-z0-9._:-]{8,128}$/.test(seen[0]) &&
    B.queueRead({ storage: st }).length === 0);
  console.log(`v125_check: ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
})();
