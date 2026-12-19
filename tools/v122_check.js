/* v122 Master audit stage1-2 */
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const V=JSON.parse(read('version.json')).version;
const index=read('index.html'),app=read('app.js'),sw=read('sw.js'),judge=read('quality-judge.js');
t('version 122 consistent',V==='122'&&app.includes("APP_VERSION = '122'")&&index.includes('studio.css?v=122')&&sw.includes('cache-v122')&&judge.includes("version: '122'")&&!index.includes('?v=121'));
t('audit docs',read('MASTER_AUDIT.md').includes('NOT VERIFIED')&&read('TECH_STACK.md').includes('no migration')&&read('ARCHITECTURE.md').includes('cap 89'));
t('upload guard',app.includes('MAX_AUDIO_BYTES = 80 * 1024 * 1024')&&app.includes('80MB se chhoti'));
t('objectURL revoke',app.includes('if (S.fileUrl) URL.revokeObjectURL(S.fileUrl)'));
t('audiocontext finally close',app.includes('finally { if (ctx.close)'));
t('keys/layout preserve',app.includes("KEYS_STORE = 'lcv_api_keys_v1'")&&index.indexOf('hero hero-simple')<index.indexOf('id="cardslot"')&&index.indexOf('id="cardslot"')<index.indexOf('id="taskpanel"'));
console.log(`v122_check: ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
