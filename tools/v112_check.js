// v112 check — node tools/v112_check.js
// KALYANI match 32%: Malayalam/Tamil/Telugu/Kannada/Bengali script
// transliteration, phonetic Roman variants, split/joined LCS,
// honest denominator/coverage/precision. Wrong song low rahe,
// repeated chorus inflate na ho, unsupported UNVERIFIED rahe.
// Forced alignment abhi bhi nahi — VERIFIED/92+ claim nahi.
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
const w=(txt,off=0)=>txt.split(' ').map((x,i)=>({w:x,start:off+i,end:off+i+0.8}));
const evOf=(lyr,heard,clipLen=40)=>M.buildAsrEvidence(
 {lyricWords:w(lyr),asrWords:w(heard),clipLen:clipLen});
// 1) Hindi Roman vs Urdu + Devanagari high (purana raasta safe)
let ev=evOf('tere liye hi jiya main khud ko jo yun de diya hai',
 'تیرے لیے ہی جیا میں خود کو جو یوں دے دیا ہے');
t('hindi roman vs urdu high',ev&&ev.asr.matchRatio>=0.8);
ev=evOf('kesariya tera ishq hai piya rang jaaun jo main haath lagaaun',
 'केसरिया तेरा इश्क़ है पिया रंग जाऊं जो मैं हाथ लगाऊं');
t('hindi roman vs devanagari high',ev&&ev.asr.matchRatio>=0.85);
// 2) KALYANI-like synthetic: Malayalam script heard (v111 me 0%,
//    heard canon 0 tha) ab Roman lyric se high match
const lyrMl='kalyani nee en manassil vannu thirike varumo nee ente pranayam aanu';
ev=evOf(lyrMl,'കല്യാണി നീ എൻ മനസ്സിൽ വന്നു തിരികെ വരുമോ നീ എന്റെ പ്രണയം ആണ്');
t('kalyani-like malayalam script high',ev.asr.matchRatio>=0.85&&
 ev.asr.diagnostics.heardScript==='malayalam'&&ev.asr.diagnostics.heardCanon>=10);
// 3) KALYANI-like Roman variants: elongated vowel, joined
//    (enmanassil), split (thiri ke), nasal ending — improved
ev=evOf(lyrMl+' mazha peyyunnu neram',
 'kalyaani ni enmanassil vannu thiri ke varumoo ni ente praanayam aaanu mazha peyunnu neram');
t('kalyani-like roman variants high',ev.asr.matchRatio>=0.9&&ev.asr.coverage>=0.9);
// 4) Tamil/Telugu/Kannada/Bengali script vs Roman
t('tamil script match',evOf('nee thaan en kaadhal','நீ தான் என் காதல்').asr.matchRatio>=0.85);
t('telugu script match',evOf('nee prema naa manasu','నీ ప్రేమ నా మనసు').asr.matchRatio>=0.85);
t('kannada script match',evOf('neenu nanna preeti','ನೀನು ನನ್ನ ಪ್ರೀತಿ').asr.matchRatio>=0.85);
t('bengali script match',evOf('tumi amar bhalobasa','তুমি আমার ভালোবাসা').asr.matchRatio>=0.85);
// 5) phonetic variants: zh/l, aspirate, voicing, nasal ending
t('phonetic zh/aspirate/voicing/nasal',
 M.tokenEq('mazha','mala')&&M.tokenEq('thirike','tirike')&&
 M.tokenEq('kadhal','katal')&&M.tokenEq('nahin','nahi')&&
 M.tokenEq('pranayam','pranayan')&&M.tokenEq('zindagi','jindagi'));
// 6) wrong song low hi rahe (phonetic se inflate nahi)
ev=evOf(lyrMl,'tere liye hi jiya main khud ko jo yun de diya hai kesariya tera ishq hai piya');
t('wrong song stays low',ev.asr.matchRatio<=0.2&&ev.asr.coverage<=0.2);
ev=evOf('kesariya tera ishq hai piya','completely different english words here now');
t('wrong english stays low',ev.asr.matchRatio<0.34);
// function words phonetic se match nahi (hai/ho/hi, ni/hi)
t('function words no false eq',!M.tokenEq('hai','ho')&&!M.tokenEq('ni','hi')&&
 !M.tokenEq('dil','dal')&&!M.tokenEq('man','manasil'));
// 7) repeated chorus: ek heard chorus do lyric chorus ko
//    inflate nahi karega — coverage ~aadha, matched<=heard
const chorus='kalyani nee en manassil vannu';
ev=evOf(chorus+' '+chorus,chorus);
t('repeated chorus no inflate',ev.asr.coverage<=0.55&&
 ev.asr.matched<=ev.asr.heardWords&&ev.asr.matchRatio<=1);
