// v114 check — Judge evidence wiring (Kesariya confidence 84 case).
// Per-segment ASR coverage + audio windows share + alignment
// anchors counted; graduated cap; uncertain segments reduce;
// VERIFIED sirf poora evidence + >=90% verified segments par.
const fs=require('fs');let pass=0,fail=0;
const t=(n,c)=>{c?pass++:(fail++,console.log('FAIL',n));};
const M=require('../music-sync.js'),A=require('../independent-asr.js');
const app=fs.readFileSync('app.js','utf8'),index=fs.readFileSync('index.html','utf8'),
 sw=fs.readFileSync('sw.js','utf8'),ver=JSON.parse(fs.readFileSync('version.json','utf8')),
 adapter=fs.readFileSync('independent-asr.js','utf8');
t('version 114',+ver.version >= 116&&app.includes("APP_VERSION = '"+ver.version+"'")&&
 index.includes('app.js?v='+ver.version)&&sw.includes('cache-v'+ver.version)&&!index.includes('?v=113'));
t('keys preserve',app.includes('lcv_api_keys_v1')&&
 !/localStorage\.(getItem|setItem|removeItem|clear)/.test(adapter));
t('recovery evidence wired',app.includes('alignConfidence: (S.asrEvidence')&&
 app.includes('audioCoverage: input.lyricsValidation.checkedRatio')&&
 !app.includes('alignConfidence: null, audioCoverage: null'));
// Kesariya-like: 4 lines x 8 words, ASR hears 3 lines perfectly,
// 1 line partially (coverage global <90, match high).
const line=(li,words,off)=>words.split(' ').map((x,i)=>({w:x,start:off+i*0.5,end:off+i*0.5+0.4,line:li,timingMethod:'line-timestamp-interpolated'}));
const L=['kesariya tera ishq hai piya rang jaaun','jo main haath lagaun din beet jaaye saari','ratiya teri khushboo se mehekta hai mann mera','dil ki dhadkan me tera hi naam basa hai'];
const lyr=[...line(0,L[0],0),...line(1,L[1],5),...line(2,L[2],10),...line(3,L[3],15)];
const heard=[...line(0,L[0],0),...line(1,L[1],5),...line(2,L[2],10),
 ...line(3,'dil ki dhadkan me kuch aur hi hai',15)];
const groq=(words)=>({ok:true,independent:true,mock:false,provider:'groq',
 model:'whisper-large-v3-turbo',label:'Groq Whisper',words,timedWords:true});
const windows=Array.from({length:100},()=>({rms:0.2}));
const id={verdict:'accept',confidence:100};
let ev=A.buildIndependentEvidence({lyricWords:lyr,result:groq(heard),clipLen:25,clipStart:40,musicSync:M});
t('segment evidence present',ev.asr.segmentEvidence.length===4&&
 ev.asr.segmentEvidence[0].coverage>=0.9&&ev.asr.segmentEvidence[3].coverage<0.9);
t('timed evidence carried or performed',(ev.forcedAlignment.performed===true||ev.forcedAlignment.timedWords===true)&&
 ev.forcedAlignment.timedWordRatio>=0.9&&ev.forcedAlignment.anchors>=5);
let v=M.validateLyricsAudio({words:lyr,title:'Kesariya',identity:id,windows,evidence:ev});
console.log('kesariya-like',v.status,'conf',v.confidence,'cap',v.hardCap,
 'verifiedShare',v.verifiedShare,'counts',JSON.stringify(v.segmentCounts),'missing',v.verification.missing);
t('confidence above flat 84 ceiling',v.confidence>84);
t('uncertain segment counted',v.segmentCounts.verified===3&&v.uncertainShare>0);
t('not fake verified (segment share <90)',v.status==='UNVERIFIED'&&v.hardCap===89&&
 v.verification.missing.includes('segment-confidence'));
t('windows checked counted',v.checkedRatio>=0.8&&v.windowsChecked>=26);
// Full evidence all lines -> VERIFIED, cap 100
ev=A.buildIndependentEvidence({lyricWords:lyr,result:groq(lyr),clipLen:25,clipStart:40,musicSync:M});
v=M.validateLyricsAudio({words:lyr,title:'Kesariya',identity:id,windows,evidence:ev});
t('full evidence VERIFIED',v.status==='VERIFIED'&&v.hardCap===100&&v.verifiedShare>=0.9);
// No windows -> UNVERIFIED even with ASR+alignment
v=M.validateLyricsAudio({words:lyr,title:'Kesariya',identity:id,windows:[],evidence:ev});
t('no windows UNVERIFIED',v.status==='UNVERIFIED'&&v.confidence<=64);
// Weak ASR -> confidence low, no inflation
const weak=line(0,'completely different words here now today yes no',0);
ev=A.buildIndependentEvidence({lyricWords:lyr,result:groq(weak),clipLen:25,clipStart:40,musicSync:M});
v=M.validateLyricsAudio({words:lyr,title:'Kesariya',identity:id,windows,evidence:ev});
t('weak asr low confidence',v.status!=='VERIFIED'&&v.confidence<=84);
// Mock -> not independent, not verified
ev=A.buildIndependentEvidence({lyricWords:lyr,result:Object.assign(groq(lyr),{mock:true,independent:false}),clipLen:25,clipStart:40,musicSync:M});
v=M.validateLyricsAudio({words:lyr,title:'Kesariya',identity:id,windows,evidence:ev});
t('mock not verified',v.status!=='VERIFIED'&&ev.asr.independent===false);
// Approximate alignment: timed evidence validate tak jaye
ev=A.buildIndependentEvidence({lyricWords:lyr,result:groq([...line(0,L[0],0),...line(1,L[1],5)]),clipLen:25,clipStart:40,musicSync:M});
t('approximate carries timed fields',ev.forcedAlignment.performed===false&&
 ev.forcedAlignment.timedWords===true&&ev.forcedAlignment.timedWordRatio>=0.9);
console.log(`v114_check ${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
