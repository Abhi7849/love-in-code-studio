/* v94 Music Sync regression: identity, per-track offset, trim/seek,
   stale async guard, wide onset estimate, judge hang guards (static). */
'use strict';
const fs = require('fs');
const path = require('path');
const MS = require('../music-sync.js');
const Core = require('../lcv-core.js');
let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; } else { fail++; console.log('FAIL', name); }
}
const words = (starts) => starts.map((s, i) => ({ w: 'w' + i, start: s, end: s + 0.4, line: i }));

/* identity */
let v = MS.verifyIdentity(
  { trackName: 'Perfect', artistName: 'Ed Sheeran', duration: 263 },
  { trackName: 'Perfect', artistName: 'Ed Sheeran', duration: 264 });
ok('same song accept', v.verdict === 'accept' && v.confidence >= 85);
v = MS.verifyIdentity(
  { trackName: 'Perfect', artistName: 'Ed Sheeran', duration: 263 },
  { trackName: 'Tum Hi Ho', artistName: 'Arijit Singh', duration: 262 });
ok('wrong song reject', v.verdict === 'reject');
v = MS.verifyIdentity(
  { trackName: 'Perfect', artistName: 'Ed Sheeran', duration: 263 },
  { trackName: 'Perfect', artistName: 'Some Other Singer', duration: 200 });
ok('same title diff artist reject', v.verdict === 'reject');
v = MS.verifyIdentity(
  { trackName: 'Kesariya', artistName: 'Arijit Singh', duration: 268 },
  { trackName: 'Kesariya Remix', artistName: 'Arijit Singh', duration: 210 });
ok('original vs remix warn (not silent accept)', v.verdict === 'warn');
v = MS.verifyIdentity(
  { trackName: 'Kesariya Remix', artistName: 'Arijit Singh' },
  { trackName: 'Kesariya (Remix)', artistName: 'Arijit Singh' });
ok('remix vs remix accept', v.verdict === 'accept');
ok('version detect', MS.versionOf('Song Slowed Reverb') === 'slowed+reverb' &&
  MS.versionOf('Song') === 'original');
ok('language hindi roman', MS.languageGuess('mera dil hai tum hi ho') === 'hindi-roman');
ok('identity key id wins', MS.identityKey({ id: 'abc', trackName: 'X' }) === 'id:abc');

/* fixed global delay gone, per-track offset */
ok('no fixed LYRIC_DELAY', Core.LYRIC_DELAY === 0 && Core.LYRIC_LEAD === 0);
let store = {};
store = MS.setTrackOffset(store, 'perfect|ed sheeran|original', 1);
ok('per-track +1 stored', MS.getTrackOffset(store, 'perfect|ed sheeran|original') === 1);
ok('other track unaffected', MS.getTrackOffset(store, 'tum hi ho|arijit singh|original') === 0);
store = MS.setTrackOffset(store, 'perfect|ed sheeran|original', 0);
ok('reset removes', MS.getTrackOffset(store, 'perfect|ed sheeran|original') === 0);
ok('offset clamp 15', MS.clampOffset(99) === 15 && MS.clampOffset(-99) === -15);
ok('store parse junk safe', Object.keys(MS.parseOffsetStore('{bad json')).length === 0);

/* 1s ahead / 1s behind / 11s behind correction */
let w = words([2, 4, 6]);
ok('lyrics 1s ahead -> +1 delay', MS.applyOffset(w, 1, 30)[0].start === 3);
ok('lyrics 1s behind -> -1', MS.applyOffset(w, -1, 30)[0].start === 1);
ok('lyrics 11s behind -> -11 clamp safe',
  MS.applyOffset(words([12, 14]), -11, 30)[0].start === 1);
ok('offset monotonic + clip clamp', (() => {
  const o = MS.applyOffset(words([28, 29.5]), 5, 30);
  return o[0].start <= o[1].start && o[1].end <= 30;
})());
ok('original words not mutated', w[0].start === 2);

/* trimmed segment accounting */
const full = words([10, 40, 45, 80]);
const trimmed = MS.trimWords(full, 38, 30);
ok('trim rebases to clip', trimmed.length === 2 && trimmed[0].start === 2 && trimmed[1].start === 7);
ok('trim partial line kept', MS.trimWords([{ w: 'a', start: 37.8, end: 38.6 }], 38, 30)[0].start === 0);

/* seek fwd/back, pause/resume, slow/fast: active from currentTime */
const sched = words([0, 2, 4, 6, 8]);
ok('seek forward', MS.playbackState(sched, { currentTime: 45, clipStart: 38, playing: true }).index === 3);
ok('seek backward', MS.playbackState(sched, { currentTime: 40, clipStart: 38, playing: true }).index === 1);
ok('pause holds word', MS.playbackState(sched, { currentTime: 42.5, clipStart: 38, playing: false }).word === 'w2');
ok('resume same word no dup/skip',
  MS.playbackState(sched, { currentTime: 42.5, clipStart: 38, playing: true }).index === 2);
