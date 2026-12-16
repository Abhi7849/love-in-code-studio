/* Transcript paste -> timed lyric lines. Pure: browser + Node tests.
   Formats: SRT, VTT, LRC [00:12.3], YouTube 0:12 text / 0:12\ntext, [0:12] text */
(function(root){'use strict';
 function ts(s){const parts=String(s).trim().split(':');if(parts.length<2||parts.length>3)return null;
   const sec=parseFloat(parts[parts.length-1].replace(',','.'));if(!isFinite(sec))return null;
   return parts.length===3?(+parts[0])*3600+(+parts[1])*60+sec:(+parts[0])*60+sec;}
 function clean(t){return String(t||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();}
 function parseTranscript(text){
   const src=String(text||'').replace(/\r\n?/g,'\n'); const out=[];
   // SRT / VTT cue blocks
   const cue=/(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})[^\n]*\n([\s\S]*?)(?=\n\s*\n|\n\d+\s*\n\d{1,2}:\d{2}|$)/g;
   let m,found=false;
   while((m=cue.exec(src))){const t=ts(m[1]),e=ts(m[2]),tx=clean(m[3]);if(t!=null&&tx){out.push({t,end:e,text:tx});found=true;}}
   if(found)return sort(out);
   const lines=src.split('\n');
   for(let i=0;i<lines.length;i++){
     let line=lines[i].trim(); if(!line||/^WEBVTT/i.test(line)||/^\d+$/.test(line))continue;
     // LRC multiple stamps
     const stamps=[...line.matchAll(/\[(\d+:\d{2}(?:[.,]\d{1,3})?)\]/g)];
     if(stamps.length){const tx=clean(line.replace(/\[[^\]]*\]/g,''));if(tx)stamps.forEach(s=>out.push({t:ts(s[1]),text:tx}));continue;}
     // [0:12] text / (0:12) text / 0:12 text / 0:12 - text
     m=line.match(/^[\[(]?(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)[\])]?\s*[-–—:]?\s+(.+)$/);
     if(m&&ts(m[1])!=null){const tx=clean(m[2]);if(tx)out.push({t:ts(m[1]),text:tx});continue;}
     // YouTube: timestamp alone, text next line(s)
     m=line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)$/);
     if(m){const parts=[];let j=i+1;
       while(j<lines.length&&lines[j].trim()&&!/^\d{1,2}:\d{2}(?::\d{2})?$/.test(lines[j].trim())){parts.push(lines[j].trim());j++;}
       const tx=clean(parts.join(' '));if(tx)out.push({t:ts(m[1]),text:tx});i=j-1;}
   }
   return sort(out);
 }
 function sort(a){return a.filter(x=>x.t!=null&&x.text).sort((x,y)=>x.t-y.t);}
 function romanizeLines(lines,romanFn){
   return (lines||[]).map(l=>{const original=l.text;const text=romanFn?romanFn(original):original;
     return Object.assign({},l,{text,original});});
 }
 function toLrc(lines){return lines.map(l=>{const mm=String(Math.floor(l.t/60)).padStart(2,'0'),ss=(l.t%60).toFixed(2).padStart(5,'0');return `[${mm}:${ss}] ${l.text}`;}).join('\n');}
 const api={parseTranscript,toLrc,romanizeLines,parseTimestamp:ts};
 if(typeof module!=='undefined'&&module.exports)module.exports=api; root.TranscriptPaste=api;
})(typeof window!=='undefined'?window:globalThis);
