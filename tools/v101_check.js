/* v101 beat tracker + calibrated beat judge */
'use strict';
const fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..');
const J = require(path.join(root, 'quality-judge.js'));
const Core = require(path.join(root, 'lcv-core.js'));
let pass = 0, fail = 0; const t = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.js'), index = read('index.html'), sw = read('sw.js'), ver = JSON.parse(read('version.json'));
t('version 101', +ver.version >= 103 && app.includes("APP_VERSION = '"+ver.version+"'") &&
  sw.includes('cache-v'+ver.version) && index.includes('app.js?v='+ver.version));

// Compressed synthetic gaana: kick halka, hat tez — purana 1.7x RMS
// threshold kick miss karke offbeat pakadta tha.
function song(bpm, dur = 30, kickAmp = 0.10) {
  const sr = 8000, d = new Float32Array(dur * sr), per = 60 / bpm;
  for (let i = 0; i < d.length; i++) {
    const tt = i / sr, ph = tt % per;
    let v = 0.16 * Math.sin(2 * Math.PI * 220 * tt) + 0.08 * Math.sin(2 * Math.PI * 440 * tt);
    if (ph < 0.09) v += kickAmp * Math.exp(-ph * 35) * Math.sin(2 * Math.PI * 90 * tt);
    if (Math.abs(ph - per / 2) < 0.04)
      v += 0.18 * Math.exp(-Math.abs(ph - per / 2) * 50) * Math.sin(2 * Math.PI * 6000 * tt);
    d[i] = Math.max(-0.95, Math.min(0.95, v));
  }
  return { d, sr };
}
const s120 = song(120), tr120 = J.detectBeats([s120.d, s120.d], s120.sr, 0, 30);
t('compressed 120 BPM detected', Math.abs(tr120.bpm - 120) <= 2 && tr120.confidence >= 0.5);
t('grid kick phase par (offbeat nahi)', tr120.beats.length > 40 &&
  tr120.beats.slice(0, 6).every(b => Math.min(b % 0.5, 0.5 - (b % 0.5)) <= 0.06));
const s80 = song(80), tr80 = J.detectBeats([s80.d], s80.sr, 0, 30);
t('80 BPM detected', Math.abs(tr80.bpm - 80) <= 3 && tr80.beats.length > 25);
// Soft gaana: beat invent nahi hoga.
const sr = 8000, soft = new Float32Array(30 * sr);
for (let i = 0; i < soft.length; i++) soft[i] = 0.12 * Math.sin(2 * Math.PI * 220 * i / sr);
const trSoft = J.detectBeats([soft], sr, 0, 30);
t('soft gaane par fake beat nahi', trSoft.beats.length === 0 && trSoft.confidence <= 0.3);

function wordsAt(starts) {
  const out = [];
  starts.forEach((st, li) => { for (let k = 0; k < 4; k++)
    out.push({ w: 'w' + li + '_' + k, start: st + k * 0.3, end: st + k * 0.3 + 0.25, line: li }); });
  return out;
}
function beatCat(words, events) {
  const au = J.analyzeAudioSamples([s120.d, s120.d], s120.sr, 0, 30);
  const r = J.judge({ duration: 30, fps: 30, width: 1920, height: 1080, words,
    timingSource: 'synced', audio: au, audioRequired: true,
    frames: [0.5, 7.5, 15, 22.5, 29].map((tt, i) => ({ t: tt, mean: .35, std: .22, sat: .3, clipHi: .01, clipLo: .05, black: false, hash: 1000 + i })),
    text: { expected: words.length, rendered: words.length, uncertain: 0, garbled: 0 },
    layout: { longLines: 0, overflowLines: 0, minFontPx: 40 },
    editing: { preset: 'trend', moodMatch: true, effectsCount: 3, emojiOn: false, beatEvents: events },
    exportInfo: { preflight: { encoderVideo: true, encoderAudio: true,
      audioBuffer: { present: true, duration: 60, sampleRate: 48000, channels: 2, clipStart: 0, clipDuration: 30 },
      width: 1920, height: 1080, duration: 30, fps: 30 } } });
  return r.categories.find(c => c.key === 'beat');
}
const lineStarts = [0.5, 2.5, 4.5, 6.5, 8.5, 10.5, 12.5, 14.5];
const aligned = beatCat(wordsAt(lineStarts), tr120.beats);
t('aligned visual+lyric beat high', aligned.score >= 12.5);
const offEvents = tr120.beats.map(b => b + 0.17); // beat/hat subdivision ke beech = asal misalign
const offbeat = beatCat(wordsAt(lineStarts.map(x => x + 0.17)), offEvents);
t('offbeat events/lyrics par score sach me kam', offbeat.score < aligned.score - 3 && offbeat.score < 11);
const noEvents = beatCat(wordsAt(lineStarts), []);
t('visual events na hon toh points free nahi', noEvents.score < aligned.score);
// Syncopation: line 0.18s pehle shuru — binary zero nahi, partial credit.
const syncopated = beatCat(wordsAt(lineStarts.map(x => x - 0.12)), tr120.beats);
t('syncopation partial credit', syncopated.score > offbeat.score && syncopated.score < aligned.score + 0.01);
t('evidence me formula/confidence', /confidence/.test(aligned.evidence) && /visual7/.test(aligned.evidence));

// Typing burst beat snap: word 1.00, beat 1.06 -> burst 1.06 se,
// lyric timestamp waisa hi, word window ke andar pura.
const project = { lines: [{ chunks: [{ text: 'dil', w: 0, t0: 1.0, t1: 1.4 }] }] };
Core.attachTypingSchedule(project, [{ w: 'dil', start: 1.0, end: 1.4, line: 0 }], [1.06]);
const ct = project.lines[0].chunks[0].ct;
t('typing burst beat par snap (<=80ms)', ct && Math.abs(ct[0] - 1.06) < 0.001 && ct[ct.length - 1] <= 1.4);
const project2 = { lines: [{ chunks: [{ text: 'dil', w: 0, t0: 1.0, t1: 1.4 }] }] };
Core.attachTypingSchedule(project2, [{ w: 'dil', start: 1.0, end: 1.4, line: 0 }], [1.3]);
t('door beat par typing delay nahi', Math.abs(project2.lines[0].chunks[0].ct[0] - 1.0) < 0.001);

t('app audio beats project+judge me', app.includes('beatTrackForClip') &&
  app.includes('mp.project.beats = beatTrack.beats') && app.includes('beatEvents:'));
t('keys untouched', !read('quality-judge.js').includes('lcv_api_keys'));
console.log(`v101_check ${pass}/${pass + fail} PASS`);
console.log('evidence aligned', aligned.score, 'offbeat', offbeat.score,
  'syncopated', syncopated.score, 'noEvents', noEvents.score,
  'bpm120', tr120.bpm, 'conf', tr120.confidence);
process.exit(fail ? 1 : 0);
