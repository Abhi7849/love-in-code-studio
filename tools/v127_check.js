/* v127 parallel: backend JSON depth, SW shell precache, size budget. Dynamic version. */
'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process');
const R=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(R,f),'utf8');
let pass=0,fail=0;const t=(n,ok)=>{if(ok)pass++;else{fail++;console.log('FAIL',n);}};
const V=JSON.parse(read('version.json')).version,index=read('index.html'),app=read('app.js'),sw=read('sw.js'),be=read('backend/src/app.js');
t('version>=127 consistent',+V>=127&&index.includes('>v'+V+'<')&&app.includes("APP_VERSION = '"+V+"'")&&sw.includes('love-in-code-cache-v'+V));
t('no stale ?v refs',![...index.matchAll(/\?v=(\d+)/g)].some(m=>m[1]!==V));
t('backend depth cap 32',be.includes('MAX_JSON_DEPTH')&&be.includes('json too deep'));
t('backend depth iterative/stable capped',be.includes('depthOk')&&be.includes('[too-deep]'));
t('sw shell precache no heavy',!sw.split('CORE')[1].split('];')[0].includes('quality-judge')&&sw.includes('icon-192.png'));
t('sw no duplicate ./ precache',!sw.split('CORE')[1].split('];')[0].includes("'./'"));
t('size budget script+ci',fs.existsSync(path.join(R,'tools/size_budget_check.js'))&&read('.github/workflows/ci.yml').includes('size_budget_check'));
let out='';try{out=cp.execFileSync('node',['tools/size_budget_check.js'],{cwd:R,encoding:'utf8'});}catch(e){out=String(e.stdout||'');}
t('size budget passes <=320KiB',/PASS/.test(out));
t('keys preserve',app.includes("KEYS_STORE = 'lcv_api_keys_v1'"));
console.log(`v127_check: ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
