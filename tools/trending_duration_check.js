// v75 trending duration check: video trending hook/chorus ki asal
// lambai ka, par hamesha 30s+ — hook chhota toh 30s pura, hook lamba
// toh utna hi. Pure logic (synced.js)
// + app wiring static check. Chalao: node tools/trending_duration_check.js
'use strict';
const fs = require('fs');
const path = require('path');
const Synced = require(path.join(__dirname, '..', 'synced.js'));
const L = (t, text) => ({ t, text });
let fail = 0;
const check = (name, cond, extra) => {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' ' + extra : ''));
  if (!cond) fail++;
};

// 1) Chorus 21s ka hai toh aas-paas jod kar duration 30s (30s+ rule)
let seg = Synced.trendingSegment([
  L(0, 'intro line one here'), L(5, 'verse alpha bravo charlie'),
  L(10, 'verse delta echo foxtrot'),
  L(60, 'hook tum hi ho mera'), L(66, 'hook dil ka sukoon hai'),
  L(72, 'hook tum hi ho mera'), L(78, 'hook dil ka sukoon hai'),
  L(95, 'verse golf hotel india'),
  L(120, 'hook tum hi ho mera'), L(126, 'hook dil ka sukoon hai'),
  L(132, 'hook tum hi ho mera'), L(138, 'hook dil ka sukoon hai'),
], 180);
check('chorus-21s-becomes-30plus', seg && seg.len >= 30 && seg.len <= 40 && seg.hookLines >= 2, JSON.stringify(seg));

// 2) Chorus 37s ka hai toh duration ~37s (30 par kata nahi)
const chorus37 = [];
for (let r = 0; r < 2; r++) {
  const base = r === 0 ? 50 : 150;
  ['hook line alpha bravo', 'hook line charlie delta', 'hook line echo foxtrot',
   'hook line golf hotel', 'hook line india juliet', 'hook line kilo lima']
    .forEach((t, i) => chorus37.push(L(base + i * 7, t)));
}
seg = Synced.trendingSegment([
  L(0, 'verse one two three'), L(8, 'verse four five six'), L(16, 'verse seven eight nine'),
  ...chorus37.slice(0, 6), L(100, 'verse ten eleven twelve'), ...chorus37.slice(6),
], 220);
check('chorus-37s', seg && seg.len >= 34 && seg.len <= 40, JSON.stringify(seg));

// 3) Chhota hook (8s) aas-paas ki lines se kam-se-kam 30s hoga
seg = Synced.trendingSegment([
  L(0, 'verse alpha bravo charlie'), L(6, 'verse delta echo foxtrot'),
  L(40, 'hook chhota sa pal'), L(44, 'hook chhota sa pal'),
  L(48, 'after line golf hotel'), L(54, 'after line india juliet'),
  L(90, 'verse kilo lima mike'), L(120, 'hook chhota sa pal'), L(124, 'hook chhota sa pal'),
], 160);
check('short-hook-expand-30plus', seg && seg.len >= 30 && seg.len <= 42, JSON.stringify(seg));

// 4) Bahut lamba chorus (75s+) 60s par rukega, line boundary par
const longChorus = [];
for (let r = 0; r < 2; r++) {
  const base = r === 0 ? 40 : 200;
  for (let i = 0; i < 13; i++) longChorus.push(L(base + i * 6, 'hook repeated line number ' + i));
}
seg = Synced.trendingSegment([L(0, 'verse alpha bravo charlie'), ...longChorus], 320);
check('long-chorus-cap60', seg && seg.len <= 60 && seg.len >= 45, JSON.stringify(seg));

// 5) Repeat nahi: ghana phrase-section bhi 30s+ karke dega
seg = Synced.trendingSegment([
  L(0, 'slow intro line here'), L(9, 'slow second line here'),
  L(30, 'dense alpha bravo charlie delta'), L(34, 'dense echo foxtrot golf hotel'),
  L(38, 'dense india juliet kilo lima'), L(42, 'dense mike november oscar papa'),
  L(46, 'dense quebec romeo sierra tango'),
  L(70, 'slow outro line here'), L(79, 'slow last line here'),
], 120);
check('dense-phrase-30plus', seg && seg.reason === 'dense-phrase' && seg.len >= 30 && seg.len <= 40, JSON.stringify(seg));

