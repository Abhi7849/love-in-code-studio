// v116 check — backend authenticated CRUD readiness + security audit fixes.
const fs = require('fs'), path = require('path'); const R = path.join(__dirname, '..');
const rd = n => fs.readFileSync(path.join(R, n), 'utf8');
let pass = 0, fail = 0; const t = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const ver = JSON.parse(rd('version.json')), app = rd('app.js'), index = rd('index.html'),
  sw = rd('sw.js'), client = rd('backend-client.js');
const B = require(path.join(R, 'backend-client.js'));

t('version 116', +ver.version >= 116 && app.includes("APP_VERSION = '"+ver.version+"'") &&
  index.includes('backend-client.js?v='+ver.version) && sw.includes('cache-v'+ver.version) &&
  sw.includes('backend-client') && !sw.split('CORE')[1].split('];')[0].includes('backend-client') && !index.includes('?v=115'));
t('keys preserve', app.includes('lcv_api_keys_v1') &&
  !client.includes("removeItem('lcv_api_keys_v1')") && !client.includes("setItem('lcv_api_keys_v1'"));
t('bubble Off default', index.includes('Bubble emoji: Off'));
t('no service secret frontend', !/SERVICE_ROLE|service_role/.test(client + index));
// backend source guards (behaviour backend/tests me hai)
const bapp = rd('backend/src/app.js'), bauth = rd('backend/src/auth.js'),
  bstore = rd('backend/src/store.js'), bcfg = rd('backend/src/config.js');
t('jwt exp mandatory + aud/iss', bauth.includes('payload.exp <= now') &&
  bauth.includes("auds.includes('authenticated')") && bauth.includes('AbortSignal.timeout'));
t('pre-auth ip limit + retry-after', bapp.indexOf("ipLimiter('ip:'") < bapp.indexOf('await authenticate') &&
  bapp.includes("'Retry-After'"));
t('validation allowlists + uuid + pagination', bapp.includes('PROVIDERS') &&
  bapp.includes('STATUSES') && bapp.includes('isUuid(params.id)') && bapp.includes('limitOf'));
t('me endpoint + duplicate 409', bapp.includes("'/api/me'") && bapp.includes('status: 409'));
t('store owner protection + health no leak', bstore.includes('delete r.user_id') &&
  !bstore.includes('error: e.message'));
t('prod config anon + key format', bcfg.includes('SUPABASE_ANON_KEY') && bcfg.includes('parseKey'));
t('migration hardening', rd('backend/supabase/migrations/202612190002_hardening.sql')
  .includes('lyrics_project_owner_fk'));
t('full crud client surface', ['me','getProject','listLyrics','updateLyrics','deletePreset',
  'listConnections','createConnection','listHistory','getUsage','listCipherJobs','updateCipherJob']
  .every(k => typeof B.crud[k] === 'function'));

function mem() { const m = {}; return { getItem: k => (k in m ? m[k] : null),
  setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _m: m }; }
const jsonRes = (status, body) => ({ ok: status < 300, status, json: async () => body });

