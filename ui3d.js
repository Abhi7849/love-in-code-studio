/* LOVE IN CODE STUDIO v91 — premium 3D UI layer (lightweight canvas+CSS).
   Logic ko haath nahi: sirf visual layer. Orb asal CIPHER status (#cipherstatus,
   architecture.js task manager) + export/result state se chalta hai, fake
   activity nahi. Music viz asal waveform canvas (#wave, decoded audio peaks)
   ke playhead ke aas-paas ke columns se banta hai. Reduced-motion / weak
   device / app hidden par animation band ya halka. */
(function (root) {
  'use strict';
  var STATES = ['IDLE', 'THINKING', 'RESEARCHING', 'PROCESSING', 'TESTING', 'COMPLETED', 'ERROR'];
  function mapCipherStatus(text, ctx) {
    ctx = ctx || {};
    if (ctx.error) return 'ERROR';
    if (ctx.exporting) return 'PROCESSING';
    if (ctx.result) return 'COMPLETED';
    var t = String(text || '').toUpperCase();
    if (/CHECK|ERROR|FAIL/.test(t)) return 'ERROR';
    if (/RESEARCH/.test(t)) return 'RESEARCHING';
    if (/TEST/.test(t)) return 'TESTING';
    if (/ANALYS|THINK|PLANNING/.test(t)) return 'THINKING';
    if (/WAITING|PROCESS|EXECUT/.test(t)) return 'PROCESSING';
    if (/COMPLET|DONE/.test(t)) return 'COMPLETED';
    return 'IDLE'; // AI READY
  }
  function particleCount(w, opts) {
    opts = opts || {};
    if (opts.reducedMotion || opts.saveData) return 0;
    var base = w < 640 ? 26 : w < 1024 ? 48 : 80;
    if (opts.weak) base = Math.round(base / 2);
    if (opts.tier === 'low') base = Math.round(base / 2);
    if (opts.tier === 'off') return 0;
    return base;
  }
  function fpsTier(fps, current) {
    if (fps >= 50) return current === 'off' ? 'low' : (current || 'high');
    if (fps >= 30) return 'low';
    return 'off';
  }
  function tilt(rect, x, y, maxDeg) {
    maxDeg = maxDeg || 7;
    if (!rect || !rect.width || !rect.height) return { rx: 0, ry: 0 };
    var px = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
    var py = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
    return { rx: +((0.5 - py) * maxDeg * 2).toFixed(2), ry: +((px - 0.5) * maxDeg * 2).toFixed(2), px: px, py: py };
  }
  /* Waveform columns (0..1 heights) -> viz bars + beat energy. Pure, testable. */
  function barsFromColumns(cols, n) {
    n = n || 28;
    if (!cols || !cols.length) return { bars: new Array(n).fill(0), energy: 0, beat: 0 };
    var bars = [], sum = 0, peak = 0;
    for (var i = 0; i < n; i++) {
      var idx = Math.min(cols.length - 1, Math.floor(i * cols.length / n));
      var v = Math.max(0, Math.min(1, +cols[idx] || 0));
      bars.push(+v.toFixed(3)); sum += v; if (v > peak) peak = v;
    }
    var energy = sum / n;
    return { bars: bars, energy: +energy.toFixed(3), beat: +(peak > 0.72 && peak - energy > 0.28 ? peak : 0).toFixed(3) };
  }
  var api = { STATES: STATES, mapCipherStatus: mapCipherStatus, particleCount: particleCount,
    fpsTier: fpsTier, tilt: tilt, barsFromColumns: barsFromColumns };
  root.LCVUi3d = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)');
  function isOpen() { return document.visibilityState === 'visible'; }
  function weakDevice() {
    return (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
      (navigator.deviceMemory && navigator.deviceMemory <= 2);
  }

  function init() {
    var hero = document.querySelector('.hero');
    if (!hero || document.getElementById('cipherorb')) return;
    document.body.classList.add('ui3d');
    if (reduced.matches) document.body.classList.add('ui3d-reduced');

    /* --- Hero: particles canvas + CIPHER orb + music viz canvas --- */
    var canvas = document.createElement('canvas');
    canvas.id = 'herofx'; canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);
    var orbWrap = document.createElement('div');
    orbWrap.className = 'orb-wrap';
    orbWrap.innerHTML =
      '<div id="cipherorb" role="img" aria-label="CIPHER CORE status: IDLE" data-state="IDLE">' +
      '<span class="orb-core"></span><span class="orb-ring r1"></span><span class="orb-ring r2"></span>' +
      '<span class="orb-spark s1"></span><span class="orb-spark s2"></span><span class="orb-spark s3"></span></div>' +
      '<div class="orb-label">CIPHER CORE <b id="orbstate">IDLE</b></div>' +
      '<canvas id="musicviz" height="44" aria-hidden="true"></canvas>';
    hero.appendChild(orbWrap);

    /* --- 3D cards: existing sections par le jate hain, naya tab/option nahi --- */
    var cards = [
      ['✍️', 'Lyrics Studio', '#s2', 'songsearch'],
      ['🎵', 'Music Studio', '#s2', 'trendingbtn'],
      ['🎬', 'Video Editor', '#s5', 'play'],
      ['🎧', 'Audio Tools', '#s2', 'pick'],
      ['✨', 'Effects Library', '#s3', null],
      ['🧠', 'CIPHER CORE', '#advancedbox', null]
    ];
    var strip = document.createElement('nav');
    strip.className = 'cards3d'; strip.setAttribute('aria-label', 'Studio sections');
    cards.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'card3d'; b.dataset.target = c[2];
      b.setAttribute('aria-label', c[1] + ' section par jao');
      b.innerHTML = '<span class="card3d-ico" aria-hidden="true">' + c[0] + '</span><b>' + c[1] + '</b>';
      b.addEventListener('click', function () {
        var el = document.querySelector(c[2]);
        if (!el) return;
        if (el.tagName === 'DETAILS') el.open = true;
        el.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
        var focusEl = c[3] && document.getElementById(c[3]);
        if (focusEl && !focusEl.disabled) setTimeout(function () { try { focusEl.focus({ preventScroll: true }); } catch (e) {} }, reduced.matches ? 0 : 450);
      });
      strip.appendChild(b);
    });
    /* v120 order: hero -> 6 cards -> Task panel (cards Task ke upar) */
    var cardSlot = document.getElementById('cardslot');
    if (cardSlot) cardSlot.replaceWith(strip); else hero.after(strip);

    /* --- Orb state: asal CIPHER status + export/result --- */
    var orb = document.getElementById('cipherorb'), orbState = document.getElementById('orbstate');
    var statusEl = document.getElementById('cipherstatus');
    function syncOrb() {
      var exp = document.getElementById('expbox'), res = document.getElementById('result');
      var errLog = document.getElementById('errorlog');
      var st = mapCipherStatus(statusEl && statusEl.textContent, {
        exporting: !!(exp && !exp.hidden),
        result: !!(res && !res.hidden),
        error: !!(errLog && /❌|Error:/.test(errLog.textContent || ''))
      });
      if (orb.dataset.state !== st) {
        orb.dataset.state = st; orbState.textContent = st;
        orb.setAttribute('aria-label', 'CIPHER CORE status: ' + st);
      }
    }
    if (statusEl && window.MutationObserver) {
      new MutationObserver(syncOrb).observe(statusEl, { childList: true, characterData: true, subtree: true });
    }
    ['expbox', 'result'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && window.MutationObserver) new MutationObserver(syncOrb).observe(el, { attributes: true, attributeFilter: ['hidden'] });
    });
    syncOrb();

    /* --- Tilt + magnetic + cursor (desktop fine pointer hi) --- */
    if (finePointer.matches && !reduced.matches) {
      document.querySelectorAll('.card3d,.chip,.agent-card,.variant-card').forEach(function (el) { el.classList.add('tilt'); });
      document.addEventListener('pointermove', function (e) {
        var el = e.target.closest && e.target.closest('.tilt');
        document.querySelectorAll('.tilt.on').forEach(function (o) { if (o !== el) { o.classList.remove('on'); o.style.transform = ''; } });
        if (el) {
          var t = tilt(el.getBoundingClientRect(), e.clientX, e.clientY, 6);
          el.classList.add('on');
          el.style.transform = 'perspective(700px) rotateX(' + t.rx + 'deg) rotateY(' + t.ry + 'deg) translateY(-2px)';
          el.style.setProperty('--mx', (t.px * 100) + '%'); el.style.setProperty('--my', (t.py * 100) + '%');
        }
        var btn = e.target.closest && e.target.closest('#make,#trendingbtn,.btn.primary,.btn.pink');
        document.querySelectorAll('.magnetic').forEach(function (o) { if (o !== btn) { o.classList.remove('magnetic'); o.style.translate = ''; } });
        if (btn && !btn.disabled) {
          var r = btn.getBoundingClientRect();
          btn.classList.add('magnetic');
          btn.style.translate = ((e.clientX - (r.left + r.width / 2)) * 0.08) + 'px ' + ((e.clientY - (r.top + r.height / 2)) * 0.14) + 'px';
        }
        hero.style.setProperty('--hx', ((e.clientX / window.innerWidth - 0.5) * 14) + 'px');
        hero.style.setProperty('--hy', ((e.clientY / window.innerHeight - 0.5) * 10) + 'px');
        orbWrap.style.transform = 'translate(' + ((e.clientX / window.innerWidth - 0.5) * 10) + 'px,' + ((e.clientY / window.innerHeight - 0.5) * 8) + 'px)';
      }, { passive: true });
      var cursor = document.createElement('div');
      cursor.id = 'cursorfx'; cursor.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cursor);
      document.addEventListener('pointermove', function (e) {
        cursor.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
        cursor.classList.toggle('hot', !!(e.target.closest && e.target.closest('button,a,input,select,textarea,summary,.chip')));
      }, { passive: true });
    }

    /* --- Scroll reveal --- */
    if (!reduced.matches && window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('revealed'); io.unobserve(en.target); } });
      }, { threshold: 0.06 });
      document.querySelectorAll('.card,.advanced-box,.card3d').forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
    }

    /* --- Before/after: preview dabaye rakho = filter overlay off (asal fx) --- */
    var pv = document.getElementById('pvframe');
    if (pv) {
      pv.title = 'Preview dabaye rakho: bina filter (before) / chhodo: filter ke saath (after)';
      ['pointerdown'].forEach(function (ev) { pv.addEventListener(ev, function () { pv.classList.add('before-view'); }); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { pv.addEventListener(ev, function () { pv.classList.remove('before-view'); }); });
    }

    /* --- Particles + music viz loop (FPS-adaptive, hidden par band) --- */
    var ctx = canvas.getContext('2d'), viz = document.getElementById('musicviz');
    var vctx = viz.getContext('2d');
    var tier = 'high', parts = [], raf = 0, last = 0, fpsAcc = 0, fpsN = 0, fpsT = 0;
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    function resize() {
      var r = hero.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width)); canvas.height = Math.max(1, Math.round(r.height));
      viz.width = Math.max(1, viz.clientWidth || 220);
      var n = particleCount(window.innerWidth, { reducedMotion: reduced.matches, saveData: saveData, weak: weakDevice(), tier: tier });
      parts = [];
      for (var i = 0; i < n; i++) parts.push({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        r: 0.6 + Math.random() * 1.9, s: 0.12 + Math.random() * 0.4,
        hue: [265, 195, 320][i % 3], ph: Math.random() * 6.28
      });
    }
    function waveColumns() {
      /* Asal decoded-audio waveform (#wave) ke playhead aas-paas columns. */
      var wave = document.getElementById('wave'), aud = document.getElementById('aud');
      var card = document.getElementById('wavecard');
      if (!wave || !wave.width || (card && card.hidden)) return null;
      try {
        var wctx = wave.getContext('2d');
        var dur = (aud && aud.duration) || 0;
        var frac = dur && aud && !aud.paused ? Math.max(0, Math.min(1, aud.currentTime / dur)) : 0.5;
        var cx = Math.floor(frac * wave.width), half = Math.floor(wave.width * 0.14);
        var x0 = Math.max(0, cx - half), w = Math.min(wave.width - x0, half * 2);
        if (w < 8) return null;
        var img = wctx.getImageData(x0, 0, w, wave.height).data, cols = [];
        for (var x = 0; x < w; x += Math.max(1, Math.floor(w / 56))) {
          var top = wave.height;
          for (var y = 0; y < wave.height; y++) { if (img[(y * w + x) * 4 + 3] > 40) { top = y; break; } }
          cols.push(Math.max(0, Math.min(1, 1 - top / wave.height)));
        }
        return { cols: cols, playing: !!(aud && !aud.paused) };
      } catch (e) { return null; }
    }
    var vizTick = 0;
    function frame(ts) {
      raf = 0;
      if (!isOpen() || reduced.matches) return;
      var dt = last ? ts - last : 16; last = ts;
      fpsAcc += dt; fpsN++; fpsT += dt;
      if (fpsT > 2000 && fpsN > 20) {
        var fps = 1000 / (fpsAcc / fpsN), nt = fpsTier(fps, tier);
        if (nt !== tier) { tier = nt; document.body.dataset.ui3dTier = tier; resize(); }
        fpsAcc = 0; fpsN = 0; fpsT = 0;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.s; p.x += Math.sin(ts / 1600 + p.ph) * 0.18;
        if (p.y < -4) { p.y = canvas.height + 4; p.x = Math.random() * canvas.width; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29);
        ctx.fillStyle = 'hsla(' + p.hue + ',95%,72%,.55)'; ctx.fill();
      }
      if ((vizTick++ & 1) === 0) { /* viz har dusra frame: CPU halka */
        var wc = waveColumns();
        var data = wc ? barsFromColumns(wc.cols, 28) : { bars: new Array(28).fill(0), energy: 0, beat: 0 };
        var W = viz.width, H = viz.height, bw = W / 28;
        vctx.clearRect(0, 0, W, H);
        for (var j = 0; j < 28; j++) {
          var v = wc && wc.playing ? data.bars[j] : data.bars[j] * 0.35;
          var h = Math.max(2, v * (H - 4));
          var g = vctx.createLinearGradient(0, H - h, 0, H);
          g.addColorStop(0, '#38e8ff'); g.addColorStop(0.55, '#9b7bff'); g.addColorStop(1, '#ff5cd6');
          vctx.fillStyle = g;
          vctx.fillRect(j * bw + 1, H - h, Math.max(2, bw - 3), h);
        }
        orb.style.setProperty('--beat', String(data.beat || data.energy * 0.5));
      }
      raf = requestAnimationFrame(frame);
    }
    function startStop() {
      if (isOpen() && !reduced.matches && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (!isOpen() && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    resize(); startStop();
    window.addEventListener('resize', function () { resize(); }, { passive: true });
    document.addEventListener('visibilitychange', startStop);
    if (reduced.addEventListener) reduced.addEventListener('change', function () {
      document.body.classList.toggle('ui3d-reduced', reduced.matches); resize(); startStop();
    });
    window.__lcvUi3d = { syncOrb: syncOrb, tier: function () { return tier; },
      dispose: function () { if (raf) cancelAnimationFrame(raf); raf = 0; parts = []; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
