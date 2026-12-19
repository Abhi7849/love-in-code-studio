/* v117 final QA: regression consolidation + known issues honest */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const ver = JSON.parse(read('version.json'));
const app = read('app.js'), index = read('index.html'), sw = read('sw.js');

t('version 117 consistent', ver.version === '117' &&
  app.includes("APP_VERSION = '117'") && index.includes('app.js?v=117') &&
  sw.includes('cache-v117') && !index.includes('?v=116'));
t('no stale asset refs', !app.includes('?v=103') && app.includes('sw.js?v=117') &&
  app.includes('presets.json?v=117'));
t('runner exists + fail-closed', (() => {
  const r = read('tools/run_all_checks.js');
  return r.includes("endsWith('_check.js')") && r.includes('process.exit(fail ? 1 : 0)');
})());
t('obsolete suites dynamic version', ['v96_check.js','v100_check.js','quality_judge_check.js',
  'consolidation_check.js','editor_design_check.js','audio_load_check.js']
  .every(f => !/'103'|v=103|cache-v103/.test(read('tools/' + f))));
t('known issues honest', (() => {
  const k = read('KNOWN_ISSUES.md');
  return k.includes('UNVERIFIED, cap 89') && k.includes('forced alignment') &&
    k.includes('live-verified nahi') && k.includes('mobile device test baaki');
})());
t('keys preserved', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !/removeItem\(['"]lcv_api_keys/.test(app));
t('bubble off + desktop default', index.includes('Bubble emoji: Off'));
console.log('v117_check ' + pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