(async () => {
  // session fixation: bina pending sign-in hash token reject
  let st = mem();
  t('unsolicited hash token rejected',
    B.parseAuthCallback('#access_token=evil&token_type=bearer', { storage: st }) === null &&
    !B.getSession({ storage: st }));
  // pending flag ke saath accept + refresh token store
  st.setItem('lcv_backend_pending_signin_v1', String(Date.now()));
  const sess = B.parseAuthCallback('#access_token=tok1&refresh_token=ref1&expires_in=3600&token_type=bearer', { storage: st });
  t('pending callback accepted + refresh stored', !!sess && sess.refreshToken === 'ref1' &&
    B.getSession({ storage: st }).accessToken === 'tok1');

  // secret queue block
  const local = mem(), empty = mem();
  let r = await B.api('POST', '/api/connections', { apiKey: 'gsk_secret' }, { storage: empty });
  // storage opt session+local dono ke liye same object use hota hai test me
  t('connections secret queue-blocked', r.ok === false && r.queued === false &&
    B.queueRead({ storage: empty }).length === 0);
  r = await B.api('POST', '/api/projects', { title: 'x', nested: { api_key: 's' } }, { storage: empty });
  t('nested secret queue-blocked', r.queued === false && B.queueRead({ storage: empty }).length === 0);
  // normal write queue, explicit opId dedupe, bina opId duplicate allowed
  await B.api('POST', '/api/projects', { title: 'A' }, { storage: local, opId: 'op1' });
  const dup = await B.api('POST', '/api/projects', { title: 'A' }, { storage: local, opId: 'op1' });
  await B.api('POST', '/api/projects', { title: 'A' }, { storage: local });
  t('queue dedupe explicit only', dup.deduped === true && B.queueRead({ storage: local }).length === 2);

  // flush: permanent 400 drop, DELETE 404 done, baaki flush
  const st2 = mem();
  st2.setItem('lcv_backend_pending_signin_v1', String(Date.now()));
  B.parseAuthCallback('#access_token=tok&expires_in=3600', { storage: st2 });
  await B.api('POST', '/api/projects', { title: 'bad' }, { storage: mem(), opId: 'q0' }); // alag queue, ignore
  st2.setItem('lcv_backend_queue_v1', JSON.stringify([
    { opId: 'a', method: 'POST', path: '/api/projects', body: { title: 'bad' } },
    { opId: 'b', method: 'DELETE', path: '/api/projects/x', body: null },
    { opId: 'c', method: 'POST', path: '/api/presets', body: { name: 'ok' } }]));
  const fetchFlush = async url => url.includes('/projects') && !url.endsWith('/x')
    ? jsonRes(400, { error: 'validation' })
    : url.endsWith('/x') ? jsonRes(404, { error: 'not found' }) : jsonRes(201, { id: '1' });
  r = await B.flushQueue({ storage: st2, fetchFn: fetchFlush });
  t('flush drops permanent, delete404 done', r.ok === true && r.flushed === 2 && r.dropped === 1 &&
    B.queueRead({ storage: st2 }).length === 0);

  // expired session -> refresh -> api success
  const st3 = mem();
  st3.setItem('lcv_backend_session_v1', JSON.stringify(
    { accessToken: 'old', refreshToken: 'ref9', expiresAt: Date.now() - 1000 }));
  B._resetCache();
  const calls = [];
  const fetchRefresh = async (url, req) => {
    calls.push(url);
    if (url.includes('/api/public-config'))
      return jsonRes(200, { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon', authConfigured: true });
    if (url.includes('grant_type=refresh_token'))
      return jsonRes(200, { access_token: 'newtok', refresh_token: 'ref10', expires_in: 3600 });
    return jsonRes(200, { id: 'u1', auth: req.headers.Authorization });
  };
  r = await B.crud.me({ storage: st3, fetchFn: fetchRefresh });
  t('expired session auto-refresh', r.ok === true && r.body.auth === 'Bearer newtok' &&
    B.getSession({ storage: st3 }).refreshToken === 'ref10');

  // 401 par ek refresh + retry
  const st4 = mem();
  st4.setItem('lcv_backend_session_v1', JSON.stringify(
    { accessToken: 'stale', refreshToken: 'refR', expiresAt: Date.now() + 3600000 }));
  B._resetCache();
  let apiHits = 0;
  const fetch401 = async (url, req) => {
    if (url.includes('/api/public-config'))
      return jsonRes(200, { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon', authConfigured: true });
    if (url.includes('grant_type=refresh_token'))
      return jsonRes(200, { access_token: 'fresh', refresh_token: 'refR2', expires_in: 3600 });
    apiHits++;
    return req.headers.Authorization === 'Bearer fresh'
      ? jsonRes(200, { items: [] }) : jsonRes(401, { error: 'unauthorized' });
  };
  r = await B.crud.listProjects({ storage: st4, fetchFn: fetch401 });
  t('401 refresh retry once', r.ok === true && apiHits === 2);

  // signOut server revoke + local saaf
  B._resetCache();
  let logoutHit = false;
  const fetchOut = async url => {
    if (url.includes('/api/public-config'))
      return jsonRes(200, { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon', authConfigured: true });
    if (url.includes('/auth/v1/logout')) { logoutHit = true; return jsonRes(204, null); }
    return jsonRes(200, {});
  };
  r = await B.signOut({ storage: st4, fetchFn: fetchOut });
  t('signout revoke + local clear', r.ok === true && logoutHit && !B.getSession({ storage: st4 }));

  console.log(`v116_check: ${pass}/${pass + fail} PASS`);
  if (fail) process.exit(1);
})();
