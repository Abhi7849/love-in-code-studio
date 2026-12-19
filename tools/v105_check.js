/* v105 Phase 1 P0: no false VERIFIED, fail-closed Judge, timing attribution */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const M = require(path.join(root, 'music-sync.js'));
const J = require(path.join(root, 'quality-judge.js'));
const Synced = require(path.join(root, 'synced.js'));
const Core = require(path.join(root, 'lcv-core.js'));
let pass = 0, fail = 0;
const t = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.js'), index = read('index.html'), sw = read('sw.js');
const ver = JSON.parse(read('version.json'));

t('version 105 assets', +ver.version >= 105 && app.includes("APP_VERSION = '"+ver.version+"'") &&
  sw.includes('cache-v'+ver.version) && index.includes('app.js?v='+ver.version) && !index.includes('?v=104'));
t('keys storage preserved, no delete', app.includes('lcv_api_keys_v1') &&
  !app.includes("localStorageRemove('lcv_api_keys_v1')"));
t('bubble/desktop defaults in index', /id="bubbleemoji"[^>]*>/.test(index) || index.includes('bubble'));

const words = Array.from({ length: 20 }, (_, i) =>
  ({ w: 'w' + i, start: i, end: i + 0.8, line: Math.floor(i / 5) }));
const win = Array.from({ length: 100 }, () => ({ rms: 0.5 }));
const idOk = { confidence: 99, verdict: 'accept' };
const fullEv = { asr: { performed: true, independent: true, matchRatio: 0.95 },
  forcedAlignment: { performed: true, method: 'forced-alignment', coverage: 0.98, confidence: 0.9 } };

/* A. false VERIFIED loopholes */
let v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced', audio: { windows: win } });
t('metadata+synced label+windows != VERIFIED', v.status === 'UNVERIFIED' && !v.verified &&
  v.hardCap === 89 && v.approvalState === 'NOT_APPROVED');
t('segment not verified without evidence', v.segments.every(s => s.status !== 'verified'));
t('missing evidence listed', v.verification.missing.includes('independent-asr') &&
  v.verification.missing.includes('forced-alignment'));
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced' });
t('missing audio windows UNVERIFIED', v.status === 'UNVERIFIED' && v.hardCap < 92 &&
  v.verification.missing.includes('audio-windows'));
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'asr', audio: { windows: win } });
t('asr label alone != VERIFIED', v.status === 'UNVERIFIED' && /asr-labelled/.test(v.timingMethod));
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced', audio: { windows: win },
  evidence: { asr: fullEv.asr } });
t('ASR without alignment UNVERIFIED', v.status === 'UNVERIFIED' && v.hardCap === 89);
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced', audio: { windows: win },
  evidence: { forcedAlignment: fullEv.forcedAlignment } });
t('alignment without ASR UNVERIFIED', v.status === 'UNVERIFIED' && v.hardCap === 89);
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced', audio: { windows: win },
  evidence: { asr: { performed: true, independent: false, matchRatio: 0.99 },
    forcedAlignment: fullEv.forcedAlignment } });
t('non-independent ASR UNVERIFIED', v.status === 'UNVERIFIED');
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced', audio: { windows: win }, evidence: fullEv });
t('full evidence VERIFIED cap100', v.status === 'VERIFIED' && v.verified && v.hardCap === 100 &&
  v.segments.every(s => s.status === 'verified'));
v = M.validateLyricsAudio({ words, identity: { confidence: 30, verdict: 'reject' },
  timingSource: 'synced', audio: { windows: win }, evidence: fullEv });
t('wrong song FAILED even with evidence', v.status === 'FAILED' && v.hardCap === 39);
const quiet = Array.from({ length: 100 }, () => ({ rms: 0.001 })); quiet[50] = { rms: 1 };
v = M.validateLyricsAudio({ words, identity: idOk, timingSource: 'synced',
  audio: { windows: quiet }, evidence: fullEv });
t('quiet mismatch cap79', v.status === 'MISMATCH' && v.hardCap === 79);
v = M.validateLyricsAudio({ words: [], identity: idOk, timingSource: 'synced' });
t('missing lyrics FAILED NOT_APPROVED', v.status === 'FAILED' && v.approvalState === 'NOT_APPROVED');

/* B. timing attribution */
const sw2 = Synced.buildSyncedWords([{ t: 0, text: 'dil hai tum' }, { t: 3, text: 'mera pyar' }], 0, 10, null);
t('synced words line-interpolated tag', sw2.words.length > 0 &&
  sw2.words.every(w => w.timingMethod === 'line-timestamp-interpolated'));
