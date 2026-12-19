// v113 check — Groq word-timestamp alignment evidence.
// VERIFIED sirf identity accept + independent ASR>=85% +
// alignment coverage>=90% + audio windows checked>=80% par.
const fs=require('fs');let pass=0,fail=0;
const t=(n,c)=>{c?pass++:(fail++,console.log('FAIL',n));};
const M=require('../music-sync.js'),A=require('../independent-asr.js');
const app=fs.readFileSync('app.js','utf8'),index=fs.readFileSync('index.html','utf8'),
 sw=fs.readFileSync('sw.js','utf8'),ver=JSON.parse(fs.readFileSync('version.json','utf8')),
 adapter=fs.readFileSync('independent-asr.js','utf8');
t('version 113',+ver.version >= 116&&app.includes("APP_VERSION = '"+ver.version+"'")&&
 index.includes('app.js?v='+ver.version)&&sw.includes('cache-v'+ver.version)&&!index.includes('?v=113'));
t('keys preserve',app.includes('lcv_api_keys_v1')&&
 !/localStorage\.(getItem|setItem|removeItem|clear)/.test(adapter));
const txt='oh i baby i am dancing in the dark with you between my arms';
const w=(s,off=0)=>s.split(' ').map((x,i)=>({w:x,start:off+i,end:off+i+0.8,line:0}));
const lyr=w(txt);
const groq=(words,extra={})=>Object.assign({ok:true,independent:true,mock:false,
 provider:'groq',model:'whisper-large-v3-turbo',label:'Groq Whisper',
 words:words,timedWords:true},extra);
const evOf=(result)=>A.buildIndependentEvidence(
 {lyricWords:lyr,result:result,clipLen:40,clipStart:0,musicSync:M});
// 1) Groq timed high coverage -> alignment performed, honest method
let ev=evOf(groq(w(txt)));
t('groq alignment performed',ev.forcedAlignment.performed===true&&
 ev.forcedAlignment.approximate===false&&
 ev.forcedAlignment.method==='groq-word-timestamp-alignment'&&
 ev.forcedAlignment.coverage>=0.9&&ev.forcedAlignment.confidence>=0.75);
t('independent asr high',ev.asr.independent===true&&ev.asr.matchRatio>=0.85);
// 2) VERIFIED full evidence
const windows=Array.from({length:80},()=>({rms:0.2}));
let v=M.validateLyricsAudio({words:lyr,title:'Perfect',timingSource:'synced',
 identity:{verdict:'accept',confidence:96},windows:windows,evidence:ev});
t('VERIFIED full evidence',v.status==='VERIFIED'&&v.verified===true&&v.hardCap===100&&
 v.verification.missing.length===0);
// 3) Gemini untimed -> approximate, UNVERIFIED
ev=evOf({ok:true,independent:true,mock:false,provider:'gemini',model:'g',
 label:'Gemini',words:w(txt).map(x=>({w:x.w,start:null,end:null})),timedWords:false});
t('gemini approximate',ev.forcedAlignment.performed===false&&ev.forcedAlignment.approximate===true);
v=M.validateLyricsAudio({words:lyr,title:'Perfect',timingSource:'synced',
 identity:{verdict:'accept',confidence:96},windows:windows,evidence:ev});
t('gemini UNVERIFIED cap89',v.status==='UNVERIFIED'&&v.hardCap===89&&
 v.verification.missing.includes('forced-alignment'));
// 4) Mock Groq -> independent nahi, alignment nahi
ev=evOf(groq(w(txt),{mock:true,independent:false}));
t('mock not alignment',ev.asr.independent===false&&ev.forcedAlignment.performed===false);
// 5) Low coverage -> approximate
ev=evOf(groq(w('oh i baby completely different words here now today yes no maybe')));
t('low coverage approximate',ev.forcedAlignment.performed===false);
// 6) Timing shift median bada -> alignment threshold fail
ev=evOf(groq(w(txt,3)));
t('shifted median no alignment',ev.forcedAlignment.performed===false&&
 ev.forcedAlignment.medianAnchorDeltaSec>0.8);
// 7) No audio windows -> VERIFIED nahi chahe ASR+alignment ho
ev=evOf(groq(w(txt)));
v=M.validateLyricsAudio({words:lyr,title:'Perfect',timingSource:'synced',
 identity:{verdict:'accept',confidence:96},windows:[],evidence:ev});
t('no windows UNVERIFIED',v.status==='UNVERIFIED'&&
 v.verification.missing.includes('audio-windows'));
// 8) Identity low -> VERIFIED nahi
v=M.validateLyricsAudio({words:lyr,title:'Perfect',timingSource:'synced',
 identity:{verdict:'warn',confidence:60},windows:windows,evidence:ev});
t('identity low UNVERIFIED',v.status!=='VERIFIED');
// 9) Fake method performed claim -> alignOk nahi
const fake=JSON.parse(JSON.stringify(ev));
fake.forcedAlignment.method='made-up-alignment';
v=M.validateLyricsAudio({words:lyr,title:'Perfect',timingSource:'synced',
 identity:{verdict:'accept',confidence:96},windows:windows,evidence:fake});
t('fake method blocked',v.status==='UNVERIFIED'&&
 v.verification.missing.includes('forced-alignment'));
