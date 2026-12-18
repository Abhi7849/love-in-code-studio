/* v106 final rendered validation. Final file inspect nahi = NOT APPROVED.
   Pre-render ko final kabhi nahi bolenge. Stale hash se purana result invalid. */
(function(root){'use strict';
function hash(s){s=String(s||'');var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(16);}
function signature(p){p=p||{};return hash([p.audioId||'',p.lyricsHash||hash(p.lyrics||''),p.clipStart,p.clipEnd,p.speed||1,p.language||'',p.alignmentHash||''].join('|'));}
function validate(input){
  input=input||{};var proj=input.project||{},fin=input.final||null,issues=[];
  var sig=signature(proj);
  if(!fin||!fin.inspected)return{ok:false,status:'NOT_APPROVED',inspected:false,signature:sig,
    issues:[{severity:'major',what:'Final rendered file inspect nahi hua — final validation nahi, APPROVED nahi'}]};
  if(fin.signature&&fin.signature!==sig)issues.push({severity:'critical',what:'Stale final result — audio/lyrics/clip/speed badla, dobara render+validate karo'});
  if(!fin.hasAudio)issues.push({severity:'critical',what:'Final file me audio nahi'});
  if(fin.durationSec&&proj.durationSec&&Math.abs(fin.durationSec-proj.durationSec)>0.75)
    issues.push({severity:'critical',what:'Final duration mismatch '+fin.durationSec+'s vs project '+proj.durationSec+'s'});
  if(fin.audioDurationSec&&fin.durationSec&&Math.abs(fin.audioDurationSec-fin.durationSec)>0.75)
    issues.push({severity:'major',what:'Audio/video duration mismatch final file me'});
  var subs=fin.subtitles||proj.subtitles||[];
  if(!subs.length)issues.push({severity:'major',what:'Final subtitles/events nahi mile — lyrics coverage verify nahi'});
  var prevEnd=-1,covered=0;
  subs.forEach(function(s,i){
    if(s.end<=s.start)issues.push({severity:'major',at:s.start,what:'Subtitle '+(i+1)+' end<=start'});
    if(s.start<prevEnd-0.01)issues.push({severity:'minor',at:s.start,what:'Subtitle overlap '+(i+1)});
    if(fin.durationSec&&s.end>fin.durationSec+0.25)issues.push({severity:'major',at:s.start,what:'Subtitle final duration ke bahar (clipping)'});
    if(s.instrumental&&s.text)issues.push({severity:'major',at:s.start,what:'Instrumental section me lyric text'});
    prevEnd=Math.max(prevEnd,s.end);covered+=Math.max(0,s.end-s.start);
  });
  if(fin.clipping)issues.push({severity:'major',what:'Final audio clipping'});
  if(fin.blackFrames)issues.push({severity:'minor',what:'Black frames mile: '+fin.blackFrames});
  var critical=issues.some(function(x){return x.severity==='critical';});
  var major=issues.some(function(x){return x.severity==='major';});
  return{ok:!critical&&!major,status:critical?'FAILED':major?'NOT_APPROVED':'FINAL_VALIDATED',
    inspected:true,signature:sig,issues:issues,subtitleCount:subs.length,
    coverageSec:Math.round(covered*100)/100,
    honesty:'Final file probe/subtitle events par hai; rendered vocal ASR re-check provider bina nahi — woh alag evidence hai'};
}
var api={validate:validate,signature:signature,hash:hash};
root.LCVFinalValidate=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
