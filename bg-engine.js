/* CIPHER CORE invisible background engine (static site: no server).
   Async/idle workers in browser: auto lyrics/timing/effects status,
   quality, error finder, auto improve, verify, update check.
   No new UI; only tiny status in existing areas. Keys never touched. */
(function(){
'use strict';
const q=[]; let running=false;
const idle=(fn)=>('requestIdleCallback'in window)?requestIdleCallback(fn,{timeout:2000}):setTimeout(fn,300);
function log(kind,msg){try{const k='lcv_bg_log';const a=JSON.parse(localStorage.getItem(k)||'[]');a.push({t:Date.now(),kind,msg:String(msg).slice(0,160)});localStorage.setItem(k,JSON.stringify(a.slice(-40)));}catch(e){}}
function status(msg){const el=document.getElementById('capmsg')||document.getElementById('ytmsg');if(el&&msg)el.dataset.bg=msg;}
async function task(name,fn){return new Promise(res=>idle(async()=>{try{const r=await fn();log(name,'ok');res(r);}catch(e){log(name,'err:'+(e&&e.message||e));res(null);}}));}
async function runAll(){
 if(document.visibilityState!=='visible')return; // v64: app band = kuch nahi
 if(running)return; running=true;
 await task('verify',()=>{const keys=JSON.parse(localStorage.getItem('lcv_api_keys_v1')||'[]');return keys.length;});
 await task('update',async()=>{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});const v=await r.json();const cur=(document.getElementById('appversion')||{}).textContent||'';if(v.version&&!cur.includes(v.version))status('update ready');return v.version;});
 await task('quality',()=>{if(window.LCVCipher&&window.LCVCipher.analyse)return true;return false;});
 await task('auto-improve',()=>{const r=document.getElementById('romanize');if(r&&!r.checked){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));}return true;});
 await task('effects',()=>{['fxparticles'].forEach(id=>{const e=document.getElementById(id);if(e&&!e.checked)e.checked=true;});return true;});
 running=false;
}
window.addEventListener('error',e=>log('error-finder',e.message||'error'));
window.addEventListener('unhandledrejection',e=>log('error-finder',e.reason&&e.reason.message||'promise'));
document.addEventListener('paste',()=>setTimeout(runAll,800),true);
document.addEventListener('change',e=>{if(e.target&&e.target.type==='file')setTimeout(runAll,500);},true);
// v64: engine sirf app open par active; hidden me interval band, open par resume
let iv=null;
function sync(){
 if(document.visibilityState==='visible'){ if(!iv){ setTimeout(runAll,800); iv=setInterval(runAll,5*60*1000); } }
 else if(iv){ clearInterval(iv); iv=null; }
}
document.addEventListener('visibilitychange',sync);
if(window.__lcvAppGate)window.__lcvAppGate.onOpen(sync); else sync();
window.LCVBgEngine={runAll,log};
})();
