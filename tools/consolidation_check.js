/* v92 consolidation regression check — node tools/consolidation_check.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const A = require(path.join(root, 'architecture.js'));
let pass = 0, fail = 0;
function t(name, cond) { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } }
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ver = JSON.parse(read('version.json'));
const bgE = read('bg-engine.js'), bgS = read('bg-skills.js'), app = read('app.js'), arch = read('architecture.js');

// Ek scheduler: bg producers ke paas timer/fetch/force nahi
t('bg-engine no interval', !/setInterval/.test(bgE));
t('bg-skills no interval', !/setInterval/.test(bgS));
t('bg-engine no version fetch', !/version\.json/.test(bgE));
t('bg-engine no romanize force', !/romanize[\s\S]{0,80}checked\s*=\s*true/.test(bgE) && !/fxparticles[\s\S]{0,80}checked\s*=\s*true/.test(bgE));
t('bg producers register', /__lcvBgProducers/.test(bgE) && /__lcvBgProducers/.test(bgS));
t('analyseAudioBuffer fix', /analyseAudioBuffer/.test(bgE) && !/LCVCipher\.analyse[^A]/.test(bgE));
t('architecture one interval', (arch.match(/setInterval/g) || []).length === 1);
t('app no update interval', !/updateIv/.test(app));
t('sw banner not blind', !/updatefound[\s\S]{0,200}updatebanner[\s\S]{0,60}hidden = false/.test(app));
t('sw register v98', new RegExp('sw\\.js\\?v='+ver.version).test(app));
t('health signature refresh', /healthSig/.test(app) && /runHealth/.test(app));
t('badge v102', app.includes("APP_VERSION = '"+ver.version+"'"));

// Permission classifier word-based
t('sender not approval', A.permissionFor('report sender list') === 'SUGGEST');
t('publisher not approval', A.permissionFor('check publisher name') === 'SUGGEST');
t('keys count read', A.permissionFor('report keys count') === 'SUGGEST');
t('push approval', A.permissionFor('push to github') === 'APPROVAL');
t('expose keys approval', A.permissionFor('expose keys') === 'APPROVAL');
t('delete approval', A.permissionFor('delete file') === 'APPROVAL');
t('sandbox snapshot', A.permissionFor('sandbox snapshot') === 'SANDBOX');

// Strong verification
const tm = A.createTaskManager({ idle: fn => fn() });
t('null result not pass', tm.verifyResult(null).ok === false);
t('ok no evidence not pass', tm.verifyResult({ ok: true }).ok === false);
t('ok empty evidence not pass', tm.verifyResult({ ok: true, evidence: {} }).ok === false);
t('ok with evidence pass', tm.verifyResult({ ok: true, evidence: { x: 1 } }).ok === true);
t('checks fail not pass', tm.verifyResult({ ok: true, checks: [{ ok: true }, { ok: false }] }).ok === false);
t('checks pass', tm.verifyResult({ ok: true, checks: [{ ok: true }] }).ok === true);

(async () => {
  // Orchestrator: due/initialDelay/dedupe producer
  let now = 100000;
  const tm2 = A.createTaskManager({ idle: fn => fn(), now: () => now, budget: 1 });
  const orch = A.createOrchestrator(tm2, { now: () => now });
  orch.register({ name: 'p1', everyMs: 60000, fn: () => ({ ok: true, evidence: { a: 1 } }) });
  orch.register({ name: 'p1', everyMs: 60000, fn: () => ({ ok: true, evidence: { a: 2 } }) });
  orch.register({ name: 'p2', everyMs: 60000, initialDelayMs: 300000, fn: () => ({ ok: true, evidence: { b: 1 } }) });
  t('producer dedupe', orch.producers().length === 2);
  t('tick only due', orch.tick().length === 1);
  t('tick not again early', orch.tick().length === 0);
  const r = await tm2.runOnce();
  t('producer task completed evidence', r.ran && r.task.status === 'COMPLETED');
  t('producer cost 0 budget safe', tm2.budgetLeft() === 1);
  now += 61000;
  t('tick after interval', orch.tick().length === 1);
  // Unified error dedupe
  const store = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; } };
  A.recordError(store, 'x', 'boom'); const errs = A.recordError(store, 'x', 'boom');
  t('error dedupe count', errs.length === 1 && errs[0].count === 2);
  console.log(`consolidation_check ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
})();