// 8) denominator/coverage/precision sach me report
ev=evOf(chorus+' thirike varumo',chorus);
t('denominator honest',ev.asr.denominator===Math.min(ev.asr.lyricWords,ev.asr.heardWords)&&
 ev.asr.coverage<1&&ev.asr.precision===1&&
 ev.asr.diagnostics.denominator===ev.asr.denominator);
// 9) empty/unsupported: evidence match 0, UNVERIFIED cap 89,
//    forced alignment performed nahi
ev=evOf('tum hi ho','你好 世界 谢谢');
t('unsupported script honest',ev&&ev.asr.matchRatio===0&&
 ev.asr.diagnostics.droppedUnsupportedHeard===3&&!!ev.asr.diagnostics.reason);
t('empty null',M.buildAsrEvidence({lyricWords:[],asrWords:w('tum hi')})===null&&
 M.buildAsrEvidence({lyricWords:w('tum hi'),asrWords:[]})===null);
const real={ok:true,mock:false,fake:false,independent:true,provider:'groq',
 model:'whisper-large-v3-turbo',label:'Groq Whisper',timedWords:true,
 words:w('കല്യാണി നീ എൻ മനസ്സിൽ വന്നു തിരികെ വരുമോ നീ എന്റെ പ്രണയം ആണ്')};
ev=A.buildIndependentEvidence({lyricWords:w(lyrMl),result:real,musicSync:M,clipLen:40});
t('independent malayalam evidence, groq alignment',ev&&ev.asr.independent===true&&
 ev.asr.matchRatio>=0.85&&ev.forcedAlignment.performed===true&&ev.forcedAlignment.method==='groq-word-timestamp-alignment');
const lv=M.validateLyricsAudio({words:w(lyrMl).map(x=>({w:x.w,start:x.start,end:x.end})),
 identity:{verdict:'accept',confidence:90},timingSource:'synced',
 windows:Array.from({length:44},()=>({rms:0.2})),winSec:0.25,
 evidence:{asr:ev.asr,forcedAlignment:ev.forcedAlignment}});
t('full evidence VERIFIED cap100',lv.status==='VERIFIED'&&lv.hardCap===100&&lv.verified===true);
// 10) prompt hint regional Roman, lyrics prompt me kabhi nahi
const gr=A.buildGroqRequest('gsk_testkey123456',new Uint8Array([1,2,3]),{});
t('groq regional roman hint no lyrics',/Malayalam/.test(gr.init.body.get('prompt')||'')&&
 /Roman letters/.test(gr.init.body.get('prompt')||'')&&
 !(gr.init.body.get('prompt')||'').toLowerCase().includes('kalyani'));

// 11) language hint lyrics se (code/name hi, lyric text kabhi nahi)
t('hint malayalam roman',M.asrLanguageHint(lyrMl).code==='ml');
t('hint kannada roman',M.asrLanguageHint('neenu nanna preeti nanna kanasu bantu').code==='kn');
t('hint tamil roman',M.asrLanguageHint('nee thaan en kaadhal unnai ninaivu').code==='ta');
t('hint telugu roman',M.asrLanguageHint('nee prema naa manasu nenu nuvvu').code==='te');
t('hint bengali roman',M.asrLanguageHint('tumi amar bhalobasa ami tomar mon').code==='bn');
t('hint hindi roman',M.asrLanguageHint('tere liye hi jiya main khud ko jo yun de diya hai').code==='hi');
t('hint malayalam script',M.asrLanguageHint('കല്യാണി നീ എൻ മനസ്സിൽ').code==='ml');
t('hint english',M.asrLanguageHint('you and your heart tonight never without feeling').code==='en');
t('hint unknown null',M.asrLanguageHint('xyz abc')===null);
const gr2=A.buildGroqRequest('gsk_testkey123456',new Uint8Array([1,2,3]),
 {language:'ml',languageName:'Malayalam'});
t('groq language hint wired',gr2.init.body.get('language')==='ml'&&
 /song language is Malayalam/.test(gr2.init.body.get('prompt')||'')&&
 !(gr2.init.body.get('prompt')||'').toLowerCase().includes('manassil'));
const gm=A.buildGeminiRequest('AIza_testkey123456',new Uint8Array([1,2,3]),
 {languageName:'Kannada'});
t('gemini language hint wired',/song language is Kannada/.test(gm.init.body)&&
 !gm.init.body.toLowerCase().includes('manassil'));
t('app hint wiring manual wins',app.includes('asrLanguageHint')&&
 app.includes('manualLang'));

console.log(`v112_check ${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
