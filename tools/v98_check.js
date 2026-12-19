/* v98: bada preview, patla dark scrollbar, improvement card, projected preflight */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const J = require(path.join(root, 'quality-judge.js'));
let pass = 0, fail = 0;
const t = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const index = read('index.html'), css = read('studio.css'), app = read('app.js'),
  sw = read('sw.js'), ver = JSON.parse(read('version.json'));
const v98 = css.slice(css.indexOf('v98 bada clear preview'));

t('version 99', +ver.version >= 103 && app.includes("APP_VERSION = '"+ver.version+"'") && sw.includes('cache-v'+ver.version));
t('assets ?v='+ver.version, (index.match(new RegExp('\\?v='+ver.version,'g')) || []).length >= 10 && !index.includes('?v=97'));
t('badge v102', index.includes('>v'+ver.version+'<'));
// preview dominant: v98 block me shrink calc nahi, width 100%
t('preview full width dominant', /\.phone\.desktop\{width:100%;max-width:none;min-width:0/.test(v98));
t('v98 no shrink calc', !v98.includes('100dvh - 560px') && !v98.includes('100dvh - 520px'));
t('preview pvwrap full', v98.includes('#pvwrap{width:100%}'));
// patla dark scrollbar right
t('right thin scrollbar 5px dark', v98.includes('.studio::-webkit-scrollbar{display:block;width:5px}') &&
  v98.includes('.studio::-webkit-scrollbar-thumb{background:#343949'));
t('right scrollbar-color dark thin', v98.includes('scrollbar-width:thin;scrollbar-color:#343949 transparent'));
t('right overflow-y auto', /\.studio\{overflow-y:auto/.test(v98));
// rating visible
t('rating panel visible no clip', v98.includes('#judgereport{display:block;min-height:74px;max-height:none;}') && v98.includes('overflow:visible'));
t('judge after make', index.indexOf('id="make"') < index.indexOf('id="judgereport"'));
// improvement card wiring
t('improvement card css', v98.includes('.judge-improve{') && v98.includes('.judge-auto-fix{'));
t('improvement card render', app.includes('judge-improve') && app.includes('improvement option (92+ chahiye)'));
t('weaknesses shown', app.includes('Kamzoriyan: ') && app.includes('r.improvement.weaknesses'));
t('safe auto-fix button', app.includes("b.dataset.judgeAction = 'auto-improve'") && app.includes('Safe auto-fix lagao (same gaana)'));
t('auto-improve handler same-song repair', app.includes("action === 'auto-improve'") && app.includes('judgeAutoRepair(S.judgeReport)'));
t('original to final display', app.includes('original ') && app.includes('→ final ') && app.includes('S.judgeOriginalScore'));
t('preflight collector measured', app.includes('judgePreflight') && app.includes('LCVExport.capabilities') &&
  app.includes('S.buf.duration') && app.includes('numberOfChannels'));
t('keys untouched', !app.includes("localStorage.removeItem('lcv_api_keys_v1')"));

// ---- judge logic: projected preflight ----
function goodInput() {
  const words = []; for (let i = 0; i < 40; i++) words.push({ w: 'word' + i, start: i * 0.7, end: i * 0.7 + 0.5 });
  const frames = [3, 10, 16, 22, 27].map((tt, i) => ({ t: tt, mean: 0.35 + i * 0.01, std: 0.22, sat: 0.3, black: false, hash: 1000 + i * 77 }));
  return { phase: 'pre-export', duration: 30, fps: 30, width: 1920, height: 1080, words,
    timingSource: 'synced', lyricsValidation:{status:'VERIFIED',verified:true,hardCap:100,confidence:95,issues:[],evidence:'synthetic fixture'},finalValidation:{ok:true,status:'FINAL_VALIDATED',inspected:true},
    audio: { present: true, duration: 30, rms: 0.18, peak: 0.85, clipRatio: 0, windows: Array.from({ length: 120 }, (_, i) => ({ t: i * 0.25, rms: 0.18, peak: 0.85 })), silenceRanges: [], clipRanges: [] },
    frames, text: { expected: 40, rendered: 40, uncertain: 0, garbled: 0 },
    layout: { longLines: 0, overflowLines: 0, minFontPx: 40 }, editing: { preset:'trend', moodMatch:true, effectsCount:3, emojiOn:false, beatEvents: words.map(w=>({t:w.start})) },
    exportInfo: { preflight: { encoderVideo: true, encoderAudio: true,
      audioBuffer: { present: true, duration: 200, sampleRate: 48000, channels: 2, clipStart: 40, clipDuration: 30 },
      width: 1920, height: 1080, duration: 30, fps: 30 } } };
}
let r = J.judge(goodInput());
const expCat = r.categories.find(c => c.key === 'rendering');
t('preflight rendering reserved final point', expCat.score < 5 && expCat.score >= 4 && expCat.inspected && expCat.preflight && !expCat.finalFile);
t('preflight evidence measured values', /H\.264/.test(expCat.evidence) && /48000Hz/.test(expCat.evidence) && /1920x1080/.test(expCat.evidence));
t('projected total can exceed 84', r.total > 84 && r.projected && !r.finalFileVerified);
t('projected 92+ not READY not approved', r.total >= 92 ? (!r.canDownload && !r.qualityApproved && r.gateState === 'NOT FULLY VERIFIED' && /final file/.test(r.decision)) : true);
t('projected no override pre-export', !r.overrideAllowed);
// unmeasured preflight earns nothing extra
let inp = goodInput();
inp.exportInfo.preflight = { encoderVideo: null, encoderAudio: null, audioBuffer: null, width: null, height: null, duration: null, fps: null };
r = J.judge(inp);
t('unmeasured preflight no points cap', r.categories.find(c => c.key === 'rendering').score <= 2.5 && r.total <= 84);
// encoder unsupported critical
inp = goodInput(); inp.exportInfo.preflight.encoderVideo = false;
r = J.judge(inp);
t('no video encoder critical block', r.critical.some(p => p.category === 'export') && !r.canDownload && r.gateState === 'BLOCKED');
// audio buffer missing critical
inp = goodInput(); inp.exportInfo.preflight.audioBuffer = { present: false, duration: 0, sampleRate: 0, channels: 0, clipStart: 0, clipDuration: 30 };
r = J.judge(inp);
t('no audio buffer critical', r.critical.some(p => p.category === 'export' && /audio buffer/.test(p.what)));
// short buffer deducts
inp = goodInput(); inp.exportInfo.preflight.audioBuffer.duration = 50; // clip 40+30=70 chahiye
r = J.judge(inp);
t('short audio buffer deduct', r.categories.find(c => c.key === 'rendering').score < 4.5 &&
  r.problems.some(p => /cover nahi/.test(p.what)));
// dimensions mismatch deducts
inp = goodInput(); inp.exportInfo.preflight.width = 1280;
r = J.judge(inp);
t('dimension mismatch deduct', r.categories.find(c => c.key === 'rendering').score < 4.5);
// below-92 improvement data
inp = goodInput(); inp.timingSource = 'even'; inp.audio.peak = 1.12; inp.audio.clipRatio = 0.02;
inp.audio.clipRanges = [{ from: 0, to: 0.25 }];
r = J.judge(inp);
t('below92 improvement needed+weaknesses', r.total < 92 && r.improvement.needed &&
  r.improvement.weaknesses.length >= 1 && r.improvement.weaknesses.some(w => w.category === 'lyrics'));
t('improvement safe actions gain-down', r.improvement.safeActions.some(a => a.action === 'gain-down' && a.agent === 'Music Agent'));
// final file still earns full + READY
inp = goodInput(); inp.phase = 'post-export';
inp.exportInfo = { blobSize: 3 * 1048576, type: 'video/mp4',
  mp4: { ok: true, hasFtyp: true, hasMoov: true, hasMdat: true, duration: 30, errors: [],
    video: { handler: 'vide', width: 1920, height: 1080, duration: 30, samples: 900, fps: 30 },
    audio: { handler: 'soun', duration: 30 } },
  probe: { playable: true, duration: 30, videoWidth: 1920, videoHeight: 1080 } };
r = J.judge(inp);
t('final file 92+ READY approved', r.finalFileVerified && !r.projected && r.total >= 92 &&
  r.canDownload && r.qualityApproved && r.gateState === 'READY FOR EXPORT');
t('final rendering full points possible', r.categories.find(c => c.key === 'rendering').score === 5);

// Music Sync right column: timeline ke neeche, editor se pehle
t('music sync right after timeline before editor',
  index.indexOf('id="edtimeline"') < index.indexOf('id="ssync"') &&
  index.indexOf('id="ssync"') < index.indexOf('editor-box') &&
  index.indexOf('<aside class="studio">') < index.indexOf('id="ssync"'));
t('music sync ids preserved', ['syncearly5','syncearly1','syncoffsetval','synclate1','synclate5','syncreset','syncdiag'].every(id => index.includes('id="' + id + '"')));
t('music sync box css', css.includes('.music-sync-box{'));
// Judge auto-run video ready hote hi
t('auto judge scheduled on rebuild', app.includes('scheduleAutoJudge(); // v99 video bante hi Judge auto'));
t('auto judge conditions song lyrics audio', app.includes("!S.project || !S.buf || !$('lyrics').value.trim()"));
t('auto judge debounce+signature guard', app.includes('autoJudgeTimer') && app.includes('judgeAutoSig') && app.includes('900'));
t('auto judge below92 same-song repair loop', app.includes('judgeAutoRepair(report)') && app.includes('report.total < 92'));
t('rating padding no left clip', css.includes('#judgereport{box-sizing:border-box;margin-left:0;margin-right:0;padding:14px 16px'));
console.log('v98_check: ' + pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
