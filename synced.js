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
    const clipEnd = clipStart + clipLen;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].t;
      const next = i + 1 < lines.length ? lines[i + 1].t : t + 4;
      const lineEnd = Math.min(lines[i].end && lines[i].end>t ? lines[i].end : next - 0.05, t + 7);
      if (lineEnd <= clipStart || t >= clipEnd) continue;
      const text = transform ? transform(lines[i].text) : lines[i].text;
      const ws = String(text).split(/\s+/).filter(Boolean);
      if (!ws.length) continue;
      const a = Math.max(t, clipStart), b = Math.min(Math.max(lineEnd, t + 0.6), clipEnd);
      if (b - a < 0.25) continue;
      // words before the clip cut are skipped proportionally
      const frac = Math.min(0.9, Math.max(0, (a - t) / Math.max(0.6, lineEnd - t)));
      const startIdx = Math.floor(frac * ws.length);
      const span = (b - a) / Math.max(1, ws.length - startIdx);
      for (let k = startIdx; k < ws.length; k++) {
        const s = a - clipStart + (k - startIdx) * span;
        words.push({ w: ws[k], start: Math.round(s * 100) / 100,
                     end: Math.round(Math.min(clipLen, s + span * 0.92) * 100) / 100, line: lineNo });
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
  const api = { parseSyncedLyrics, buildSyncedWords, overlapRatio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SyncedLyrics = api;
})(typeof window !== 'undefined' ? window : globalThis);
