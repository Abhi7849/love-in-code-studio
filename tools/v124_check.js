/* v124 CI fix: v117 legacy version assertion dynamic */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'); const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0; const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const V = JSON.parse(read('version.json')).version;
const index = read('index.html'), app = read('app.js'), sw = read('sw.js'), judge = read('quality-judge.js');
t('version consistent (dynamic)', /^\d+$/.test(V) && app.includes("APP_VERSION = '" + V + "'") &&
  index.includes('app.js?v=' + V) && index.includes('>v' + V + '<') &&
  sw.includes('cache-v' + V) && judge.includes("version: '" + V + "'"));
t('no stale ?v refs anywhere', [app, index, sw].every(src =>
  [...src.replace(/asr-worker\.js\?v=\d+/g, '').matchAll(/\?v=(\d+)/g)].every(m => m[1] === V)));
t('v117_check dynamic (no legacy literal assert)', (() => {
  const s = read('tools/v117_check.js');
  return s.includes("JSON.parse(read('version.json'))") &&
    !/>= 1\d\d/.test(s) && !/\?v=\d/.test(s) && !/'\d{3}'/.test(s);
})());
t('no suite hardcodes current version', fs.readdirSync(path.join(R, 'tools'))
  .filter(f => f.endsWith('_check.js'))
  .every(f => !/V === '\d+'|APP_VERSION = '\d+'|cache-v\d+'|version: '\d+'/.test(read('tools/' + f))));
t('CI runs suites + backend, no secrets', (() => {
  const ci = read('.github/workflows/ci.yml');
  return ci.includes('run_all_checks') && ci.includes('backend/tests') && !/secrets\./.test(ci);
})());
t('keys/layout preserve', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !/removeItem\(['"]lcv_api_keys/.test(app) &&
  index.indexOf('hero hero-simple') < index.indexOf('id="cardslot"') &&
  index.indexOf('id="cardslot"') < index.indexOf('id="taskpanel"') &&
  index.includes('Bubble emoji: Off'));
console.log(`v124_check: ${pass}/${pass + fail} PASS`); process.exit(fail ? 1 : 0);
