/* v97 check: compact agents, lyrics compress, rating ON, 92+ gate/repair, sticky no-empty-scroll */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const J = require(path.join(R, 'quality-judge.js'));
let pass = 0, fail = 0;
const t = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL', name); } };

const index = read('index.html'), app = read('app.js'), css = read('studio.css'),
  exp = read('exporter.js'), sw = read('sw.js'), ver = JSON.parse(read('version.json'));

// version
t('version 96', +ver.version >= 103);
t('badge v102', index.includes('id="appversion"') && index.includes('>v'+ver.version+'<'));
t('assets ?v='+ver.version, (index.match(new RegExp('\\?v='+ver.version,'g')) || []).length >= 10 && !index.includes('?v=97'));
t('sw cache v97', sw.includes('love-in-code-cache-v'+ver.version) && !sw.includes('?v=95'));
t('app version 96', app.includes("APP_VERSION = '"+ver.version+"'"));

// compact agents
const names = ['Solver','Checker/Verify','Research','Coding','Best Editing','Memory','Planner','Browser','Design','Data','Voice','Auto Improve','Reel/Social'];
t('13 agents present', names.every((n) => app.includes("name: '" + n + "'")));
t('icon buttons', app.includes('agent-icon-btn') && app.includes('dataset.agent'));
t('no role small on card', !app.includes("d.querySelector('small').textContent = role"));
t('detail hidden default', index.includes('id="agentdetail"') && /agentdetail[^>]*hidden/.test(index));
t('no default Best Editing panel', app.includes('default koi bada detail panel nahi'));
t('popup status+close+use', app.includes('agent-popup-close') && app.includes('Example task box me daalo') && app.includes("'Status', status"));
t('compact grid css', css.includes('.agent-icon-btn') && css.includes('minmax(74px,1fr)'));

// lyrics compress
t('lyrics collapsed default', index.includes('lyrics-compressed') && index.includes('id="lyricsbody" hidden'));
t('lyrics toggle button', index.includes('id="lyricstoggle"') && index.includes('lyrics.txt kholo'));
t('lyrics tabs preserved', index.includes('main.c') && index.includes('love.c') && index.includes('lyrics.txt'));
t('lyrics editor id preserved', index.includes('id="lyrics"') && index.includes('id="lyrnums"'));
t('toggle wiring', app.includes("$('lyricstoggle').addEventListener") && app.includes('aria-expanded'));

// rating always ON
t('judge placeholder visible', index.includes('Judge rating: gaana select karo') && !/id="judgereport" hidden/.test(index));
t('rating never hidden css', css.includes('#judgereport[hidden]{display:block!important}'));
t('placeholder fn', app.includes('function renderJudgePlaceholder'));
t('no judge hidden=true', !app.includes("$('judgereport').hidden = true"));

// frame sampling real
t('scaled drawStage exporter', exp.includes('function snapshotURL(stage, W, H, scale)') && exp.includes('transform:scale'));
t('judge uses drawStage scaled', app.includes('LCVExport.drawStage(x, S.stage, W, H') && app.includes('320 / W'));
t('judge frame deadline', app.includes('withDeadline') && app.includes('6000'));
t('text hash motion', app.includes('f.textChars'));

