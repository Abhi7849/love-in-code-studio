/* v128 parallel: backend fail-closed production + KNOWN_ISSUES refresh. Dynamic version + behaviour. */
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const V=JSON.parse(read('version.json')).version,index=read('index.html'),app=read('app.js'),sw=read('sw.js');
t('version>=128 consistent',+V>=128&&index.includes('>v'+V+'<')&&app.includes("APP_VERSION = '"+V+"'")&&sw.includes('love-in-code-cache-v'+V));
t('no stale ?v refs',![...index.matchAll(/\?v=(\d+)/g)].some(m=>m[1]!==V));
const {loadConfig,assertProductionConfig}=require(path.join(R,'backend/src/config.js'));
const {createAuth}=require(path.join(R,'backend/src/auth.js'));
const dep=loadConfig({VERCEL:'1',ALLOW_DEV_AUTH:'true',CORS_ORIGINS:'https://abhi7849.github.io,http://localhost:3000'});
t('vercel deployed=production fail-closed',dep.isProduction&&dep.deployed&&dep.allowDevAuth===false);
t('localhost CORS dropped deployed',!dep.corsOrigins.some(o=>o.includes('localhost'))&&dep.corsOrigins.includes('https://abhi7849.github.io'));
let threw=false;try{assertProductionConfig(dep);}catch(e){threw=/Missing required env/.test(e.message);}
t('assertProduction missing env throws',threw);
const dev=loadConfig({NODE_ENV:'development',ALLOW_DEV_AUTH:'true',CORS_ORIGINS:'http://localhost:3000'});
t('local dev auth+localhost still ok',dev.allowDevAuth===true&&dev.corsOrigins.includes('http://localhost:3000'));
(async()=>{
 const auth=createAuth({config:{allowDevAuth:true,isProduction:true,deployed:true,env:'production'}});
 t('dev token rejected production',await auth({headers:{authorization:'Bearer dev:evil'}})===null);
 const ki=read('KNOWN_ISSUES.md');
 t('known issues v127 live honest',ki.includes('v127 live')&&ki.includes('UNVERIFIED, cap 89')&&ki.includes('Magic-link'));
 t('keys preserve',app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));
 console.log(`v128_check: ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
})();