ok('slow playback t', MS.activeAt(sched, 1.9).index === 0);
ok('fast playback t', MS.activeAt(sched, 8.1).index === 4);

/* switch song while loading: stale async ignored */
const guard = MS.createGuard();
const g1 = guard.next();
const g2 = guard.next(); // dusra gaana select
ok('stale lyrics ignored', !guard.isCurrent(g1) && guard.isCurrent(g2));

/* wide onset estimate: 11s intro difference */
function onsetEnv(lineTimes, dur, hop) {
  const env = new Float32Array(Math.ceil(dur / hop));
  lineTimes.forEach((t) => { const i = Math.round(t / hop); if (env[i] != null) env[i] = 1; });
  return env;
}
const lines = [20, 25, 30, 35, 40, 45].map((t) => ({ t, text: 'line' }));
// asal audio me lines 11s baad hain (LRC dusri release, chhota intro)
let est = MS.estimateOffsetWide(lines, onsetEnv(lines.map((l) => l.t + 11), 80, 0.05), 0.05);
ok('11s behind estimated', Math.abs(est.offset - 11) <= 0.3 && est.confidence > 0);
est = MS.estimateOffsetWide(lines, onsetEnv(lines.map((l) => l.t - 1), 80, 0.05), 0.05);
ok('1s ahead estimated', Math.abs(est.offset + 1) <= 0.3);
est = MS.estimateOffsetWide(lines, onsetEnv(lines.map((l) => l.t), 80, 0.05), 0.05);
ok('already synced -> 0', est.offset === 0);
est = MS.estimateOffsetWide(lines, new Float32Array(1600), 0.05);
ok('silent onset -> 0 no fake', est.offset === 0);

/* energy alignment estimate */
const win = [];
for (let i = 0; i < 120; i++) win.push({ t: i * 0.25, rms: i >= 40 ? 0.2 : 0.001 });
const ea = MS.energyAlignment(words([2, 3, 4]), win, 0.25);
ok('energy suggests shift out of silence', ea.suggestedOffset > 0 && ea.quietRatio === 1);

/* preview vs export same schedule: ek hi applyOffset dono jagah (app wiring) */
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
ok('app per-track offset in buildProjectFor', /syncManualOffset\(\)/.test(app) &&
  /LCVMusicSync\.applyOffset\(rel, manualOff, S\.len\)/.test(app));
ok('app no fixed delay call', !/applyLyricLead\(rel, S\.len\)/.test(app));
ok('identity verify wired in setLyrics', /verifyIdentity\(selected/.test(app) &&
  /verdict === 'reject'/.test(app));
ok('stale guards added', (app.match(/isCurrentSong\(gen0\)/g) || []).length >= 2);
ok('wide onset wired', /estimateOffsetWide\(lines, oe\.env, oe\.hop\)/.test(app));
ok('calibration UI wired', /adjustSyncOffset/.test(app) && /lcv_sync_offsets_v1/.test(app));
ok('keys storage untouched by sync', !/lcv_sync_offsets_v1[\s\S]{0,80}lcv_api_keys/.test(app));

/* judge hang guards */
ok('judge frame deadline', /deadline = Date\.now\(\) \+ 6000/.test(app) &&
  /drawStage/.test(app));
ok('judge probe deadline', /probeDeadline = Date\.now\(\) \+ 5000/.test(app));
ok('judge reentrancy + overall timeout', /S\.judgeRunning/.test(app) &&
  /JUDGE_MS = 8000/.test(app) && /withDeadline\(inner, JUDGE_MS/.test(app));
ok('judge expbox reset', /if \(!S\.exporting && \$\('expbox'\)\) \$\('expbox'\)\.hidden = true/.test(app));

/* diagnostics honesty */
const d = MS.diagnostics({ title: 'Perfect', artist: 'Ed Sheeran',
  identity: { confidence: 92, verdict: 'accept', reasons: ['title match 100%'] },
  lyricsSource: 'LRCLIB', timingSource: 'synced', clipStart: 40, clipLen: 30,
  autoOffset: 0.5, manualOffset: 1, firstWordAt: 1.2 });
ok('diagnostics total offset', d.totalOffset === 1.5 && /line-level/.test(d.text) &&
  /fake 100% nahi/.test(d.text));
ok('timing kinds honest', MS.timingKind('synced') === 'line-level+interpolated-words' &&
  MS.timingKind('even') === 'estimated-unverified' && MS.timingKind('asr') === 'estimated-unverified');

console.log(`music_sync_check: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
