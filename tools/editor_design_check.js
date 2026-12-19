/* v97 Judge hang + premium design + mini editor regression.
   node tools/editor_design_check.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const J = require(path.join(root, 'quality-judge.js'));
let pass = 0, fail = 0;
function t(name, cond) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.js'), index = read('index.html'), css = read('studio.css'),
  sw = read('sw.js'), exp = read('exporter.js'), ver = JSON.parse(read('version.json'));

(async () => {
  // Judge hard deadline: latka promise fallback de, jaldi wala asal de
  const t0 = Date.now();
  const hung = await J.withDeadline(new Promise(() => {}), 120, '__timeout__');
  t('judge deadline hung fallback', hung === '__timeout__' && Date.now() - t0 < 1500);
  t('judge deadline fast real', await J.withDeadline(Promise.resolve(42), 1000, -1) === 42);
  const tr = J.timeoutReport({ total: 84, categories: [], critical: [] }, 'pre-export', 8000);
  t('timeout report honest', tr.timeout && tr.total === null && tr.previousTotal === 84 && !tr.canDownload &&
    /timeout/.test(tr.decision) && /pass claim nahi/.test(tr.problems[0].what));
  t('timeout report no prev', J.timeoutReport(null, 'pre-export', 8000).total === null);

  // Judge hang wiring: snapshot band, generation guard, toast clear
  t('judge scaled DOM sampling', /LCVExport\.drawStage/.test(app.split('judgeSampleStageFrames')[1].split('judgeProbeExport')[0]));
  t('judge hard 8s deadline', /JUDGE_MS = 8000/.test(app) && /withDeadline\(inner, JUDGE_MS/.test(app));
  t('judge orphan guard', /gen !== S\.judgeGen/.test(app) && /S\.judgeGen\+\+/.test(app));
  t('toast always clears capped', /function clearToast/.test(app) && /Math\.min\(6000/.test(app));
  t('rerun toast replaced', /Judge dobara check/.test(app) && /clearToast\(\)/.test(app));

  // Design guards
  t('colors v120 tokens 0b0e14/10141d', /--bg:#0b0e14/.test(css) && /--panel:#10141d/.test(css));
  t('preview bada layout', /grid-template-columns:minmax\(330px,440px\) minmax\(0,1fr\)/.test(css));
  t('toast corner no-cover', /#toast\{left:auto;right:16px/.test(css) && /pointer-events:none/.test(css.split('#toast{left:auto')[1] || ''));
  t('mobile studio first no overflow', /@media\(max-width:900px\)[\s\S]*\.studio\{order:-1/.test(css) && /overflow-x:hidden/.test(css));
  t('reduced motion', /prefers-reduced-motion:reduce/.test(css));
  t('focus visible', /:focus-visible\{outline:2px solid var\(--neon\)/.test(css));
  t('template cards visual', /templates-grid/.test(index) && /templates-grid \.btn:nth-child/.test(css));
  t('hero compact connected', /\.hero\.hero-simple\{background:none;border:0;box-shadow:none;border-radius:0;\s*padding:34px 2px 20px/.test(css));

  // Editor wiring real
  for (const id of ['edtimeline','edruler','edwave','edlyrics','edplayhead','edundo','edredo',
    'edfull','edspeed','edvolume','edmute','edfadein','edfadeout','edoverlay','edoverlaypos'])
    t('editor id ' + id, index.includes('id="' + id + '"'));
  t('timeline trim handles', /data-trim="left"/.test(index) && /data-trim="right"/.test(index) && /waveSync\(start, len\)/.test(app));
  t('timeline seek+keys', /seekTo\(e\.clientX\)/.test(app) && /ArrowLeft/.test(app));
  t('undo redo stack', /editorUndoFn/.test(app) && /editorRedoFn/.test(app) && /editorPushHistory/.test(app));
  t('volume mute fade export', /editorState\.muted \? 0 : editorState\.volume/.test(app) &&
    /fadeIn: editorState\.fadeIn/.test(app) && /prepareAudio\(opts\.audioBuffer/.test(exp) && /opts\.fadeIn, opts\.fadeOut/.test(exp));
  t('exporter gain0 mute real', /gainAmt == null \? 1 : Math\.max\(0, gainAmt\)/.test(exp));
  t('overlay preview+export same DOM', /editorState\.overlayText/.test(app) && /updateOverlay\(t\)/.test(app));
  t('preview speed clock', /aud\.playbackRate = editorState\.speed/.test(app));
  t('fullscreen real', /requestFullscreen/.test(app));

  // Preserve + version
  t('version 99', +ver.version >= 99 && app.includes("APP_VERSION = '"+ver.version+"'") && new RegExp('cache-v'+ver.version).test(sw));
  t('index v99 refs', (index.match(new RegExp('\\?v='+ver.version,'g')) || []).length >= 15 && !/\?v=94/.test(index));
  t('keys store untouched name', /lcv_api_keys_v1/.test(app));
  t('desktop default preserved', /data-layout="desktop"/.test(index));
  t('bubble off default preserved', /Bubble emoji: Off/.test(index));

  console.log(`editor_design_check: ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
})();
