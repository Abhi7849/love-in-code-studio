/* v130 lazy load + mobile CI + MP4 report. Dynamic version + behaviour. */
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const V=JSON.parse(read('version.json')).version,index=read('index.html'),app=read('app.js'),sw=read('sw.js');
t('version>=130 consistent',+V>=130&&index.includes('>v'+V+'<')&&app.includes("APP_VERSION = '"+V+"'")&&sw.includes('love-in-code-cache-v'+V));
t('no stale ?v refs',![...index.matchAll(/\?v=(\d+)/g)].some(m=>m[1]!==V));
const heavy=['mp4mux.js','exporter.js','trending.js','audio-engine.js','recovery.js','final-validate.js','backend-client.js','independent-asr.js'];
t('heavy not defer',heavy.every(f=>!index.includes('<script defer src="'+f)));
t('heavy lazy listed',heavy.every(f=>index.includes('"'+f+'?v='+V+'"')));
t('lazy idle+interaction+gate',index.includes('requestIdleCallback')&&index.includes("addEventListener('pointerdown',load")&&index.includes('__lcvLoadHeavy'));
t('critical defer kept',['engine.js','quality-judge.js','music-sync.js','app.js'].every(f=>index.includes('<script defer src="'+f+'?v='+V+'"')));
t('mobile CI emulation',read('playwright.config.js').includes('mobile-emulation-pixel7')&&fs.existsSync(path.join(R,'tests/e2e/mobile.spec.js')));
t('mobile report blocked honest',read('MOBILE_TEST_REPORT.md').includes('PHYSICAL DEVICE — BLOCKED'));
t('mp4 report pass+cap89',read('MP4_VERIFICATION_REPORT.md').includes('900/900')&&read('MP4_VERIFICATION_REPORT.md').includes('cap **89 remains**'));
t('keys preserve',app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));
console.log(`v130_check: ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
