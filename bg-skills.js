/* Background skills (invisible): auto quality status, error finder watch,
   auto improve safe fixes, verify-before-done. No UI, no data sent anywhere. */
(function(){'use strict';
 var report={runs:0,fixes:[],errors:0,verified:false,at:null};
 function $(id){return document.getElementById(id);}
 function run(){
   if(document.visibilityState!=='visible')return; // v64: app band = kuch nahi
   report.runs++; report.at=new Date().toISOString();
   report.errors=(window.__lcvErrors||[]).length;
   try{
     // v57: user ki setting (Roman/aspect) background se force nahi hogi,
     // aur Auto Improve ki health report overwrite nahi hogi.
     // verify-before-done: project/lyrics/keys sane before user exports
     var lyr=$('lyrics'), make=$('make');
     report.verified=!!(lyr&&lyr.value.trim()&&make);
     report.keysSaved=0;
     try{var k=JSON.parse(localStorage.getItem('lcv_api_keys_v1')||'[]');report.keysSaved=Array.isArray(k)?k.length:0;}catch(e){}
     // health report sirf Auto Improve likhega (do jagah se ladai band)
   }catch(e){/* silent: background skill kabhi UI nahi rokega */}
   window.__lcvBgSkills=report;
 }
 // v64: skills sirf app open hone par active; hidden me timer bhi band
 var iv=null;
 function sync(){
   if(document.visibilityState==='visible'){ if(!iv){ setTimeout(run,800); iv=setInterval(run,60000); } }
   else if(iv){ clearInterval(iv); iv=null; }
 }
 document.addEventListener('visibilitychange',sync);
 if(window.__lcvAppGate)window.__lcvAppGate.onOpen(sync); else sync();
 window.__lcvBgSkillsRun=run;
})();
