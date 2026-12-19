// v115 check — mobile/responsive + Judge safe auto-fix (measured gain,
// priority/conflict/supersede, worse rollback, phase guard).
const fs = require('fs'), path = require('path'); const R = path.join(__dirname, '..');
const rd = n => fs.readFileSync(path.join(R, n), 'utf8');
let pass = 0, fail = 0; const t = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const ver = JSON.parse(rd('version.json')), app = rd('app.js'), index = rd('index.html'),
  sw = rd('sw.js'), css = rd('studio.css'), judgeSrc = rd('quality-judge.js');
const J = require(path.join(R, 'quality-judge.js'));

t('version 115', +ver.version >= 116 && app.includes("APP_VERSION = '"+ver.version+"'") &&
  index.includes('app.js?v='+ver.version) && index.includes('studio.css?v='+ver.version) &&
  sw.includes('cache-v'+ver.version) && sw.includes("\'studio.css?v="+ver.version+"\'") && !index.includes('?v=115'));
t('keys preserve', app.includes('lcv_api_keys_v1') &&
  !app.includes("localStorage.removeItem('lcv_api_keys_v1')"));
t('bubble Off default', index.includes('Bubble emoji: Off'));
t('desktop default untouched by v115 css',
  css.indexOf('v115 mobile') > css.indexOf('@media(min-width:901px)') &&
  !/\.phone\.desktop\{width:min/.test(css.slice(css.indexOf('v115 mobile'))));

// --- mobile css ---
const m = css.slice(css.indexOf('v115 mobile'));
t('mobile touch 44 specificity winners',
  m.includes('.music-sync-box .btn,.lyrics-toggle,.agent-popup-close') &&
  m.includes('#judgereport .judge-actions .btn,.judge-auto-fix,.transport #play') &&
  m.includes('.icon-btn{width:44px;height:44px}'));
t('ios input zoom band', m.includes('input,select,textarea{font-size:16px}'));
t('range thumb bada', m.includes('input[type=range]{height:44px}') &&
  m.includes('::-webkit-slider-thumb{width:26px;height:26px'));
t('trim handle touch', m.includes('.edtrim{width:26px}'));
t('safe-area left/right', m.includes('env(safe-area-inset-left)') &&
  m.includes('env(safe-area-inset-right)'));
t('phone preview viewport fit', m.includes('.phone:not(.desktop){width:min(100%,calc((100dvh - 150px)*9/16))'));
t('landscape compact', m.includes('@media(max-height:500px) and (max-width:900px)'));
t('btn wrap no overflow', m.includes('.btn{white-space:normal') && m.includes('.row>*{min-width:0}'));

// --- measured gain ---
t('gain-down measured peak 1.0 -> 0.89', J.gainFactorFor('gain-down', { peak: 1.0, clipRatio: 0.002 }) === 0.89);
t('gain-down heavy clip -> 0.80 target', J.gainFactorFor('gain-down', { peak: 1.0, clipRatio: 0.05 }) === 0.8);
t('gain-down hot peak 1.4', Math.abs(J.gainFactorFor('gain-down', { peak: 1.4, clipRatio: 0 }) - 0.636) < 0.002);
t('gain-down no measure conservative', J.gainFactorFor('gain-down', null) === 0.8);
t('gain-up quiet rms', J.gainFactorFor('gain-up', { rms: 0.01, peak: 0.1 }) === 1.8);
t('gain-up peak ceiling no clipping', J.gainFactorFor('gain-up', { rms: 0.01, peak: 0.8 }) <= 0.89 / 0.8 + 0.001);
t('gain-up no measure conservative', J.gainFactorFor('gain-up', null) === 1.2);
t('gain other action null', J.gainFactorFor('rebuild', { peak: 1 }) === null);

// --- repair plan priority/conflict/supersede/dedupe ---
const P = (action, severity, category, measure) =>
  ({ action, severity, category: category || 'audio', fix: 'fix ' + action, measure: measure || null });
let plan = J.repairPlan({ total: 80, problems: [
  P('gain-up', 'minor', 'audio', { rms: 0.01, peak: 0.2 }),
  P('gain-down', 'major', 'audio', { peak: 1.0, clipRatio: 0.002 }),
  P('rebuild', 'minor', 'visual')] });
t('conflict gain-up dropped, clipping first',
  plan[0].action === 'gain-down' && !plan.some(p => p.action === 'gain-up'));
t('plan measured gainFactor carried', plan[0].gainFactor === 0.89 && plan[0].priority === 1);
plan = J.repairPlan({ total: 80, problems: [
  P('reexport', 'major', 'export'), P('rebuild', 'minor', 'visual')] });
t('rebuild supersedes reexport + severity order',
  plan.length === 1 && plan[0].action === 'rebuild');
plan = J.repairPlan({ total: 80, problems: [
  P('rebuild', 'major', 'lyrics'), P('lyrics-refetch', 'major', 'lyrics')] });
t('refetch supersedes rebuild', plan.length === 1 && plan[0].action === 'lyrics-refetch');
plan = J.repairPlan({ total: 80, problems: [
  P('rebuild', 'minor', 'visual'), P('rebuild', 'critical', 'export')] });
t('dedupe keeps highest severity', plan.length === 1 && plan[0].severity === 'critical');
plan = J.repairPlan({ total: 80, problems: [
  P('lyric-delay', 'major', 'lyrics'), P('gain-down', 'major', 'audio', { peak: 1 })] });
t('safe-auto before unsafe same severity', plan[0].action === 'gain-down' && plan[0].safeAuto);
t('plan empty at 92 verified', J.repairPlan({ total: 95, problems: [P('gain-down', 'major')] }).length === 0);

// --- judge() asal clipping/quiet problem me measure ---
function audioInp(au) {
  return { phase: 'pre-export', duration: 30, words: [], audio: au, audioRequired: true,
    frames: [], text: {}, layout: {},
    lyricsValidation: { status: 'UNVERIFIED', verified: false, hardCap: 89, issues: [] } };
}
let r = J.judge(audioInp({ present: true, duration: 30, rms: 0.2, peak: 1.0, clipRatio: 0.02,
  windows: [{ t: 0, rms: 0.2 }], clipRanges: [{ from: 3 }], silenceRanges: [] }));
const clip = r.problems.find(p => p.action === 'gain-down');
t('judge clipping measure carried', !!clip && clip.measure.peak === 1.0 && clip.measure.clipRatio === 0.02);
t('judge improvement safe action measured',
  r.improvement.safeActions.find(p => p.action === 'gain-down').gainFactor === 0.8 &&
  r.improvement.safeActions[0].severity === 'critical');
r = J.judge(audioInp({ present: true, duration: 30, rms: 0.01, peak: 0.85, clipRatio: 0,
  windows: [{ t: 0, rms: 0.01 }], clipRanges: [], silenceRanges: [] }));
const quiet = r.problems.find(p => p.action === 'gain-up');
t('judge quiet measure + ceiling factor', !!quiet && quiet.measure.rms === 0.01 &&
  J.repairPlan(r).find(p => p.action === 'gain-up').gainFactor <= 0.89 / 0.85 + 0.001);
t('judge version 116', r.version === ver.version);

// --- app wiring: measured apply, rollback, phase guard ---
t('app measured gain apply', app.includes('step.gainFactor || 0.8') &&
  app.includes('step.gainFactor || 1.2') && !app.includes('* 0.72') && !app.includes('* 0.75'));
t('app entry phase+gainBefore', app.includes('gainBefore: S.judgeGainFactor || 1') &&
  app.includes("phase: report.phase || 'pre-export'"));
t('app worse rollback', app.includes('last.rolledBack = true') &&
  app.includes('S.judgeGainFactor = last.gainBefore'));
t('app phase guard', app.includes("(last.phase || 'pre-export') === (report.phase || 'pre-export')"));
t('app manual measured', app.includes("repairPlan(S.judgeReport).find((p) => p.action === action)"));
t('judge exports gainFactorFor', judgeSrc.includes('gainFactorFor: gainFactorFor'));

console.log(`v115_check ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
