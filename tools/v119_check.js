/* v119: layout order hero -> 6 cards -> Task panel unke niche, sirf left column */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
let pass = 0, fail = 0;
const t = (n, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', n); } };
const ver = JSON.parse(read('version.json'));
const app = read('app.js'), index = read('index.html'), sw = read('sw.js'),
      css = read('studio.css'), ui3d = read('ui3d.js'), judge = read('quality-judge.js');
const V = ver.version;

t('version 119 consistent', V === '119' && app.includes("APP_VERSION = '119'") &&
  index.includes('app.js?v=119') && index.includes('ui3d.js?v=119') &&
  sw.includes('cache-v119') && judge.includes("version: '119'") &&
  !index.includes('?v=118') && !sw.includes('?v=118') && !app.includes('?v=118'));

const iMain = index.indexOf('<main class="app">'),
      iHero = index.indexOf('hero hero-simple'),
      iLogo = index.indexOf('LOVE'),
      iSlot = index.indexOf('id="cardslot"'),
      iTask = index.indexOf('id="taskpanel"'),
      iLayout = index.indexOf('class="layout"'),
      iAdv = index.indexOf('id="advancedbox"');
t('order: hero (LOVE IN CODE) -> cards slot -> Task panel -> layout',
  iMain > -1 && iMain < iHero && iHero < iLogo && iLogo < iSlot &&
  iSlot < iTask && iTask < iLayout && iTask < iAdv);
t('task panel ek hi baar, hero se pehle nahi',
  (index.match(/id="taskpanel"/g) || []).length === 1 &&
  (index.match(/agent-task-box/g) || []).length === 1 &&
  index.indexOf('id="tasktext"') > iHero);
t('label v119 + screenshot wale controls', index.includes('▶️ Task <small>v119</small>') &&
  index.includes('placeholder="Task ya link"') && index.includes('id="taskrun"') &&
  index.includes('▶️ Chalao') && index.includes('id="taskcopy"') && index.includes('id="taskout"'));
t('task-under-cards class, purani class nahi', index.includes('agent-task-box task-under-cards') &&
  !index.includes('task-top') && !index.includes('task-under-hero'));
t('Task panel sirf left column, full width nahi (440 / 380@1020 / full mobile)',
  css.includes('.agent-task-box.task-under-cards{width:min(440px,100%);margin:14px auto 0 0}') &&
  css.includes('@media(max-width:1020px){.agent-task-box.task-under-cards{width:min(380px,100%)}}') &&
  css.includes('@media(max-width:900px){.agent-task-box.task-under-cards{width:100%}}'));

/* 6 cards: exact order + Task panel ke upar (slot me) insert */
const cards = ['Lyrics Studio', 'Music Studio', 'Video Editor', 'Audio Tools', 'Effects Library', 'CIPHER CORE'];
const pos = cards.map(c => ui3d.indexOf("'" + c + "'"));
t('6 cards exact order Lyrics/Music/Video/Audio/Effects/CIPHER',
  pos.every((p, i) => p > -1 && (i === 0 || p > pos[i - 1])) &&
  (ui3d.match(/className = 'card3d'/g) || []).length === 1 &&
  ui3d.includes("strip.className = 'cards3d'"));
t('cards strip slot me insert = hero ke baad, Task panel ke upar',
  ui3d.includes("document.getElementById('cardslot')") &&
  ui3d.includes('cardSlot.replaceWith(strip)') &&
  !ui3d.includes('(taskPanel || hero).after(strip)'));
t('card targets waisi hi (koi naya tab/option nahi)',
  ui3d.includes("'#s2', 'songsearch'") && ui3d.includes("'#s2', 'trendingbtn'") &&
  ui3d.includes("'#s5', 'play'") && ui3d.includes("'#s2', 'pick'") &&
  ui3d.includes("'#s3', null") && ui3d.includes("'#advancedbox', null"));

t('IDs/wiring same (app.js)', app.includes("$('taskrun').addEventListener('click'") &&
  app.includes("$('tasktext')") && app.includes('runAutoTask(true)') &&
  app.includes("$('taskpanel')") && app.includes('scrollIntoView'));
t('lazy agents load task panel touch par bhi', index.includes('#taskpanel,#advancedbox'));
t('keys preserved + bubble off + desktop', app.includes("KEYS_STORE = 'lcv_api_keys_v1'") &&
  !/removeItem\(['"]lcv_api_keys/.test(app) && index.includes('Bubble emoji: Off') &&
  index.includes('data-layout="desktop"'));
console.log('v119_check ' + pass + '/' + (pass + fail) + ' PASS');
process.exit(fail ? 1 : 0);
