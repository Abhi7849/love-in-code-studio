// Audio load retest loop (v72) — race download logic + live sources.
// Chalao: node tools/audio_load_check.js [--live]
// --live: asli gaano (Kesariya/Alfaaz/Kalyani) ka pura audio CORS
// headers ke saath download karke size verify karega.
'use strict';
const fs = require('fs');
const path = require('path');

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const m = app.match(/async function raceAudioDownload\(urls, timeoutMs\) \{[\s\S]*?\n\}\nlet autoAudioInflight/);
if (!m) { console.error('FAIL raceAudioDownload nahi mila'); process.exit(1); }
const raceAudioDownload = eval(m[0].replace(/\nlet autoAudioInflight$/, '') + ';raceAudioDownload');

function blobOf(size, type) {
  return { size, type: type || 'audio/mp4' };
}
const realFetch = global.fetch;
let fetchImpl = null;
global.fetch = (u, opts) => fetchImpl(u, opts);

async function mockTests() {
  const cases = [];
  const run = async (name, impl, urls, timeout, want) => {
    fetchImpl = impl;
    const t0 = Date.now();
    const got = await raceAudioDownload(urls, timeout);
    const ok = want === null ? got === null : !!got && got.size === want;
    cases.push({ name, ok, ms: Date.now() - t0, got: got && got.size });
    if (!ok) console.error('FAIL', name, 'got', got && got.size, 'want', want);
  };
  // 1: fast source jeete, slow abort ho
  await run('fast-wins', (u, o) => new Promise((res, rej) => {
    const delay = u.includes('fast') ? 30 : 5000;
    const t = setTimeout(() => res({ ok: true, blob: async () => blobOf(300000) }), delay);
    o.signal.addEventListener('abort', () => { clearTimeout(t); rej(new Error('abort')); });
  }), ['https://x/slow', 'https://x/fast'], 4000, 300000);
  // 2: headers aa gaye par blob atak gaya — timeout poori download par
  await run('stalled-blob-timeout', (u, o) => Promise.resolve({
    ok: true,
    blob: () => new Promise((res, rej) => {
      o.signal.addEventListener('abort', () => rej(new Error('abort')));
    }),
  }), ['https://x/stall'], 300, null);
  // 3: ek fail, dusra kaam kare
  await run('one-fails-other-wins', (u) => u.includes('bad')
    ? Promise.resolve({ ok: false, status: 403, blob: async () => blobOf(0) })
    : Promise.resolve({ ok: true, blob: async () => blobOf(500000) }),
    ['https://x/bad', 'https://x/good'], 2000, 500000);
  // 4: chhota blob (error page) reject
  await run('small-blob-reject', () => Promise.resolve({ ok: true, blob: async () => blobOf(5000) }),
    ['https://x/small'], 2000, null);
  // 5: sab fail -> null (dead-end nahi, caller retry karega)
  await run('all-fail-null', () => Promise.reject(new Error('net')),
    ['https://x/a', 'https://x/b'], 2000, null);
  // 6: duplicate URLs ek hi baar
  let calls = 0;
  await run('dedupe', () => { calls++; return Promise.resolve({ ok: true, blob: async () => blobOf(400000) }); },
    ['https://x/same', 'https://x/same'], 2000, 400000);
  if (calls !== 1) { console.error('FAIL dedupe calls', calls); cases.push({ name: 'dedupe-calls', ok: false }); }
  // 7: khaali list
  await run('empty-null', () => Promise.reject(new Error('x')), [], 101, null);

  const pass = cases.filter((c) => c.ok).length;
  console.log('AUDIO_RACE_MOCK', pass + '/' + cases.length, JSON.stringify(cases));
  return pass === cases.length;
}

function staticTests() {
  const checks = {
    ensure_gate: app.includes('await ensureAudioForExport(S.abort.signal)'), // v79 cancel signal ke saath
    no_silent: app.includes('silent video kabhi nahi'),
    attempts3: app.includes('attempt <= 3'),
    inflight_dedupe: app.includes('autoAudioInflight.id === videoId'),
    qc_audio_honest: app.includes("add('audio', !!S.buf, false,"),
    keys_store: app.includes("'lcv_api_keys_v1'"),
    no_key_delete: !/localStorage\.(removeItem|clear)\([^)]*lcv_api_keys/.test(app),
    version77: /APP_VERSION = '(7[7-9]|[8-9]\d|10[123])'/.test(app),
  };
  const ok = Object.values(checks).every(Boolean);
  console.log('AUDIO_STATIC', ok ? 'PASS' : 'FAIL', JSON.stringify(checks));
  return ok;
}

async function liveTests() {
  global.fetch = (u, o) => realFetch(u, Object.assign({}, o, { headers: Object.assign({ 'User-Agent': 'Mozilla/5.0', Origin: 'https://abhi7849.github.io' }, (o && o.headers) || {}) }));
  const songs = [
    ['Kesariya', 'BddP6PYo2gs'],
    ['Alfaaz', 'cQq6iLF66Gc'],
    ['Kalyani', 'xvT1jH8B9AM'],
  ];
  let allOk = true;
  for (const [name, vid] of songs) {
    const api = 'https://yt.chocolatemoo53.com/api/v1/videos/' + vid + '?fields=adaptiveFormats';
    // app jaisa hi: khaali adaptiveFormats aaye toh dobara maango (4 baar)
    let acao = null, j = {};
    for (let i = 0; i < 4; i++) {
      const r = await fetch(api, { headers: { Origin: 'https://abhi7849.github.io', 'User-Agent': 'Mozilla/5.0' } });
      acao = r.headers.get('access-control-allow-origin');
      j = await r.json();
      if ((j.adaptiveFormats || []).length) break;
      await new Promise((res) => setTimeout(res, 800 * (i + 1)));
    }
    const fmts = j.adaptiveFormats || [];
    const urls = [];
    let clen = 0;
    for (const itag of ['140', '251', '139']) {
      const f = fmts.find((x) => String(x.itag) === itag && x.url);
      if (!f) continue;
      if (itag === '140') clen = +f.clen || 0;
      const u = new URL(f.url);
      const issuer = u.searchParams.get('issuer') || 'yt.chocolatemoo53.com';
      urls.push('https://' + issuer + '/videoplayback?' + u.search.slice(1) + '&host=' + u.hostname);
      urls.push('https://' + issuer + '/companion/latest_version?id=' + vid + '&itag=' + itag + '&local=true');
    }
    const t0 = Date.now();
    const blob = await raceAudioDownload(urls, 60000);
    const ok = !!blob && blob.size > 1000000 && acao === '*';
    if (!ok) allOk = false;
    console.log('AUDIO_LIVE', name, ok ? 'PASS' : 'FAIL',
      'bytes=' + (blob && blob.size), 'clen140=' + clen, 'acao=' + acao, 'ms=' + (Date.now() - t0));
  }
  return allOk;
}

(async () => {
  let ok = staticTests();
  ok = (await mockTests()) && ok;
  if (process.argv.includes('--live')) ok = (await liveTests()) && ok;
  console.log(ok ? 'AUDIO_LOAD_CHECK PASS' : 'AUDIO_LOAD_CHECK FAIL');
  process.exit(ok ? 0 : 1);
})();
