// asr_match_check — node tools/asr_match_check.js
// ASR Roman spelling variants jo asal ASR deta hai: Hindi
// main/mein, hai/hain, aise/ese, aur/or, kaun/kon, yahan/yaha
// (final nasal/h girna), Malayalam mazha/mala (zh/l canon tak).
// Pehle ye pairs match hi nahi hote the aur neeche wali Hindi
// fixture line sirf 0.438 match thi; ab 1.0. Wrong song low hi
// rahe, denominator/coverage/precision sach report hon, aur
// perfect ASR match bhi akela VERIFIED nahi de — bina
// independent ASR + forced alignment UNVERIFIED cap 89 hi.
const M = require('../music-sync.js');
let pass = 0, fail = 0;
const t = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const w = (s) => s.split(' ').map((x, i) => ({ w: x, start: i, end: i + 0.8 }));
const evOf = (lyr, heard) => M.buildAsrEvidence(
  { lyricWords: w(lyr), asrWords: w(heard), clipLen: 60 });
const eq = (a, b) => M.tokenEq(M.canonTokens(a)[0], M.canonTokens(b)[0]);

// 1) variant pairs (canon pipeline se, raw tokenEq se nahi)
const variants = [['main', 'mein'], ['hai', 'hain'], ['aise', 'ese'],
  ['kaise', 'kese'], ['paisa', 'pesa'], ['aur', 'or'], ['kaun', 'kon'],
  ['maut', 'mot'], ['shauk', 'shok'], ['yahan', 'yaha'], ['wahan', 'waha'],
  ['jahan', 'jaha'], ['kahan', 'kaha'], ['subah', 'suba'], ['kyun', 'kyu'],
  ['baatein', 'baat'], ['aankhein', 'aankh'], ['mazha', 'mala'],
  ['aaina', 'aina'], ['nahin', 'nahi']];
variants.forEach(([a, b]) => t('variant ' + a + '/' + b, eq(a, b)));

// 2) fixture line: pehle 0.438 (7/16), ab pura match
let ev = evOf('main yahan tum wahan hai kaisa ye sama kaun hai jo aise bulaye aur dil yahan',
  'mein yaha tum waha hain kesa ye sama kon hain jo ese bulaye or dil yaha');
console.log('hindi variant fixture match', ev.asr.matchRatio,
  'coverage', ev.asr.coverage, 'precision', ev.asr.precision,
  'matched', ev.asr.matched, '/', ev.asr.denominator);
t('hindi variant fixture full match', ev.asr.matchRatio === 1 &&
  ev.asr.coverage === 1 && ev.asr.precision === 1 && ev.asr.matched === 16);

// 3) regional line zh variant ke saath
ev = evOf('mazha peyyunnu neram kalyani nee en manassil vannu',
  'mala peyunnu neram kalyaani ni enmanassil vannu');
console.log('malayalam variant fixture match', ev.asr.matchRatio,
  'coverage', ev.asr.coverage, 'matched', ev.asr.matched, '/', ev.asr.denominator);
t('malayalam variant fixture high', ev.asr.matchRatio >= 0.85 && ev.asr.coverage >= 0.85);

// 4) purane script raaste safe (Devanagari / Malayalam / Urdu)
t('kesariya devanagari still 1', evOf(
  'kesariya tera ishq hai piya rang jaaun jo main haath lagaaun',
  'केसरिया तेरा इश्क़ है पिया रंग जाऊं जो मैं हाथ लगाऊं').asr.matchRatio === 1);
t('kalyani malayalam script still high', evOf(
  'kalyani nee en manassil vannu thirike varumo nee ente pranayam aanu',
  'കല്യാണി നീ എൻ മനസ്സിൽ വന്നു തിരികെ വരുമോ നീ എന്റെ പ്രണയം ആണ്').asr.matchRatio >= 0.85);
t('tum hi ho urdu still high', evOf(
  'tum hi ho mere dil ki dhadkan mein bhi ho',
  'تم ہی ہو میرے دل کی دھڑکن میں بھی ہو').asr.matchRatio >= 0.8);

// 5) wrong song low hi rahe — variant fold se inflate nahi
ev = evOf('main yahan tum wahan hai kaisa ye sama',
  'completely different english words here now today yes');
console.log('wrong english match', ev.asr.matchRatio, 'coverage', ev.asr.coverage);
t('wrong english stays low', ev.asr.matchRatio <= 0.25 && ev.asr.coverage <= 0.25);
ev = evOf('kalyani nee en manassil vannu thirike varumo nee ente pranayam aanu',
  'tere liye hi jiya main khud ko jo yun de diya hai kesariya tera ishq hai piya');
console.log('wrong hindi vs malayalam match', ev.asr.matchRatio, 'coverage', ev.asr.coverage);
t('wrong hindi vs malayalam stays low', ev.asr.matchRatio <= 0.2 && ev.asr.coverage <= 0.2);
// takkar wale pairs ab bhi alag
t('no false eq dil/dal hai/ho ni/hi', !eq('dil', 'dal') && !eq('hai', 'ho') && !eq('ni', 'hi'));
t('no false eq man/manasil sama/saman tum/team',
  !eq('man', 'manasil') && !eq('sama', 'saman') && !eq('tum', 'team'));

// 6) denominator honest: lyric lambi, heard chhota — coverage
//    aadha, precision pura, matchRatio denominator=min par
ev = evOf('main yahan tum wahan hai kaisa ye sama kaun hai',
  'mein yaha tum waha hain');
console.log('partial denominator', ev.asr.denominator, 'lyric', ev.asr.lyricWords,
  'heard', ev.asr.heardWords, 'coverage', ev.asr.coverage, 'precision', ev.asr.precision);
t('denominator honest partial', ev.asr.denominator === 5 &&
  ev.asr.denominator === Math.min(ev.asr.lyricWords, ev.asr.heardWords) &&
  ev.asr.coverage === 0.5 && ev.asr.precision === 1 &&
  ev.asr.diagnostics.denominator === ev.asr.denominator &&
  ev.asr.matchRatio <= 1);

// 7) cap89/UNVERIFIED gate untouched: perfect variant match bhi
//    buildAsrEvidence se independent/forced nahi banta, aur
//    validateLyricsAudio bina poora evidence UNVERIFIED cap 89
ev = evOf('main yahan tum wahan hai kaisa ye sama',
  'mein yaha tum waha hain kesa ye sama');
t('perfect match not independent/forced', ev.asr.matchRatio === 1 &&
  ev.asr.independent === false && ev.forcedAlignment.performed === false);
const v = M.validateLyricsAudio({
  words: w('main yahan tum wahan hai kaisa ye sama'),
  identity: { verdict: 'accept', confidence: 96 }, timingSource: 'synced',
  windows: Array.from({ length: 44 }, () => ({ rms: 0.2 })), winSec: 0.25,
  evidence: ev });
console.log('gate status', v.status, 'hardCap', v.hardCap, 'missing', v.verification.missing);
t('UNVERIFIED cap89 gate untouched', v.status === 'UNVERIFIED' &&
  v.hardCap === 89 && v.verified === false &&
  v.verification.missing.includes('independent-asr') &&
  v.verification.missing.includes('forced-alignment'));

console.log(`asr_match_check ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
