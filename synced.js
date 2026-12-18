/* Synced lyrics timing (LRCLIB LRC timestamps) -> word timings for a clip.
   Pure functions: works in browser (window.SyncedLyrics) and Node (tests). */
(function (root) {
  'use strict';
  function parseSyncedLyrics(text) {
    const out = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
      const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
      if (!stamps.length) continue;
      const line = raw.replace(/\[[^\]]*\]/g, '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').replace(/\s+/g, ' ').trim();
      if (!line) continue;
      for (const m of stamps) out.push({ t: (+m[1]) * 60 + (+m[2]), text: line });
    }
    out.sort((a, b) => a.t - b.t);
    return cleanSyncedLines(out);
  }
  // v77 accuracy: duplicate stamp+line, metadata/section-header aur
  // khaali lines hatao — galat/duplicate timing typing ko bigaadti thi.
  function cleanSyncedLines(lines, songDur) {
    const out = []; const seen = new Set();
    for (const l of (lines || [])) {
      if (!l || !isFinite(l.t) || l.t < 0) continue;
      if (songDur > 0 && l.t > songDur + 2) continue;
      const text = String(l.text || '').replace(/\s+/g, ' ').trim();
      if (!text || /^\[.*\]$/.test(text) || /^(chorus|verse|bridge|intro|outro|hook|pre-chorus)$/i.test(text)) continue;
      const key = Math.round(l.t * 20) + '|' + text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const prev = out[out.length - 1];
      if (prev && Math.abs(prev.t - l.t) < 0.05 && prev.text.toLowerCase() === text.toLowerCase()) continue;
      out.push({ t: +l.t, text, end: l.end });
    }
    return out;
  }
  // lines: [{t,text}] absolute song seconds. Returns word timings relative to clip start.
  function buildSyncedWords(lines, clipStart, clipLen, transform) {
    const words = []; let lineNo = 0, usedLines = 0;
    // v54 pace calibration: gaane ki asal speed usi gaane ki lines se
    // seekho (seconds per syllable-weight, median). Fast gaana fast
    // type hoga, slow gaana slow — fixed pace dono par galat padta tha.
    const wtOf = (ws) => ws.reduce((s, w) => s + Math.max(0.6, Math.min(4, (w.toLowerCase().match(/[aeiouy]+/g) || []).length) + Math.min(1.2, w.length * 0.12)), 0);
    const ratios = [], wpsList = [];
    for (let i = 0; i < lines.length; i++) {
      const nx = i + 1 < lines.length ? lines[i + 1].t : lines[i].t + 4;
      const gap = Math.min(lines[i].end && lines[i].end > lines[i].t ? lines[i].end : nx - 0.05, lines[i].t + 7) - lines[i].t;
      const ws = String(transform ? transform(lines[i].text) : lines[i].text).split(/\s+/).filter(Boolean);
      if (ws.length && gap >= 0.8 && gap <= 6) { ratios.push(gap / wtOf(ws)); wpsList.push(ws.length / gap); }
    }
    wpsList.sort((a, b) => a - b);
    // v79 dense words-per-second (75th percentile): lambe words ka weight
    // sung duration ko zyada bada deta tha (daanyeebaanye jaisi line).
    const denseWps = wpsList.length >= 3
      ? Math.max(0.8, Math.min(5, wpsList[Math.floor((wpsList.length - 1) * 0.75)]))
      : 2.2;
    ratios.sort((a, b) => a - b);
    // v79 accuracy (song fast, lyrics slow): median ratio me line ke baad
    // wala pause bhi ghus jata tha, isliye fast line ke words poore gap
    // (5s) me phail jate the jabki line ~2s me ga li jati thi. Asal sung
    // pace dense lines se seekho — 25th percentile ratio (chhote gap wali
    // lines hi sach bolti hain). Slow gaane ki dense lines bhi slow hoti
    // hain, isliye slow line jaldi khatm nahi hogi.
    // v80: fast/dense gaana = 25th percentile (pause wala ratio hatao),
    // slow gaana = median (warna slow line jaldi khatm ho jati thi).
    const pace = ratios.length >= 3
      ? Math.max(0.06, Math.min(0.55, ratios[Math.floor((ratios.length - 1) * (denseWps >= 1.7 ? 0.25 : 0.5))]))
      : 0.16;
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
      // v80: pace estimate me pause ghus jaye toh bhi fast gaana slow
      // nahi padega — dense song (denseWps>=1.7) me syllable pace cap
      // 0.14s/weight, slow gaane me 0.5 (slow line jaldi khatm nahi).
      const paceCap = denseWps >= 1.7 ? 0.14 : 0.5;
      const natural = Math.min(
        allWts.reduce((x, y) => x + y, 0) * Math.min(pace, paceCap),
        ws.length / denseWps * 1.15); // dense words/sec cap
      // v79 sung window: gap natural sung duration se kaafi bada hai toh
      // woh pause/instrumental hai — words natural window me pure karo,
      // phir completed line hold rahegi (pause me phailao mat, wahi
      // 2-3s lag tha). Gap natural ke paas hai toh line sach me utni
      // der gaayi ja rahi hai (slow gaana) — poora gap use karo.
      const sung = gap > natural * 1.3 && gap - natural > 0.6
        ? Math.min(gap, Math.max(0.5, natural * 1.02 + 0.08))
        : Math.max(0.5, gap - Math.min(0.18, gap * 0.06));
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
                     end: Math.round(Math.min(clipLen, cur + span) * 1000) / 1000, line: lineNo,
                     timingMethod: 'line-timestamp-interpolated' }); // v105 line stamp trusted, word interpolated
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
      if (Math.abs(sh) < 0.08) continue;
      // v78: bade shift par penalty — drum beat par galat snap hokar
      // poori timing peeche/aage dhakelna accuracy bigaadta tha.
      const s = score(sh) - Math.abs(sh) * 0.012;
      if (s > bestScore) { bestScore = s; best = sh; }
    }
    if (!best || bestScore < Math.max(0.08, base * 1.35, base + 0.045)) return 0; // v78 confident shift hi lagega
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

  // v76 (v75 rule + end-clamp fix): trending hissa kitna lamba hai, video utna hi — par hamesha
  // 30s+ (Abhishek: "video hamesha 30s+ hii hona chahiye"). Hook 37s ka
  // toh video 37s, hook 21s ka toh aas-paas ki lines jod kar 30s pura.
  // Trending part = hook/chorus: jo lines gaane me baar-baar aati hain
  // (exact ya halki variation), unka contiguous block (30–60s). Repeat
  // na mile toh sabse ghana phrase-section, woh bhi 30s+ karke. Gaana
  // khud 30s se chhota ho toh pura gaana hi max hai. Synced lines hi
  // nahi toh null — caller fallback me bhi 30s+ rakhega.
  function trendingSegment(lines, songDur, opts) {
    opts = opts || {};
    const minLen = Math.max(30, opts.minLen || 30), maxLen = Math.max(minLen, opts.maxLen || 60); // v75 hamesha 30s+
    const rows = (lines || []).filter((l) => l && isFinite(l.t) && String(l.text || '').trim())
      .map((l) => ({ t: +l.t, text: String(l.text), end: l.end }))
      .sort((a, b) => a.t - b.t);
    if (rows.length < 4) return null;
    const dur = songDur > 0 ? songDur : rows[rows.length - 1].t + 4;
    rows.forEach((r, i) => {
      const next = i + 1 < rows.length ? rows[i + 1].t : Math.min(dur, r.t + 4);
      let end = r.end && r.end > r.t ? r.end : next - 0.05;
      if (end - r.t > 8) end = r.t + Math.min(7, Math.max(2, normWords(r.text).length * 0.5));
      r.endEst = Math.max(r.t + 0.6, Math.min(end, dur));
      r.words = normWords(r.text);
      r.norm = r.words.join(' ');
      r.wc = r.words.length;
    });
    // Repeat pehchan: exact norm ya token Jaccard >= 0.75 (chorus variation)
    const similar = (a, b) => {
      if (!a.norm || !b.norm) return false;
      if (a.norm === b.norm) return true;
      const A = new Set(a.words), B = new Set(b.words);
      if (Math.min(A.size, B.size) < 3) return false;
      let hit = 0; A.forEach((w) => { if (B.has(w)) hit++; });
      return hit / (A.size + B.size - hit) >= 0.75;
    };
    rows.forEach((r, i) => {
      r.repeats = 0;
      rows.forEach((x, j) => { if (i !== j && similar(r, x)) r.repeats++; });
      r.hook = r.repeats >= 1 && r.wc >= 3;
    });
    const segOf = (a, b, reason) => { // a..b inclusive line index
      let start = Math.max(0, rows[a].t - 0.3);
      let end = Math.min(dur, rows[b].endEst + 0.2);
      if (end - start > maxLen) end = start + maxLen;
      // v75 guarantee: 30s se kam kabhi nahi (gaana hi chhota ho toh pura gaana)
      if (end - start < minLen) {
        if (dur >= minLen) { // hook beech me rakho, dono taraf music jodo
          const deficit = minLen - (end - start);
          start = Math.max(0, start - deficit * 0.4); end = start + minLen;
          if (end > dur) { end = dur; start = Math.max(0, end - minLen); }
        } else { start = 0; end = dur; }
      }
      // v76 end-clamp: rounding len ko neeche (30 -> 29.5/29) kabhi nahi
      // karega — len upar round, start neeche round, aur start+len gaane
      // ke end se aage jaye toh start peeche shift, len wahi 30s+ rahega.
      let len = Math.ceil((end - start) * 2 - 1e-9) / 2;
      if (dur >= minLen) len = Math.max(minLen, Math.min(len, maxLen));
      else len = Math.min(len, dur);
      start = Math.floor(start * 10) / 10;
      if (start + len > dur) start = Math.max(0, Math.floor((dur - len) * 10) / 10);
      if (start + len > dur) len = Math.max(0, Math.floor((dur - start) * 2) / 2); // gaana hi chhota
      const hookLines = rows.slice(a, b + 1).filter((r) => r.hook).length;
      return { start, end: Math.round((start + len) * 10) / 10,
        len, lineStart: a, lineEnd: b, lines: b - a + 1, hookLines, reason };
    };
    const fit = (a, b, reason) => {
      // Bahut lamba block: andar ka sabse hook-ghana line-aligned hissa
      while (rows[b].endEst - rows[a].t > maxLen && b > a) {
        const dropA = rows[a].hook ? 0 : 1, dropB = rows[b].hook ? 0 : 1;
        if (dropA > dropB) a++; else if (dropB > dropA) b--;
        else if (rows[a].wc <= rows[b].wc) a++; else b--;
      }
      // Chhota hook: aas-paas ki lines jod kar 30s pura karo. Pehle bina
      // bade gap wali lines, phir bhi kam ho toh gap ke paar bhi — 30s+
      // rule gap se bada hai, hook hamesha segment ke andar rahega.
      while (rows[b].endEst - Math.max(0, rows[a].t - 0.3) < minLen && (a > 0 || b + 1 < rows.length)) {
        const gapAfter = b + 1 < rows.length ? rows[b + 1].t - rows[b].endEst : Infinity;
        const gapBefore = a > 0 ? rows[a].t - rows[a - 1].endEst : Infinity;
        const nearAfter = gapAfter <= 6, nearBefore = gapBefore <= 6;
        // Door wali line jodne se video 34s+ ho jaye aur hook pehle hi
        // 12s+ hai toh ruk jao — segOf window ko exact 30s karega,
        // trending hisse ke bahar ka verse ghusana sahi nahi.
        const curLen = rows[b].endEst - Math.max(0, rows[a].t - 0.3);
        const lenAfter = b + 1 < rows.length ? rows[b + 1].endEst - Math.max(0, rows[a].t - 0.3) : Infinity;
        const lenBefore = a > 0 ? rows[b].endEst - Math.max(0, rows[a - 1].t - 0.3) : Infinity;
        if (curLen >= 12 && Math.min(lenAfter, lenBefore) > minLen + 4) break;
        if (nearAfter && (!nearBefore || rows[b + 1].hook || !rows[a - 1].hook)) b++;
        else if (nearBefore) a--;
        else if (gapAfter <= gapBefore) b++;
        else a--;
      }
      return segOf(a, b, reason);
    };
    // Hook clusters: hook lines ka block, beech me 1 non-hook line chalegi
    const clusters = [];
    for (let i = 0; i < rows.length; i++) {
      if (!rows[i].hook) continue;
      let b = i, gapRun = 0;
      for (let j = i + 1; j < rows.length; j++) {
        if (rows[j].t - rows[j - 1].endEst > 6) break; // instrumental gap = naya section
        if (rows[j].hook) { b = j; gapRun = 0; }
        else if (++gapRun > 1) break;
      }
      const hookCount = rows.slice(i, b + 1).filter((r) => r.hook).length;
      if (hookCount >= 2) clusters.push([i, b]);
      i = b;
    }
    if (clusters.length) {
      let best = null, bestScore = -1;
      for (const [a, b] of clusters) {
        const seg = fit(a, b, 'chorus-repeat');
        if (dur >= minLen && seg.len < minLen) continue; // v75 30s se kam segment jeetega nahi
        const block = rows.slice(seg.lineStart, seg.lineEnd + 1);
        const hookWords = block.filter((r) => r.hook).reduce((s, r) => s + r.wc * (1 + Math.min(3, r.repeats) * 0.35), 0);
        const density = hookWords / Math.max(1, seg.len);
        // Lambai ka score: 30–45s ideal, usse lamba halki penalty —
        // duration hook ki asal lambai, bas 30s se neeche kabhi nahi.
        const lenScore = seg.len >= 30 && seg.len <= 45 ? 10 : seg.len < 30 ? seg.len * 0.4 : Math.max(0, 10 - (seg.len - 45) * 0.4);
        const score = hookWords + density * 22 + lenScore + (seg.start >= 15 ? 3 : 0);
        if (score > bestScore) { bestScore = score; best = seg; }
      }
      if (best && (best.len >= minLen || dur < minLen)) return best;
    }
    // Repeat nahi mila: instrumental gap se kate phrase-sections me sabse
    // ghana section, fit se 30–60s ke andar (hamesha 30s+).
    const sections = []; let a = 0;
    for (let i = 1; i <= rows.length; i++) {
      if (i === rows.length || rows[i].t - rows[i - 1].endEst > 5.5) { sections.push([a, i - 1]); a = i; }
    }
    let best = null, bestScore = -1;
    for (const [x, y] of sections) {
      if (y - x + 1 < 3) continue;
      const seg = fit(x, y, 'dense-phrase');
      const words = rows.slice(seg.lineStart, seg.lineEnd + 1).reduce((s, r) => s + r.wc, 0);
      const score = words / Math.max(1, seg.len) * 30 + Math.min(20, words * 0.3) + (seg.start >= 15 ? 3 : 0);
      if (score > bestScore) { bestScore = score; best = seg; }
    }
    return best && (best.len >= minLen || dur < minLen) ? best : null;
  }
  // v76: clip gaane ke end se aage jaye toh LEN KAATO MAT (wahi 30s ko
  // 29s bana raha tha — floor(songDur-start)). Start peeche shift karo,
  // len wahi rahega. Gaana 29.x s ka ho aur len 30s+ chahiye toh video
  // 30s hi banega (aakhir me <1s halki khamoshi, exporter pad karta hai);
  // gaana usse bhi chhota ho toh pura gaana hi max hai.
  function clampClip(start, len, dur, minLen) {
    start = Math.max(0, +start || 0); len = Math.max(0, +len || 0);
    if (!(dur > 0)) return { start, len };
    if (minLen > 0 && dur >= 29) len = Math.max(len, minLen);
    const effDur = dur >= 29 && dur < 30 && len >= 30 ? 30 : dur;
    if (len > effDur) len = effDur;
    if (start + len > effDur) start = Math.max(0, effDur - len);
    return { start: Math.round(start * 10) / 10, len: Math.round(len * 10) / 10 };
  }
  function fullDuration(lines) {
    if (!lines || !lines.length) return 0;
    const l = lines[lines.length - 1];
    return Math.ceil((l.end && l.end > l.t ? l.end : l.t + 4));
  }

  // v81: chune hisse [clipStart, clipStart+clipLen] me padne wali synced
  // lines — waveform drag/scroll par lyrics segment khud select hota hai.
  // Line ka interval [t, agli line) hai; edge par partial line bhi aayegi
  // (typing buildSyncedWords usi hisse se shuru karta hai). Timing clip
  // ke hisaab se rebased (pehli line 0 ke paas), absT asal song time.
  function segmentLines(lines, clipStart, clipLen) {
    const rows = (lines || []).filter((l) => l && isFinite(l.t) && String(l.text || '').trim())
      .map((l, i) => ({ t: +l.t, text: String(l.text), end: l.end, index: i }))
      .sort((a, b) => a.t - b.t);
    const a = Math.max(0, +clipStart || 0), len = Math.max(0, +clipLen || 0), b = a + len;
    const out = [];
    rows.forEach((r, i) => {
      const next = i + 1 < rows.length ? rows[i + 1].t : r.t + 4;
      const lineEnd = r.end && r.end > r.t ? r.end : next;
      if (lineEnd <= a || r.t >= b) return;
      out.push({
        index: r.index, text: r.text, absT: r.t,
        t: Math.round(Math.max(0, r.t - a) * 1000) / 1000,
        end: Math.round(Math.min(len, Math.max(0, lineEnd - a)) * 1000) / 1000,
        partialStart: r.t < a, partialEnd: lineEnd > b,
      });
    });
    return out;
  }
  // v81: lyrics box me segment lines ka char range (highlight/select ke liye)
  function segmentTextRange(boxText, firstIdx, lastIdx) {
    const raw = String(boxText || '').split('\n');
    if (!raw.length || firstIdx == null || lastIdx == null) return null;
    const f = Math.max(0, Math.min(raw.length - 1, firstIdx));
    const l = Math.max(f, Math.min(raw.length - 1, lastIdx));
    let start = 0;
    for (let i = 0; i < f; i++) start += raw[i].length + 1;
    let end = start;
    for (let i = f; i <= l; i++) end += raw[i].length + (i < l ? 1 : 0);
    return { start, end, first: f, last: l };
  }
  const api = { parseSyncedLyrics, segmentLines, segmentTextRange, cleanSyncedLines, buildSyncedWords, overlapRatio, estimateOffset, bestClipStart, trendingSegment, clampClip, fullDuration };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SyncedLyrics = api;
})(typeof window !== 'undefined' ? window : globalThis);