const even = Core.wordsEven([['dil', 'hai']], 30);
t('even words interpolated tag', even.every(w => w.timingMethod === 'interpolated-estimate'));
const taps = Core.wordsFromTaps([['dil', 'hai']], [2], 30);
t('tap words manual tag', taps.every(w => w.timingMethod === 'manual-line-interpolated'));
const al = Core.alignLyrics('dil hai tum', [
  { w: 'dil', start: 1, end: 1.3 }, { w: 'tum', start: 2, end: 2.3 }], { split: true, fuzzy: true });
t('asr anchored vs interpolated tags', al.words[0].timingMethod === 'asr-timestamp' &&
  al.words[1].timingMethod === 'interpolated-estimate' && al.words[2].timingMethod === 'asr-timestamp');
t('app attribution from word tags, no synced infer',
  app.includes("w.timingMethod || 'unknown'") && !app.includes("syncedTiming ? 'synced'"));
t('app validation evidence honest (v108 whisper ya null)', app.includes('S.asrEvidence') && app.includes('{ asr: null, forcedAlignment: null }'));

/* C. Judge fail-closed */
function box(type, body) { const b = Buffer.alloc(8 + body.length);
  b.writeUInt32BE(8 + body.length, 0); b.write(type, 4, 'ascii'); body.copy(b, 8); return b; }
function mp4Bytes(dur = 30) {
  const mv = Buffer.alloc(100); mv.writeUInt32BE(1000, 12); mv.writeUInt32BE(dur * 1000, 16);
  const trak = (h, w, hh, samples, ts, delta) => {
    const tk = Buffer.alloc(92); tk.writeUInt32BE(w * 65536, 84); tk.writeUInt32BE(hh * 65536, 88);
    const md = Buffer.alloc(32); md.writeUInt32BE(ts, 12); md.writeUInt32BE(dur * ts, 16);
    const hd = Buffer.alloc(24); hd.write(h, 8, 'ascii');
    const st = Buffer.alloc(16); st.writeUInt32BE(1, 4); st.writeUInt32BE(samples, 8); st.writeUInt32BE(delta, 12);
    return box('trak', Buffer.concat([box('tkhd', tk), box('mdia',
      Buffer.concat([box('mdhd', md), box('hdlr', hd), box('minf', box('stbl', box('stts', st)))]))]));
  };
  return new Uint8Array(Buffer.concat([box('ftyp', Buffer.from('isom0000isomiso2')),
    box('mdat', Buffer.alloc(2048, 7)),
    box('moov', Buffer.concat([box('mvhd', mv), trak('vide', 1920, 1080, 900, 30, 1),
      trak('soun', 0, 0, 1410, 48000, 1024)]))]));
}
function goodInput(extra = {}) {
  const sr = 8000, d = new Float32Array(30 * sr);
  for (let i = 0; i < d.length; i++) { const ph = (i / sr) % 0.5;
    d[i] = 0.16 * Math.sin(2 * Math.PI * 220 * i / sr) +
      (ph < 0.09 ? 0.35 * Math.exp(-ph * 35) * Math.sin(2 * Math.PI * 90 * i / sr) : 0); }
  const audio = J.analyzeAudioSamples([d, d], sr, 0, 30);
  return Object.assign({ phase: 'post-export', duration: 30, fps: 30, width: 1920, height: 1080,
    words: Array.from({ length: 40 }, (_, i) => ({ w: 'word' + i, start: 1 + i * 28 / 40,
      end: 1 + (i + 0.8) * 28 / 40, line: Math.floor(i / 5), timingMethod: 'forced-alignment' })),
    timingSource: 'forced-alignment', audio, audioRequired: true,
    editing: { preset: 'trend', moodMatch: true, effectsCount: 3, emojiOn: false,
      beatEvents: audio.beatTrack.beats },
    frames: [0.5, 7.5, 15, 22.5, 29].map((tt, i) => ({ t: tt, mean: 0.35 + i * 0.01, std: 0.22,
      sat: 0.3, clipHi: 0.01, clipLo: 0.05, black: false, hash: 1000 + i })),
    text: { expected: 40, rendered: 40, uncertain: 0, garbled: 0 },
    layout: { longLines: 0, overflowLines: 0, minFontPx: 40 },
    lyricsValidation: { status: 'VERIFIED', verified: true, hardCap: 100, confidence: 95,
      issues: [], evidence: 'synthetic full evidence (test fixture, real provider nahi)' },
    finalValidation: { ok: true, status: 'FINAL_VALIDATED', inspected: true, issues: [] },
    exportInfo: { blobSize: 3 * 1048576, type: 'video/mp4', mp4: J.parseMp4(mp4Bytes()),
      probe: { playable: true, duration: 30, videoWidth: 1920, videoHeight: 1080 } } }, extra);
}
let r = J.judge(goodInput());
t('full evidence final APPROVED 92+', r.total >= 92 && r.canDownload && r.qualityApproved &&
  r.approvalState === 'APPROVED' && r.finalFileVerified);
