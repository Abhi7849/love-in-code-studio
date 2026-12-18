#!/usr/bin/env node
/*
 * Love in Code Studio — Writing Visible Check (v73, backend tool)
 * "Writing gayab kyu ho raha hai" bug ka retest: asli engine.js ko
 * fake-DOM me chala kar har frame (30fps) check karta hai —
 * khaali active band nahi, blank line active nahi, purani lines
 * blur/fade se gayab nahi, desktop par poori line fit, autocomplete
 * writing zyada der nahi dhakta, outro zoom/fade halka.
 * Run: node tools/writing_visible_check.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const core = require(path.join(root, 'lcv-core.js'));
const presets = JSON.parse(fs.readFileSync(path.join(root, 'presets.json'), 'utf8'));

// ---- minimal fake DOM (engine ke liye kaafi) ----
let registry = {};
class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.style = {};
    this.classList = { add() {}, toggle() {}, remove() {} };
    this._innerHTML = ''; this.textContent = ''; this.className = '';
  }
  set innerHTML(v) {
    this._innerHTML = v;
    if (v.includes('class="ln"')) this.children = [new El('span'), new El('span'), new El('span')];
    for (const m of v.matchAll(/id="([^"]+)"/g)) if (!registry[m[1]]) registry[m[1]] = new El('div');
    if (v.includes('lcv-aurora') && registry['lcv-aurora']) registry['lcv-aurora'].children = [new El('i'), new El('i'), new El('i')];
  }
  get innerHTML() { return this._innerHTML; }
  appendChild(c) { this.children.push(c); return c; }
  removeChild() {}
  insertAdjacentHTML(pos, html) { this.innerHTML = (this._innerHTML || '') + html; }
  querySelector(sel) {
    if (sel.startsWith('#')) { const id = sel.slice(1); if (!registry[id]) registry[id] = new El('div'); return registry[id]; }
    return new El('div');
  }
  querySelectorAll() { return []; }
  getBoundingClientRect() {
    const m = /font:(\d+(?:\.\d+)?)px/.exec(this.style.cssText || '');
    const fs2 = m ? +m[1] : 40;
    return { width: 50 * fs2 * 0.6 };
  }
  getContext() { return { clearRect() {}, fillText() {} }; }
  setAttribute(k, v) { this[k] = v; }
  getAttribute(k) { return this[k]; }
}
global.document = { createElement: (t) => new El(t) };
const LCV = require(path.join(root, 'engine.js'));

const fails = [];
const check = (cond, msg) => { if (!cond) fails.push(msg); };
const stripTags = (h) => String(h || '').replace(/<[^>]+>/g, '').trim();

// Tum Hi Ho jaisa case: lambe gap (blank lines), lambi line, chorus
function buildWords() {
  const W = (w, s, e, line) => ({ w, start: s + 201, end: e + 201, line });
  return [
    W('Mmm', 0.4, 2.0, 0),
    W('Kyun', 3.4, 3.8, 1), W('ki', 3.8, 4.0, 1), W('tum', 4.0, 4.4, 1), W('hi', 4.4, 4.7, 1), W('ho', 4.7, 5.4, 1),
    W('Ab', 7.8, 8.1, 2), W('tum', 8.1, 8.5, 2), W('hi', 8.5, 8.8, 2), W('ho', 8.8, 9.5, 2),
    W('Zindagi', 10.2, 10.9, 3), W('ab', 10.9, 11.2, 3), W('tum', 11.2, 11.6, 3), W('hi', 11.6, 11.9, 3), W('ho', 11.9, 12.8, 3),
    W('Chain', 14.5, 15.0, 4), W('bhi', 15.0, 15.4, 4), W('mera', 15.4, 15.9, 4), W('dard', 15.9, 16.4, 4), W('bhi', 16.4, 16.9, 4),
    W('Meri', 18.5, 19.0, 5), W('aashiqui', 19.0, 19.8, 5), W('ab', 19.8, 20.1, 5), W('tum', 20.1, 20.5, 5), W('hi', 20.5, 20.8, 5), W('ho', 20.8, 21.8, 5),
    W('Kyun', 23.5, 23.9, 6), W('ki', 23.9, 24.1, 6), W('tum', 24.1, 24.5, 6), W('hi', 24.5, 24.8, 6), W('ho', 24.8, 26.5, 6),
  ];
}

function runCase(label, W2, H2, desktop) {
  registry = {};
  const words = buildWords();
  const mp = core.makeProject({ words, presets, preset: 'trend', start: 201, dur: 30, title: 'Arijit Singh Tum Hi Ho', width: W2, height: H2, fps: 30, codeStyle: 'python' });
  if (desktop) {
    mp.project.desktop = true;
    mp.project.style = { layout: 'ide', family: 'ide', cam: { tilt: { y: 0, x: 0, z: 0 }, baseTilt: { y: 0, x: 0, z: 0 }, drift: 0, shake: 0, kick: 0.3, punch: 0.038 }, font: { size: 40, lineH: 64, charsAcross: 34 } };
  }
  core.attachTypingSchedule(mp.project, words.map((w) => ({ ...w, start: w.start - 201, end: w.end - 201 })));
  const rootEl = new El('div');
  const lcv = LCV.create(mp.project, rootEl);
  const info = lcv.info;
  check(info.zo >= info.zf * 0.73, label + ': outro zoom zyada chhota zo=' + info.zo + ' zf=' + info.zf);
  if (desktop) {
    const SIDE = Math.round(W2 * 0.19);
    const codeEnd = SIDE + 170 + info.longest * info.cw * info.zf;
    check(codeEnd <= W2 - 10, label + ': lambi line right se cut hogi, end=' + Math.round(codeEnd) + ' W=' + W2);
    check(info.zf * info.LH <= (H2 - 44) / 6.5, label + ': desktop rows bahut kam dikhenge');
  }
  for (const ev of mp.project.events || []) {
    if (ev.type === 'autocomplete') check(ev.dur <= 1.4, label + ': autocomplete dur zyada ' + ev.dur);
  }
  let frames = 0, emptyActive = 0, blankActive = 0, faded = 0, blurred = 0; const emptyAt = [];
  for (let f = 0; f <= 30 * 30; f++) {
    const t = f / 30;
    lcv.renderFrame(t);
    frames++;
    const rowsEl = registry['lcv-rows'];
    const rowEls = rowsEl ? rowsEl.children : [];
    const actEl = rowEls.find((r) => r.style.display === 'block' && /\bact\b/.test(r.className));
    if (t >= 0.45) { // pehla lyric word 0.4s par aata hai, usse pehle khaali editor sahi hai
      if (!actEl) { emptyActive++; continue; }
      const txt = stripTags(actEl.children[2] && actEl.children[2].innerHTML);
      if (!txt) { emptyActive++; if (emptyAt.length < 8) emptyAt.push(+t.toFixed(3)+':'+(actEl.className)+'|'+String(actEl.children[2]&&actEl.children[2].innerHTML).slice(0,80)); }
      if (+actEl.style.opacity !== 1) faded++;
      if (/blur\(/.test(actEl.style.filter || '')) blurred++;
    }
    for (const r of rowEls) {
      if (r.style.display !== 'block') continue;
      const txt = stripTags(r.children[2] && r.children[2].innerHTML);
      if (txt && r.style.opacity != null && +r.style.opacity < 0.66) faded++;
      const bm = /blur\(([\d.]+)px\)/.exec(r.style.filter || '');
      if (txt && bm && +bm[1] > 1.36) blurred++;
    }
    // layout level: act kabhi blank nahi
    const { rows, act } = info.layoutRows(t);
    if (rows[act] && rows[act].line.blank) blankActive++;
  }
  check(emptyActive === 0, label + ': khaali active band frames=' + emptyActive + ' at=' + emptyAt.join(','));
  check(blankActive === 0, label + ': blank line active frames=' + blankActive);
  check(faded === 0, label + ': writing fade frames=' + faded);
  check(blurred === 0, label + ': writing blur frames=' + blurred);
  return { frames, zf: +info.zf.toFixed(3), zo: +info.zo.toFixed(3), longest: info.longest };
}

const desk = runCase('desktop1920', 1920, 1080, true);
const phone = runCase('phone1080', 1080, 1920, false);
const desk480 = runCase('desktop854', 854, 480, true);

// static caps (motion blur / fade / popup) + keys safe + version
const engine = fs.readFileSync(path.join(root, 'engine.js'), 'utf8');
check(!engine.includes('Math.max(0.38'), 'engine: purana dofFade floor 0.38 bacha hai');
check(!engine.includes('Math.min(14 * K') && !engine.includes('Math.min(22 * K'), 'engine: purana motion-blur cap bacha hai');
check(engine.includes('width:580px'), 'engine: autocomplete chhota nahi');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
check(app.includes('lcv_api_keys_v1'), 'keys storage naam gayab');
check(!/removeItem\(['"]lcv_api_keys/.test(app) && !/localStorage\.clear/.test(app), 'keys delete call mila');
const ver = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
check(+ver.version >= 73, 'version.json 73 se peeche: ' + ver.version);
for (const fn of ['index.html', 'app.js', 'sw.js']) {
  const s = fs.readFileSync(path.join(root, fn), 'utf8');
  check(s.includes('?v=' + ver.version), fn + ' me current ?v=' + ver.version + ' nahi');
}

if (fails.length) {
  console.error('WRITING_VISIBLE_FAIL\n' + fails.join('\n'));
  process.exit(1);
}
console.log('WRITING_VISIBLE_PASS desktop=' + JSON.stringify(desk) + ' phone=' + JSON.stringify(phone) + ' desktop480=' + JSON.stringify(desk480) + ' emptyActive=0 blankActive=0 fade=0 blur=0 keys-safe v' + ver.version);
