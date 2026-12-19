/* v97 Quality Judge regression check — node tools/quality_judge_check.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const J = require(path.join(root, 'quality-judge.js'));
let pass = 0, fail = 0;
function t(name, cond) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ver = JSON.parse(read('version.json'));
const app = read('app.js'), index = read('index.html'), sw = read('sw.js'), arch = read('architecture.js');

// weights exact 100
t('weights v101 20/15/15/15/10/10/10/5', J.WEIGHTS.audioSync === 20 && J.WEIGHTS.effects === 15 &&
  J.WEIGHTS.beat === 15 && J.WEIGHTS.visual === 15 && J.WEIGHTS.emoji === 10 &&
  J.WEIGHTS.lyrics === 10 && J.WEIGHTS.transitions === 10 && J.WEIGHTS.rendering === 5);
t('weights sum 100', Object.values(J.WEIGHTS).reduce((a, b) => a + b, 0) === 100);

// good input builders
function goodWords(n = 40, dur = 30) {
  return Array.from({ length: n }, (_, i) => ({ w: 'word' + i, start: 1 + i * (dur - 2) / n, end: 1 + (i + 0.8) * (dur - 2) / n, line: Math.floor(i / 5) }));
}
function goodAudio(dur = 30, sr = 8000) {
  const d = new Float32Array(dur * sr);
  for (let i = 0; i < d.length; i++) { const tt=i/sr, ph=tt%0.5; d[i]=0.16*Math.sin(2*Math.PI*220*tt)+(ph<0.09?0.35*Math.exp(-ph*35)*Math.sin(2*Math.PI*90*tt):0); }
  return J.analyzeAudioSamples([d, d], sr, 0, dur);
}
function goodFrames() {
  return [0.5, 7.5, 15, 22.5, 29].map((t, i) => ({ t, mean: 0.35 + i * 0.01, std: 0.22, sat: 0.3, clipHi: 0.01, clipLo: 0.05, black: false, hash: 1000 + i }));
}
function box(type, body) {
  const b = Buffer.alloc(8 + body.length);
  b.writeUInt32BE(8 + body.length, 0); b.write(type, 4, 'ascii'); body.copy(b, 8); return b;
}
function goodMp4(dur = 30, fps = 30, withAudio = true) {
  const mvhd = Buffer.alloc(100); mvhd.writeUInt32BE(1000, 12); mvhd.writeUInt32BE(dur * 1000, 16);
  function trak(handler, w, h, samples, timescale, delta) {
    const tkhd = Buffer.alloc(92); tkhd.writeUInt32BE(w * 65536, 84); tkhd.writeUInt32BE(h * 65536, 88);
    const mdhd = Buffer.alloc(32); mdhd.writeUInt32BE(timescale, 12); mdhd.writeUInt32BE(dur * timescale, 16);
    const hdlr = Buffer.alloc(24); hdlr.write(handler, 8, 'ascii');
    const stts = Buffer.alloc(16); stts.writeUInt32BE(1, 4); stts.writeUInt32BE(samples, 8); stts.writeUInt32BE(delta, 12);
    const stbl = box('stbl', box('stts', stts));
    const minf = box('minf', stbl);
    const mdia = box('mdia', Buffer.concat([box('mdhd', mdhd), box('hdlr', hdlr), minf]));
    return box('trak', Buffer.concat([box('tkhd', tkhd), mdia]));
  }
  const tracks = [trak('vide', 1920, 1080, dur * fps, fps, 1)];
  if (withAudio) tracks.push(trak('soun', 0, 0, dur * 47, 48000, 1024));
  const moov = box('moov', Buffer.concat([box('mvhd', mvhd), ...tracks]));
  const ftyp = box('ftyp', Buffer.from('isom0000isomiso2', 'ascii'));
  const mdat = box('mdat', Buffer.alloc(2048, 7));
  return new Uint8Array(Buffer.concat([ftyp, mdat, moov]));
}
function goodInput() {
  const mp4 = J.parseMp4(goodMp4());
  return { phase: 'post-export', duration: 30, fps: 30, width: 1920, height: 1080,
    words: goodWords(), timingSource: 'synced', audio: goodAudio(), audioRequired: true,
    editing: { preset:'trend', moodMatch:true, effectsCount:3, emojiOn:false, beatEvents: goodAudio().beatTrack.beats },
    frames: goodFrames(), text: { expected: 40, rendered: 40, uncertain: 0, garbled: 0 },
    layout: { longLines: 0, overflowLines: 0, minFontPx: 40 },
    finalValidation:{ok:true,status:'FINAL_VALIDATED',inspected:true},lyricsValidation: { status:'VERIFIED', verified:true, hardCap:100, confidence:95, issues:[], evidence:'synthetic fixture' },
    exportInfo: { blobSize: 3 * 1048576, type: 'video/mp4', mp4,
      probe: { playable: true, duration: 30, videoWidth: 1920, videoHeight: 1080 } } };
}

// excellent / ready
const good = J.judge(goodInput());
t('good score >=95 excellent', good.total >= 95 && /Excellent/.test(good.decision) && good.gateState === 'READY FOR EXPORT' && good.canDownload);
t('good categories 8', good.categories.length === 8);
t('good no critical', good.critical.length === 0);
t('report text score', new RegExp('Quality Judge v'+ver.version+'.*: \\d').test(J.reportText(good)));

// mp4 parser
const mp4 = J.parseMp4(goodMp4());
t('mp4 parse ok', mp4.ok && mp4.video && mp4.audio && Math.abs(mp4.duration - 30) < 0.1);
t('mp4 fps 30', Math.abs(mp4.video.fps - 30) < 0.1);
t('mp4 no audio detected', !J.parseMp4(goodMp4(30, 30, false)).audio);
t('mp4 corrupt detected', !J.parseMp4(new Uint8Array([1, 2, 3])).ok);

// critical: no audio stream in export -> block regardless
let inp = goodInput(); inp.exportInfo.mp4 = J.parseMp4(goodMp4(30, 30, false));
let r = J.judge(inp);
t('critical no-audio-stream blocks', !r.canDownload && r.critical.length > 0 && /BLOCKED/.test(r.decision) && !r.overrideAllowed);

// critical: silent audio
inp = goodInput(); inp.audio = J.analyzeAudioSamples([new Float32Array(8000 * 30)], 8000, 0, 30);
r = J.judge(inp);
t('critical silent blocks', !r.canDownload && r.critical.some(p => p.category === 'audio'));

// critical: all black frames
inp = goodInput(); inp.frames = goodFrames().map(f => ({ ...f, mean: 0.001, std: 0.001, black: true }));
r = J.judge(inp);
t('critical black blocks', !r.canDownload && r.critical.some(p => p.category === 'smoothness'));

// critical: duration mismatch export
inp = goodInput(); inp.exportInfo.mp4 = J.parseMp4(goodMp4(10));
r = J.judge(inp);
t('critical duration mismatch blocks', !r.canDownload && r.critical.some(p => p.category === 'export'));

// honesty: not inspected caps total at 84, categories half max
inp = goodInput(); inp.frames = []; inp.exportInfo = null; inp.phase = 'pre-export';
r = J.judge(inp);
t('uninspected cap 84', r.total <= 84 && r.notInspected.length >= 2 && r.cappedForUninspected === (r.total === 84));
t('uninspected visual half', r.categories.find(c => c.key === 'visual').score <= 7.5);
t('honesty note present', /inspect nahi hua/.test(r.honesty));

// even timing deducts lyrics, problem timestamp present
inp = goodInput(); inp.timingSource = 'even';
r = J.judge(inp);
t('even timing deduct', r.categories.find(c=>c.key==='lyrics').score <= 7 && r.problems.some(p => p.category === 'lyrics' && p.atLabel));

// clipping detected with timestamp + safe fix approval
const clipD = new Float32Array(8000 * 30).fill(0.2);
for (let i = 8000 * 5; i < 8000 * 6; i++) clipD[i] = 1;
inp = goodInput(); inp.audio = J.analyzeAudioSamples([clipD], 8000, 0, 30);
r = J.judge(inp);
t('clipping problem timestamp', r.problems.some(p => p.category === 'audio' && /clipping/.test(p.what) && p.at != null));
t('gain-down fix needs approval', r.fixes.some(f => f.action === 'gain-down' && f.needsApproval && f.safeAuto));

// silence interruption mid
const silD = new Float32Array(8000 * 30);
for (let i = 0; i < silD.length; i++) silD[i] = (i > 8000 * 10 && i < 8000 * 14) ? 0 : 0.25 * Math.sin(i / 20);
inp = goodInput(); inp.audio = J.analyzeAudioSamples([silD], 8000, 0, 30);
r = J.judge(inp);
t('silence interruption timestamp', r.problems.some(p => /khaamosh/.test(p.what) && p.at >= 9 && p.at <= 11));

// missing text / uncertain
inp = goodInput(); inp.text = { expected: 40, rendered: 20, uncertain: 2, uncertainAt: 3.2, garbled: 0 };
r = J.judge(inp);
t('missing text deduct editing', r.editing.categories.find(c => c.key === 'textEmojiAnim').score < 8);

// decision bands: improvements allowed download, not-ready override only non-critical
inp = goodInput(); inp.timingSource = 'even'; inp.text.uncertain = 3; inp.layout.longLines = 4;
r = J.judge(inp);
t('improvements/ready can download or override', r.canDownload || r.overrideAllowed);

// frame pixel inspector
const px = new Uint8ClampedArray(100 * 100 * 4);
for (let i = 0; i < px.length; i += 4) { px[i] = 30; px[i + 1] = 40; px[i + 2] = 90; px[i + 3] = 255; }
const fr = J.analyzeFramePixels(px, 2);
t('frame pixels measured', fr && fr.mean > 0.05 && !fr.black && fr.t === 2);
const blackPx = new Uint8ClampedArray(100 * 100 * 4);
t('black frame detected', J.analyzeFramePixels(blackPx, 0).black);

// wiring: app pre+post judge, block, approval fixes, architecture, sw, version
t('app pre judge', /runQualityJudge\('pre-export'/.test(app));
t('app post judge parseMp4', /parseMp4/.test(app) && /runQualityJudge\('post-export'/.test(app));
t('app critical block download', /judgeOk/.test(app) && /removeAttribute\('href'\)/.test(app));
t('app dl guard', /Quality Judge: critical failure, download block/.test(app));
t('app fix approval click only', /Approve fix:/.test(app) && /judgeGainFactor/.test(app));
t('app task manager record', /quality-judge-/.test(app) && /__lcvCipher\.tasks/.test(app));
t('index judge script+report', new RegExp('quality-judge\\.js\\?v='+ver.version).test(index) && /id="judgereport"/.test(index));
t('sw runtime-cache judge v127 shell precache', sw.includes('quality-judge') && !sw.split('CORE')[1].split('];')[0].includes('quality-judge') && new RegExp('cache-v'+ver.version).test(sw));
t('architecture judge mapped', /quality-judge\.js/.test(arch) && /Quality Judge/.test(arch));
t('badge v102', app.includes("APP_VERSION = '"+ver.version+"'"));
t('keys storage untouched by judge', !/lcv_api_keys/.test(read('quality-judge.js')));

console.log(`quality_judge_check ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
