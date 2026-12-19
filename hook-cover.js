/* Hook-line cover: lyrics se sabse impactful line, badi bold typography,
   pehli line accent highlight, best-part timestamp badge. Pure layout logic
   (browser window.LCVHookCover + Node tests); canvas render browser-only.
   Original lyrics kabhi modify nahi hote — cover text alag copy hai,
   manual override supported. */
(function (root) {
  'use strict';

  var META = /^\s*[\[(].*[\])]\s*$|^\s*(instrumental|intro|outro|chorus|verse|bridge|pre[- ]?chorus|hook|music)\s*[:\-]?\s*$|♪|♫|^\s*[-–—*]+\s*$/i;

  function cleanLine(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function isMeaningful(s) {
    s = cleanLine(s);
    if (s.length < 3) return false;
    if (META.test(s)) return false;
    if (!/[a-zA-Z\u0900-\u097F]/.test(s)) return false;
    return true;
  }

  // lines: [string] ya [{text,t}]. Hook score: meaningful, 3-8 words sweet spot,
  // repeat hone wali line (chorus hook) bonus, pehli lines ko halka bonus.
  function extractHook(lines, opts) {
    opts = opts || {};
    if (opts.override && isMeaningful(opts.override))
      return { text: cleanLine(opts.override), source: 'manual', score: null, index: -1 };
    var norm = (lines || []).map(function (l, i) {
      return { text: cleanLine(typeof l === 'string' ? l : l && l.text), t: (l && l.t) || null, index: i };
    }).filter(function (l) { return isMeaningful(l.text); });
    if (!norm.length) return { text: '', source: 'none', score: 0, index: -1 };
    var freq = {};
    norm.forEach(function (l) { var k = l.text.toLowerCase(); freq[k] = (freq[k] || 0) + 1; });
    var best = null;
    norm.forEach(function (l) {
      var words = l.text.split(' ').length;
      var score = 0;
      score += words >= 3 && words <= 8 ? 30 : words < 3 ? 10 : Math.max(0, 30 - (words - 8) * 4);
      score += Math.min(30, (freq[l.text.toLowerCase()] - 1) * 15);   // repeated = hook
      score += Math.max(0, 12 - l.index * 2);                          // opening bias
      if (/[!?]$/.test(l.text)) score += 4;
      if (!best || score > best.score) best = { text: l.text, source: 'lyrics', score: score, index: l.index, t: l.t };
    });
    return best;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(+sec || 0));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }

  var STYLES = {
    bold:   { font: '800 {s}px system-ui, sans-serif', accent: '#ff4d6d', fg: '#ffffff', bg: '#0b0e14', align: 'center', upper: true },
    neon:   { font: '800 {s}px system-ui, sans-serif', accent: '#22d3ee', fg: '#f0fdfa', bg: '#04202b', align: 'center', upper: true },
    minimal:{ font: '600 {s}px system-ui, sans-serif', accent: '#f59e0b', fg: '#111827', bg: '#faf7f0', align: 'left',   upper: false }
  };

  // Layout plan (pure): text wrap + font shrink taaki clip na ho.
  // measure(text, fontPx) injectable; default approx 0.58*px per char (bold).
  function planCover(opts) {
    opts = opts || {};
    var W = opts.width || 1080, H = opts.height || 1920;
    var style = STYLES[opts.style] || STYLES.bold;
    var hook = cleanLine(opts.hookText || '');
    var sub = cleanLine(opts.subText || '');
    var measure = opts.measure || function (text, px) { return text.length * px * 0.58; };
    var pad = Math.round(W * 0.08), maxW = W - pad * 2;
    function wrap(text, px) {
      var words = text.split(' '), lines = [], cur = '';
      words.forEach(function (w) {
        var trial = cur ? cur + ' ' + w : w;
        if (measure(trial, px) <= maxW || !cur) cur = trial;
        else { lines.push(cur); cur = w; }
      });
      if (cur) lines.push(cur);
      return lines;
    }
    var px = Math.round(W * 0.11), lines = [];
    while (px > 24) {
      lines = wrap(style.upper ? hook.toUpperCase() : hook, px);
      var widest = Math.max.apply(null, lines.map(function (l) { return measure(l, px); }).concat([0]));
      if (lines.length <= 4 && widest <= maxW && lines.length * px * 1.18 <= H * 0.45) break;
      px = Math.round(px * 0.92);
    }
    var lineH = Math.round(px * 1.18);
    var blockH = lines.length * lineH;
    var startY = Math.round(H * 0.34 - blockH / 2);
    var badge = null;
    if (isFinite(opts.bestStart) && isFinite(opts.bestEnd) && opts.bestEnd > opts.bestStart) {
      badge = { label: 'BEST PART', range: fmtTime(opts.bestStart) + ' — ' + fmtTime(opts.bestEnd),
        x: pad, y: Math.round(H * 0.78), fontPx: Math.round(W * 0.038) };
    }
    return {
      width: W, height: H, style: opts.style || 'bold', colors: style, pad: pad,
      lines: lines.map(function (text, i) {
        return { text: text, x: style.align === 'center' ? W / 2 : pad,
          y: startY + i * lineH + px, fontPx: px, accent: i === 0, align: style.align };
      }),
      sub: sub ? { text: sub, x: style.align === 'center' ? W / 2 : pad,
        y: startY + blockH + Math.round(px * 0.9), fontPx: Math.round(px * 0.42), align: style.align } : null,
      badge: badge, clipped: lines.some(function (l) { return measure(l, px) > maxW; })
    };
  }

  // Browser render: plan -> canvas (custom bg image optional).
  function renderCover(opts) {
    if (typeof document === 'undefined') throw new Error('COVER_NEEDS_CANVAS');
    var plan = planCover(opts);
    var cv = document.createElement('canvas'); cv.width = plan.width; cv.height = plan.height;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = plan.colors.bg; ctx.fillRect(0, 0, plan.width, plan.height);
    if (opts && opts.bgImage) { // cover-fit custom background
      var img = opts.bgImage, s = Math.max(plan.width / img.width, plan.height / img.height);
      ctx.drawImage(img, (plan.width - img.width * s) / 2, (plan.height - img.height * s) / 2, img.width * s, img.height * s);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, plan.width, plan.height);
    }
    plan.lines.forEach(function (l) {
      ctx.font = plan.colors.font.replace('{s}', l.fontPx);
      ctx.textAlign = l.align; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = l.accent ? plan.colors.accent : plan.colors.fg;
      ctx.fillText(l.text, l.x, l.y);
    });
    if (plan.sub) {
      ctx.font = plan.colors.font.replace('{s}', plan.sub.fontPx);
      ctx.textAlign = plan.sub.align; ctx.fillStyle = plan.colors.fg;
      ctx.globalAlpha = 0.85; ctx.fillText(plan.sub.text, plan.sub.x, plan.sub.y); ctx.globalAlpha = 1;
    }
    if (plan.badge) {
      ctx.font = '700 ' + plan.badge.fontPx + 'px system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.fillStyle = plan.colors.accent;
      ctx.fillText(plan.badge.label, plan.badge.x, plan.badge.y);
      ctx.fillStyle = plan.colors.fg;
      ctx.fillText(plan.badge.range, plan.badge.x, plan.badge.y + plan.badge.fontPx * 1.5);
    }
    return { canvas: cv, plan: plan };
  }

  var api = { extractHook: extractHook, planCover: planCover, renderCover: renderCover,
    fmtTime: fmtTime, STYLES: STYLES, isMeaningful: isMeaningful };
  root.LCVHookCover = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