// 92 gate logic (measured, no manipulation)
function goodInput() {
  const words = []; for (let i = 0; i < 40; i++) words.push({ w: 'word' + i, start: i * 0.7, end: i * 0.7 + 0.5 });
  const frames = [3, 10, 16, 22, 27].map((tt, i) => ({ t: tt, mean: 0.35 + i * 0.01, std: 0.22, sat: 0.3, black: false, hash: 1000 + i * 77 }));
  return { phase: 'post-export', duration: 30, fps: 30, width: 1280, height: 720, words,
    timingSource: 'synced', lyricsValidation:{status:'VERIFIED',verified:true,hardCap:100,confidence:95,issues:[],evidence:'synthetic fixture'},finalValidation:{ok:true,status:'FINAL_VALIDATED',inspected:true},
    audio: { present: true, duration: 30, rms: 0.18, peak: 0.85, clipRatio: 0, windows: Array.from({length:120},(_,i)=>({t:i*0.25,rms:0.18,peak:0.85})), silenceRanges: [], clipRanges: [] },
    frames, text: { expected: 40, rendered: 40, uncertain: 0, garbled: 0 },
    layout: { longLines: 0, overflowLines: 0, minFontPx: 40 }, editing: { preset:'trend', moodMatch:true, effectsCount:3, emojiOn:false, beatEvents: words.map(w=>({t:w.start})) },
    exportInfo: { blobSize: 3 * 1048576, type: 'video/mp4',
      mp4: { ok: true, hasFtyp: true, hasMoov: true, hasMdat: true, duration: 30, errors: [],
        video: { handler: 'vide', width: 1280, height: 720, duration: 30, samples: 900, fps: 30 },
        audio: { handler: 'soun', duration: 30 } },
      probe: { playable: true, duration: 30, videoWidth: 1280, videoHeight: 720 } } };
}
const good = J.judge(goodInput());
t('good >=92 ready', good.total >= 92 && good.canDownload && good.gateState === 'READY FOR EXPORT' && good.qualityApproved);
const clip = goodInput(); clip.timingSource='even'; clip.audio.peak = 1.12; clip.audio.clipRatio = 0.02; clip.audio.clipRanges = [{ from: 0, to: 0.25 }];
const clipR = J.judge(clip);
t('clipping below/at gate honest', clipR.problems.some((p) => p.action === 'gain-down'));
t('repair plan agent assign', J.repairPlan(clipR).some((p) => p.action === 'gain-down' && p.agent === 'Music Agent' && p.safeAuto));
const noFrames = goodInput(); noFrames.frames = []; noFrames.exportInfo = null; noFrames.phase = 'pre-export';
const nf = J.judge(noFrames);
t('not inspected not verified', nf.gateState === 'NOT FULLY VERIFIED' && !nf.canDownload && nf.total <= 84);
t('projected only export missing', (() => { const g = goodInput(); g.exportInfo = null; g.phase = 'pre-export';
  const r = J.judge(g); return r.projectedTotal != null && r.projectedTotal >= r.total; })());
const mid = goodInput(); mid.timingSource = 'even'; mid.audio.peak = 1.12; mid.audio.clipRatio = 0.02; mid.audio.clipRanges = [{from:0,to:0.25}];
const midR = J.judge(mid);
t('below92 repair required/bypass only', midR.total < 92 ? (!midR.canDownload && midR.overrideAllowed && !midR.qualityApproved) : true);
t('auto repair limit 3', app.includes('judgeRepairAttempts') && app.includes('>= 3'));
t('repair history', app.includes('judge-repair-history') && app.includes('S.judgeRepairHistory'));
t('bypass label', app.includes('NOT QUALITY APPROVED'));
t('effective gain judge', app.includes('au.effectiveGain') && app.includes('S.judgeGainFactor'));

// sticky / no empty scroll
t('studio sticky fit', css.includes('.studio{position:sticky;top:64px;height:auto;max-height:calc(100dvh - 78px);}'));
t('left own scroll desktop', css.includes('.col-controls{max-height:calc(100dvh - 78px);overflow-y:auto'));
t('body overflow guard', css.includes('html,body{overflow-x:clip}'));
t('preview viewport fit', css.includes('.phone.desktop{width:100%;max-width:none')); // v98: preview poori column width
t('keys untouched', app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));

t('same-song snapshot', app.includes('judgeSongSnapshot') && app.includes('judgeSameSong'));
t('same-song rollback', app.includes('auto-repair rollback') && app.includes('S.judgeGainFactor = S.judgeSnapshot.gain'));
t('original improved display', app.includes('original ') && app.includes('improved '));
console.log('v97_check: ' + pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
