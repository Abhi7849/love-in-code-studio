/* ============================================================
   MUSIC SYNC & SONG VERIFICATION ENGINE (v102)
   Song identity verify + per-track calibration + diagnostics.
   Pure logic: browser (window.LCVMusicSync) + Node tests.
   HONESTY: line-level LRC timing word-level nahi hoti; audio
   onset/energy estimate hai, forced alignment nahi. Koi fake
   100% sync claim nahi — confidence + evidence hamesha saath.
   Fixed global delay nahi: default offset 0, correction sirf
   per-track (manual calibration / confident onset estimate).
   ============================================================ */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var round3 = function (v) { return Math.round(v * 1000) / 1000; };

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u0900-\u097f]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  var NOISE = ['official', 'music', 'video', 'audio', 'lyric', 'lyrics', 'full', 'song',
    'hd', '4k', 'mv', 'visualizer', 'vevo', 'topic', 'gaana'];
  function cleanTitle(s) {
    var t = String(s || '').replace(/\[[^\]]*\]/g, ' ')
      .replace(/\((?:official|lyric|lyrics|audio|video|music|hd|4k|full|visualizer|mv|from|feat\.?|ft\.?|with)[^)]*\)/gi, ' ');
    var words = norm(t).split(' ').filter(function (w) { return w && NOISE.indexOf(w) < 0; });
    return words.join(' ');
  }
  var VERSIONS = ['remix', 'slowed', 'reverb', 'sped', 'nightcore', 'lofi', 'acoustic',
    'cover', 'live', 'karaoke', 'instrumental', 'unplugged', 'reprise', '8d'];
  function versionOf(s) {
    var words = norm(s).split(' ');
    var found = VERSIONS.filter(function (v) { return words.indexOf(v) >= 0; });
    return found.length ? found.join('+') : 'original';
  }
  function languageGuess(text) {
    var s = String(text || '');
    if (/[\u0900-\u097f]/.test(s)) return 'hindi-devanagari';
    if (/[\u0b80-\u0bff]/.test(s)) return 'tamil';
    if (/[\u0c00-\u0c7f]/.test(s)) return 'telugu';
    if (/[\u0c80-\u0cff]/.test(s)) return 'kannada';
    if (/[\u0d00-\u0d7f]/.test(s)) return 'malayalam';
    if (/[\u0980-\u09ff]/.test(s)) return 'bengali';
    var w = ' ' + norm(s) + ' ';
    var hindi = [' hai ', ' nahi ', ' mera ', ' tera ', ' dil ', ' ishq ', ' mohabbat ',
      ' zindagi ', ' tum ', ' hum ', ' kya ', ' bhi ', ' raat ', ' baat ', ' pyar '];
    var hits = hindi.filter(function (h) { return w.indexOf(h) >= 0; }).length;
    if (hits >= 2) return 'hindi-roman';
    if (norm(s)) return 'english-or-roman';
    return 'unknown';
  }
  function tokenCover(query, text) {
    var q = norm(query).split(' ').filter(function (w) { return w.length > 1; });
    var t = norm(text).split(' ').filter(Boolean);
    if (!q.length || !t.length) return 0;
    var sum = 0;
    q.forEach(function (w) {
      var best = 0;
      t.forEach(function (x) {
        if (x === w) best = Math.max(best, 1);
        else if (w.length >= 3 && x.length >= 3 && (x.indexOf(w) === 0 || w.indexOf(x) === 0)) best = Math.max(best, 0.8);
      });
      sum += best;
    });
    return sum / q.length;
  }
  function titleScore(a, b) {
    var ca = cleanTitle(a), cb = cleanTitle(b);
    if (!ca || !cb) return 0;
    if (ca === cb) return 1;
    // version words hata kar core title compare (remix alag se judge hoga)
    var strip = function (s) {
      return s.split(' ').filter(function (w) { return VERSIONS.indexOf(w) < 0; }).join(' ');
    };
    var sa = strip(ca), sb = strip(cb);
    if (sa && sa === sb) return 0.92;
    return Math.max(tokenCover(sa, sb), tokenCover(sb, sa)) * 0.9;
  }
  function artistScore(a, b) {
    if (!norm(a) || !norm(b)) return null; // unknown — penalty nahi, evidence kam
    var parts = function (s) {
      return norm(s).split(/\s+(?:feat|ft|with|x|and)\s+/).filter(Boolean);
    };
    var pa = parts(a), pb = parts(b);
    var best = 0;
    pa.forEach(function (x) { pb.forEach(function (y) {
      best = Math.max(best, tokenCover(x, y), tokenCover(y, x));
    }); });
    return best;
  }
  function identityKey(song) {
    song = song || {};
    var id = song.id || song.trackId || song.videoId || song._ytId || '';
    if (id) return 'id:' + String(id);
    return norm(cleanTitle(song.trackName || song.title || '')) + '|' +
      norm(song.artistName || song.artist || '') + '|' + versionOf(song.trackName || song.title || '');
  }
  /* Song identity verification. selected = user ne jo gaana chuna,
     candidate = lyrics/audio jahan se aaya. Confidence 0-100.
     accept >=70, warn 45-69 (user ko dikhao), reject <45.
     Artist pakka alag + title same = dusra gaana, reject ki taraf. */
  function verifyIdentity(selected, candidate) {
    selected = selected || {}; candidate = candidate || {};
    var reasons = [], score = 0, max = 0;
    var selTitle = selected.trackName || selected.title || '';
    var canTitle = candidate.trackName || candidate.title || '';
    var selArtist = selected.artistName || selected.artist || '';
    var canArtist = candidate.artistName || candidate.artist || '';
    var selId = selected.id || selected.trackId || selected.videoId || selected._ytId || '';
    var canId = candidate.id || candidate.trackId || candidate.videoId || candidate._ytId || '';
    if (selId && canId) {
      max += 20;
      if (String(selId) === String(canId)) { score += 20; reasons.push('track/video ID match'); }
      else reasons.push('track/video ID alag hai');
    }
    if (selTitle && canTitle) {
      max += 35;
      var ts = titleScore(selTitle, canTitle);
      score += 35 * ts;
      reasons.push('title match ' + Math.round(ts * 100) + '%');
    }
    var as = artistScore(selArtist, canArtist);
    if (as != null) {
      max += 30; score += 30 * as;
      reasons.push('artist match ' + Math.round(as * 100) + '%');
    } else reasons.push('artist verify nahi ho paya (ek taraf khaali)');
    var sv = versionOf(selTitle), cv = versionOf(canTitle);
    max += 10;
    if (sv === cv) { score += 10; reasons.push('version same (' + sv + ')'); }
    else reasons.push('version alag: chuna ' + sv + ', mila ' + cv);
    var sd = +selected.duration || 0, cd = +candidate.duration || 0;
    if (sd > 30 && cd > 0) {
      max += 15;
      var dd = Math.abs(sd - cd);
      var ds = dd <= 2 ? 1 : dd <= 5 ? 0.8 : dd <= 12 ? 0.45 : dd <= 25 ? 0.15 : 0;
      score += 15 * ds;
      reasons.push('duration fark ' + Math.round(dd) + 's');
    }
    var sl = selected.language || languageGuess(selTitle + ' ' + selArtist);
    var cl = candidate.language || languageGuess((candidate.lyrics || candidate.plainLyrics || canTitle) + '');
    if (sl !== 'unknown' && cl !== 'unknown' &&
        sl !== 'english-or-roman' && cl !== 'english-or-roman') {
      max += 5;
      if (sl === cl || (sl.indexOf('hindi') === 0 && cl.indexOf('hindi') === 0)) {
        score += 5; reasons.push('language match (' + cl + ')');
      } else reasons.push('language alag: ' + sl + ' vs ' + cl);
    }
    if (selected.lyrics && (candidate.lyrics || candidate.plainLyrics)) {
      max += 10;
      var ov = tokenCover(String(selected.lyrics).slice(0, 400),
        String(candidate.lyrics || candidate.plainLyrics).slice(0, 2000));
      score += 10 * ov;
      reasons.push('lyrics content overlap ' + Math.round(ov * 100) + '%');
    }
    var confidence = max ? Math.round(score / max * 100) : 0;
    // Hard rules: artist pakka alag ho toh title match ke baad bhi dusra gaana.
    if (as != null && as < 0.25 && norm(selArtist) && norm(canArtist)) {
      confidence = Math.min(confidence, 38);
      reasons.push('artist bilkul alag — same title ka dusra gaana lagta hai');
    }
    if (sv !== cv && (sv === 'original') !== (cv === 'original')) {
      confidence = Math.min(confidence, 62);
      reasons.push('original vs ' + (cv === 'original' ? sv : cv) + ' — timing alag hogi');
    }
    var verdict = confidence >= 70 ? 'accept' : confidence >= 45 ? 'warn' : 'reject';
    return { confidence: confidence, verdict: verdict, reasons: reasons,
      key: identityKey(selected), candidateKey: identityKey(candidate),
      version: { selected: sv, candidate: cv },
      language: { selected: sl, candidate: cl } };
  }

  /* ---- per-track calibration store (localStorage JSON shape) ---- */
  var OFFSET_LIMIT = 15; // 11s peeche wala case bhi cover, usse zyada = galat gaana
  function clampOffset(v) {
    v = +v;
    return isFinite(v) ? clamp(Math.round(v * 100) / 100, -OFFSET_LIMIT, OFFSET_LIMIT) : 0;
  }
  function parseOffsetStore(json) {
    try {
      var o = typeof json === 'string' ? JSON.parse(json || '{}') : (json || {});
      var out = {};
      Object.keys(o).forEach(function (k) {
        var v = o[k] && typeof o[k] === 'object' ? o[k].offset : o[k];
        if (isFinite(+v) && +v !== 0) out[k] = { offset: clampOffset(v), at: (o[k] && o[k].at) || 0 };
      });
      return out;
    } catch (e) { return {}; }
  }
  function getTrackOffset(store, key) {
    var e = store && store[key];
    return e ? clampOffset(e.offset) : 0;
  }
  function setTrackOffset(store, key, offset, now) {
    var out = {};
    Object.keys(store || {}).forEach(function (k) { out[k] = store[k]; });
    var v = clampOffset(offset);
    if (!key) return out;
    if (v === 0) delete out[key];
    else out[key] = { offset: v, at: now || Date.now() };
    // store bada na ho: sabse purane hatao, max 100 tracks
    var keys = Object.keys(out);
    if (keys.length > 100) {
      keys.sort(function (a, b) { return (out[a].at || 0) - (out[b].at || 0); });
      keys.slice(0, keys.length - 100).forEach(function (k) { delete out[k]; });
    }
    return out;
  }
  /* Words ko offset se shift karo. Positive offset = lyrics BAAD me
     (gaana pehle, lyrics peeche the toh +). Clip ke andar clamp,
     monotonic, original mutate nahi. */
  function applyOffset(words, offsetSec, clipLen) {
    var off = clampOffset(offsetSec);
    var prev = -0.03;
    return (words || []).map(function (w) {
      var dur = Math.max(0.05, (w.end || w.start) - w.start);
      var start = Math.max(0, w.start + off);
      if (start < prev + 0.03) start = prev + 0.03;
      if (clipLen > 0) start = Math.min(start, Math.max(0, clipLen - 0.05));
      if (start < prev + 0.03 && clipLen > 0) start = Math.max(0, Math.min(prev + 0.03, clipLen - 0.05));
      prev = start;
      var end = Math.max(start + 0.05, w.end + off);
      if (clipLen > 0) end = Math.min(end, clipLen);
      if (end <= start) end = Math.min(clipLen > 0 ? clipLen : start + dur, start + Math.min(dur, 0.3));
      var out = {}; Object.keys(w).forEach(function (k) { out[k] = w[k]; });
      out.start = round3(start); out.end = round3(end);
      return out;
    });
  }
  /* Trim accounting: full-song timestamps -> clip-relative words.
     Clip se pehle shuru line partial aayegi, bahar wali nahi. */
  function trimWords(words, clipStart, clipLen) {
    var a = Math.max(0, +clipStart || 0), len = Math.max(0, +clipLen || 0), b = a + len;
    var out = [];
    (words || []).forEach(function (w) {
      if (w.end <= a || w.start >= b) return;
      var o = {}; Object.keys(w).forEach(function (k) { o[k] = w[k]; });
      o.start = round3(Math.max(0, w.start - a));
      o.end = round3(Math.min(len, Math.max(o.start + 0.05, w.end - a)));
      out.push(o);
    });
    return out;
  }
  /* Seek/pause/resume: audio currentTime hi sach hai. Active word
     hamesha currentTime se niklega — duplicate/skip nahi hoga. */
  function activeAt(words, clipTime) {
    var t = +clipTime || 0, idx = -1;
    for (var i = 0; i < (words || []).length; i++) {
      if (words[i].start <= t) idx = i; else break;
    }
    return { index: idx, word: idx >= 0 ? words[idx] : null,
      next: words && words[idx + 1] ? words[idx + 1] : null, t: round3(t) };
  }
  function playbackState(words, opts) {
    opts = opts || {};
    var clipTime = Math.max(0, (opts.currentTime || 0) - (opts.clipStart || 0));
    var a = activeAt(words, clipTime);
    return { clipTime: round3(clipTime), playing: !!opts.playing,
      index: a.index, word: a.word ? a.word.w : null,
      nextAt: a.next ? a.next.start : null };
  }

  /* Wide onset offset estimate: LRC dusri release ka ho toh intro
     fark 11s tak ja sakta hai. Coarse (0.25s) phir fine (hop) search,
     sirf confident improvement par hi offset lagega. Ye ESTIMATE hai
     (beat par bhi snap ho sakta hai) — confidence saath return hota hai. */
  function estimateOffsetWide(lines, onset, hop, opts) {
    opts = opts || {};
    var none = { offset: 0, confidence: 0, kind: 'estimated', evidence: 'onset data nahi' };
    if (!lines || lines.length < 3 || !onset || !onset.length || !(hop > 0)) return none;
    var maxShift = Math.min(OFFSET_LIMIT, opts.maxShift || OFFSET_LIMIT);
    var at = function (t) {
      var i = Math.round(t / hop), m = 0;
      for (var j = Math.max(0, i - 1); j <= Math.min(onset.length - 1, i + 1); j++) {
        m = Math.max(m, onset[j] || 0);
      }
      return m;
    };
    var score = function (shift) {
      var s = 0, n = 0;
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].t + shift < 0) continue;
        s += at(lines[i].t + shift); n++;
      }
      return n ? s / n : 0;
    };
    var base = score(0);
    var search = function (from, to, step) {
      var best = 0, bestScore = -1;
      for (var sh = from; sh <= to + 1e-9; sh += step) {
        if (Math.abs(sh) < 0.08) continue;
        var s = score(sh) - Math.abs(sh) * 0.004; // bade shift par halki penalty
        if (s > bestScore) { bestScore = s; best = sh; }
      }
      return { shift: best, score: bestScore };
    };
    var coarse = search(-maxShift, maxShift, 0.25);
    var fine = search(coarse.shift - 0.3, coarse.shift + 0.3, hop);
    var best = fine.shift, bestScore = fine.score;
    var need = Math.max(0.08, base * 1.35, base + 0.045);
    if (!best || bestScore < need) {
      return { offset: 0, confidence: base > 0 ? 0.5 : 0, kind: 'estimated',
        evidence: 'onset par confident shift nahi mila (base ' + base.toFixed(3) + ')' };
    }
    var conf = clamp((bestScore - base) / Math.max(0.05, bestScore), 0, 1);
    return { offset: Math.round(best * 100) / 100, confidence: Math.round(conf * 100) / 100,
      kind: 'estimated',
      evidence: 'onset score ' + base.toFixed(3) + ' -> ' + bestScore.toFixed(3) +
        ' shift ' + best.toFixed(2) + 's par (beat-snap possible, estimate hai)' };
  }
  /* Audio energy alignment estimate: words khaamosh hisse par hain
     toh kitna shift karne se awaaz wale hisse par aayenge. */
  function energyAlignment(words, windows, winSec) {
    winSec = winSec || 0.25;
    if (!words || !words.length || !windows || !windows.length) {
      return { suggestedOffset: 0, quietRatio: null, kind: 'estimated', evidence: 'audio windows nahi' };
    }
    var rmsAt = function (t) {
      var w = windows[Math.floor(t / winSec)];
      return w ? w.rms : 0;
    };
    var mean = windows.reduce(function (s, w) { return s + w.rms; }, 0) / windows.length;
    if (!(mean > 0.005)) return { suggestedOffset: 0, quietRatio: null, kind: 'estimated', evidence: 'audio bahut dheema' };
    var quietAt = function (shift) {
      var q = 0, n = 0;
      words.forEach(function (w) {
        if (w.start + shift < 0) return;
        n++; if (rmsAt(w.start + shift) < mean * 0.12) q++;
      });
      return n ? q / n : 1;
    };
    var base = quietAt(0), bestShift = 0, bestQ = base;
    for (var sh = -8; sh <= 8.001; sh += 0.1) {
      if (Math.abs(sh) < 0.05) continue;
      var q = quietAt(sh);
      if (q < bestQ - 0.08) { bestQ = q; bestShift = Math.round(sh * 10) / 10; }
    }
    return { suggestedOffset: bestShift, quietRatio: Math.round(base * 100) / 100,
      kind: 'estimated',
      evidence: Math.round(base * 100) + '% words khaamosh hisse par' +
        (bestShift ? '; ' + bestShift + 's shift par ' + Math.round(bestQ * 100) + '% reh jayega (estimate)' : '') };
  }
  function timingKind(source) {
    if (source === 'asr' || source === 'whisper' || source === 'tap') return 'word-estimated';
    if (source === 'synced' || source === 'captions') return 'line-level';
    if (source === 'even') return 'estimated';
    return 'unknown';
  }
  /* Generation guard: naya gaana = purana async result ignore. */
  function createGuard() {
    var gen = 0;
    return {
      next: function () { return ++gen; },
      current: function () { return gen; },
      isCurrent: function (g) { return g == null || g === gen; },
      invalidate: function () { return ++gen; }
    };
  }
  function diagnostics(d) {
    d = d || {};
    var lines = [];
    lines.push('Gaana: ' + (d.title || '?') + (d.artist ? ' — ' + d.artist : ''));
    if (d.identity) lines.push('Identity: ' + d.identity.confidence + '/100 ' +
      d.identity.verdict + ' (' + d.identity.reasons.join('; ') + ')');
    lines.push('Lyrics source: ' + (d.lyricsSource || 'unknown') +
      ' · timing: ' + timingKind(d.timingSource) + ' (' + (d.timingSource || 'unknown') + ')');
    lines.push('Segment: ' + (d.clipStart || 0) + 's se ' + (d.clipLen || 0) + 's' +
      (d.songDuration ? ' · gaana ' + Math.round(d.songDuration) + 's' : ''));
    lines.push('Correction: auto onset ' + (d.autoOffset || 0) + 's' +
      ' + per-track manual ' + (d.manualOffset || 0) + 's' +
      ' = kul ' + round3((d.autoOffset || 0) + (d.manualOffset || 0)) + 's (global fixed delay nahi)');
    if (d.firstWordAt != null) lines.push('Pehla word clip me: ' + d.firstWordAt + 's' +
      (d.lastWordAt != null ? ' · aakhri: ' + d.lastWordAt + 's' : ''));
    if (d.currentTime != null) lines.push('Playback currentTime: ' + round3(d.currentTime) + 's');
    (d.errors || []).forEach(function (e) { lines.push('⚠️ ' + e); });
    lines.push('Note: heard vocal sync browser measure nahi karta — ye identity/onset/energy evidence hai, fake 100% nahi.');
    return { lines: lines, text: lines.join('\n'),
      totalOffset: round3((d.autoOffset || 0) + (d.manualOffset || 0)) };
  }


  /* v102 strict lyrics-audio validation. Identity + timing source +
     vocal-activity proxy (audio windows; vocal-specific ASR nahi) +
     segment confidence. Wrong song = FAILED, mismatch/unverified =
     hard cap below 92. Rare cases flag hote hain, chhupte nahi. */
  function validateLyricsAudio(input) {
    input = input || {};
    var words = input.words || [], identity = input.identity || null;
    var windows = (input.audio && input.audio.windows) || input.windows || [];
    var winSec = input.winSec || 0.25, dur = +input.duration || 0;
    var issues = [], segments = [];
    var title = input.title || '', version = versionOf(title);
    if (version !== 'original') issues.push({ kind:'version', severity:'major', at:null,
      what:'Version ' + version + ' hai — original lyrics timing alag ho sakti hai, verify zaroori' });
    if (!words.length) return { status:'FAILED', verified:false, confidence:0, hardCap:59,
      wrongSong:false, unverified:true, issues:[{kind:'missing',severity:'critical',at:0,what:'Lyrics missing hain'}],
      segments:[], evidence:'0 lyric words' };
    var wrongSong = !!(identity && (identity.verdict === 'reject' || identity.confidence < 45));
    if (wrongSong) issues.push({kind:'wrong-song',severity:'critical',at:null,
      what:'Lyrics dusre gaane ke lagte hain (identity ' + identity.confidence + '/100)'});
    else if (!identity) issues.push({kind:'unverified',severity:'major',at:null,
      what:'Lyrics identity verify nahi hua — unverified maana jayega'});
    else if (identity.verdict === 'warn' || identity.confidence < 70)
      issues.push({kind:'identity-low',severity:'major',at:null,
        what:'Identity confidence kam hai (' + identity.confidence + '/100)'});
    var src = input.timingSource || 'unknown';
    if (src === 'even' || src === 'unknown') issues.push({kind:'timing-unverified',severity:'major',at:words[0].start,
      what:'Timing source ' + src + ' hai — asal vocal alignment verified nahi'});
    // line segments (line field ya 1.2s gap se)
    var lines=[], cur=[];
    words.forEach(function(w,i){ if(i && (w.line!==words[i-1].line || w.start-words[i-1].end>1.2)){lines.push(cur);cur=[];} cur.push(w); });
    if(cur.length)lines.push(cur);
    var mean = windows.length ? windows.reduce(function(a,w){return a+(w.rms||0);},0)/windows.length : 0;
    var quietWords=0, checked=0, vocalActiveNoLyric=0, activeWins=0;
    var lineTextCount={};
    lines.forEach(function(line){
      var txt=norm(line.map(function(w){return w.w;}).join(' '));
      lineTextCount[txt]=(lineTextCount[txt]||0)+1;
    });
    var repeated=Object.keys(lineTextCount).filter(function(k){return k && lineTextCount[k]>1;}).length;
    lines.forEach(function(line,li){
      var start=line[0].start, end=line[line.length-1].end;
      var span=Math.max(0.1,end-start), density=line.length/span;
      var q=0,c=0;
      line.forEach(function(w){ var win=windows[Math.floor(w.start/winSec)]; if(win&&mean>0.005){c++;checked++; if(win.rms<mean*0.12){q++;quietWords++;}} });
      var conf=identity?identity.confidence:45;
      if(src==='synced'||src==='captions')conf=Math.min(100,conf+10);
      if(src==='asr'||src==='whisper')conf=Math.min(100,conf+8);
      if(src==='even'||src==='unknown')conf=Math.min(conf,55);
      if(c)conf-=Math.round(q/c*45);
      if(density>4.5){conf-=8;issues.push({kind:'fast-rap',severity:'minor',at:start,what:'Fast/dense vocals ('+density.toFixed(1)+' words/s) — segment confidence kam'});}
      conf=clamp(Math.round(conf),0,100);
      var status=wrongSong?'FAILED':conf>=75?'verified':conf>=55?'uncertain':'mismatch';
      segments.push({index:li,start:round3(start),end:round3(end),words:line.length,confidence:conf,status:status,
        quietRatio:c?round3(q/c):null,density:round3(density)});
      if(status==='mismatch')issues.push({kind:'segment-mismatch',severity:'major',at:start,
        what:'Segment '+(li+1)+' confidence sirf '+conf+'/100 — lyrics/audio mismatch possible'});
      else if(status==='uncertain')issues.push({kind:'segment-uncertain',severity:'minor',at:start,
        what:'Segment '+(li+1)+' uncertain hai ('+conf+'/100) — additional verification chahiye'});
    });
    // instrumental/vocal activity bina lyric: lambe active windows gaps me
    if(windows.length&&mean>0.005){
      windows.forEach(function(w,i){ var t=i*winSec; if(w.rms>mean*0.55){activeWins++;
        var covered=words.some(function(x){return t>=x.start-0.3&&t<=x.end+0.3;});
        if(!covered)vocalActiveNoLyric++; }});
      var uncovered=activeWins?vocalActiveNoLyric/activeWins:0;
      if(uncovered>0.35)issues.push({kind:'missing-segment',severity:'major',at:null,
        what:Math.round(uncovered*100)+'% active audio par lyric nahi — missing lines/instrumental verify karo'});
    }
    // gaps / instrumental
    for(var i=1;i<words.length;i++){var gap=words[i].start-words[i-1].end;
      if(gap>6)issues.push({kind:'instrumental-gap',severity:'minor',at:words[i-1].end,
        what:gap.toFixed(1)+'s lyric gap — instrumental/pause verify karo'});}
    if(repeated)issues.push({kind:'repeated-chorus',severity:'minor',at:null,
      what:repeated+' repeated line(s) — chorus timing har baar alag verify hua'});
    var quietRatio=checked?quietWords/checked:null;
    if(quietRatio!=null&&quietRatio>0.45)issues.push({kind:'timing-shift',severity:'major',at:words[0].start,
      what:Math.round(quietRatio*100)+'% words khaamosh audio par — lyrics ahead/behind lagte hain'});
    var avgConf=segments.length?Math.round(segments.reduce(function(a,x){return a+x.confidence;},0)/segments.length):0;
    var major=issues.some(function(x){return x.severity==='major'||x.severity==='critical';});
    var unverified=!identity||src==='even'||src==='unknown'||avgConf<75;
    var status=wrongSong?'FAILED':(major||avgConf<65)?'MISMATCH':unverified?'UNVERIFIED':'VERIFIED';
    var hardCap=wrongSong?39:status==='MISMATCH'?79:status==='UNVERIFIED'?89:100;
    return {status:status,verified:status==='VERIFIED',confidence:avgConf,hardCap:hardCap,
      wrongSong:wrongSong,unverified:unverified,issues:issues,segments:segments,
      quietRatio:quietRatio==null?null:round3(quietRatio),repeatedLines:repeated,
      evidence:'identity '+(identity?identity.confidence+'/100 '+identity.verdict:'nahi')+
        ', timing '+src+', '+segments.length+' segments, avg confidence '+avgConf+
        '/100, vocal-activity proxy '+(checked?checked+' words checked':'audio windows nahi')+
        ' (ASR/forced alignment nahi — uncertain ko verified nahi bola)'};
  }

  var api = { validateLyricsAudio: validateLyricsAudio, norm: norm, cleanTitle: cleanTitle, versionOf: versionOf,
    languageGuess: languageGuess, titleScore: titleScore, artistScore: artistScore,
    identityKey: identityKey, verifyIdentity: verifyIdentity,
    clampOffset: clampOffset, parseOffsetStore: parseOffsetStore,
    getTrackOffset: getTrackOffset, setTrackOffset: setTrackOffset,
    applyOffset: applyOffset, trimWords: trimWords, activeAt: activeAt,
    playbackState: playbackState, estimateOffsetWide: estimateOffsetWide,
    energyAlignment: energyAlignment, timingKind: timingKind,
    createGuard: createGuard, diagnostics: diagnostics, OFFSET_LIMIT: OFFSET_LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LCVMusicSync = api;
})(typeof window !== 'undefined' ? window : globalThis);
