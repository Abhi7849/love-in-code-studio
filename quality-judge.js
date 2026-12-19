/* ============================================================
   CIPHER QUALITY JUDGE v105 — accurate/trustworthy rating engine — final export judge, download se pehle.
   Overall (documented, no double-count): Audio sync 20 / Video
   effects 15 / Beat sync 15 / Visual 15 / Emoji sync 10 / Lyrics
   sync 10 / Transitions 10 / Rendering 5 = 100. Editing Quality
   aur Audio-Video Sync alag diagnostic ratings hain — overall me
   dobara add nahi hoti. 92+ READY (95+ Excellent),
   <92 QUALITY REPAIR REQUIRED, inspect adhoora = NOT FULLY VERIFIED,
   critical = download BLOCK. Score kabhi manipulate nahi hota.
   HONESTY: jo inspect nahi hua woh pass nahi — category
   'not-inspected' rahegi, points aadhe se zyada nahi milenge aur
   total 84 se upar nahi jayega jab tak sab measured na ho.
   Measured technical check aur subjective design judgement alag
   rakhe hain. Original kabhi auto-modify nahi — fix sirf suggest,
   apply sirf user approval par (app.js safe actions).
   Pure logic Node me test hota hai; browser inspectors neeche hain.
   ============================================================ */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var round1 = function (v) { return Math.round(v * 10) / 10; };
  function fmtT(t) {
    if (t == null || !isFinite(t)) return '--:--';
    var s = Math.max(0, t), m = Math.floor(s / 60), sec = s - m * 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
  }

  var WEIGHTS = { audioSync: 20, effects: 15, beat: 15, visual: 15, emoji: 10, lyrics: 10, transitions: 10, rendering: 5 };
  var LABELS = { audioSync: 'Audio synchronization', effects: 'Video effects', beat: 'Beat synchronization',
    visual: 'Visual quality', emoji: 'Emoji synchronization', lyrics: 'Lyrics synchronization',
    transitions: 'Transitions', rendering: 'Rendering quality' };
  var EDITING_WEIGHTS = { creativity: 15, cuts: 15, effects: 15, musicBeat: 15, composition: 10,
    color: 10, textEmojiAnim: 10, storytelling: 5, rendering: 5 };
  var EDITING_LABELS = { creativity: 'Editing creativity', cuts: 'Cuts and transitions',
    effects: 'Effects execution', musicBeat: 'Music and beat synchronization', composition: 'Visual composition',
    color: 'Color grading', textEmojiAnim: 'Text, emojis and animations', storytelling: 'Storytelling and flow',
    rendering: 'Technical rendering quality' };
  // Internal measured sub-judges apne raw scale par chalte hain; overall
  // category me sirf ek baar documented weight se map hote hain.
  var RAW_WEIGHTS = { lyrics: 25, audio: 15, visual: 15, smoothness: 15, text: 10, transitions: 10, export: 10 };
  var RAW_LABELS = { lyrics: 'Lyrics timing (raw)', audio: 'Audio (raw)', visual: 'Visual quality',
    smoothness: 'Smoothness (raw)', text: 'Text accuracy (raw)', transitions: 'Transitions', export: 'Export integrity (raw)' };

  function problem(cat, severity, at, what, fix, action, measure) {
    return { category: cat, severity: severity, at: at == null ? null : round1(at),
      atLabel: at == null ? null : fmtT(at), what: what, fix: fix || '', action: action || null,
      // v115: asal measured value (peak/rms/clipRatio) saath rakho taaki
      // auto-fix andaza nahi, measurement se gain tay kare.
      measure: measure || null,
      measured: true };
  }
  function catResult(key, score, inspected, evidence, problems, subjective) {
    var max = RAW_WEIGHTS[key] || WEIGHTS[key] || EDITING_WEIGHTS[key];
    var s = clamp(score, 0, max);
    if (!inspected) s = Math.min(s, max * 0.5); // bina inspect aadhe se zyada kabhi nahi
    return { key: key, label: RAW_LABELS[key] || LABELS[key] || EDITING_LABELS[key], max: max, score: round1(s),
      inspected: !!inspected, evidence: evidence || 'inspect nahi hua',
      subjective: !!subjective, problems: problems || [] };
  }


  /* ---------- beat tracker: asal audio onset + tempo grid ----------
     v101: purana 0.25s RMS window + 1.7x threshold compressed gaano
     par beat miss kar deta tha (live beat 7.4/15). Ab 10ms hop par
     energy + spectral-flux-proxy (sample-diff energy) novelty,
     adaptive threshold, autocorrelation tempo (60-200 BPM) aur
     phase grid. Ye measured estimate hai, fake claim nahi:
     confidence grid/onset evidence se banta hai. */
  function medianOf(a) {
    if (!a.length) return 0;
    var b = a.slice().sort(function (x, y) { return x - y; });
    return b[Math.floor(b.length / 2)];
  }
  function detectBeats(channels, sampleRate, clipStart, clipDur) {
    if (!channels) return null;
    var chans = Array.isArray(channels) ? channels : [channels];
    chans = chans.filter(function (c) { return c && c.length; });
    if (!chans.length || !(sampleRate > 0)) return null;
    var start = Math.max(0, Math.floor((clipStart || 0) * sampleRate));
    var want = clipDur > 0 ? Math.floor(clipDur * sampleRate) : chans[0].length - start;
    var avail = Math.max(0, Math.min(want, chans[0].length - start));
    var hopSec = 0.01, hop = Math.max(1, Math.floor(hopSec * sampleRate));
    var frames = Math.floor(avail / hop);
    if (frames < 100) return { onsets: [], beats: [], bpm: null, period: null,
      confidence: 0, onsetCount: 0, method: 'audio bahut chhota' };
    var rms = new Float64Array(frames), diff = new Float64Array(frames), low = new Float64Array(frames);
    for (var f = 0; f < frames; f++) {
      var off = start + f * hop, ss = 0, dd = 0, n = 0, lowSS = 0, lowN = 0;
      // 4ms sub-block mean = low-band (kick/bass) energy proxy; hat/
      // vocal high-frequency isme cancel hota hai, isliye grid
      // offbeat hat par nahi, asal kick par phase hota hai.
      var subLen = Math.max(1, Math.floor(sampleRate * 0.004));
      for (var ci = 0; ci < chans.length; ci++) {
        var d = chans[ci], prev = d[off] || 0, subSum = 0, subN = 0;
        for (var i = 0; i < hop; i++) {
          var v = d[off + i] || 0;
          ss += v * v; var dv = v - prev; dd += dv * dv; prev = v; n++;
          subSum += v; subN++;
          if (subN >= subLen) { var lm = subSum / subN; lowSS += lm * lm; lowN++; subSum = 0; subN = 0; }
        }
        if (subN) { var lm2 = subSum / subN; lowSS += lm2 * lm2; lowN++; }
      }
      rms[f] = Math.sqrt(ss / Math.max(1, n));
      diff[f] = Math.sqrt(dd / Math.max(1, n));
      low[f] = Math.sqrt(lowSS / Math.max(1, lowN));
    }
    var novelty = new Float64Array(frames);
    for (var k = 2; k < frames; k++) {
      var baseR = (rms[k - 2] + rms[k - 1]) / 2, baseD = (diff[k - 2] + diff[k - 1]) / 2,
        baseL = (low[k - 2] + low[k - 1]) / 2;
      var eFlux = Math.max(0, Math.log((rms[k] + 1e-5) / (baseR + 1e-5)));
      var dFlux = Math.max(0, Math.log((diff[k] + 1e-5) / (baseD + 1e-5)));
      // Absolute gate: khaamoshi ke chhote noise ko onset nahi banana.
      var lFlux = Math.max(0, Math.log((low[k] + 1e-5) / (baseL + 1e-5)));
      novelty[k] = rms[k] < 0.008 ? 0 : eFlux + 0.18 * dFlux + 1.6 * lFlux;
    }
    // 30ms smoothing — ek drum hit kai frame me bikhre toh ek peak bane.
    var smooth = new Float64Array(frames);
    for (var m = 0; m < frames; m++) {
      smooth[m] = ((novelty[m - 1] || 0) + novelty[m] * 2 + (novelty[m + 1] || 0)) / 4;
    }
    var vals = Array.prototype.slice.call(smooth).filter(function (v) { return v > 0.01; });
    var med = medianOf(vals);
    var mad = medianOf(vals.map(function (v) { return Math.abs(v - med); }));
    var threshold = Math.max(0.16, med + 2.2 * mad);
    var peaks = [];
    for (var q = 2; q < frames - 2; q++) {
      if (smooth[q] < threshold) continue;
      if (smooth[q] < smooth[q - 1] || smooth[q] < smooth[q + 1]) continue;
      if (peaks.length && q - peaks[peaks.length - 1].frame < 18) {
        if (smooth[q] > peaks[peaks.length - 1].strength)
          peaks[peaks.length - 1] = { frame: q, strength: smooth[q] };
        continue;
      }
      peaks.push({ frame: q, strength: smooth[q] });
    }
    var maxStrength = peaks.reduce(function (a, x) { return Math.max(a, x.strength); }, 0) || 1;
    var onsets = peaks.map(function (x) {
      return { t: Math.round((x.frame + 1) * hopSec * 1000) / 1000,
        strength: Math.round(clamp(x.strength / maxStrength, 0, 1) * 100) / 100 };
    });
    // Tempo autocorrelation + grid score dono: sirf autocorrelation
    // hat subdivision par octave/tempo galti kar sakta hai.
    var mean = 0; for (var a1 = 0; a1 < frames; a1++) mean += smooth[a1];
    mean /= frames;
    function gridFor(lag) {
      var bp = 0, bv = -1;
      for (var ph = 0; ph < lag; ph++) {
        var g = 0, gc = 0;
        for (var t1 = ph; t1 < frames; t1 += lag) { g += smooth[t1]; gc++; }
        var gv = gc ? g / Math.sqrt(gc) : 0;
        if (gv > bv) { bv = gv; bp = ph; }
      }
      return { phase: bp, value: bv, count: Math.ceil((frames - bp) / lag) };
    }
    var bestLag = 0, bestCorr = -1, bestPhase = 0, bestGrid = -1, bestGridCount = 0;
    for (var lag = 30; lag <= 100; lag++) { // 200..60 BPM
      var num = 0, den = 0;
      for (var j = lag; j < frames; j++) {
        num += (smooth[j] - mean) * (smooth[j - lag] - mean);
        den += (smooth[j] - mean) * (smooth[j] - mean);
      }
      var corr = den > 0 ? num / den : 0;
      var bpmTry = 60 / (lag * hopSec);
      var prior = bpmTry >= 70 && bpmTry <= 160 ? 1 : 0.82;
      var grid = gridFor(lag);
      var gridMeanRatio = mean > 0 ? (grid.value / Math.sqrt(Math.max(1, grid.count))) / mean : 0;
      var combined = clamp(corr, 0, 1) * prior * 0.65 +
        clamp((gridMeanRatio - 1) / 2, 0, 1) * 0.35;
      if (combined > bestCorr) {
        bestCorr = combined; bestLag = lag; bestPhase = grid.phase;
        bestGrid = grid.value; bestGridCount = grid.count;
      }
    }
    var period = bestLag * hopSec, bpm = period ? 60 / period : null;
    var gridBeats = [];
    if (bestLag) for (var bt = bestPhase; bt < frames; bt += bestLag)
      gridBeats.push(Math.round((bt + 1) * hopSec * 1000) / 1000);
    var meanNovelty = mean || 1e-9;
    var gridRatio = bestGrid > 0 ? (bestGrid / Math.sqrt(Math.max(1, gridBeats.length))) / meanNovelty : 0;
    var coverage = onsets.length / Math.max(1, avail / sampleRate);
    var confidence = clamp(
      clamp(bestCorr, 0, 1) * 0.55 + clamp((gridRatio - 1) / 2.5, 0, 1) * 0.3 +
      clamp(coverage / 1.5, 0, 1) * 0.15, 0, 1);
    if (onsets.length < 4) confidence = Math.min(confidence, 0.25);
    // Grid pakka na ho toh strong asal onsets hi visual beat events;
    // kamzor grid ko zabardasti beat claim nahi karte.
    var beats = confidence >= 0.3 && gridBeats.length >= 4 ? gridBeats
      : onsets.filter(function (o) { return o.strength >= 0.45; }).map(function (o) { return o.t; });
    return { onsets: onsets, beats: beats, bpm: bpm ? Math.round(bpm * 10) / 10 : null,
      period: period || null, confidence: Math.round(confidence * 100) / 100,
      onsetCount: onsets.length, threshold: Math.round(threshold * 1000) / 1000,
      method: '10ms energy+low-band+diff-flux novelty, adaptive threshold, autocorrelation tempo grid' };
  }

  /* ---------- audio inspector: samples -> windows/silence/clip ---------- */
  // channels: [Float32Array,...] ya ek Float32Array; clipStart/dur seconds.
  function analyzeAudioSamples(channels, sampleRate, clipStart, clipDur, opts) {
    if (!channels) return null;
    var chans = Array.isArray(channels) ? channels : [channels];
    chans = chans.filter(function (c) { return c && c.length; });
    if (!chans.length || !(sampleRate > 0)) return null;
    var start = Math.max(0, Math.floor((clipStart || 0) * sampleRate));
    var want = clipDur > 0 ? Math.floor(clipDur * sampleRate) : chans[0].length - start;
    var avail = Math.max(0, Math.min(want, chans[0].length - start));
    var winSec = 0.25, winN = Math.max(1, Math.floor(winSec * sampleRate));
    var windows = [], sum = 0, n = 0, peak = 0, clipCount = 0;
    for (var off = 0; off < avail; off += winN) {
      var end = Math.min(avail, off + winN), ws = 0, wn = 0, wp = 0, wc = 0;
      for (var ci = 0; ci < chans.length; ci++) {
        var d = chans[ci], step = Math.max(1, Math.floor((end - off) / 4000));
        for (var i = off; i < end; i += step) {
          var v = d[start + i] || 0, a = Math.abs(v);
          ws += v * v; wn++; if (a > wp) wp = a; if (a >= 0.999) wc++;
        }
      }
      var rms = wn ? Math.sqrt(ws / wn) : 0;
      windows.push({ t: round1(off / sampleRate), rms: rms, peak: wp, clipRatio: wn ? wc / wn : 0 });
      sum += ws; n += wn; if (wp > peak) peak = wp; clipCount += wc;
    }
    // silence / interruption ranges (window rms bahut kam)
    var silence = [], run = null;
    windows.forEach(function (w, idx) {
      if (w.rms < 0.004) { if (!run) run = { from: w.t, to: w.t + winSec }; else run.to = w.t + winSec; }
      else if (run) { silence.push(run); run = null; }
      if (idx === windows.length - 1 && run) silence.push(run);
    });
    var clipWindows = windows.filter(function (w) { return w.clipRatio > 0.001 || w.peak >= 0.999; });
    return { present: true, duration: avail / sampleRate, sampleRate: sampleRate,
      channels: chans.length, rms: n ? Math.sqrt(sum / n) : 0, peak: peak,
      clipRatio: n ? clipCount / n : 0, windows: windows, silenceRanges: silence,
      clipRanges: clipWindows.map(function (w) { return { from: w.t, to: w.t + winSec }; }),
      beatTrack: (opts && opts.beatTrack) || (opts && opts.skipBeat ? null : detectBeats(chans, sampleRate, clipStart, clipDur)) };
  }

  /* ---------- frame inspector: RGBA pixels -> stats/hash ---------- */
  function analyzeFramePixels(px, t) {
    if (!px || px.length < 4) return null;
    var n = 0, sum = 0, sum2 = 0, sat = 0, clipHi = 0, clipLo = 0, hash = 0;
    var stepPx = Math.max(1, Math.floor(px.length / 4 / 4000));
    for (var i = 0; i < px.length; i += stepPx * 4) {
      var r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
      var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sum += lum; sum2 += lum * lum; sat += Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 0.97) clipHi++; if (lum < 0.03) clipLo++;
      hash = ((hash * 31) + Math.round(lum * 255)) >>> 0; n++;
    }
    var mean = n ? sum / n : 0;
    return { t: round1(t || 0), mean: mean, std: Math.sqrt(Math.max(0, sum2 / Math.max(1, n) - mean * mean)),
      sat: n ? sat / n : 0, clipHi: n ? clipHi / n : 0, clipLo: n ? clipLo / n : 0,
      black: mean < 0.02, hash: hash };
  }

  /* ---------- MP4 box parser (export integrity, measured) ---------- */
  function parseMp4(bytes) {
    var out = { ok: false, hasFtyp: false, hasMoov: false, hasMdat: false, majorBrand: '',
      duration: null, tracks: [], video: null, audio: null, errors: [] };
    if (!bytes || bytes.length < 16) { out.errors.push('file bahut chhoti/khaali'); return out; }
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    function typeAt(off) { return String.fromCharCode(u8[off], u8[off + 1], u8[off + 2], u8[off + 3]); }
    function walk(start, end, depth, track) {
      var off = start;
      while (off + 8 <= end && off + 8 <= u8.length) {
        var size = dv.getUint32(off), type = typeAt(off + 4), hdr = 8;
        if (size === 1) { size = Number(dv.getBigUint64(off + 8)); hdr = 16; }
        else if (size === 0) size = end - off;
        if (!(size >= hdr) || off + size > u8.length + 8) { out.errors.push('box ' + type + ' size galat @' + off); return; }
        var body = off + hdr, bodyEnd = Math.min(u8.length, off + size);
        if (type === 'ftyp') { out.hasFtyp = true; out.majorBrand = typeAt(body); }
        else if (type === 'moov') { out.hasMoov = true; walk(body, bodyEnd, depth + 1, null); }
        else if (type === 'mdat') { out.hasMdat = true; if (size <= hdr) out.errors.push('mdat khaali'); }
        else if (type === 'mvhd') {
          var ver = u8[body];
          var ts = ver === 1 ? dv.getUint32(body + 20) : dv.getUint32(body + 12);
          var dur = ver === 1 ? Number(dv.getBigUint64(body + 24)) : dv.getUint32(body + 16);
          if (ts > 0) out.duration = dur / ts;
        } else if (type === 'trak') { var tr = { handler: '', width: 0, height: 0, duration: null, samples: 0, fps: null }; out.tracks.push(tr); walk(body, bodyEnd, depth + 1, tr); }
        else if (type === 'mdia' || type === 'minf' || type === 'stbl') walk(body, bodyEnd, depth + 1, track);
        else if (type === 'hdlr' && track) track.handler = typeAt(body + 8);
        else if (type === 'tkhd' && track) {
          track.width = dv.getUint32(bodyEnd - 8) / 65536; track.height = dv.getUint32(bodyEnd - 4) / 65536;
        } else if (type === 'mdhd' && track) {
          var v2 = u8[body];
          var ts2 = v2 === 1 ? dv.getUint32(body + 20) : dv.getUint32(body + 12);
          var dur2 = v2 === 1 ? Number(dv.getBigUint64(body + 24)) : dv.getUint32(body + 16);
          if (ts2 > 0) { track.duration = dur2 / ts2; track.timescale = ts2; }
        } else if (type === 'stts' && track) {
          var count = dv.getUint32(body + 4), total = 0, ticks = 0;
          for (var i = 0; i < count && body + 8 + i * 8 + 8 <= bodyEnd; i++) {
            var c = dv.getUint32(body + 8 + i * 8), d = dv.getUint32(body + 12 + i * 8);
            total += c; ticks += c * d;
          }
          track.samples = total;
          if (track.timescale && ticks > 0) track.fps = total / (ticks / track.timescale);
        }
        if (size <= 0) break;
        off += size;
      }
    }
    try { walk(0, u8.length, 0, null); } catch (e) { out.errors.push('parse fail: ' + (e.message || e)); }
    out.video = out.tracks.filter(function (t) { return t.handler === 'vide'; })[0] || null;
    out.audio = out.tracks.filter(function (t) { return t.handler === 'soun'; })[0] || null;
    if (!out.hasFtyp) out.errors.push('ftyp nahi — MP4 nahi lagta');
    if (!out.hasMoov) out.errors.push('moov nahi — file adhoori/corrupt');
    if (!out.hasMdat) out.errors.push('mdat nahi — video data nahi');
    if (!out.video) out.errors.push('video stream nahi mila');
    out.ok = out.hasFtyp && out.hasMoov && out.hasMdat && !!out.video && !out.errors.length;
    return out;
  }

  /* ---------- category judges ---------- */
  function judgeLyrics(input, probs) {
    var words = input.words || [], dur = input.duration || 0;
    if (!words.length) {
      probs.push(problem('lyrics', 'critical', 0, 'Lyrics words hi nahi mile — video me writing nahi aayegi', 'Lyrics daalo / gaana dobara select karo, phir judge re-run karo', 'rebuild'));
      return catResult('lyrics', 0, true, '0 words schedule me', probs);
    }
    var score = 25, notes = [];
    var src = input.timingSource || 'unknown';
    // Timing source honesty: even/unknown = asal sync measure nahi hua.
    if (src === 'even' || src === 'interpolated-estimate') { score -= 8; probs.push(problem('lyrics', 'major', words[0].start, 'Timing interpolated/barabar baanti gayi hai — gaane se asal sync measure nahi hua', 'Synced lyrics ya Whisper sync lagao, phir re-run karo', null)); }
    else if (src === 'unknown' || src === 'asr-labelled-unverified') { score -= 5; probs.push(problem('lyrics', 'major', null, 'Timing method evidence pakka nahi (' + src + ') — sync VERIFIED nahi', 'Per-word timing method + alignment evidence ke saath dobara banao', null)); }
    else if (src === 'synced' || src === 'captions' || src === 'line-timestamp-interpolated') { score -= 3; notes.push('line timestamp hai, word timing interpolated — word-level verified nahi'); }
    else notes.push('timing method: ' + src);
    // monotonic / overlap / bahar
    var bad = 0, firstBad = null;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!(w.end > w.start) || w.start < -0.01 || (dur && w.start > dur + 0.01)) { bad++; if (firstBad == null) firstBad = w.start; }
      if (i && w.start < words[i - 1].start - 0.001) { bad++; if (firstBad == null) firstBad = w.start; }
    }
    if (bad) { score -= Math.min(8, bad * 2); probs.push(problem('lyrics', 'major', firstBad, bad + ' words ka time ulta/bahar hai', 'Timing dobara sync karke rebuild karo', 'rebuild')); }
    // gaps: lambe khaali hisse jahan writing ruki rahegi
    var gaps = [];
    for (var j = 1; j < words.length; j++) {
      var gap = words[j].start - words[j - 1].end;
      if (gap > 4) gaps.push({ at: words[j - 1].end, gap: gap });
    }
    if (gaps.length) {
      score -= Math.min(5, gaps.length * 1.5);
      gaps.slice(0, 3).forEach(function (g) {
        probs.push(problem('lyrics', 'minor', g.at, fmtT(g.at) + ' ke baad ' + g.gap.toFixed(1) + 's tak koi lyric nahi (pause ho sakta hai)', 'Agar gaana chal raha hai toh lyrics/timing check karo', null));
      });
    }
    // audio energy se early/late andaza: word windows me awaaz hai ya nahi.
    // Ye measured hai par vocal-specific nahi — evidence me saaf likha hai.
    var au = input.audio;
    if (au && au.windows && au.windows.length && au.rms > 0.01) {
      var quietWords = 0, checked = 0, firstQuiet = null;
      words.forEach(function (w) {
        var win = au.windows[Math.floor(w.start / 0.25)];
        if (!win) return; checked++;
        if (win.rms < au.rms * 0.12) { quietWords++; if (firstQuiet == null) firstQuiet = w.start; }
      });
      var ratio = checked ? quietWords / checked : 0;
      notes.push('audio-energy check: ' + checked + ' words, ' + Math.round(ratio * 100) + '% khaamosh hisse me (vocal-specific nahi)');
      if (ratio > 0.45) { score -= 7; probs.push(problem('lyrics', 'major', firstQuiet, 'Bahut se words khaamosh audio par aa rahe hain — lyrics aage/peeche ho sakte hain', 'Segment/timing dobara sync karo; lyric delay badalna ho toh approval se', 'lyric-delay')); }
      else if (ratio > 0.28) { score -= 3.5; probs.push(problem('lyrics', 'minor', firstQuiet, 'Kuch words khaamosh hisse par hain — sync thoda off ho sakta hai', 'Preview sun ke confirm karo', null)); }
    } else notes.push('audio-energy sync check nahi hua (audio data nahi)');
    if (input.expectedWordCount && words.length < input.expectedWordCount * 0.7) {
      score -= 5; probs.push(problem('lyrics', 'major', null, 'Expected ' + input.expectedWordCount + ' words me se sirf ' + words.length + ' schedule me hain — lyrics missing lagte hain', 'Lyrics segment dobara select karo', 'rebuild'));
    }
    return catResult('lyrics', score, true, words.length + ' words, ' + notes.join('; '), probs);
  }

  function judgeAudio(input, probs) {
    var au = input.audio, required = input.audioRequired !== false;
    if (!au || !au.present) {
      if (required) probs.push(problem('audio', 'critical', 0, 'Audio hi nahi hai — silent video download hoga', 'Gaana audio aane do / mp3 chuno, phir export karo', 'rebuild'));
      else probs.push(problem('audio', 'minor', null, 'Audio band rakha gaya hai (user choice)', 'Awaaz chahiye toh audio on karo', null));
      return catResult('audio', required ? 0 : 9, true, 'audio present nahi', probs);
    }
    var score = 15, dur = input.duration || 0;
    if (dur && au.duration && Math.abs(au.duration - dur) > Math.max(1.5, dur * 0.08)) {
      score -= 5; probs.push(problem('audio', 'major', null, 'Audio duration ' + au.duration.toFixed(1) + 's, video ' + dur.toFixed(1) + 's — match nahi', 'Segment dobara select karke export karo', 'rebuild'));
    }
    if (au.rms < 0.004) { score -= 12; probs.push(problem('audio', 'critical', 0, 'Audio lagbhag khaamosh hai (RMS ' + au.rms.toFixed(4) + ')', 'Sahi gaana audio select karo', 'rebuild')); }
    else if (au.rms < 0.02) { score -= 4; probs.push(problem('audio', 'minor', null, 'Audio bahut dheema hai (RMS ' + au.rms.toFixed(4) + ')', 'Export gain badhakar dobara banao (approval se)', 'gain-up',
      { rms: au.rms, peak: au.peak || 0 })); }
    if (au.peak >= 0.999 || au.clipRatio > 0.001) {
      score -= au.clipRatio > 0.01 ? 6 : 3;
      var at = au.clipRanges && au.clipRanges[0] ? au.clipRanges[0].from : null;
      probs.push(problem('audio', 'major', at, 'Audio clipping/distortion ' + (at != null ? fmtT(at) + ' par' : '') + ' (peak ' + au.peak.toFixed(2) + ')', 'Gain kam karke dobara export karo (approval se)', 'gain-down',
        { peak: au.peak || 0, clipRatio: au.clipRatio || 0, rms: au.rms || 0 }));
    }
    // beech me lambi khaamoshi = interruption (shuru/aakhir ki fade chhod kar)
    (au.silenceRanges || []).forEach(function (r) {
      var len = r.to - r.from, mid = r.from > 1 && (!dur || r.to < dur - 1);
      if (len >= 2 && mid) { score -= Math.min(5, len); probs.push(problem('audio', 'major', r.from, fmtT(r.from) + '–' + fmtT(r.to) + ' audio khaamosh hai (interruption/pause)', 'Gaana hissa check karo, doosra segment chuno', null)); }
    });
    return catResult('audio', score, true, 'RMS ' + au.rms.toFixed(3) + ', peak ' + au.peak.toFixed(2) + ', ' + (au.windows ? au.windows.length : 0) + ' windows measured', probs);
  }

  function judgeVisual(input, probs) {
    var frames = input.frames || [], layout = input.layout || {};
    if (!frames.length) {
      probs.push(problem('visual', 'minor', null, 'Frame sample inspect nahi hua — visual pass claim nahi hoga', 'Judge re-run karo (preview frames sample honge)', 'rerun'));
      return catResult('visual', 7.5, false, 'frame sample nahi mila', probs, true);
    }
    var score = 15;
    var meanAvg = frames.reduce(function (s, f) { return s + f.mean; }, 0) / frames.length;
    var stdAvg = frames.reduce(function (s, f) { return s + f.std; }, 0) / frames.length;
    if (meanAvg < 0.08) { score -= 6; probs.push(problem('visual', 'major', frames[0].t, 'Frames bahut dark hain — text padhna mushkil hoga', 'Halka filter/look badlo (manual choice jeetegi)', null)); }
    if (stdAvg < 0.05) { score -= 5; probs.push(problem('visual', 'major', frames[0].t, 'Frame contrast bahut kam hai — writing ghul sakti hai', 'Doosra look try karo', null)); }
    if (layout.overflowLines > 0) { score -= Math.min(5, layout.overflowLines); probs.push(problem('visual', 'major', null, layout.overflowLines + ' lines screen se bahar/overflow lagti hain', 'Chhoti lines / doosra layout chuno', null)); }
    if (layout.longLines > 0) { score -= Math.min(3, layout.longLines * 0.5); probs.push(problem('visual', 'minor', null, layout.longLines + ' bahut lambi lines hain — readability kam', 'Lyrics lines chhoti karo', null)); }
    if (layout.minFontPx && layout.minFontPx < 18) { score -= 3; probs.push(problem('visual', 'minor', null, 'Text size chhota hai (' + layout.minFontPx + 'px)', 'Desktop layout / bada font rakho', null)); }
    // Subjective hissa alag: measured contrast/brightness hi score hai,
    // "sundar hai ya nahi" judge claim nahi karta.
    return catResult('visual', score, true, frames.length + ' frames measured, mean ' + meanAvg.toFixed(2) + ', contrast(std) ' + stdAvg.toFixed(2) + ' — sundarta subjective hai, measured nahi', probs, true);
  }

  function judgeSmoothness(input, probs) {
    var frames = input.frames || [], fps = input.fps || 30, dur = input.duration || 0;
    var exp = input.exportInfo || {};
    var score = 15, inspected = false, ev = [];
    if (exp.mp4 && exp.mp4.video && exp.mp4.video.fps) {
      inspected = true; ev.push('export fps ' + exp.mp4.video.fps.toFixed(1));
      if (Math.abs(exp.mp4.video.fps - fps) > 2) { score -= 5; probs.push(problem('smoothness', 'major', null, 'Export fps ' + exp.mp4.video.fps.toFixed(1) + ', expected ' + fps, 'Dobara export karo', 'reexport')); }
      var expFrames = Math.round(dur * fps);
      if (exp.mp4.video.samples && Math.abs(exp.mp4.video.samples - expFrames) > Math.max(3, expFrames * 0.02)) {
        score -= 5; probs.push(problem('smoothness', 'major', null, 'Export frames ' + exp.mp4.video.samples + ', expected ~' + expFrames, 'Dobara export karo', 'reexport'));
      }
    }
    if (frames.length >= 3) {
      inspected = true;
      var black = frames.filter(function (f) { return f.black; });
      if (black.length === frames.length) { score = 0; probs.push(problem('smoothness', 'critical', black[0].t, 'Saare sample frames kaale hain — render fail lagta hai', 'Dobara export karo, look badal ke try karo', 'reexport')); }
      else if (black.length) { score -= Math.min(8, black.length * 3); probs.push(problem('smoothness', 'major', black[0].t, black.length + ' black frame(s), pehla ' + fmtT(black[0].t) + ' par', 'Dobara export karo', 'reexport')); }
      var frozen = 0, firstFrozen = null;
      for (var i = 1; i < frames.length; i++) {
        if (frames[i].hash != null && frames[i].hash === frames[i - 1].hash && frames[i].t - frames[i - 1].t >= 1) { frozen++; if (firstFrozen == null) firstFrozen = frames[i - 1].t; }
      }
      // Typing video me line hold par frame same reh sakta hai — isliye
      // frozen sirf tab bada issue jab zyada tar samples same hon.
      if (frozen >= Math.max(2, frames.length * 0.6)) { score -= 7; probs.push(problem('smoothness', 'major', firstFrozen, 'Video ' + fmtT(firstFrozen) + ' se frozen lagta hai (samples same)', 'Dobara export karo', 'reexport')); }
      else if (frozen) ev.push(frozen + ' same-frame sample (line hold ho sakta hai)');
      ev.push(frames.length + ' frame samples');
    }
    if (!inspected) {
      probs.push(problem('smoothness', 'minor', null, 'Frame/fps inspect nahi hua', 'Export ke baad judge re-run karo', 'rerun'));
      return catResult('smoothness', 7.5, false, 'inspect nahi hua', probs);
    }
    return catResult('smoothness', score, true, ev.join('; '), probs);
  }

  function judgeText(input, probs) {
    var text = input.text || {}, words = input.words || [];
    if (!words.length && !text.expected) {
      probs.push(problem('text', 'critical', null, 'Text hi nahi hai', 'Lyrics daalo', 'rebuild'));
      return catResult('text', 0, true, 'koi text nahi', probs);
    }
    var score = 10, ev = [];
    if (text.expected != null && text.rendered != null) {
      var ratio = text.expected ? text.rendered / text.expected : 1;
      ev.push('rendered ' + text.rendered + '/' + text.expected + ' words');
      if (ratio < 0.8) { score -= 6; probs.push(problem('text', 'major', null, 'Sirf ' + Math.round(ratio * 100) + '% lyric words video me aaye — text missing hai', 'Segment/lyrics dobara select karo', 'rebuild')); }
      else if (ratio < 0.95) { score -= 2.5; probs.push(problem('text', 'minor', null, Math.round((1 - ratio) * 100) + '% words missing lagte hain', 'Lyrics check karo', null)); }
    }
    if (text.uncertain > 0) { score -= Math.min(4, text.uncertain); probs.push(problem('text', 'minor', text.uncertainAt, text.uncertain + ' uncertain word(s) ------- dikhenge (spelling pakki nahi)', 'Lyrics box me woh word theek karke rebuild karo', null)); }
    if (text.garbled > 0) { score -= Math.min(5, text.garbled * 1.5); probs.push(problem('text', 'major', text.garbledAt, text.garbled + ' garbled word(s) lage', 'Spelling check karke rebuild karo', null)); }
    if (!ev.length) ev.push(words.length + ' scheduled words');
    return catResult('text', score, true, ev.join('; '), probs);
  }

  function judgeTransitions(input, probs) {
    var frames = input.frames || [];
    if (frames.length < 3) {
      probs.push(problem('transitions', 'minor', null, 'Transition inspect ke liye frame samples kam hain', 'Export ke baad judge re-run karo', 'rerun'));
      return catResult('transitions', 5, false, 'samples kam', probs);
    }
    var score = 10, jumps = 0, firstJump = null, flicker = 0;
    for (var i = 1; i < frames.length; i++) {
      var dMean = Math.abs(frames[i].mean - frames[i - 1].mean);
      var dStd = Math.abs(frames[i].std - frames[i - 1].std);
      if (dMean > 0.45 || dStd > 0.4) { jumps++; if (firstJump == null) firstJump = frames[i].t; }
      if (i > 1 && Math.sign(frames[i].mean - frames[i - 1].mean) !== Math.sign(frames[i - 1].mean - frames[i - 2].mean) &&
          Math.abs(frames[i].mean - frames[i - 1].mean) > 0.25) flicker++;
    }
    if (jumps) { score -= Math.min(6, jumps * 2); probs.push(problem('transitions', 'major', firstJump, fmtT(firstJump) + ' par abrupt brightness jump (cut/flicker ho sakta hai)', 'Effect/filter halka karo ya dobara export karo', 'reexport')); }
    if (flicker >= 2) { score -= 3; probs.push(problem('transitions', 'minor', null, 'Brightness flicker jaisa pattern mila', 'Strobe jaisa effect band karke dekho', null)); }
    return catResult('transitions', score, true, frames.length + ' samples, ' + jumps + ' bade jump(s) measured', probs);
  }

  function judgeExport(input, probs) {
    var exp = input.exportInfo || {};
    if (!exp.blobSize && !exp.mp4 && !exp.probe) {
      var pf = exp.preflight;
      if (!pf) {
        probs.push(problem('export', 'minor', null, 'Export file abhi bani nahi — integrity export ke baad check hogi', 'Video banao, judge download se pehle dobara check karega', null));
        return catResult('export', 5, false, 'export se pehle ka provisional check', probs);
      }
      // v98 projected preflight: sirf measured cheezon par points,
      // max 8/10 — aakhri 2 points asal final MP4 file ke liye
      // reserved hain. 92+ READY sirf final file check ke baad.
      var required = input.audioRequired !== false;
      var score = 0, ev = [], measured = 0, checks = 5;
      if (pf.encoderVideo === true) { score += 2.5; measured++; ev.push('H.264 video encoder supported (measured)'); }
      else if (pf.encoderVideo === false) { measured++; probs.push(problem('export', 'critical', null, 'Is browser me H.264 video encoder supported nahi — MP4 export nahi banega', 'Chrome/Edge me kholo ya doosra browser try karo', null)); }
      else probs.push(problem('export', 'minor', null, 'Video encoder support measure nahi hua', 'Judge re-run karo', 'rerun'));
      if (!required) { score += 1.5; measured++; ev.push('audio user ne band rakha (requirement nahi)'); }
      else if (pf.encoderAudio === true) { score += 1.5; measured++; ev.push('AAC audio encoder supported (measured)'); }
      else if (pf.encoderAudio === false) { measured++; probs.push(problem('export', 'critical', null, 'AAC audio encoder supported nahi — awaaz wala MP4 nahi banega', 'Chrome/Edge me kholo ya audio band karke export karo', null)); }
      else probs.push(problem('export', 'minor', null, 'Audio encoder support measure nahi hua', 'Judge re-run karo', 'rerun'));
      var ab = pf.audioBuffer;
      if (!required) { score += 2; measured++; ev.push('audio buffer requirement nahi'); }
      else if (ab && ab.present && ab.sampleRate > 0 && ab.channels > 0) {
        measured++;
        var needEnd = (ab.clipStart || 0) + (ab.clipDuration || input.duration || 0);
        if (ab.duration >= needEnd - 0.25) { score += 2; ev.push('audio buffer ' + ab.duration.toFixed(1) + 's, ' + ab.sampleRate + 'Hz, ' + ab.channels + 'ch — chuna hissa cover hai (measured)'); }
        else { score += 1; probs.push(problem('export', 'major', null, 'Audio buffer ' + ab.duration.toFixed(1) + 's chune hisse (' + needEnd.toFixed(1) + 's tak) ko cover nahi karta', 'Segment gaane ke andar rakho', 'rebuild')); }
      } else if (ab && ab.present === false) { measured++; probs.push(problem('export', 'critical', null, 'Export ke liye audio buffer hi nahi hai — silent file banegi', 'Gaana audio aane do / mp3 chuno', 'rebuild')); }
      else probs.push(problem('export', 'minor', null, 'Audio buffer measure nahi hua', 'Judge re-run karo', 'rerun'));
      if (pf.width > 0 && pf.height > 0) {
        measured++;
        if ((!input.width || pf.width === input.width) && (!input.height || pf.height === input.height) && pf.width % 2 === 0 && pf.height % 2 === 0) { score += 1; ev.push('dimensions ' + pf.width + 'x' + pf.height + ' (measured)'); }
        else probs.push(problem('export', 'major', null, 'Export dimensions ' + pf.width + 'x' + pf.height + ' expected ' + input.width + 'x' + input.height + ' se match nahi / odd hain', 'Quality dobara select karke rebuild karo', 'rebuild'));
      } else probs.push(problem('export', 'minor', null, 'Export dimensions measure nahi hue', 'Judge re-run karo', 'rerun'));
      if (pf.duration > 0 && pf.fps > 0) {
        measured++;
        if ((!input.duration || Math.abs(pf.duration - input.duration) <= 0.05) && (!input.fps || pf.fps === input.fps)) { score += 1; ev.push('duration ' + pf.duration.toFixed(1) + 's @ ' + pf.fps + 'fps (measured)'); }
        else probs.push(problem('export', 'major', null, 'Export duration/fps ' + pf.duration + 's/' + pf.fps + ' expected ' + input.duration + 's/' + input.fps + ' se match nahi', 'Segment dobara select karke rebuild karo', 'rebuild'));
      } else probs.push(problem('export', 'minor', null, 'Export duration/fps measure nahi hue', 'Judge re-run karo', 'rerun'));
      probs.push(problem('export', 'minor', null, 'Final MP4 file abhi bani nahi — aakhri 2 points final file integrity ke reserved hain, projected score READY nahi hai', 'MP4 banao; download se pehle final file check hoga', null));
      var out = catResult('export', Math.min(8, score), measured === checks,
        'pre-export projected (measured ' + measured + '/' + checks + '): ' + ev.join('; ') + '; final file check baaki', probs);
      out.preflight = true; out.finalFile = false; out.measuredChecks = measured;
      return out;
    }
    var score = 10, ev = [];
    if (!(exp.blobSize > 1024)) { score = 0; probs.push(problem('export', 'critical', null, 'Export file khaali/bahut chhoti hai (' + (exp.blobSize || 0) + ' bytes)', 'Dobara export karo', 'reexport')); }
    else ev.push((exp.blobSize / 1048576).toFixed(2) + ' MB');
    if (exp.type && !/mp4|mpeg/i.test(exp.type)) { score -= 3; probs.push(problem('export', 'major', null, 'File type MP4 nahi lagta: ' + exp.type, 'Dobara export karo', 'reexport')); }
    var mp4 = exp.mp4;
    if (mp4) {
      ev.push('boxes ftyp=' + mp4.hasFtyp + ' moov=' + mp4.hasMoov + ' mdat=' + mp4.hasMdat);
      (mp4.errors || []).forEach(function (e) {
        score -= 4; probs.push(problem('export', 'critical', null, 'MP4 integrity: ' + e, 'Dobara export karo', 'reexport'));
      });
      var dur = input.duration || 0;
      if (mp4.duration && dur && Math.abs(mp4.duration - dur) > Math.max(1.5, dur * 0.08)) {
        score -= 6; probs.push(problem('export', 'critical', null, 'Export duration ' + mp4.duration.toFixed(1) + 's, expected ' + dur.toFixed(1) + 's — bada mismatch', 'Dobara export karo', 'reexport'));
      }
      if (input.audioRequired !== false && mp4.hasMoov && !mp4.audio) {
        score -= 6; probs.push(problem('export', 'critical', null, 'Export me audio stream hi nahi hai', 'Audio ke saath dobara export karo', 'reexport'));
      }
      if (mp4.video && input.width && mp4.video.width && Math.abs(mp4.video.width - input.width) > 2) {
        score -= 3; probs.push(problem('export', 'major', null, 'Export width ' + mp4.video.width + ', expected ' + input.width, 'Quality dobara select karke export karo', 'reexport'));
      }
      if (mp4.video && mp4.audio && mp4.video.duration && mp4.audio.duration &&
          Math.abs(mp4.video.duration - mp4.audio.duration) > 1.5) {
        score -= 4; probs.push(problem('export', 'major', null, 'Audio/video stream duration match nahi (' + mp4.audio.duration.toFixed(1) + 's vs ' + mp4.video.duration.toFixed(1) + 's)', 'Dobara export karo', 'reexport'));
      }
    }
    var probe = exp.probe;
    if (probe) {
      if (probe.playable) ev.push('video element probe: playable ' + probe.videoWidth + 'x' + probe.videoHeight + ', ' + (probe.duration || 0).toFixed(1) + 's');
      else { score -= 6; probs.push(problem('export', 'critical', null, 'Export file browser me play/probe nahi hui — corrupt ho sakti hai', 'Dobara export karo', 'reexport')); }
    } else if (mp4) ev.push('probe nahi hua, sirf box parse measured hai');
    // v105 fail-closed: final file verified sirf tab jab MP4 parse
    // bhi hua ho aur playable probe bhi. Sirf blobSize/type se
    // finalFileVerified kabhi nahi.
    var finalInspected = !!(mp4 && mp4.ok && probe && probe.playable);
    if (!mp4) { score = Math.min(score, 5); probs.push(problem('export', 'major', null, 'Final MP4 parse nahi hua — final file verification adhoora hai, NOT APPROVED', 'Judge re-run karo; parse fail ho toh dobara export karo', 'reexport')); }
    else if (!probe || !probe.playable) { score = Math.min(score, 6); probs.push(problem('export', 'major', null, 'Final MP4 playable probe nahi hua — final file verification adhoora hai, NOT APPROVED', 'Judge re-run karo; probe fail ho toh dobara export karo', 'reexport')); }
    var fin = catResult('export', score, finalInspected, ev.join('; ') +
      (finalInspected ? '; final MP4 parse+probe verified' : '; final file inspection adhoora'), probs);
    fin.preflight = false; fin.finalFile = finalInspected;
    return fin;
  }


  function scaledCat(raw, key, evidenceExtra) {
    var max = WEIGHTS[key];
    var ratio = raw.max ? clamp(raw.score / raw.max, 0, 1) : 0;
    var out = { key: key, label: LABELS[key], max: max, score: round1(ratio * max),
      inspected: !!raw.inspected, evidence: raw.evidence + (evidenceExtra ? '; ' + evidenceExtra : ''),
      subjective: !!raw.subjective, problems: raw.problems || [], rawScore: raw.score, rawMax: raw.max };
    if (!out.inspected) out.score = Math.min(out.score, max * 0.5);
    return out;
  }
  function judgeEffects(input, probs) {
    var frames = input.frames || [], ed = input.editing || {};
    var hasEd = ed.effectsCount != null || ed.preset || ed.moodMatch != null;
    if (!frames.length && !hasEd) {
      probs.push(problem('effects', 'minor', null, 'Effects inspect nahi hue (frame/editing data nahi)', 'Judge re-run karo', 'rerun'));
      return { key: 'effects', label: LABELS.effects, max: 15, score: 7.5, inspected: false,
        evidence: 'effects data inspect nahi hua', subjective: true, problems: [] };
    }
    var score = 15, ev = [];
    if (frames.length) {
      var sat = frames.reduce(function (a, f) { return a + (f.sat || 0); }, 0) / frames.length;
      var std = frames.reduce(function (a, f) { return a + (f.std || 0); }, 0) / frames.length;
      var clip = frames.reduce(function (a, f) { return a + (f.clipHi || 0) + (f.clipLo || 0); }, 0) / frames.length;
      ev.push(frames.length + ' frames: saturation ' + sat.toFixed(2) + ', contrast ' + std.toFixed(2) + ', clipped ' + Math.round(clip * 100) + '%');
      if (sat < 0.05) { score -= 3; probs.push(problem('effects', 'minor', frames[0].t, 'Effects/colour bahut pheeke lage (saturation kam)', 'Mood ke hisaab se look/effect badlo', null)); }
      if (sat > 0.75) { score -= 3; probs.push(problem('effects', 'minor', frames[0].t, 'Colour/effects zyada saturated lage', 'Effect intensity kam karo', null)); }
      if (std < 0.05) score -= 3;
      if (clip > 0.35) { score -= 3; probs.push(problem('effects', 'major', frames[0].t, 'Frame ke bade hisse clipped black/white hain — effect zyada hai', 'Filter/effect halka karo', null)); }
    }
    if (ed.effectsCount != null) {
      ev.push(ed.effectsCount + ' active effect layer(s)' + (ed.preset ? ', preset ' + ed.preset : ''));
      if (ed.effectsCount === 0) { score -= 2; probs.push(problem('effects', 'minor', null, 'Koi effect layer active nahi — editing plain hai', 'Mood-matched ek effect lagao', null)); }
      if (ed.effectsCount > 6) { score -= Math.min(5, ed.effectsCount - 6); probs.push(problem('effects', 'major', null, ed.effectsCount + ' effect layers — excessive effects viewing kharab kar sakte hain', 'Sirf mood ke kaam ke effects rakho', null)); }
    }
    if (ed.moodMatch === false) { score -= 3; probs.push(problem('effects', 'minor', null, 'Effect/look gaane ke mood se match nahi lagta', 'Mood-matched look chuno (manual choice jeetegi)', null)); }
    else if (ed.moodMatch === true) ev.push('look mood-matched hai');
    return { key: 'effects', label: LABELS.effects, max: 15, score: round1(clamp(score, 0, 15)),
      inspected: true, evidence: ev.join('; ') + ' — creativity subjective hai, measured proxies alag likhe hain',
      subjective: true, problems: [] };
  }
  function judgeBeat(input, probs) {
    var au = input.audio, words = input.words || [], ed = input.editing || {};
    if (!au || !words.length || (!au.windows && !au.beatTrack)) {
      probs.push(problem('beat', 'minor', null, 'Beat alignment inspect nahi hua (audio/lyrics nahi)', 'Audio aane par Judge re-run karo', 'rerun'));
      return { key: 'beat', label: LABELS.beat, max: 15, score: 7.5, inspected: false,
        evidence: 'beat data inspect nahi hua', subjective: false, problems: [] };
    }
    var track = au.beatTrack || null;
    var beats = track && track.beats ? track.beats.slice() : [];
    var onsets = track && track.onsets ? track.onsets.map(function (o) { return o.t != null ? o.t : o; }) : [];
    if (!track && au.windows) { // purane/manual audio object ke liye legacy proxy
      for (var i = 1; i < au.windows.length; i++) {
        var prev = au.windows[i - 1].rms, cur = au.windows[i].rms;
        if (cur > 0.02 && cur > prev * 1.7 && cur - prev > 0.015) onsets.push(au.windows[i].t);
      }
      beats = onsets.slice();
      track = { confidence: onsets.length ? 0.35 : 0, bpm: null, onsetCount: onsets.length,
        method: 'legacy 0.25s RMS onset proxy' };
    }
    var starts = [], seenLine = {};
    words.forEach(function (w) { var k = w.line == null ? w.start : w.line;
      if (!seenLine[k]) { seenLine[k] = 1; starts.push(w.start); } });
    if (!beats.length && !onsets.length) {
      return { key: 'beat', label: LABELS.beat, max: 15, score: 9, inspected: true,
        evidence: 'audio measured, pakka beat/onset nahi mila (slow/soft gaana ho sakta hai) — beat pass claim nahi, partial credit',
        subjective: false, problems: [] };
    }
    function nearestDist(t, arr) {
      var best = Infinity;
      for (var x = 0; x < arr.length; x++) best = Math.min(best, Math.abs(arr[x] - t));
      return best;
    }
    function credit(d, sigma) { return isFinite(d) ? Math.exp(-Math.pow(d / sigma, 2)) : 0; }
    // Lyric line phase: exact/downbeat full, syncopation/pickup par
    // distance-weighted partial — purana binary ±0.4s ya toh full ya
    // zero deta tha, jo musical gaano par galat sakht tha. Grid dense
    // hone ka free credit rokne ke liye random-phase baseline 0.45
    // ghata kar calibrate kiya hai (evidence me saaf hai).
    var lyricCredits = starts.map(function (st) {
      return Math.max(credit(nearestDist(st, beats), 0.28),
        credit(nearestDist(st, onsets), 0.22) * 0.9);
    });
    var lyricMean = lyricCredits.length ?
      lyricCredits.reduce(function (a, b) { return a + b; }, 0) / lyricCredits.length : 0;
    var lyricPhase = clamp((lyricMean - 0.45) / 0.55, 0, 1);
    var aligned = starts.filter(function (st) {
      return nearestDist(st, beats) <= 0.22 || nearestDist(st, onsets) <= 0.18;
    }).length;
    // Visual beat events (rings/flash/punch/typing burst) asal editing
    // hai: woh detected beat/onset par hain ya nahi, ye measured hai.
    var events = ed.beatEvents || input.beatEvents || [];
    var visualRatio = null, eventAligned = 0;
    if (events.length) {
      var credits = events.map(function (t) {
        return Math.max(credit(nearestDist(t, beats), 0.16),
          credit(nearestDist(t, onsets), 0.14));
      });
      visualRatio = credits.reduce(function (a, b) { return a + b; }, 0) / credits.length;
      eventAligned = events.filter(function (t) {
        return nearestDist(t, beats) <= 0.12 || nearestDist(t, onsets) <= 0.12;
      }).length;
    }
    var confidence = clamp(track.confidence || 0, 0, 1);
    // Documented 15: detector confidence/coverage 3 + visual beat
    // events 7 + lyric line phase 5. Visual events na diye hon toh
    // unke points free nahi — lyric phase se aadha hi mil sakta hai.
    var score = confidence * 3 + lyricPhase * 5 +
      (visualRatio == null ? lyricPhase * 3.5 : visualRatio * 7);
    if (visualRatio != null && visualRatio < 0.45)
      probs.push(problem('beat', 'major', events[0], 'Sirf ' + eventAligned + '/' + events.length + ' visual beat events asal beat/onset ke paas hain', 'Rebuild karo — beat rings/flash/typing burst audio beat par lagenge (same gaana)', 'rebuild'));
    if (lyricPhase < 0.3)
      probs.push(problem('beat', 'minor', starts[0], 'Lyric lines beat phase se door hain (' + aligned + '/' + starts.length + ' line starts beat ke paas)', 'Timing/segment check karo; gaana same rahega, lyrics zabardasti beat par nahi kheenchnge', null));
    else if (lyricPhase < 0.55)
      probs.push(problem('beat', 'minor', null, aligned + '/' + starts.length + ' lyric line starts beat ke paas hain — syncopation ho sakti hai', 'Preview sun ke confirm karo', null));
    return { key: 'beat', label: LABELS.beat, max: 15, score: round1(clamp(score, 0, 15)), inspected: true,
      evidence: (track.bpm ? track.bpm + ' BPM grid, ' : '') + (track.onsetCount || onsets.length) +
        ' measured onsets, detector confidence ' + Math.round(confidence * 100) + '%; ' +
        aligned + '/' + starts.length + ' lyric line starts beat ke paas, phase credit ' + Math.round(lyricPhase * 100) + '%; ' +
        (visualRatio == null ? 'visual beat events diye nahi gaye (points free nahi mile)' :
          eventAligned + '/' + events.length + ' visual beat events ±0.12s me, alignment ' + Math.round(visualRatio * 100) + '%') +
        '; score = confidence3 + visual7 + lyric-phase5 (random-phase baseline calibrated)',
      subjective: false, problems: [],
      beatTrack: { bpm: track.bpm || null, confidence: confidence, onsetCount: track.onsetCount || onsets.length } };
  }
  function judgeEmoji(input, probs) {
    var ed = input.editing || {}, dur = input.duration || 0;
    if (!ed.emojiOn) {
      return { key: 'emoji', label: LABELS.emoji, max: 10, score: 10, inspected: true,
        evidence: 'Bubble emoji user ne Off rakha hai — irrelevant emoji nahi hai, isliye koi deduction nahi (emoji quality ka claim bhi nahi)',
        subjective: false, problems: [] };
    }
    var pops = ed.emojiPops;
    if (!Array.isArray(pops)) {
      probs.push(problem('emoji', 'minor', null, 'Emoji On hai par pop timing inspect nahi hua', 'Judge re-run karo', 'rerun'));
      return { key: 'emoji', label: LABELS.emoji, max: 10, score: 5, inspected: false,
        evidence: 'emoji timing inspect nahi hua', subjective: false, problems: [] };
    }
    var score = 10, ev = [pops.length + ' emoji pop(s)'];
    if (!pops.length) { score -= 6; probs.push(problem('emoji', 'major', null, 'Emoji On hai par ek bhi pop schedule nahi hua', 'Gaana/lyrics dobara select karke rebuild karo', 'rebuild')); }
    if (dur && pops.length > dur / 1.5) { score -= 3; probs.push(problem('emoji', 'minor', null, 'Emoji pops bahut zyada hain — screen bheed ho sakti hai', 'Bubble emoji band ya kam karo', null)); }
    if (ed.emojiRelevant === false) { score -= 4; probs.push(problem('emoji', 'major', null, 'Emoji category gaane ke mood se match nahi', 'Mood dobara detect karke rebuild karo', 'rebuild')); }
    else if (ed.emojiCategory) ev.push('category ' + ed.emojiCategory + ' (mood-matched)');
    var words = input.words || [];
    if (pops.length && words.length) {
      var near = pops.filter(function (pop) { var t = pop.t != null ? pop.t : pop;
        return words.some(function (w) { return Math.abs(w.start - t) <= 0.6; }); }).length;
      ev.push(near + '/' + pops.length + ' pops lyric start ke ±0.6s me');
      if (near / pops.length < 0.4) { score -= 3; probs.push(problem('emoji', 'minor', null, 'Zyada emoji pops lyrics se door aa rahe hain', 'Rebuild karke emoji timing dobara banao', 'rebuild')); }
    }
    return { key: 'emoji', label: LABELS.emoji, max: 10, score: round1(clamp(score, 0, 10)), inspected: true,
      evidence: ev.join('; '), subjective: false, problems: [] };
  }
  function editingRatings(input, cats, raw) {
    function ratio(c) { return c && c.max ? clamp(c.score / c.max, 0, 1) : 0; }
    var by = {}; cats.forEach(function (c) { by[c.key] = c; });
    var ed = input.editing || {}, frames = input.frames || [];
    var colorRatio = null;
    if (frames.length) {
      var sat = frames.reduce(function (a, f) { return a + (f.sat || 0); }, 0) / frames.length;
      var std = frames.reduce(function (a, f) { return a + (f.std || 0); }, 0) / frames.length;
      var clip = frames.reduce(function (a, f) { return a + (f.clipHi || 0) + (f.clipLo || 0); }, 0) / frames.length;
      colorRatio = clamp(1 - Math.max(0, 0.08 - sat) * 3 - Math.max(0, sat - 0.7) * 1.5 -
        Math.max(0, 0.06 - std) * 4 - Math.max(0, clip - 0.3), 0, 1);
    }
    var creativityRatio = clamp(ratio(by.effects) * 0.65 +
      (ed.moodMatch === true ? 0.2 : ed.moodMatch === false ? 0 : 0.1) +
      (ed.effectsCount >= 1 && ed.effectsCount <= 4 ? 0.15 : ed.effectsCount > 6 ? 0 : 0.07), 0, 1);
    var vals = {
      creativity: { r: creativityRatio, inspected: by.effects.inspected, ev: 'effects execution + mood match + layer count par; originality subjective hai' },
      cuts: { r: ratio(by.transitions) * 0.7 + ratio(by.lyrics) * 0.3, inspected: by.transitions.inspected, ev: 'transition jumps + lyric line timing par' },
      effects: { r: ratio(by.effects), inspected: by.effects.inspected, ev: by.effects.evidence },
      musicBeat: { r: (ratio(by.beat) + ratio(by.audioSync)) / 2, inspected: by.beat.inspected && by.audioSync.inspected, ev: 'beat onsets + audio sync par' },
      composition: { r: ratio(by.visual), inspected: by.visual.inspected, ev: by.visual.evidence },
      color: { r: colorRatio == null ? 0.5 : colorRatio, inspected: colorRatio != null, ev: colorRatio == null ? 'frame colour inspect nahi hua' : 'frame saturation/contrast/clipping measured' },
      textEmojiAnim: { r: ratio(raw.text) * 0.7 + ratio(by.emoji) * 0.3, inspected: raw.text.inspected && by.emoji.inspected, ev: 'text rendered/uncertain + emoji timing par' },
      storytelling: { r: ratio(by.lyrics) * 0.6 + ratio(raw.text) * 0.4, inspected: by.lyrics.inspected, ev: 'lyric coverage/order/gaps par; kahani subjective hai' },
      rendering: { r: ratio(by.rendering), inspected: by.rendering.inspected, ev: by.rendering.evidence }
    };
    var list = Object.keys(EDITING_WEIGHTS).map(function (k) {
      var max = EDITING_WEIGHTS[k], v = vals[k];
      var sc = v.r * max; if (!v.inspected) sc = Math.min(sc, max * 0.5);
      return { key: k, label: EDITING_LABELS[k], max: max, score: round1(clamp(sc, 0, max)),
        inspected: !!v.inspected, evidence: v.ev, subjective: k === 'creativity' || k === 'storytelling' };
    });
    var total = round1(clamp(list.reduce(function (a, c) { return a + c.score; }, 0), 0, 100));
    return { total: total, categories: list,
      level: total >= 92 ? 'Professional' : total >= 85 ? 'Advanced' : total >= 70 ? 'Intermediate' : 'Beginner',
      formula: 'Creativity15+Cuts15+Effects15+Music/Beat15+Composition10+Color10+Text/Emoji/Animation10+Storytelling5+Rendering5=100 (diagnostic, overall me dobara add nahi)' };
  }
  function isStale(report, signature) {
    return !report || !signature || report.signature !== signature;
  }

  /* ---------- main judge ---------- */
  function judge(input) {
    input = input || {};
    var probs = [];
    var raw = { lyrics: judgeLyrics(input, probs), audio: judgeAudio(input, probs),
      visual: judgeVisual(input, probs), smoothness: judgeSmoothness(input, probs),
      text: judgeText(input, probs), transitions: judgeTransitions(input, probs),
      export: judgeExport(input, probs) };
    var renderingRatio = (clamp(raw.smoothness.score / 15, 0, 1) + clamp(raw.export.score / 10, 0, 1)) / 2;
    var rendering = { key: 'rendering', label: LABELS.rendering, max: 5,
      score: round1(renderingRatio * 5), inspected: raw.smoothness.inspected && raw.export.inspected,
      evidence: 'smoothness ' + raw.smoothness.score + '/15 + export ' + raw.export.score + '/10 measured; ' + raw.export.evidence,
      subjective: false, problems: [], finalFile: !!raw.export.finalFile, preflight: !!raw.export.preflight };
    if (!rendering.inspected) rendering.score = Math.min(rendering.score, 2.5);
    var cats = [scaledCat(raw.audio, 'audioSync'), judgeEffects(input, probs), judgeBeat(input, probs),
      scaledCat(raw.visual, 'visual'), judgeEmoji(input, probs), scaledCat(raw.lyrics, 'lyrics'),
      scaledCat(raw.transitions, 'transitions'), rendering];
    var lv = input.lyricsValidation || null;
    if (lv && lv.issues) lv.issues.slice(0,8).forEach(function(x){
      probs.push(problem('lyrics', x.severity || 'minor', x.at,
        'Lyrics validation ' + lv.status + ': ' + x.what,
        lv.wrongSong ? 'Sahi gaane ke lyrics dobara laao (same gaana)' : 'Lyrics realign/refetch karke dobara validate karo (same gaana)',
        (x.severity==='critical'||x.severity==='major') ? 'lyrics-refetch' : null));
    });
    var total = cats.reduce(function (s, c) { return s + c.score; }, 0);
    // v105 fail-closed: lyrics validation missing/unverified/mismatch
    // ho toh 92+ APPROVED kabhi nahi, chahe baaki score kitna bhi ho.
    var lvVerified = !!(lv && lv.verified === true && lv.status === 'VERIFIED');
    var lvCap = !lv ? 89 : lv.wrongSong ? 39
      : lv.status === 'MISMATCH' ? 79
      : !lvVerified ? 89 : 100;
    if (lv && lv.hardCap != null) lvCap = Math.min(lvCap, lv.hardCap);
    if (!lv) probs.push(problem('lyrics', 'major', null,
      'Lyrics validation report hi nahi hai — NOT APPROVED (missing Judge/validation = pass nahi)',
      'Music Sync validation chalakar Judge re-run karo', 'rerun'));
    else if (!lvVerified && !lv.wrongSong) probs.push(problem('lyrics', 'major', null,
      'Lyrics validation ' + (lv.status || 'UNVERIFIED') + ' hai — overall 92+ APPROVED nahi milega (cap ' + lvCap + ')',
      'Independent ASR + forced alignment evidence ke baad hi VERIFIED hoga', null));
    // v106 final-render validation + unresolved segments fail-closed
    var fv = input.finalValidation || null;
    var fvOk = !!(fv && fv.ok && fv.status === 'FINAL_VALIDATED' && fv.inspected);
    if (input.phase === 'post-export' && !fvOk) {
      lvCap = Math.min(lvCap, 89);
      probs.push(problem('export', 'major', null,
        'Final rendered validation ' + (fv ? fv.status : 'missing') + ' — APPROVED nahi (pre-render final nahi hota)',
        'Final file probe/subtitle validation chalakar re-judge karo', 'rerun'));
    }
    var rec = input.recovery || null;
    if (rec && (rec.unresolved > 0 || rec.blocksApproval)) {
      lvCap = Math.min(lvCap, rec.unresolved > 0 ? 79 : 89);
      probs.push(problem('lyrics', 'major', null,
        'Segment confidence: ' + (rec.unresolved||0) + ' unresolved, ' + (rec.uncertain||0) + ' uncertain — 92+ APPROVED nahi',
        'Recovery/ASR evidence se segment resolve karo (same gaana)', null));
    }
    if (total > lvCap) total = lvCap;
    var notInspected = cats.filter(function (c) { return !c.inspected; }).map(function (c) { return c.key; });
    var capped = false;
    if (notInspected.length && total > 84) { total = 84; capped = true; } // bina inspect Excellent/Ready claim nahi
    total = round1(clamp(total, 0, 100));
    var critical = probs.filter(function (p) { return p.severity === 'critical'; });
    var decision, canDownload, gateState;
    var expCat = cats[7];
    var finalFileVerified = !!raw.export.finalFile;
    var projected = !finalFileVerified;
    // v98: pre-export projected score kitna bhi ho, READY/quality-
    // approved nahi — 92+ sirf asal final file check ke baad milega.
    if (lv && lv.wrongSong) { decision = 'FAILED — lyrics dusre gaane ke hain'; canDownload = false; gateState = 'FAILED'; }
    else if (critical.length) { decision = 'BLOCKED — critical technical failure'; canDownload = false; gateState = 'BLOCKED'; }
    else if (!lvVerified) { decision = 'NOT FULLY VERIFIED — lyrics ' + (lv ? lv.status : 'validation missing') + ', ' + total + '/100 (cap ' + lvCap + ')'; canDownload = false; gateState = 'NOT FULLY VERIFIED'; }
    else if (projected && total >= 92) { decision = 'Projected ' + total + '/100 — final file check baaki (92+ final par hi READY)'; canDownload = false; gateState = 'NOT FULLY VERIFIED'; }
    else if (!projected && total >= 95) { decision = 'Excellent — READY FOR EXPORT'; canDownload = true; gateState = 'READY FOR EXPORT'; }
    else if (!projected && total >= 92) { decision = 'READY FOR EXPORT'; canDownload = true; gateState = 'READY FOR EXPORT'; }
    else if (notInspected.length) { decision = 'NOT FULLY VERIFIED — ' + total + '/100, 92+ chahiye'; canDownload = false; gateState = 'NOT FULLY VERIFIED'; }
    else { decision = 'QUALITY REPAIR REQUIRED — ' + total + '/100, 92+ chahiye'; canDownload = false; gateState = 'QUALITY REPAIR REQUIRED'; }
    // Not-ready par bhi user override de sakta hai (critical par nahi) —
    // app warning ke saath poochhega, chupchaap download nahi hoga.
    var editing = editingRatings(input, cats, raw);
    var syncTotal = round1(clamp((cats[0].score + cats[2].score + cats[5].score) / 45 * 100, 0, 100));
    var strengths = cats.filter(function (c) { return c.inspected && c.score / c.max >= 0.92; })
      .map(function (c) { return { category: c.key, label: c.label, score: c.score, max: c.max }; });
    var prev = input.previousRating && isFinite(input.previousRating.total) ? input.previousRating : null;
    var fixes = [];
    probs.forEach(function (p) {
      if (p.fix && !fixes.some(function (f) { return f.fix === p.fix; })) {
        fixes.push({ fix: p.fix, action: p.action, severity: p.severity, category: p.category,
          safeAuto: ['reexport', 'gain-down', 'gain-up', 'rebuild', 'lyrics-refetch'].indexOf(p.action) >= 0,
          needsApproval: true });
      }
    });
    return {
      agent: 'CIPHER Quality Judge', version: '121', appVersion: input.appVersion || '121', at: new Date().toISOString(), evaluatedAt: new Date().toISOString(), signature: input.signature || null, stale: false,
      phase: input.phase || (input.exportInfo && input.exportInfo.blobSize ? 'post-export' : 'pre-export'),
      total: total, max: 100, categories: cats, problems: probs, fixes: fixes,
      ratings: { editing: editing.total, audioVideoSync: syncTotal, overall: total },
      editing: editing, editingLevel: editing.level + (projected || notInspected.length || !lvVerified ? ' (provisional, lyrics unverified)' : ''),
      syncFormula: '(AudioSync20+Beat15+Lyrics10)/45*100 diagnostic — overall me dobara add nahi',
      overallFormula: 'AudioSync20+Effects15+Beat15+Visual15+Emoji10+Lyrics10+Transitions10+Rendering5=100',
      strengths: strengths, deductions: probs,
      previousRating: prev, ratingChange: prev ? round1(total - prev.total) : null,
      critical: critical, decision: decision, canDownload: canDownload,
      gateState: gateState, approvalState: (canDownload && total >= 92 && lvVerified && finalFileVerified && fvOk && !critical.length && !notInspected.length) ? 'APPROVED' : 'NOT_APPROVED',
      qualityApproved: !!(canDownload && total >= 92 && lvVerified && finalFileVerified && fvOk && !critical.length && !notInspected.length),
      targetScore: 92,
      projected: projected, finalFileVerified: finalFileVerified, lyricsValidation: lv, finalValidation: fv, recovery: rec,
      projectedTotal: projected ? round1(clamp(Math.min(total - cats[7].score + 5, lvCap, notInspected.length > 1 ? 84 : 100), 0, 100)) : null,
      improvement: {
        needed: total < 92,
        weaknesses: cats.filter(function (c) { return c.max && c.score / c.max < 0.92; })
          .map(function (c) { return { category: c.key, label: c.label, score: c.score, max: c.max, inspected: c.inspected }; }),
        problems: probs.filter(function (p) { return p.severity !== 'minor' || p.action; })
          .map(function (p) { return { category: p.category, severity: p.severity, atLabel: p.atLabel, what: p.what, fix: p.fix, action: p.action }; }),
        safeActions: repairPlan({ total: total, problems: probs }).filter(function (p) { return p.safeAuto; })
      },
      overrideAllowed: !critical.length && !canDownload && (input.phase === 'post-export' || !!(input.exportInfo && input.exportInfo.blobSize)),
      notInspected: notInspected, cappedForUninspected: capped,
      honesty: 'Score measured checks par hai; visual sundarta subjective hai. Jo inspect nahi hua (' +
        (notInspected.join(', ') || 'kuch nahi') + ') woh pass claim nahi hua. ' +
        'Heard vocal sync browser measure nahi kar sakta — lyrics score timing source + schedule + audio-energy par hai.',
      evidence: cats.map(function (c) { return c.label + ': ' + c.score + '/' + c.max + ' — ' + c.evidence; })
    };
  }

  // v96 auto-repair plan: problem -> agent + safe correction.
  // Score badhane ka jugaad nahi — asal fix, phir re-judge.
  var REPAIR_AGENTS = { lyrics: 'Lyrics Agent', audio: 'Music Agent', audioSync: 'Music Agent', beat: 'Music Agent',
    visual: 'Design Agent', effects: 'Best Editing', emoji: 'Best Editing', smoothness: 'Video Agent',
    text: 'Lyrics Agent', transitions: 'Best Editing', export: 'Video Agent', rendering: 'Video Agent' };
  var SEV_RANK = { critical: 3, major: 2, minor: 1 };
  // v115 measured gain: fixed 0.72/1.25 andaza band. gain-down peak ko
  // 0.89 (zyada clipping par 0.80) tak laata hai; gain-up RMS ko ~0.06
  // tak, par peak ceiling 0.89 se upar kabhi nahi — dheema gaana tez
  // karte-karte clipping nahi banega. Measure na ho toh purana safe
  // conservative factor, kabhi aggressive nahi.
  function gainFactorFor(action, measure) {
    var m = measure || {};
    if (action === 'gain-down') {
      var target = (m.clipRatio || 0) > 0.01 ? 0.80 : 0.89;
      if (m.peak > 0) return Math.round(clamp(target / m.peak, 0.3, 0.95) * 1000) / 1000;
      return 0.8;
    }
    if (action === 'gain-up') {
      var f = m.rms > 0 ? clamp(0.06 / m.rms, 1.05, 1.8) : 1.2;
      if (m.peak > 0) f = Math.min(f, 0.89 / m.peak);
      return Math.round(clamp(f, 1, 1.8) * 1000) / 1000;
    }
    return null;
  }
  function repairPlan(r) {
    if (!r || r.total == null || (r.total >= 92 && !(r.lyricsValidation && !r.lyricsValidation.verified))) return [];
    var byAction = {}, plan = [];
    (r.problems || []).forEach(function (p) {
      var action = p.action;
      if (!action || action === 'rerun') return;
      var prev = byAction[action];
      // v115: ek hi action kai problem se aaye toh sabse badi severity
      // wala rakho (pehle pehla/minor jeet jaata tha, priority galat).
      if (prev && (SEV_RANK[prev.severity] || 0) >= (SEV_RANK[p.severity] || 0)) return;
      byAction[action] = { action: action, category: p.category,
        agent: REPAIR_AGENTS[p.category] || 'Checker/Verify',
        fix: p.fix, severity: p.severity, measure: p.measure || null,
        gainFactor: gainFactorFor(action, p.measure),
        safeAuto: ['gain-down', 'gain-up', 'rebuild', 'reexport', 'lyrics-refetch'].indexOf(action) >= 0 };
    });
    plan = Object.keys(byAction).map(function (k) { return byAction[k]; });
    // v115 conflict guard: gain-down + gain-up ek saath kabhi nahi
    // (oscillation) — badi severity jeetegi, tie par clipping pehle.
    var gd = byAction['gain-down'], gu = byAction['gain-up'];
    if (gd && gu) {
      var drop = (SEV_RANK[gu.severity] || 0) > (SEV_RANK[gd.severity] || 0) ? 'gain-down' : 'gain-up';
      plan = plan.filter(function (p) { return p.action !== drop; });
    }
    // v115 supersede: rebuild/refetch ke baad reexport alag attempt
    // khaata hai bina kuch badle; refetch khud rebuild karta hai.
    if (byAction['rebuild'] || byAction['lyrics-refetch'])
      plan = plan.filter(function (p) { return p.action !== 'reexport'; });
    if (byAction['lyrics-refetch'])
      plan = plan.filter(function (p) { return p.action !== 'rebuild'; });
    // Priority: critical > major > minor, usi severity me safe-auto pehle.
    plan.sort(function (a, b) {
      return ((SEV_RANK[b.severity] || 0) - (SEV_RANK[a.severity] || 0)) ||
        ((b.safeAuto ? 1 : 0) - (a.safeAuto ? 1 : 0));
    });
    plan.forEach(function (p, i) { p.priority = i + 1; });
    return plan;
  }
  function reportText(r) {
    var lines = ['⚖️ CIPHER Quality Judge v' + (r.version || '121') + ' (' + (r.evaluatedAt || r.at || '') + '): ' + r.total + '/100 — ' + r.decision];
    if (r.ratings) lines.push('Editing Quality: ' + r.ratings.editing + '/100 (' + r.editingLevel + ') · Audio-Video Sync: ' + r.ratings.audioVideoSync + '/100 · Overall: ' + r.ratings.overall + '/100');
    if (r.previousRating) lines.push('Previous ' + r.previousRating.total + '/100 → New ' + r.total + '/100 (' + (r.ratingChange >= 0 ? '+' : '') + r.ratingChange + ')');
    if (r.strengths && r.strengths.length) lines.push('Strengths: ' + r.strengths.map(function (x) { return x.label + ' ' + x.score + '/' + x.max; }).join(' · '));
    r.categories.forEach(function (c) {
      lines.push('• ' + c.label + ': ' + c.score + '/' + c.max + (c.inspected ? '' : ' (inspect nahi hua)'));
    });
    if (r.problems.length) {
      lines.push('Problems:');
      r.problems.forEach(function (p) {
        lines.push('- [' + p.severity + '] ' + (p.atLabel ? p.atLabel + ' ' : '') + p.what + (p.fix ? ' → ' + p.fix : ''));
      });
    } else lines.push('Koi problem nahi mila measured checks me.');
    lines.push(r.honesty);
    return lines.join('\n');
  }

  /* v95 hard deadline: judge kabhi latke nahi. Timeout par fallback
     turant milega; orphan promise baad me jo bhi kare, caller ka
     generation token usey report/toast badalne nahi dega (app.js). */
  function withDeadline(promise, ms, fallback) {
    var limit = Math.max(50, Math.min(30000, +ms || 8000));
    return Promise.race([Promise.resolve(promise),
      new Promise(function (res) { setTimeout(function () { res(fallback); }, limit); })]);
  }
  function timeoutReport(prev, phase, ms) {
    var old = prev && isFinite(prev.total) ? prev.total : null;
    return { agent: 'CIPHER Quality Judge', version: '121', appVersion: '121', at: new Date().toISOString(), evaluatedAt: new Date().toISOString(), signature: prev && prev.signature || null, stale: true,
      phase: phase || 'pre-export', total: null, previousTotal: old, max: 100, timeout: true,
      categories: prev && prev.categories ? prev.categories : [],
      problems: [{ category: 'export', severity: 'major', at: null, atLabel: null,
        what: 'Judge check ' + Math.round((ms || 8000) / 1000) + 's me pura nahi hua — timeout, purana score' +
          (old == null ? ' nahi hai' : ' (' + old + '/100) waisa hi rakha, naya pass claim nahi'),
        fix: 'Judge re-run dabao; phir bhi atke toh gaana dobara select karo', action: null, measured: true }],
      fixes: [], critical: prev && prev.critical ? prev.critical : [],
      decision: 'Judge timeout — NOT APPROVED, naya score nahi bana',
      canDownload: false, overrideAllowed: false, qualityApproved: false, approvalState: 'NOT_APPROVED', gateState: 'NOT FULLY VERIFIED', notInspected: ['judge-timeout'],
      honesty: 'Timeout honest hai: jo check pura nahi hua uska pass/score claim nahi kiya gaya.' };
  }

  function errorReport(err, phase) {
    return { agent: 'CIPHER Quality Judge', version: '121', appVersion: '121',
      at: new Date().toISOString(), evaluatedAt: new Date().toISOString(), signature: null, stale: true,
      phase: phase || 'pre-export', total: null, max: 100, error: true, categories: [],
      problems: [{ category: 'export', severity: 'major', at: null, atLabel: null,
        what: 'Judge error — NOT APPROVED: ' + String((err && err.message) || err || 'unknown').slice(0, 160),
        fix: 'Judge re-run karo; phir bhi fail ho toh export ruka rahega', action: null, measured: true }],
      fixes: [], critical: [], decision: 'Judge error — NOT APPROVED',
      canDownload: false, overrideAllowed: false, qualityApproved: false,
      approvalState: 'NOT_APPROVED', gateState: 'NOT FULLY VERIFIED', notInspected: ['judge-error'],
      honesty: 'Judge fail hua toh pass claim nahi — fail-closed.' };
  }
  var api = { WEIGHTS: WEIGHTS, LABELS: LABELS, judge: judge, reportText: reportText, errorReport: errorReport,
    analyzeAudioSamples: analyzeAudioSamples, detectBeats: detectBeats, analyzeFramePixels: analyzeFramePixels,
    parseMp4: parseMp4, fmtT: fmtT, repairPlan: repairPlan, gainFactorFor: gainFactorFor, isStale: isStale, EDITING_WEIGHTS: EDITING_WEIGHTS, EDITING_LABELS: EDITING_LABELS, withDeadline: withDeadline, timeoutReport: timeoutReport };
  root.LCVQualityJudge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
