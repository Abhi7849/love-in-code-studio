/* Love in Code Studio — video filters (v85, backend only).
   Frontend par kuch naya nahi dikhta: gaane ke mood/type se filter
   khud background me select hota hai. Preview (CSS) aur export
   (canvas) dono me same filter lagta hai. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LCVFilters = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // overlay types: vignette, grain, leak, flare, scan, halftone, tint, none
  var GROUPS = [
    ['Film & Vintage', [
      ['kodak-portra', 'Kodak Portra', 'sepia(.22) saturate(1.12) contrast(1.02) brightness(1.05) hue-rotate(-6deg)', 'grain', 'rgba(255,190,120,.14)'],
      ['kodak-gold', 'Kodak Gold', 'sepia(.32) saturate(1.28) contrast(1.05) brightness(1.04) hue-rotate(-10deg)', 'grain', 'rgba(255,170,60,.18)'],
      ['fujifilm-superia', 'Fujifilm Superia', 'saturate(1.22) contrast(1.06) hue-rotate(14deg) brightness(1.02)', 'grain', 'rgba(90,220,170,.12)'],
      ['polaroid', 'Polaroid', 'sepia(.28) saturate(.82) contrast(.92) brightness(1.12)', 'vignette', 'rgba(255,240,210,.20)'],
      ['sepia', 'Sepia', 'sepia(.85) saturate(.75) contrast(1.02) brightness(1.02)', 'vignette', 'rgba(160,110,50,.16)'],
      ['disposable', 'Disposable Camera', 'sepia(.18) saturate(1.35) contrast(1.14) brightness(1.08)', 'grain', 'rgba(255,210,140,.12)'],
      ['vhs', 'VHS / 90s Camcorder', 'saturate(1.25) contrast(1.08) brightness(1.03) hue-rotate(-8deg) blur(.4px)', 'scan', 'rgba(80,120,255,.10)'],
      ['super8', 'Super 8', 'sepia(.45) saturate(.9) contrast(1.06) brightness(1.05)', 'grain', 'rgba(255,180,90,.20)'],
    ]],
    ['Cinematic LUTs', [
      ['teal-orange', 'Teal & Orange', 'saturate(1.32) contrast(1.14) hue-rotate(-12deg)', 'tint', 'rgba(0,150,170,.14)'],
      ['bleach-bypass', 'Bleach Bypass', 'saturate(.45) contrast(1.32) brightness(1.06)', 'vignette', 'rgba(200,210,220,.10)'],
      ['day-for-night', 'Day for Night', 'brightness(.62) contrast(1.12) saturate(.7) hue-rotate(18deg)', 'tint', 'rgba(20,40,120,.28)'],
      ['cyberpunk', 'Cyberpunk / Neon', 'saturate(1.65) contrast(1.22) hue-rotate(24deg) brightness(1.05)', 'tint', 'rgba(255,0,180,.14)'],
      ['blockbuster', 'Blockbuster / IMAX', 'saturate(1.22) contrast(1.18) brightness(1.03)', 'vignette', 'rgba(0,0,0,.12)'],
    ]],
    ['Moody & Aesthetic', [
      ['dark-moody', 'Dark & Moody', 'brightness(.78) contrast(1.22) saturate(.78)', 'vignette', 'rgba(0,0,0,.30)'],
      ['nordic', 'Nordic / Desaturated', 'saturate(.55) contrast(1.02) brightness(1.06) hue-rotate(8deg)', 'tint', 'rgba(170,200,220,.14)'],
      ['light-airy', 'Light & Airy', 'brightness(1.22) contrast(.88) saturate(.9)', 'tint', 'rgba(255,250,235,.18)'],
      ['matte-faded', 'Matte / Faded', 'contrast(.82) brightness(1.1) saturate(.78) sepia(.14)', 'tint', 'rgba(230,220,200,.16)'],
      ['pastel', 'Pastel / Cotton Candy', 'brightness(1.14) contrast(.9) saturate(1.08) hue-rotate(-14deg)', 'tint', 'rgba(255,170,220,.18)'],
    ]],
    ['Lighting & Optical', [
      ['golden-hour', 'Golden Hour', 'sepia(.3) saturate(1.3) brightness(1.1) hue-rotate(-12deg)', 'leak', 'rgba(255,160,50,.30)'],
      ['halation', 'Halation / Mist', 'brightness(1.12) contrast(.9) saturate(1.05) blur(.5px)', 'flare', 'rgba(255,220,190,.24)'],
      ['light-leaks', 'Light Leaks', 'saturate(1.2) brightness(1.08) contrast(1.04)', 'leak', 'rgba(255,110,80,.34)'],
      ['lens-flare', 'Lens Flare / Bokeh', 'brightness(1.1) contrast(1.06) saturate(1.18)', 'flare', 'rgba(170,210,255,.28)'],
      ['vignette', 'Vignette', 'contrast(1.08) saturate(1.08)', 'vignette', 'rgba(0,0,0,.42)'],
    ]],
    ['Black & White', [
      ['noir', 'High-Contrast Noir', 'grayscale(1) contrast(1.45) brightness(.96)', 'vignette', 'rgba(0,0,0,.34)'],
      ['soft-bw', 'Soft / Silky B&W', 'grayscale(1) contrast(.92) brightness(1.12) blur(.3px)', 'tint', 'rgba(240,240,245,.12)'],
      ['infrared', 'Infrared', 'grayscale(.55) invert(.82) hue-rotate(160deg) contrast(1.2) saturate(1.4)', 'tint', 'rgba(255,90,160,.16)'],
    ]],
    ['Stylized / Glitch', [
      ['rgb-split', 'RGB Split', 'saturate(1.45) contrast(1.16)', 'rgb', 'rgba(255,0,90,.16)'],
      ['glitch', 'Glitch / Datamosh', 'saturate(1.5) contrast(1.2) hue-rotate(10deg)', 'glitch', 'rgba(0,255,220,.14)'],
      ['hdr', 'HDR / Clarity', 'contrast(1.34) saturate(1.28) brightness(1.04)', 'none', 'rgba(0,0,0,0)'],
      ['duotone', 'Duotone / Tritone', 'grayscale(.85) contrast(1.18) sepia(.55) hue-rotate(190deg) saturate(1.6)', 'tint', 'rgba(40,60,255,.20)'],
      ['sketch-halftone', 'Sketch / Cartoon / Halftone', 'grayscale(.7) contrast(1.5) brightness(1.14) saturate(1.5)', 'halftone', 'rgba(0,0,0,.18)'],
      ['motion-blur', 'Motion Blur / Velocity', 'saturate(1.25) contrast(1.12) brightness(1.04)', 'motion', 'rgba(255,255,255,.10)'],
    ]],
  ];
  var FILTERS = { none: { id: 'none', name: 'None', group: '', css: 'none', overlay: 'none', tint: 'rgba(0,0,0,0)' } };
  GROUPS.forEach(function (g) {
    g[1].forEach(function (f) { FILTERS[f[0]] = { id: f[0], name: f[1], group: g[0], css: f[2], overlay: f[3], tint: f[4] }; });
  });

  // Gaane ke mood/type se auto filter (backend, frontend par kuch nahi)
  function autoPick(text, mood) {
    var t = ' ' + String(text || '').toLowerCase() + ' ';
    var has = function (words) { return words.split(' ').some(function (w) { return t.indexOf(' ' + w + ' ') >= 0 || t.indexOf(w) >= 0; }); };
    if (has('rap hiphop hip-hop eminem divine badshah raftaar seedhe maut kr$na')) return 'cyberpunk';
    if (has('old classic retro kishore rafi lata mukesh 90s 80s purana')) return 'super8';
    if (has('party dance dj club nacho dhamaka workout gym')) return 'rgb-split';
    if (has('sad dard aansu judai alvida tanha akela bewafa dhokha rona')) return 'dark-moody';
    if (has('lofi lo-fi chill night raat baarish coffee sukoon neend')) return 'matte-faded';
    if (has('attitude king queen boss swag villain mass rowdy gangster')) return 'teal-orange';
    if (has('love pyaar pyar ishq mohabbat dil jaan sanam romantic tum hi ho')) return 'golden-hour';
    if (has('shaam sunset evening subah morning dhoop')) return 'golden-hour';
    if (has('cute baby sweet pastel candy')) return 'pastel';
    var byMood = { romantic: 'golden-hour', sad: 'dark-moody', attitude: 'teal-orange', lofi: 'matte-faded', energetic: 'rgb-split', trend: 'kodak-portra' };
    return byMood[mood] || 'kodak-portra';
  }

  var current = FILTERS['kodak-portra'];
  function setCurrent(id) { if (FILTERS[id]) current = FILTERS[id]; return current; }
  function getCurrent() { return current; }

  // Preview overlay ka CSS background (export canvas se match karta hai)
  function overlayCss(f) {
    f = f || current;
    switch (f.overlay) {
      case 'vignette': return 'radial-gradient(ellipse at center, transparent 52%, ' + f.tint + ' 100%)';
      case 'leak': return 'radial-gradient(circle at 88% 8%, ' + f.tint + ', transparent 55%), radial-gradient(circle at 6% 92%, rgba(255,90,160,.22), transparent 50%)';
      case 'flare': return 'radial-gradient(circle at 78% 18%, ' + f.tint + ', transparent 42%), radial-gradient(circle at 22% 70%, rgba(255,255,255,.16), transparent 36%)';
      case 'scan': return 'repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0 2px, transparent 2px 5px), linear-gradient(90deg, rgba(255,0,80,.10), transparent 30%, transparent 70%, rgba(0,200,255,.10))';
      case 'halftone': return 'radial-gradient(circle, ' + f.tint + ' 1.2px, transparent 1.6px)';
      case 'grain': return 'radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,.20) 100%), linear-gradient(' + f.tint + ',' + f.tint + ')';
      case 'rgb': case 'glitch': return 'linear-gradient(90deg, rgba(255,0,90,.14), transparent 28%, transparent 72%, rgba(0,255,220,.14))';
      case 'motion': return 'linear-gradient(90deg, rgba(255,255,255,.14), transparent 35%, transparent 65%, rgba(255,255,255,.10))';
      case 'tint': return 'linear-gradient(' + f.tint + ',' + f.tint + ')';
      default: return 'none';
    }
  }
  function overlaySize(f) { return (f || current).overlay === 'halftone' ? '7px 7px' : 'auto'; }

  // Export canvas par wahi overlay (deterministic, frame time ke hisaab se)
  function drawOverlay(ctx, W, H, f, t, img) {
    f = f || current; t = Number.isFinite(+t) ? +t : 0;
    if (!ctx || typeof ctx.save !== 'function' || !Number.isFinite(+W) || !Number.isFinite(+H) || W<=0 || H<=0) return;
    if (!f || f.id === 'none') return;
    ctx.save();
    try {
      if ((f.overlay === 'rgb' || f.overlay === 'glitch' || f.overlay === 'motion') && img) {
        var dx = f.overlay === 'motion' ? Math.round(W * 0.012) : Math.round(W * 0.006);
        ctx.globalAlpha = 0.32; ctx.globalCompositeOperation = 'screen';
        try { ctx.filter = f.overlay === 'motion' ? 'blur(2px)' : 'hue-rotate(90deg) saturate(2)'; } catch (e) {}
        ctx.drawImage(img, dx, 0, W, H);
        try { ctx.filter = 'hue-rotate(-90deg) saturate(2)'; } catch (e) {}
        if (f.overlay !== 'motion') ctx.drawImage(img, -dx, 0, W, H);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        try { ctx.filter = 'none'; } catch (e) {}
        if (f.overlay === 'glitch') { // datamosh slices, time se deterministic
          for (var i = 0; i < 7; i++) {
            var y = Math.floor(((Math.sin((Math.floor(t * 8) + i * 13) * 127.1) * 43758.5453) % 1 + 1) % 1 * H);
            var h = Math.max(4, Math.floor(H * 0.02));
            var off = Math.round(Math.sin(i * 7 + Math.floor(t * 8)) * W * 0.02);
            ctx.drawImage(ctx.canvas, 0, y, W, h, off, y, W, h);
          }
        }
      }
      var g;
      if (f.overlay === 'vignette' || f.overlay === 'grain') {
        g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.72);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, f.overlay === 'vignette' ? f.tint : 'rgba(0,0,0,.22)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      if (f.overlay === 'leak' || f.overlay === 'flare') {
        g = ctx.createRadialGradient(W * 0.88, H * 0.08, 0, W * 0.88, H * 0.08, Math.max(W, H) * 0.62);
        g.addColorStop(0, f.tint); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        g = ctx.createRadialGradient(W * 0.08, H * 0.92, 0, W * 0.08, H * 0.92, Math.max(W, H) * 0.5);
        g.addColorStop(0, 'rgba(255,90,160,.20)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      if (f.overlay === 'tint' || f.overlay === 'grain') { ctx.fillStyle = f.tint; ctx.fillRect(0, 0, W, H); }
      if (f.overlay === 'scan') {
        ctx.fillStyle = 'rgba(0,0,0,.20)';
        for (var sy = 0; sy < H; sy += 5) ctx.fillRect(0, sy, W, 2);
      }
      if (f.overlay === 'halftone') {
        ctx.fillStyle = f.tint;
        for (var hy = 3; hy < H; hy += 7) for (var hx = 3; hx < W; hx += 7) { ctx.beginPath(); ctx.arc(hx, hy, 1.2, 0, 6.2832); ctx.fill(); }
      }
      if (f.overlay === 'grain') { // deterministic film grain
        ctx.fillStyle = 'rgba(255,255,255,.05)';
        var seed = Math.floor(t * 24) + 1;
        for (var gi = 0; gi < 700; gi++) {
          var rx = ((Math.sin((seed + gi * 3) * 127.1) * 43758.5453) % 1 + 1) % 1;
          var ry = ((Math.sin((seed + gi * 7) * 311.7) * 12543.123) % 1 + 1) % 1;
          ctx.fillRect(rx * W, ry * H, 1.6, 1.6);
        }
      }
    } catch (e) { /* overlay fail ho toh video phir bhi bane */ }
    ctx.restore();
  }

  return { GROUPS: GROUPS, FILTERS: FILTERS, autoPick: autoPick, setCurrent: setCurrent, getCurrent: getCurrent, overlayCss: overlayCss, overlaySize: overlaySize, drawOverlay: drawOverlay };
});
