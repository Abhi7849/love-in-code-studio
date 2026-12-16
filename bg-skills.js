/* Background skills (invisible): auto quality status, error finder watch,
   auto improve safe fixes, verify-before-done. No UI, no data sent anywhere. */
(function(){'use strict';
 var report={runs:0,fixes:[],errors:0,verified:false,at:null};
 function $(id){return document.getElementById(id);}
 function run(){
   report.runs++; report.at=new Date().toISOString();
   report.errors=(window.__lcvErrors||[]).length;
   try{
     var roman=$('romanize'); if(roman&&!roman.checked){roman.checked=true;report.fixes.push('Roman ON');}
     var desk=$('layoutmode')&&$('layoutmode').value==='desktop';
     var asp=$('aspect'); if(asp&&!desk&&asp.value==='16:9'){asp.value='9:16';}
     // verify-before-done: project/lyrics/keys sane before user exports
     var lyr=$('lyrics'), make=$('make');
     report.verified=!!(lyr&&lyr.value.trim()&&make);
     report.keysSaved=0;
     try{var k=JSON.parse(localStorage.getItem('lcv_api_keys_v1')||'[]');report.keysSaved=Array.isArray(k)?k.length:0;}catch(e){}
     var h=$('improvehealth');
     if(h)h.textContent='✅ Background skills auto chal rahe hain (auto quality · error finder · auto improve · verify-before-done)\n'+
       (report.errors?'⚠️ '+report.errors+' error log me hai':'✅ Koi error nahi')+'\n'+
       '🔐 Saved keys safe: '+report.keysSaved+'\n'+(report.verified?'✅ Verify-before-done: ready':'ℹ️ Gaana/lyrics aate hi verify hoga');
   }catch(e){/* silent: background skill kabhi UI nahi rokega */}
   window.__lcvBgSkills=report;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(run,1500);});
 else setTimeout(run,1500);
 setInterval(run,60000);
 window.__lcvBgSkillsRun=run;
})();
