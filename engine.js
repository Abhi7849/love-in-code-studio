/*
 * lyric-code-video engine v2
 * Deterministic frame renderer: renderFrame(t) draws "lyrics typed as code" in a themed editor/terminal.
 * Pure function of time -> works inside Remotion (useCurrentFrame) and in the Playwright renderer.
 *
 * Usage:  const lcv = LCV.create(project, rootElement);  lcv.renderFrame(seconds);
 * `project.presetDef` is the resolved preset (see presets.json); build_project.py embeds it.
 * Layouts: ide | window | term | vim | bare.   See references/presets.md.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LCV = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const rand = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise1 = (t, seed) => {
    const i = Math.floor(t), f = t - i;
    return lerp(rand(i + seed * 57) * 2 - 1, rand(i + 1 + seed * 57) * 2 - 1, smooth(f));
  };
  const accentGlow = (C) => (C && C.hl && C.hl !== 'transparent' ? C.hl : '#ff5fa2');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const merge = (a, b) => {
    const o = Object.assign({}, a);
    for (const k in b || {}) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object') ? merge(a[k], b[k]) : b[k];
    return o;
  };

  const FONT = "'JetBrains Mono','Fira Code','DejaVu Sans Mono','Liberation Mono','Consolas','Menlo',monospace";
  const KW = new Set(['async', 'function', 'return', 'await', 'const', 'let', 'var', 'new', 'if', 'else', 'this', 'true', 'false', 'null', 'exit', 'def', 'for', 'in', 'not', 'and', 'or', 'True', 'False', 'None', 'int', 'char', 'void', 'float', 'double', 'struct', 'sizeof', 'printf', 'puts', 'fprintf', 'include', 'public', 'static', 'class', 'String', 'System', 'cout', 'endl', 'std', 'print']);
  const TOK = /(\/\/.*|#\s*include\s*<[^>]*>)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}])|(\s+)|([\s\S])/g;
  // shell flavour: # comments and --flags
  const TOK_SH = /(#.*)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|(--?[A-Za-z][\w-]*|[A-Za-z_$.\/~][\w$.\/~-]*)|([{}])|(\s+)|([\s\S])/g;

  const TOK_PY = /(#.*)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|\`[^\`]*\`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}])|(\s+)|([\s\S])/g;
  // class name per character of `text`
  function tokenize(text, shell, python) {
    const out = new Array(text.length).fill('pun');
    let m, first = true;
    const RX = python ? TOK_PY : shell ? TOK_SH : TOK;
    RX.lastIndex = 0;
    while ((m = RX.exec(text))) {
      const s = m.index, e = s + m[0].length;
      let c;
      if (m[1]) c = 'com';
      else if (m[2]) c = 'str';
      else if (m[3]) c = 'num';
      else if (m[4]) {
        let p = s - 1; while (p >= 0 && text[p] === ' ') p--;
        if (p >= 0 && text[p] === '.') c = 'prop';
        else if (shell) c = first ? 'head' : (m[4][0] === '-' ? 'prop' : 'var');
        else if (KW.has(m[4])) c = 'kw';
        else if (first) c = 'head';
        else c = 'var';
      } else if (m[5]) c = 'brace';
      else if (m[6]) c = 'ws';
      else c = '()[]{}'.includes(m[0]) ? 'brace' : ':,.='.includes(m[0]) ? 'kw' : 'pun';
      if (!m[6]) first = false;
      for (let i = s; i < e; i++) out[i] = c;
    }
    return out;
  }

  function typedPrefix(line, t) {
    let text = '';
    const segs = [];
    for (const c of line.chunks) {
      const n = c.text.length;
      let k;
      if (t >= c.t1) k = n;
      else if (c.ct && c.ct.length === n && t >= c.ct[0] - 1e-6) { // v77 float t0 se pehla char gayab nahi
        // per-character schedule from the web app: follows the sung word timings
        let lo = 0, hi = n;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (c.ct[mid] <= t + 1e-6) lo = mid + 1; else hi = mid; } // float rounding se pehla char gayab nahi
        k = lo;
      } else if (t < c.t0) k = 0; // v54 pehla char exact audio pal par
      else k = Math.floor(n * (t - c.t0) / Math.max(1e-6, c.t1 - c.t0) + 1e-4);
      if (k > 0) segs.push({ s: text.length, e: text.length + k, c, done: k === n });
      text += c.text.slice(0, k);
      if (k < n) break;
    }
    let frac = text.length, off = 0;
    for (const c of line.chunks) {
      if (t > c.t0 && t < c.t1) {
        if (c.ct && c.ct.length === c.text.length) {
          let k = 0; while (k < c.ct.length && c.ct[k] <= t) k++;
          const prev = k ? c.ct[k - 1] : c.t0, next = k < c.ct.length ? c.ct[k] : c.t1;
          frac = off + k + clamp((t - prev) / Math.max(1e-6, next - prev), 0, 1);
        } else frac = off + Math.min(c.text.length, c.text.length * (t - c.t0) / Math.max(1e-6, c.t1 - c.t0));
        break;
      }
      off += c.text.length;
    }
    return { text, segs, complete: text.length === line.len, frac };
  }

  // v78 EDITING + EFFECT-ADDING SKILL (backend, frontend invisible):
  // pura effect system ek registry me — har effect kab lagega, kis flag se,
  // aur self-check rule. Gaana chunte hi mood/beat/section ke hisaab se
  // backend khud sahi combo lagata hai; user ko kuch select nahi karna.
  const EFFECT_SKILL = [
    { id: 'karaoke',     name: 'Karaoke Glow Sweep',   flag: 'karaoke',   rule: 'active word glow left->right, ghost read-ahead dim; writing crisp' },
    { id: 'edgeBars',    name: 'Edge Spectrum',        flag: 'edgeBars',  rule: 'panel bottom edge bars, pure t, text ke upar kabhi nahi, height <=2.6% frame' },
    { id: 'loopEnding',  name: 'Seamless Loop Ending', flag: null,        rule: 'aakhri 0.6s camera opening framing, text opacity kabhi kam nahi' },
    { id: 'beatRing',    name: 'Beat Rings',           flag: 'beatRing',  rule: 'beat par halka gola writing ke peeche' },
    { id: 'aurora',      name: 'Aurora Light',         flag: 'aurora',    rule: 'mood colour blobs + parallax, opacity cap' },
    { id: 'sweep',       name: 'Light Leak Sweep',     flag: 'sweep',     rule: 'har ~5.5s halki sweep, writing dhake nahi' },
    { id: 'sparks',      name: 'Sparks/Particles',     flag: 'sparks',    rule: 'balanced count preset se, bubble emoji isse alag hai (default Off)' },
    { id: 'grade',       name: 'Mood Film Grade',      flag: 'gradeTint', rule: 'soft-light tint mood colour, text contrast bana rahe' },
    { id: 'grain',       name: 'Film Grain',           flag: 'grainAmt',  rule: 'halka grain, readability cap ke andar' },
    { id: 'beatFlash',   name: 'Beat Flash',           flag: null,        rule: 'beat par max 0.13 opacity flash' },
    { id: 'camera',      name: 'Camera Push/Pan/Tilt', flag: null,        rule: 'fast gaana tez camera, slow gaana slow zoom; panel frame se bahar nahi' },
    { id: 'dof',         name: 'Depth Blur',           flag: 'dofPx',     rule: 'purani lines halki blur, gayab kabhi nahi (opacity >=0.66)' },
    { id: 'trendSuggest',name: 'Auto Trend Suggestion',flag: null,        rule: 'app backend mood se trending style suggest kare, manual jeetega' },
  ];
  // Auto effect selection: preset fx flags + song energy (fast/beat density)
  function effectPlan(fx, ctx) {
    fx = fx || {}; ctx = ctx || {};
    const plan = {};
    for (const e of EFFECT_SKILL) {
      if (e.flag == null) plan[e.id] = true;                       // hamesha-on backend effects
      else if (e.id === 'karaoke') plan[e.id] = fx.karaoke !== 0; // default on
      else if (e.id === 'edgeBars') plan[e.id] = (fx.edgeBars != null ? fx.edgeBars : 0.7) > 0;
      else if (e.id === 'sparks') plan[e.id] = (fx.sparks == null ? 28 : fx.sparks) > 0;
      else plan[e.id] = !!fx[e.flag];
    }
    plan.fastSong = !!ctx.fastSong;
    plan.cameraTau = ctx.fastSong ? 0.16 : 0.9; // fast gaana = tez camera, video peeche nahi
    return plan;
  }
  // Self-check: effect combo writing/sync ko bigaad toh nahi raha
  function effectSelfCheck(fx, plan) {
    const warn = [];
    if (fx && fx.edgeBars > 1) warn.push('edgeBars strength zyada');
    if (fx && fx.grainAmt > 0.09) warn.push('grain zyada, writing dhakegi');
    if (fx && fx.dofFade > 0.3) warn.push('dofFade zyada, purani writing gayab hogi');
    if (plan && !plan.karaoke) warn.push('karaoke band hai (trend effect off)');
    return warn;
  }
  // v78 pure helpers (export-safe, testable)
  const loopBlend = (t, dur) => smooth((t - (dur - 0.6)) / 0.6);
  const edgeBarH = (t, i, beat) => clamp(0.18 + 0.82 * beat * (0.55 + 0.45 * Math.sin(t * 7 + i * 1.7)) + 0.12 * Math.sin(t * 3.1 + i * 0.9), 0.06, 1);
  function codeHTML(text, segs, shell, python, singer, kara) {
    if (!text) return '';
    const cls = tokenize(text, shell, python);
    const err = new Array(text.length).fill(false);
    const hl = new Array(text.length).fill(false);
    const duet = new Array(text.length).fill(-1); // v58 duet: lyric words singer colour me
    for (const sg of segs) {
      if (singer != null && sg.c.w != null) for (let i = sg.s; i < sg.e; i++) duet[i] = singer;
      if (!sg.done) continue;
      for (let i = sg.s; i < sg.e; i++) { if (sg.c.err) err[i] = true; if (sg.c.hl) hl[i] = true; }
    }
    const kst = new Array(text.length).fill(0); // v78 karaoke: 1=sung glow sweep, 2=active word baaki
    if (kara && kara.e > kara.s) {
      const cut = kara.s + Math.round((kara.e - kara.s) * clamp(kara.frac, 0, 1));
      for (let q = kara.s; q < Math.min(text.length, kara.e); q++) kst[q] = q < cut ? 1 : 2;
    }
    let html = '', i = 0;
    while (i < text.length) {
      let j = i; while (j < text.length && hl[j] === hl[i]) j++;
      let inner = '', a = i;
      while (a < j) {
        let b = a; while (b < j && cls[b] === cls[a] && err[b] === err[a] && duet[b] === duet[a] && kst[b] === kst[a]) b++;
        inner += `<span class="c-${cls[a]}${err[a] ? ' e' : ''}${duet[a] >= 0 ? ' d' + duet[a] : ''}${kst[a] === 1 ? ' kact' : kst[a] === 2 ? ' knext' : ''}">${esc(text.slice(a, b))}</span>`;
        a = b;
      }
      html += hl[i] ? `<span class="hlbox">${inner}</span>` : inner;
      i = j;
    }
    return html;
  }

  function bugSVG(ph, accent) {
    const legs = [];
    for (let i = 0; i < 3; i++) {
      const y = 62 + i * 26, w = Math.sin(ph * 9 + i * 2.1) * 10;
      legs.push(`<path d="M50 ${y} L${14 - w} ${y - 12 + w}" /><path d="M70 ${y} L${106 + w} ${y - 12 - w}" />`);
    }
    const a = Math.sin(ph * 7) * 6;
    return `<svg viewBox="0 0 120 170" width="100%" height="100%"><g stroke="#e8e8ee" stroke-width="3.5" stroke-linecap="round" fill="none">${legs.join('')}
      <path d="M54 30 Q${40 + a} 8 ${34 + a} -2" /><path d="M66 30 Q${80 - a} 8 ${86 - a} -2" /></g>
      <ellipse cx="60" cy="100" rx="30" ry="52" fill="#f1eef2" stroke="${accent}" stroke-width="3"/>
      <path d="M60 50 V150" stroke="${accent}" stroke-width="2.5"/>
      <g fill="${accent}">${[[44, 76], [76, 76], [42, 102], [78, 102], [46, 128], [74, 128], [52, 62], [68, 62]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('')}</g>
      <circle cx="60" cy="42" r="14" fill="#2a2a32" stroke="#e8e8ee" stroke-width="2.5"/></svg>`;
  }

  function create(P, rootEl) {
    if (!P.presetDef) throw new Error('project.presetDef is missing: build project.json with scripts/build_project.py');
    const W = P.width, H = P.height, K = W / 1080;
    const S = merge(P.presetDef, P.style || {});
    const C = S.colors, U = S.ui, FX = S.fx, CAM = S.cam, LAY = S.layout;
    const desktop = !!P.desktop;
    const isTerm = !desktop && LAY === 'term', isVim = !desktop && LAY === 'vim', isWin = !desktop && LAY === 'window', isIde = desktop || LAY === 'ide', isBare = !desktop && LAY === 'bare';
    const shell = S.family === 'term';
    const python = P.codeStyle === 'python' || /\.py$/.test(P.file || ''); // v67 love_me_not.py syntax colours
    const cMode = P.codeStyle === 'c' || /\.c$/.test(P.file || '');
    const slowMo = !!P.slowMo;
    const langName = ({ c: 'C', cpp: 'C++', python: 'Python', javascript: 'JavaScript', java: 'Java' }[P.codeStyle]) || 'Python';
    const showNums = S.chrome ? S.chrome.lineNumbers !== false : !isTerm;
    const wrap = P.wrapper || null;
    const FS = S.font.size, LH = S.font.lineH;

    // ---- normalise lines
    let singerCount = 0;
    const lines = P.lines.map((l) => {
      const chunks = l.blank ? [] : l.chunks;
      const singer = P.duet && !l.blank ? (singerCount++ % 2) : null; // v58 alternate lines = singer 1/2
      const len = chunks.reduce((a, c) => a + c.text.length, 0);
      return {
        blank: !!l.blank, chunks, len, indent: l.indent == null ? (l.blank ? 0 : (isTerm ? 0 : 1)) : l.indent,
        error: l.error || null, out: l.out || null, outErr: !!l.outErr, singer,
        ts: l.blank ? l.t : chunks[0].t0,
        // v73 writing gayab fix: line tabhi active hogi jab uska pehla
        // character type hone wala ho — usse pehle purani line hi band
        // par rahegi, khaali purple band + akela cursor nahi dikhega.
        firstT: l.blank ? l.t : (chunks[0].ct && chunks[0].ct.length ? chunks[0].ct[0] : chunks[0].t0), // pehle chunk ka pehla char hi
        te: l.blank ? l.t : chunks[chunks.length - 1].t1
      };
    });
    const intro = P.intro || { t0: 0.2, t1: Math.max(0.6, (lines[0] ? lines[0].ts : 1.5) - 0.2) };
    // v63 C program wrapper: header/tail bhi alag-alag lines par
    // (#include / blank / int main(void) { ... return 0; / })
    const wrapLine = (x, t0, t1) => {
      const text = typeof x === 'string' ? x : (x && x.text) || '';
      const indent = (x && x.indent) || 0;
      return { chunks: text ? [{ text, t0, t1 }] : [], len: text.length, indent, blank: !text, ts: 0, te: t1 };
    };
    const headLines = wrap ? (wrap.headLines || [wrap.head || '']).map((x) => wrapLine(x, intro.t0, intro.t1)) : [];
    const tailLines = wrap ? (wrap.tailLines || (wrap.tail ? [wrap.tail] : [])).map((x) => wrapLine(x, -1, -0.5)) : [];
    const headLine = headLines[headLines.length - 1] || null;
    const OUT_DELAY = 0.12, OUT_SPEED = 0.012; // v34 output typing bhi tez

    // ---- DOM + metrics
    rootEl.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'lcv';
    rootEl.appendChild(stage);
    const probe = document.createElement('span');
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${FS}px ${FONT}`;
    probe.textContent = 'M'.repeat(50);
    stage.appendChild(probe);
    let cw = probe.getBoundingClientRect().width / 50;
    if (!(cw > 1)) cw = FS * 0.6;
    stage.removeChild(probe);

    const GUT = 120;
    const X0 = (showNums || isTerm) ? 170 : 150;
    const TOP = { ide: 210, window: 175, term: 165, vim: 120, bare: 140 }[LAY];
    const PAD = isWin ? 60 : 30;
    const radius = FX.panelRadius != null ? FX.panelRadius : { ide: 18, window: 36, term: 24, vim: 0, bare: 0 }[LAY];
    const showTermPanel = isIde && (!S.chrome || S.chrome.terminalPanel !== false);
    const nRows = headLines.length + tailLines.length + lines.length + lines.filter((l) => l.out).length;
    const longest = Math.max(...headLines.map((l) => l.len + l.indent * 4), ...tailLines.map((l) => l.len + l.indent * 4), ...lines.map((l) => Math.max(l.len + l.indent * 4, (l.out || '').length)), 10);
    const worldW = Math.max(1600, X0 + longest * cw + 260);
    const termH = showTermPanel ? 440 : 0;
    const termY = TOP + (nRows + 1) * LH + 50;
    const worldH = showTermPanel ? termY + termH + 60 : TOP + (nRows + 2) * LH + (isWin ? 50 : 0);
    const vig = FX.vignette || 0, vigRGB = FX.vignetteRGB || '0,0,0';

    const css = `
.lcv{position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;background:${S.bgCss || S.bg};font-family:${FONT};font-variant-ligatures:none}
.lcv *{box-sizing:border-box}
.lcv .fw,.lcv .pe,.lcv .cam{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
.lcv .pe{perspective:${Math.round(1500 * K)}px}
.lcv .cam{transform-origin:50% 50%}
.lcv .world{position:absolute;left:0;top:0;width:${worldW}px;height:${worldH}px;transform-origin:0 0;font-size:${FS}px;color:${C.text}}
.lcv .panel{position:absolute;left:${-PAD}px;top:${isWin ? -10 : 0}px;width:${worldW + PAD}px;height:${worldH + (isWin ? 10 : 0)}px;background:${S.panel};border-radius:${radius}px;${isIde || isTerm ? `border:2px solid ${U.panelBorder};` : ''}${isWin ? `border:2px solid ${U.panelBorder};box-shadow:0 60px 140px rgba(40,10,70,.55),0 12px 40px rgba(0,0,0,.35);` : ''}${isTerm && FX.glow ? `box-shadow:0 0 70px ${C.prompt}33;` : ''}overflow:hidden}
.lcv .row{position:absolute;left:0;width:${worldW}px;height:${LH}px;line-height:${LH}px;white-space:pre}
.lcv .ln{position:absolute;left:0;width:${GUT}px;text-align:right;color:${C.ln};font-size:${FS * 0.62}px}
.lcv .row.act .ln{color:${C.lnActive}}
.lcv.rel .row.act .ln{text-align:left;padding-left:34px;font-size:${FS * 0.7}px}
.lcv.term .ln{font-size:${FS}px;width:${GUT + 4}px;color:${C.prompt}}
.lcv .code{position:absolute;left:${X0}px}
.lcv .c-head{color:${C.head}}.lcv .c-var{color:${C.var}}.lcv .c-prop{color:${C.prop}}.lcv .c-kw{color:${C.kw};font-style:italic}
.lcv .c-str{color:${C.str}}.lcv .c-num{color:${C.num}}.lcv .c-com{color:${C.com};font-style:italic}
.lcv .d0{color:#ff9ecb}.lcv .d1{color:#6ee7ff}.lcv .row.duet0 .ln{color:#ff9ecb}.lcv .row.duet1 .ln{color:#6ee7ff}
.lcv .c-pun{color:${C.pun}}.lcv .c-brace{color:${C.brace}}.lcv .c-ws{color:${C.text}}.lcv .c-out{color:${C.out}}.lcv .c-oerr{color:${C.err}}
${FX.glow ? `.lcv .code span,.lcv .ln{text-shadow:0 0 ${Math.min(5,FX.glow)}px currentColor,0 0 ${Math.min(13,FX.glow*1.3)}px currentColor}` : ''}
.lcv .row.act .code span{text-shadow:0 0 6px currentColor,0 0 16px currentColor}
.lcv .band{box-shadow:0 0 18px rgba(170,120,255,.3),inset 0 0 14px rgba(255,255,255,.08)}
.lcv .aurora i{position:absolute;border-radius:50%;mix-blend-mode:screen;pointer-events:none}
.lcv .flash{mix-blend-mode:screen;pointer-events:none}
.lcv .shade{background:linear-gradient(to bottom,rgba(0,0,0,.26),transparent 16%,transparent 82%,rgba(0,0,0,.32));pointer-events:none}
.lcv .grain{mix-blend-mode:overlay;pointer-events:none}
.lcv .sweep{position:absolute;top:-20%;height:140%;mix-blend-mode:screen;pointer-events:none;background:linear-gradient(100deg,transparent,rgba(255,255,255,.07) 42%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.07) 58%,transparent)}
.lcv .spark{position:absolute;border-radius:50%;mix-blend-mode:screen;pointer-events:none}
.lcv .ring{position:absolute;border-radius:50%;border:3px solid #fff;mix-blend-mode:screen;pointer-events:none;opacity:0}
.lcv .kact{color:#fff!important;text-shadow:0 0 6px #fff,0 0 20px ${accentGlow(C)};background:linear-gradient(90deg,${accentGlow(C)}55,transparent);border-radius:6px}
.lcv .knext{filter:brightness(1.35)}
.lcv .ghost{opacity:.20}
.lcv .edge{position:absolute;left:0;width:${W}px;display:flex;align-items:flex-end;gap:${Math.max(2,Math.round(4*K))}px;padding:0 ${Math.round(14*K)}px;pointer-events:none;mix-blend-mode:screen}
.lcv .edge i{flex:1;border-radius:3px 3px 0 0;background:linear-gradient(to top,${accentGlow(C)},#ffffff)}
.lcv .grade{mix-blend-mode:soft-light;pointer-events:none}
.lcv .fadeblk{background:#000;pointer-events:none}
.lcv .e{text-decoration:underline wavy ${C.err};text-decoration-thickness:3px;text-underline-offset:9px}
.lcv .hlbox{background:${C.hl}33;box-shadow:0 0 0 3px ${C.hl};border-radius:4px;padding:0}
.lcv .band{position:absolute;left:${-PAD}px;width:${worldW + PAD}px;height:${LH}px;background:${C.band};border-top:1px solid ${C.bar}55;border-bottom:1px solid ${C.bar}55}
.lcv .bar{position:absolute;left:${-PAD}px;width:8px;height:${LH}px;background:${C.bar}}
.lcv .cursor{position:absolute;${S.cursor.type === 'block' ? `width:${cw}px;height:${LH * 0.74}px;background:${S.cursor.color};box-shadow:0 0 28px ${S.cursor.color}aa;mix-blend-mode:normal` : S.cursor.type === 'underline' ? `width:${cw}px;height:6px;background:${S.cursor.color}` : `width:5px;height:${LH * 0.78}px;background:${S.cursor.color};border-radius:2px;box-shadow:0 0 18px ${S.cursor.color}88`}}
.lcv .refl{position:absolute;left:0;width:${worldW}px;height:${LH}px;transform:scaleY(-1);opacity:.2;-webkit-mask-image:linear-gradient(to top,#000,transparent);mask-image:linear-gradient(to top,#000,transparent);filter:blur(1.5px)}
.lcv .pill{position:absolute;top:${LH * 0.2}px;height:${LH * 0.6}px;line-height:${LH * 0.6}px;padding:0 18px;border-radius:8px;background:${C.err}26;color:${C.err};border:2px solid ${C.err}77;font-size:${FS * 0.5}px;text-shadow:none}
.lcv .ac{position:absolute;width:580px;opacity:.94;background:${U.popupBg};border:2px solid ${U.popupBorder};border-radius:10px;font-size:${FS * 0.52}px;box-shadow:0 12px 30px rgba(0,0,0,.4);overflow:hidden}
.lcv .ac div{display:flex;justify-content:space-between;gap:30px;padding:8px 18px;color:${U.popupText}}
.lcv .ac .ft{display:flex;justify-content:space-between;padding:8px 24px;font-size:.72em;opacity:.55;border-top:1px solid ${U.popupBorder}}
.lcv .ac div.sel{background:${U.popupSelBg};color:${U.popupSelText}}.lcv .ac span{opacity:.55;font-size:.8em}
.lcv .chrome{position:absolute;left:${-PAD}px;top:0;width:${worldW + PAD}px;color:${U.chrome};font-size:${FS * 0.5}px}
.lcv .tabs{display:flex;height:84px;align-items:flex-end;border-bottom:2px solid ${U.border}}
.lcv .tab{padding:0 34px;height:84px;line-height:84px;border-right:2px solid ${U.border};color:${U.tabText}}
.lcv .tab.on{color:${U.tabOn};background:${U.tabOnBg};border-top:4px solid ${C.bar}}
.lcv .tab b{display:inline-block;background:${U.badge};color:#fff;font-size:.7em;padding:0 8px;line-height:1.5;border-radius:5px;margin-right:16px}
.lcv .crumb{height:64px;line-height:64px;padding-left:${X0 - 30}px;font-size:.9em}
.lcv .winttl{position:absolute;right:50px;top:18px;color:${U.winTitle};font-size:.9em}
.lcv .tbar{position:absolute;left:${-PAD}px;top:${isWin ? -10 : 0}px;width:${worldW + PAD}px;height:${isWin ? 110 : 100}px;border-bottom:2px solid ${U.border};color:${U.winTitle};font-size:${FS * 0.52}px;text-align:center;line-height:${isWin ? 110 : 100}px}
.lcv .tbar i{position:absolute;top:${isWin ? 38 : 34}px;width:34px;height:34px;border-radius:50%}
.lcv .term{position:absolute;left:${-PAD}px;width:${worldW + PAD}px;height:${termH}px;border-top:2px solid ${U.termBorder};background:${U.termBg};font-size:${FS * 0.55}px;color:${U.termText}}
.lcv .tt{display:flex;gap:56px;padding:22px 60px;color:${U.termDim};font-size:.85em}.lcv .tt .on{color:${U.termText};border-bottom:3px solid ${C.bar}}
.lcv .tl{padding:6px 60px;white-space:pre;line-height:1.5}.lcv .tl.dim{color:${U.termDim}}.lcv .tl.ok{color:#5fd68a}.lcv .tl.err{color:${C.err}}
.lcv .nr{position:absolute;width:640px;background:#14161d;border:3px solid #ff2a40;border-radius:22px;padding:28px 34px;color:#f4f4f4;font-size:${FS * 0.62}px;box-shadow:0 30px 80px rgba(0,0,0,.8);transform-origin:0 100%}
.lcv .nr .sp{position:absolute;right:34px;top:30px;width:40px;height:40px;border:5px solid #444;border-top-color:#ddd;border-radius:50%}
.lcv .nr .btn{display:inline-block;margin-top:18px;padding:8px 26px;border-radius:10px;background:#e0243a;color:#fff;font-size:.8em}
.lcv .ov{position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none}
.lcv .vig{background:radial-gradient(ellipse at 50% 48%,rgba(${vigRGB},0) 40%,rgba(${vigRGB},${vig}) 100%)}
.lcv .scan{background:repeating-linear-gradient(to bottom,rgba(255,255,255,${FX.scanlines || 0}) 0,rgba(255,255,255,${FX.scanlines || 0}) 2px,transparent 2px,transparent ${Math.max(4, Math.round(6 * K))}px);display:${FX.scanlines ? 'block' : 'none'}}
.lcv .roll{position:absolute;left:0;width:${W}px;height:${H * 0.18}px;background:linear-gradient(to bottom,transparent,rgba(255,255,255,.05),transparent);display:${FX.crt ? 'block' : 'none'}}
.lcv .streak{position:absolute;left:0;width:${W}px;height:10px;opacity:0;mix-blend-mode:screen;filter:blur(2px)}
.lcv .bug{position:absolute;opacity:0;width:${Math.round(300 * K)}px;height:${Math.round(420 * K)}px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.8)) brightness(1.15)}
.lcv .led{position:absolute;opacity:0;color:#4ade80;font-size:${Math.round(20 * K)}px;letter-spacing:1px}
.lcv .led i{display:block;width:${Math.round(12 * K)}px;height:${Math.round(12 * K)}px;border-radius:50%;background:#4ade80;box-shadow:0 0 14px #4ade80;margin:0 auto 6px}
.lcv .wm{position:absolute;right:${Math.round(40 * K)}px;top:${Math.round(40 * K)}px;text-align:right;color:#e9e9ee;font-size:${Math.round(22 * K)}px;letter-spacing:3px}
.lcv .wm small{display:block;font-size:.55em;opacity:.55;letter-spacing:4px}
.lcv .vsside{position:absolute;left:0;top:0;width:${Math.round(W*0.19)}px;height:${H}px;background:#181818;border-right:2px solid #2b2b2b;color:#cccccc;font-size:${Math.round(24*H/1080)}px;z-index:6;overflow:hidden}
.lcv .vsside .act{position:absolute;left:0;top:0;width:${Math.round(64*H/1080)}px;height:100%;background:#333333;text-align:center;padding-top:${Math.round(24*H/1080)}px;line-height:${Math.round(76*H/1080)}px;font-size:${Math.round(32*H/1080)}px}
.lcv .vsside .exp{position:absolute;left:${Math.round(64*H/1080)}px;right:0;top:0;padding:${Math.round(22*H/1080)}px ${Math.round(18*H/1080)}px;line-height:1.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lcv .vsside .exp b{color:#fff;font-size:.82em;letter-spacing:2px}
.lcv .vsside .exp .on{background:#37373d;color:#fff;border-radius:6px;padding:2px 8px}
.lcv .vsstatus{position:absolute;left:0;bottom:0;width:${W}px;height:${Math.round(44*H/1080)}px;background:#007acc;color:#fff;font-size:${Math.round(23*H/1080)}px;line-height:${Math.round(44*H/1080)}px;padding:0 ${Math.round(20*H/1080)}px;z-index:7;white-space:nowrap;overflow:hidden}
.lcv .hud{position:absolute;left:0;bottom:0;width:${W}px;font-size:${Math.round(30 * K)}px;color:${U.hudText || U.chrome}}
.lcv .hud .sl{display:flex;align-items:center;height:${Math.round(62 * K)}px;background:${U.hudBg || U.termBg};padding:0 ${Math.round(24 * K)}px;gap:${Math.round(26 * K)}px}
.lcv .hud .mode{background:${U.modeBg || C.bar};color:${U.modeText || '#000'};padding:${Math.round(6 * K)}px ${Math.round(18 * K)}px;border-radius:${Math.round(6 * K)}px;font-weight:700}
.lcv .hud .g{flex:1}.lcv .hud .cmd{height:${Math.round(56 * K)}px;line-height:${Math.round(56 * K)}px;padding:0 ${Math.round(24 * K)}px;background:${S.panel};color:${U.hudText || U.chrome}}
.lcv .guides{position:absolute;top:0;height:${LH}px;pointer-events:none;background-image:repeating-linear-gradient(to right,rgba(160,170,255,.20) 0,rgba(160,170,255,.20) 2px,transparent 2px,transparent ${Math.round(cw*4)}px)}
.lcv .minimap{position:absolute;right:26px;top:150px;width:92px;height:46%;background:rgba(10,10,34,.55);border:1px solid rgba(170,170,255,.22);border-radius:8px;overflow:hidden;z-index:4}
.lcv .minimap i{display:block;height:5px;margin:7px 8px;border-radius:3px;background:linear-gradient(90deg,#ff8fc0,#6ee7ff,#c792ea);opacity:.75}
.lcv .scrollbar{position:absolute;right:6px;top:150px;width:12px;height:62%;background:rgba(255,255,255,.10);border-radius:8px;z-index:4}
.lcv .scrollbar i{position:absolute;left:1px;width:10px;height:22%;border-radius:8px;background:rgba(200,205,255,.55)}
.lcv .vsbar{position:absolute;left:-30px;bottom:0;width:${worldW+30}px;height:52px;background:#007acc;color:#fff;font-size:30px;line-height:52px;padding:0 26px;z-index:5;white-space:nowrap;overflow:hidden}
.lcv .activity{position:absolute;left:-30px;top:0;width:76px;height:100%;background:rgba(20,18,54,.92);border-right:2px solid rgba(170,170,255,.18);color:#cfd6ff;text-align:center;font-size:40px;line-height:104px;padding-top:110px;z-index:3}
.lcv .bgfx{position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden}
.lcv .sun{position:absolute;left:${W * 0.5 - W * 0.3}px;top:${H * 0.3}px;width:${W * 0.6}px;height:${W * 0.6}px;border-radius:50%;background:linear-gradient(to bottom,#fff06a 0%,#ff9a3c 45%,#ff2d95 100%);-webkit-mask-image:repeating-linear-gradient(to bottom,#000 0,#000 ${Math.round(34 * K)}px,transparent ${Math.round(34 * K)}px,transparent ${Math.round(42 * K)}px);mask-image:repeating-linear-gradient(to bottom,#000 0,#000 ${Math.round(34 * K)}px,transparent ${Math.round(34 * K)}px,transparent ${Math.round(42 * K)}px);opacity:.42}
.lcv .floor{position:absolute;left:${-W * 0.5}px;top:${H * 0.58}px;width:${W * 2}px;height:${H * 0.7}px;transform-origin:50% 0;transform:perspective(${Math.round(520 * K)}px) rotateX(62deg);background-image:linear-gradient(rgba(255,64,200,.75) 2px,transparent 2px),linear-gradient(90deg,rgba(255,64,200,.75) 2px,transparent 2px);background-size:${Math.round(120 * K)}px ${Math.round(120 * K)}px}
.lcv .horizon{position:absolute;left:0;top:${H * 0.58}px;width:${W}px;height:${H * 0.42}px;background:linear-gradient(to bottom,rgba(255,45,149,.35),rgba(8,2,30,.0) 40%)}
`;
    const styleEl = document.createElement('style');
    styleEl.textContent = css;
    stage.appendChild(styleEl);
    if (isTerm) stage.classList.add('term');
    if (isVim) stage.classList.add('rel');

    const svgNS = `<svg width="0" height="0" style="position:absolute"><filter id="lcvmb" color-interpolation-filters="sRGB" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur id="lcvblur" stdDeviation="0 0"/></filter></svg>`;
    const holder = document.createElement('div');
    holder.innerHTML = svgNS;
    stage.appendChild(holder.firstChild);

    stage.insertAdjacentHTML('beforeend', `
${FX.grid ? '<div class="bgfx"><div class="sun"></div><div class="horizon"></div><div class="floor" id="lcv-floor"></div></div>' : ''}
${FX.rain ? `<canvas id="lcv-rain" width="${W}" height="${H}" style="position:absolute;left:0;top:0;opacity:.9"></canvas>` : ''}
<div class="fw" id="lcv-fw"><div class="pe"><div class="cam" id="lcv-cam"><div class="world" id="lcv-world">
  <div class="panel" id="lcv-panel"></div>
  <div id="lcv-chrome"></div>
  <div class="band" id="lcv-band"></div><div class="bar" id="lcv-bar"></div>
  <div id="lcv-rows"></div>
  <div class="refl" id="lcv-refl"></div>
  ${'' /* v28: activity/minimap/scrollbar overlays removed - they covered code text */}
  ${isBare?'<div class="vsbar" id="lcv-vsbar">⑂ main&nbsp;&nbsp;⊘ 0 ⚠ 0&nbsp;&nbsp;Ln 1, Col 1&nbsp;&nbsp;Spaces: 4&nbsp;&nbsp;UTF-8&nbsp;&nbsp;${langName}</div>':''}
  <div class="cursor" id="lcv-cur"></div>
  <div class="ac" id="lcv-ac" style="display:none"></div>
  <div class="nr" id="lcv-nr" style="display:none"><span class="sp"></span><div>Editor is not responding</div><div style="opacity:.55;font-size:.8em">Wait for it to recover?</div><span class="btn">Force quit</span></div>
  <div class="term" id="lcv-term" style="top:${termY}px;display:${showTermPanel ? 'block' : 'none'}"></div>
