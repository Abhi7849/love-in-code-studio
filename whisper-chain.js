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
 function normTok(w){ return String(w&& (w.w||w.text)||'').toLowerCase().replace(/[^a-z0-9]+/g,''); }
 // v29 hallucination guard: Whisper on singing often loops one invented
 // phrase ("I'm a real up in the air" xN). Collapse consecutive repeats of
 // the same 2-8 word phrase to a single occurrence; legit chorus repeats
 // are non-consecutive in time and survive.
 function dedupeRepeats(words){
   var toks=words.map(normTok), out=[], i=0;
   while(i<words.length){
     var collapsed=false;
     for(var n=8;n>=2;n--){
       if(i+2*n>words.length) continue;
       var a=toks.slice(i,i+n).join(' '), b=toks.slice(i+n,i+2*n).join(' ');
       if(a&&a===b){ for(var k=0;k<n;k++) out.push(words[i+k]); i+=n;
         while(i+n<=words.length&&toks.slice(i,i+n).join(' ')===a) i+=n;
         collapsed=true; break; }
     }
     if(!collapsed){ // single word stutter x4+
       var j=i; while(j<words.length&&toks[j]===toks[i]) j++;
       if(toks[i]&&j-i>=4){ out.push(words[i]); i=j; } else { out.push(words[i]); i++; }
     }
   }
   return out;
 }
 function repetitionRatio(words){
   var toks=(words||[]).map(normTok).filter(Boolean);
   if(toks.length<12) return 0;
   var grams={}, hit=0;
   for(var i=0;i+3<=toks.length;i++){ var g=toks.slice(i,i+3).join(' '); if(grams[g]) hit++; grams[g]=1; }
   return hit/Math.max(1,toks.length-2);
 }
 function isHallucination(words){
   var toks=(words||[]).map(normTok).filter(Boolean);
   if(toks.length<12) return false;
   var uniq={}; toks.forEach(function(t){uniq[t]=1;});
   return repetitionRatio(words)>0.45 || Object.keys(uniq).length/toks.length<0.22;
 }
 function cleanWords(words){
   var w=(words||[]).filter(function(x){return x&&String(x.w||x.text||'').trim()&&!isJunkWord(x.w||x.text);});
   return dedupeRepeats(w);
 }
 function normalizePcm(pcm){
   var peak=0; for(var i=0;i<pcm.length;i++){var a=Math.abs(pcm[i]); if(a>peak)peak=a;}
   if(!peak||peak>=0.85) return pcm;
   var gain=Math.min(4,0.9/peak), out=new Float32Array(pcm.length);
   for(var j=0;j<pcm.length;j++) out[j]=Math.max(-1,Math.min(1,pcm[j]*gain));
   return out;
 }
 function label(a){ return String(a.model).split('/').pop().replace('whisper-','')+' · '+(a.device==='webgpu'?'GPU':'CPU')+(a.alt?' · dusra tareeka':''); }
 return {TINY:TINY,buildAttempts:buildAttempts,isJunkWord:isJunkWord,cleanWords:cleanWords,dedupeRepeats:dedupeRepeats,repetitionRatio:repetitionRatio,isHallucination:isHallucination,normalizePcm:normalizePcm,label:label};
});
