/* ============================================================
   TWO-SONG MASHUP ENGINE (V134) — asal PCM mixing, concat nahi.
   - Song A segment + Song B segment, dono apne start/end ke saath.
   - Transition: equal-power crossfade / fade-through-silence / cut.
   - Sample-rate conversion windowed-sinc resampler se (22050 +
     48000 mix chalega), mono<->stereo channel mapping.
   - Volume balance asal loudness measurement se (LCVLoudness ho toh
     LUFS, warna RMS fallback — report me method saaf likha hai).
     BPM/key compatibility ka jhootha daava nahi.
   - Lyrics dono songs ke output timeline par remap hote hain
     (source A/B tag + transition flag), words bhi shift hote hain.
   - Output peak safety: ceiling se upar gaya toh poora mix scale
     down + report; opts.normalizeOutput se -14 LUFS normalize.
   - Input channels/lyrics kabhi mutate nahi hote.
   Pure logic: browser (window.LCVMashup) + Node tests.
   ============================================================ */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var round2 = function (v) { return Math.round(v * 100) / 100; };
  var round3 = function (v) { return Math.round(v * 1000) / 1000; };
  var dbToLin = function (db) { return Math.pow(10, db / 20); };

  function loudnessModule(opts) {
    if (opts && opts.loudness) return opts.loudness;
    if (root.LCVLoudness) return root.LCVLoudness;
    if (typeof require !== 'undefined') {
      try { return require('./loudness.js'); } catch (e) { /* fallback RMS */ }
    }
    return null;
  }
  function asChannels(channels) {
    if (!channels) return [];
    var chans = Array.isArray(channels) ? channels : [channels];
    return chans.filter(function (c) { return c && typeof c.length === 'number' && c.length > 0; });
  }

  /* ---------- windowed-sinc resampler ---------- */
  function resampleChannel(data, fromRate, toRate) {
    if (fromRate === toRate) return Float32Array.from(data);
    var ratio = toRate / fromRate;
    var outLen = Math.max(1, Math.round(data.length * ratio));
    var out = new Float32Array(outLen);
    var cutoff = Math.min(1, ratio); // downsample par anti-alias
    var TAPS = 16;
    var span = Math.ceil(TAPS / cutoff);
    // Phase-quantized kernel cache: har output sample par sin/cos
    // dobara nahi (30s segment par yehi sabse bada kharcha tha).
    var kernelCache = {};
    function kernelFor(frac) {
      var key = Math.round(frac * 512);
      if (kernelCache[key]) return kernelCache[key];
      var weights = [], wsum = 0;
      for (var k = -span; k <= span; k++) {
        var d = (frac - k) * cutoff;
        var sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
        var w = sinc * (0.5 + 0.5 * Math.cos(Math.PI * clamp(d / TAPS, -1, 1)));
        weights.push(w); wsum += w;
      }
      if (wsum) weights = weights.map(function (w) { return w / wsum; });
      kernelCache[key] = weights;
      return weights;
    }
    for (var i = 0; i < outLen; i++) {
      var pos = i / ratio;
      var base = Math.floor(pos);
      var weights = kernelFor(pos - base);
      var sum = 0;
      for (var k = -span; k <= span; k++) {
        sum += data[clamp(base + k, 0, data.length - 1)] * weights[k + span];
      }
      out[i] = sum;
    }
    return out;
  }
  function mapChannels(chans, outCount) {
    if (chans.length === outCount) return chans;
    var len = chans[0].length, out = [], c, i;
    if (outCount === 1) {
      var mono = new Float32Array(len);
      for (c = 0; c < chans.length; c++) {
        for (i = 0; i < len; i++) mono[i] += chans[c][i] / chans.length;
      }
      return [mono];
    }
    for (c = 0; c < outCount; c++) {
      out.push(chans[Math.min(c, chans.length - 1)]);
    }
    return out;
  }

  /* ---------- segment taiyaari: slice + resample + map ---------- */
  function prepareSegment(spec, label, targetRate, outChannels) {
    if (!spec) throw new Error('MASHUP_MISSING_' + label);
    var chans = asChannels(spec.channels);
    var sr = spec.sampleRate;
    if (!chans.length || !(sr > 0)) throw new Error('MASHUP_BAD_AUDIO_' + label);
    var srcDur = chans[0].length / sr;
    var start = clamp(spec.start == null ? 0 : spec.start, 0, srcDur);
    var end = clamp(spec.end == null ? srcDur : spec.end, 0, srcDur);
    if (end - start < 0.05) throw new Error('MASHUP_SEGMENT_TOO_SHORT_' + label);
    var s0 = Math.floor(start * sr), s1 = Math.floor(end * sr);
    var sliced = chans.map(function (ch) { return ch.slice(s0, s1); });
    var resampled = sliced.map(function (ch) { return resampleChannel(ch, sr, targetRate); });
    return {
      label: spec.label || label, source: label,
      channels: mapChannels(resampled, outChannels),
      sampleRate: targetRate, start: start, end: end,
      duration: resampled[0].length / targetRate,
      lyrics: spec.lyrics || [], gainDb: spec.gainDb || 0
    };
  }

  function segmentLoudness(seg, loud) {
    if (loud) {
      var m = loud.measure(seg.channels, seg.sampleRate);
      if (m && m.integratedLufs != null) return { value: m.integratedLufs, method: 'LUFS (BS.1770)' };
    }
    var sum = 0, n = 0;
    seg.channels.forEach(function (ch) {
      for (var i = 0; i < ch.length; i++) { sum += ch[i] * ch[i]; n++; }
    });
    var rms = n ? Math.sqrt(sum / n) : 0;
    return { value: rms > 0 ? 20 * Math.log10(rms) : null, method: 'RMS dB (loudness module nahi mila)' };
  }

  /* ---------- lyrics remap ---------- */
  function remapLyrics(seg, outputOffset, transitionStart, transitionEnd) {
    var out = [];
    (seg.lyrics || []).forEach(function (line) {
      if (!line || line.t == null) return;
      var lineEnd = line.end == null ? line.t + 0.5 : line.end;
      if (lineEnd <= seg.start || line.t >= seg.end) return; // segment ke bahar
      var t = Math.max(line.t, seg.start) - seg.start + outputOffset;
      var e = Math.min(lineEnd, seg.end) - seg.start + outputOffset;
      var copy = {};
      Object.keys(line).forEach(function (k) { copy[k] = line[k]; });
      copy.t = round3(t); copy.end = round3(e);
      copy.source = seg.source;
      copy.inTransition = transitionStart != null && e > transitionStart && t < transitionEnd;
      if (Array.isArray(line.words)) {
        copy.words = line.words
          .filter(function (w) { return w && w.t != null && w.t >= seg.start && w.t < seg.end; })
          .map(function (w) {
            var wc = {};
            Object.keys(w).forEach(function (k) { wc[k] = w[k]; });
            wc.t = round3(w.t - seg.start + outputOffset);
            if (w.end != null) wc.end = round3(Math.min(w.end, seg.end) - seg.start + outputOffset);
            wc.source = seg.source;
            return wc;
          });
      }
      out.push(copy);
    });
    return out;
  }

  /* ---------- main mix ---------- */
  function mix(spec) {
    spec = spec || {};
    var opts = spec.options || {};
    var targetRate = opts.sampleRate || 48000;
    var outChannels = clamp(opts.channels || 2, 1, 2);
    var a = prepareSegment(spec.a, 'A', targetRate, outChannels);
    var b = prepareSegment(spec.b, 'B', targetRate, outChannels);

    var trans = spec.transition || {};
    var type = trans.type || 'crossfade';
    if (['crossfade', 'fade-through-silence', 'cut'].indexOf(type) < 0) {
      throw new Error('MASHUP_BAD_TRANSITION');
    }
    var warnings = [];
    var transDur = type === 'cut' ? 0 : (trans.duration == null ? 2 : trans.duration);
    var maxTrans = Math.min(a.duration, b.duration) * 0.9;
    if (transDur > maxTrans) {
      warnings.push('Transition ' + round2(transDur) + 's segment se lamba tha, ' +
        round2(maxTrans) + 's par clamp kiya');
      transDur = maxTrans;
    }
    transDur = Math.max(0, transDur);
    var overlap = Math.round(transDur * targetRate);
    var aLen = a.channels[0].length, bLen = b.channels[0].length;
    var outLen = aLen + bLen - overlap;
    var bOffset = aLen - overlap; // B output me yahan se shuru

    // ---- volume balance: B ko A ke barabar, ya dono target par ----
    var loud = loudnessModule(opts);
    var balance = opts.balance || 'loudness';
    var la = segmentLoudness(a, loud), lb = segmentLoudness(b, loud);
    var gainDbA = a.gainDb, gainDbB = b.gainDb;
    if (balance !== 'none' && la.value != null && lb.value != null) {
      if (opts.targetLufs != null && la.method.indexOf('LUFS') === 0) {
        gainDbA += clamp(opts.targetLufs - la.value, -18, 18);
        gainDbB += clamp(opts.targetLufs - lb.value, -18, 18);
      } else {
        gainDbB += clamp(la.value - lb.value, -18, 18);
      }
    }
    var gainA = dbToLin(gainDbA), gainB = dbToLin(gainDbB);

    // ---- fade in/out (poora mix) ----
    var totalDur = outLen / targetRate;
    var fadeIn = clamp(opts.fadeIn == null ? 0.05 : opts.fadeIn, 0, totalDur / 2);
    var fadeOut = clamp(opts.fadeOut == null ? 0.5 : opts.fadeOut, 0, totalDur / 2);

    var out = [];
    for (var c = 0; c < outChannels; c++) out.push(new Float32Array(outLen));
    for (var i = 0; i < outLen; i++) {
      // A aur B ke weights transition type ke hisaab se
      var wA = 0, wB = 0;
      if (i < bOffset) { wA = 1; }
      else if (i >= aLen) { wB = 1; }
      else {
        var p = overlap > 1 ? (i - bOffset) / (overlap - 1) : 1; // 0..1
        if (type === 'crossfade') {
          wA = Math.cos(p * Math.PI / 2); wB = Math.sin(p * Math.PI / 2); // equal-power
        } else { // fade-through-silence: pehle A out, phir B in
          wA = p < 0.5 ? Math.cos(p * Math.PI) : 0;
          wB = p > 0.5 ? Math.sin((p - 0.5) * Math.PI) : 0;
        }
      }
      var tSec = i / targetRate, env = 1;
      if (fadeIn > 0 && tSec < fadeIn) env = Math.min(env, tSec / fadeIn);
      if (fadeOut > 0 && tSec > totalDur - fadeOut) env = Math.min(env, (totalDur - tSec) / fadeOut);
      for (var ch = 0; ch < outChannels; ch++) {
        var v = 0;
        if (wA && i < aLen) v += a.channels[ch][i] * gainA * wA;
        if (wB && i - bOffset >= 0 && i - bOffset < bLen) v += b.channels[ch][i - bOffset] * gainB * wB;
        out[ch][i] = v * env;
      }
    }

    // ---- peak safety / output normalization ----
    var ceilingDb = opts.ceilingDb == null ? -1 : opts.ceilingDb;
    var safetyGainDb = 0, normReport = null;
    if (opts.normalizeOutput && loud) {
      var norm = loud.normalize(out, targetRate, {
        targetLufs: opts.targetLufs == null ? -14 : opts.targetLufs,
        truePeakCeilingDb: ceilingDb
      });
      out = norm.channels;
      normReport = { beforeLufs: norm.before && norm.before.integratedLufs,
        afterLufs: norm.after && norm.after.integratedLufs,
        gainDb: norm.gainDb, status: norm.status, targetReached: norm.targetReached };
    } else {
      var peak = 0;
      out.forEach(function (ch2) {
        for (var k = 0; k < ch2.length; k++) peak = Math.max(peak, Math.abs(ch2[k]));
      });
      var ceilingLin = dbToLin(ceilingDb);
      if (peak > ceilingLin) {
        var scale = ceilingLin / peak;
        safetyGainDb = round2(20 * Math.log10(scale));
        out.forEach(function (ch2) {
          for (var k2 = 0; k2 < ch2.length; k2++) ch2[k2] *= scale;
        });
        warnings.push('Mix peak ceiling se upar tha, poora mix ' + safetyGainDb + ' dB scale down kiya (clipping nahi)');
      }
    }
    var finalPeak = 0;
    out.forEach(function (ch3) {
      for (var k3 = 0; k3 < ch3.length; k3++) finalPeak = Math.max(finalPeak, Math.abs(ch3[k3]));
    });

    var transStartSec = bOffset / targetRate;
    var transEndSec = aLen / targetRate;
    var lyrics = remapLyrics(a, 0, transDur ? transStartSec : null, transEndSec)
      .concat(remapLyrics(b, transStartSec, transDur ? transStartSec : null, transEndSec))
      .sort(function (x, y) { return x.t - y.t; });

    return {
      channels: out, sampleRate: targetRate, duration: round3(totalDur),
      lyrics: lyrics,
      timeline: {
        segments: [
          { source: 'A', label: a.label, sourceStart: a.start, sourceEnd: a.end,
            outputStart: 0, outputEnd: round3(transEndSec) },
          { source: 'B', label: b.label, sourceStart: b.start, sourceEnd: b.end,
            outputStart: round3(transStartSec), outputEnd: round3(totalDur) }
        ],
        transition: { type: type, duration: round3(transDur),
          outputStart: round3(transStartSec), outputEnd: round3(transEndSec) },
        visualTransitionAt: round3(transStartSec + transDur / 2)
      },
      balance: {
        method: balance === 'none' ? 'none' : la.method,
        aLoudness: la.value == null ? null : round2(la.value),
        bLoudness: lb.value == null ? null : round2(lb.value),
        gainDbA: round2(gainDbA), gainDbB: round2(gainDbB)
      },
      peak: round3(finalPeak), ceilingDb: ceilingDb,
      safetyGainDb: safetyGainDb, normalization: normReport,
      fadeIn: fadeIn, fadeOut: fadeOut, warnings: warnings,
      honesty: 'BPM/key compatibility analyze nahi hua — daava nahi. Balance ' +
        (balance === 'none' ? 'band tha' : la.method + ' measurement se hai') + '.'
    };
  }

  function toAudioBuffer(result, ctx) {
    if (!result || !result.channels) return null;
    var AC = ctx || null;
    if (!AC && typeof OfflineAudioContext !== 'undefined') {
      AC = new OfflineAudioContext(result.channels.length, result.channels[0].length, result.sampleRate);
    }
    if (!AC || !AC.createBuffer) return null;
    var buf = AC.createBuffer(result.channels.length, result.channels[0].length, result.sampleRate);
    for (var c = 0; c < result.channels.length; c++) buf.copyToChannel(result.channels[c], c);
    return buf;
  }

  var api = { mix: mix, resampleChannel: resampleChannel, toAudioBuffer: toAudioBuffer };
  root.LCVMashup = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