</div>
${isVim ? '<div class="hud" id="lcv-hud"></div>' : ''}
</div></div></div>
<div class="ov aurora" id="lcv-aurora"><i></i><i></i><i></i></div>
<div class="ov grade" id="lcv-grade"></div><div class="ov vig" id="lcv-vig"></div><div class="ov shade"></div><div class="ov flash" id="lcv-flash"></div><div class="sweep" id="lcv-sweep"></div><div class="ov grain" id="lcv-grain"></div><div class="ov fadeblk" id="lcv-fade"></div><div class="ov scan"></div><div class="roll" id="lcv-roll"></div>
<div class="ov" id="lcv-fx"></div><div class="edge" id="lcv-edge"></div>
${desktop ? `<div class="vsside"><div class="act">⧉<br>⌕<br>⑂<br>▷<br>⬡</div><div class="exp"><b>EXPLORER</b><br>▾ ${esc(P.folder || 'LOVE-IN-CODE')}<br>&nbsp;&nbsp;<span class="on">♪ ${esc(P.file || 'love_me_not.py')}</span><br>&nbsp;&nbsp;lyrics.txt<br>&nbsp;&nbsp;main.c<br>&nbsp;&nbsp;README.md<br>&nbsp;&nbsp;Makefile</div></div><div class="vsstatus">⑂ main&nbsp;&nbsp;⊘ 0 ⚠ 0&nbsp;&nbsp;Ln 1, Col 1&nbsp;&nbsp;Spaces: 4&nbsp;&nbsp;UTF-8&nbsp;&nbsp;${langName}&nbsp;&nbsp;🖥️ Desktop VS Code</div>` : ''}`);
    const $ = (id) => stage.querySelector('#' + id);
    const fw = $('lcv-fw'), camEl = $('lcv-cam'), world = $('lcv-world'), rowsEl = $('lcv-rows'),
      band = $('lcv-band'), bar = $('lcv-bar'), refl = $('lcv-refl'), cur = $('lcv-cur'),
      ac = $('lcv-ac'), nr = $('lcv-nr'), term = $('lcv-term'), fx = $('lcv-fx'), blurEl = stage.querySelector('#lcvblur'),
      hud = $('lcv-hud'), roll = $('lcv-roll'), floor = $('lcv-floor'), rain = $('lcv-rain'),
      panelEl = $('lcv-panel'), vigEl = $('lcv-vig'), flashEl = $('lcv-flash'), sweepEl = $('lcv-sweep'),
      grainEl = $('lcv-grain'), fadeEl = $('lcv-fade'), auroraEl = $('lcv-aurora'), gradeEl = $('lcv-grade'), edgeEl = $('lcv-edge');
    fw.style.filter = 'url(#lcvmb)';
    refl.style.display = 'none'; // v28: reflection garbled the row below, always off
    if (isTerm || isVim || isBare || isWin) { /* band stays, bar hidden when transparent */ }
    if (C.bar === 'transparent') bar.style.display = 'none';

    const f = P.file || 'main.ts', folder = P.folder || 'PROJECT';
    if (isIde) {
      $('lcv-chrome').outerHTML = `<div class="chrome" id="lcv-chrome"><div class="tabs"><div class="tab on"><b>${({ c: 'C', cpp: 'C++', python: 'PY', javascript: 'JS', java: 'JAVA', html: 'HTML' }[P.codeStyle]) || 'C'}</b>${esc(f)} ×</div><div class="tab"><b>TXT</b>${esc(P.otherTab || 'lyrics.txt')}</div></div>
        <div class="crumb">${esc(folder)} › src › ${esc(f)} › ƒ ${esc(f.replace(/\.\w+$/, ''))}</div><div class="winttl">${esc(f)} — ${esc(folder)}</div></div>`;
    } else if (isWin || isTerm) {
      const dots = isWin ? ['#ff5f57', '#febc2e', '#28c840'] : ['#ff5f57', '#febc2e', '#28c840'];
      $('lcv-chrome').outerHTML = `<div class="tbar" id="lcv-chrome">${dots.map((c, i) => `<i style="left:${50 + i * 52}px;background:${c}"></i>`).join('')}${esc(isTerm ? (P.file || 'zsh') + ' — 80×24' : f)}</div>`;
    } else if (isBare && P.file) {
      const badge = ({ c: 'C', cpp: 'C++', python: 'PY', javascript: 'JS', java: 'JAVA', html: 'HTML' }[P.codeStyle]) || 'PY';
      $('lcv-chrome').outerHTML = `<div class="chrome" id="lcv-chrome"><div class="tabs"><div class="tab on"><b>${badge}</b>${esc(f)} ×</div><div class="tab"><b>TXT</b>lyrics.txt</div></div><div class="crumb">${esc(folder)} › ${esc(f)} › ƒ ${esc(f.replace(/\.\w+$/, ''))}</div></div>`;
    }

    // watermark / overlays (screen space)
    let fxHTML = '';
    for (let i = 0; i < 5; i++) fxHTML += `<div class="streak" id="lcv-st${i}"></div>`;
    if (FX.beatRing) for (let i = 0; i < 3; i++) fxHTML += `<div class="ring" id="lcv-ring${i}"></div>`;
    const bugs = (P.events || []).filter((e) => e.type === 'bug');
    bugs.forEach((b, i) => { fxHTML += `<div class="bug" id="lcv-bug${i}"></div>`; });
    const leds = (P.events || []).filter((e) => e.type === 'led');
    leds.forEach((b, i) => { fxHTML += `<div class="led" id="lcv-led${i}"><i></i>${esc(b.text || 'camera on')}</div>`; });
    if (P.watermark && P.watermark.text) fxHTML += `<div class="wm">${esc(P.watermark.text)}${P.watermark.sub ? `<small>${esc(P.watermark.sub)}</small>` : ''}</div>`;
    fx.innerHTML = fxHTML;
    const edgeStrength = FX.edgeBars != null ? FX.edgeBars : 0.7; // v78 backend default on
    if (edgeEl) { let eh = ''; for (let i = 0; i < 36; i++) eh += '<i></i>'; edgeEl.innerHTML = eh;
      edgeEl.style.height = Math.round(H * 0.026) + 'px';
      edgeEl.style.bottom = (desktop ? Math.round(44 * H / 1080) + 4 : 6) + 'px';
      edgeEl.style.opacity = edgeStrength ? String(0.5 * Math.min(1, edgeStrength)) : '0'; }
    if (gradeEl) gradeEl.style.background = FX.gradeTint || `linear-gradient(160deg,${accentGlow(C)},transparent 45%,${C.bar || '#6ee7ff'})`;

    // ---- state helpers
    const evs = P.events || [];
    const camWin = (P.camera || []).map((c) => ({ a: c.t, b: c.t + c.dur }));
    const beats = P.beats || [];
    const accent = C.hl && C.hl !== 'transparent' ? C.hl : '#ff2a40';
    // v54 balanced cinematic FX (v53 mass ko aadha, backend auto):
    // aurora light leaks, beat flash, spark particles, film grain,
    // light sweep, RGB split, panel/band/cursor glow, fade in/out.
    // Sab deterministic t-based hai -> preview = export frame.
    const hexRgb = (h) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h || '').trim()); if (!m) return null; let x = m[1]; if (x.length === 3) x = x.split('').map((c) => c + c).join(''); return [parseInt(x.slice(0,2),16), parseInt(x.slice(2,4),16), parseInt(x.slice(4,6),16)]; };
    const rgba = (h, a, fb) => { const c = hexRgb(h) || fb; return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
    const PAL = [accent, C.bar, C.str, C.kw, C.head].filter((h) => hexRgb(h));
    if (!PAL.length) PAL.push('#ff5fa2', '#6ee7ff', '#c792ea');
    const SPARKS = [];
    for (let i = 0; i < (FX.sparks != null ? FX.sparks : (isBare ? 0 : 28)); i++) // v67 reel clean: extra spark field nahi SPARKS.push({ x: rand(i*3.7+1), y: rand(i*5.3+2), sz: (2.5 + rand(i*7.9+3) * 6) * K, sp: (0.01 + rand(i*11.3+4) * 0.026) * (slowMo ? 0.45 : 1), ph: rand(i*13.7+5) * 6.28, col: PAL[i % PAL.length], star: i % 5 === 0 }); // v54 balanced
    { let sh = ''; SPARKS.forEach((sp, i) => { sh += `<div class="spark" id="lcv-sp${i}" style="width:${sp.sz.toFixed(1)}px;height:${sp.sz.toFixed(1)}px;background:radial-gradient(circle,#fff 0%,${rgba(sp.col,0.65,[255,150,220])} 38%,${rgba(sp.col,0,[255,150,220])} 72%);box-shadow:0 0 ${Math.round(sp.sz*1.4)}px ${rgba(sp.col,0.45,[255,150,220])}${sp.star ? ';clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)' : ''}"></div>`; });
      fx.insertAdjacentHTML('beforeend', sh); }
    if (grainEl) { grainEl.style.opacity = (isBare && !FX.grain) ? '0' : String(FX.grainAmt != null ? FX.grainAmt : 0.045); grainEl.style.backgroundImage = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'240\' height=\'240\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'240\' height=\'240\' filter=\'url(%23n)\' opacity=\'0.6\'/%3E%3C/svg%3E")'; }
    // v78 fast-song adaptive: line gap chhota ho toh camera/pop/band tez —
    // slowMo reel look slow gaane par, fast gaane par video peeche nahi.
    const lineGaps = []; for (let i = 1; i < lines.length; i++) if (!lines[i].blank && !lines[i-1].blank) lineGaps.push(lines[i].ts - lines[i-1].ts);
    lineGaps.sort((a,b)=>a-b);
    const medGap = lineGaps.length ? lineGaps[Math.floor(lineGaps.length/2)] : 3;
    const fastSong = medGap < 2.1;
    const popDur = fastSong ? Math.max(0.16, medGap * 0.22) : (slowMo ? 0.85 : 0.35);
    const fxPlan = effectPlan(FX, { fastSong }); // v78 editing skill auto-plan
    const fxWarn = effectSelfCheck(FX, fxPlan); if (fxWarn.length && typeof console !== 'undefined') console.warn('[lcv fx]', fxWarn.join('; '));
    const beatEnv = (t) => { let e = 0; const bd = fastSong ? 0.55 : slowMo ? 1.6 : 0.9, bk = fastSong ? 7.5 : slowMo ? 2.6 : 5.8; for (let b = 0; b < beats.length; b++) { const d = t - beats[b]; if (d >= 0 && d < bd) e = Math.max(e, Math.exp(-d * bk)); } return e; }; // v54 beat glow jaldi settle

    function layoutRows(t) {
      // v73: line row me tabhi aayegi jab uska pehla character type
      // hone wala ho (firstT). Gap ke time purani likhi line hi active
      // rahegi — writing gayab / khaali band wala bug yahi tha: blank
      // line aur agli line pehle active ho jaati thi, text baad me aata tha.
      let k = 0;
      while (k < lines.length && (lines[k].blank ? lines[k].ts : lines[k].firstT) <= t) k++;
      const rows = [];
      headLines.forEach((line) => rows.push({ line, kind: 'head' }));
      for (let i = 0; i < k; i++) {
        rows.push({ line: lines[i], kind: 'line', i });
        const L = lines[i];
        if (L.out && (i < k - 1 || t >= L.te + OUT_DELAY)) rows.push({ line: L, kind: 'out', i });
      }
      if (rows.some((r) => r.kind === 'line' && !r.line.blank)) tailLines.forEach((line) => rows.push({ line, kind: 'tail' }));
      // act = aakhri non-blank likhi hui line (blank kabhi active nahi)
      let act = 0;
      for (let i = rows.length - 1; i >= 0; i--) {
        if ((rows[i].kind === 'line' || rows[i].kind === 'head') && !rows[i].line.blank) { act = i; break; }
      }
      return { k, rows, act };
    }
    function activeState(t) {
      const { k, rows, act } = layoutRows(t);
      const L = rows[act] ? rows[act].line : headLine;
      const n = L ? L.indent * 4 + (L.blank || !L.chunks.length ? 0 : typedPrefix(L, t).text.length) : 0;
      return { k, row: act, nRows: rows.length, x: X0 + n * cw, y: TOP + act * LH + LH / 2, col: n };
    }

    // ---- camera precompute (exponential smoothing, deterministic)
    const RATE = 60, DT = 1 / RATE;
    const SIDE = desktop ? Math.round(W * 0.19) : 0;
    // v37 zoom sane: v28 ka fitZ (longest line pura fit) editor ko bahut
    // far-out/tiny kar deta tha, chaaron taraf khaali blue. Ab focus zoom
    // fitZ se 1.5x tak bada (reel jaisa bada font; lambi line ka right
    // hissa camera cursor ke saath pan karke dikhata hai), aur zoom-out
    // window bhi zf ke 55% se neeche nahi jata.
    const fitZ = (W - SIDE - 56) / (X0 + longest * cw + 30);
    const zChars = (W - SIDE) / (cw * S.font.charsAcross);
    // v73 desktop: poori lambi line frame ke andar fit hogi — pehle
    // zoom itna tha ki writing left explorer ke peeche aur right se
    // cut hokar gayab lagti thi. Phone par reel wala bada font, par
    // pehle se kam crop (1.5x -> 1.25x).
    const zf = desktop
      ? Math.min(zChars, fitZ, (H - Math.round(44 * H / 1080)) / (LH * 7))
      : Math.min(zChars, Math.max(fitZ, fitZ * 1.25));
    // v73 outro zoom-out halka: writing chhoti hokar gayab nahi hogi
    const zo = Math.max(Math.min((W * (isWin ? 0.8 : 0.9)) / worldW, (H * 0.62) / worldH), zf * 0.74);
    const N = Math.ceil(P.duration * RATE) + 2;
    const camT = { tx: new Float32Array(N), ty: new Float32Array(N), z: new Float32Array(N), w: new Float32Array(N) };
    // v38 hard camera clamp: panel bounds (world coords) hamesha frame
    // ke andar/cover rahen — pan editor ko bahar dhakel kar khaali blue
    // background nahi bana sakta. Panel frame se bada ho toh edges
    // frame ko cover karte hain (sirf chhota gap allowance, tilt ke
    // liye); panel chhota ho toh centre me rehta hai, pura visible.
    const panelL = -PAD, panelR = worldW;
    const panelT = isWin ? -10 : 0, panelB = panelT + worldH + (isWin ? 10 : 0);
    const frameB = desktop ? H - Math.round(44 * H / 1080) : H;
    const clampAxis = (desired, lo, hi, p0, p1, z, gap) => {
      const scaled = (p1 - p0) * z, frame = hi - lo;
      if (scaled >= frame - gap * 2) return clamp(desired, hi - gap - p1 * z, lo + gap - p0 * z);
      return lo + (frame - scaled) / 2 - p0 * z;
    };
    const clampCam = (tx, ty, z) => ({
      tx: clampAxis(tx, SIDE, W, panelL, panelR, z, (W - SIDE) * 0.06),
      ty: clampAxis(ty, 0, frameB, panelT, panelB, z, frameB * 0.04),
    });
    (function () {
      // v38: desired translate seedha screen space me — cursor anchor
      // par rahe. (v37 me pan sign ulta tha: shuru me editor right
      // shift hoke aadha frame khaali blue ho jata tha.)
      const target = (t) => {
        const s = activeState(t);
        // v73 desktop me horizontal pan band: code hamesha explorer ke
        // baad se shuru, poori line dikhegi. Phone par cursor anchor.
        const tx = desktop ? SIDE + 150 - X0 * zf : SIDE + S.view.xAnchor * (W - SIDE) - s.x * zf;
        return clampCam(tx, S.view.yAnchor * frameB - s.y * zf, zf);
      };
      let g = target(0), vx = g.tx, vy = g.ty;
      const ax = 1 - Math.exp(-DT / (fastSong ? 0.16 : slowMo ? 0.9 : 0.30)), ay = 1 - Math.exp(-DT / (fastSong ? 0.10 : slowMo ? 0.6 : 0.17)); // v78 fast gaana = tez camera
      for (let i = 0; i < N; i++) {
        const t = i * DT;
        g = target(t);
        vx += (g.tx - vx) * ax; vy += (g.ty - vy) * ay;
        let w = 0;
        const zw = slowMo ? 1.7 : 0.6; for (const c of camWin) w = Math.max(w, smooth((t - c.a) / zw) * (1 - smooth((t - c.b) / zw))); // slow zoom in/out
        const z = Math.exp(lerp(Math.log(zf), Math.log(zo), w));
        camT.z[i] = z; camT.w[i] = w;
        const out = clampCam(SIDE + (W - SIDE - worldW * zo) / 2, (frameB - worldH * zo) / 2, zo);
        const c = clampCam(lerp(vx, out.tx, w), lerp(vy, out.ty, w), z);
        camT.tx[i] = c.tx; camT.ty[i] = c.ty;
      }
    })();
    const idx = (t) => clamp(Math.round(t * RATE), 1, N - 2);

    // ---- row pool
    const rowEls = [];
    function getRow(i) {
      while (rowEls.length <= i) {
        const d = document.createElement('div');
        d.className = 'row';
        d.innerHTML = '<span class="ln"></span><span class="guides"></span><span class="code"></span>';
        rowsEl.appendChild(d);
        rowEls.push({ el: d, ln: d.children[0], guides: d.children[1], code: d.children[2], h: null, n: null, c: null });
      }
      return rowEls[i];
    }

    // matrix rain (canvas, deterministic)
    const rainCtx = rain ? rain.getContext('2d') : null;
    const RAINCH = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖ0123456789{}<>;=+*/$#';
    function drawRain(t) {
      const cell = Math.round(34 * K), cols = Math.ceil(W / cell);
      rainCtx.clearRect(0, 0, W, H);
      rainCtx.font = `${Math.round(30 * K)}px ${FONT}`;
      rainCtx.textBaseline = 'top';
      for (let c = 0; c < cols; c++) {
        const speed = (140 + rand(c * 3.1) * 380) * K, len = 10 + Math.floor(rand(c * 7.3) * 16);
        const span = H + len * cell, off = rand(c * 11.7) * span;
        const head = ((off + t * speed) % span) - len * cell * 0.2;
        for (let i = 0; i < len; i++) {
          const y = head - i * cell;
          if (y < -cell || y > H) continue;
          const a = Math.pow(1 - i / len, 1.6);
          const ch = RAINCH[Math.floor(rand(c * 131 + i * 17 + Math.floor(t * 7 + i * 0.5)) * RAINCH.length)];
          rainCtx.fillStyle = i === 0 ? `rgba(220,255,230,${0.95})` : `rgba(0,255,65,${(0.62 * a).toFixed(3)})`;
          rainCtx.fillText(ch, c * cell, y);
        }
      }
    }

    function renderFrame(t) {
      const beat = beatEnv(t);
      const { k, rows, act } = layoutRows(t);
      const st = activeState(t);
      let activeHTML = '', activeTyping = false, activeLine = null;
      rows.forEach((r, i) => {
        const o = getRow(i);
        let html = '', pill = '', lnTxt = '', cls = 'row' + (i === act ? ' act' : '') + (r.line.singer != null ? ' duet' + r.line.singer : '');
        if (r.kind === 'out') {
          const L = r.line, n = Math.max(0, Math.floor((t - (L.te + OUT_DELAY)) / OUT_SPEED));
          const txt = L.out.slice(0, r.i < k - 1 ? L.out.length : n);
          html = `<span class="${L.outErr ? 'c-oerr' : 'c-out'}">${esc(txt)}</span>`;
          cls += ' outrow';
        } else if (r.line.chunks && r.line.chunks.length) {
          const tp = r.kind === 'tail' ? { text: r.line.chunks.map((c) => c.text).join(''), segs: [], complete: true } : typedPrefix(r.line, t);
          let kara = null;
          if (i === act && FX.karaoke !== 0 && tp.segs.length) { // v78 karaoke glow sweep active word par
            const sg = tp.segs.find((x) => x.c.w != null && t >= x.c.t0 && t < x.c.t1) || [...tp.segs].reverse().find((x) => x.c.w != null);
            if (sg) kara = { s: sg.s, e: sg.e, frac: sg.c.t1 > sg.c.t0 ? (t - sg.c.t0) / (sg.c.t1 - sg.c.t0) : 1 };
          }
          html = codeHTML(tp.text, tp.segs, shell, python, r.line.singer, kara);
          if (i === act && FX.karaoke !== 0 && r.kind === 'line') { // read-ahead ghost: aane wale words halke dim
            const fullTxt = r.line.chunks.map((c) => c.text).join('');
            if (fullTxt.length > tp.text.length) html += `<span class="ghost">${esc(fullTxt.slice(tp.text.length))}</span>`;
          }
          if (i === act) { activeTyping = !tp.complete; activeLine = r.line; }
          if (r.line.error && tp.complete && t > r.line.te + 0.25) {
            const pu=smooth((t-(r.line.te+0.25))/0.28); pill = `<span class="pill" style="left:${Math.min(X0 + (r.line.indent * 4 + r.line.len) * cw + 40, Math.max(X0, X0 + longest * cw - 470))}px;opacity:${pu};transform:translateX(${(1-pu)*22}px) scale(${0.92+0.08*pu})">⊘ ${esc(r.line.error)}</span>`;
          }
        } else if (i === act) activeLine = r.line;
        const pad = r.line.indent && r.kind !== 'out' ? ' '.repeat(r.line.indent * 4) : ''; // v63 proper 4-space indent
        const full = pad + html + pill;
        if (isTerm) lnTxt = r.kind === 'out' ? '' : '❯';
        else if (isVim) lnTxt = i === act ? String(i + 1) : String(Math.abs(i - act));
        else if (showNums) lnTxt = String(i + 1).padStart(2, '0');
        o.el.style.display = 'block';
        o.el.style.top = TOP + i * LH + 'px';
        if (o.guides) { const ind=(r.line.indent||0); o.guides.style.left=X0+'px'; o.guides.style.width=(ind*4*cw)+'px'; o.guides.style.display=ind?'block':'none'; }
        if (o.c !== cls) { o.el.className = cls; o.c = cls; }
        if (o.n !== lnTxt) { o.ln.textContent = lnTxt; o.n = lnTxt; }
        if (o.h !== full) { o.code.innerHTML = full; o.h = full; }
        { const lt = r.line.ts == null ? 1 : Math.min(1, Math.max(0, (t - r.line.ts) / popDur)); // v78
          const lts = smooth(lt);
          const popS = i === act ? 1 + 0.022 * (1 - lts) + 0.011 * beat : 1;
          o.el.style.transform = `translateX(${i === act ? (1 - lts) * 24 : 0}px) scale(${popS.toFixed(4)})`;
          o.el.style.transformOrigin = 'left center'; }
        if (!S.fx.dofPx) { o.el.style.filter = 'none'; o.el.style.opacity = 1; }
        if (S.fx.dofPx) {
          const d = Math.abs(i - act);
          // v73 DOF halka: purani writing blur/fade hokar gayab nahi
          // hogi, focus band wali line phir bhi sabse saaf rahegi.
          o.el.style.filter = d > 0 ? `blur(${Math.min(1.35, Math.pow(d,0.82) * S.fx.dofPx * 0.26).toFixed(2)}px)` : `drop-shadow(0 0 ${Math.min(6,Math.round((FX.glow||0)*0.45))}px rgba(150,140,255,.4))`;
          o.el.style.opacity = d === 0 ? 1 : Math.max(0.66, Math.pow(1-(S.fx.dofFade||0.14) * 0.55, d));
        }
        if (i === act) activeHTML = pad + html;
      });
      for (let i = rows.length; i < rowEls.length; i++) { rowEls[i].el.style.display = 'none'; rowEls[i].h = null; rowEls[i].n = null; rowEls[i].c = null; }

      // active band, cursor, reflection
      const ay = TOP + act * LH;
      const bandY = ay - (1-smooth(Math.min(1,Math.max(0,(t-(activeLine?activeLine.ts:t))/popDur))))*LH*0.55; band.style.top = bandY + 'px'; bar.style.top = bandY + 'px';
      if (P.duet && activeLine && activeLine.singer != null) { const dc = activeLine.singer ? '#6ee7ff' : '#ff9ecb'; bar.style.background = dc; band.style.background = dc + '26'; }
      band.style.boxShadow = `0 0 ${Math.round(18 + 34 * beat)}px ${rgba(accent, 0.2 + 0.22 * beat, [190,130,255])},inset 0 0 14px rgba(255,255,255,${(0.07 + 0.12 * beat).toFixed(3)})`;
      refl.style.top = ay + LH + 'px';
      // v28 reflection disabled for readability
      const lastTyping = activeTyping || (activeLine && t < (activeLine.te || 0) + 0.35);
      cur.style.display = 'block';
      cur.style.opacity = lastTyping ? 1 : (0.25 + 0.75 * Math.abs(Math.sin(t * Math.PI * 1.1)));
      let glideX = st.x;
      if (activeLine && activeLine.chunks) { const tp2 = typedPrefix(activeLine, t); glideX = X0 + ((activeLine.indent||0)*4 + (tp2.frac||tp2.text.length)) * cw; }
      cur.style.left = glideX + (S.cursor.type === 'bar' ? 2 : 0) + 'px';
      cur.style.top = S.cursor.type === 'underline' ? ay + LH * 0.82 + 'px' : ay + LH * 0.13 + 'px';
      cur.style.transform = `scale(${1 + 0.15 * beat})`; cur.style.transformOrigin = 'left center';
      cur.style.boxShadow = `0 0 ${Math.round(12 + 22 * beat)}px ${rgba(S.cursor.color, 0.5, [255,255,255])}`;

      // autocomplete
      const acEv = evs.find((e) => e.type === 'autocomplete' && t >= e.t && t < e.t + e.dur);
      if (acEv) {
        ac.style.display = 'block';
        ac.style.zIndex = 9; ac.style.left = clamp(st.x - 40, X0, Math.max(X0, X0 + longest * cw - 580)) + 'px';
        ac.style.top = ay + LH + 6 + 'px'; { const au=smooth((t-acEv.t)/0.22); ac.style.opacity=au; ac.style.transform=`translateY(${(1-au)*14}px) scale(${0.97+0.03*au})`; ac.style.transformOrigin='top left'; }
        ac.innerHTML = acEv.items.map((it, i) => `<div class="${i === 0 ? 'sel' : ''}"><b style="font-weight:400">◇ ${esc(it.label)}</b><span>${esc(it.detail || '')}</span></div>`).join('') + (acEv.footer ? `<div class="ft"><span>${esc(acEv.footer)}</span><span>Tab ↵</span></div>` : '');
      } else ac.style.display = 'none';

      // "not responding" popup
      const nrEv = evs.find((e) => e.type === 'notResponding' && t >= e.t && t < e.t + e.dur);
      if (nrEv) {
        const u = smooth((t - nrEv.t) / 0.18);
        nr.style.display = 'block';
        nr.style.left = st.x - 120 + 'px';
        nr.style.top = ay - 250 + 'px';
        nr.style.transform = `scale(${0.6 + 0.4 * u}) rotate(${-3 + Math.sin(t * 9) * 0.6}deg)`;
        nr.style.opacity = u;
        nr.firstChild.style.transform = `rotate(${(t * 360) % 360}deg)`;
      } else nr.style.display = 'none';

      // IDE terminal panel
      if (showTermPanel) {
        const tl = (P.terminal && P.terminal.lines) || [];
        const prompt = `<span style="color:${U.termDim}">${esc(folder)} ~ (${esc(P.branch || 'main')}) $</span>`;
        let h = `<div class="tt"><span>PROBLEMS</span><span>OUTPUT</span><span class="on">TERMINAL</span><span>DEBUG CONSOLE</span></div>`;
        h += `<div class="tl">${prompt} ${esc(P.terminal && P.terminal.cmd || 'node play.js')}</div>`;
        tl.forEach((l) => { if (t >= l.t) h += `<div class="tl ${l.cls || ''}">${esc(l.text)}</div>`; });
        if (term._h !== h) { term.innerHTML = h; term._h = h; }
      }

      // vim HUD
      if (hud) {
        const hh = `<div class="sl"><span class="mode">INSERT</span><span>${esc(P.file || 'song.js')}</span><span class="g"></span><span>utf-8</span><span>${act + 1}:${st.col + 1}</span><span>${Math.min(100, Math.round(((act + 1) / Math.max(1, rows.length)) * 100))}%</span></div><div class="cmd">-- INSERT --</div>`;
        if (hud._h !== hh) { hud.innerHTML = hh; hud._h = hh; }
      }

      // camera
      const i = idx(t);
      const z = camT.z[i], tx = camT.tx[i], ty = camT.ty[i];
      // v34 zoom in/out zyada, smooth beat par: har beat par sine-envelope
      // pulse (attack+release smooth, jerk nahi) + slow breathing zoom.
      let punch = 0;
      const punchDur = slowMo ? 1.5 : 0.65;
      for (let b = 0; b < beats.length; b++) { const d = t - beats[b]; if (d >= 0 && d < punchDur) punch = Math.max(punch, Math.pow(Math.sin(Math.PI * d / punchDur), 1.5)); }
      let lineZoom = 0;
      for (let l = 0; l < lines.length; l++) { const d = t - lines[l].ts; if (d >= 0 && d < (slowMo ? 1.6 : 0.7)) lineZoom = Math.max(lineZoom, Math.exp(-d * (slowMo ? 1.8 : 4.2))); }
      const breath = slowMo
        ? 0.02 * Math.sin(t * Math.PI * 2 / 9.5) + 0.008 * Math.sin(t * Math.PI * 2 / 5.4 + 1.3)
        : 0.016 * Math.sin(t * Math.PI * 2 / 4.8) + 0.008 * Math.sin(t * Math.PI * 2 / 2.7 + 1.3);
      // v63 slow zoom: 10s me dheere zoom-in, phir dheere zoom-out
      const slowZoom = slowMo ? 0.038 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 10)) : 0;
      const zoomFx = clamp(CAM.punch * 1.15 * punch + 0.014 * lineZoom + breath + slowZoom, -0.025, slowMo ? 0.105 : 0.065);
      const zz = z * (1 + zoomFx);
      const cx = W / 2, cy = H / 2;

      // line kick (little camera nudge every time a new line starts)
      let kick = 0;
      for (let l = 0; l < lines.length; l++) { const d = t - lines[l].ts; if (d >= 0 && d < (slowMo ? 2 : 1)) kick += Math.exp(-d / (slowMo ? 0.65 : 0.22)) * (l % 2 ? 1 : -1); }
      const BT = CAM.baseTilt || { y: 0, x: 0, z: 0 };
      const ry = BT.y + CAM.tilt.y * (0.6 * Math.sin(t * 0.55) + 0.4 * noise1(t * 0.7, 1)) + kick * CAM.kick * 0.75 + beat * 0.35;
      const rx = BT.x + CAM.tilt.x * (0.6 * Math.sin(t * 0.43 + 1) + 0.4 * noise1(t * 0.6, 2));
      const rz = BT.z + CAM.tilt.z * (0.5 * Math.sin(t * 0.31 + 2) + 0.5 * noise1(t * 0.5, 3)) + kick * CAM.kick * 0.5;
      const dx = CAM.drift * K * noise1(t * 0.8, 4) + CAM.shake * K * noise1(t * 9, 7);
      const dy = CAM.drift * K * noise1(t * 0.7, 5) + CAM.shake * K * noise1(t * 11, 8);
      // v38 final clamp: zoom pulse + drift ke baad bhi editor frame
      // se bahar nahi jayega (drift screen position me gin kar clamp).
      let fc = clampCam(cx - (cx - tx) * (zz / z) + dx, cy - (cy - ty) * (zz / z) + dy, zz);
      let fzz = zz, fry = ry, frx = rx, frz = rz, fdx = dx, fdy = dy;
      const lb = loopBlend(t, P.duration); // v78 seamless loop: aakhri 0.6s opening framing par
      if (lb > 0) {
        const open = clampCam(camT.tx[1], camT.ty[1], camT.z[1]);
        fc = { tx: lerp(fc.tx, open.tx, lb), ty: lerp(fc.ty, open.ty, lb) };
        fzz = lerp(zz, camT.z[1], lb); fry = lerp(ry, BT.y, lb); frx = lerp(rx, BT.x, lb); frz = lerp(rz, BT.z, lb);
        fdx = dx * (1 - lb); fdy = dy * (1 - lb);
      }
      world.style.transform = `translate(${fc.tx - fdx}px,${fc.ty - fdy}px) scale(${fzz})`;
      camEl.style.transform = `translate3d(${fdx}px,${fdy}px,0) rotateY(${fry}deg) rotateX(${frx}deg) rotateZ(${frz}deg)`;

      // motion blur from camera velocity
      const vx = (camT.tx[i + 1] - camT.tx[i - 1]) / (2 * DT), vy = (camT.ty[i + 1] - camT.ty[i - 1]) / (2 * DT);
      const mbx = Math.min(2.6, Math.abs(vx) * 0.003 * FX.mb), mby = Math.min(3.4, Math.abs(vy) * 0.008 * FX.mb); // v73 blur cap

      // glitch bursts
      const gl = evs.find((e) => e.type === 'glitch' && t >= e.t && t < e.t + e.dur);
      let amt = 0;
      if (gl) { amt = Math.sin(((t - gl.t) / gl.dur) * Math.PI); }
      amt = Math.max(amt, beat > 0.72 ? (beat - 0.72) * 0.55 : 0);
      const off = amt * 6 * K * (0.5 + rand(Math.floor(t * 30)));
      world.style.textShadow = amt > 0.02 ? `${off}px 0 rgba(255,20,60,.5),${-off}px 0 rgba(0,200,255,.45)` : 'none';
      blurEl.setAttribute('stdDeviation', `${Math.min(3.6, mbx + amt * 1.6).toFixed(2)} ${mby.toFixed(2)}`);
      for (let s = 0; s < 5; s++) {
        const el = stage.querySelector('#lcv-st' + s);
        const seed = Math.floor(t * 24) * 5 + s;
        if (amt > 0.05 && rand(seed) > 0.35) {
          el.style.opacity = (0.35 + 0.5 * rand(seed + 9)) * amt;
          el.style.top = rand(seed + 3) * H + 'px';
          el.style.height = 4 + rand(seed + 5) * 26 * K + 'px';
          el.style.transform = `translateX(${(rand(seed + 7) - 0.5) * 200 * K}px)`;
          el.style.background = rand(seed + 11) > 0.5 ? accent : '#2f6bff';
        } else el.style.opacity = 0;
      }

      // bugs / leds
      bugs.forEach((b, n) => {
        const el = stage.querySelector('#lcv-bug' + n);
        if (t >= b.t && t < b.t + b.dur) {
          const u = (t - b.t) / b.dur;
          const [x0, y0] = b.from || [0.1, 0.8], [x1, y1] = b.to || [0.9, 0.2];
          const px = lerp(x0, x1, u) * W + Math.sin(u * 14) * 18 * K, py = lerp(y0, y1, u) * H + Math.cos(u * 11) * 12 * K;
          const ang = Math.atan2((y1 - y0) * H, (x1 - x0) * W) * 180 / Math.PI + 90;
          el.style.opacity = Math.min(1, u * 8, (1 - u) * 8);
          el.style.left = px - 150 * K + 'px'; el.style.top = py - 210 * K + 'px';
          el.style.transform = `rotate(${ang}deg) rotateX(35deg)`;
          el.innerHTML = bugSVG(t, accent);
        } else el.style.opacity = 0;
      });
      leds.forEach((b, n) => {
        const el = stage.querySelector('#lcv-led' + n);
        const on = t >= b.t && t < b.t + b.dur;
        el.style.opacity = on ? 0.9 : 0;
        el.style.left = (b.x == null ? 0.42 : b.x) * W + 'px';
        el.style.top = (b.y == null ? 0.1 : b.y) * H + 'px';
      });

      { const th=stage.querySelector('#lcv-scrollthumb'); if(th){ const pr=rows.length?act/Math.max(1,rows.length-1):0; th.style.top=(pr*72)+'%'; }
        const vb=stage.querySelector('#lcv-vsbar'); if(vb){ const txt=`⑂ main  ⊘ 0 ⚠ 0  Ln ${act+1}, Col ${st.col+1}  Spaces: 4  UTF-8  ${langName}`; if(vb._t!==txt){vb.textContent=txt;vb._t=txt;} } }
      // v54 balanced FX: aurora / flash / sweep / grain / sparks / fade
      if (auroraEl && (!isBare || FX.aurora)) { const blobs = auroraEl.children;
        for (let i = 0; i < blobs.length; i++) { const bl = blobs[i], col = PAL[i % PAL.length];
          const bx = (0.18 + 0.32 * i + 0.16 * Math.sin(t * 0.23 + i * 2.1)) * W;
          const by = (0.16 + 0.3 * ((i * 37) % 3) / 2 + 0.13 * Math.cos(t * 0.19 + i * 1.7)) * H;
          const bs = W * (0.85 + 0.25 * Math.sin(t * 0.31 + i * 2.4)) * (1 + 0.07 * beat);
          bl.style.left = (bx - bs / 2) + 'px'; bl.style.top = (by - bs / 2) + 'px';
          bl.style.width = bs + 'px'; bl.style.height = bs + 'px';
          bl.style.background = `radial-gradient(circle,${rgba(col, 0.17 + 0.1 * beat, [190,130,255])} 0%,${rgba(col, 0.06, [190,130,255])} 42%,transparent 68%)`;
        } }
      if (flashEl && (!isBare || FX.aurora)) { flashEl.style.opacity = (0.13 * beat).toFixed(3); // v78 beat flash balanced zyada
        flashEl.style.background = `radial-gradient(ellipse at 50% 46%,rgba(255,255,255,.5) 0%,${rgba(accent, 0.3, [255,140,210])} 38%,transparent 72%)`; }
      if (vigEl) vigEl.style.opacity = clamp(0.7 + 0.14 * beat + 0.04 * Math.sin(t * 1.4), 0, 1).toFixed(3);
      if (sweepEl && (!isBare || FX.sweep)) { const su = ((t + 1.3) % 5.5) / 0.95; // v78 light leak sweep zyada baar
        if (su < 1) { sweepEl.style.display = 'block'; sweepEl.style.width = (W * 0.4) + 'px';
          sweepEl.style.left = (-W * 0.6 + su * W * 1.7) + 'px';
          sweepEl.style.opacity = (Math.sin(Math.PI * su) * 0.4).toFixed(3);
          sweepEl.style.transform = 'skewX(-14deg)';
        } else sweepEl.style.display = 'none'; }
      if (grainEl) { const gf = Math.floor(t * 24);
        grainEl.style.backgroundPosition = `${Math.round(rand(gf * 3.1) * 240)}px ${Math.round(rand(gf * 7.7) * 240)}px`; }
      if (fadeEl) { const fin = clamp(1 - t / 0.6, 0, 1) * (isBare ? 0.05 : 0.12);
        const fout = smooth((t - (P.duration - 0.9)) / 0.9) * (isBare ? 0.08 : 0.16); // v73 end par writing gayab nahi
        fadeEl.style.opacity = Math.max(fin, fout).toFixed(3); }
      if (panelEl) panelEl.style.boxShadow = `0 60px 140px rgba(40,10,70,.55),0 0 ${Math.round(36 + 60 * beat)}px ${rgba(accent, 0.16 + 0.18 * beat, [190,130,255])},0 0 ${Math.round(12 + 20 * beat)}px rgba(255,255,255,${(0.05 + 0.08 * beat).toFixed(3)})`;
      if (FX.beatRing) { // v77 beat ring: beat par halka phailta gola, writing ke peeche
        const recent = beats.filter((b) => t - b >= 0 && t - b < 1.4).slice(-3);
        for (let i = 0; i < 3; i++) { const el = stage.querySelector('#lcv-ring' + i); if (!el) continue;
          const b = recent[i];
          if (b == null) { el.style.opacity = 0; continue; }
          const u = (t - b) / 1.4, sz = (0.18 + 0.75 * u) * W;
          el.style.width = sz + 'px'; el.style.height = sz + 'px';
          el.style.left = (W / 2 - sz / 2) + 'px'; el.style.top = (H * 0.46 - sz / 2) + 'px';
          el.style.borderColor = rgba(accent, 0.5 * (1 - u), [190,130,255]);
          el.style.opacity = (0.55 * (1 - u)).toFixed(3);
        } }
      for (let i = 0; i < SPARKS.length; i++) { const sp = SPARKS[i], el = stage.querySelector('#lcv-sp' + i); if (!el) continue;
        const yy = ((sp.y - t * sp.sp) % 1 + 1) % 1;
        const xx = sp.x + Math.sin(t * 0.7 + sp.ph) * 0.018;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.3 + sp.ph * 3));
        el.style.transform = `translate(${(xx * W).toFixed(1)}px,${(yy * H).toFixed(1)}px) scale(${(0.65 + 0.45 * tw + 0.25 * beat).toFixed(3)}) rotate(${(t * 40 + sp.ph * 57) % 360}deg)`;
        el.style.opacity = (tw * (0.3 + 0.25 * beat)).toFixed(3);
      }
      if (gradeEl) gradeEl.style.opacity = (0.5 + 0.22 * beat).toFixed(3); // v78 mood film grade
      if (edgeEl && edgeStrength) { const bars = edgeEl.children; // v78 edge spectrum, pure t
        for (let i = 0; i < bars.length; i++) bars[i].style.height = Math.max(2, edgeBarH(t, i, beatEnv(t - i * 0.012)) * H * 0.026) + 'px'; }
      if (auroraEl) auroraEl.style.transform = `translate(${(-dx * 2.2).toFixed(1)}px,${(-dy * 2.2).toFixed(1)}px)`; // v78 parallax depth
      // background fx
      if (floor) floor.style.backgroundPosition = `0 ${((t * 90 * K) % (120 * K)).toFixed(1)}px`;
      if (rainCtx) drawRain(t);
      if (FX.crt) {
        roll.style.top = ((t * 0.09) % 1.3 - 0.15) * H + 'px';
        fw.style.opacity = 1 - (FX.flicker || 0) * (0.5 + 0.5 * Math.sin(t * 47) * (0.5 + rand(Math.floor(t * 24))));
      }
    }

    return { renderFrame, info: { cw, zf, zo, worldW, worldH, layout: LAY, longest, X0, LH, layoutRows, typedPrefix } };
  }

  return { create, EFFECT_SKILL, effectPlan, effectSelfCheck, _test: { loopBlend, edgeBarH } };
});
