/* v123 master stage3: modular split + CI + standards docs */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'); const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0; const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const V = JSON.parse(read('version.json')).version;
const index = read('index.html'), app = read('app.js'), sw = read('sw.js'), judge = read('quality-judge.js');
t('version consistent (dynamic)', /^\d+$/.test(V) && app.includes("APP_VERSION = '" + V + "'") && index.includes('studio.css?v=' + V) && sw.includes('cache-v' + V) && judge.includes("version: '" + V + "'") && [...index.matchAll(/\?v=(\d+)/g)].every(m => m[1] === V));
t('app-utils loaded before app.js + precached', index.indexOf('app-utils.js?v=' + V) > -1 && index.indexOf('<script defer src="app-utils.js?v=' + V + '">') < index.indexOf('<script defer src="app.js?v=' + V + '">') && sw.includes("'app-utils.js?v=" + V + "'"));
t('app.js aliases, definitions moved out', app.includes('const _U = window.LCVUtils') && !app.includes('function normKey(') && !app.includes('function parseTime(') && !app.includes('function tokenCover('));
const U = require(path.join(R, 'app-utils.js'));
t('utils behaviour same', U.fmtTime(63) === '1:03' && U.fmtTime(0) === '0:00' && U.parseTime('1:03.5') === 63.5 && U.parseTime('bad') === null && U.parseTime('90') === null && U.parseTime('45') === 45);
t('utils text match', U.normKey('Café KALYANI!') === 'cafe kalyani' && U.stripTitleNoise('Kesariya (Official Video)').trim() === 'Kesariya' && U.wordFuzzy('tum', 'tum') === 1 && U.tokenCover('tum hi ho', 'tum hi ho song') === 1 && U.tokenCover('xyz abc', 'tum hi ho') < 0.5);
t('utils no key access', !read('app-utils.js').includes('lcv_api_keys'));
const ci = read('.github/workflows/ci.yml');
t('CI workflow', ci.includes('run_all_checks') && ci.includes('backend/tests') && ci.includes('contents: read') && !/secrets\./.test(ci));
t('standards docs', read('FRONTEND_STANDARDS.md').includes('app-utils') && read('BACKEND_STANDARDS.md').includes('RLS') && read('SECURITY_CHECKLIST.md').includes('NOT VERIFIED') && read('TESTING_STRATEGY.md').includes('run_all_checks'));
t('keys/layout preserve', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") && index.indexOf('hero hero-simple') < index.indexOf('id="cardslot"') && index.indexOf('id="cardslot"') < index.indexOf('id="taskpanel"'));
console.log(`v123_check: ${pass}/${pass + fail} PASS`); process.exit(fail ? 1 : 0);
