// v99 licensed emoji pack manager.
// Assets are Unicode emoji rendered by the user's system font: no
// copyrighted pack is downloaded or redistributed. Optional future
// packs must declare a free/commercial licence (e.g. Twemoji CC-BY,
// Noto Emoji OFL, OpenMoji CC-BY-SA) before install; paid/suspicious
// sources are rejected. Bubble emoji stays Off until user turns it On.
(function (root) {
  'use strict';
  const CATEGORIES = {
    romantic:['❤️','💖','💕','🥰','😍','🌹','💋','🫶'],
    sad:['🥺','💔','😢','😭','🌧️','🥀','🌙','💧'],
    happy:['😊','😄','🎉','🎊','🌈','✨','🤩','👏'],
    trending:['🔥','💯','🚀','✨','🎵','🪩','😎','⚡'],
    attitude:['😎','👑','🔥','💎','🦁','💪','🏆','⚡'],
    fire:['🔥','⚡','💥','🌋','✨','🚀','💯','🎆'],
    gaming:['🎮','🕹️','👾','🏆','⚡','🎯','💎','🚀'],
    cinematic:['🎬','🎥','🌌','✨','🌠','🎞️','💫','🌙'],
    devotional:['🙏','🪔','🌸','✨','🕉️','🤍','🌅','💛'],
    nature:['🌿','🌸','🦋','🌈','🌊','🍃','🌻','☀️'],
    reaction:['😂','😭','🤣','💀','🔥','🥰','😮','👏'],
    music:['🎵','🎶','🎧','🎤','🎸','🎹','🥁','🪩']
  };
  const MOOD_CATEGORY={romantic:'romantic',sad:'sad',attitude:'attitude',lofi:'cinematic',energetic:'fire',trend:'trending'};
  const SOURCES=[
    {name:'Unicode system emoji',licence:'system font rendering; no asset download',free:true,commercial:true,installed:true},
    {name:'Twemoji',licence:'CC-BY 4.0 (attribution required)',free:true,commercial:true,installed:false},
    {name:'Noto Emoji',licence:'SIL Open Font License 1.1',free:true,commercial:true,installed:false},
    {name:'OpenMoji',licence:'CC-BY-SA 4.0 (share-alike)',free:true,commercial:true,installed:false}
  ];
  const cache=new Map(); let last=[];
  function dedupe(list){return [...new Set(list||[])];}
  function categoryFor(mood,word){
    const w=String(word||'').toLowerCase();
    if(/bhagwan|dev|mandir|dua|prayer|shiva|krishna|ram/.test(w))return'devotional';
    if(/game|gaming|level|win|winner/.test(w))return'gaming';
    if(/baarish|rain|phool|gulab|nature|samandar|hawa/.test(w))return'nature';
    if(/gaana|song|music|beat|dj|dance/.test(w))return'music';
    if(/khushi|smile|party|celebration/.test(w))return'happy';
    return MOOD_CATEGORY[mood]||'reaction';
  }
  function pick(mood,word,index,energy){
    const category=categoryFor(mood,word);
    if(!cache.has(category))cache.set(category,dedupe(CATEGORIES[category]));
    const set=cache.get(category); const idx=Number.isFinite(+index)?Math.floor(Math.abs(+index)):0; let i=set.length?idx%set.length:0;
    if(last.includes(set[i]))i=(i+1)%set.length; // avoid repeat combo
    const emoji=set[i]||'✨'; last=[...last.slice(-3),emoji];
    const e=Math.max(0,Math.min(1,Number.isFinite(+energy)?+energy:0.5));
    return {emoji,category,intensity:e>0.75?'high':e>0.4?'medium':'soft',beatSync:true,source:'Unicode system emoji',licence:SOURCES[0].licence};
  }
  function validateSource(s){return !!(s&&s.free&&s.commercial&&s.licence&&!/paid|subscription|unknown/i.test(s.licence));}
  function library(){return {categories:Object.keys(CATEGORIES),counts:Object.fromEntries(Object.entries(CATEGORIES).map(([k,v])=>[k,dedupe(v).length])),sources:SOURCES.map(s=>({...s,allowed:validateSource(s)})),lazy:true,cachedCategories:[...cache.keys()],bubbleDefault:'Off'};}
  function reset(){cache.clear();last=[];}
  root.LCVEmojiPack={CATEGORIES,SOURCES,categoryFor,pick,validateSource,library,dedupe,reset};
  if(typeof module!=='undefined')module.exports=root.LCVEmojiPack;
})(typeof window!=='undefined'?window:globalThis);
