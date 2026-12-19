/* ============================================================
   LOUDNESS NORMALIZATION (V134) — ITU-R BS.1770 style measurement
   + gain normalization, asal PCM par.
   - K-weighting (shelf + RLB high-pass, sample-rate ke hisaab se
     coefficients), 400ms blocks / 100ms hop, absolute gate -70 LUFS
     + relative gate -10 LU => integrated loudness (LUFS).
   - True peak: 4x windowed-sinc oversampling (inter-sample peaks
     bhi pakdega, sirf sample peak nahi).
   - Normalize: target -14 LUFS, true-peak ceiling -1 dBTP default.
     Gain peak-ceiling se cap hota hai — clipping ke badle honest
     'peak-limited' status, fake target-reached claim nahi.
     Compression default OFF (dynamics bachein); soft limiter sirf
     opts.limiter=true par.
   - Input channels kabhi mutate nahi hote; output hamesha copy.
   Pure logic: browser (window.LCVLoudness) + Node tests.
   ============================================================ */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var round2 = function (v) { return v == null || !isFinite(v) ? v : Math.round(v * 100) / 100; };
  var dbToLin = function (db) { return Math.pow(10, db / 20); };
  var linToDb = function (lin) { return lin > 0 ? 20 * Math.log10(lin) : -Infinity; };

  var DEFAULTS = { targetLufs: -14, truePeakCeilingDb: -1, maxBoostDb: 18, maxCutDb: 24 };

  function asChannels(channels) {
    if (!channels) return [];
    var chans = Array.isArray(channels) ? channels : [channels];
    return chans.filter(function (c) { return c && typeof c.length === 'number' && c.length > 0; });
  }
  function sliceRange(chans, sampleRate, opts) {
    var start = Math.max(0, Math.floor(((opts && opts.clipStart) || 0) * sampleRate));
    var want = opts && opts.clipDur > 0 ? Math.floor(opts.clipDur * sampleRate) : chans[0].length - start;
    var avail = Math.max(0, Math.min(want, chans[0].length - start));
    return { start: start, avail: avail };
  }

  /* ---------- K-weighting biquads (BS.1770 pre-filter + RLB) ---------- */
  function kWeightingCoeffs(sampleRate) {
    // Stage 1: high shelf (head diffraction approx)
    var f1 = 1681.974450955533, G = 3.999843853973347, Q1 = 0.7071752369554196;
    var K1 = Math.tan(Math.PI * f1 / sampleRate);
    var Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416);
    var a01 = 1 + K1 / Q1 + K1 * K1;
    var shelf = {
      b: [(Vh + Vb * K1 / Q1 + K1 * K1) / a01, 2 * (K1 * K1 - Vh) / a01,
          (Vh - Vb * K1 / Q1 + K1 * K1) / a01],
      a: [1, 2 * (K1 * K1 - 1) / a01, (1 - K1 / Q1 + K1 * K1) / a01]
    };
    // Stage 2: RLB high-pass
    var f2 = 38.13547087602444, Q2 = 0.5003270373238773;
    var K2 = Math.tan(Math.PI * f2 / sampleRate);
    var a02 = 1 + K2 / Q2 + K2 * K2;
    var rlb = {
      b: [1 / a02, -2 / a02, 1 / a02],
      a: [1, 2 * (K2 * K2 - 1) / a02, (1 - K2 / Q2 + K2 * K2) / a02]
    };
    return [shelf, rlb];
  }
  function biquadRun(input, coeff) {
    var out = new Float64Array(input.length);
    var b0 = coeff.b[0], b1 = coeff.b[1], b2 = coeff.b[2];
    var a1 = coeff.a[1], a2 = coeff.a[2];
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < input.length; i++) {
      var x = input[i];
      var y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
    }
    return out;
  }
  // Channel weights G_i: L/R/C = 1.0, surrounds = 1.41 (BS.1770).
  function channelWeight(idx, count) {
    if (count <= 3) return 1;
    return idx >= 3 ? 1.41 : 1;
  }

  /* ---------- true peak: 4x windowed-sinc oversampling ---------- */
  // 3 intermediate phases (1/4, 2/4, 3/4) ke kernel pehle se bane —
  // har sample par sin/cos nahi, tez hai. Kernel normalize NAHI karte:
  // wsum se divide karne par inter-sample peak zyada dikhta tha.
  var TP_KERNELS = [1, 2, 3].map(function (p) {
    var TAPS = 8, weights = [];
    for (var k = -TAPS; k <= TAPS; k++) {
      var d = p / 4 - k;
      var sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
      weights.push(sinc * (0.5 + 0.5 * Math.cos(Math.PI * d / TAPS)));
    }
    return weights;
  });
  function truePeakChannel(data, start, avail, samplePeak) {
    // Sirf un intervals ko oversample karo jahan inter-sample peak
    // sample peak ko hara sakta hai (local max > 0.7 * peak).
    var TAPS = 8, peak = samplePeak, thresh = samplePeak * 0.7;
    for (var i = 0; i < avail - 1; i++) {
      var a = Math.abs(data[start + i]), b = Math.abs(data[start + i + 1]);
      if (a < thresh && b < thresh) continue;
      for (var p = 0; p < 3; p++) {
        var weights = TP_KERNELS[p], sum = 0;
        for (var k = -TAPS; k <= TAPS; k++) {
          // Kinare par zero-pad (clamp karne se edge sample dohra kar
          // nakli overshoot banta tha — test me pakda gaya).
          var idx = i + k;
          if (idx >= 0 && idx < avail) sum += data[start + idx] * weights[k + TAPS];
        }
        var v = Math.abs(sum);
        if (v > peak) peak = v;
      }
    }
    return peak;
  }

  /* ---------- measurement ---------- */
  function measure(channels, sampleRate, opts) {
    opts = opts || {};
    var chans = asChannels(channels);
    if (!chans.length || !(sampleRate > 0)) return null;
    var r = sliceRange(chans, sampleRate, opts);
    if (!r.avail) return null;

    var samplePeak = 0, clipCount = 0, sumSqAll = 0, dcSum = 0;
    var weighted = []; // K-weighted per channel (Float64Array)
    var coeffs = kWeightingCoeffs(sampleRate);
    for (var c = 0; c < chans.length; c++) {
      var raw = new Float64Array(r.avail);
      for (var i = 0; i < r.avail; i++) {
        var v = chans[c][r.start + i] || 0;
        raw[i] = v;
        var av = Math.abs(v);
        if (av > samplePeak) samplePeak = av;
        if (av >= 0.999) clipCount++;
        sumSqAll += v * v; dcSum += v;
      }
      weighted.push(biquadRun(biquadRun(raw, coeffs[0]), coeffs[1]));
    }
    var totalSamples = r.avail * chans.length;
    var rms = Math.sqrt(sumSqAll / totalSamples);

    // 400ms blocks, 100ms hop; chhota clip => ek hi block poora.
    var blockN = Math.min(r.avail, Math.max(1, Math.round(0.4 * sampleRate)));
    var hopN = Math.max(1, Math.round(0.1 * sampleRate));
    var blockEnergy = []; // sum_i G_i * meanSquare_i per block
    for (var off = 0; off + blockN <= r.avail; off += hopN) {
      var e = 0;
      for (var c2 = 0; c2 < chans.length; c2++) {
        var s = 0, w = weighted[c2];
        for (var j = off; j < off + blockN; j++) s += w[j] * w[j];
        e += channelWeight(c2, chans.length) * (s / blockN);
      }
      blockEnergy.push(e);
      if (blockN >= r.avail) break;
    }
    if (!blockEnergy.length) blockEnergy.push(0);
    var loudnessOf = function (energies) {
      if (!energies.length) return -Infinity;
      var mean = energies.reduce(function (a, b) { return a + b; }, 0) / energies.length;
      return mean > 0 ? -0.691 + 10 * Math.log10(mean) : -Infinity;
    };
    // Absolute gate -70 LUFS, phir relative gate -10 LU.
    var absGated = blockEnergy.filter(function (e) {
      return e > 0 && (-0.691 + 10 * Math.log10(e)) > -70;
    });
    var ungated = loudnessOf(absGated);
    var relThresh = ungated - 10;
    var relGated = absGated.filter(function (e) {
      return (-0.691 + 10 * Math.log10(e)) > relThresh;
    });
    var integrated = loudnessOf(relGated.length ? relGated : absGated);
    var momentaryMax = -Infinity;
    blockEnergy.forEach(function (e) {
      if (e > 0) momentaryMax = Math.max(momentaryMax, -0.691 + 10 * Math.log10(e));
    });

    var tp = samplePeak;
    if (opts.truePeak !== false && samplePeak > 0) {
      for (var c3 = 0; c3 < chans.length; c3++) {
        tp = Math.max(tp, truePeakChannel(chans[c3], r.start, r.avail, samplePeak));
      }
    }
    return {
      integratedLufs: integrated === -Infinity ? null : round2(integrated),
      momentaryMaxLufs: momentaryMax === -Infinity ? null : round2(momentaryMax),
      truePeakDb: tp > 0 ? round2(linToDb(tp)) : null,
      truePeak: round2(tp * 1000) / 1000,
      samplePeakDb: samplePeak > 0 ? round2(linToDb(samplePeak)) : null,
      samplePeak: round2(samplePeak * 1000) / 1000,
      rmsDb: rms > 0 ? round2(linToDb(rms)) : null,
      crestDb: rms > 0 && samplePeak > 0 ? round2(linToDb(samplePeak / rms)) : null,
      clipRatio: round2((clipCount / totalSamples) * 10000) / 10000,
      dcOffset: round2((dcSum / totalSamples) * 10000) / 10000,
      duration: round2(r.avail / sampleRate),
      sampleRate: sampleRate, channels: chans.length,
      gatedBlocks: relGated.length, totalBlocks: blockEnergy.length,
      method: 'BS.1770 K-weighted, 400ms/100ms blocks, abs -70 + rel -10 LU gates; true peak 4x sinc oversample'
    };
  }

  /* ---------- gain calculation (exporter integration ke liye) ---------- */
  function gainFor(measurement, opts) {
    opts = opts || {};
    var target = opts.targetLufs == null ? DEFAULTS.targetLufs : opts.targetLufs;
    var ceiling = opts.truePeakCeilingDb == null ? DEFAULTS.truePeakCeilingDb : opts.truePeakCeilingDb;
    var maxBoost = opts.maxBoostDb == null ? DEFAULTS.maxBoostDb : opts.maxBoostDb;
    var maxCut = opts.maxCutDb == null ? DEFAULTS.maxCutDb : opts.maxCutDb;
    if (opts.enabled === false) {
      return { gainDb: 0, gain: 1, status: 'disabled', targetLufs: target, ceilingDb: ceiling };
    }
    if (!measurement || measurement.integratedLufs == null) {
      return { gainDb: 0, gain: 1, status: 'silence-no-gain', targetLufs: target, ceilingDb: ceiling,
        reason: 'Integrated loudness measure nahi hua (silence/empty) — gain andaza se nahi lagaya' };
    }
    var wantDb = target - measurement.integratedLufs;
    var gainDb = clamp(wantDb, -maxCut, maxBoost);
    var status = 'normalized';
    if (gainDb !== wantDb) status = wantDb > maxBoost ? 'boost-capped' : 'cut-capped';
    // True-peak ceiling: gain itna hi jitna ceiling allow kare.
    if (!opts.limiter && measurement.truePeakDb != null) {
      var maxByPeak = ceiling - measurement.truePeakDb;
      if (gainDb > maxByPeak) { gainDb = maxByPeak; status = 'peak-limited'; }
    }
    return {
      gainDb: round2(gainDb), gain: dbToLin(gainDb), status: status,
      targetLufs: target, ceilingDb: ceiling,
      predictedLufs: round2(measurement.integratedLufs + gainDb),
      predictedTruePeakDb: measurement.truePeakDb == null ? null
        : round2(measurement.truePeakDb + gainDb)
    };
  }

  /* ---------- normalize: copies par gain, input safe ---------- */
  function normalize(channels, sampleRate, opts) {
    opts = opts || {};
    var chans = asChannels(channels);
    if (!chans.length || !(sampleRate > 0)) return null;
    var before = measure(chans, sampleRate, opts);
    var plan = gainFor(before, opts);
    var ceilingLin = dbToLin(plan.ceilingDb);
    var out = chans.map(function (ch) {
      var copy = new Float32Array(ch.length);
      for (var i = 0; i < ch.length; i++) {
        var v = (ch[i] || 0) * plan.gain;
        if (opts.limiter && Math.abs(v) > ceilingLin) {
          // Soft knee: ceiling ke upar tanh se dabao, hard clip nahi.
          var sign = v < 0 ? -1 : 1;
          var over = Math.abs(v) - ceilingLin;
          v = sign * (ceilingLin + (1 - ceilingLin) * Math.tanh(over / Math.max(0.01, 1 - ceilingLin)));
          if (Math.abs(v) > 0.999) v = sign * 0.999;
        }
        copy[i] = v;
      }
      return copy;
    });
    var after = measure(out, sampleRate, opts);
    return {
      channels: out, sampleRate: sampleRate,
      before: before, after: after,
      gainDb: plan.gainDb, gain: plan.gain, status: plan.status,
      targetLufs: plan.targetLufs, ceilingDb: plan.ceilingDb,
      targetReached: !!(after && after.integratedLufs != null &&
        Math.abs(after.integratedLufs - plan.targetLufs) <= 0.5),
      reason: plan.reason || null
    };
  }

  /* ---------- AudioBuffer helpers (browser) ---------- */
  function fromAudioBuffer(buffer) {
    if (!buffer || !buffer.numberOfChannels) return null;
    var chans = [];
    for (var c = 0; c < buffer.numberOfChannels; c++) chans.push(buffer.getChannelData(c));
    return { channels: chans, sampleRate: buffer.sampleRate };
  }
  function toAudioBuffer(channels, sampleRate, ctx) {
    var chans = asChannels(channels);
    if (!chans.length) return null;
    var AC = ctx || null;
    if (!AC && typeof OfflineAudioContext !== 'undefined') {
      AC = new OfflineAudioContext(chans.length, chans[0].length, sampleRate);
    }
    if (!AC || !AC.createBuffer) return null;
    var buf = AC.createBuffer(chans.length, chans[0].length, sampleRate);
    for (var c = 0; c < chans.length; c++) buf.copyToChannel(chans[c], c);
    return buf;
  }
  function normalizeAudioBuffer(buffer, opts, ctx) {
    var src = fromAudioBuffer(buffer);
    if (!src) return null;
    var res = normalize(src.channels, src.sampleRate, opts);
    if (!res) return null;
    res.buffer = toAudioBuffer(res.channels, res.sampleRate, ctx);
    return res;
  }

  var api = {
    DEFAULTS: DEFAULTS, measure: measure, gainFor: gainFor, normalize: normalize,
    fromAudioBuffer: fromAudioBuffer, toAudioBuffer: toAudioBuffer,
    normalizeAudioBuffer: normalizeAudioBuffer,
    kWeightingCoeffs: kWeightingCoeffs, dbToLin: dbToLin, linToDb: linToDb
  };
  root.LCVLoudness = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
