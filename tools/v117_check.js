/* v117 final QA: regression consolidation + known issues honest */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const ver = JSON.parse(read('version.json'));
const app = read('app.js'), index = read('index.html'), sw = read('sw.js');

const V = ver.version;
t('version consistent (dynamic)', /^\d+$/.test(V) &&
  app.includes("APP_VERSION = '" + V + "'") && index.includes('app.js?v=' + V) &&
  sw.includes('cache-v' + V));
t('no stale asset refs', app.includes('sw.js?v=' + V) &&
  app.includes('presets.json?v=' + V) &&
  [app, index, sw].every(src => [...src.replace(/asr-worker\.js\?v=\d+/g, '').matchAll(/\?v=(\d+)/g)].every(m => m[1] === V)));
t('runner exists + fail-closed', (() => {
  const r = read('tools/run_all_checks.js');
  return r.includes("endsWith('_check.js')") && r.includes('process.exit(fail ? 1 : 0)');
})());
t('suites dynamic version (no hardcoded current-version assert)',
  fs.readdirSync(path.join(R, 'tools')).filter(f => f.endsWith('_check.js'))
    .every(f => !/V === '\d+'|APP_VERSION = '\d+'|cache-v\d+'|version: '\d+'/.test(read('tools/' + f))));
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