r = J.judge(goodInput({ lyricsValidation: null }));
t('missing validation NOT_APPROVED cap89', r.total <= 89 && !r.canDownload &&
  r.approvalState === 'NOT_APPROVED' && !r.qualityApproved);
r = J.judge(goodInput({ lyricsValidation: { status: 'UNVERIFIED', verified: false, hardCap: 89,
  confidence: 70, issues: [], evidence: 'x' } }));
t('unverified lyrics cap89 no 92+', r.total <= 89 && !r.canDownload && r.approvalState === 'NOT_APPROVED');
r = J.judge(goodInput({ lyricsValidation: { status: 'MISMATCH', verified: false, hardCap: 79,
  confidence: 50, issues: [], evidence: 'x' } }));
t('mismatch cap79', r.total <= 79 && !r.canDownload);
r = J.judge(goodInput({ finalValidation: { ok: true, status: 'FINAL_VALIDATED', inspected: true, issues: [] },
    exportInfo: { blobSize: 3 * 1048576, type: 'video/mp4', mp4: null, probe: null } }));
t('blob-only final not verified', !r.finalFileVerified && !r.canDownload && r.approvalState === 'NOT_APPROVED');
r = J.judge(goodInput({ phase: 'pre-export', exportInfo: { preflight: { encoderVideo: true,
  encoderAudio: true, audioBuffer: { present: true, duration: 60, sampleRate: 48000, channels: 2,
  clipStart: 0, clipDuration: 30 }, width: 1920, height: 1080, duration: 30, fps: 30 } },
  lyricsValidation: { status: 'UNVERIFIED', verified: false, hardCap: 89, confidence: 70, issues: [], evidence: 'x' } }));
t('projected capped by unverified', r.projectedTotal <= 89 && !r.canDownload);
const tr = J.timeoutReport({ total: 97, signature: 's' }, 'post-export', 8000);
t('timeout NOT_APPROVED no stale total', tr.total === null && tr.previousTotal === 97 &&
  !tr.canDownload && !tr.overrideAllowed && tr.approvalState === 'NOT_APPROVED');
const er = J.errorReport(new Error('boom'), 'post-export');
t('judge error NOT_APPROVED', er.total === null && !er.canDownload && !er.overrideAllowed &&
  er.approvalState === 'NOT_APPROVED');
t('app final judge missing blocks', app.includes('const judgeOk = !!(finalJudge') &&
  !app.includes('const judgeOk = !finalJudge ||'));
t('app dl/share/override fail-closed', app.includes('(!S.judgeReport || !S.judgeReport.canDownload)') &&
  app.includes('!S.judgeReport.overrideAllowed'));
t('app pre-judge timeout/error blocks', app.includes('!preJudge || preJudge.timeout || preJudge.error'));


/* Advanced Audio Engine */
const AE = require(path.join(root, 'audio-engine.js'));
const sr = 8000, sine = new Float32Array(sr * 2);
for (let i = 0; i < sine.length; i++) sine[i] = 0.5 * Math.sin(2 * Math.PI * 440 * i / sr);
const ar = AE.analyze([sine], sr);
t('audio local rms/peak measured', Math.abs(ar.rms - 0.354) < 0.01 && Math.abs(ar.peak - 0.5) < 0.01);
t('audio spectral centroid 440', Math.abs(ar.spectral.centroidHz - 440) < 15 && ar.spectral.frames > 0);
t('audio chroma A + key estimate labelled', ar.chroma[9] > 0.9 && ar.keyEstimate.key === 'A' && ar.keyEstimate.estimate === true);
const sil = AE.analyze([new Float32Array(sr)], sr);
t('audio silence honest', sil.rms === 0 && sil.silenceRanges.length >= 1 && sil.spectral.centroidHz === null);
const clipD = new Float32Array(sr).fill(1);
t('audio clipping measured', AE.analyze([clipD], sr).clipRatio === 1);
const matrix = AE.capabilityMatrix();
t('capability matrix statuses', matrix.some(c => c.id === 'loudness' && c.status === 'local') &&
  matrix.filter(c => c.status === 'blocked-provider').length === 5 &&
  matrix.find(c => c.id === 'vocal-activity').status === 'partial-proxy');
t('configured provider unverified not fake-verified',
  AE.capabilityMatrix({ 'acoustid-or-equivalent': { endpoint: 'https://example.invalid' } })
    .find(c => c.id === 'fingerprint').status === 'configured-unverified');
t('audio UI wiring advanced only', index.includes('id="audiocapability"') &&
  index.includes('audio-engine.js?v='+ver.version) && sw.includes('audio-engine') && !sw.split('CORE')[1].split('];')[0].includes('audio-engine'));

AE.createProviderAdapter('acoustid-or-equivalent', {}).run({}).then(x => {
  t('provider adapter honest blocked', x.ok === false && x.status === 'blocked-provider' && x.fake === false);
  console.log(`v105_check ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
});
