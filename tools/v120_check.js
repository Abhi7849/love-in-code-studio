/* v120 Impeccable redesign: frontend only, backend untouched */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const ver=JSON.parse(read('version.json')),V=ver.version;
const index=read('index.html'),css=read('studio.css'),app=read('app.js'),
  sw=read('sw.js'),judge=read('quality-judge.js'),ui3d=read('ui3d.js');
t('version 120 consistent',V==='120'&&app.includes("APP_VERSION = '120'")&&
  index.includes('studio.css?v=120')&&index.includes('app.js?v=120')&&
  sw.includes('cache-v120')&&judge.includes("version: '120'")&&
  index.includes('▶️ Task <small>v120</small>')&&!index.includes('?v=119'));
/* layout order pinned: hero -> cards -> Task left -> layout */
const iHero=index.indexOf('hero hero-simple'),iSlot=index.indexOf('id="cardslot"'),
  iTask=index.indexOf('id="taskpanel"'),iLayout=index.indexOf('class="layout"');
t('order hero->cards->Task-left->layout',iHero>-1&&iHero<iSlot&&iSlot<iTask&&iTask<iLayout&&
  index.includes('agent-task-box task-under-cards')&&
  css.includes('.agent-task-box.task-under-cards{width:min(440px,100%)'));
t('6 cards order + targets same',
  ['Lyrics Studio','Music Studio','Video Editor','Audio Tools','Effects Library','CIPHER CORE']
  .every((c,i,a)=>i===0||ui3d.indexOf("'"+c+"'")>ui3d.indexOf("'"+a[i-1]+"'"))&&
  ui3d.includes('cardSlot.replaceWith(strip)'));
/* Impeccable slop removed in v120 layer */
const v120=css.slice(css.indexOf('v120 Impeccable'));
t('v120 layer hai',v120.length>2000);
t('gradient text nahi, solid CODE rose',v120.includes('.logo3d .grad{background:none')&&
  v120.includes('color:var(--b)'));
t('eyebrow hataya',!index.includes('class="eyebrow">Love in Code Studio'));
t('glass/glow/grid/particles/tilt band',
  v120.includes('.bg-fx::before{display:none}')&&v120.includes('#herofx{display:none}')&&
  v120.includes('backdrop-filter:none')&&v120.includes('transform:none!important')&&
  v120.includes('#cursorfx{display:none}')&&v120.includes('.orb-ring,.orb-spark{display:none}'));
t('buttons solid gradient nahi',v120.includes('.btn.primary{background:var(--a)')&&
  v120.includes('.btn.pink{background:var(--b)')&&!v120.includes('linear-gradient'));
t('contrast tokens dim/faint upar',css.includes('--dim:#b9c1d4')&&css.includes('--faint:#9aa4bc'));
t('focus + selection + caret palette se',v120.includes(':focus-visible{outline:2px solid var(--a)')&&
  v120.includes('caret-color:var(--a)'));
t('reduced motion respect',v120.includes('prefers-reduced-motion'));
/* features/keys/defaults preserve */
t('keys preserve + bubble Off + desktop default',
  app.includes("KEYS_STORE = 'lcv_api_keys_v1'")&&!/removeItem\(['"]lcv_api_keys/.test(app)&&
  index.includes('Bubble emoji: Off')&&index.includes('data-layout="desktop"')&&
  index.includes('id="judgereport"')&&index.includes('id="trendingbtn"')&&
  index.includes('id="make"')&&index.includes('id="taskrun"'));
/* backend bilkul untouched: koi backend ref version bump me nahi, files maujood */
t('backend files maujood, index backend-client waisa hi',
  fs.existsSync(path.join(R,'backend/src/app.js'))&&index.includes('backend-client.js?v=120'));
t('empty space fix: workspace Task ke barabar upar, right khaali nahi',
  css.includes('main.app>.layout{display:contents}')&&
  css.includes('main.app .studio{grid-column:2;grid-row:3/span 2')&&
  css.includes('main.app>.agent-task-box.task-under-cards{grid-column:1;grid-row:3')&&
  css.includes('main.app .col-controls{grid-column:1;grid-row:4'));
console.log('v120_check '+pass+'/'+(pass+fail)+' PASS');
process.exit(fail?1:0);
