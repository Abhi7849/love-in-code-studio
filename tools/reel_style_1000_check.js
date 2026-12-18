#!/usr/bin/env node
/*
 * Love in Code Studio — Reel Style 1000 Check (backend skill/tool)
 *
 * Logosi love_me_not.py reel style ko 1000 deterministic song cases par
 * check karta hai: exact lyric words/order, snake_case typing,
 * indentation, comment/squiggle/autocomplete, lyrics-only words (koi filler word nahi), structural
 * typing overlap, exact duration/size, line length aur warnings.
 *
 * Run: node tools/reel_style_1000_check.js
 * Exit 0 = sab pass. Frontend par kuch nahi dikhta.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const LCV = require(path.join(root, 'lcv-core.js'));
const presets = JSON.parse(fs.readFileSync(path.join(root, 'presets.json'), 'utf8'));

let seed = 20261217;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[Math.floor(rnd() * a.length)];

// Invented / generic word banks — kai languages ke Roman lyric shapes,
// lambe words, numbers, punctuation aur structural words included.
const banks = [
  'dil mera kho gaya raat bhar chandni me'.split(' '),
  'i dont need you but i miss you tonight'.split(' '),
  'avalude karimashi mizhi undallo ente nenjil'.split(' '),
  'nee enna paatha kannu rendu pesudhu'.split(' '),
  'samajavaragamana ninnu chusi aagalenura'.split(' '),
  'singara siriye naanu ninna preethi'.split(' '),
  "don't stop believin' hold-on 2night 24/7".split(' '),
  'supercalifragilisticexpialidocious antidisestablishmentarianism pneumonoultramicroscopicsilicovolcanoconiosis'.split(' '),
  'tum ही हो chain bhi mera dard bhi'.split(' '),
  'for return if else class def import while assert i'.split(' '),
  'na na na oh oh yeah yeah baby'.split(' '),
  'sorry lost never goodbye broken alone cry'.split(' '),
];
const titles = ['The Fool', 'Tum Hi Ho', 'Kalyani', 'Love Me Not', '123 Song!', 'A',
  'Very Long Song Title With Many Words Here', 'Song (Remix) [Official]', 'na-na_na'];

const fails = [];
const stats = { cases: 0, lines: 0, words: 0, warnings: 0, assert: 0, for: 0,
  comment: 0, indent2: 0, autocomplete: 0, maxLine: 0, longSingle: 0 };
const fail = (iter, kind, detail) => { if (fails.length < 40) fails.push({ iter, kind, detail }); };

for (let iter = 0; iter < 1000; iter++) {
  const bank = pick(banks);
  const nLines = 1 + Math.floor(rnd() * 14);
  const dur = pick([15, 30, 30, 60, 60, 90]);
  const start = pick([0, 0, 12.5, 63, 110]);
  const size = pick([[480, 854], [720, 1280], [1080, 1920], [1920, 1080]]);
  const words = [];
  let t = start + 0.2 + rnd() * 1.5;
  for (let li = 0; li < nLines; li++) {
    const nw = 1 + Math.floor(rnd() * 12);
    for (let wi = 0; wi < nw; wi++) {
      const d = 0.12 + rnd() * 0.65;
      words.push({ w: pick(bank), start: +t.toFixed(3), end: +(t + d).toFixed(3), line: li });
      t += d + 0.02 + rnd() * 0.28;
    }
    t += rnd() * 1.8;
  }
  const span = words[words.length - 1].end - start;
  if (span > dur - 1) {
    const f = (dur - 1) / span;
    words.forEach((w) => { w.start = start + (w.start - start) * f; w.end = start + (w.end - start) * f; });
  }
  try {
    const mp = LCV.makeProject({ words, presets, preset: 'trend', start, dur,
      title: pick(titles), width: size[0], height: size[1], fps: 30, codeStyle: 'python' });
    // App wala typing schedule bhi check karo (clip-relative words).
    LCV.attachTypingSchedule(mp.project, words.map((w) => ({ ...w, start: w.start - start, end: w.end - start })));
    const p = mp.project;
    stats.cases++;
    stats.warnings += mp.warnings.length;
    if (mp.warnings.length) fail(iter, 'warnings', mp.warnings.slice(0, 3));
    if (p.duration !== dur) fail(iter, 'duration', [p.duration, dur]);
    if (p.width !== size[0] || p.height !== size[1]) fail(iter, 'size', [p.width, p.height]);
    if (!/\.py$/.test(p.file || '')) fail(iter, 'file', p.file);
    if (p.codeStyle !== 'python' || !p.slowMo) fail(iter, 'style', [p.codeStyle, p.slowMo]);
    if (!p.wrapper || (p.wrapper.headLines||[]).some((h)=>/[A-Za-z]/.test(typeof h==='string'?h:h.text||''))) fail(iter, 'wrapper-filler', p.wrapper);
    const seen = [];
    for (const line of p.lines) {
      if (line.blank) continue;
      stats.lines++;
      const lyric = line.chunks.filter((c) => c.w != null);
      stats.words += lyric.length;
      if (lyric.length > 3) fail(iter, 'max-words', lyric.length);
      if (![1, 2].includes(line.indent)) fail(iter, 'indent', line.indent);
      if (line.indent === 2) stats.indent2++;
      const text = line.chunks.map((c) => c.text).join('');
      const rendered = text.length + line.indent * 4;
      stats.maxLine = Math.max(stats.maxLine, rendered);
      if (rendered > 35) {
        if (lyric.length === 1) stats.longSingle++;
        else fail(iter, 'line-too-long', [rendered, text]);
      }
      // 'for for' tabhi aayega jab lyric me hi do baar for ho (exact words).
      // v77 lyrics-only: structural chunk me koi letter nahi hoga
      for (const c of line.chunks) if (c.w == null && /[A-Za-z]/.test(c.text)) fail(iter, 'filler-word', text);
      if (line.error) fail(iter, 'error-pill', line.error);
      if (text.startsWith('#')) stats.comment++;
      if (line.error) stats.assert++;
      for (const c of lyric) {
        seen.push(c.w[0]);
        const exp = words[c.w[0]].start - start;
        if (Math.abs(c.t0 - exp) > 0.011) fail(iter, 'lyric-t0', [c.t0, exp]);
      }
      for (const c of line.chunks) {
        if (!c.ct || c.ct.length !== c.text.length) { fail(iter, 'ct-length', c.text); continue; }
        for (let i = 0; i < c.ct.length; i++) {
          if (i && c.ct[i] < c.ct[i - 1] - 0.001) fail(iter, 'ct-monotonic', c.text);
          if (c.ct[i] < c.t0 - 0.001 || c.ct[i] > c.t1 + 0.001) fail(iter, 'ct-window', [c.text, c.ct[i], c.t0, c.t1]);
        }
      }
      for (let i = 1; i < line.chunks.length; i++) {
        if (line.chunks[i].t0 < line.chunks[i - 1].t1 - 0.011) {
          fail(iter, 'chunk-overlap', [line.chunks[i - 1].text, line.chunks[i].text,
            line.chunks[i - 1].t1, line.chunks[i].t0]);
        }
      }
    }
    if (JSON.stringify(seen) !== JSON.stringify(words.map((_, i) => i))) {
      fail(iter, 'word-order', [seen.length, words.length]);
    }
    stats.autocomplete += (p.events || []).filter((e) => e.type === 'autocomplete').length;
  } catch (e) {
    fail(iter, 'throw', e.message);
  }
}

// Reel look static guard: trend preset + app defaults + keys storage.
const trend = presets.presets.trend;
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const engine = fs.readFileSync(path.join(root, 'engine.js'), 'utf8');
const staticChecks = {
  trendLabel: /love_me_not\.py/.test(trend.label || ''),
  trendFont64: trend.font && trend.font.size === 64,
  trendPurpleBand: /124,93,250/.test((trend.colors || {}).band || ''),
  trendDof: !!(trend.fx && trend.fx.dofPx),
  bubbleDefaultOff: /bubbleOn: localStorageGet\('lcv_bubble_emoji'\) === '1'/.test(app),
  particlesOffTrend: /trend:\s*\{ preset: 'trend', particles: false/.test(app),
  keysStorageKept: app.includes('lcv_api_keys_v1'),
  newStyles: ['rosewave','oceanrain','neonmass','sunsetlofi'].every((n)=>presets.order.includes(n)&&presets.presets[n].fx.beatRing),
  moodStyles: /romantic:\s*\{ template: 'romantic', preset: 'rosewave'/.test(app),
  noKeyClear: !/localStorage\.(removeItem|clear)\s*\(/.test(app + engine),
};
for (const [k, v] of Object.entries(staticChecks)) if (!v) fail('static', k, false);

console.log('REEL1000 stats', JSON.stringify(stats));
console.log('REEL1000 static', JSON.stringify(staticChecks));
if (fails.length) {
  console.log('REEL1000 FAIL', JSON.stringify(fails.slice(0, 20), null, 2));
  process.exit(1);
}
console.log('REEL1000 PASS 1000/1000 exact-words indent typing duration reel-look keys-safe');