// 10) App status honest wiring
t('app status alignment',app.includes('Groq word-timestamp alignment coverage')&&
 app.includes('word-timestamp alignment threshold pura nahi'));

// 11) Signed offset measurement (sirf measure, auto-shift nahi).
// Definition: signed = heardTime - lyricTime. Lyrics 0.8s LATE
// (lyric time heard se 0.8 baad) => signed -0.8, direction
// lyrics-late. Lyrics 0.6s EARLY => signed +0.6, lyrics-early.
const base='kalyani nee en manassil vannu thirike varumo nee ente';
const evShift=(lyrOff,heardOff)=>M.buildAsrEvidence(
 {lyricWords:w(base,lyrOff),asrWords:w(base,heardOff),clipLen:40});
let fa=evShift(2.8,2).forcedAlignment;
t('signed lyrics late 0.8',fa.signedMedianOffsetSec===-0.8&&
 fa.offsetDirection==='lyrics-late'&&fa.medianAnchorDeltaSec===0.8&&
 fa.within035Pct===0&&fa.offsetSpreadSec===0&&fa.anchors>=5);
fa=evShift(2,2.6).forcedAlignment;
t('signed lyrics early 0.6',fa.signedMedianOffsetSec===0.6&&
 fa.offsetDirection==='lyrics-early'&&fa.within035Pct===0);
t('offset definition honest',/heardTime-lyricTime/.test(fa.offsetDefinition)&&
 /positive=lyrics early/.test(fa.offsetDefinition)&&
 /auto-shift nahi/.test(fa.offsetDefinition));
// in-sync: chhote +/- shifts, median ~0, sab 0.35 ke andar
const shifts=[-0.1,0,0.1,-0.05,0.05,0,0.1,-0.1,0,0];
fa=M.buildAsrEvidence({lyricWords:w(base,2),
 asrWords:base.split(' ').map((x,i)=>({w:x,start:2+i+shifts[i],end:2.8+i+shifts[i]})),
 clipLen:40}).forcedAlignment;
t('signed in-sync',fa.offsetDirection==='in-sync'&&
 Math.abs(fa.signedMedianOffsetSec)<=0.05&&fa.within035Pct===100&&
 fa.offsetSpreadSec>0&&fa.offsetSpreadSec<=0.2);
// mixed spread/within: deltas 0,0,0,1,1 => within 60%, p90-p10=1
const mix='one two three four five';
fa=M.buildAsrEvidence({lyricWords:w(mix,2),
 asrWords:mix.split(' ').map((x,i)=>({w:x,start:2+i+(i>=3?1:0),end:2.8+i+(i>=3?1:0)})),
 clipLen:40}).forcedAlignment;
t('spread+within035 mixed',fa.within035Pct===60&&fa.offsetSpreadSec===1&&
 fa.offsetDirection==='in-sync');
// too few anchors: direction claim nahi, insufficient honest
fa=M.buildAsrEvidence({lyricWords:w('tum hi ho',2),
 asrWords:w('tum hi ho',3),clipLen:40}).forcedAlignment;
t('too few anchors insufficient',fa.anchors===3&&
 fa.offsetDirection==='insufficient-anchors'&&fa.signedMedianOffsetSec===1);
// untimed heard: koi anchor nahi, signed null (fake 0 nahi)
fa=M.buildAsrEvidence({lyricWords:w(base,2),
 asrWords:base.split(' ').map(x=>({w:x,start:null,end:null})),
 clipLen:40}).forcedAlignment;
t('untimed signed null',fa.anchors===0&&fa.signedMedianOffsetSec===null&&
 fa.offsetSpreadSec===null&&fa.within035Pct===null&&
 fa.offsetDirection==='insufficient-anchors');
// split/joined anchor bhi counted: joined enmanassil + split
// thiri ke, heard sab +0.5 => 6 anchors, signed +0.5 early
const lyrSJ=[['kalyani',2],['nee',3],['en',4],['manassil',5],['vannu',6],['thirike',7],['varumo',8]]
 .map(a=>({w:a[0],start:a[1],end:a[1]+0.8}));
const heardSJ=[['kalyani',2.5],['nee',3.5],['enmanassil',4.5],['vannu',6.5],['thiri',7.5],['ke',7.9],['varumo',8.5]]
 .map(a=>({w:a[0],start:a[1],end:a[1]+0.4}));
fa=M.buildAsrEvidence({lyricWords:lyrSJ,asrWords:heardSJ,clipLen:40}).forcedAlignment;
t('split/joined anchors signed',fa.anchors===6&&
 fa.signedMedianOffsetSec===0.5&&fa.offsetDirection==='lyrics-early');
// Groq alignOk reconstruction me signed fields preserve
ev=evOf(groq(w(txt,0.4)));
t('groq signed preserved',ev.forcedAlignment.performed===true&&
 ev.forcedAlignment.signedMedianOffsetSec===0.4&&
 ev.forcedAlignment.offsetDirection==='lyrics-early'&&
 ev.forcedAlignment.within035Pct===0);
// UI wiring: offset line Hinglish, sirf measurement, koi naya panel nahi
t('app offset UI wiring',app.includes('timing offset')&&
 app.includes('lyrics pehle/early aa rahe')&&
 app.includes('lyrics baad me/late aa rahe')&&
 app.includes('sirf measurement')&&
 app.includes('anchors kam'));

console.log(`v113_check ${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
