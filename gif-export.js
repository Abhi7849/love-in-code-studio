/* GIF preview/export engine — real GIF89a encoder (median-cut palette + LZW),
   koi external dependency nahi. Frames actual Reel render se aate hain:
   integrator frameProvider(tSec) deta hai jo canvas/ImageData return kare
   (exporter.drawStage reuse). Pure logic: browser (window.LCVGif) + Node tests.
   Static image ko GIF label nahi karta — kam se kam 2 frames chahiye. */
(function (root) {
  'use strict';

  function clampNum(v, lo, hi, fb) { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb; }

  // ---- plan: duration/fps/size budget. Long reel se sirf selected segment.
  function planGif(opts) {
    opts = opts || {};
    var duration = clampNum(opts.duration, 0.5, 15, 4);          // preview segment sec
    var fps = Math.round(clampNum(opts.fps, 5, 24, 12));
    var srcW = Math.max(2, Math.round(opts.width || 480));
    var srcH = Math.max(2, Math.round(opts.height || 270));
    var maxWidth = Math.round(clampNum(opts.maxWidth, 160, 720, 480));
    var scale = Math.min(1, maxWidth / srcW);
    var width = Math.max(2, Math.round(srcW * scale));
    var height = Math.max(2, Math.round(srcH * scale));
    var frames = Math.max(2, Math.round(duration * fps));
    return {
      duration: duration, fps: fps, frames: frames, width: width, height: height,
      delayCs: Math.max(2, Math.round(100 / fps)),               // GIF delay centiseconds
      startAt: clampNum(opts.startAt, 0, 36000, 0),
      estBytes: Math.round(frames * width * height * 0.35)       // rough LZW estimate only
    };
  }

  // ---- palette: exact agar <=256 colors, warna median-cut quantization.
  function buildPalette(frames, maxColors) {
    maxColors = maxColors || 256;
    var counts = new Map();
    for (var f = 0; f < frames.length; f++) {
      var d = frames[f].data;
      for (var i = 0; i < d.length; i += 4) {
        var key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    var colors = [];
    counts.forEach(function (n, key) { colors.push({ r: key >> 16, g: (key >> 8) & 255, b: key & 255, n: n }); });
    if (colors.length <= maxColors) return { palette: colors, exact: true };
    // median cut: sabse bade range wale box ko split karte raho
    var boxes = [colors];
    while (boxes.length < maxColors) {
      var bi = -1, bRange = -1, bCh = 'r';
      for (var b = 0; b < boxes.length; b++) {
        if (boxes[b].length < 2) continue;
        ['r', 'g', 'b'].forEach(function (ch) {
          var mn = 255, mx = 0;
          boxes[b].forEach(function (c) { if (c[ch] < mn) mn = c[ch]; if (c[ch] > mx) mx = c[ch]; });
          if (mx - mn > bRange) { bRange = mx - mn; bi = b; bCh = ch; }
        });
      }
      if (bi < 0 || bRange === 0) break;
      var box = boxes.splice(bi, 1)[0].sort(function (a, c) { return a[bCh] - c[bCh]; });
      var total = box.reduce(function (s, c) { return s + c.n; }, 0), acc = 0, cut = 1;
      for (var k = 0; k < box.length - 1; k++) { acc += box[k].n; if (acc >= total / 2) { cut = k + 1; break; } }
      boxes.push(box.slice(0, cut), box.slice(cut));
    }
    var palette = boxes.map(function (box) {
      var n = 0, r = 0, g = 0, bl = 0;
      box.forEach(function (c) { n += c.n; r += c.r * c.n; g += c.g * c.n; bl += c.b * c.n; });
      return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(bl / n), n: n };
    });
    return { palette: palette, exact: false };
  }

  function nearestIndex(palette, cache, r, g, b) {
    var key = (r << 16) | (g << 8) | b;
    var hit = cache.get(key);
    if (hit !== undefined) return hit;
    var best = 0, bd = Infinity;
    for (var i = 0; i < palette.length; i++) {
      var p = palette[i], dr = r - p.r, dg = g - p.g, db = b - p.b;
      var dist = dr * dr * 3 + dg * dg * 4 + db * db * 2;       // perceptual-ish weights
      if (dist < bd) { bd = dist; best = i; if (dist === 0) break; }
    }
    cache.set(key, best);
    return best;
  }

  // ---- GIF LZW compressor (min code size 8, sub-blocks 255 bytes)
  function lzwEncode(indices, minCodeSize) {
    var clear = 1 << minCodeSize, eoi = clear + 1;
    var out = [], cur = 0, curBits = 0;
    function emit(code, size) {
      cur |= code << curBits; curBits += size;
      while (curBits >= 8) { out.push(cur & 255); cur >>= 8; curBits -= 8; }
    }
    var dict, nextCode, codeSize;
    function reset() { dict = new Map(); nextCode = eoi + 1; codeSize = minCodeSize + 1; }
    reset();
    emit(clear, codeSize);
    var prefix = indices[0];
    for (var i = 1; i < indices.length; i++) {
      var k = indices[i], key = prefix * 256 + k;
      var existing = dict.get(key);
      if (existing !== undefined) { prefix = existing; continue; }
      emit(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else { emit(clear, codeSize); reset(); }
      prefix = k;
    }
    emit(prefix, codeSize);
    emit(eoi, codeSize);
    if (curBits > 0) out.push(cur & 255);
    return out;
  }

  function subBlocks(bytes, sink) {
    for (var i = 0; i < bytes.length; i += 255) {
      var chunk = bytes.slice(i, i + 255);
      sink.push(chunk.length);
      for (var j = 0; j < chunk.length; j++) sink.push(chunk[j]);
    }
    sink.push(0);
  }

  // frames: [{width,height,data:RGBA}] sab same size. opts {fps|delayCs, loop}
  function encodeGif(frames, opts) {
    opts = opts || {};
    if (!frames || frames.length < 2) throw new Error('GIF_NEEDS_2_FRAMES');
    var W = frames[0].width, H = frames[0].height;
    frames.forEach(function (fr) {
      if (fr.width !== W || fr.height !== H || !fr.data || fr.data.length < W * H * 4)
        throw new Error('GIF_FRAME_SIZE_MISMATCH');
    });
    var delayCs = opts.delayCs ? Math.max(2, Math.round(opts.delayCs))
      : Math.max(2, Math.round(100 / clampNum(opts.fps, 5, 50, 12)));
    var built = buildPalette(frames, 256);
    var palette = built.palette;
    var tableSize = 2;
    while (tableSize < palette.length) tableSize <<= 1;
    var sizeBits = Math.round(Math.log2(tableSize));
    var bytes = [];
    function pushStr(s) { for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); }
    function push16(v) { bytes.push(v & 255, (v >> 8) & 255); }
    pushStr('GIF89a'); push16(W); push16(H);
    bytes.push(0x80 | ((sizeBits - 1) << 4) | (sizeBits - 1), 0, 0); // GCT flag+res+size, bg, aspect
    for (var p = 0; p < tableSize; p++) {
      var c = palette[p] || { r: 0, g: 0, b: 0 };
      bytes.push(c.r, c.g, c.b);
    }
    // NETSCAPE2.0 loop (0 = forever)
    bytes.push(0x21, 0xFF, 11); pushStr('NETSCAPE2.0');
    bytes.push(3, 1); push16(opts.loop === undefined ? 0 : opts.loop); bytes.push(0);
    var cache = new Map();
    frames.forEach(function (fr) {
      bytes.push(0x21, 0xF9, 4, 0x04); push16(delayCs); bytes.push(0, 0); // GCE disposal=1
      bytes.push(0x2C); push16(0); push16(0); push16(W); push16(H); bytes.push(0);
      var indices = new Uint8Array(W * H), d = fr.data;
      for (var px = 0, i = 0; px < W * H; px++, i += 4)
        indices[px] = nearestIndex(palette, cache, d[i], d[i + 1], d[i + 2]);
      bytes.push(8);                                               // LZW min code size
      subBlocks(lzwEncode(indices, 8), bytes);
    });
    bytes.push(0x3B);
    return { bytes: new Uint8Array(bytes), width: W, height: H, frames: frames.length,
      delayCs: delayCs, paletteColors: palette.length, exactPalette: built.exact };
  }

  // Browser: frameProvider(tSec, plan) -> Promise<ImageData|canvas> actual reel frame.
  // onProgress(done,total), token {cancelled:true} se cancel. Memory bounded:
  // frames plan size par hi rakhe jaate hain (maxWidth cap).
  async function gifFromReel(frameProvider, opts) {
    opts = opts || {};
    var plan = planGif(opts);
    var frames = [];
    for (var i = 0; i < plan.frames; i++) {
      if (opts.token && opts.token.cancelled) throw new Error('GIF_CANCELLED');
      var t = plan.startAt + (i / plan.fps);
      var fr = await frameProvider(t, plan);
      if (!fr) throw new Error('GIF_FRAME_FAILED_' + i);
      frames.push(toImageData(fr, plan.width, plan.height));
      if (opts.onProgress) opts.onProgress(i + 1, plan.frames);
    }
    var gif = encodeGif(frames, { delayCs: plan.delayCs, loop: opts.loop });
    gif.plan = plan;
    if (typeof Blob !== 'undefined') gif.blob = new Blob([gif.bytes], { type: 'image/gif' });
    return gif;
  }

  function toImageData(src, W, H) {
    if (src.data && src.width === W && src.height === H) return src;
    if (typeof document === 'undefined') throw new Error('GIF_NEEDS_CANVAS');
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    if (src.data) { // ImageData dusre size ka
      var tmp = document.createElement('canvas'); tmp.width = src.width; tmp.height = src.height;
      tmp.getContext('2d').putImageData(src, 0, 0); ctx.drawImage(tmp, 0, 0, W, H);
    } else ctx.drawImage(src, 0, 0, W, H);                        // canvas/video/img
    return ctx.getImageData(0, 0, W, H);
  }

  var api = { planGif: planGif, buildPalette: buildPalette, encodeGif: encodeGif,
    gifFromReel: gifFromReel, lzwEncode: lzwEncode };
  root.LCVGif = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
