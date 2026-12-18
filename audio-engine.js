/* ============================================================
   ADVANCED AUDIO ENGINE (v105) — capability matrix + local analysis
   + provider adapters (honest blocked).
   Local feasible analysis asal PCM par chalta hai: loudness/peak/
   clipping/silence, FFT spectral centroid/rolloff/band energy,
   chroma/key estimate, onset peaks. Ye sab MEASURED/ESTIMATE hai.
   Jo local sach me nahi ho sakta — audio fingerprint, source
   separation (vocal stem), independent ASR verification, forced
   alignment, denoising/mastering — woh provider adapter hai aur
   bina configured provider ke BLOCKED return karega. Fake success,
   fake fingerprint, fake vocal detection kabhi nahi.
   Pure logic: browser (window.LCVAudioEngine) + Node tests.
   ============================================================ */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var round3 = function (v) { return Math.round(v * 1000) / 1000; };

  /* ---------- capability matrix ---------- */
  var CAPABILITIES = [
    { id: 'loudness', label: 'Loudness / peak / clipping / silence', status: 'local',
      evidence: 'PCM RMS/peak/clip-ratio/silence ranges measured' },
    { id: 'spectral', label: 'Spectral centroid / rolloff / band energy', status: 'local',
      evidence: 'FFT magnitude aggregate measured' },
    { id: 'chroma-key', label: 'Chroma / key estimate', status: 'local-estimate',
      evidence: 'FFT chroma + key-profile correlation; estimate hai, pakka key claim nahi' },
    { id: 'onset-tempo', label: 'Onset / beat / tempo', status: 'local-estimate',
      evidence: 'Quality Judge beat tracker (onset+tempo grid) estimate' },
    { id: 'vocal-activity', label: 'Vocal activity', status: 'partial-proxy',
      evidence: 'Sirf energy/VAD proxy hai — drums/instrumental se vocal alag nahi hota, vocal detection claim nahi' },
    { id: 'asr-timing', label: 'ASR timing (Whisper tiny)', status: 'partial',
      evidence: 'Timing ke liye hai; independent lyrics correctness verification nahi' },
    { id: 'fingerprint', label: 'Audio fingerprint / song ID', status: 'blocked-provider',
      provider: 'acoustid-or-equivalent', evidence: 'Provider configured nahi — metadata identity hi hai, audio fingerprint nahi' },
    { id: 'source-separation', label: 'Source separation (vocal stem)', status: 'blocked-provider',
      provider: 'demucs-or-equivalent', evidence: 'GPU/provider chahiye — local browser me nahi chalega, fake stem nahi' },
    { id: 'independent-asr', label: 'Independent ASR lyrics verification', status: 'blocked-provider',
      provider: 'independent-asr', evidence: 'Dusra independent ASR configured nahi — VERIFIED iske bina nahi milega' },
    { id: 'forced-alignment', label: 'Forced alignment (word timestamps)', status: 'blocked-provider',
      provider: 'mfa-whisperx-or-equivalent', evidence: 'Alignment engine configured nahi — interpolation ko alignment nahi bola jayega' },
    { id: 'denoise-master', label: 'Denoising / mastering', status: 'blocked-provider',
      provider: 'audio-enhancement', evidence: 'Provider configured nahi — gain/fade ke alawa enhancement claim nahi' }
  ];
  function capabilityMatrix(config) {
    config = config || {};
    return CAPABILITIES.map(function (c) {
      var out = { id: c.id, label: c.label, status: c.status, evidence: c.evidence };
      if (c.provider) {
        out.provider = c.provider;
        var cfg = config[c.provider] || config[c.id];
        if (cfg && cfg.endpoint) {
          out.status = 'configured-unverified';
          out.evidence = 'Provider endpoint configured hai par asal provider test abhi nahi hua — verified claim nahi';
        }
      }
      return out;
    });
  }
  function capabilitySummary(config) {
    var m = capabilityMatrix(config);
    var by = {};
    m.forEach(function (c) { by[c.status] = (by[c.status] || 0) + 1; });
    var blocked = m.filter(function (c) { return c.status === 'blocked-provider'; })
      .map(function (c) { return c.label; });
    return { matrix: m, counts: by, blocked: blocked,
      text: '🎧 Audio Engine: local ' + ((by.local || 0) + (by['local-estimate'] || 0)) +
        ' · partial ' + ((by.partial || 0) + (by['partial-proxy'] || 0)) +
        ' · provider-blocked ' + (by['blocked-provider'] || 0) +
        (blocked.length ? ' (' + blocked.join(', ') + ' — fake nahi, provider chahiye)' : '') };
  }

  /* ---------- provider adapters: honest blocked ---------- */
  var PROVIDERS = {
    'acoustid-or-equivalent': { capability: 'fingerprint', needs: ['endpoint', 'apiKey'] },
    'demucs-or-equivalent': { capability: 'source-separation', needs: ['endpoint'] },
    'independent-asr': { capability: 'independent-asr', needs: ['endpoint', 'apiKey'] },
    'mfa-whisperx-or-equivalent': { capability: 'forced-alignment', needs: ['endpoint'] },
    'audio-enhancement': { capability: 'denoise-master', needs: ['endpoint', 'apiKey'] }
  };
  function createProviderAdapter(name, config, fetchFn) {
    config = config || {};
    var spec = PROVIDERS[name] || { capability: name, needs: ['endpoint'] };
    var missing = spec.needs.filter(function (k) { return !config[k]; });
    return {
      name: name, capability: spec.capability,
      status: missing.length ? 'blocked-provider' : 'configured-unverified',
      missing: missing,
      run: function (payload) {
        if (missing.length) {
          return Promise.resolve({ ok: false, status: 'blocked-provider', fake: false,
            provider: name, capability: spec.capability, missing: missing,
            reason: 'Provider configured nahi hai (' + missing.join(', ') +
              ' chahiye) — result fake nahi banaya gaya' });
        }
        var fn = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
        if (!fn) return Promise.resolve({ ok: false, status: 'blocked-provider', fake: false,
          provider: name, reason: 'fetch available nahi' });
        return fn(config.endpoint, { method: 'POST',
          headers: { 'Content-Type': 'application/json',
            Authorization: config.apiKey ? 'Bearer ' + config.apiKey : undefined },
          body: JSON.stringify(payload || {}) })
          .then(function (res) {
            return res.json().catch(function () { return null; }).then(function (body) {
              return { ok: !!(res && res.ok), status: res && res.ok ? 'provider-responded' : 'provider-error',
                fake: false, provider: name, httpStatus: res ? res.status : 0, body: body };
            });
          })
          .catch(function (err) {
            return { ok: false, status: 'provider-error', fake: false, provider: name,
              reason: String((err && err.message) || err).slice(0, 160) };
          });
      }
    };
  }

  /* ---------- local PCM analysis ---------- */
  function fft(re, im) {
    var n = re.length;
    for (var i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { var tr = re[i]; re[i] = re[j]; re[j] = tr;
        var ti = im[i]; im[i] = im[j]; im[j] = ti; }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (var a = 0; a < n; a += len) {
        var cwr = 1, cwi = 0;
        for (var k = 0; k < len / 2; k++) {
          var ur = re[a + k], ui = im[a + k];
          var vr = re[a + k + len / 2] * cwr - im[a + k + len / 2] * cwi;
          var vi = re[a + k + len / 2] * cwi + im[a + k + len / 2] * cwr;
          re[a + k] = ur + vr; im[a + k] = ui + vi;
          re[a + k + len / 2] = ur - vr; im[a + k + len / 2] = ui - vi;
          var nwr = cwr * wr - cwi * wi; cwi = cwr * wi + cwi * wr; cwr = nwr;
        }
      }
    }
  }
  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  var MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function keyEstimate(chroma) {
    var best = null;
    [['major', MAJOR], ['minor', MINOR]].forEach(function (pair) {
      for (var rootNote = 0; rootNote < 12; rootNote++) {
        var score = 0;
        for (var i = 0; i < 12; i++) score += chroma[(rootNote + i) % 12] * pair[1][i];
        if (!best || score > best.score) best = { key: NOTE_NAMES[rootNote], mode: pair[0], score: score };
      }
    });
    var total = chroma.reduce(function (a, b) { return a + b; }, 0) || 1;
    best.confidence = round3(clamp(best.score / total / 6.35, 0, 1));
    best.estimate = true;
    return best;
  }
  function analyze(channels, sampleRate, opts) {
    opts = opts || {};
    if (!channels) return null;
    var chans = Array.isArray(channels) ? channels : [channels];
    chans = chans.filter(function (c) { return c && c.length; });
    if (!chans.length || !(sampleRate > 0)) return null;
    var start = Math.max(0, Math.floor((opts.clipStart || 0) * sampleRate));
    var want = opts.clipDur > 0 ? Math.floor(opts.clipDur * sampleRate) : chans[0].length - start;
    var avail = Math.max(0, Math.min(want, chans[0].length - start));
    if (!avail) return null;
    var mono = new Float32Array(avail);
    for (var i = 0; i < avail; i++) {
      var v = 0; for (var c = 0; c < chans.length; c++) v += chans[c][start + i] || 0;
      mono[i] = v / chans.length;
    }
    var sum = 0, peak = 0, clips = 0, zc = 0;
    for (var j = 0; j < avail; j++) {
      var a = Math.abs(mono[j]); sum += mono[j] * mono[j];
      if (a > peak) peak = a; if (a >= 0.999) clips++;
      if (j && (mono[j] >= 0) !== (mono[j - 1] >= 0)) zc++;
    }
    var rms = Math.sqrt(sum / avail);
    // windows + silence + onset peaks (energy flux, estimate)
    var winSec = 0.25, winN = Math.max(1, Math.floor(winSec * sampleRate)), windows = [];
    for (var off = 0; off < avail; off += winN) {
      var ws = 0, wn = Math.min(winN, avail - off);
      for (var q = 0; q < wn; q++) ws += mono[off + q] * mono[off + q];
      windows.push({ t: round3(off / sampleRate), rms: Math.sqrt(ws / wn) });
    }
    var silence = [], run = null;
    windows.forEach(function (w, idx) {
      if (w.rms < 0.004) { if (!run) run = { from: w.t, to: w.t + winSec }; else run.to = w.t + winSec; }
      else if (run) { silence.push(run); run = null; }
      if (idx === windows.length - 1 && run) silence.push(run);
    });
    var onsets = [];
    for (var w2 = 1; w2 < windows.length; w2++) {
      if (windows[w2].rms > 0.02 && windows[w2].rms > windows[w2 - 1].rms * 1.8)
        onsets.push(windows[w2].t);
    }
    // FFT aggregate (max 64 frames, 2048pt, Hann)
    var N = 2048, mag = new Float64Array(N / 2), frames = 0;
    var step = Math.max(N, Math.floor(avail / 64));
    for (var f0 = 0; f0 + N <= avail && frames < 64; f0 += step) {
      var re = new Float64Array(N), im = new Float64Array(N), energy = 0;
      for (var n = 0; n < N; n++) {
        var hann = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1));
        re[n] = mono[f0 + n] * hann; energy += re[n] * re[n];
      }
      if (energy < 1e-9) continue;
      fft(re, im);
      for (var b = 0; b < N / 2; b++) mag[b] += Math.sqrt(re[b] * re[b] + im[b] * im[b]);
      frames++;
    }
    var centroid = null, rolloff = null, bands = null, chroma = null, key = null, flatness = null;
    if (frames) {
      var totalMag = 0, weighted = 0;
      for (var b2 = 1; b2 < N / 2; b2++) { totalMag += mag[b2]; weighted += mag[b2] * b2 * sampleRate / N; }
      centroid = totalMag ? Math.round(weighted / totalMag) : null;
      var cum = 0;
      for (var b3 = 1; b3 < N / 2; b3++) { cum += mag[b3];
        if (cum >= totalMag * 0.85) { rolloff = Math.round(b3 * sampleRate / N); break; } }
      var bandEnergy = function (lo, hi) {
        var s2 = 0; for (var bb = Math.max(1, Math.floor(lo * N / sampleRate));
          bb < Math.min(N / 2, Math.ceil(hi * N / sampleRate)); bb++) s2 += mag[bb];
        return totalMag ? round3(s2 / totalMag) : 0;
      };
      bands = { low20_250: bandEnergy(20, 250), mid250_4000: bandEnergy(250, 4000),
        high4000_16000: bandEnergy(4000, 16000) };
      chroma = new Array(12).fill(0);
      for (var b4 = 1; b4 < N / 2; b4++) {
        var freq = b4 * sampleRate / N;
        if (freq < 50 || freq > 5000) continue;
        var midi = Math.round(69 + 12 * Math.log2(freq / 440));
        chroma[((midi % 12) + 12) % 12] += mag[b4];
      }
      var cTotal = chroma.reduce(function (x, y) { return x + y; }, 0) || 1;
      chroma = chroma.map(function (x) { return round3(x / cTotal); });
      key = keyEstimate(chroma);
      var logSum = 0, count = 0;
      for (var b5 = 1; b5 < N / 2; b5++) { logSum += Math.log(mag[b5] + 1e-12); count++; }
      flatness = totalMag ? round3(clamp(Math.exp(logSum / count) / (totalMag / count), 0, 1)) : null;
    }
    return {
      duration: round3(avail / sampleRate), sampleRate: sampleRate, channels: chans.length,
      rms: round3(rms), peak: round3(peak), clipRatio: round3(clips / avail),
      crestFactor: rms ? round3(peak / rms) : null,
      zeroCrossingRate: round3(zc / avail * sampleRate),
      windows: windows, silenceRanges: silence, onsetPeaks: onsets,
      spectral: { frames: frames, centroidHz: centroid, rolloff85Hz: rolloff,
        bands: bands, flatness: flatness },
      chroma: chroma, keyEstimate: key,
      vocalActivityProxy: windows.length
        ? round3(windows.filter(function (w) { return w.rms > Math.max(0.01, rms * 0.35); }).length / windows.length)
        : null,
      honesty: 'Local measured/estimate hai. Vocal activity sirf energy proxy hai — ' +
        'fingerprint/source-separation/independent-ASR/forced-alignment provider-blocked hai, fake nahi.'
    };
  }
  function bind(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return false;
    var el = doc.getElementById('audiocapability');
    if (!el) return false;
    el.textContent = capabilitySummary().text;
    el.dataset.state = 'honest-blocked';
    return true;
  }
  var api = { CAPABILITIES: CAPABILITIES, PROVIDERS: PROVIDERS,
    capabilityMatrix: capabilityMatrix, capabilitySummary: capabilitySummary,
    createProviderAdapter: createProviderAdapter, analyze: analyze, bind: bind };
  root.LCVAudioEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', function () { bind(); });
    else bind();
  }
})(typeof window !== 'undefined' ? window : globalThis);
