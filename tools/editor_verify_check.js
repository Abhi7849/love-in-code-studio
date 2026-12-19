/* Editor grade/crop/transition export verify (v103 path, exporter.js only).
   Behaviour tests for LCVExport.editorFrame: preview/export parity for every
   legitimate (slider-range) value, and finite/in-bounds output for corrupt
   editor state (NaN / Infinity / out-of-range cropZoom, cropX/Y,
   transitionDur, duration, t, grade css). No MP4 download.
   node tools/editor_verify_check.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const E = require(path.join(root, 'exporter.js')).LCVExport;
let pass = 0, fail = 0;
function t(name, cond) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
const near = (a, b) => Math.abs(a - b) < 1e-9;
const F = E && E.editorFrame;
t('editorFrame exported', typeof F === 'function');
if (typeof F !== 'function') { console.log(`editor_verify_check ${pass}/${pass + fail} PASS`); process.exit(1); }

const IW = 1920, IH = 1080, W = 1920;
const base = { css: 'brightness(1.06) contrast(0.98) saturate(1.18)',
  cropZoom: 1.5, cropX: 0.5, cropY: 0.5, transition: 'fade', transitionDur: 0.6, duration: 30 };
const fr = (over, tSec) => F(Object.assign({}, base, over), IW, IH, W, tSec == null ? 15 : tSec);

// ---- Preview parity: crop rect vs app.js fitPreview visible window.
// Preview: scale z, tx=-(z-1)*W*cx -> visible source x0=-tx/z=(z-1)*W*cx/z, width W/z.
for (const z of [1, 1.04, 1.5, 2]) for (const cx of [0, 0.25, 0.5, 1]) for (const cy of [0, 0.5, 1]) {
  const r = fr({ cropZoom: z, cropX: cx, cropY: cy, transition: 'none' });
  t(`crop parity z=${z} cx=${cx} cy=${cy}`,
    near(r.sw, IW / z) && near(r.sh, IH / z) &&
    near(r.sx, (z - 1) * IW * cx / z) && near(r.sy, (z - 1) * IH * cy / z) &&
    r.sx >= 0 && r.sy >= 0 && r.sx + r.sw <= IW + 1e-9 && r.sy + r.sh <= IH + 1e-9);
}

// ---- Preview parity: transition alpha/offset vs app.js transitionAlpha+showAt.
const previewAlpha = (tSec, dur, td) => Math.max(0, Math.min(1, tSec / td, (dur - tSec) / td));
for (const tSec of [0, 0.3, 0.6, 15, 29.4, 29.7, 30]) {
  const a = previewAlpha(tSec, 30, 0.6);
  const fade = fr({ transition: 'fade' }, tSec);
  const slide = fr({ transition: 'slide' }, tSec);
  const zoom = fr({ transition: 'zoom' }, tSec);
  t(`fade alpha t=${tSec}`, near(fade.alpha, a) && fade.slideX === 0 && fade.tZoom === 1);
  t(`slide offset t=${tSec}`, slide.alpha === 1 && near(slide.slideX, (1 - a) * W * 0.06));
  t(`zoom alpha/scale t=${tSec}`, near(zoom.alpha, 0.35 + 0.65 * a) && near(zoom.tZoom, 0.94 + 0.06 * a));
}
t('none transition inert', (() => { const r = fr({ transition: 'none' }, 0);
  return r.alpha === 1 && r.slideX === 0 && r.tZoom === 1; })());
t('grade css valid unchanged', fr({}).css === base.css);

// ---- Robustness: corrupt state must never yield NaN/zero-size/out-of-source
// rect (drawImage NaN = silent bg-only frame, sw=0 = throws) or stuck alpha.
const finiteRect = r => [r.sx, r.sy, r.sw, r.sh, r.alpha, r.slideX, r.tZoom].every(Number.isFinite) &&
  r.sw > 0 && r.sh > 0 && r.alpha >= 0 && r.alpha <= 1;
t('cropX/Y NaN -> centre', (() => { const r = fr({ cropX: NaN, cropY: NaN, transition: 'none' });
  return finiteRect(r) && near(r.sx, (IW - r.sw) / 2) && near(r.sy, (IH - r.sh) / 2); })());
t('cropX/Y null -> centre (old behaviour)', (() => { const r = fr({ cropX: null, cropY: undefined, transition: 'none' });
  return near(r.sx, (IW - r.sw) / 2) && near(r.sy, (IH - r.sh) / 2); })());
t('cropX/Y out-of-range clamped to source', (() => {
  const hi = fr({ cropX: 2, cropY: 99, transition: 'none' });
  const lo = fr({ cropX: -1, cropY: -0.5, transition: 'none' });
  return near(hi.sx + hi.sw, IW) && near(hi.sy + hi.sh, IH) && hi.sx >= 0 &&
    lo.sx === 0 && lo.sy === 0; })());
t('cropZoom NaN/Infinity/0/negative -> 1 (full frame)', [NaN, Infinity, -Infinity, 0, -2, null, 'x']
  .every(z => { const r = fr({ cropZoom: z, transition: 'none' });
    return finiteRect(r) && r.sw === IW && r.sh === IH && r.sx === 0 && r.sy === 0; }));
t('cropZoom huge clamped to slider max 2', (() => { const r = fr({ cropZoom: 50, transition: 'none' });
  return finiteRect(r) && near(r.sw, IW / 2) && near(r.sh, IH / 2); })());
t('transitionDur Infinity/huge -> capped, mid alpha 1',
  [Infinity, 100].every(td => fr({ transitionDur: td }, 15).alpha === 1));
t('transitionDur 0/NaN -> 0.6 default (preview parity)',
  [0, NaN, null].every(td => near(fr({ transitionDur: td }, 0.3).alpha, 0.5)));
t('transitionDur negative -> 0.05 floor (preview parity)',
  near(fr({ transitionDur: -5 }, 0.025).alpha, 0.5));
t('duration NaN/0/Infinity -> no transition, alpha 1',
  [NaN, 0, -3, Infinity].every(d => fr({ duration: d }, 0).alpha === 1));
t('t NaN/Infinity/negative finite alpha',
  [NaN, Infinity, -Infinity, -1, 999].every(tSec => finiteRect(fr({}, tSec))));
t('unknown transition = none (preview parity)', (() => { const r = fr({ transition: 'spin' }, 0);
  return r.alpha === 1 && r.slideX === 0 && r.tZoom === 1; })());
t('missing eg -> full frame alpha 1', (() => { const r = F(null, IW, IH, W, 0);
  return finiteRect(r) && r.sw === IW && r.alpha === 1 && r.css === ''; })());

// ---- Grade css: invalid css must be dropped (an invalid ctx.filter
// assignment is ignored wholesale, losing even the base grade), valid
// editorGradeCss() output passes, out-of-slider values clamp.
t('css NaN dropped', fr({ css: 'brightness(NaN) contrast(1) saturate(1)' }).css === '');
t('css junk/injection dropped', fr({ css: 'url(#x)' }).css === '' &&
  fr({ css: 'brightness(1);background:red' }).css === '' && fr({ css: 42 }).css === '');
t('css out-of-range clamped to slider bounds',
  fr({ css: 'brightness(9) contrast(0) saturate(99)' }).css ===
    'brightness(1.5) contrast(0.5) saturate(2)');
t('css percent + extra valid fn kept',
  fr({ css: 'brightness(106%) hue-rotate(20deg)' }).css === 'brightness(106%) hue-rotate(20deg)');

// ---- Deterministic fuzz over corrupt values: rect/alpha always sane.
let seed = 123456789;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const junk = [NaN, Infinity, -Infinity, null, undefined, 'x', '', -10, 0, 0.5, 1, 2, 100, 1e9];
const pick = () => junk[Math.floor(rnd() * junk.length)];
let fuzzOk = true;
for (let i = 0; i < 2000 && fuzzOk; i++) {
  const r = F({ css: pick(), cropZoom: pick(), cropX: pick(), cropY: pick(),
    transition: ['fade', 'slide', 'zoom', 'none', 'spin', null][Math.floor(rnd() * 6)],
    transitionDur: pick(), duration: pick() }, IW, IH, W, pick());
  // Rect may extend past source only via zoom-transition shrink (tZoom<1,
  // preview scale<1 parity); it must always overlap the source and be finite.
  fuzzOk = finiteRect(r) && r.sx < IW && r.sx + r.sw > 0 && r.sy < IH && r.sy + r.sh > 0 &&
    r.sw <= IW / 0.94 + 1e-9 && r.sh <= IH / 0.94 + 1e-9;
}
t('fuzz 2000 corrupt states finite/in-bounds', fuzzOk);

// ---- Wiring: drawStage actually uses the helper + v103 surface preserved.
const exp = fs.readFileSync(path.join(root, 'exporter.js'), 'utf8');
t('drawStage uses editorFrame', /editorFrame\(eg, iw, ih, ctx\.canvas\.width, t\)/.test(exp));
t('v103 surface kept', exp.includes('root.LCVEditorGrade') && exp.includes('eg.cropZoom') &&
  exp.includes("eg.transition === 'slide'") && exp.includes("eg.transition === 'zoom'") &&
  exp.includes('ctx.drawImage(img, sx, sy, sw, sh'));

console.log(`editor_verify_check ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
