/* v106 segment recovery + confidence. Pure, testable.
   Evidence bina correction nahi, original kabhi overwrite nahi,
   bounded retries, unresolved = approval block. Fake VERIFIED nahi. */
(function(root){'use strict';
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function classify(seg){
  seg=seg||{};var ev=seg.evidence||{};
  var identity=!!ev.identityOk, asr=ev.asrMatch!=null?+ev.asrMatch:null,
      align=ev.alignConfidence!=null?+ev.alignConfidence:null,
      audio=ev.audioCoverage!=null?+ev.audioCoverage:null;
  var mismatch=!!seg.mismatch||(asr!=null&&asr<0.6);
  var level,status;
  if(mismatch){level='UNRESOLVED';status='UNRESOLVED';}
  else if(identity&&asr!=null&&asr>=0.85&&align!=null&&align>=0.75&&audio!=null&&audio>=0.8){level='HIGH';status='VERIFIED';}
  else if(asr!=null||align!=null||audio!=null){level='MEDIUM';status='UNCERTAIN';}
  else{level='LOW';status='UNCERTAIN';}
  var conf=level==='HIGH'?Math.round(clamp((asr+align+audio)/3,0,1)*100)
    :level==='MEDIUM'?Math.min(74,Math.round(((asr||0)+(align||0)+(audio||0))/3*100)+20)
    :level==='LOW'?Math.min(49,+(seg.confidence||30)):Math.min(59,+(seg.confidence||40));
  return{index:seg.index,start:seg.start,end:seg.end,level:level,status:status,confidence:conf,
    verified:status==='VERIFIED',blocksApproval:status!=='VERIFIED',
    reason:mismatch?'mismatch unresolved':status==='VERIFIED'?'identity+ASR+alignment+audio evidence':'evidence incomplete — verified nahi'};
}
function classifyAll(segments){var out=(segments||[]).map(classify);
  return{segments:out,verified:out.filter(function(s){return s.verified;}).length,
    unresolved:out.filter(function(s){return s.status==='UNRESOLVED';}).length,
    uncertain:out.filter(function(s){return s.status==='UNCERTAIN';}).length,
    allVerified:out.length>0&&out.every(function(s){return s.verified;}),
    blocksApproval:!out.length||out.some(function(s){return s.blocksApproval;})};}
/* Bounded recovery: har segment maxAttempts (default 2). Correction sirf
   tab jab proposed evidence threshold pass kare; original history me. */
function recoverSegment(seg,attemptFn,opts){
  opts=opts||{};var max=opts.maxAttempts||2,threshold=opts.threshold!=null?opts.threshold:0.85;
  var history=[],current=Object.assign({},seg),original=seg.text||seg.lyrics||'';
  var before=classify(current);
  function step(n){
    if(n>=max||before.status==='VERIFIED')
      return Promise.resolve({segment:current,originalText:original,correctedText:current.text||original,
        status:before.status,confidenceBefore:before.confidence,confidenceAfter:classify(current).confidence,
        attempts:n,history:history,exhausted:n>=max&&before.status!=='VERIFIED'});
    return Promise.resolve().then(function(){return attemptFn(current,n);}).then(function(prop){
      prop=prop||{};var ev=prop.evidence||{};
      var score=ev.asrMatch!=null?+ev.asrMatch:(prop.confidence!=null?+prop.confidence/100:0);
      var accepted=!!prop.text&&score>=threshold&&prop.text!==current.text;
      history.push({attempt:n+1,originalText:current.text||original,proposedText:prop.text||null,
        accepted:accepted,score:score,reason:accepted?'evidence threshold pass':'evidence kam — original rakha',
        start:current.start,end:current.end,at:new Date().toISOString()});
      if(accepted)current=Object.assign({},current,{text:prop.text,evidence:Object.assign({},current.evidence,ev),mismatch:false});
      before=classify(current);
      return step(n+1);
    }).catch(function(e){history.push({attempt:n+1,accepted:false,reason:'recovery error: '+((e&&e.message)||e),start:current.start,end:current.end});
      return step(n+1);});
  }
  return step(0);
}
var api={classify:classify,classifyAll:classifyAll,recoverSegment:recoverSegment};
root.LCVRecovery=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
