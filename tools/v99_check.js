/* v99 r-fix + emoji pack + screenshots */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..');let pass=0,fail=0;
const t=(n,c)=>{c?pass++:(fail++,console.log('FAIL',n));};
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=read('app.js'),index=read('index.html'),sw=read('sw.js'),ver=JSON.parse(read('version.json'));
t('version 99',+ver.version >= 103&&app.includes("APP_VERSION = '"+ver.version+"'")&&sw.includes('cache-v'+ver.version));
t('assets v99',index.includes('emoji-pack.js?v='+ver.version)&&index.includes('app.js?v='+ver.version)&&!index.includes('?v=98'));
const ph=app.slice(app.indexOf('function renderJudgePlaceholder'),app.indexOf('function renderJudgeReport'));
t('placeholder no undefined r',!/\br\.(total|improvement|projected|finalFileVerified)/.test(ph));
const rep=app.slice(app.indexOf('function renderJudgeReport'),app.indexOf('// v96 auto-repair'));
t('improvement card in report scope',rep.includes('judge-improve')&&rep.includes('r.improvement.weaknesses'));
t('presets v99',app.includes("presets.json?v="+ver.version));
t('auto judge path',app.includes('scheduleAutoJudge(); // v99')&&app.includes('runQualityJudge'));
t('bubble default off',index.includes('Bubble emoji: Off')&&app.includes("if (!S.bubbleManual) setBubble(false)"));
t('keys untouched',!app.includes("localStorage.removeItem('lcv_api_keys_v1')"));
// runtime smoke placeholder+report with fake DOM
function el(){return{children:[],style:{},classList:{add(){},remove(){},toggle(){}},append(...a){this.children.push(...a)},appendChild(a){this.children.push(a)},set textContent(v){this._t=v;if(v==='')this.children=[]},get textContent(){return this._t||''},dataset:{}};}
const box=el();const ctx={console,S:{judgeOriginalScore:null,judgeSnapshot:null,judgeRepairHistory:[]},$:(id)=>id==='judgereport'?box:null,document:{createElement:()=>el()}};
vm.createContext(ctx);
const code=app.slice(app.indexOf('function renderJudgePlaceholder'),app.indexOf('// v96 auto-repair'));
let smoke=true,err='';
try{vm.runInContext(code+`;renderJudgePlaceholder('ready');renderJudgeReport({total:84,phase:'pre-export',decision:'NOT FULLY VERIFIED',categories:[],problems:[],fixes:[],overrideAllowed:true,honesty:'honest',improvement:{weaknesses:[{label:'Export',score:5,max:10,inspected:false}],safeActions:[{agent:'Video Agent',action:'reexport'}]}});`,ctx);}catch(e){smoke=false;err=e.message;}
t('runtime smoke placeholder+report no r error',smoke); if(err)console.log(err);
const pack=require(path.join(root,'emoji-pack.js'));
t('emoji 12 categories',pack.library().categories.length===12);
t('emoji mood beat',pack.pick('romantic','dil',1,0.9).category==='romantic'&&pack.pick('energetic','dance',2,0.9).intensity==='high');
t('emoji licence guard',pack.validateSource(pack.SOURCES[1])&&!pack.validateSource({free:false,commercial:true,licence:'paid'}));
t('emoji dedupe lazy',pack.dedupe(['🔥','🔥']).length===1&&pack.library().lazy&&pack.library().bubbleDefault==='Off');
const mood=read('mood.js');t('mood uses pack category',mood.includes('LCVEmojiPack.pick')&&mood.includes('packed.category'));
for(const f of ['desktop-vscode.png','phone-trend.png','style-romantic.png','style-sad.png','style-attitude.png','style-lofi.png']){
 const b=fs.readFileSync(path.join(root,'screenshots',f));t('screenshot '+f,b.length>10000&&b[0]===0x89&&b[1]===0x50);
}
console.log('v99_check: '+pass+'/'+(pass+fail)+' PASS');process.exit(fail?1:0);
