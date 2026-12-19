// v111 check — node tools/v111_check.js
// Live Tum Hi Ho 3:23-4:03 ASR match 0%: Urdu script strip,
// absolute clip-time filter, stale judgeWords attempt lock.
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
const w=(txt,off=0,dt=1)=>txt.split(' ').map((x,i)=>({w:x,start:off+i*dt,end:off+i*dt+0.8}));
// Tum Hi Ho segment, Roman lyrics absolute time, Urdu heard clip-relative
let ev=M.buildAsrEvidence({
 lyricWords:w('tere liye hi jiya main khud ko jo yun de diya hai',203),
 asrWords:w('تیرے لیے ہی جیا میں خود کو جو یوں دے دیا ہے'),
 clipLen:40,clipStart:203});
t('tum hi ho urdu match',ev&&ev.asr.matchRatio>=0.8);
t('absolute lyric corrected',ev.asr.diagnostics.lyricAbsoluteTimeCorrected===true&&
 ev.asr.diagnostics.droppedLyricOutsideClip===0);
t('diagnostics heard sample/count/script',ev.asr.diagnostics.heardRaw===12&&
 ev.asr.diagnostics.heardCanon===12&&ev.asr.diagnostics.heardScript==='urdu'&&
 ev.asr.heardSample.includes('تیرے'));
// heard absolute time bhi correct
ev=M.buildAsrEvidence({lyricWords:w('tum hi ho mere dil ki dhadkan'),
 asrWords:w('تم ہی ہو میرے دل کی دھڑکن',203),clipLen:40,clipStart:203});
t('heard absolute corrected',ev.asr.diagnostics.heardAbsoluteTimeCorrected===true&&
 ev.asr.matchRatio>=0.8);
// clip bahar heard drop+count, negative bhi
let heard=w('tum hi ho');heard.push({w:'bahar',start:90,end:91},{w:'pehle',start:-5,end:-4});
ev=M.buildAsrEvidence({lyricWords:w('tum hi ho'),asrWords:heard,clipLen:40,clipStart:203});
t('heard outside dropped counted',ev.asr.diagnostics.droppedHeardOutsideClip===2&&
 ev.asr.matchRatio===1);
// instrumental/hallucination: heard english, match 0 + reason + sample
ev=M.buildAsrEvidence({lyricWords:w('tere liye hi jiya main'),
 asrWords:w('thank you for watching subscribe'),clipLen:40,clipStart:203});
t('zero match diagnostics reason',ev.asr.matchRatio===0&&
 /match nahi|check karo/.test(ev.asr.diagnostics.reason)&&
 ev.asr.heardSample.includes('thank'));
// canon empty script (tamil heard vs roman): evidence match0, null nahi
ev=M.buildAsrEvidence({lyricWords:w('tum hi ho'),
 asrWords:w('நீ தான் என்'),clipLen:40,clipStart:203});
// v112: Tamil ab supported (transliteration) — galat words par
// match phir bhi 0, heard canon tokens ab bante hain.
t('tamil script canon, wrong words match0',ev&&ev.asr.matchRatio===0&&
 ev.asr.diagnostics.heardScript==='tamil'&&ev.asr.diagnostics.heardCanon===3);
// relative words par absolute correction galti se nahi
ev=M.buildAsrEvidence({lyricWords:w('tum hi ho mere dil'),
 asrWords:w('तुम ही हो मेरे दिल'),clipLen:40,clipStart:203});
t('relative no false correction',ev.asr.diagnostics.lyricAbsoluteTimeCorrected===false&&
 ev.asr.matchRatio>=0.8);
// independent evidence clipStart pass + urdu
const real={ok:true,mock:false,fake:false,independent:true,provider:'groq',
 model:'whisper-large-v3-turbo',label:'Groq Whisper',timedWords:true,
 words:w('تیرے لیے ہی جیا میں خود کو جو یوں دے دیا ہے')};
ev=A.buildIndependentEvidence({
 lyricWords:w('tere liye hi jiya main khud ko jo yun de diya hai',203),
 result:real,musicSync:M,clipLen:40,clipStart:203});
t('independent urdu evidence',ev&&ev.asr.independent===true&&
 ev.asr.matchRatio>=0.8&&ev.forcedAlignment.performed===false);
// app wiring: fingerprint attempt key + clipStart + diagnostics status
t('app fingerprint retry',app.includes('wfp')&&app.includes('scheduleIndependentAsr(); return;'));
t('app clipStart+diagnostics status',app.includes('clipStart: S.start')&&
 app.includes('heardSample')&&app.includes('heardScript'));
t('scriptOf',M.scriptOf('تیرے')==='urdu'&&M.scriptOf('तेरे')==='devanagari'&&
 M.scriptOf('tere')==='roman');
console.log(`v111_check ${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
