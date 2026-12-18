/* lyric-code-video web core: JavaScript port of the Python helpers (presets.py, draft_story.py,
 * build_project.py, align_lyrics.py) so the browser app produces the same story/project as the CLI.
 * UMD: works in the browser (window.LCVCore) and in Node (module.exports) for tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LCVCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ utils
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const round2 = (x) => Number(x.toFixed(2));
  const WORD = '\\p{L}\\p{M}\\p{N}_';
  const RE_EDGE = new RegExp(`^[^${WORD}]+|[^${WORD}]+$`, 'gu');
  const RE_NONWORD = new RegExp(`[^${WORD}]`, 'gu');

  // ------------------------------------------------------------------ presets (presets.py)
  function merge(base, over) {
    const out = clone(base);
    for (const k of Object.keys(over)) {
      const v = over[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = merge(out[k], v);
      else out[k] = clone(v);
    }
    return out;
  }
  function resolvePreset(data, name) {
    const P = data.presets;
    if (!P[name]) throw new Error(`Unknown preset '${name}'. Available: ${data.order.join(', ')}`);
    const chain = [];
    let cur = name;
    while (cur) {
      chain.push(cur);
      cur = P[cur].extends;
      if (chain.includes(cur)) throw new Error('preset extends loop at ' + cur);
    }
    let out = {};
    for (const n of chain.slice().reverse()) {
      const o = {};
      for (const k of Object.keys(P[n])) if (k !== 'extends') o[k] = P[n][k];
      out = merge(out, o);
    }
    out.name = name;
    return out;
  }

  // ------------------------------------------------------------------ Python-compatible Random (Mersenne Twister)
  function PyRandom(seed) {
    const mt = new Uint32Array(624); let idx = 624;
    const u32 = (x) => x >>> 0;
    const imul = Math.imul;
    function initGenrand(s) {
      mt[0] = u32(s);
      for (let i = 1; i < 624; i++) mt[i] = u32(imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i);
      idx = 624;
    }
    function initByArray(key) {
      initGenrand(19650218);
      let i = 1, j = 0;
      for (let k = Math.max(624, key.length); k; k--) {
        mt[i] = u32((mt[i] ^ imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + key[j] + j);
        i++; j++;
        if (i >= 624) { mt[0] = mt[623]; i = 1; }
        if (j >= key.length) j = 0;
      }
      for (let k = 623; k; k--) {
        mt[i] = u32((mt[i] ^ imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i);
        i++;
        if (i >= 624) { mt[0] = mt[623]; i = 1; }
      }
      mt[0] = 0x80000000;
    }
    function genrand() {
      if (idx >= 624) {
        let kk = 0, y;
        for (; kk < 624 - 397; kk++) { y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff); mt[kk] = mt[kk + 397] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0); }
        for (; kk < 623; kk++) { y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff); mt[kk] = mt[kk + (397 - 624)] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0); }
        y = (mt[623] & 0x80000000) | (mt[0] & 0x7fffffff); mt[623] = mt[396] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0);
        idx = 0;
      }
      let y = mt[idx++];
      y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;
      return y >>> 0;
    }
    // Python: seed(int) -> init_by_array of 32-bit chunks of abs(seed)
    let s = Math.abs(Math.trunc(seed)); const key = [];
    if (s === 0) key.push(0); while (s > 0) { key.push(s % 4294967296); s = Math.floor(s / 4294967296); }
    initByArray(key);
    const getrandbits = (k) => genrand() >>> (32 - k);
    return {
      random() { const a = genrand() >>> 5, b = genrand() >>> 6; return (a * 67108864 + b) / 9007199254740992; },
      choice(seq) {
        const n = seq.length; const k = n.toString(2).length;
        let r = getrandbits(k); while (r >= n) r = getrandbits(k);
        return seq[r];
      }
    };
  }

  // ------------------------------------------------------------------ MD5 (for the fake commit hashes)
  function md5hex(str) {
    const bytes = new TextEncoder().encode(str);
    const K = new Uint32Array(64), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
    const n = bytes.length, padLen = ((n + 8) >> 6 << 6) + 64;
    const buf = new Uint8Array(padLen); buf.set(bytes); buf[n] = 0x80;
    const dv = new DataView(buf.buffer); dv.setUint32(padLen - 8, (n * 8) >>> 0, true); dv.setUint32(padLen - 4, Math.floor(n * 8 / 4294967296), true);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let off = 0; off < padLen; off += 64) {
      const M = new Uint32Array(16); for (let i = 0; i < 16; i++) M[i] = dv.getUint32(off + i * 4, true);
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + M[g]) >>> 0; A = D; D = C; C = B;
        const s = S[(i >> 4) * 4 + (i % 4)]; B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new Uint8Array(16), ov = new DataView(out.buffer);
    ov.setUint32(0, a0, true); ov.setUint32(4, b0, true); ov.setUint32(8, c0, true); ov.setUint32(12, d0, true);
    return Array.from(out, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  // ------------------------------------------------------------------ draft_story.py
  const NEG = /\b(dont|don't|not|no|wrong|sorry|lost|lose|miss|never|lie|lies|liar|cry|hurt|pain|die|dead|alone|goodbye|gone|broken|fault|salah|maaf|hilang|sakit|pergi|bohong|sepi|sendiri|luka|menangis)\b/i;

  function draftStory(allw, o) {
    const preset = o.preset || 'clean', start = o.start || 0, dur = o.dur == null ? null : o.dur;
    const codeStyle = ['c','cpp','python','javascript','java','html'].includes(o.codeStyle) ? o.codeStyle : 'python'; // v67 Logosi reel default: love_me_not.py Python style
    const title = o.title || 'song', audio = o.audio || 'song.mp3', seed = o.seed == null ? 7 : o.seed;
    const rnd = PyRandom(seed);
    const PD = o.presetDef || resolvePreset(o.presets, preset);
    const FAM = PD.family;
    const endT = dur ? start + dur : 1e9;
    const sel = [];
    allw.forEach((w, i) => { if (w.start >= start - 0.05 && w.end <= endT + 0.25) sel.push(i); });
    if (!sel.length) throw new Error('No words inside the chosen range.');

    const strip = (w) => w.w.replace(RE_EDGE, '').replace(/"/g, '').replace(/\\/g, '');
    const ident = (ws) => ws.map((w) => w.w.replace(RE_NONWORD, '').toLowerCase()).filter(Boolean).join('.') || 'x';
    const camel = (text) => {
      const ps = text.match(/[A-Za-z0-9À-￿]+/g) || ['song'];
      const cap = (p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
      return ps[0].toLowerCase() + ps.slice(1).map(cap).join('');
    };
    const sOf = (ws) => ws.map(strip).join(' ').trim();
    const snake = (ws) => ws.map((w) => strip(w).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')).filter(Boolean).join('_') || '_';
    const snakeTitle = (text) => (text.match(/[A-Za-z0-9]+/g) || ['song']).map((x) => x.toLowerCase()).join('_');
    // v68 1000-check skill: exact lyric word kabhi gayab na ho. Roman
    // upstream aata hai, phir bhi Unicode letters preserve karo; number
    // se shuru word ko valid Python identifier banao (24/7 -> n24_7).
    const pyWordRaw = (w) => {
      const x = strip(w).toLowerCase().replace(/['’]/g, '')
        .replace(/[^\p{L}\p{M}\p{N}_]+/gu, '_').replace(/^_+|_+$/g, '');
      if (!x) return '_';
      return /^\p{N}/u.test(x) ? 'n' + x : x;
    };
    // v84 ERROR effect (Abhishek): jis word ki spelling pakki sahi nahi
    // ho sakti (garbled transliteration / bacha hua non-Roman / triple
    // letter / bina-vowel lamba token / juda hua bahut lamba token),
    // woh galat spelling me nahi dikhega — uski jagah ------- type hoga
    // red wavy error underline ke saath, bilkul code editor jaisa.
    // Sahi words (gotta/fill/wanna/hello/miss) bilkul waise hi rahenge.
    const NO_VOWEL_OK = new Set(['rhythm','hymn','gypsy','myth','lynx','shy','sky','try','cry','fly','dry','by','my','mr','dr','st','dj','mc']);
    const isBadSpelling = (w) => {
      const raw = strip(w);
      if (!raw) return false;
      if (/�/.test(raw)) return true;                       // replacement char
      if (/[^\u0000-\u024F\s\d\p{P}\p{S}]/u.test(raw)) return true; // Roman me nahi badla
      const x = pyWordRaw(w);
      if (/(.)\1\1/.test(x)) return true;                    // triple letter garble
      if (/^(tt|dd|nn|rr)[a-z]/.test(x)) return true;        // ttashan type shuru-double
      if (x.length >= 28 && !x.includes('_')) return true;   // juda hua garble token (lambe sahi words safe)
      if (x.length >= 4 && !/[aeiouy]/.test(x) && !NO_VOWEL_OK.has(x)) return true;
      return false;
    };
    const pyWord = (w) => (isBadSpelling(w) ? '-------' : pyWordRaw(w));
    const hexid = (k) => md5hex(`${seed}-${k}`).slice(0, 7);

    // group into lyric lines
    let groups = [];
    if (sel.every((i) => 'line' in allw[i])) {
      for (const i of sel) {
        if (groups.length && allw[groups[groups.length - 1][groups[groups.length - 1].length - 1]].line === allw[i].line) groups[groups.length - 1].push(i);
        else groups.push([i]);
      }
    } else {
      for (const i of sel) {
        if (groups.length) {
          const g = groups[groups.length - 1], prev = allw[g[g.length - 1]];
          if (allw[i].start - prev.end < 0.45 && g.length < 4) { g.push(i); continue; }
        }
        groups.push([i]);
      }
    }
    let codeLines = [];
    const maxW = 3; // v77 har language me max 3 lyric words/line
    // v68: reel ka huge font hai, sirf word-count kaafi nahi. Python
    // line ka estimated rendered length (indent + structural code +
    // exact words) ~30 chars ke andar rakho; lambe words hon toh line
    // khud chhoti ho jayegi, ek akela lamba word phir bhi exact rahega.
    const estPyLen = (idx) => 12 + idx.reduce((a, wi) => a + pyWord(allw[wi]).length + 1, 0);
    const fitsLine = (idx) => idx.length <= maxW && (idx.length === 1 || estPyLen(idx) <= 35);
    groups.forEach((g, gNo) => {
      let a = 0;
      while (a < g.length) {
        let take = 1;
        while (take < maxW && a + take < g.length && fitsLine(g.slice(a, a + take + 1))) take++;
        codeLines.push([g.slice(a, a + take), a > 0, gNo]);
        a += take;
      }
    });
    const merged = [];
    for (const [idx, cont, g] of codeLines) {
      if (merged.length && idx.length === 1 && !cont && merged[merged.length - 1][2] === g && allw[idx[0]].start - allw[merged[merged.length - 1][0][merged[merged.length - 1][0].length - 1]].end < 0.9 && fitsLine(merged[merged.length - 1][0].concat(idx))) {
        const m = merged[merged.length - 1]; merged[merged.length - 1] = [m[0].concat(idx), m[1], m[2]]; continue;
      }
      merged.push([idx, cont, g]);
    }
    codeLines = merged;

    let errUsed = 0;
    const W = (idx) => idx.map((i) => allw[i]);
    const span = (idx) => [idx[0], idx[idx.length - 1]];
    const Q = (ws) => '"' + sOf(ws) + '"';

    const lines = [];
    const nTotal = codeLines.length;
    let reelSeq = 0, prevReelPat = -1;
    codeLines.forEach(([idx, cont, gNo], k) => {
      if (k > 0) {
        const prevIdx = codeLines[k - 1][0];
        if (allw[idx[0]].start - allw[prevIdx[prevIdx.length - 1]].end > 1.1 && !cont) lines.push({ blank: true });
      }
      // v63 programming language option: exact lyrics, ek statement ek
      // line, proper indentation (4 spaces per level), koi emoji nahi.
      //   C:      printf("hum tere bin\n");   (main ke andar, indent 1)
      //   C++:    std::cout << "hum tere bin" << std::endl;
      //   Python: print("hum tere bin")        (def ke andar, indent 1)
      //   JS:     console.log("hum tere bin");
      //   Java:   System.out.println("hum tere bin"); (class+main, indent 2)
      // v77 LYRICS-ONLY WORDS (Abhishek: "word pura lyrics se hii aaye"):
      // screen par dikhne wala har word exact lyric word hai. Code look
      // sirf indentation + symbols (._(){}:;#"//) se banta hai — printf /
      // return / for / i / you / thinking jaisa koi filler word nahi.
      const n = idx.length;
      let chunks2;
      let indent = 1;
      let lineError = null;
      const wordText = (wi) => pyWord(allw[wi]);
      const wc = (pos, prefix) => {
        const bad = isBadSpelling(allw[idx[pos]]);
        const c = { text: (prefix || '') + wordText(idx[pos]), w: [idx[pos], idx[pos]] };
        if (bad) c.err = true; // ------- par red wavy error underline (engine .e)
        return c;
      };
      const snakeChunks = (a, b) => {
        const out = [];
        for (let pos = a; pos < b; pos++) { if (pos > a) out.push({ text: '_' }); out.push(wc(pos)); }
        return out;
      };
      const stringChunks = (a, b) => {
        const out = [{ text: '"' }];
        for (let pos = a; pos < b; pos++) out.push(wc(pos, pos > a ? ' ' : ''));
        out.push({ text: '"' });
        return out;
      };
      const semi = ['c','cpp','javascript','java'].includes(codeStyle) ? ';' : '';
      let reelPat = reelSeq % 6; reelSeq++;
      if (prevReelPat === 2) reelPat = 3;
      else if (NEG.test(sOf(W(idx))) && k % 3 === 2) reelPat = 5;
      prevReelPat = reelPat;
      if (codeStyle === 'html') {
        if (reelPat === 2) { indent = 1; chunks2 = [{ text: '<' }, ...snakeChunks(0, n), { text: '>' }]; }
        else if (reelPat === 3) { indent = 2; chunks2 = n === 1 ? [wc(0)] : [...snakeChunks(0, n - 1), { text: ' ' }, wc(n - 1)]; }
        else if (reelPat === 4) { indent = 1; chunks2 = [{ text: '<!-- ' }, ...idx.map((wi, j) => wc(j, j ? ' ' : '')), { text: ' -->' }]; }
        else if (reelPat === 5) { indent = 1; chunks2 = [...snakeChunks(0, n), { text: ' !' }]; }
        else if (reelPat === 1) { indent = 1; chunks2 = n === 1 ? [{ text: '<' }, wc(0), { text: '>' }] : [{ text: '<' }, wc(0), { text: '> ' }, ...snakeChunks(1, n)]; }
        else { indent = 1; chunks2 = n === 1 ? [wc(0)] : [...snakeChunks(0, n - 1), { text: ' ' }, wc(n - 1)]; }
      } else if (reelPat === 0) {
        // snake_case method call: pehle words method, aakhri word argument
        indent = 1;
        chunks2 = n === 1 ? [wc(0), { text: '()' + semi }]
          : [...snakeChunks(0, n - 1), { text: '(' }, wc(n - 1), { text: ')' + semi }];
      } else if (reelPat === 1) {
        // dot chain: word.word_word
        indent = 1;
        chunks2 = n === 1 ? [wc(0), { text: semi }]
          : [wc(0), { text: '.' }, ...snakeChunks(1, n), { text: semi }];
      } else if (reelPat === 2) {
        // block opener — agli line indent-2 me aayegi (reel indentation)
        indent = 1;
        chunks2 = [...snakeChunks(0, n), { text: codeStyle === 'python' ? ':' : ' {' }];
      } else if (reelPat === 3) {
        indent = 2;
        if (n === 1) chunks2 = [wc(0), { text: '()' + semi }];
        else if (n === 2) chunks2 = [wc(0), { text: '(' }, ...stringChunks(1, 2), { text: ')' + semi }];
        else chunks2 = [...snakeChunks(0, 2), { text: '(' }, ...stringChunks(2, n), { text: ')' + semi }];
      } else if (reelPat === 4) {
        indent = 1;
        chunks2 = [{ text: (codeStyle === 'python' ? '# ' : '// ') }];
        for (let pos = 0; pos < n; pos++) chunks2.push(wc(pos, pos ? ' ' : ''));
        chunks2.push({ text: '...' });
      } else {
        // red squiggle wala pattern, bina kisi filler word/pill ke
        indent = 1;
        chunks2 = n === 1 ? [{ ...wc(0), err: true }, { text: ' != ""' + semi }]
          : [...snakeChunks(0, n - 1), { text: ' != ' }, { ...stringChunks(n - 1, n)[1], err: true }, { text: '"' + semi }];
        if (n > 1) chunks2.splice(chunks2.length - 2, 0, { text: '"' });
      }
      chunks2 = chunks2.filter((c) => c.text);
      lines.push(lineError ? { indent, chunks: chunks2, error: lineError } : { indent, chunks: chunks2 });
    });

    // Autocomplete look only: suggestions are the next exact lyric words
    // (plus the fixed code method), never random words.
    const events = [];
    [0.16, 0.34, 0.52, 0.7, 0.86].forEach((frac) => {
      const wi = sel[Math.min(sel.length - 1, Math.floor(sel.length * frac))];
      if (wi == null) return;
      const nextWords = allw.slice(wi, wi + 3).map((w) => strip(w)).filter(Boolean);
      if (!nextWords.length) return;
      events.push({ type: 'autocomplete', t: Math.max(0.4, allw[wi].start - start), dur: 1.35, // v73 popup writing zyada der nahi dhakega
        items: nextWords.map((w) => ({ label: pyWord({ w }), detail: '' })),
        footer: snakeTitle(title) + ({ c: '.c', cpp: '.cpp', python: '.py', javascript: '.js', java: '.java', html: '.html' }[codeStyle]) });
    });
    const fname = snakeTitle(title);
    const story = { preset, title, audio: { file: audio.split(/[\\/]/).pop(), start }, size: { width: 1080, height: 1920, fps: 30 }, lines };
    if (dur) story.audio.duration = dur;
    // v63: language ke hisaab se pura program — header, body indent,
    // return aur closing brace sab apni-apni line par.
    const LANG = {
      c: { file: fname + '.c', headLines: ['{'], tailLines: [{ text: '}', indent: 0 }] },
      cpp: { file: fname + '.cpp', headLines: ['{'], tailLines: [{ text: '}', indent: 0 }] },
      python: { file: fname + '.py', headLines: [], tailLines: [] },
      javascript: { file: fname + '.js', headLines: ['{'], tailLines: [{ text: '}', indent: 0 }] },
      java: { file: fname + '.java', headLines: ['{'], tailLines: [{ text: '}', indent: 0 }] },
      html: { file: fname + '.html', headLines: [], tailLines: [] },
    }[codeStyle];
    Object.assign(story, { file: LANG.file, folder: 'PROJECT', branch: 'main', otherTab: 'lyrics.txt',
      codeStyle, slowMo: true,
      wrapper: { headLines: LANG.headLines, tailLines: LANG.tailLines } });
    if (events.length) story.events = events;
    return story;
  }

  // ------------------------------------------------------------------ build_project.py
  function buildProject(story, words, presetsData) {
    const warnings = [];
    const warn = (m) => warnings.push(m);
    const offset = (story.audio && story.audio.start) || 0;
    const preset = story.preset || 'clean';
    const lines = clone(story.lines);
    lines.forEach((line, li) => {
      if (line.blank) return;
      if (!line.chunks || !line.chunks.length) throw new Error(`line ${li} has no chunks`);
      for (const c of line.chunks) {
        if (c.w == null) continue;
        const [a, b] = Array.isArray(c.w) ? c.w : [c.w, c.w];
        if (b < a) throw new Error(`line ${li}: w range [${a},${b}] is backwards`);
        if (!(a >= 0 && a < words.length && b >= 0 && b < words.length)) throw new Error(`line ${li}: word index ${a}..${b} does not exist`);
        c.t0 = words[a].start - offset;
        c.t1 = Math.max(words[b].end - offset, c.t0 + 0.03);
        if (c.t0 < 0) { warn(`line ${li}: word ${a} is before audio.start; clamped to 0`); c.t0 = 0; c.t1 = Math.max(c.t1, 0.2); }
      }
    });
    let prevEnd = 0.0;
    lines.forEach((line, li) => {
      if (line.blank) return;
      const ch = line.chunks; let i = 0;
      while (i < ch.length) {
        if (ch[i].t0 != null) { prevEnd = ch[i].t1; i += 1; continue; }
        let j = i; while (j < ch.length && ch[j].t0 == null) j++;
        // v54 exact sequence: structural code (def/return/i./quotes) awaaz
        // se PEHLE type nahi hoga. Pehle yeh lyric word se 0.28s pehle
        // type ho jata tha, isliye line audio se pehle dikhti thi. Ab
        // structural hissa usi pal aata hai jab uska lyric word gaaya
        // jata hai (instant, ek frame), aur lyric chars audio ke saath
        // type hote hain. Line ke aakhir ka structural pichhle word ke
        // khatm hote hi aata hai.
        const at = j < ch.length ? ch[j].t0 : prevEnd;
        // v67 reel typing: structural code (i. / return / for / brackets)
        // bhi char-by-char type hoga, lyric word ke exact audio pal par
        // pura hokar. Trailing brackets word ke baad type hote hain.
        const totalChars = ch.slice(i, j).reduce((a, c) => a + c.text.length, 0);
        const lead = j < ch.length ? Math.min(0.24, Math.max(0.08, totalChars * 0.018)) : 0;
        // v68: pichhla word paas ho toh structural typing usi chhoti
        // window me compress hogi — peeche jaakar lyric se overlap nahi.
        let cursorT = j < ch.length ? Math.min(at, Math.max(0, prevEnd, at - lead)) : at;
        const spanT = j < ch.length ? Math.max(0, at - cursorT) : Math.min(0.16, Math.max(0.06, totalChars * 0.018));
        for (let k = i; k < j; k++) {
          const share = totalChars ? spanT * ch[k].text.length / totalChars : spanT;
          ch[k].t0 = cursorT; ch[k].t1 = cursorT + share; cursorT = ch[k].t1;
        }
        prevEnd = Math.max(prevEnd, cursorT); i = j;
      }
    });
    // v51 song-speed sync: typing word ki asal sung window me hi chale —
    // pehla char word start par, aakhri char word end se pehle, linear pace.
    // (Pehle 62% me complete ho jata tha = gaane se tez lagta tha.)
    // v80 burst typing (video sync): lyric word gaate hi pura dikhe —
    // chars poori sung window me phailane se readable word late aata tha
    // (user: video me lyrics slow). Word start par tez type, karaoke glow
    // uske baad sung window me sweep karega.
    lines.forEach((l) => { if (l.blank) return; for (const c of l.chunks) { const n=c.text.length; if(!n||c.t0==null) continue; if (c.w==null && c.t1<=c.t0) { c.ct=Array.from({length:n},()=>+c.t0.toFixed(3)); continue; } const dur=Math.max(0,c.t1-c.t0); const burst=c.w==null?dur:Math.min(dur,Math.max(0.1,Math.min(0.3,dur*0.45))); c.ct=Array.from({length:n},(_,i)=>+(c.t0+burst*i/Math.max(1,n)).toFixed(3)); } });
    // v51: lyric chunk kabhi shift nahi hoga — uska t0 gaane ka exact time hai.
    // v68: structural chunk peeche dhakelne par uska end aage nahi badhega;
    // woh bachi hui window me compress hoga, warna exact pal par instant.
    lines.forEach((l) => { if (l.blank) return; let prev = 0;
      for (const c of l.chunks) { if (c.t0 == null) continue;
        if (c.w == null && c.t0 < prev) {
          const end = Math.max(prev, c.t1), n = c.text.length;
          c.t0 = prev; c.t1 = end;
          c.ct = Array.from({ length: n }, (_, i) => +(prev + (end - prev) * i / Math.max(1, n)).toFixed(3));
        }
        prev = Math.max(prev, c.t1); } });
    lines.forEach((line, li) => { if (line.blank) return; const ch = line.chunks;
      for (let k = 1; k < ch.length; k++) if (ch[k].t0 < ch[k - 1].t1 - 0.01) warn(`line ${li}: chunk ${k} starts before chunk ${k - 1} ends`); });
    lines.forEach((l, li) => {
      if (!l.blank) return;
      const nx = lines.slice(li + 1).find((x) => !x.blank);
      l.t = nx ? nx.chunks[0].t0 : (li && !lines[li - 1].blank ? lines[li - 1].chunks[lines[li - 1].chunks.length - 1].t1 : 0);
    });
    let last = 0.0, lastStart = -1.0;
    lines.forEach((l, li) => {
      const s = l.blank ? l.t : l.chunks[0].t0;
      if (s < lastStart - 0.01) warn(`line ${li} starts before the previous line`);
      lastStart = s;
      if (!l.blank) last = Math.max(last, l.chunks[l.chunks.length - 1].t1);
    });
    const firstStart = lines.find((l) => !l.blank).chunks[0].t0;
    const size = story.size || {};
    const fps = size.fps || 30, width = size.width || 1080, height = size.height || 1920;
    const exactDur = story.audio && story.audio.duration;
    let duration = exactDur || Math.trunc(last + 4.5 + 0.999);
    // v26: chosen clip length exact rahegi (60s chuna toh video 60s hi);
    // last line duration se aage ho toh extend nahi, clamp karo.
    if (exactDur) {
      lines.forEach((l) => { if (!l.blank) l.chunks.forEach((c) => { if (c.t0 != null) { c.t0 = Math.min(c.t0, Math.max(0, duration - 0.1)); c.t1 = Math.min(Math.max(c.t1, c.t0 + (c.w == null ? 0 : 0.01)), duration); if (c.ct) c.ct = c.ct.map((t) => Math.min(Math.max(t, c.t0), duration)); } }); });
    } else if (duration < last + 1.5) { warn(`audio.duration (${duration}s) cuts the last line; extending`); duration = Math.trunc(last + 1.5 + 0.999); }
    const dflt = (v, f) => (v == null ? f : v);
    const pd = resolvePreset(presetsData, preset);
    const dfl = pd.defaults || {};
    const minT = firstStart + 3;
    let camDef;
    if (dfl.camera === 'none') camDef = [];
    else if (dfl.camera === 'ide') camDef = [{ t: Math.max(minT, duration * 0.38), dur: 1.5 }, { t: Math.max(minT + 4, duration * 0.7), dur: 1.5 }, { t: duration - 4.2, dur: 4.2 }];
    else camDef = [{ t: Math.max(minT, duration * 0.5), dur: 1.1 }, { t: duration - 3.2, dur: 3.2 }];
    const camera = dflt(story.camera, camDef);
    const prof = dfl.events || 'none';
    const evFull = [
      { type: 'glitch', t: duration * 0.3, dur: 0.5 }, { type: 'notResponding', t: duration * 0.45, dur: 1.4 },
      { type: 'led', t: duration * 0.58, dur: 1.6 }, { type: 'glitch', t: duration * 0.62, dur: 0.6 },
      { type: 'bug', t: duration * 0.7, dur: 2.6, from: [0.12, 0.82], to: [0.86, 0.22] },
      { type: 'glitch', t: duration - 2.4, dur: 0.7 }];
    const evLight = [{ type: 'glitch', t: duration * 0.3, dur: 0.5 }, { type: 'glitch', t: duration * 0.62, dur: 0.6 }, { type: 'glitch', t: duration - 2.4, dur: 0.7 }];
    const events = dflt(story.events, { 'glitch-full': evFull, 'glitch-light': evLight }[prof] || []);
    const hasPanel = pd.layout === 'ide' && ((pd.chrome || {}).terminalPanel !== false);
    let terminal = story.terminal;
    if (terminal == null && hasPanel) {
      terminal = { cmd: ({ c: 'gcc ' + story.file + ' -o song && ./song',
        cpp: 'g++ ' + story.file + ' -o song && ./song',
        python: 'python3 ' + story.file,
        javascript: 'node ' + story.file,
        java: 'javac Song.java && java Song' }[story.codeStyle] || 'node play.js'), lines: [
        { t: duration - 3.0, text: '♪ now playing: ' + (story.title || 'untitled'), cls: 'dim' },
        { t: duration - 2.2, text: 'process exited with code 0', cls: 'ok' }] };
    }
    const nz = (v) => (v === undefined ? null : v);
    return {
      project: {
        preset, presetDef: pd, width, height, fps, duration,
        audio: { file: ((story.audio || {}).file) || 'song.mp3', start: offset },
        title: nz(story.title), file: nz(story.file), folder: nz(story.folder), branch: nz(story.branch), otherTab: nz(story.otherTab),
        wrapper: nz(story.wrapper), codeStyle: nz(story.codeStyle), slowMo: !!story.slowMo,
        intro: story.intro || { t0: 0.2, t1: Math.max(0.6, firstStart - 0.25) },
        lines, camera, events, terminal: nz(terminal),
        watermark: nz(story.watermark), beats: (story.beats && story.beats.length) ? story.beats : (() => { const bs=[]; for (const l of lines) { if (l.blank||!l.chunks) continue; for (const c of l.chunks) { if (c.w!=null && c.t0!=null && (!bs.length || c.t0-bs[bs.length-1]>=0.42)) bs.push(round2(c.t0)); } } return bs; })(), style: nz(story.style)
      },
      firstStart, last, warnings
    };
  }

  // ------------------------------------------------------------------ difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks()
  function matchingBlocks(a, b) {
    const b2j = new Map();
    b.forEach((x, j) => { if (!b2j.has(x)) b2j.set(x, []); b2j.get(x).push(j); });
    function longest(alo, ahi, blo, bhi) {
      let besti = alo, bestj = blo, bestsize = 0, j2len = new Map();
      for (let i = alo; i < ahi; i++) {
        const nj = new Map();
        for (const j of (b2j.get(a[i]) || [])) {
          if (j < blo) continue;
          if (j >= bhi) break;
          const k = (j2len.get(j - 1) || 0) + 1;
          nj.set(j, k);
          if (k > bestsize) { besti = i - k + 1; bestj = j - k + 1; bestsize = k; }
        }
        j2len = nj;
      }
      return [besti, bestj, bestsize];
    }
    const queue = [[0, a.length, 0, b.length]], matching = [];
    while (queue.length) {
      const [alo, ahi, blo, bhi] = queue.pop();
      const [i, j, k] = longest(alo, ahi, blo, bhi);
      if (k) {
        matching.push([i, j, k]);
        if (alo < i && blo < j) queue.push([alo, i, blo, j]);
        if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
      }
    }
    matching.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
    const out = []; let i1 = 0, j1 = 0, k1 = 0;
    for (const [i2, j2, k2] of matching) {
      if (i1 + k1 === i2 && j1 + k1 === j2) k1 += k2;
      else { if (k1) out.push([i1, j1, k1]); i1 = i2; j1 = j2; k1 = k2; }
    }
    if (k1) out.push([i1, j1, k1]);
    return out;
  }

  // ------------------------------------------------------------------ align_lyrics.py
  const normW = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}_']+/gu, '');
  function parseLyrics(text, split) {
    const lyric = []; let li = 0;
    for (const ws of linesOf(text, split)) { for (const w of ws) lyric.push([w, li]); li += 1; }
    return lyric;
  }
  function alignLyrics(lyricText, asr, opts) {
    const lyric = parseLyrics(lyricText, opts && opts.split);
    if (opts && opts.fuzzy) return alignLyricsFuzzy(lyric, asr);
    const A = asr.map((w) => normW(w.w)), B = lyric.map(([w]) => normW(w));
    const t0 = new Array(B.length).fill(null), t1 = new Array(B.length).fill(null);
    let matched = 0;
    for (const [bi, aj, size] of matchingBlocks(B, A)) {
      for (let k = 0; k < size; k++) { t0[bi + k] = asr[aj + k].start; t1[bi + k] = asr[aj + k].end; matched++; }
    }
    let i = 0;
    while (i < B.length) {
      if (t0[i] !== null) { i++; continue; }
      let j = i; while (j < B.length && t0[j] === null) j++;
      const left = i > 0 ? t1[i - 1] : (j < B.length ? t0[j] - 0.4 * (j - i) : 0.0);
      const right = j < B.length ? t0[j] : left + 0.4 * (j - i);
      const step = (right - left) / (j - i);
      for (let k = i; k < j; k++) { t0[k] = round2(left + step * (k - i)); t1[k] = round2(left + step * (k - i + 1) - 0.03); }
      i = j;
    }
    const words = lyric.map(([w, l], k) => ({ w, start: round2(t0[k]), end: round2(Math.max(t1[k], t0[k] + 0.1)), line: l, anchored: t0[k] !== null && asr.some((a) => Math.abs(a.start - t0[k]) < 0.001), timingMethod: 'asr-aligned-or-interpolated' }));
    return { words, matched, total: B.length };
  }

  // ------------------------------------------------------------------ web-only alignment improvements
  // The default alignLyrics path above intentionally mirrors align_lyrics.py byte for byte (tests/CLI).
  // The web app opts into a stronger pass: fuzzy matching for misheard words inside the exact-match
  // gaps, and length-weighted interpolation (instead of fixed 0.4 s steps) for words Whisper missed.
  function editSim(a, b) {
    if (a === b) return 1;
    if (!a || !b) return 0;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 2) return 0;
    let prev = new Array(lb + 1), cur = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      cur[0] = i;
      for (let j = 1; j <= lb; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      const t = prev; prev = cur; cur = t;
    }
    return 1 - prev[lb] / Math.max(la, lb);
  }
  // v27 (MFA lesson): same sound, different spelling must match — Roman
  // Hindi/Tamil lyrics vs Whisper's English spelling (ph=f, v=w, ee=i...).
  function phoneticNorm(s) {
    return String(s || '')
      .replace(/ph/g, 'f').replace(/bh/g, 'b').replace(/dh/g, 'd')
      .replace(/th/g, 't').replace(/kh/g, 'k').replace(/gh/g, 'g')
      .replace(/chh/g, 'ch').replace(/v/g, 'w').replace(/z/g, 'j')
      .replace(/q/g, 'k').replace(/ee/g, 'i').replace(/oo/g, 'u')
      .replace(/ai/g, 'e').replace(/au/g, 'o')
      .replace(/(.)\1+/g, '$1').replace(/h$/, '');
  }
  function gapMatches(B, A, b0, b1, a0, a1) {
    const n = b1 - b0, m = a1 - a0;
    if (n <= 0 || m <= 0) return [];
    const sc = [], bt = [];
    for (let i = 0; i <= n; i++) { sc.push(new Float64Array(m + 1)); bt.push(new Uint8Array(m + 1)); }
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        let best = sc[i - 1][j], dir = 0;                     // 0 = skip a lyric word
        if (sc[i][j - 1] > best + 1e-9) { best = sc[i][j - 1]; dir = 1; }   // 1 = skip an ASR word
        const x = B[b0 + i - 1], y = A[a0 + j - 1];
        const sim = Math.max(editSim(x, y), editSim(phoneticNorm(x), phoneticNorm(y)));
        const ok = sim === 1 || (Math.min(x.length, y.length) >= 3 && sim >= 0.7);
        if (ok) {
          const v = sc[i - 1][j - 1] + (sim === 1 ? 1.25 : sim);
          if (v > best + 1e-9) { best = v; dir = 2; }
        }
        sc[i][j] = best; bt[i][j] = dir;
      }
    }
    const out = []; let i = n, j = m;
    while (i > 0 && j > 0) {
      const d = bt[i][j];
      if (d === 2) { out.push([b0 + i - 1, a0 + j - 1]); i--; j--; }
      else if (d === 1) j--; else i--;
    }
    return out.reverse();
  }
  function alignLyricsFuzzy(lyric, asr) {
    const A = [], AI = [];
    asr.forEach((w, i) => { const n = normW(w.w || ''); if (n) { A.push(n); AI.push(i); } });
    const B = lyric.map(([w]) => normW(w));
    const pairs = [];
    let lastB = -1, lastA = -1;
    for (const [bi, aj, size] of matchingBlocks(B, A)) {
      pairs.push(...gapMatches(B, A, lastB + 1, bi, lastA + 1, aj));
      for (let k = 0; k < size; k++) pairs.push([bi + k, aj + k]);
      lastB = bi + size - 1; lastA = aj + size - 1;
    }
    pairs.push(...gapMatches(B, A, lastB + 1, B.length, lastA + 1, A.length));
    pairs.sort((x, y) => x[0] - y[0] || x[1] - y[1]);

    const t0 = new Array(B.length).fill(null), t1 = new Array(B.length).fill(null);
    let matched = 0, lenSum = 0;
    for (const [bi, ai] of pairs) {
      if (bi < 0 || bi >= B.length || t0[bi] != null || !asr[AI[ai]]) continue;
      const a = asr[AI[ai]];
      t0[bi] = +a.start;
      t1[bi] = a.end == null ? +a.start + 0.3 : +a.end;
      matched++; lenSum += Math.max(1, B[bi].length);
    }
    const anchored = new Set();
    for (let k = 0; k < B.length; k++) if (t0[k] != null) anchored.add(k);
    const durs = [];
    for (let k = 0; k < B.length; k++) if (t0[k] != null) durs.push(Math.max(0.1, t1[k] - t0[k]));
    durs.sort((x, y) => x - y);
    const medDur = durs.length ? durs[durs.length >> 1] : 0.32;
    const avgLen = matched ? lenSum / matched : 4;

    let i = 0;
    while (i < B.length) {
      if (t0[i] != null) { i++; continue; }
      let j = i; while (j < B.length && t0[j] == null) j++;
      const n = j - i, wts = []; let wsum = 0;
      for (let k = i; k < j; k++) { const w = Math.max(1, B[k].length) + 1.5; wts.push(w); wsum += w; }
      const prevEnd = i > 0 ? t1[i - 1] : null;
      const nextStart = j < B.length ? t0[j] : null;
      if (prevEnd != null && nextStart != null) {
        // both neighbours known: share the real gap, longer words get more time
        const span = Math.max(0.01, nextStart - prevEnd);
        let cur = prevEnd;
        for (let k = i; k < j; k++) {
          const d = span * wts[k - i] / wsum;
          t0[k] = cur; t1[k] = cur + Math.max(0.08, d - 0.03); cur += d;
        }
      } else if (prevEnd != null) {
        // only the previous word is known: continue at the local measured rate
        let cur = prevEnd;
        for (let k = i; k < j; k++) {
          const d = Math.max(0.14, medDur * wts[k - i] / (avgLen + 1.5));
          t0[k] = cur; t1[k] = cur + d - 0.03; cur += d;
        }
      } else if (nextStart != null) {
        // only the next word is known: lay the run out backwards and compress if needed
        const base = wts.map((w) => Math.max(0.14, medDur * w / (avgLen + 1.5)));
        const total = base.reduce((a, b) => a + b, 0);
        let cur = Math.max(0, nextStart - total);
        const span = Math.max(0.001, nextStart - cur), scale = total > 0 ? span / total : 1;
        for (let k = i; k < j; k++) {
          const d = base[k - i] * scale;
          t0[k] = cur; t1[k] = cur + Math.max(0.06, d - 0.03); cur += d;
        }
      } else {
        let cur = 0.05;
        for (let k = i; k < j; k++) {
          const d = Math.max(0.18, medDur * wts[k - i] / (avgLen + 1.5));
          t0[k] = cur; t1[k] = cur + d - 0.03; cur += d;
        }
      }
      i = j;
    }
    for (let k = 0; k < B.length; k++) {
      t0[k] = Math.max(0, t0[k]);
      t1[k] = Math.max(t0[k] + 0.1, t1[k] == null ? t0[k] + 0.3 : t1[k]);
      if (k + 1 < B.length && t0[k + 1] != null) t1[k] = Math.min(t1[k], Math.max(t0[k] + 0.1, t0[k + 1] - 0.01));
    }
    const words = lyric.map(([w, l], k) => ({ w, start: round2(t0[k]), end: round2(Math.max(t1[k], t0[k] + 0.1)), line: l, anchored: anchored.has(k), timingMethod: anchored.has(k) ? 'asr-timestamp' : 'interpolated-estimate' }));
    return { words, matched, total: B.length, fuzzy: true };
  }

  // v27 (WhisperX VAD lesson): words Whisper missed must not be spread
  // across instrumental/silent gaps. Redistribute each unanchored run over
  // voice-active time only, between its anchored neighbours. PCM and word
  // times share a clock. No clear activity pattern -> words unchanged.
  function redistributeInactive(pcm, sampleRate, words) {
    const out = words.map((w) => Object.assign({}, w));
    if (!pcm || !pcm.length || !out.length || !(sampleRate > 0)) return out;
    if (!out.some((w) => w.anchored) || !out.some((w) => !w.anchored)) return out;
    const hop = Math.max(1, Math.round(sampleRate * 0.02));
    const n = Math.max(2, Math.ceil(pcm.length / hop));
    const env = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0; const a = i * hop, b = Math.min(pcm.length, a + hop);
      for (let j = a; j < b; j++) s += pcm[j] * pcm[j];
      env[i] = Math.sqrt(s / Math.max(1, b - a));
    }
    const sorted = [...env].sort((x, y) => x - y);
    const floor = sorted[Math.floor(n * 0.2)] || 0, peak = sorted[Math.floor(n * 0.95)] || 0;
    if (peak <= floor * 1.5 + 1e-6) return out; // flat audio: no VAD signal
    const thr = floor + (peak - floor) * 0.25;
    const activeAt = (t) => env[Math.max(0, Math.min(n - 1, Math.floor(t * sampleRate / hop)))] > thr;
    let i = 0;
    while (i < out.length) {
      if (out[i].anchored) { i++; continue; }
      let j = i; while (j < out.length && !out[j].anchored) j++;
      const lo = i > 0 ? out[i - 1].end : Math.max(0, out[i].start - 0.5);
      const hi = j < out.length ? out[j].start : out[j - 1].end + 0.5;
      if (hi - lo > 0.8) {
        // cumulative active time inside [lo,hi]; map words through it
        const steps = Math.max(2, Math.floor((hi - lo) / 0.02));
        const cum = new Float64Array(steps + 1);
        for (let sIdx = 0; sIdx < steps; sIdx++) cum[sIdx + 1] = cum[sIdx] + (activeAt(lo + (sIdx + 0.5) * (hi - lo) / steps) ? 1 : 0);
        const totalActive = cum[steps];
        if (totalActive > steps * 0.05 && totalActive < steps * 0.95) {
          const inv = (frac) => {
            const target = frac * totalActive;
            let a2 = 0, b2 = steps;
            while (a2 < b2) { const m = (a2 + b2) >> 1; if (cum[m] < target) a2 = m + 1; else b2 = m; }
            return lo + (a2 / steps) * (hi - lo);
          };
          const cnt = j - i;
          for (let k = i; k < j; k++) {
            const s = inv((k - i) / cnt), e = inv((k - i + 1) / cnt);
            out[k].start = round2(s);
            out[k].end = round2(Math.max(s + 0.08, e - 0.02));
          }
        }
      }
      i = j;
    }
    return out;
  }

  // Snap word starts to nearby energy onsets (10 ms hop). Whisper word stamps are often 100-200 ms
  // late/early; if there is no clear onset the original timestamp is kept. PCM and times share a clock.
  function refineWordTimings(pcm, sampleRate, words, opts) {
    const out = words.map((w) => Object.assign({}, w));
    if (!pcm || !pcm.length || !out.length || !(sampleRate > 0)) return out;
    const maxShift = opts && opts.maxShift != null ? opts.maxShift : 0.16;
    const hop = Math.max(1, Math.round(sampleRate * 0.01));
    const frame = Math.max(hop, Math.round(sampleRate * 0.032));
    const n = Math.max(2, Math.ceil(pcm.length / hop));
    const env = new Float32Array(n);
    let hp = 0, prev = 0, maxEnv = 0;
    for (let i = 0; i < n; i++) {
      const a = i * hop, b = Math.min(pcm.length, a + frame);
      let s = 0;
      for (let j = a; j < b; j++) { const x = pcm[j]; hp = x - prev + 0.995 * hp; prev = x; s += hp * hp; }
      env[i] = Math.sqrt(s / Math.max(1, b - a));
      if (env[i] > maxEnv) maxEnv = env[i];
    }
    if (maxEnv <= 1e-7) return out;
    const od = new Float32Array(n);
    for (let i = 1; i < n; i++) od[i] = Math.max(0, env[i] - env[i - 1]);
    const os = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = od[i > 0 ? i - 1 : 0], b = od[i], c = od[i + 1 < n ? i + 1 : i];
      os[i] = (a + 2 * b + c) / 4 / maxEnv;
    }
    const dur = pcm.length / sampleRate;
    out.forEach((w, k) => {
      // v78: sirf line ke pehle word ko onset-snap karo. Har word ko drum
      // beat par snap karna vocal timing ko peeche dhakel deta tha
      // (song fast, video slow). Beech ke words interpolation par rahenge.
      if (k > 0 && w.line != null && out[k - 1].line === w.line) return;
      const s = Number(w.start);
      if (!isFinite(s)) return;
      const lo = Math.max(0, Math.floor((s - maxShift) * sampleRate / hop));
      const hi = Math.min(n - 1, Math.ceil((s + maxShift) * sampleRate / hop));
      if (hi <= lo) return;
      let mean = 0;
      for (let i = lo; i <= hi; i++) mean += os[i];
      mean /= hi - lo + 1;
      let vr = 0;
      for (let i = lo; i <= hi; i++) { const d = os[i] - mean; vr += d * d; }
      const sd = Math.sqrt(vr / (hi - lo + 1));
      let best = -1, bestScore = 0;
      for (let i = lo; i <= hi; i++) {
        const dt = i * hop / sampleRate - s;
        const v = os[i] * Math.exp(-(dt * dt) / (2 * 0.09 * 0.09));
        if (v > bestScore) { bestScore = v; best = i; }
      }
      if (best < 0 || os[best] < 0.05) return;
      if (os[best] < mean + 1.3 * sd) return;            // v78 clear onset hi snap karega
      const ns = best * hop / sampleRate;
      if (Math.abs(ns - s) > maxShift) return;
      w.start = Math.max(0, Math.min(dur, ns));
      if (Math.abs(ns - s) > 0.005) w.timingMethod = (w.timingMethod || 'unknown') + '+onset-refined';
    });
    let prevStart = -1;
    for (const w of out) {
      if (!(w.start >= prevStart + 0.02)) w.start = prevStart + 0.02;
      prevStart = w.start;
    }
    for (let k = 0; k < out.length; k++) {
      const next = k + 1 < out.length ? out[k + 1].start : Infinity;
      const od0 = Number(words[k].end) - Number(words[k].start);
      const origDur = isFinite(od0) && od0 > 0 ? od0 : 0.3;
      let e = out[k].start + Math.max(0.1, Math.min(1.5, origDur));
      if (next > out[k].start + 0.1) e = Math.min(e, next);
      out[k].start = round2(out[k].start); out[k].end = round2(e);
    }
    return out;
  }

  // Decode window for Auto timing. The worker cuts this audio into 15 s slices, so padding
  // here only adds a little context at the clip edges; it stays inside Transformers.js's
  // 30 s encoder chunk for short clips.
  function asrWindow(start, len, songDur) {
    len = Math.max(0.25, +len || 0);
    const cap = len <= 30 ? 30 : 30 + Math.ceil((len - 30) / 20) * 20;
    const pad = Math.min(0.5, Math.max(0, (cap - len) / 2 - 1e-3));
    const a = Math.max(0, start - pad);
    const b = Math.min(songDur == null ? Infinity : songDur, start + len + pad);
    return { start: a, end: b, len: Math.max(0.25, b - a), pad };
  }

  // Attach a per-character typing schedule to each chunk (`ct`). The renderer uses it so every
  // character of a word lands inside that word's real audio window instead of spreading characters
  // linearly across a whole phrase. `words` must be in project time (clip start already removed).
  function attachTypingSchedule(project, words, beats) {
    if (!project || !project.lines || !words || !words.length) return project;
    for (const line of project.lines) {
      if (line.blank || !line.chunks) continue;
      for (const c of line.chunks) {
        if (c.w == null || !c.text) continue;
        const r = Array.isArray(c.w) ? c.w : [c.w, c.w];
        const a = r[0], b = r[1];
        if (!(a >= 0 && b < words.length && b >= a)) continue;
        const want = b - a + 1;
        let toks = null;
        // quoted phrases are space separated; identifier chunks join words with dots
        for (const rx of [/\S+/g, /[^\s._]+/g, /[A-Za-z0-9]+/g]) { // v78 snake_case words ke bhi per-word deadline
          const t = []; let m;
          while ((m = rx.exec(c.text))) t.push({ s: m.index, e: m.index + m[0].length });
          if (t.length === want) { toks = t; break; }
        }
        if (!toks) continue;                          // unexpected token layout: keep linear typing
        const times = new Array(c.text.length).fill(null);
        let ok = true;
        for (let k = 0; k < toks.length; k++) {
          const w = words[a + k], tok = toks[k];
          if (!w || !isFinite(w.start) || !isFinite(w.end)) { ok = false; break; }
          const len = tok.e - tok.s, d = Math.max(0.05, w.end - w.start);
          // v80 burst: pura word sung time +0.15s ke andar visible.
          // v101: asal audio beat word start ke 80ms ke andar aage ho
          // toh typing burst wahi se shuru (lyric timestamp nahi
          // badla, word phir bhi usi window me pura visible).
          let burstStart = w.start;
          if (beats && beats.length) {
            for (const bt of beats) {
              if (bt >= w.start && bt <= w.start + 0.08 && bt < w.end) { burstStart = bt; break; }
              if (bt > w.start + 0.08) break;
            }
          }
          const burst = Math.min(Math.max(0.04, w.end - burstStart),
            Math.max(0.08, Math.min(0.15, d * 0.5)));
          for (let j = 0; j < len; j++) times[tok.s + j] = burstStart + burst * j / Math.max(1, len);
        }
        if (!ok) continue;
        // spaces/punctuation between words appear together with the next word
        let next = null;
        for (let j = times.length - 1; j >= 0; j--) {
          if (times[j] == null) { if (next != null) times[j] = next; }
          else next = times[j];
        }
        let first = null;
        for (let j = 0; j < times.length; j++) if (times[j] != null) { first = times[j]; break; }
        if (first == null) continue;
        for (let j = 0; j < times.length; j++) { if (times[j] == null) times[j] = first; else break; }
        const lo = c.t0 == null ? 0 : c.t0, hi = c.t1 == null ? Infinity : c.t1;
        let last = lo;
        for (let j = 0; j < times.length; j++) {
          let v = times[j];
          if (v < lo) v = lo;
          if (v > hi) v = hi;
          if (v < last) v = last;
          times[j] = Math.round(v * 1000) / 1000;
          last = times[j];
        }
        c.ct = times;
      }
    }
    return project;
  }

  // v89 lyric delay (v94 me hata diya, history): Abhishek sequence 2026-12-18 — 21:14 lyrics ~1s
  // late, 21:19 "ab ek sec aage hogaya", 21:23 "ab bhi 1 sec speed hi
  // hai". Latest sach: lyrics ~1s AHEAD. Export chain audit: frames
  // render(n/fps) timestamp n/fps, prepareAudio src.start(0,start,dur),
  // AudioData timestamp off/48000, mux stts 1024/48000 — audio/frame
  // dono clip t=0 se, koi 1s start offset nahi (AAC priming sirf
  // ~0.021s). Preview heard-clock (getOutputTimestamp) bhi sahi hai.
  // Matlab schedule/source timestamps hi gaane se aage hain.
  // v88 me lead +0.3 tha (typing sung-0.3, word visible sung-0.15) aur
  // phir bhi ~1s aage laga => poora schedule v88 se +1.0s peeche:
  // LYRIC_LEAD = 0.3 - 1.0 = -0.7, yani LYRIC_DELAY 0.7s (typing
  // sung+0.7 par shuru, pura word sung+0.85 tak — observed aage-pan
  // cancel karke visible sung ke paas). Backend-only constant,
  // frontend option nahi. Preview+export ek hi project schedule.
  // Clamp: start>=0, monotonic min 0.03s gap, tail clip ke andar
  // (last words duration se bahar nahi, end<=clipLen).
  const LYRIC_LEAD = 0; // v94: fixed global delay hata diya — per-track calibration (music-sync.js)
  const LYRIC_DELAY = -LYRIC_LEAD;
  function applyLyricLead(words, clipLen, lead) {
    const raw = lead == null ? LYRIC_LEAD : +lead;
    const L = isFinite(raw) ? Math.max(-15, Math.min(15, raw)) : 0; // v94 per-track offset range
    if (!words || !words.length || !L) return (words || []).map((w) => ({ ...w }));
    let prevStart = -0.03;
    return words.map((w) => {
      const dur = Math.max(0.05, (w.end || w.start) - w.start);
      let start = Math.max(0, w.start - L);
      if (start < prevStart + 0.03) start = prevStart + 0.03;
      // clip ke andar hi: last words duration se bahar nahi dhakelna
      if (clipLen > 0) start = Math.min(start, Math.max(0, clipLen - 0.05));
      if (start < prevStart + 0.03 && clipLen > 0) start = Math.max(0, Math.min(prevStart + 0.03, clipLen - 0.05));
      prevStart = start;
      let end = Math.max(start + 0.05, w.end - L);
      if (clipLen > 0) end = Math.min(end, clipLen);
      if (end <= start) end = Math.min(clipLen > 0 ? clipLen : start + dur, start + Math.min(dur, 0.3));
      return { ...w, start: Math.round(start * 1000) / 1000, end: Math.round(end * 1000) / 1000 };
    });
  }

  // ------------------------------------------------------------------ timing helpers for the app (no ASR)
  // Break a long lyric line into short phrases (<= ~5 words) so each code line stays readable:
  // 1) after punctuation  2) before a Capital that starts a new phrase  3) evenly as a last resort.
  const IWORD = /^I(['\u2019](m|ll|ve|d))?$/;
  function splitPhrases(ws, maxW) {
    maxW = maxW || 5;
    if (ws.length <= maxW + 1) return [ws];
    const segs = []; let cur = [];
    ws.forEach((w, i) => { cur.push(w); if (/[,;:.!?\u2026\u2014\u2013]$/.test(w) && i < ws.length - 1) { segs.push(cur); cur = []; } });
    if (cur.length) segs.push(cur);
    const isCap = (w) => { const c = w.replace(/^[^\p{L}]+/u, ''); return /^\p{Lu}/u.test(c) && !IWORD.test(c.replace(/[^\p{L}'\u2019]+$/u, '')); };
    const out = [];
    for (const seg of segs) {
      if (seg.length <= maxW + 1) { out.push(seg); continue; }
      const caps = seg.slice(1).filter(isCap).length;
      let parts = [seg];
      if (caps && caps / seg.length < 0.5) {
        parts = []; let c = [];
        seg.forEach((w, i) => { if (i > 0 && isCap(w) && c.length >= 2) { parts.push(c); c = []; } c.push(w); });
        if (c.length) parts.push(c);
      }
      for (const p of parts) {
        if (p.length <= maxW + 1) { out.push(p); continue; }
        const k = Math.ceil(p.length / maxW), base = Math.floor(p.length / k), extra = p.length % k; let i = 0;
        for (let j = 0; j < k; j++) { const n = base + (j < extra ? 1 : 0); out.push(p.slice(i, i + n)); i += n; }
      }
    }
    for (let i = 0; i < out.length; i++) {             // merge one-word crumbs into a neighbour
      if (out[i].length === 1 && out.length > 1) {
        if (i + 1 < out.length && out[i + 1].length + 1 <= maxW + 1) { out[i + 1] = out[i].concat(out[i + 1]); out.splice(i, 1); i--; }
        else if (i > 0 && out[i - 1].length + 1 <= maxW + 1) { out[i - 1] = out[i - 1].concat(out[i]); out.splice(i, 1); i--; }
      }
    }
    return out;
  }
  function linesOf(text, split) {
    const out = []; for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim(); if (!line || /^\[.*\]$/.test(line)) continue;
      const ws = line.split(/\s+/).filter((w) => normW(w)); if (!ws.length) continue;
      if (split) for (const p of splitPhrases(ws)) out.push(p); else out.push(ws);
    } return out;
  }
  // words get proportional slices of [start, end] (weighted by letters)
  function spreadWords(ws, lineNo, start, end, into, timingMethod) {
    const wt = ws.map((w) => w.length + 1), tot = wt.reduce((a, b) => a + b, 0);
    let cur = start;
    ws.forEach((w, k) => {
      const d = (end - start) * wt[k] / tot;
      into.push({ w, start: round2(cur), end: round2(Math.max(cur + d - 0.03, cur + 0.1)), line: lineNo, timingMethod: timingMethod || 'interpolated-estimate' });
      cur += d;
    });
  }
  // taps[i] = start second (relative to the clip start) of lyric line i. Missing taps => line is skipped.
  function wordsFromTaps(lines, taps, clipDur) {
    const out = [];
    lines.forEach((ws, i) => {
      if (taps[i] == null) return;
      const nextTap = taps.slice(i + 1).find((t) => t != null);
      const natural = taps[i] + ws.length * 0.5;
      let end = nextTap != null ? Math.min(nextTap - 0.08, natural) : Math.min(clipDur - 0.2, natural);
      if (end < taps[i] + 0.3) end = taps[i] + 0.3;
      spreadWords(ws, i, taps[i], end, out, 'manual-line-interpolated');
    });
    return out;
  }
  function wordsEven(lines, clipDur, lead) {
    lead = lead == null ? 1.5 : lead;
    const tail = 3.2, avail = Math.max(2, clipDur - lead - tail);
    const wts = lines.map((ws) => ws.reduce((a, w) => a + w.length + 1, 0)), tot = wts.reduce((a, b) => a + b, 0);
    const out = []; let cur = lead;
    lines.forEach((ws, i) => {
      const d = avail * wts[i] / tot;
      spreadWords(ws, i, cur, cur + d * 0.92, out, 'interpolated-estimate');
      cur += d;
    });
    return out;
  }

  // v40: plain (untimed) lyrics for a SELECTED clip must come from that
  // part of the song, not from line 1. Estimate each line's span in the
  // full song (char-weighted), keep only lines overlapping
  // [clipStart, clipStart+clipLen], then even-time just those.
  function wordsEvenClip(lines, clipStart, clipLen, songDur) {
    if (!lines || !lines.length) return [];
    clipStart = Math.max(0, +clipStart || 0); clipLen = Math.max(1, +clipLen || 30);
    if (!(songDur > clipLen) || (clipStart <= 0 && clipLen >= songDur)) return wordsEven(lines, clipLen);
    const wts = lines.map((ws) => ws.reduce((a, w) => a + w.length + 1, 0));
    const tot = wts.reduce((a, b) => a + b, 0) || 1;
    const clipEnd = clipStart + clipLen;
    let cur = 0; const sel = []; let nearest = null, nearestDist = Infinity;
    lines.forEach((ws, i) => {
      const a = cur / tot * songDur; cur += wts[i];
      const b = cur / tot * songDur;
      if (b > clipStart && a < clipEnd) sel.push(ws);
      const d = Math.abs((a + b) / 2 - (clipStart + clipEnd) / 2);
      if (d < nearestDist) { nearestDist = d; nearest = ws; }
    });
    return wordsEven(sel.length ? sel : [nearest], clipLen);
  }
  // v40: Whisper alignment returns ALL lyric words; unmatched words before
  // the first anchored (actually heard) word get squeezed at t=0, which
  // put the song's opening lines inside a mid-song clip. Keep only the
  // heard region: first..last anchored word (unanchored between them stay).
  function clipAlignedWords(words) {
    if (!words || !words.length) return [];
    let a = -1, b = -1;
    words.forEach((w, i) => { if (w.anchored) { if (a < 0) a = i; b = i; } });
    if (a < 0) return [];
    const line0 = words[a].line || 0;
    return words.slice(a, b + 1).map((w) => Object.assign({}, w, { line: (w.line || 0) - line0 }));
  }

  // ------------------------------------------------------------------ one call for the app
  // words: [{w,start,end,line}] in SONG time (clip start already added), returns project JSON for LCV.create
  function makeProject(opts) {
    const { words, presets, preset, start, dur, title, width, height, fps, codeStyle } = opts;
    const story = draftStory(words, { presets, preset, start, dur, title: title || 'song', audio: 'song.mp3', seed: 7, codeStyle });
    if (width && height) story.size = { width, height, fps: fps || 30 };
    const built = buildProject(story, words, presets);
    return { story, project: built.project, warnings: built.warnings };
  }

  return { resolvePreset, draftStory, buildProject, alignLyrics, alignLyricsFuzzy, refineWordTimings, redistributeInactive, phoneticNorm, asrWindow, attachTypingSchedule, matchingBlocks, parseLyrics, linesOf, splitPhrases, wordsFromTaps, wordsEven, wordsEvenClip, clipAlignedWords, applyLyricLead, LYRIC_LEAD, LYRIC_DELAY, makeProject, PyRandom, md5hex, round2 };
});
