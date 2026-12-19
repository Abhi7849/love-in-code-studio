// v108 check — node tools/v108_check.js
const fs=require('fs');let pass=0,fail=0;const t=(n,c)=>{c?pass++:(fail++,console.log('FAIL',n));};
const M=require('../music-sync.js');
const app=fs.readFileSync('app.js','utf8'),index=fs.readFileSync('index.html','utf8'),
 sw=fs.readFileSync('sw.js','utf8'),ver=JSON.parse(fs.readFileSync('version.json','utf8'));
t('version 113',+ver.version >= 116&&app.includes("APP_VERSION = '"+ver.version+"'")&&index.includes('app.js?v='+ver.version)&&sw.includes('cache-v'+ver.version)&&!index.includes('?v=113'));
t('keys preserve',app.includes('lcv_api_keys_v1'));
t('app wires evidence clip-guarded',app.includes('buildAsrEvidence')&&app.includes('asrEvidenceClip === S.start'));
const lyr='tum hi ho mere dil ki dhadkan'.split(' ').map((w,i)=>({w,start:i*0.5,end:i*0.5+0.4,line:0,timingMethod:'asr-timestamp'}));
const heard=lyr.map(w=>({w:w.w,start:w.start+0.1,end:w.end+0.1}));
const ev=M.buildAsrEvidence({lyricWords:lyr,asrWords:heard,lyricsFromAsr:false,model:'Xenova/whisper-tiny'});
t('evidence built',!!ev&&ev.asr.performed&&ev.asr.matchRatio===1&&ev.asr.independent===false);
t('alignment approximate honest',ev.forcedAlignment.approximate===true&&ev.forcedAlignment.performed===false&&/forced alignment nahi/.test(ev.forcedAlignment.label));
t('anchor delta measured',Math.abs(ev.forcedAlignment.medianAnchorDeltaSec-0.1)<0.01);
const win=Array.from({length:16},()=>({rms:0.2}));
let v=M.validateLyricsAudio({words:lyr,identity:{confidence:95,verdict:'accept'},timingSource:'asr',audio:{windows:win},evidence:ev});
t('whisper evidence still UNVERIFIED cap89',v.status==='UNVERIFIED'&&v.hardCap===89&&!v.verified);
t('missing lists independent+forced',v.verification.missing.includes('independent-asr')&&v.verification.missing.includes('forced-alignment'));
t('evidence string honest',/whisper match 100%/.test(v.evidence)&&/approximate/.test(v.evidence));
t('segment not verified',v.segments.every(s=>s.status!=='verified'));
// self-check (lyrics from whisper) weaker
const evSelf=M.buildAsrEvidence({lyricWords:lyr,asrWords:heard,lyricsFromAsr:true});
t('self-check flagged',evSelf.asr.selfCheck===true);
v=M.validateLyricsAudio({words:lyr,identity:{confidence:95,verdict:'accept'},timingSource:'asr',audio:{windows:win},evidence:evSelf});
t('self-check UNVERIFIED',v.status==='UNVERIFIED'&&v.confidence<=74);
// wrong lyrics vs heard -> low match, no verified
const wrong='xyz abc pqr stu vwx yza bcd'.split(' ').map((w,i)=>({w,start:i*0.5,end:i*0.5+0.4,line:0}));
const evWrong=M.buildAsrEvidence({lyricWords:wrong,asrWords:heard,lyricsFromAsr:false});
t('wrong lyrics low match',evWrong.asr.matchRatio<0.3);
v=M.validateLyricsAudio({words:wrong,identity:{confidence:95,verdict:'accept'},timingSource:'asr',audio:{windows:win},evidence:evWrong});
t('wrong lyrics not verified',v.status!=='VERIFIED');
// approximate alignment masquerading as performed must not count
const fake={asr:{performed:true,independent:true,matchRatio:0.99},
 forcedAlignment:{performed:true,approximate:true,coverage:1,confidence:1}};
v=M.validateLyricsAudio({words:lyr,identity:{confidence:95,verdict:'accept'},timingSource:'asr',audio:{windows:win},evidence:fake});
t('approximate-as-performed blocked',v.status==='UNVERIFIED');
// empty inputs null
t('empty evidence null',M.buildAsrEvidence({lyricWords:[],asrWords:heard})===null&&M.buildAsrEvidence({})===null);
// repeated chorus LCS order
const rep='aa bb aa bb'.split(' ').map((w,i)=>({w,start:i,end:i+0.4,line:i<2?0:1}));
const evRep=M.buildAsrEvidence({lyricWords:rep,asrWords:rep,lyricsFromAsr:false});
t('repeated chorus match',evRep.asr.matchRatio===1&&evRep.asr.matched===4);
console.log(`v108_check ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
