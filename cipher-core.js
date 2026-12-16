// CIPHER CORE — invisible background auto enhancement (no UI of its own).
// Analyse first, apply ONLY when needed, never overwrite the original:
// audio gain is applied to the export copy only, visual filter to export
// canvas frames only. Quality check can revert a change that looks worse.
// Honest limits: browser canvas/WebAudio only — no AI upscaling, no
// de-noise model; generated code-video frames are usually already balanced,
// so often the correct decision is "no change".
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // ---- audio: RMS/peak -> gentle normalization gain (export copy only) ----
  function decideAudioGain(rms, peak) {
    if (!rms || rms <= 0) return { gain: 1, needed: false, why: 'silent' };
    var targetRms = 0.16;                    // ~ -16 dBFS programme level
    var gain = targetRms / rms;
    gain = clamp(gain, 0.5, 2.5);            // never extreme
    if (peak * gain > 0.89) gain = 0.89 / peak;   // peak ceiling, no clipping
    if (Math.abs(gain - 1) < 0.12) return { gain: 1, needed: false, why: 'already balanced' };
    // quality check: predicted peak must stay under ceiling, gain sane
    if (!(gain > 0.3 && gain < 3) || peak * gain > 0.95) return { gain: 1, needed: false, why: 'reverted: would clip' };
    return { gain: gain, needed: true, why: gain > 1 ? 'quiet audio lifted' : 'loud audio tamed' };
  }
  // Async + chunked so upload never blocks the UI.
  function analyseAudioBuffer(buf) {
    return new Promise(function (resolve) {
      try {
        var chs = Math.min(2, buf.numberOfChannels), len = buf.length;
        var step = Math.max(1, Math.floor(len / 200000));
        var sum = 0, n = 0, peak = 0, ch = 0, i = 0;
        var data = buf.getChannelData(0);
        (function chunk() {
          var end = Math.min(len, i + 60000 * step);
          for (; i < end; i += step) { var v = data[i]; sum += v * v; n++; var a = Math.abs(v); if (a > peak) peak = a; }
          if (i < len) { setTimeout(chunk, 0); return; }
          if (ch + 1 < chs) { ch++; data = buf.getChannelData(ch); i = 0; setTimeout(chunk, 0); return; }
          var rms = n ? Math.sqrt(sum / n) : 0;
          var d = decideAudioGain(rms, peak);
          resolve({ rms: rms, peak: peak, gain: d.gain, needed: d.needed, why: d.why });
        })();
      } catch (e) { resolve({ rms: 0, peak: 0, gain: 1, needed: false, why: 'analyse fail, original kept' }); }
    });
  }

  // ---- video frame: luminance/contrast/saturation -> mild filter ----
  function frameStats(px) { // px: Uint8ClampedArray RGBA (downscaled sample)
    var n = px.length / 4, sum = 0, sum2 = 0, sat = 0, clipHi = 0, clipLo = 0;
    for (var i = 0; i < px.length; i += 16) { // every 4th pixel
      var r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
      var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sum += lum; sum2 += lum * lum;
      sat += Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 0.97) clipHi++; if (lum < 0.03) clipLo++;
    }
    var m = Math.max(1, Math.floor(n / 4));
    var mean = sum / m;
    return { mean: mean, std: Math.sqrt(Math.max(0, sum2 / m - mean * mean)), sat: sat / m, clipHi: clipHi / m, clipLo: clipLo / m };
  }
  function decideFilter(st) {
    var bright = 1, contrast = 1, saturate = 1, notes = [];
    if (st.mean < 0.32) { bright = clamp(0.42 / Math.max(0.05, st.mean), 1, 1.25); notes.push('brightness'); }
    else if (st.mean > 0.68) { bright = clamp(0.60 / st.mean, 0.85, 1); notes.push('brightness down'); }
    if (st.std < 0.13) { contrast = 1.12; notes.push('contrast'); }
    if (st.sat < 0.10) { saturate = 1.18; notes.push('colour'); }
    if (!notes.length) return { filter: 'none', needed: false, why: 'already balanced' };
    // quality check / revert: if frame already clips highlights/shadows a
    // lot, brightening/contrast would make it worse — keep original.
    if ((bright > 1 && st.clipHi > 0.18) || (contrast > 1 && (st.clipHi > 0.25 || st.clipLo > 0.45))) {
      return { filter: 'none', needed: false, why: 'reverted: would clip' };
    }
    // mild sharpness feel via slight contrast is included above; canvas has
    // no true sharpen filter in all browsers, so we do not fake it.
    return { filter: 'brightness(' + bright.toFixed(3) + ') contrast(' + contrast.toFixed(3) + ') saturate(' + saturate.toFixed(3) + ')',
             needed: true, why: notes.join(' + ') };
  }

  var api = { decideAudioGain: decideAudioGain, analyseAudioBuffer: analyseAudioBuffer, frameStats: frameStats, decideFilter: decideFilter };
  root.LCVCipher = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
