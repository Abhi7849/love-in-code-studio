/* Synced lyrics timing (LRCLIB LRC timestamps) -> word timings for a clip.
   Pure functions: works in browser (window.SyncedLyrics) and Node (tests). */
(function (root) {
  'use strict';
  function parseSyncedLyrics(text) {
    const out = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
      const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
      if (!stamps.length) continue;
      const line = raw.replace(/\[[^\]]*\]/g, '').trim();
      if (!line) continue;
      for (const m of stamps) out.push({ t: (+m[1]) * 60 + (+m[2]), text: line });
    }
    out.sort((a, b) => a.t - b.t);
    return out;
  }
  // lines: [{t,text}] absolute song seconds. Returns word timings relative to clip start.
  function buildSyncedWords(lines, clipStart, clipLen, transform) {
    const words = []; let lineNo = 0, usedLines = 0;
    // v54 pace calibration: gaane ki asal speed usi gaane ki lines se
    // seekho (seconds per syllable-weight, median). Fast gaana fast
    // type hoga, slow gaana slow — fixed pace dono par galat padta tha.
    const wtOf = (ws) => ws.reduce((s, w) => s + Math.max(0.6, Math.min(4, (w.toLowerCase().match(/[aeiouy]+/g) || []).length) + Math.min(1.2, w.length * 0.12)), 0);
    const ratios = [];
    for (let i = 0; i < lines.length; i++) {
      const nx = i + 1 < lines.length ? lines[i + 1].t : lines[i].t + 4;
      const gap = Math.min(lines[i].end && lines[i].end > lines[i].t ? lines[i].end : nx - 0.05, lines[i].t + 7) - lines[i].t;
      const ws = String(transform ? transform(lines[i].text) : lines[i].text).split(/\s+/).filter(Boolean);
      if (ws.length && gap >= 0.8 && gap <= 6) ratios.push(gap / wtOf(ws));
    }
    ratios.sort((a, b) => a - b);
    const pace = ratios.length >= 3 ? Math.max(0.09, Math.min(0.3, ratios[Math.floor(ratios.length / 2)])) : 0.16;
    const clipEnd = clipStart + clipLen;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].t;
      const next = i + 1 < lines.length ? lines[i + 1].t : t + 4;
      const lineEnd = Math.min(lines[i].end && lines[i].end>t ? lines[i].end : next - 0.05, t + 7);
      if (lineEnd <= clipStart || t >= clipEnd) continue;
      const text = transform ? transform(lines[i].text) : lines[i].text;
      const ws = String(text).split(/\s+/).filter(Boolean);
      if (!ws.length) continue;
      const a = Math.max(t, clipStart);
      // v51 song-speed sync: line ka gap instrumental pause bhi ho sakta hai.
      // Lyrics ko poore gap me mat phailao — gaane ki asal pace (syllable
      // weight) se sung window banao, taaki fast gaana fast, slow gaana slow.
      const allWts = ws.map((w) => {
        const syl = (w.toLowerCase().match(/[aeiouy]+/g) || []).length;
        return Math.max(0.6, Math.min(4, syl) + Math.min(1.2, w.length * 0.12));
      });
      const gap = Math.max(0.6, lineEnd - t);
      const natural = allWts.reduce((x, y) => x + y, 0) * pace; // v54 calibrated pace
      const sung = natural >= gap * 0.85 ? gap : Math.max(Math.min(gap, 0.6), natural); // gap pace ke paas hai toh exact gap
      const sungEnd = t + sung;
      const b = Math.min(sungEnd, clipEnd);
      if (b - a < 0.2) continue;
      // words before the clip cut are skipped proportionally (sung window par)
      const frac = Math.min(0.9, Math.max(0, (a - t) / sung));
      const startIdx = Math.floor(frac * ws.length);
      const wts = allWts.slice(startIdx);
      const wsum = wts.reduce((x, y) => x + y, 0) || 1;
      let cur = a - clipStart;
      for (let k = startIdx; k < ws.length; k++) {
        const span = (b - a) * wts[k - startIdx] / wsum;
        words.push({ w: ws[k], start: Math.round(cur * 1000) / 1000,
                     end: Math.round(Math.min(clipLen, cur + span) * 1000) / 1000, line: lineNo });
        cur += span;
      }
      lineNo++; usedLines++;
    }
    return { words, usedLines };
  }
  function normWords(text) {
    return String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ').split(/\s+/).filter(Boolean);
  }
  // How much of the synced text still matches the lyrics box (user may have edited it).
  function overlapRatio(syncedLines, boxText, transform) {
    const box = new Set(normWords(boxText));
    const syn = normWords(syncedLines.map((l) => transform ? transform(l.text) : l.text).join(' '));
    if (!syn.length || !box.size) return 0;
    let hit = 0; for (const w of syn) if (box.has(w)) hit++;
    return hit / syn.length;
  }
  // v27 (WhisperX/aeneas lesson): LRC stamps belong to another release; the
  // user's mp3 may start later/earlier. Estimate one global offset by
  // scoring audio onset strength at shifted line starts. Only accept a
  // confident shift, else 0 — never make correct timing worse.
  // onset: Float32Array-ish, hop: seconds per sample. lines absolute secs.
  function estimateOffset(lines, onset, hop, opts) {
    if (!lines || lines.length < 3 || !onset || !onset.length || !(hop > 0)) return 0;
    const maxShift = (opts && opts.maxShift) || 2.5;
    const at = (t) => {
      const i = Math.round(t / hop);
      let m = 0;
      for (let j = Math.max(0, i - 1); j <= Math.min(onset.length - 1, i + 1); j++) m = Math.max(m, onset[j] || 0);
      return m;
    };
    const score = (shift) => {
      let s = 0, n = 0;
      for (const l of lines) { if (l.t + shift < 0) continue; s += at(l.t + shift); n++; }
      return n ? s / n : 0;
    };
    const base = score(0);
    let best = 0, bestScore = base;
    for (let sh = -maxShift; sh <= maxShift + 1e-9; sh += hop) {
      if (Math.abs(sh) < 0.08) continue; // v54 chhota offset bhi pakdo
      const s = score(sh);
      if (s > bestScore) { bestScore = s; best = sh; }
    }
    if (!best || bestScore < Math.max(0.06, base * 1.2)) return 0; // v54 release-offset zyada pakdo
    return Math.round(best * 100) / 100;
  }
  // v32: bina mp3 clip 0:00 se shuru karne par intro me sirf 3-4 synced
  // lines aati thi (Kalyani pehli line ~0:20) jabki box me 88 lines.
  // Best window = sabse zyada lyric words wala len-second hissa, line
  // start se align (0.3s pehle taaki pehla word kate nahi).
  function bestClipStart(lines, len, songDur) {
    if (!lines || !lines.length || !(len > 0)) return 0;
    const last = lines[lines.length - 1].t + 4;
    const dur = songDur > 0 ? songDur : last;
    if (len >= dur) return 0;
    let best = 0, bestScore = -1;
    for (const l of lines) {
      const start = Math.max(0, Math.min(l.t - 0.3, dur - len));
      let score = 0;
      for (const x of lines) if (x.t >= start && x.t < start + len) score += 1 + String(x.text).split(/\s+/).filter(Boolean).length * 0.1;
      if (score > bestScore + 1e-9) { bestScore = score; best = start; }
    }
    return Math.round(best * 10) / 10;
  }
  function fullDuration(lines) {
    if (!lines || !lines.length) return 0;
    const l = lines[lines.length - 1];
    return Math.ceil((l.end && l.end > l.t ? l.end : l.t + 4));
  }
  const api = { parseSyncedLyrics, buildSyncedWords, overlapRatio, estimateOffset, bestClipStart, fullDuration };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SyncedLyrics = api;
})(typeof window !== 'undefined' ? window : globalThis);
