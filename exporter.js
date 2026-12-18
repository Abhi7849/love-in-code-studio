/* In-browser MP4 export: engine DOM -> SVG foreignObject -> canvas -> WebCodecs (H.264 + AAC) -> MP4Mux. */
(function (root) {
  'use strict';
  const XHTML = 'http://www.w3.org/1999/xhtml';
  // v31: koi bhi step hang nahi hoga — har wait ka timeout + saaf error.
  function withTimeout(promise, ms, code) {
    let timer = null;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(code)), ms); });
    return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
  }
  async function waitQueue(getSize, max, ms, code) {
    const t0 = Date.now();
    while (getSize() > max) {
      if (Date.now() - t0 > ms) throw new Error(code);
      await new Promise((r) => setTimeout(r, 2));
    }
  }

  // ---- DOM stage -> canvas (SVG foreignObject). The engine itself is not modified.
  function snapshotURL(stage, W, H, scale) {
    scale = scale && scale > 0 && scale < 1 ? scale : 1;
    const clone = stage.cloneNode(true);
    const src = stage.querySelectorAll('canvas'), dst = clone.querySelectorAll('canvas');
    src.forEach((c, i) => {            // cloned canvases are empty: swap in a picture of them
      const im = document.createElementNS(XHTML, 'img');
      im.setAttribute('src', c.toDataURL('image/png'));
      im.setAttribute('style', c.getAttribute('style') || '');
      im.setAttribute('width', c.width); im.setAttribute('height', c.height);
      dst[i].replaceWith(im);
    });
    clone.setAttribute('xmlns', XHTML);
    // v31 black-frame fix: SVG-as-image me url(#filter) aur &nbsp; entity
    // poora frame blank/black kar sakte hain — clone me dono hatao, size/bg explicit.
    clone.querySelectorAll('*').forEach((el) => {
      const st = el.getAttribute && el.getAttribute('style');
      if (st && /url\(#/.test(st)) el.setAttribute('style', st.replace(/filter\s*:[^;]+;?/g, ''));
    });
    clone.querySelectorAll('svg').forEach((el) => el.remove());
    let bg = '#10131c';
    try { const cs = getComputedStyle(stage); if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') bg = cs.backgroundColor; } catch (e) {}
    clone.setAttribute('style', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;background:${bg};margin:0;transform-origin:0 0;${scale < 1 ? `transform:scale(${scale});` : ''}`);
    clone.dataset.lcvBg = bg;
    const xml = new XMLSerializer().serializeToString(clone)
      .replace(/&nbsp;/g, '&#160;').replace(/\u00a0/g, '&#160;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xml}</foreignObject></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  async function drawStage(ctx, stage, W, H, filter, t, scale) {
    // v96: scale<1 par clone poora layout rakh ke chhota render hota hai
    // (judge frame sample ke liye; crop nahi, poora frame).
    const url = snapshotURL(stage, W, H, scale);
    const img = new Image();
    const loaded = new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('EXPORT_FRAME_LOAD'));
      img.src = url;
      if (img.decode) img.decode().then(resolve).catch(() => { /* onload/onerror decide karega */ });
    });
    await withTimeout(loaded, 8000, 'EXPORT_FRAME_TIMEOUT');
    if (!img.naturalWidth) throw new Error('EXPORT_FRAME_BLANK');
    let bg = '#10131c';
    try { const cs = getComputedStyle(stage); if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') bg = cs.backgroundColor; } catch (e) {}
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // CIPHER CORE visual filter (export canvas only, original stage safe)
    const vf = (typeof root !== 'undefined' && root.LCVFilters) ? root.LCVFilters.getCurrent() : null; // v85 auto filter, preview jaisa hi export me
    // v103 editor grade/crop/transition — preview jaisa hi export me
    const eg = (typeof root !== 'undefined' && root.LCVEditorGrade) || null;
    try { ctx.filter = 'saturate(1.16) contrast(1.06) brightness(1.02)' + (eg && eg.css ? ' ' + eg.css : '') + (vf && vf.css !== 'none' ? ' ' + vf.css : '') + (filter && filter !== 'none' ? ' ' + filter : ''); } catch (e) {}
    const iw = img.naturalWidth || ctx.canvas.width, ih = img.naturalHeight || ctx.canvas.height;
    const zoom = eg && eg.cropZoom > 1 ? eg.cropZoom : 1;
    let alpha = 1, slideX = 0, tZoom = 1;
    if (eg && eg.transition && eg.transition !== 'none' && eg.duration > 0) {
      const td = Math.max(0.05, eg.transitionDur || 0.6), tt = t || 0;
      alpha = Math.max(0, Math.min(1, tt / td, (eg.duration - tt) / td));
      if (eg.transition === 'slide') { slideX = (1 - alpha) * ctx.canvas.width * 0.06; alpha = 1; }
      else if (eg.transition === 'zoom') { tZoom = 0.94 + 0.06 * alpha; alpha = 0.35 + 0.65 * alpha; }
    }
    const sw = iw / (zoom * tZoom), sh = ih / (zoom * tZoom);
    const sx = (iw - sw) * (eg ? (eg.cropX == null ? 0.5 : eg.cropX) : 0.5);
    const sy = (ih - sh) * (eg ? (eg.cropY == null ? 0.5 : eg.cropY) : 0.5);
    try { ctx.globalAlpha = alpha; } catch (e) {}
    ctx.drawImage(img, sx, sy, sw, sh, slideX, 0, ctx.canvas.width, ctx.canvas.height);
    try { ctx.globalAlpha = 1; ctx.filter = 'none'; } catch (e) {}
    if (vf && root.LCVFilters) root.LCVFilters.drawOverlay(ctx, W, H, vf, t || 0, img);
  }
  // CIPHER CORE: ek chhoti sample frame se analyse, sirf zaroorat par filter.
  async function cipherFilter(stage, render, W, H, duration) {
    try {
      if (!root.LCVCipher) return { filter: 'none', needed: false, why: 'no cipher' };
      render(Math.min(1, duration / 3));
      const c = document.createElement('canvas'); c.width = 90; c.height = Math.max(2, Math.round(90 * H / W));
      const x = c.getContext('2d', { willReadFrequently: true });
      await drawStage(x, stage, c.width, c.height, 'none');
      const px = x.getImageData(0, 0, c.width, c.height).data;
      return root.LCVCipher.decideFilter(root.LCVCipher.frameStats(px));
    } catch (e) { return { filter: 'none', needed: false, why: 'analyse fail, original kept' }; }
  }

  // ---- capability checks
  function codecCandidates(W, H) {
    const px = W * H, level = px <= 921600 ? '1f' : (px <= 2088960 ? '28' : '32');
    return ['64', '4d', '42'].map((p) => `avc1.${p}00${level}`);
  }
  async function pickVideoConfig(W, H, fps, bitrate) {
    if (typeof VideoEncoder === 'undefined') return null;
    for (const codec of codecCandidates(W, H)) {
      const cfg = { codec, width: W, height: H, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' };
      try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) return r.config || cfg; } catch (e) { /* next */ }
    }
    return null;
  }
  async function pickAudioConfig() {
    if (typeof AudioEncoder === 'undefined') return null;
    const cfg = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 };
    try { const r = await AudioEncoder.isConfigSupported(cfg); if (r.supported) return cfg; } catch (e) { /* none */ }
    return null;
  }
  async function capabilities(W, H, fps) {
    const v = await pickVideoConfig(W, H, fps, 4e6);
    const a = await pickAudioConfig();
    return { video: !!v, audio: !!a, foreignObject: true };
  }

  // ---- audio: slice + resample to 48 kHz stereo with a short fade in/out
  async function prepareAudio(buffer, start, dur, gainAmt, fadeIn, fadeOut) {
    const sr = 48000, n = Math.ceil(dur * sr);
    const ctx = new OfflineAudioContext(2, n, sr);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const g = ctx.createGain();
    // v95: gain 0 = asal mute (pehle 0 par bhi 1 ho jata tha), fade editor se.
    const amt = gainAmt == null ? 1 : Math.max(0, gainAmt);
    const fi = Math.max(0.01, Math.min(dur / 2, fadeIn == null ? 0.04 : +fadeIn || 0.01));
    const fo = Math.max(0.01, Math.min(dur / 2, fadeOut == null ? 1.2 : +fadeOut || 0.01));
    g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(amt, fi);
    g.gain.setValueAtTime(amt, Math.max(fi, dur - fo)); g.gain.linearRampToValueAtTime(0, dur);
    src.connect(g);
    if (amt !== 1 && ctx.createDynamicsCompressor) { // peaks tame, clipping se bachao
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
      g.connect(comp); comp.connect(ctx.destination);
    } else g.connect(ctx.destination);
    src.start(0, start, dur);
    return ctx.startRendering();
  }

  const chunkBytes = (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); return u; };

  /**
   * opts: { stage, render(t), width, height, fps, duration, audioBuffer?, audioStart?, onProgress(p, note), signal }
   * returns { blob, hasAudio, note }
   */
  async function exportMP4(opts) {
    const { stage, render, width: W, height: H, fps, duration, onProgress, signal } = opts;
    if (!stage || typeof render !== 'function') throw new Error('EXPORT_NO_STAGE');
    if (!(W > 0 && H > 0 && fps > 0 && duration > 0) || !isFinite(duration)) throw new Error('EXPORT_BAD_DURATION');
    onProgress && onProgress(0.01, 'start'); // turant progress, hang jaisa nahi lagega
    const cipher = await withTimeout(cipherFilter(stage, render, W, H, duration), 10000, 'EXPORT_ANALYSE_TIMEOUT')
      .catch(() => ({ filter: 'none', needed: false, why: 'analyse skip, original kept' }));
    if (opts.onEnhance) opts.onEnhance(cipher.needed ? '✨ Auto quality: video ' + cipher.why + ' theek karke export hoga (original safe hai).' : '✨ Auto quality check: video pehle se sahi hai, koi badlav nahi.');
    const bitrate = Math.round(W * H * fps * 0.13); // v60 1080p ~8 Mbps, 720p ~3.6 Mbps, 480p ~1.6 Mbps (chhota file)
    const vcfg = await withTimeout(pickVideoConfig(W, H, fps, bitrate), 8000, 'EXPORT_CODEC_TIMEOUT').catch(() => null);
    if (!vcfg) throw new Error('NO_H264');
    const test = opts.__testAAC || null;   // test hook: pre-encoded AAC frames
    const acfg = test ? { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 } : (opts.audioBuffer ? await pickAudioConfig() : null);

    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d', { alpha: false });
    const frames = Math.round(duration * fps);

    let avcC = null, mux = null, err = null;
    const vOut = [];  // collect until avcC known
    const venc = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !avcC) avcC = new Uint8Array(meta.decoderConfig.description.buffer ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset, meta.decoderConfig.description.byteOffset + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description);
        vOut.push([chunkBytes(chunk), chunk.type === 'key']);
      },
      error: (e) => { err = e; }
    });
    venc.configure(vcfg);

    // audio encoder (optional)
    let aOut = [], asc = null, aenc = null;
    if (acfg && !test) {
      aenc = new AudioEncoder({
        output: (chunk, meta) => {
          let d = chunkBytes(chunk);
          if (d.length > 7 && d[0] === 0xff && (d[1] & 0xf0) === 0xf0) d = d.slice((d[1] & 1) ? 7 : 9);  // strip ADTS if present
          if (meta && meta.decoderConfig && meta.decoderConfig.description && !asc) asc = new Uint8Array(meta.decoderConfig.description instanceof ArrayBuffer ? meta.decoderConfig.description : meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset, meta.decoderConfig.description.byteOffset + meta.decoderConfig.description.byteLength));
          aOut.push(d);
        },
        error: (e) => { err = e; }
      });
      aenc.configure(Object.assign({}, acfg, { aac: { format: 'aac' } }));
    }

    // ---- video frames (exact duration: frames = round(duration*fps))
    let lastProg = 0;
    try {
    for (let n = 0; n < frames; n++) {
      if (signal && signal.aborted) throw new Error('ABORTED');
      if (err) throw err;
      render(n / fps);
      try { await drawStage(ctx, stage, W, H, cipher.filter, n / fps); }
      catch (e) { // ek retry bina filter ke, phir saaf error (hang nahi)
        if (signal && signal.aborted) throw new Error('ABORTED');
        await drawStage(ctx, stage, W, H, 'none').catch(() => { throw new Error((e && e.message || 'EXPORT_FRAME') + ' frame ' + (n + 1) + '/' + frames); });
      }
      const vf = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) });
      venc.encode(vf, { keyFrame: n % (fps * 2) === 0 });
      vf.close();
      await waitQueue(() => venc.encodeQueueSize, 12, 20000, 'EXPORT_ENCODER_TIMEOUT');
      const now = Date.now();
      if (n === 0 || n === frames - 1 || now - lastProg > 250) {
        lastProg = now;
        onProgress && onProgress(0.01 + (n + 1) / frames * ((acfg ? 0.92 : 0.98) - 0.01), 'frame ' + (n + 1) + '/' + frames);
        await new Promise((r) => setTimeout(r, 0));   // let the UI breathe
      }
    }
    if (signal && signal.aborted) throw new Error('ABORTED'); // v79 cancel
    onProgress && onProgress(acfg ? 0.92 : 0.98, 'finish');
    await withTimeout(venc.flush(), 30000, 'EXPORT_FLUSH_TIMEOUT');
    if (signal && signal.aborted) throw new Error('ABORTED');
    } finally { try { venc.close(); } catch (e) {} }

    // ---- audio
    if (test) { aOut = test.frames.map((f) => Uint8Array.from(atob(f), (c) => c.charCodeAt(0))); asc = new Uint8Array(test.asc); }
    else if (acfg) {
      onProgress && onProgress(0.93);
      const ab = await withTimeout(prepareAudio(opts.audioBuffer, opts.audioStart || 0, duration, opts.audioGain == null ? 1 : opts.audioGain, opts.fadeIn, opts.fadeOut), 30000, 'EXPORT_AUDIO_TIMEOUT');
      const L = ab.getChannelData(0), R = ab.getChannelData(1), total = ab.length, step = 4096;
      for (let off = 0; off < total; off += step) {
        if (signal && signal.aborted) { try { aenc.close(); } catch (e) {} throw new Error('ABORTED'); } // v79 cancel
        const nf = Math.min(step, total - off), data = new Float32Array(nf * 2);
        data.set(L.subarray(off, off + nf), 0); data.set(R.subarray(off, off + nf), nf);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: nf, numberOfChannels: 2, timestamp: Math.round(off / 48000 * 1e6), data });
        aenc.encode(ad); ad.close();
        await waitQueue(() => aenc.encodeQueueSize, 8, 20000, 'EXPORT_AUDIO_ENCODER_TIMEOUT');
      }
      await withTimeout(aenc.flush(), 30000, 'EXPORT_AUDIO_FLUSH_TIMEOUT'); aenc.close();
    }
    if (signal && signal.aborted) throw new Error('ABORTED'); // v79 cancel par blob/download nahi
    if (err) throw err;
    if (!avcC) throw new Error('NO_AVCC');

    mux = new MP4Mux({
      width: W, height: H, fps, avcC,
      audio: acfg && aOut.length ? { sampleRate: 48000, channels: 2, bitrate: 128000, asc: asc || new Uint8Array([0x11, 0x90]) } : null
    });
    for (const [d, key] of vOut) mux.addVideo(d, key);
    for (const d of aOut) mux.addAudio(d);
    onProgress && onProgress(1);
    return { blob: mux.finish(), hasAudio: !!(acfg && aOut.length), bytes: vOut.reduce((s, x) => s + x[0].length, 0) };
  }

  root.LCVExport = { exportMP4, capabilities, drawStage, snapshotURL, withTimeout };
})(typeof self !== 'undefined' ? self : this);
