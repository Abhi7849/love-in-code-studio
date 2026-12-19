/* v100 accurate rating + editing evaluation + final verification */
'use strict';
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const J=require(path.join(root,'quality-judge.js'));
let pass=0,fail=0;const t=(n,c)=>{if(c)pass++;else{fail++;console.log('FAIL',n);}};
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=read('app.js'),index=read('index.html'),sw=read('sw.js'),ver=JSON.parse(read('version.json'));
t('version 101',+ver.version >= 105&&app.includes("APP_VERSION = '"+ver.version+"'")&&sw.includes('cache-v'+ver.version)&&index.includes('app.js?v='+ver.version));
t('overall weights exact',JSON.stringify(J.WEIGHTS)===JSON.stringify({audioSync:20,effects:15,beat:15,visual:15,emoji:10,lyrics:10,transitions:10,rendering:5}));
t('editing weights exact sum100',Object.values(J.EDITING_WEIGHTS).reduce((a,b)=>a+b,0)===100&&J.EDITING_WEIGHTS.creativity===15&&J.EDITING_WEIGHTS.rendering===5);
function words(n=40,dur=30){return Array.from({length:n},(_,i)=>({w:'w'+i,start:1+i*(dur-2)/n,end:1+(i+.8)*(dur-2)/n,line:Math.floor(i/5)}));}
function audio(){const sr=8000,d=new Float32Array(30*sr);for(let i=0;i<d.length;i++){const beat=(i%(sr/2)<sr/20)?0.35:0.08;d[i]=beat*Math.sin(i/20);}return J.analyzeAudioSamples([d,d],sr,0,30);}
function frames(){return [0.5,7.5,15,22.5,29].map((t,i)=>({t,mean:.35+i*.01,std:.22,sat:.3,clipHi:.01,clipLo:.05,black:false,hash:1000+i}));}
function box(type,body){const b=Buffer.alloc(8+body.length);b.writeUInt32BE(8+body.length,0);b.write(type,4,'ascii');body.copy(b,8);return b;}
function mp4(){const mv=Buffer.alloc(101);mv.writeUInt32BE(1010,12);mv.writeUInt32BE(30000,16);
 const trak=(h,w,hh,samples,ts,delta)=>{const tk=Buffer.alloc(92);tk.writeUInt32BE(w*65536,84);tk.writeUInt32BE(hh*65536,88);const md=Buffer.alloc(32);md.writeUInt32BE(ts,12);md.writeUInt32BE(30*ts,16);const hd=Buffer.alloc(24);hd.write(h,8,'ascii');const st=Buffer.alloc(16);st.writeUInt32BE(1,4);st.writeUInt32BE(samples,8);st.writeUInt32BE(delta,12);return box('trak',Buffer.concat([box('tkhd',tk),box('mdia',Buffer.concat([box('mdhd',md),box('hdlr',hd),box('minf',box('stbl',box('stts',st)))]))]));};
 return new Uint8Array(Buffer.concat([box('ftyp',Buffer.from('isom0000isomiso2')),box('mdat',Buffer.alloc(2048,7)),box('moov',Buffer.concat([box('mvhd',mv),trak('vide',1920,1080,900,30,1),trak('soun',0,0,1410,48000,1024)]))])) ;}
function good(extra={}){return Object.assign({phase:'post-export',duration:30,fps:30,width:1920,height:1080,words:words(),timingSource:'synced',audio:audio(),audioRequired:true,frames:frames(),text:{expected:40,rendered:40,uncertain:0,garbled:0},layout:{longLines:0,overflowLines:0,minFontPx:40},finalValidation:{ok:true,status:'FINAL_VALIDATED',inspected:true},lyricsValidation:{status:'VERIFIED',verified:true,hardCap:100,confidence:95,issues:[],evidence:'synthetic fixture'},appVersion:ver.version,signature:'sig1',previousRating:{total:80,version:'99'},editing:{preset:'trend',moodMatch:true,effectsCount:3,emojiOn:false,beatEvents:audio().beatTrack.beats},exportInfo:{blobSize:3*1048576,type:'video/mp4',mp4:J.parseMp4(mp4()),probe:{playable:true,duration:30,videoWidth:1920,videoHeight:1080}}},extra);}
let r=J.judge(good());
t('three ratings present',r.ratings&&r.ratings.overall===r.total&&r.ratings.editing>0&&r.ratings.audioVideoSync>0);
t('overall = category sum no double count',Math.abs(r.categories.reduce((a,c)=>a+c.score,0)-r.total)<0.15&&/dobara add nahi/.test(r.syncFormula+r.editing.formula));
t('editing 9 categories + level',r.editing.categories.length===9&&/Professional|Advanced|Intermediate|Beginner/.test(r.editingLevel));
t('strengths/deductions/version/date',Array.isArray(r.strengths)&&Array.isArray(r.deductions)&&r.version===ver.version&&!!r.evaluatedAt);
t('prev vs new',r.previousRating.total===80&&Math.abs(r.ratingChange-(r.total-80))<0.11);
t('stale invalid',J.isStale(r,'sig2')&&!J.isStale(r,'sig1')&&app.includes('isStale(S.judgeReport'));
t('good final ready only measured',r.finalFileVerified&&r.total>=92&&r.canDownload);
let pre=J.judge(good({phase:'pre-export',exportInfo:{preflight:{encoderVideo:true,encoderAudio:true,audioBuffer:{present:true,duration:60,sampleRate:48000,channels:2,clipStart:0,clipDuration:30},width:1920,height:1080,duration:30,fps:30}}}));
t('projected not ready',pre.projected&&!pre.canDownload&&pre.gateState==='NOT FULLY VERIFIED');
let bad=J.judge(good({timingSource:'even',editing:{preset:'x',moodMatch:false,effectsCount:9,emojiOn:true,emojiPops:[],emojiRelevant:false}}));
t('weak editing deducts + improvement',bad.total<r.total&&bad.improvement.weaknesses.length>0&&bad.problems.some(p=>p.category==='effects'||p.category==='emoji'));
t('below92 repair plan same-song safe',J.repairPlan({total:70,problems:[{category:'audio',action:'gain-down',fix:'gain kam',severity:'major'}]}).some(p=>p.safeAuto&&p.agent==='Music Agent'));
t('emoji on relevant pops',J.judge(good({editing:{preset:'trend',moodMatch:true,effectsCount:3,emojiOn:true,emojiCategory:'romantic',emojiRelevant:true,emojiPops:words(10).map(w=>({t:w.start}))}})).categories.find(c=>c.key==='emoji').score>=8);
t('app three ratings UI + prev',app.includes('judge-three-ratings')&&app.includes('Editing Quality')&&app.includes('previousRating'));
t('keys untouched',!read('quality-judge.js').includes('lcv_api_keys'));
console.log(`v100_check ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
