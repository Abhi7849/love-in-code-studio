/* v118: Task panel Advanced se bahar, wiring same (order v119 me cards ke niche — v119_check dekho) */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const ver = JSON.parse(read('version.json'));
const app = read('app.js'), index = read('index.html'), sw = read('sw.js'), css = read('studio.css');
const V = ver.version;

t('version consistent (dynamic)', +V >= 118 && app.includes("APP_VERSION = '" + V + "'") &&
  index.includes('app.js?v=' + V) && sw.includes('cache-v' + V));
const iTask = index.indexOf('id="taskpanel"'), iHero = index.indexOf('hero hero-simple'),
      iLayout = index.indexOf('class="layout"'), iAdv = index.indexOf('id="advancedbox"'),
      iMain = index.indexOf('<main class="app">');
t('task panel main ke andar, layout/Advanced se pehle (hero order v119_check me)',
  iMain > -1 && iTask > iMain && iHero < iLayout && iTask < iLayout && iTask < iAdv);
t('task panel ek hi baar, purani jagah (Advanced/Agents) me nahi',
  (index.match(/id="taskpanel"/g) || []).length === 1 &&
  (index.match(/agent-task-box/g) || []).length === 1 &&
  index.indexOf('id="tasktext"') < iAdv);
t('label current + screenshot wale controls', index.includes('▶️ Task <small>v' + V + '</small>') &&
  index.includes('placeholder="Task ya link"') && index.includes('id="taskrun"') &&
  index.includes('▶️ Chalao') && index.includes('id="taskcopy"') && index.includes('id="taskout"'));
t('IDs/wiring same (app.js)', app.includes("$('taskrun').addEventListener('click'") &&
  app.includes("$('tasktext')") && app.includes('runAutoTask(true)') &&
  app.includes("$('taskpanel')") && app.includes('scrollIntoView'));
t('lazy agents load task panel touch par bhi', index.includes('#taskpanel,#advancedbox'));
t('task panel CSS simple', /\.agent-task-box\.task-(top|under-hero|under-cards)\{[^}]*margin:14px/.test(css));
t('keys preserved + bubble off + desktop', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !/removeItem\(['"]lcv_api_keys/.test(app) && index.includes('Bubble emoji: Off') &&
  index.includes('data-layout="desktop"'));
console.log('v118_check ' + pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
