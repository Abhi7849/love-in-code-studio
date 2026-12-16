/* Whisper fallback chain: pure logic, shared by app + node self-test. */
(function(root,factory){ if(typeof module==='object'&&module.exports) module.exports=factory(); else root.WhisperChain=factory(); })(typeof self!=='undefined'?self:this,function(){
 'use strict';
 var TINY='Xenova/whisper-tiny';
 function buildAttempts(model,device){
   model=model||TINY; device=device==='webgpu'?'webgpu':'wasm';
   var raw=[{model:model,device:device,alt:false},{model:model,device:'wasm',alt:false},{model:TINY,device:'wasm',alt:false},{model:TINY,device:'wasm',alt:true}];
   var seen={},out=[];
   raw.forEach(function(a){var k=a.model+'|'+a.device+'|'+a.alt; if(!seen[k]){seen[k]=1;out.push(a);}});
   return out;
 }
 function isJunkWord(w){ return /^\[.*\]$/.test(String(w||'').trim()) || /^(music|musik|applause|silence)$/i.test(String(w||'').trim()); }
 function cleanWords(words){ return (words||[]).filter(function(w){return w&&String(w.w||w.text||'').trim()&&!isJunkWord(w.w||w.text);}); }
 function normalizePcm(pcm){
   var peak=0; for(var i=0;i<pcm.length;i++){var a=Math.abs(pcm[i]); if(a>peak)peak=a;}
   if(!peak||peak>=0.85) return pcm;
   var gain=Math.min(4,0.9/peak), out=new Float32Array(pcm.length);
   for(var j=0;j<pcm.length;j++) out[j]=Math.max(-1,Math.min(1,pcm[j]*gain));
   return out;
 }
 function label(a){ return String(a.model).split('/').pop().replace('whisper-','')+' · '+(a.device==='webgpu'?'GPU':'CPU')+(a.alt?' · dusra tareeka':''); }
 return {TINY:TINY,buildAttempts:buildAttempts,isJunkWord:isJunkWord,cleanWords:cleanWords,normalizePcm:normalizePcm,label:label};
});
