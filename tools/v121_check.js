/* v121 Impeccable polish/audit/critique: frontend only, backend same */
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const V=JSON.parse(read('version.json')).version;
const index=read('index.html'),css=read('studio.css'),app=read('app.js'),
  sw=read('sw.js'),judge=read('quality-judge.js');
const v121=css.slice(css.indexOf('v121 Impeccable'));
t('version 121 consistent',V==='121'&&app.includes("APP_VERSION = '121'")&&
  index.includes('studio.css?v=121')&&sw.includes('cache-v121')&&
  judge.includes("version: '121'")&&index.includes('▶️ Task <small>v121</small>')&&
  !index.includes('?v=120')&&!sw.includes('?v=120'));
const iHero=index.indexOf('hero hero-simple'),iSlot=index.indexOf('id="cardslot"'),
  iTask=index.indexOf('id="taskpanel"'),iLayout=index.indexOf('class="layout"');
t('order hero->cards->Task-left->layout same',iHero<iSlot&&iSlot<iTask&&iTask<iLayout);
t('bache gradient/glow solid',v121.includes('#make{background:var(--a)')&&
  v121.includes('#tapbtn{background:var(--b)')&&v121.includes('#tapbtn::after{display:none}')&&
  !v121.includes('linear-gradient')&&!v121.includes('radial-gradient'));
t('states 44px focus active disabled',v121.includes('.btn,summary,.lang button{min-height:44px}')&&
  v121.includes('summary:focus-visible')&&v121.includes('.btn:disabled{opacity:.45}'));
t('empty state khaali box nahi',v121.includes('#taskout:empty,.hint:empty{display:none}'));
t('skip link + main id',index.includes('class="skip-link" href="#main"')&&
  index.includes('<main class="app" id="main">')&&v121.includes('.skip-link:focus{top:0}'));
t('scroll-margin topbar ke neeche nahi chhupega',v121.includes('scroll-margin-top:76px'));
t('tabular nums + pretty hint',v121.includes('font-variant-numeric:tabular-nums')&&
  v121.includes('text-wrap:pretty'));
t('reduced motion real alternative',v121.includes('prefers-reduced-motion:reduce')&&
  v121.includes('transition:background .15s,border-color .15s'));
t('keys/bubble/desktop/ids preserve',app.includes("KEYS_STORE = 'lcv_api_keys_v1'")&&
  !/removeItem\(['"]lcv_api_keys/.test(app)&&index.includes('Bubble emoji: Off')&&
  index.includes('data-layout="desktop"')&&index.includes('id="make"')&&
  index.includes('id="judgereport"')&&index.includes('id="taskrun"'));
t('backend files maujood, client waisa hi',fs.existsSync(path.join(R,'backend/src/app.js'))&&
  index.includes('backend-client.js?v=121'));
console.log('v121_check '+pass+'/'+(pass+fail)+' PASS');
process.exit(fail?1:0);