// 6) Chorus halki variation ke saath bhi pehchana jayega
seg = Synced.trendingSegment([
  L(0, 'verse alpha bravo charlie'), L(7, 'verse delta echo foxtrot'),
  L(55, 'tum hi ho mere dil ka sukoon'), L(61, 'tum hi ho meri har dua'),
  L(67, 'tum hi ho mere dil ka sukoon'), L(73, 'tum hi ho meri har dua hai'),
  L(95, 'verse golf hotel india'),
  L(130, 'tum hi ho mere dil ka sukoon'), L(136, 'tum hi ho meri har dua'),
], 190);
check('chorus-variation-30plus', seg && seg.reason === 'chorus-repeat' && seg.hookLines >= 3 && seg.len >= 30, JSON.stringify(seg));

// 6b) Hook akela bade gap ke beech: gap ke paar jod kar bhi 30s+
seg = Synced.trendingSegment([
  L(0, 'verse alpha bravo charlie'), L(6, 'verse delta echo foxtrot'),
  L(50, 'hook akela pal hai'), L(55, 'hook akela pal hai'),
  L(95, 'verse golf hotel india'), L(101, 'verse juliet kilo lima'),
  L(140, 'hook akela pal hai'), L(145, 'hook akela pal hai'),
], 180);
check('gap-cross-30plus', seg && seg.len >= 30, JSON.stringify(seg));

// 6c) minLen chhota bolne par bhi 30s se neeche nahi
seg = Synced.trendingSegment([
  L(0, 'verse alpha bravo charlie'), L(6, 'verse delta echo foxtrot'),
  L(40, 'hook chhota sa pal'), L(44, 'hook chhota sa pal'),
  L(48, 'after line golf hotel'), L(54, 'after line india juliet'),
  L(90, 'verse kilo lima mike'), L(120, 'hook chhota sa pal'), L(124, 'hook chhota sa pal'),
], 160, { minLen: 10 });
check('minlen-floor-30', seg && seg.len >= 30, JSON.stringify(seg));

// 6d) Gaana khud 30s se chhota: pura gaana hi max (30s banana impossible)
seg = Synced.trendingSegment([
  L(0, 'hook chhota gaana hai'), L(5, 'hook chhota gaana hai'),
  L(10, 'verse alpha bravo charlie'), L(15, 'hook chhota gaana hai'),
], 22);
check('short-song-full', seg && seg.len <= 22 && seg.len >= 18, JSON.stringify(seg));

// 7) Synced lines hi kam hon toh null (jhootha duration nahi)
check('sparse-null', Synced.trendingSegment([L(0, 'a b c'), L(5, 'd e f')], 60) === null);
check('empty-null', Synced.trendingSegment([], 60) === null);

// 8) App wiring: trending button/task segment lagaye, manual jeete, keys safe
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
check('wiring-apply', app.includes('applyTrendingSegment') && app.includes('SyncedLyrics.trendingSegment'));
check('wiring-button', /S\.trendingPart = true; S\.trendingPending = true/.test(app));
check('wiring-manual-wins', (app.match(/clearTrendingPart\(\)/g) || []).length >= 6);
check('wiring-llm-guard', app.includes('local.trendingPart'));
check('wiring-30plus-fallback', app.includes('Math.max(30, S.len || 30)'));
check('synced-30plus-floor', fs.readFileSync(path.join(__dirname, '..', 'synced.js'), 'utf8').includes('Math.max(30, opts.minLen || 30)'));
check('keys-safe', app.includes('lcv_api_keys_v1') && !/localStorage\.(removeItem|clear)/.test(app));

if (fail) { console.log('TRENDING_DURATION_FAIL ' + fail); process.exit(1); }
console.log('TRENDING_DURATION_PASS always-30plus hook-len manual-wins keys-safe');
