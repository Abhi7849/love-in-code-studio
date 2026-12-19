/* v118: Task panel sabse upar (hero se pehle), label v118, wiring same */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const ver = JSON.parse(read('version.json'));
const app = read('app.js'), index = read('index.html'), sw = read('sw.js'), css = read('studio.css');
const V = ver.version;

t('version 118 consistent', V === '118' && app.includes("APP_VERSION = '118'") &&
  index.includes('app.js?v=118') && sw.includes('cache-v118') && !index.includes('?v=117'));
const iTask = index.indexOf('id="taskpanel"'), iHero = index.indexOf('hero hero-simple'),
      iLayout = index.indexOf('class="layout"'), iAdv = index.indexOf('id="advancedbox"'),
      iMain = index.indexOf('<main class="app">');
t('task panel sabse upar (main ke andar, hero/layout/advanced se pehle)',
  iMain > -1 && iTask > iMain && iTask < iHero && iHero < iLayout && iTask < iAdv);
t('task panel ek hi baar, purani jagah (Advanced/Agents) me nahi',
  (index.match(/id="taskpanel"/g) || []).length === 1 &&
  (index.match(/agent-task-box/g) || []).length === 1 &&
  index.indexOf('id="tasktext"') < iAdv);
t('label v118 + screenshot wale controls', index.includes('▶️ Task <small>v118</small>') &&
  index.includes('placeholder="Task ya link"') && index.includes('id="taskrun"') &&
  index.includes('▶️ Chalao') && index.includes('id="taskcopy"') && index.includes('id="taskout"'));
t('IDs/wiring same (app.js)', app.includes("$('taskrun').addEventListener('click'") &&
  app.includes("$('tasktext')") && app.includes('runAutoTask(true)') &&
  app.includes("$('taskpanel')") && app.includes('scrollIntoView'));
t('lazy agents load task panel touch par bhi', index.includes('#taskpanel,#advancedbox'));
t('task-top CSS simple', css.includes('.agent-task-box.task-top{margin:14px 0 0}'));
t('keys preserved + bubble off + desktop', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !/removeItem\(['"]lcv_api_keys/.test(app) && index.includes('Bubble emoji: Off') &&
  index.includes('data-layout="desktop"'));
console.log('v118_check ' + pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
