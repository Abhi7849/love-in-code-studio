// v110 check — node tools/v110_check.js
// Live Kesariya bug: Roman lyrics vs Devanagari ASR exact match 0,
// evidence null. Ab transliteration+fold+fuzzy, zero-match honest.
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
const words=(txt,dt=0.5)=>txt.split(' ').map((w,i)=>({w,start:i*dt,end:i*dt+0.4,line:0}));
// Kesariya: Roman lyrics, Devanagari ASR (live case)
let lyr=words('kesariya tera ishq hai piya rang jaaun jo main haath lagaaun');
let heard=words('केसरिया तेरा इश्क़ है पिया रंग जाऊं जो मैं हाथ लगाऊं');
let ev=M.buildAsrEvidence({lyricWords:lyr,asrWords:heard,clipLen:49});
t('kesariya devanagari match',ev&&ev.asr.matchRatio>=0.9&&ev.asr.matched>=10);
t('transliteration tokens',M.canonTokens('केसरिया').join()===M.canonTokens('kesariya').join()&&
 M.canonTokens('इश्क़').join()===M.canonTokens('ishq').join());
// spelling variants
ev=M.buildAsrEvidence({lyricWords:words('tum hi ho mere dil ki dhadkan'),
 asrWords:words('तुम ही हो मेरे दिल की धड़कन'),clipLen:30});
t('tum hi ho devanagari',ev.asr.matchRatio>=0.85);
// fuzzy / variant spellings Roman
ev=M.buildAsrEvidence({lyricWords:words('mohabbat hai ye jeene ki wajah'),
 asrWords:words('mohabat hai yeh jeene ki vajah'),clipLen:30});
t('roman spelling variants fuzzy',ev.asr.matchRatio>=0.8);
// snake_case / multi-word flatten
ev=M.buildAsrEvidence({lyricWords:[{w:'rang_jaaun',start:0,end:1},{w:'jo main',start:1,end:2}],
 asrWords:words('रंग जाऊं जो मैं'),clipLen:30});
t('snake/multiword flatten',ev.asr.matchRatio===1&&ev.asr.lyricWords===4);
// clip words filter: clip ke bahar ke lyric words match kharab nahi karte
lyr=words('kesariya tera ishq hai piya');lyr.push({w:'baharwala',start:80,end:81});
ev=M.buildAsrEvidence({lyricWords:lyr,asrWords:words('केसरिया तेरा इश्क़ है पिया'),clipLen:49});
t('clip words filter',ev.asr.lyricWords===5&&ev.asr.matchRatio===1);
// zero match: evidence banta hai, match 0 honest (null nahi)
ev=M.buildAsrEvidence({lyricWords:words('kesariya tera ishq'),asrWords:words('completely different english words here'),clipLen:30});
t('zero match honest evidence',ev&&ev.asr.matchRatio<0.34&&ev.asr.performed===true);
// empty -> null
t('empty null',M.buildAsrEvidence({lyricWords:[],asrWords:heard})===null&&
 M.buildAsrEvidence({lyricWords:lyr,asrWords:[]})===null);
// independent evidence Devanagari par bhi banta hai, forced abhi bhi nahi
const real={ok:true,mock:false,fake:false,independent:true,provider:'groq',
 model:'whisper-large-v3-turbo',label:'Groq Whisper',timedWords:true,
 words:words('केसरिया तेरा इश्क़ है पिया रंग जाऊं जो मैं हाथ लगाऊं')};
ev=A.buildIndependentEvidence({lyricWords:words('kesariya tera ishq hai piya rang jaaun jo main haath lagaaun'),
 result:real,musicSync:M,clipLen:49});
t('independent kesariya evidence',ev&&ev.asr.independent===true&&ev.asr.matchRatio>=0.9&&
 ev.forcedAlignment.performed===true);
const win=Array.from({length:24},()=>({rms:0.2}));
const v=M.validateLyricsAudio({words:words('kesariya tera ishq hai piya rang jaaun jo main haath lagaaun'),
 identity:{confidence:100,verdict:'accept'},timingSource:'synced',
 audio:{windows:win},evidence:ev});
t('full evidence VERIFIED cap100',v.status==='VERIFIED'&&v.hardCap===100&&
 !v.verification.missing.includes('independent-asr'));
// script hint prompt, lyrics prompt me nahi
const gr=A.buildGroqRequest('gsk_test123',A.encodeWav(new Float32Array(1600),16000),{});
t('groq script hint no lyrics',/Roman letters/.test(gr.init.body.get('prompt')||'')&&
 !(gr.init.body.get('prompt')||'').includes('kesariya'));
const ge=A.buildGeminiRequest('AIzaTest123',A.encodeWav(new Float32Array(1600),16000),{});
t('gemini roman hint',ge.init.body.includes('Roman letters'));
t('app clipLen+counts status',app.includes('clipLen: S.len')&&app.includes('words mile par lyrics tokens'));
console.log(`v110_check ${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
