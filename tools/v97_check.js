/* v97 rating clipped fix: right scroll, judge above-fold, rerun visible */
const fs=require('fs');let pass=0,fail=0;
const t=(n,c)=>{c?pass++:(fail++,console.log('FAIL',n))};
const index=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('studio.css','utf8'),
app=fs.readFileSync('app.js','utf8'),sw=fs.readFileSync('sw.js','utf8'),
ver=JSON.parse(fs.readFileSync('version.json','utf8'));
const v97=css.slice(css.indexOf('v97 rating panel'));
t('version 97',+ver.version >= 103&&app.includes("APP_VERSION = '"+ver.version+"'")&&sw.includes('cache-v'+ver.version));
t('assets ?v='+ver.version,(index.match(new RegExp('\\?v='+ver.version,'g'))||[]).length>=10&&!index.includes('?v=97'));
t('judge after make before variants',index.indexOf('id="make"')<index.indexOf('id="judgereport"')&&index.indexOf('id="judgereport"')<index.indexOf('5 style variants'));
t('judge before capmsg/expbox',index.indexOf('id="judgereport"')<index.indexOf('id="capmsg"'));
t('placeholder score visible',index.includes('—/100')&&index.includes('Quality Judge rating'));
t('right overflow-y auto',/\.studio\{[^}]*overflow-y:auto/.test(v97));
t('right scrollbar visible',v97.includes('.studio::-webkit-scrollbar{display:block'));
t('studio-card overflow visible',/\.studio-card\{display:block;[^}]*overflow:visible/.test(v97));
t('no v97 overflow hidden studio',!v97.includes('overflow:hidden;padding:1px'));
t('judge min-height no clip',/#judgereport\{display:block;min-height:74px;max-height:none;\}/.test(v97) && v97.includes('overflow:visible'));
t('left independent scroll',v97.includes('.col-controls{max-height:calc(100dvh - 78px);overflow-y:auto'));
t('preview viewport fit',v97.includes('.phone.desktop{width:100%;max-width:none')); // v98 superseded
t('editor collapsed default',index.includes('<details class="simple-more editor-box">'));
t('placeholder rerun button',(app.match(/Judge re-run/g)||[]).length>=2&&app.includes("rerun.dataset.judgeAction = 'rerun'"));
t('score clear before render',app.includes("box.hidden = false; box.textContent = ''; box.classList.toggle('judge-timeout'"));
t('keys untouched',!app.includes("localStorage.removeItem('lcv_api_keys_v1')"));
t('desktop bubble preserved',index.includes('Desktop VS Code'));
console.log('v97_check: '+pass+'/'+(pass+fail)+' PASS');process.exit(fail?1:0);
