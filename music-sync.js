/* ============================================================
   MUSIC SYNC & SONG VERIFICATION ENGINE (v113)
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
    // v112 regional Roman: KALYANI (Malayalam Roman lyrics) par ASR
    // ko language hint hi nahi milta tha, isliye heard spelling
    // aur script aur bikhra hua aata tha. Word-list scoring sirf
    // hint ke liye hai — lyrics text provider ko kabhi nahi jaata,
    // sirf language code/name jaata hai (independence safe).
    var LISTS = {
      'hindi-roman': [' hai ', ' nahi ', ' mera ', ' tera ', ' dil ', ' ishq ',
        ' mohabbat ', ' zindagi ', ' tum ', ' hum ', ' kya ', ' bhi ', ' raat ',
        ' baat ', ' pyar ', ' tere ', ' liye ', ' jiya ', ' khud '],
      'malayalam-roman': [' manassil ', ' ente ', ' vannu ', ' thirike ',
        ' varumo ', ' pranayam ', ' aanu ', ' mazha ', ' peyyunnu ', ' kandapo ',
        ' chiri ', ' ninte ', ' illathe ', ' kondu ', ' poyi ', ' ariyilla ',
        ' snehikkunnu ', ' kanneer ', ' orma ', ' pokum ', ' jeevitham '],
      'kannada-roman': [' neenu ', ' nanna ', ' preeti ', ' nanu ', ' ninna ',
        ' kanasu ', ' bantu ', ' hogu ', ' yenu ', ' yaake ', ' nodu ',
        ' kelisu ', ' jeevana ', ' sneha ', ' ninage ', ' nanagu ', ' hridaya '],
      'tamil-roman': [' thaan ', ' kaadhal ', ' kadhal ', ' unnai ', ' enna ',
        ' ninaivu ', ' vaazhkkai ', ' idhayam ', ' kannil ', ' kekka ',
        ' varuvaai ', ' anbe ', ' uyire ', ' kaalam ', ' paar '],
      'telugu-roman': [' prema ', ' manasu ', ' nenu ', ' nuvvu ', ' naaku ',
        ' neeku ', ' vachavu ', ' vastava ', ' hrudayam ', ' kanulu ',
        ' cheppu ', ' vinu ', ' nestam ', ' priya '],
      'bengali-roman': [' tumi ', ' amar ', ' bhalobasa ', ' bhalobashi ',
        ' ami ', ' tomar ', ' mon ', ' hridoy ', ' chokh ', ' keno ',
        ' jani ', ' asho ', ' bhalo ', ' prem ', ' jibon ', ' kotha ', ' shono ']
    };
    var best = null, bestHits = 0, second = 0;
    Object.keys(LISTS).forEach(function (k) {
      var hits = LISTS[k].filter(function (h) { return w.indexOf(h) >= 0; }).length;
      if (hits > bestHits) { second = bestHits; bestHits = hits; best = k; }
      else if (hits > second) second = hits;
    });
    if (best && bestHits >= 2 && bestHits > second) return best;
    if (norm(s)) return 'english-or-roman';
    return 'unknown';
  }
  /* v112 ASR language hint lyrics se: script pakka ho toh wahi,
     Roman ho toh word-list score. Sirf {code,name} return hota
     hai — lyric text kabhi hint me nahi jaata. Pakka na ho toh
     null (galat language force karne se match aur bigadta hai). */
  var LANG_META = {
    'hindi-devanagari': ['hi', 'Hindi'], 'hindi-roman': ['hi', 'Hindi'],
    'malayalam': ['ml', 'Malayalam'], 'malayalam-roman': ['ml', 'Malayalam'],
    'kannada': ['kn', 'Kannada'], 'kannada-roman': ['kn', 'Kannada'],
    'tamil': ['ta', 'Tamil'], 'tamil-roman': ['ta', 'Tamil'],
    'telugu': ['te', 'Telugu'], 'telugu-roman': ['te', 'Telugu'],
    'bengali': ['bn', 'Bengali'], 'bengali-roman': ['bn', 'Bengali']
  };
  function asrLanguageHint(text) {
    var g = languageGuess(text);
    if (LANG_META[g]) return { code: LANG_META[g][0], name: LANG_META[g][1],
      guess: g, source: /-roman$/.test(g) ? 'lyrics-roman-words' : 'lyrics-script' };
    if (g === 'english-or-roman') {
      var w = ' ' + norm(text) + ' ';
      var en = [' the ', ' and ', ' you ', ' your ', ' tonight ', ' never ',
        ' always ', ' without ', ' feeling ', ' baby ', ' heart ']
        .filter(function (h) { return w.indexOf(h) >= 0; }).length;
      if (en >= 3) return { code: 'en', name: 'English', guess: g,
        source: 'lyrics-roman-words' };
    }
    return null;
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
  /* v105 timing attribution: asal method hi likho. Synced LRC sirf
     LINE timestamp deta hai — line ke andar word timing interpolation
     hai, use trusted word timestamp kabhi mat bolo. */
  function timingMethodOf(word, fallbackSource) {
    if (word && word.timingMethod) return String(word.timingMethod);
    if (word && word.anchored) return 'asr-timestamp';
    var src = fallbackSource || 'unknown';
    if (src === 'synced' || src === 'captions') return 'line-timestamp-interpolated';
    if (src === 'asr' || src === 'whisper') return 'asr-labelled-unverified';
    if (src === 'even') return 'interpolated-estimate';
    if (src === 'tap' || src === 'manual') return 'manual-adjustment';
    return src === 'unknown' ? 'unknown' : String(src);
  }
  function timingKind(source) {
    var m = timingMethodOf(null, source);
    if (m === 'asr-timestamp' || m === 'forced-alignment') return 'word-level-evidence';
    if (m === 'line-timestamp-interpolated') return 'line-level+interpolated-words';
    if (m === 'manual-adjustment') return 'manual';
    if (m === 'interpolated-estimate' || m === 'asr-labelled-unverified') return 'estimated-unverified';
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


  /* v105 strict lyrics-audio validation (Phase 1 P0).
     VERIFIED sirf tab jab SAARA evidence ho: identity accept +
     audio windows checked + independent ASR text match + forced
     alignment. Metadata / synced label / RMS akela kabhi VERIFIED
     nahi. Evidence missing = UNVERIFIED (hard cap 89), mismatch =
     MISMATCH (79), wrong song = FAILED (39). Segment bhi bina
     segment evidence ke 'verified' nahi banta. */

  /* v108 Whisper-chain ASR evidence (feasible local).
     Whisper ne asal audio suna hai, isliye match evidence asal hai —
     par ye dusra independent ASR provider NAHI hai, aur anchor
     alignment forced alignment NAHI hai (approximate label).
     Lyrics khud Whisper se bane hon toh self-check hai, independent
     bilkul nahi. VERIFIED isse akela kabhi nahi milega. */

  /* v110 ASR match normalization: lyrics Roman Hindi me hote hain,
     Groq/Gemini aksar Devanagari deta hai — exact token match 0 ho
     jata tha aur evidence banta hi nahi tha (live Kesariya).
     Devanagari -> Roman transliteration + spelling fold (aa/a,
     ee/i, oo/u, ph/f, q/k, v/w, doubled letters) + fuzzy token
     equality. Ye sirf match comparison ke liye hai, lyrics text
     kabhi badla nahi jata. */
  var DEVA_VOWEL={'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऑ':'o','ऍ':'e'};
  var DEVA_MATRA={'ा':'aa','ि':'i','ी':'ee','ु':'u','ू':'oo','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','ॉ':'o','ॅ':'e'};
  var DEVA_CONS={'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'ng','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'ny','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'f','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h','ळ':'l'};
  var DEVA_NUKTA={'क':'q','ख':'kh','ग':'g','ज':'z','ड':'r','ढ':'rh','फ':'f'};
  function devanagariToRoman(text){
    var chars=Array.from(String(text||'')), out='';
    for(var i=0;i<chars.length;i++){
      var c=chars[i];
      if(DEVA_VOWEL[c]){out+=DEVA_VOWEL[c];continue;}
      if(DEVA_CONS[c]){
        var base=DEVA_CONS[c];
        if(chars[i+1]==='\u093c'&&DEVA_NUKTA[c]){base=DEVA_NUKTA[c];i++;}
        var next=chars[i+1];
        if(next==='\u094d'){out+=base;i++;} // virama: inherent a nahi
        else if(DEVA_MATRA[next]){out+=base+DEVA_MATRA[next];i++;}
        else out+=base+'a';
        continue;
      }
      if(c==='\u0902'||c==='\u0901'){ // anusvara/chandrabindu: agla consonant dekho
        var nx=chars[i+1];
        out+=(nx==='क'||nx==='ख'||nx==='ग'||nx==='घ')?'n':(nx==='प'||nx==='फ'||nx==='ब'||nx==='भ'||nx==='म')?'m':'n';
        continue;
      }
      if(c==='\u0903'){out+='h';continue;}
      if(c==='\u093c'||c==='\u094d'||DEVA_MATRA[c])continue;
      out+=c;
    }
    return out;
  }
  function foldRoman(w){
    /* ASR Roman Hindi spelling variants: medial ai bhi e-family
       hai (main/mein, kaise/kese, aise/ese, hain/hai) — pehle
       ai->a se ye sabse aam function words hi match nahi hote
       the. au bhi o likha jaata hai (aur/or, kaun/kon, Devanagari
       औ/ौ se aaya au bhi). Malayalam/Tamil zh bhi l suna/likha
       jaata hai (mazha/mala) — z->j se pehle zh->l, warna canon
       majh ban kar phonetic key tak pahunchta hi nahi tha.
       Dono taraf same fold, lyrics text kabhi badla nahi jaata. */
    return String(w||'').toLowerCase()
      .replace(/ph/g,'f').replace(/q/g,'k').replace(/w/g,'v')
      .replace(/zh/g,'l').replace(/z/g,'j').replace(/c(?!h)/g,'k')
      .replace(/aa+/g,'a').replace(/ee+/g,'i').replace(/oo+/g,'u')
      .replace(/ii+/g,'i').replace(/uu+/g,'u').replace(/ei/g,'e')
      .replace(/iy/g,'i').replace(/ai/g,'e').replace(/au/g,'o')
      .replace(/([bcdfghjklmnpqrstvxyz])\1+/g,'$1')
      .replace(/h(?=[bcdfgjklmnpqrstvxyz])/g,'')
      .replace(/(.{2,})a$/,'$1');
  }
  /* v112: KALYANI (Malayalam) match sirf 32% — kaaran: ASR heard
     Malayalam/Tamil/Telugu/Kannada/Bengali script me aaye toh
     norm() use strip kar deta tha (heard canon tokens gir jaate
     the), Roman spelling variants (zh/aspirate/voicing/nasal
     ending/elongated vowel) edit-distance-1 se bahar the, aur
     joined/split words (enmanassil / thiri ke) LCS me match hi
     nahi hote the. Indic blocks ka layout shared hai — generic
     offset transliteration (roman.js wala hi tareeka, yahan
     self-contained taaki evidence module akela bhi chale).
     Devanagari upar wala purana path hi use karega. */
  var INDIC_BASES={0x0980:'bengali',0x0a00:'gurmukhi',0x0a80:'gujarati',
    0x0b00:'odia',0x0b80:'tamil',0x0c00:'telugu',0x0c80:'kannada',0x0d00:'malayalam'};
  var INDIC_VOWEL={0x05:'a',0x06:'aa',0x07:'i',0x08:'ee',0x09:'u',0x0a:'oo',0x0b:'ri',0x0f:'e',0x10:'ai',0x13:'o',0x14:'au'};
  var INDIC_VOWEL_S={0x0e:'e',0x0f:'ee',0x10:'ai',0x12:'o',0x13:'oo',0x14:'au'}; // south
  var INDIC_CONS={0x15:'k',0x16:'kh',0x17:'g',0x18:'gh',0x19:'ng',0x1a:'ch',0x1b:'chh',
    0x1c:'j',0x1d:'jh',0x1e:'ny',0x1f:'t',0x20:'th',0x21:'d',0x22:'dh',0x23:'n',
    0x24:'t',0x25:'th',0x26:'d',0x27:'dh',0x28:'n',0x29:'n',0x2a:'p',0x2b:'f',
    0x2c:'b',0x2d:'bh',0x2e:'m',0x2f:'y',0x30:'r',0x31:'r',0x32:'l',0x33:'l',
    0x34:'zh',0x35:'v',0x36:'sh',0x37:'sh',0x38:'s',0x39:'h'};
  var INDIC_MATRA={0x3e:'aa',0x3f:'i',0x40:'ee',0x41:'u',0x42:'oo',0x43:'ri',
    0x46:'e',0x47:'ee',0x48:'ai',0x4a:'o',0x4b:'oo',0x4c:'au'};
  var INDIC_CHILLU={0x7a:'n',0x7b:'n',0x7c:'r',0x7d:'l',0x7e:'l',0x7f:'k'}; // Malayalam
  function indicToRoman(text){
    var chars=Array.from(String(text||'')),out='';
    for(var i=0;i<chars.length;i++){
      var cp=chars[i].codePointAt(0),base=cp&~0x7f,script=INDIC_BASES[base];
      if(!script){out+=chars[i];continue;}
      var off=cp-base,south=(script==='tamil'||script==='telugu'||
        script==='kannada'||script==='malayalam');
      var vowel=south&&INDIC_VOWEL_S[off]!=null?INDIC_VOWEL_S[off]:INDIC_VOWEL[off];
      if(script==='bengali'&&off===0x10)vowel='ai';
      if(off===0x01||off===0x02){out+='n';continue;} // anusvara/chandrabindu
      if(off===0x03){out+='h';continue;} // visarga
      if(vowel!=null){out+=vowel;continue;}
      if(script==='malayalam'&&INDIC_CHILLU[off]){out+=INDIC_CHILLU[off];continue;}
      var stem=INDIC_CONS[off];
      if(script==='bengali'&&(off===0x35))stem='b';
      if(script==='bengali'&&off===0x2f)stem='j';
      if(stem){
        var j=i+1;
        if(j<chars.length&&chars[j].codePointAt(0)-base===0x3c){ // nukta
          if(stem==='j')stem='z';else if(stem==='f')stem='f';
          else if(off===0x21)stem='r';else if(off===0x22)stem='rh';j++;}
        var no=j<chars.length?chars[j].codePointAt(0)-base:-1;
        var no2=j+1<chars.length?chars[j+1].codePointAt(0)-base:-1;
        if(no===0x4d){out+=stem;i=j; // virama: inherent vowel nahi
          while(i+1<chars.length&&/[\u200c\u200d]/.test(chars[i+1]))i++;}
        else if(south&&(no===0x46||no===0x47)&&no2===0x3e){out+=stem+(no===0x46?'o':'oo');i=j+1;}
        else if(south&&no===0x46&&no2===0x57){out+=stem+'au';i=j+1;}
        else if(INDIC_MATRA[no]!=null){var mt=INDIC_MATRA[no];
          if(!south&&no===0x47)mt='e';if(!south&&no===0x4b)mt='o';
          out+=stem+mt;i=j;}
        else out+=stem+'a';
        continue;
      }
      if(INDIC_MATRA[off]!=null){out+=INDIC_MATRA[off];continue;}
      // virama/nukta/signs chhod do, baaki character waise hi
      if(off!==0x4d&&off!==0x3c)out+=chars[i];
    }
    return out;
  }
  /* v112 phonetic key: Roman spelling variants ek key par —
     zh/l, sh/s, ch/j, aspirate (th/t, dh/d...), voicing (g/k,
     d/t, b/p — Tamil script me ek hi letter), nasal ending
     (nahin/nahi, mein/me, pranayam/pranayan), vowel length.
     Sirf tokenEq ka dusra raasta hai, len guard ke saath —
     chhote function words (hai/ho/hi) isse match NAHI honge. */
  function phoneticKey(w){
    var s=String(w||'')
      .replace(/zh/g,'l').replace(/sh/g,'s').replace(/chh/g,'c').replace(/ch/g,'c')
      .replace(/jh/g,'j').replace(/kh/g,'k').replace(/gh/g,'g')
      .replace(/th/g,'t').replace(/dh/g,'d').replace(/bh/g,'b')
      .replace(/g/g,'k').replace(/d/g,'t').replace(/b/g,'p').replace(/j/g,'c')
      .replace(/ng/g,'n').replace(/([aeiou])\1+/g,'$1')
      .replace(/[aeiou]$/,'').replace(/m(?=[bcdfghjklmnpqrstvxyz]|$)/g,'n');
    /* ASR final nasal/h aksar girta hai: yahan/yaha, subah/suba,
       kyun/kyu, baatein/baat, nahin/nahi ek key par. Len>=3
       guard se hai/ho/hi jaisi chhoti takkar nahi banti, aur
       sama/saman alag rehte hain (sa vs sam). */
    if(s.length>=3&&/[aeiou]n$/.test(s))s=s.slice(0,-1);
    if(s.length>=3&&/[aeiou]$/.test(s))s=s.slice(0,-1);
    if(s.length>=3&&/h$/.test(s))s=s.slice(0,-1);
    if(s.length>=3&&/[aeiou]$/.test(s))s=s.slice(0,-1);
    return s;
  }

  /* v111: Groq Whisper Hindi gaane aksar Urdu script me deta hai —
     norm() use strip kar deta tha, heard tokens khaali/0% match
     (live Tum Hi Ho 3:23-4:03). Basic Urdu->Roman map. */
  var URDU={'ا':'a','آ':'aa','ب':'b','پ':'p','ت':'t','ٹ':'t','ث':'s','ج':'j','چ':'ch','ح':'h','خ':'kh','د':'d','ڈ':'d','ذ':'z','ر':'r','ڑ':'r','ز':'z','ژ':'zh','س':'s','ش':'sh','ص':'s','ض':'z','ط':'t','ظ':'z','ع':'a','غ':'g','ف':'f','ق':'k','ک':'k','گ':'g','ل':'l','م':'m','ن':'n','ں':'n','و':'o','ہ':'h','ھ':'h','ء':'','ی':'i','ے':'e','ئ':'i','ؤ':'o','َ':'a','ِ':'i','ُ':'u','ّ':'','ْ':'','ٰ':'aa'};
  function urduToRoman(text){
    return Array.from(String(text||'')).map(function(c){return URDU[c]!=null?URDU[c]:c;}).join('');
  }
  function scriptOf(text){
    var t=String(text||'');
    if(/[\u0900-\u097f]/.test(t))return 'devanagari';
    if(/[\u0600-\u06ff]/.test(t))return 'urdu';
    if(/[\u0b80-\u0bff]/.test(t))return 'tamil';
    if(/[\u0c00-\u0c7f]/.test(t))return 'telugu';
    if(/[\u0c80-\u0cff]/.test(t))return 'kannada';
    if(/[\u0d00-\u0d7f]/.test(t))return 'malayalam';
    if(/[\u0980-\u09ff]/.test(t))return 'bengali';
    if(/[a-zA-Z]/.test(t))return 'roman';
    return t.trim()?'other':'empty';
  }
  var CANON_ALIAS={u:'you',ur:'your'}; // English ASR short forms
  function canonTokens(text){
    var t=urduToRoman(indicToRoman(devanagariToRoman(String(text||''))));
    return norm(t).split(' ').filter(Boolean).map(function(w){
      var f=foldRoman(w);return CANON_ALIAS[f]||f;}).filter(Boolean);
  }
  function editDist(a,b){
    var dp=[];for(var i=0;i<=a.length;i++){dp.push([i]);}
    for(var j=1;j<=b.length;j++)dp[0][j]=j;
    for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)
      dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    return dp[a.length][b.length];
  }
  function tokenEq(a,b){
    if(a===b)return true;
    // v111 Urdu short vowels likhe nahi jaate (tm=tum, dl=dil):
    // consonant skeleton barabar + (ek token vowel-less ho ya
    // pehla vowel same) — dil/dal, tum/team galat match nahi.
    var sa=a.replace(/[aeiouy]/g,''),sb=b.replace(/[aeiouy]/g,'');
    var va=(a.match(/[aeiou]/)||[])[0],vb=(b.match(/[aeiou]/)||[])[0];
    if(sa.length>=2&&sa===sb&&(!va||!vb||va===vb))return true;
    // v112 phonetic key (zh/l, aspirate, voicing, nasal ending):
    // key len>=2 aur dono token len>=2 — hai/ho/hi key 'h' len1,
    // isliye function words isse kabhi match nahi honge.
    if(a.length>=2&&b.length>=2){
      var ka=phoneticKey(a),kb=phoneticKey(b);
      if(ka.length>=2&&ka===kb)return true;
    }
    if(a.length<3||b.length<3){
      // aan/aanu jaisa sirf prefix case — ni/hi/ji jaisi 1-edit
      // takkar wrong-song match badha deti hai, woh nahi.
      return Math.min(a.length,b.length)>=2&&va&&va===vb&&
        (a.indexOf(b)===0||b.indexOf(a)===0);
    }
    // prefix sirf tab jab chhota token lambe ka bada hissa ho
    // (varum/varumo haan, man/manassil nahi — wrong-song guard)
    if(a.indexOf(b)===0||b.indexOf(a)===0)
      return Math.min(a.length,b.length)>=4&&
        Math.min(a.length,b.length)/Math.max(a.length,b.length)>=0.65;
    var d=editDist(a,b);
    return d<=1&&Math.max(a.length,b.length)>=4||d<=2&&Math.max(a.length,b.length)>=7;
  }
  function buildAsrEvidence(input) {
    input = input || {};
    /* v111 clip filtering + diagnostics (live Tum Hi Ho 3:23-4:03,
       match 0%): (1) lyric/heard words absolute song-time me hon
       toh clipStart ghata kar relative banao — pehle saare words
       clip filter me gir jaate the; (2) heard negative/bahar wale
       drop+count; (3) heard sample/count/script diagnostics taaki
       0% ka kaaran dikhe (instrumental/hallucination/script). */
    var clipLen=+input.clipLen||0, clipStart=+input.clipStart||0;
    var rawLyr=input.lyricWords||[], rawHeard=input.asrWords||[];
    if (!rawLyr.length || !rawHeard.length) return null;
    var startOf=function(w){var st=w&&(w.start!=null?w.start:w.t);
      return st!=null&&isFinite(st)?+st:null;};
    var textOf=function(w){return String((w&&(w.w||w.text))||w||'');};
    // Absolute-time detect: zyadaatar timed words clipLen se aage
    // aur clipStart ke aas-paas hon toh woh song-time hai.
    var absOffset=function(list){
      if(!(clipLen>0&&clipStart>0))return 0;
      var timed=list.map(startOf).filter(function(x){return x!=null;});
      if(!timed.length)return 0;
      var beyond=timed.filter(function(x){return x>clipLen+0.5;}).length;
      var near=timed.filter(function(x){return x>=clipStart-2&&x<=clipStart+clipLen+2;}).length;
      return (beyond/timed.length>0.5&&near/timed.length>0.5)?clipStart:0;
    };
    var lyrOff=absOffset(rawLyr), heardOff=absOffset(rawHeard);
    var lyr=[], lyrTimes=[], lyrLines=[], droppedLyr=0, unsupportedLyr=0;
    rawLyr.forEach(function(w){
      var st=startOf(w); if(st!=null)st-=lyrOff;
      if(clipLen>0&&st!=null&&(st<-0.5||st>clipLen+0.5)){droppedLyr++;return;}
      var toks=canonTokens(textOf(w));
      if(!toks.length&&/[^\s\p{P}\p{S}]/u.test(textOf(w)))unsupportedLyr++;
      toks.forEach(function(tok){lyr.push(tok);lyrTimes.push(st);lyrLines.push(w&&w.line!=null?w.line:null);});
    });
    var heard=[], heardTimes=[], droppedHeard=0, unsupportedHeard=0;
    rawHeard.forEach(function(w){
      var st=startOf(w); if(st!=null)st-=heardOff;
      if(clipLen>0&&st!=null&&(st<-0.5||st>clipLen+2)){droppedHeard++;return;}
      var toks=canonTokens(textOf(w));
      if(!toks.length&&/[^\s\p{P}\p{S}]/u.test(textOf(w)))unsupportedHeard++;
      toks.forEach(function(tok){heard.push(tok);heardTimes.push(st);});
    });
    var heardRawText=rawHeard.map(textOf).join(' ');
    var diagnostics={
      clipStart:clipStart||null,clipLen:clipLen||null,
      lyricRaw:rawLyr.length,heardRaw:rawHeard.length,
      lyricCanon:lyr.length,heardCanon:heard.length,
      droppedLyricOutsideClip:droppedLyr,droppedHeardOutsideClip:droppedHeard,
      droppedUnsupportedLyric:unsupportedLyr,droppedUnsupportedHeard:unsupportedHeard,
      lyricAbsoluteTimeCorrected:!!lyrOff,heardAbsoluteTimeCorrected:!!heardOff,
      heardScript:scriptOf(heardRawText),
      lyricScript:scriptOf(rawLyr.map(textOf).join(' ')),
      heardSample:rawHeard.slice(0,8).map(textOf).join(' ').slice(0,120),
      lyricSample:rawLyr.slice(0,8).map(textOf).join(' ').slice(0,120),
      reason:!heard.length?'heard canon tokens 0 — script/instrumental/hallucination check karo'
        :!lyr.length?'lyric canon tokens 0 — clip filter/script check karo':null};
    /* v112 sequence alignment: LCS + split/joined moves —
       ASR aksar do words jod deta hai (en manassil -> enmanassil)
       ya ek word tod deta hai (thirike -> thiri ke); pehle ye
       dono taraf match kho dete the. Value = matched lyric
       tokens. Repeated chorus ek hi heard chorus se do baar
       match nahi hoga (sequence ek baar hi consume hoti hai),
       aur matchRatio 1 se upar kabhi nahi (cap min(n,m)).
       Denominator sach me report hota hai: matchRatio =
       matched/min(lyric,heard), coverage = matchedLyric/lyric,
       precision = matchedHeard/heard. */
    var n=lyr.length,m=heard.length,dp=[];
    // joined/split equality sakht: exact/phonetic/1-edit hi —
    // loose edit-2 se en+manassil sirf manassil se match ho
    // jaata tha aur repeated chorus coverage badh jaati thi.
    var joinEq=function(x,y){
      if(x.length<4||y.length<4)return false;
      if(x===y)return true;
      var kx=phoneticKey(x),ky=phoneticKey(y);
      if(kx.length>=4&&kx===ky)return true;
      return Math.max(x.length,y.length)>=6&&editDist(x,y)<=1;
    };
    for(var i=0;i<=n;i++){dp.push(new Array(m+1).fill(0));}
    for(i=n-1;i>=0;i--)for(var j=m-1;j>=0;j--){
      var best=Math.max(dp[i+1][j],dp[i][j+1]);
      if(tokenEq(lyr[i],heard[j]))best=Math.max(best,1+dp[i+1][j+1]);
      if(i+1<n&&lyr[i].length>=2&&lyr[i+1].length>=2&&
         joinEq(lyr[i]+lyr[i+1],heard[j]))best=Math.max(best,2+dp[i+2][j+1]);
      if(j+1<m&&heard[j].length>=2&&heard[j+1].length>=2&&
         joinEq(lyr[i],heard[j]+heard[j+1]))best=Math.max(best,1+dp[i+1][j+2]);
      dp[i][j]=best;
    }
    var matchedLyric=(n&&m)?dp[0][0]:0;
    var matched=Math.min(matchedLyric,n,m);
    var matchRatio=matched/Math.max(1,Math.min(n,m));
    var coverage=matchedLyric/Math.max(1,n);
    var signedDeltas=[],a=0,b=0,matchedHeard=0,matchedIdx=[],anchorByIdx={};
    while(a<n&&b<m){
      if(tokenEq(lyr[a],heard[b])&&dp[a][b]===1+dp[a+1][b+1]){
        if(lyrTimes[a]!=null&&heardTimes[b]!=null){signedDeltas.push(heardTimes[b]-lyrTimes[a]);anchorByIdx[a]=heardTimes[b]-lyrTimes[a];}
        matchedIdx.push(a);matchedHeard++;a++;b++;
      } else if(a+1<n&&lyr[a].length>=2&&lyr[a+1].length>=2&&
          joinEq(lyr[a]+lyr[a+1],heard[b])&&dp[a][b]===2+dp[a+2][b+1]){
        if(lyrTimes[a]!=null&&heardTimes[b]!=null){signedDeltas.push(heardTimes[b]-lyrTimes[a]);anchorByIdx[a]=heardTimes[b]-lyrTimes[a];}
        matchedIdx.push(a,a+1);matchedHeard++;a+=2;b++;
      } else if(b+1<m&&heard[b].length>=2&&heard[b+1].length>=2&&
          joinEq(lyr[a],heard[b]+heard[b+1])&&dp[a][b]===1+dp[a+1][b+2]){
        if(lyrTimes[a]!=null&&heardTimes[b]!=null){signedDeltas.push(heardTimes[b]-lyrTimes[a]);anchorByIdx[a]=heardTimes[b]-lyrTimes[a];}
        matchedIdx.push(a);matchedHeard+=2;a++;b+=2;
      } else if(dp[a+1][b]>=dp[a][b+1])a++; else b++;
    }
    var precision=matchedHeard/Math.max(1,m);
    diagnostics.denominator=Math.min(n,m);
    diagnostics.matchedLyric=matchedLyric;
    diagnostics.matchedHeard=matchedHeard;
    var deltas=signedDeltas.map(function(d){return Math.abs(d);});
    deltas.sort(function(x,y){return x-y;});
    var median=deltas.length?deltas[Math.floor(deltas.length/2)]:null;
    /* v113 signed timing offset — sirf measurement, lyric timing
       auto-shift NAHI hoti, forced alignment ka daava bhi nahi.
       signed delta = heardTime - lyricTime: positive matlab word
       suna baad me par lyric pehle dikha = lyrics early/pehle;
       negative matlab lyric baad me dikha = lyrics late.
       offsetSpreadSec = p90-p10 (nearest-rank, index
       floor(p*(n-1))); anchors<2 par null. Direction sirf
       anchors>=5 par: |signed median|>=0.25s early/late,
       warna in-sync; anchors kam hon toh insufficient-anchors. */
    var signedSorted=signedDeltas.slice().sort(function(x,y){return x-y;});
    var signedMedian=!signedSorted.length?null
      :signedSorted.length%2?signedSorted[Math.floor(signedSorted.length/2)]
      :(signedSorted[signedSorted.length/2-1]+signedSorted[signedSorted.length/2])/2;
    var quantile=function(q){return signedSorted[Math.floor(q*(signedSorted.length-1))];};
    var offsetSpread=signedSorted.length>=2?quantile(0.9)-quantile(0.1):null;
    var within035=signedDeltas.length
      ?signedDeltas.filter(function(d){return Math.abs(d)<=0.35+1e-9;}).length/signedDeltas.length*100:null;
    var offsetDirection=signedDeltas.length<5?'insufficient-anchors'
      :signedMedian>=0.25-1e-9?'lyrics-early'
      :signedMedian<=-0.25+1e-9?'lyrics-late':'in-sync';
    /* v114 per-segment (line) ASR/alignment evidence: global
       coverage kam ho toh bhi strong lines counted, uncertain
       lines overall confidence ghataati hain. Line na ho toh
       saare tokens ek segment. */
    var segMap={},segOrder=[];
    lyr.forEach(function(tok,idx){var ln=lyrLines[idx]==null?0:lyrLines[idx];
      if(!segMap[ln]){segMap[ln]={line:ln,lyricTokens:0,matchedTokens:0,anchors:0,deltas:[]};segOrder.push(ln);}
      segMap[ln].lyricTokens++;});
    matchedIdx.forEach(function(idx){var ln=lyrLines[idx]==null?0:lyrLines[idx];
      if(segMap[ln])segMap[ln].matchedTokens++;});
    Object.keys(anchorByIdx).forEach(function(idx){var ln=lyrLines[idx]==null?0:lyrLines[idx];
      if(segMap[ln]){segMap[ln].anchors++;segMap[ln].deltas.push(Math.abs(anchorByIdx[idx]));}});
    var segmentEvidence=segOrder.map(function(ln){var g=segMap[ln];
      var ds=g.deltas.slice().sort(function(x,y){return x-y;});
      return {line:ln,lyricTokens:g.lyricTokens,matchedTokens:g.matchedTokens,
        coverage:round3(g.lyricTokens?g.matchedTokens/g.lyricTokens:0),
        anchors:g.anchors,
        medianAnchorDeltaSec:ds.length?round3(ds[Math.floor(ds.length/2)]):null};});
    var selfCheck=!!input.lyricsFromAsr;
    if(!diagnostics.reason&&matched===0)
      diagnostics.reason='heard words mile par koi token match nahi — clip/instrumental/wrong-segment check karo';
    return {
      asr:{performed:true,independent:false,selfCheck:selfCheck,
        provider:'whisper-chain-local',model:input.model||'whisper',
        matchRatio:round3(matchRatio),coverage:round3(coverage),
        precision:round3(precision),denominator:Math.min(n,m),
        matched:matched,matchedLyric:matchedLyric,matchedHeard:matchedHeard,
        lyricWords:n,heardWords:m,
        heardSample:diagnostics.heardSample,diagnostics:diagnostics,segmentEvidence:segmentEvidence,
        normalization:'indic+urdu-roman+phonetic-fold+fuzzy+split-merge-lcs',
        note:selfCheck?'lyrics khud Whisper se bane — self-check, independent nahi'
          :'Whisper ne audio suna, lyrics dusre source se — ASR evidence hai par dusra independent ASR provider nahi'},
      forcedAlignment:{performed:false,approximate:true,
        method:'approximate-asr-anchor-alignment',
        label:'approximate alignment (ASR anchor) — forced alignment nahi',
        coverage:round3(coverage),
        confidence:round3(Math.min(0.74,coverage*(median==null?0.5:median<=0.35?1:median<=0.8?0.8:0.55))),
        medianAnchorDeltaSec:median==null?null:round3(median),
        signedMedianOffsetSec:signedMedian==null?null:round3(signedMedian),
        offsetSpreadSec:offsetSpread==null?null:round3(offsetSpread),
        within035Pct:within035==null?null:Math.round(within035*10)/10,
        offsetDirection:offsetDirection,
        offsetDefinition:'heardTime-lyricTime; positive=lyrics early/pehle, negative=lyrics late/baad me; sirf measurement, auto-shift nahi',
        anchors:deltas.length}
    };
  }
  function validateLyricsAudio(input) {
    input = input || {};
    var words = input.words || [], identity = input.identity || null;
    var windows = (input.audio && input.audio.windows) || input.windows || [];
    var winSec = input.winSec || 0.25;
    var issues = [], segments = [];
    var title = input.title || '', version = versionOf(title);
    var src = input.timingSource || 'unknown';
    var evIn = input.evidence || {};
    var asr = evIn.asr || input.asrEvidence || null;
    var align = evIn.forcedAlignment || input.forcedAlignmentEvidence || null;
    var norm01 = function (v) { v = +v; if (!isFinite(v)) return null; return v > 1 ? v / 100 : v; };
    var asrMatch = asr ? norm01(asr.matchRatio != null ? asr.matchRatio : asr.confidence) : null;
    var alignCov = align ? norm01(align.coverage) : null;
    var alignConf = align ? norm01(align.confidence) : null;
    var asrOk = !!(asr && asr.performed && asr.independent && asrMatch != null && asrMatch >= 0.85);
    var alignMethodOk = !!(align && ['forced-alignment','groq-word-timestamp-alignment',
      'whisperx-forced-alignment','mfa-forced-alignment'].indexOf(align.method) >= 0);
    var alignOk = !!(align && align.performed && !align.approximate && alignMethodOk &&
      alignCov != null && alignCov >= 0.9 && alignConf != null && alignConf >= 0.75);
    var methods = [];
    words.forEach(function (w) { var m = timingMethodOf(w, src);
      if (methods.indexOf(m) < 0) methods.push(m); });
    var timingMethod = input.timingMethod || (methods.length ? methods.join('+') : timingMethodOf(null, src));
    if (!words.length) return { status:'FAILED', verified:false, approvalState:'NOT_APPROVED',
      confidence:0, hardCap:59, wrongSong:false, unverified:true, timingMethod:timingMethod,
      timingMethods:methods, verification:{ state:'FAILED', missing:['lyrics'] },
      issues:[{kind:'missing',severity:'critical',at:0,what:'Lyrics missing hain'}],
      segments:[], evidence:'0 lyric words' };
    if (version !== 'original') issues.push({ kind:'version', severity:'major', at:null,
      what:'Version ' + version + ' hai — original lyrics timing alag ho sakti hai, verify zaroori' });
    var wrongSong = !!(identity && (identity.verdict === 'reject' || identity.confidence < 45));
    var identityOk = !!(identity && identity.verdict === 'accept' && identity.confidence >= 70);
    if (wrongSong) issues.push({kind:'wrong-song',severity:'critical',at:null,
      what:'Lyrics dusre gaane ke lagte hain (identity ' + identity.confidence + '/100)'});
    else if (!identity) issues.push({kind:'identity-missing',severity:'major',at:null,
      what:'Lyrics identity verify nahi hua — UNVERIFIED maana jayega'});
    else if (!identityOk) issues.push({kind:'identity-low',severity:'major',at:null,
      what:'Identity confidence kam hai (' + identity.confidence + '/100) — UNVERIFIED'});
    var interpolated = methods.some(function (m) {
      return m === 'interpolated-estimate' || m === 'unknown' || m === 'asr-labelled-unverified'; });
    if (interpolated) issues.push({kind:'timing-unverified',severity:'major',at:words[0].start,
      what:'Timing method ' + timingMethod + ' hai — asal vocal alignment verified nahi'});
    else if (methods.indexOf('line-timestamp-interpolated') >= 0)
      issues.push({kind:'timing-line-level',severity:'minor',at:words[0].start,
        what:'Line timestamp trusted hai par word timing line ke andar interpolated hai — word-level verified nahi'});
    // audio windows evidence
    var mean = windows.length ? windows.reduce(function(a,w){return a+(w.rms||0);},0)/windows.length : 0;
    var windowsUsable = windows.length > 0 && mean > 0.005;
    if (!windowsUsable) issues.push({kind:'audio-evidence-missing',severity:'major',at:null,
      what:'Audio windows evidence nahi hai — audio se verification nahi hua, UNVERIFIED'});
    var asrPartial = !!(asr && asr.performed && asrMatch != null);
    var alignApprox = !!(align && align.approximate);
    if (!asrOk) issues.push({kind:'asr-evidence-missing',severity:'major',at:null,
      what:asrPartial?((asr.independent?'Independent ASR':'Whisper ASR')+' evidence hai (match '+Math.round(asrMatch*100)+'%)'+(asr.independent?' par match/evidence threshold pura nahi':' par dusra independent ASR nahi')+' — lyrics text VERIFIED nahi')
        :'Independent ASR lyrics verification nahi hua — lyrics text VERIFIED nahi'});
    if (!alignOk) issues.push({kind:'alignment-evidence-missing',severity:'major',at:null,
      what:alignApprox?'Alignment approximate hai (ASR anchor) — forced alignment nahi, word timing VERIFIED nahi'
        :'Forced alignment evidence nahi hai — word timing VERIFIED nahi'});
    // line segments
    var lines=[], cur=[];
    words.forEach(function(w,i){ if(i && (w.line!==words[i-1].line || w.start-words[i-1].end>1.2)){lines.push(cur);cur=[];} cur.push(w); });
    if(cur.length)lines.push(cur);
    var quietWords=0, checked=0, vocalActiveNoLyric=0, activeWins=0;
    var lineTextCount={};
    lines.forEach(function(line){
      var txt=norm(line.map(function(w){return w.w;}).join(' '));
      lineTextCount[txt]=(lineTextCount[txt]||0)+1;
    });
    var repeated=Object.keys(lineTextCount).filter(function(k){return k && lineTextCount[k]>1;}).length;
    // confidence cap evidence se: bina ASR/alignment 74 se upar kabhi nahi
    /* v114 graduated cap: pehle ASR match>=70 par bhi flat 84
       ceiling tha (Kesariya confidence 84 par atka) chahe audio
       windows + alignment anchors maujood hon. Ab evidence jitna
       strong, cap utna — par VERIFIED status/hardCap 89 tab tak
       nahi badlega jab tak poora evidence threshold pass na ho. */
    var alignPartial = !!(align && (align.performed || align.approximate) &&
      alignCov != null && alignCov > 0 && (align.anchors || 0) >= 3);
    var timedAlign = !!(align && align.timedWords && (align.timedWordRatio == null || align.timedWordRatio >= 0.9) &&
      (align.anchors || 0) >= 5 && align.medianAnchorDeltaSec != null && align.medianAnchorDeltaSec <= 0.8);
    var confCap = 100;
    if (!asrOk || !alignOk) {
      if (asrOk && alignPartial && alignCov >= 0.7) confCap = 92;
      else if (asrPartial && asr.independent && asrMatch >= 0.85 && alignPartial) confCap = 90;
      else if (asrPartial && asrMatch >= 0.7 && !asr.selfCheck) confCap = 84;
      else confCap = 74;
    }
    if (!identityOk) confCap = Math.min(confCap, 64);
    if (!windowsUsable) confCap = Math.min(confCap, 64);
    if (interpolated) confCap = Math.min(confCap, 64);
    var segEvList = (asr && asr.segmentEvidence) || [];
    var segEvByLine = {};
    segEvList.forEach(function (g) { segEvByLine[g.line] = g; });
    lines.forEach(function(line,li){
      var start=line[0].start, end=line[line.length-1].end;
      var span=Math.max(0.1,end-start), density=line.length/span;
      var q=0,c=0;
      line.forEach(function(w){ var win=windows[Math.floor(w.start/winSec)]; if(win&&mean>0.005){c++;checked++; if(win.rms<mean*0.12){q++;quietWords++;}} });
      // v114 segment ASR coverage (line evidence ho toh wahi)
      // + audio windows share + alignment anchors counted.
      // Segment evidence ho toh confidence usi par based hai —
      // identity ka bada base uncertain line ko inflate nahi
      // karega. Approximate alignment proportional credit,
      // fake performed claim nahi.
      var winShare=line.length?c/line.length:0;
      var segEv=segEvByLine[line[0].line!=null?line[0].line:li]||segEvList[li]||null;
      var segCov=segEv?segEv.coverage:null;
      var conf;
      if(segCov!=null&&asrPartial&&!asr.selfCheck){
        conf=40+Math.round((identity?identity.confidence:45)*0.15);
        if(windowsUsable&&c)conf+=Math.round(5*winShare);
        conf+=Math.round(Math.pow(segCov,1.5)*(asr.independent?25:12));
        if(alignOk)conf+=Math.round(segCov*10);
        else if(alignPartial)conf+=Math.round(segCov*6*(alignConf!=null?alignConf:0.7));
      }else{
        conf=identity?Math.min(identity.confidence,80):45;
        if(windowsUsable&&c)conf+=Math.round(5*winShare);
        if(asrPartial&&!asr.selfCheck)conf+=Math.round(asrMatch*(asr.independent?10:5));
        if(alignOk)conf+=Math.round(alignCov*10);
        else if(alignPartial)conf+=Math.round(alignCov*6*(alignConf!=null?alignConf:0.7));
      }
      if(c)conf-=Math.round(q/c*45);
      if(density>4.5){conf-=8;issues.push({kind:'fast-rap',severity:'minor',at:start,what:'Fast/dense vocals ('+density.toFixed(1)+' words/s) — segment confidence kam'});}
      conf=clamp(Math.round(Math.min(conf,confCap)),0,100);
      var segMethods=[]; line.forEach(function(w){var m=timingMethodOf(w,src);
        if(segMethods.indexOf(m)<0)segMethods.push(m);});
      var quietRatioSeg=c?q/c:null;
      // v114 segment verified sirf apne evidence par: segment
      // ASR coverage>=90 + timed anchors (global performed ya
      // segment median<=0.8) + windows checked>=80% + quiet kam.
      var segAlignOk=alignOk||(timedAlign&&segEv&&segEv.anchors>=2&&
        segEv.medianAnchorDeltaSec!=null&&segEv.medianAnchorDeltaSec<=0.8);
      var status=wrongSong?'FAILED'
        :(quietRatioSeg!=null&&quietRatioSeg>0.45)?'mismatch'
        :(identityOk&&windowsUsable&&winShare>=0.8&&asrOk&&segAlignOk&&
          (segCov==null||segCov>=0.9)&&(quietRatioSeg==null||quietRatioSeg<=0.28)&&conf>=75)?'verified'
        :(conf>=55?'uncertain':'unverified');
      segments.push({index:li,start:round3(start),end:round3(end),words:line.length,confidence:conf,status:status,
        timingMethod:segMethods.join('+'),timingMethods:segMethods,
        asrCoverage:segCov==null?null:round3(segCov),
        windowsChecked:c,windowsShare:round3(winShare),
        anchors:segEv?segEv.anchors:null,
        quietRatio:quietRatioSeg==null?null:round3(quietRatioSeg),density:round3(density)});
      if(status==='mismatch')issues.push({kind:'segment-mismatch',severity:'major',at:start,
        what:'Segment '+(li+1)+' ke words khaamosh audio par hain — lyrics/audio mismatch'});
      else if(status==='uncertain'||status==='unverified')issues.push({kind:'segment-unverified',severity:'minor',at:start,
        what:'Segment '+(li+1)+' '+status+' hai ('+conf+'/100, timing '+segMethods.join('+')+') — verified nahi'});
    });
    if(windowsUsable){
      windows.forEach(function(w,i){ var t=i*winSec; if(w.rms>mean*0.55){activeWins++;
        var covered=words.some(function(x){return t>=x.start-0.3&&t<=x.end+0.3;});
        if(!covered)vocalActiveNoLyric++; }});
      var uncovered=activeWins?vocalActiveNoLyric/activeWins:0;
      if(uncovered>0.35)issues.push({kind:'missing-segment',severity:'major',at:null,
        what:Math.round(uncovered*100)+'% active audio par lyric nahi — missing lines/instrumental verify karo'});
    }
    for(var i=1;i<words.length;i++){var gap=words[i].start-words[i-1].end;
      if(gap>6)issues.push({kind:'instrumental-gap',severity:'minor',at:words[i-1].end,
        what:gap.toFixed(1)+'s lyric gap — instrumental/pause verify karo'});}
    if(repeated)issues.push({kind:'repeated-chorus',severity:'minor',at:null,
      what:repeated+' repeated line(s) — har chorus alag segment me check hua, verified claim evidence par hi'});
    var quietRatio=checked?quietWords/checked:null;
    if(quietRatio!=null&&quietRatio>0.45)issues.push({kind:'timing-shift',severity:'major',at:words[0].start,
      what:Math.round(quietRatio*100)+'% words khaamosh audio par — lyrics ahead/behind lagte hain'});
    // v114 word-weighted confidence; uncertain/unverified
    // segments overall ghataate hain (sirf label nahi).
    var segWords=segments.reduce(function(a,x){return a+x.words;},0)||1;
    var weighted=segments.reduce(function(a,x){return a+x.confidence*x.words;},0)/segWords;
    var shareOf=function(st){return segments.filter(function(x){return x.status===st;})
      .reduce(function(a,x){return a+x.words;},0)/segWords;};
    var verifiedShare=shareOf('verified'),uncertainShare=shareOf('uncertain'),
      unverifiedShare=shareOf('unverified'),mismatchShare=shareOf('mismatch');
    var segPenalty=Math.round(uncertainShare*6+unverifiedShare*12+mismatchShare*20);
    var avgConf=segments.length?clamp(Math.round(weighted-segPenalty),0,100):0;
    var checkedRatio=words.length?checked/words.length:0;
    var mismatch=issues.some(function(x){return x.kind==='segment-mismatch'||x.kind==='timing-shift'||x.kind==='missing-segment';});
    var missing=[];
    if(!identityOk)missing.push('identity');
    if(!windowsUsable||checkedRatio<0.8)missing.push('audio-windows');
    if(!asrOk)missing.push('independent-asr');
    // v114 alignment segment-wise counted: global coverage<90
    // ho par >=90% words verified segments me hon (timed
    // anchors ke saath) toh alignment evidence pura maana
    // jayega; warna missing hi rahega, fake VERIFIED nahi.
    var alignEffective=alignOk||(timedAlign&&verifiedShare>=0.9);
    if(!alignEffective)missing.push('forced-alignment');
    if(verifiedShare<0.9)missing.push('segment-confidence');
    if(interpolated)missing.push('trusted-timing');
    var fullEvidence=!missing.length&&quietRatio!=null&&quietRatio<=0.28&&
      !issues.some(function(x){return x.severity==='major'||x.severity==='critical';});
    var status=wrongSong?'FAILED':mismatch?'MISMATCH':fullEvidence?'VERIFIED':'UNVERIFIED';
    var hardCap=wrongSong?39:status==='MISMATCH'?79:status==='UNVERIFIED'?89:100;
    return {status:status,verified:status==='VERIFIED',
      approvalState:status==='VERIFIED'?'APPROVED':'NOT_APPROVED',
      confidence:avgConf,hardCap:hardCap,wrongSong:wrongSong,
      checkedRatio:round3(checkedRatio),windowsChecked:checked,
      verifiedShare:round3(verifiedShare),uncertainShare:round3(uncertainShare),
      segmentCounts:{verified:segments.filter(function(x){return x.status==='verified';}).length,
        uncertain:segments.filter(function(x){return x.status==='uncertain';}).length,
        unverified:segments.filter(function(x){return x.status==='unverified';}).length,
        mismatch:segments.filter(function(x){return x.status==='mismatch';}).length},
      unverified:status!=='VERIFIED',issues:issues,segments:segments,
      timingMethod:timingMethod,timingMethods:methods,
      quietRatio:quietRatio==null?null:round3(quietRatio),repeatedLines:repeated,
      verification:{state:status,missing:missing,evidence:{
        identity:identity?identity.confidence+'/100 '+identity.verdict:'missing',
        audioWindows:windowsUsable?checked+'/'+words.length+' words checked':'missing',
        independentAsr:asrOk?'match '+Math.round(asrMatch*100)+'%':(asrPartial?(asr.independent?'independent match ':'whisper match ')+Math.round(asrMatch*100)+'%'+(asr.independent?' (threshold kam)':' (independent provider nahi)'):'missing/insufficient'),
        forcedAlignment:alignOk?(align.method||'alignment')+' coverage '+Math.round(alignCov*100)+'%':(alignApprox?'approximate ASR-anchor coverage '+Math.round((alignCov||0)*100)+'% (forced nahi)':'missing/insufficient'),
        timingMethod:timingMethod}},
      evidence:'identity '+(identity?identity.confidence+'/100 '+identity.verdict:'nahi')+
        ', timing '+timingMethod+', '+segments.length+' segments, avg confidence '+avgConf+
        '/100, audio windows '+(checked?checked+'/'+words.length+' words checked':'nahi')+
        ', ASR '+(asrOk?'independent match '+Math.round(asrMatch*100)+'%':asrPartial?(asr.independent?'independent match ':'whisper match ')+Math.round(asrMatch*100)+'%'+(asr.independent?' (threshold kam)':' (independent nahi)'):'nahi')+
        ', alignment '+(alignOk?(align.method||'alignment')+' coverage '+Math.round(alignCov*100)+'%':alignApprox?'approximate (forced nahi)':'nahi')+
        ' — evidence missing ho toh UNVERIFIED, fake VERIFIED nahi'};
  }

  var api = { validateLyricsAudio: validateLyricsAudio, buildAsrEvidence: buildAsrEvidence, devanagariToRoman: devanagariToRoman, urduToRoman: urduToRoman, indicToRoman: indicToRoman, phoneticKey: phoneticKey, tokenEq: tokenEq, scriptOf: scriptOf, canonTokens: canonTokens, norm: norm, cleanTitle: cleanTitle, versionOf: versionOf,
    languageGuess: languageGuess, asrLanguageHint: asrLanguageHint, titleScore: titleScore, artistScore: artistScore,
    identityKey: identityKey, verifyIdentity: verifyIdentity,
    clampOffset: clampOffset, parseOffsetStore: parseOffsetStore,
    getTrackOffset: getTrackOffset, setTrackOffset: setTrackOffset,
    applyOffset: applyOffset, trimWords: trimWords, activeAt: activeAt,
    playbackState: playbackState, estimateOffsetWide: estimateOffsetWide,
    energyAlignment: energyAlignment, timingKind: timingKind, timingMethodOf: timingMethodOf,
    createGuard: createGuard, diagnostics: diagnostics, OFFSET_LIMIT: OFFSET_LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LCVMusicSync = api;
})(typeof window !== 'undefined' ? window : globalThis);
