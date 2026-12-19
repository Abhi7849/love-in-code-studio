/* Best song-part detection: actual PCM analysis (energy, onset flux,
   lyric density, repeated-line chorus signal). Timestamps audio se aate
   hain, lyrics se invent nahi hote. Uncertain ho toh candidates + confidence
   deta hai, pakka daava nahi. Pure logic: window.LCVBestPart + Node tests. */
(function (root) {
  'use strict';

  function clampNum(v, lo, hi, fb) { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb; }

  // PCM mono Float32Array -> per-hop features. hop default 0.5s.
  function analyzePcm(pcm, sampleRate, hopSec) {
    hopSec = hopSec || 0.5;
    var hop = Math.max(1, Math.round(sampleRate * hopSec));
    var frames = [];
    var prevRms = 0;
    for (var start = 0; start + hop <= pcm.length; start += hop) {
      var sum = 0, peak = 0, zc = 0, prev = pcm[start];
      for (var i = start; i < start + hop; i++) {
        var v = pcm[i]; sum += v * v;
        var a = Math.abs(v); if (a > peak) peak = a;
        if ((v >= 0) !== (prev >= 0)) zc++;
        prev = v;
      }
      var rms = Math.sqrt(sum / hop);
      frames.push({
        t: start / sampleRate, rms: rms, peak: peak,
        flux: Math.max(0, rms - prevRms),                    // onset/energy rise
        zcr: zc / hop                                        // vocal-ish band proxy only
      });
      prevRms = rms;
    }
    return frames;
  }

  function normalize(vals) {
    var mx = Math.max.apply(null, vals.concat([1e-9]));
    return vals.map(function (v) { return v / mx; });
  }

  // opts: {pcm, sampleRate, targetSec=30, lines:[{t,text}], words:[{t}],
  //        durationSec} -> {best, candidates[], confidence, reason, method}
  function detectBestPart(opts) {
    opts = opts || {};
    var pcm = opts.pcm, sr = opts.sampleRate || 44100;
    if (!pcm || !pcm.length) throw new Error('BESTPART_NO_AUDIO');
    var duration = pcm.length / sr;
    var target = clampNum(opts.targetSec, 10, 60, 30);
    if (duration <= target + 1)
      return { best: { start: 0, end: Math.round(duration * 10) / 10, score: 1 },
        candidates: [], confidence: 0.5, reason: 'Poora song hi reel length ka hai',
        method: 'energy+onset+lyric-density', duration: duration };
    var hopSec = 0.5, frames = analyzePcm(pcm, sr, hopSec);
    var energy = normalize(frames.map(function (f) { return f.rms; }));
    var flux = normalize(frames.map(function (f) { return f.flux; }));
    // lyric density per frame + repeated line (chorus) bonus
    var lines = (opts.lines || []).filter(function (l) { return l && isFinite(l.t); });
    var freq = {};
    lines.forEach(function (l) { var k = String(l.text || '').toLowerCase().trim(); if (k) freq[k] = (freq[k] || 0) + 1; });
    var lyric = frames.map(function () { return 0; });
    var chorus = frames.map(function () { return 0; });
    lines.forEach(function (l) {
      var idx = Math.floor(l.t / hopSec);
      for (var j = idx; j < Math.min(frames.length, idx + 6); j++) {   // line ~3s cover
        lyric[j] = Math.min(1, lyric[j] + 0.5);
        if (freq[String(l.text || '').toLowerCase().trim()] > 1) chorus[j] = 1;
      }
    });
    (opts.words || []).forEach(function (w) {
      if (!w || !isFinite(w.t)) return;
      var idx = Math.floor(w.t / hopSec);
      if (lyric[idx] !== undefined) lyric[idx] = Math.min(1, lyric[idx] + 0.2);
    });
    var hasLyrics = lines.length > 0 || (opts.words || []).length > 0;
    var frameScore = frames.map(function (_, i) {
      // instrumental-only high energy ko lyric wale hisse se neeche rakho
      return energy[i] * 0.4 + flux[i] * 0.2 + (hasLyrics ? lyric[i] * 0.3 + chorus[i] * 0.1 : energy[i] * 0.4);
    });
    var win = Math.round(target / hopSec);
    var scored = [];
    for (var s = 0; s + win <= frames.length; s++) {
      var sum = 0;
      for (var k = s; k < s + win; k++) sum += frameScore[k];
      scored.push({ startIdx: s, score: sum / win });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    // non-overlapping top candidates
    var picked = [];
    for (var c = 0; c < scored.length && picked.length < 3; c++) {
      var cand = scored[c];
      var overlap = picked.some(function (p) { return Math.abs(p.startIdx - cand.startIdx) < win; });
      if (!overlap) picked.push(cand);
    }
    function snap(t, dir) { // lyric line boundary par snap (word cut na ho), ±2s
      if (!lines.length) return t;
      var bestT = t, bd = 2.01;
      lines.forEach(function (l) {
        var d = Math.abs(l.t - t);
        if (d < bd && (dir === 0 || (dir < 0 ? l.t <= t + 0.01 : l.t >= t - 0.01))) { bd = d; bestT = l.t; }
      });
      return bestT;
    }
    function toCandidate(p) {
      var start = snap(p.startIdx * hopSec, -1);
      var end = Math.min(duration, snap(start + target, 1));
      if (end - start < target * 0.8) end = Math.min(duration, start + target);
      return { start: Math.round(start * 10) / 10, end: Math.round(end * 10) / 10,
        duration: Math.round((end - start) * 10) / 10, score: Math.round(p.score * 1000) / 1000 };
    }
    var candidates = picked.map(toCandidate);
    var best = candidates[0];
    var margin = candidates.length > 1 ? (best.score - candidates[1].score) : best.score;
    var confidence = Math.round(clampNum(0.35 + margin * 2.2 + (hasLyrics ? 0.15 : 0), 0.05, 0.95, 0.4) * 100) / 100;
    // reason: best window ke dominant signals
    var bi = picked[0].startIdx, eSum = 0, lSum = 0, cSum = 0;
    for (var m = bi; m < bi + win; m++) { eSum += energy[m]; lSum += lyric[m]; cSum += chorus[m]; }
    var reasons = [];
    if (eSum / win > 0.6) reasons.push('high energy');
    if (hasLyrics && lSum / win > 0.4) reasons.push('vocals/lyrics dense');
    if (cSum / win > 0.3) reasons.push('repeated hook/chorus');
    if (!reasons.length) reasons.push('sabse balanced energy section');
    return { best: best, candidates: candidates.slice(1), confidence: confidence,
      reason: reasons.join(' + '), method: 'energy+onset+lyric-density' + (hasLyrics ? '+chorus-repeat' : ' (no lyrics data)'),
      duration: Math.round(duration * 10) / 10, targetSec: target };
  }

  var api = { analyzePcm: analyzePcm, detectBestPart: detectBestPart };
  root.LCVBestPart = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
