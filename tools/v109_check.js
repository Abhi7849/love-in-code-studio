// v109 check — node tools/v109_check.js
// MOCK transport labelled hai: mock result independent evidence NAHI count hoga.
const fs = require('fs'); let pass = 0, fail = 0;
const t = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const A = require('../independent-asr.js');
const M = require('../music-sync.js');
const app = fs.readFileSync('app.js', 'utf8'), index = fs.readFileSync('index.html', 'utf8'),
  sw = fs.readFileSync('sw.js', 'utf8'), ver = JSON.parse(fs.readFileSync('version.json', 'utf8')),
  adapter = fs.readFileSync('independent-asr.js', 'utf8');
t('version 114', +ver.version >= 116 && app.includes("APP_VERSION = '"+ver.version+"'") &&
  index.includes('app.js?v='+ver.version) && sw.includes('cache-v'+ver.version) && !index.includes('?v=113'));
t('script+sw wired', index.includes('independent-asr.js?v='+ver.version) && sw.includes('independent-asr') && !sw.split('CORE')[1].split('];')[0].includes('independent-asr'));
t('keys preserve read-only', app.includes('lcv_api_keys_v1') &&
  !/localStorage\.(getItem|setItem|removeItem|clear)/.test(adapter) && !app.includes("localStorageRemove('lcv_api_keys_v1')"));
t('app wires independent clip-guarded', app.includes('scheduleIndependentAsr') &&
  app.includes('LCVIndependentAsr.transcribe') && app.includes('nowKey !== clipKey'));
// provider detection / status honest
t('detect providers', A.detectProvider('gsk_abc') === 'groq' &&
  A.detectProvider('AIzaabc') === 'gemini' && A.detectProvider('sk-or-abc') === 'openrouter');
let st = A.status([]);
t('no key blocked', st.state === 'blocked-no-key' && !st.ready && /fake independent nahi/.test(st.text));
st = A.status([{ provider: 'openrouter', key: 'sk-or-testkey123' }]);
t('openrouter only blocked', !st.ready &&
  st.providers.find(p => p.id === 'openrouter').state === 'blocked-provider');
st = A.status([{ provider: 'other', key: 'gsk_testkey123' }, { provider: 'gemini', key: 'AIzaTestKey123' }]);
t('groq preferred configured-unverified', st.ready && st.preferred === 'groq' &&
  st.state === 'configured-unverified');
// WAV encode
const pcm = new Float32Array(16000).map((_, i) => Math.sin(i / 10) * 0.5);
const wav = A.encodeWav(pcm, 16000);
t('wav header+size', wav.length === 44 + 32000 &&
  String.fromCharCode(...wav.slice(0, 4)) === 'RIFF' &&
  String.fromCharCode(...wav.slice(36, 40)) === 'data');
// request builders: key header me, URL/body me nahi (groq)
const gr = A.buildGroqRequest('gsk_secret123', wav, {});
t('groq request', gr.url.includes('api.groq.com/openai/v1/audio/transcriptions') &&
  gr.init.headers.Authorization === 'Bearer gsk_secret123' && !gr.url.includes('gsk_secret123') &&
  gr.init.body.get('model') === 'whisper-large-v3-turbo' &&
  gr.init.body.get('response_format') === 'verbose_json');
const ge = A.buildGeminiRequest('AIzaSecret123', wav, {});
t('gemini request', ge.url.includes('generativelanguage.googleapis.com') &&
  ge.init.headers['x-goog-api-key'] === 'AIzaSecret123' && !ge.url.includes('AIzaSecret123') &&
  ge.init.body.includes('audio/wav') && !ge.init.body.includes('AIzaSecret123'));
// parsers
const lyr = 'tum hi ho mere dil'.split(' ').map((w, i) =>
  ({ w, start: i * 0.5, end: i * 0.5 + 0.4, line: 0, timingMethod: 'asr-timestamp' }));
