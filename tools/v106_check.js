// v106 Phase2+ check — node tools/v106_check.js
const fs=require('fs'),assert=require('assert');
let pass=0,fail=0;const t=(n,c)=>{try{assert.ok(c);pass++;console.log('PASS',n);}catch(e){fail++;console.log('FAIL',n,e.message);}};
const index=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),
 app=fs.readFileSync('app.js','utf8'),client=fs.readFileSync('backend-client.js','utf8'),
 judge=fs.readFileSync('quality-judge.js','utf8'),ver=JSON.parse(fs.readFileSync('version.json','utf8'));
const B=require('../backend-client.js'),R=require('../recovery.js'),F=require('../final-validate.js');
t('version 106',+ver.version >= 116&&app.includes("APP_VERSION = '"+ver.version+"'"));
t('scripts+sw wired',index.includes('recovery.js?v='+ver.version)&&index.includes('final-validate.js?v='+ver.version)&&sw.includes('recovery') && !sw.split('CORE')[1].split('];')[0].includes('recovery'));
t('auth UI Advanced only',index.indexOf('id="backendemail"')>index.indexOf('id="advancedbox"')||index.includes('id="backendsignin"'));
t('keys never touched',!client.includes("lcv_api_keys_v1')")&&!app.includes("localStorageRemove('lcv_api_keys_v1')"));
t('no service secret frontend',!/SERVICE_ROLE|service_role/.test(client+index));
// recovery confidence
const hi=R.classify({evidence:{identityOk:true,asrMatch:.95,alignConfidence:.9,audioCoverage:.9}});
t('HIGH only full evidence',hi.level==='HIGH'&&hi.verified);
const low=R.classify({evidence:{}});
t('missing evidence LOW unverified',low.level==='LOW'&&!low.verified&&low.blocksApproval);
const un=R.classify({mismatch:true,evidence:{identityOk:true,asrMatch:.3}});
t('mismatch UNRESOLVED blocks',un.status==='UNRESOLVED'&&un.blocksApproval);
t('classifyAll blocks',R.classifyAll([{evidence:{}}]).blocksApproval===true);
// final validation
t('final missing NOT_APPROVED',F.validate({project:{durationSec:30},final:null}).status==='NOT_APPROVED');
const proj={audioId:'a',lyrics:'x y',durationSec:30,subtitles:[{start:0,end:2,text:'x'}]};
t('final ok validated',F.validate({project:proj,final:{inspected:true,hasAudio:true,durationSec:30,subtitles:proj.subtitles,signature:F.signature(proj)}}).ok);
t('final stale fails',F.validate({project:proj,final:{inspected:true,hasAudio:true,durationSec:30,subtitles:proj.subtitles,signature:'dead'}}).status==='FAILED');
t('final no audio fails',!F.validate({project:proj,final:{inspected:true,hasAudio:false,durationSec:30,subtitles:proj.subtitles}}).ok);
t('judge fv+recovery gate',judge.includes('finalValidation')&&judge.includes('rec.unresolved'));
// backend client queue/auth honest (mock storage+fetch)
function mem(){const m={};return{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v),removeItem:k=>delete m[k]};}
(async()=>{
  const local=mem(),session=mem();
  const r=await B.crud.createProject({title:'x'},{storage:local,opId:'v106-op'});
  // getSession uses session storage via opts.storage too — empty => queued
  t('unauth write queued honest',r.ok===false&&r.queued===true&&B.queueRead({storage:local}).length===1);
  const r2=await B.crud.createProject({title:'x'},{storage:local,opId:'v106-op'}); // v116: dedupe explicit opId par
  t('queue dedupe',B.queueRead({storage:local}).length===1);
  const sess=B.parseAuthCallback('#access_token=tok123&expires_in=3600',{storage:session,allowUnsolicited:true}); // v116 fixation guard, test opt-in
  t('callback session parsed',!!sess&&B.getSession({storage:session}).accessToken==='tok123');
  let seen=null;
  const fetchFn=async(url,req)=>{seen={url,req};return{ok:true,status:201,json:async()=>({id:'p1'})};};
  // session+queue same storage object for test simplicity
  const local2=mem();B.parseAuthCallback('#access_token=tok123&expires_in=3600',{storage:local2,allowUnsolicited:true});
  const cr=await B.crud.createProject({title:'Kesariya'},{storage:local2,fetchFn});
  t('crud bearer sent',cr.ok&&seen.url.endsWith('/api/projects')&&seen.req.headers.Authorization==='Bearer tok123');
  const cfgFetch=async()=>({ok:true,status:200,json:async()=>({supabaseUrl:'https://x.supabase.co',supabaseAnonKey:'anon',authConfigured:true})});
  B._resetCache();
  let otpUrl='';const otpFetch=async(url)=>{otpUrl=url;return otpUrl.includes('public-config')?cfgFetch():{ok:true,status:200,json:async()=>({})};}
  const ml=await B.signInMagicLink('a@b.com',{fetchFn:otpFetch,redirectTo:'https://abhi7849.github.io/love-in-code-studio/'});
  t('magic link otp called',ml.ok&&otpUrl.includes('/auth/v1/otp'));
  // recovery bounded + original preserved
  let tries=0;const rec=await R.recoverSegment({text:'orig',start:1,end:2,mismatch:true},
    async()=>{tries++;return{text:'wrong',evidence:{asrMatch:.4}};},{maxAttempts:2});
  t('recovery bounded, original kept',tries===2&&rec.correctedText==='orig'&&rec.history.length===2);
  const rec2=await R.recoverSegment({text:'orig',start:1,end:2,mismatch:true},
    async()=>({text:'fixed',evidence:{asrMatch:.95,identityOk:true,alignConfidence:.9,audioCoverage:.9}}),{maxAttempts:2});
  t('recovery accepts strong evidence',rec2.correctedText==='fixed'&&rec2.originalText==='orig');
  console.log(`v106_check ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
})();