const parsed = A.parseGroq({ text: 'tum hi ho mere dil',
  words: lyr.map(w => ({ word: w.w, start: w.start, end: w.end })) });
t('groq parse timed', parsed.words.length === 5 && parsed.timedWords);
const parsedG = A.parseGemini({ candidates: [{ content: { parts: [{ text: 'tum hi ho' }] } }] });
t('gemini parse untimed honest', parsedG.words.length === 3 && !parsedG.timedWords &&
  parsedG.words[0].start === null);
(async () => {
  // no key -> blocked, no fetch
  let r = await A.transcribe({ entries: [], pcm, sampleRate: 16000,
    fetchFn: () => { throw new Error('fetch nahi hona chahiye'); } });
  t('no-key transcribe blocked', !r.ok && r.status === 'blocked-no-key' && !r.independent && !r.fake);
  // MOCK transport: labelled mock, independent evidence nahi
  const mockFetch = async () => ({ ok: true, status: 200,
    text: async () => JSON.stringify({ text: 'tum hi ho mere dil',
      words: lyr.map(w => ({ word: w.w, start: w.start, end: w.end })) }) });
  r = await A.transcribe({ entries: [{ provider: 'groq', key: 'gsk_mockkey123' }],
    pcm, sampleRate: 16000, fetchFn: mockFetch, mockTransport: true });
  t('mock labelled', r.ok && r.mock === true && r.independent === false && /MOCK/.test(r.note));
  let ev = A.buildIndependentEvidence({ lyricWords: lyr, result: r, musicSync: M });
  t('mock evidence not independent', ev.asr.independent === false && ev.asr.mock === true);
  // asal-labelled result (provider run shape) -> independent evidence,
  // par forced alignment abhi bhi nahi, isliye UNVERIFIED cap89
  const realShape = { ok: true, mock: false, fake: false, independent: true,
    provider: 'groq', model: 'whisper-large-v3-turbo', label: 'Groq Whisper',
    timedWords: true, words: lyr.map(w => ({ w: w.w, start: w.start, end: w.end })) };
  ev = A.buildIndependentEvidence({ lyricWords: lyr, result: realShape, musicSync: M });
  t('independent evidence built', ev.asr.independent === true && ev.asr.matchRatio === 1 &&
    ev.forcedAlignment.performed === true && ev.forcedAlignment.method === 'groq-word-timestamp-alignment');
  const win = Array.from({ length: 16 }, () => ({ rms: 0.2 }));
  const v = M.validateLyricsAudio({ words: lyr, identity: { confidence: 95, verdict: 'accept' },
    timingSource: 'asr', audio: { windows: win }, evidence: ev });
  t('independent+alignment evidence present', !v.verification.missing.includes('independent-asr') &&
    !v.verification.missing.includes('forced-alignment'));
  // provider error fallback: groq 401 -> gemini mock success (labelled)
  let calls = 0;
  const fbFetch = async (url) => { calls++;
    if (String(url).includes('groq')) return { ok: false, status: 401,
      text: async () => '{"error":{"message":"bad key gsk_mockkey123"}}' };
    return { ok: true, status: 200, text: async () => JSON.stringify(
      { candidates: [{ content: { parts: [{ text: 'tum hi ho mere dil' }] } }] }) }; };
  r = await A.transcribe({ entries: [{ provider: 'groq', key: 'gsk_mockkey123' },
    { provider: 'gemini', key: 'AIzaMockKey123' }],
    pcm, sampleRate: 16000, fetchFn: fbFetch, mockTransport: true });
  t('fallback groq->gemini mock', r.ok && r.provider === 'gemini' && calls === 2 && r.mock);
  t('error redacted no key leak', !JSON.stringify(r.tried).includes('gsk_mockkey123'));
  console.log(`v109_check ${pass}/${pass + fail} PASS (mock transport labelled, asal provider run unverified)`);
  process.exit(fail ? 1 : 0);
})();
