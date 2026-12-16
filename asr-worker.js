/*
 * Auto timing worker. Whisper runs here so the page stays responsive and Cancel can
 * terminate it immediately (WASM inference cannot be interrupted from the main thread).
 * Input:  { type:'run', id, model, device, pcm: Float32Array, opts }
 * Output: load/device/run/progress/done/error messages.
 */
// Dynamic import with CDN fallbacks: a static import failure kills the whole
// worker with a vague error (the "Speech model yahan nahi chal paya" bug).
const CDNS = [
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm',
  'https://unpkg.com/@huggingface/transformers@3.8.1?module',
  'https://esm.sh/@huggingface/transformers@3.8.1',
];
let pipelineFn = null, cdnError = '';
async function getPipeline() {
  if (pipelineFn) return pipelineFn;
  for (const url of CDNS) {
    try {
      const mod = await import(url);
      if (mod.env) { mod.env.allowLocalModels = false; mod.env.useBrowserCache = true; }
      pipelineFn = mod.pipeline;
      return pipelineFn;
    } catch (e) { cdnError = String((e && e.message) || e); }
  }
  throw new Error('Whisper library load nahi hui (internet/CDN): ' + cdnError.slice(0, 120));
}

let pipe = null, key = '', loadedModel = '', loadedDevice = '';
const post = (m) => self.postMessage(m);
const TINY = 'Xenova/whisper-tiny';

async function loadOnce(model, device, id) {
  const pipeline = await getPipeline();
  const o = {
    device,
    progress_callback: (p) => {
      if (p && p.status === 'progress' && p.progress != null) post({ type: 'progress', id, p: p.progress / 100 });
    },
  };
  // Small quantized weights: base fp32 encoder + q4 decoder was too heavy for
  // many phones (OOM / silent fail). q8 on CPU is ~40 MB for tiny.
  if (device === 'webgpu') o.dtype = { encoder_model: 'fp32', decoder_model_merged: 'q4' };
  else o.dtype = 'q8';
  post({ type: 'model', id, model, device });
  const p = await pipeline('automatic-speech-recognition', model, o);
  pipe = p; key = model + '|' + device; loadedModel = model; loadedDevice = device;
  return p;
}

// Try requested model/device, then CPU, then tiny on CPU. Never dead-end
// just because base/small or WebGPU failed on this phone.
async function load(model, device, id) {
  if (pipe && key === model + '|' + device) return pipe;
  const attempts = [[model, device]];
  if (device !== 'wasm') attempts.push([model, 'wasm']);
  if (model !== TINY) attempts.push([TINY, 'wasm']);
  let lastErr = null;
  for (const [m, d] of attempts) {
    try {
      post({ type: 'load', id, device: d });
      await loadOnce(m, d, id);
      if (d !== device) post({ type: 'device', id, device: d, fellBack: true });
      return pipe;
    } catch (e) { lastErr = e; pipe = null; key = ''; }
  }
  throw lastErr || new Error('model load failed');
}

// Whisper's 30 s window regularly collapses to "[MUSIK]" on sung audio: the first half of a
// one-minute song gets no words at all, so the lyrics are then interpolated across the whole
// clip. 15 s windows keep the voice dominant and transcribe the verse reliably.
const WINDOW_S = 15;
const MIN_TAIL_S = 5; // don't spend a whole model pass on a tiny tail; extend the previous window

function planWindows(dur) {
  const out = [];
  for (let a = 0; a < dur; a += WINDOW_S) {
    if (dur - a < MIN_TAIL_S && out.length) { out[out.length - 1].b = dur; break; }
    out.push({ a, b: Math.min(dur, a + WINDOW_S) });
  }
  return out.length ? out : [{ a: 0, b: Math.max(0.25, dur) }];
}

function collectChunks(out, offset, end, into) {
  const raw = (out.chunks && out.chunks.length) ? out.chunks
    : (out.text ? [{ text: out.text, timestamp: [0, end - offset] }] : []);
  for (const c of raw) {
    const text = String(c.text || '').trim();
    if (!text || /^\[.*\]$/.test(text)) continue;
    let s = Number(c.timestamp && c.timestamp[0]);
    let e = Number(c.timestamp && c.timestamp[1]);
    if (!isFinite(s)) continue;
    if (!isFinite(e) || e < s) e = s + 0.3;
    s += offset; e += offset;
    if (s > end + 0.15) continue;          // a token sitting in the 30 s padding
    e = Math.min(e, end);
    if (e <= s) e = s + 0.05;
    const ws = text.split(/\s+/).filter(Boolean);
    if (ws.length > 1 && e - s > 0.6) {
      const step = (e - s) / ws.length;
      ws.forEach((w, i) => into.push({ text: w, timestamp: [s + i * step, s + (i + 1) * step] }));
    } else into.push({ text, timestamp: [s, e] });
  }
}

async function transcribe(pcm, opts, id, device, sr) {
  const wins = planWindows(pcm.length / sr);
  const chunks = [];
  for (let k = 0; k < wins.length; k++) {
    const w = wins[k];
    post({ type: 'window', id, index: k, total: wins.length, start: w.a, device });
    const a = Math.floor(w.a * sr), b = Math.min(pcm.length, Math.floor(w.b * sr));
    const out = await pipe(pcm.subarray(a, b), opts);
    collectChunks(out, w.a, w.b, chunks);
  }
  chunks.sort((x, y) => x.timestamp[0] - y.timestamp[0] || x.timestamp[1] - y.timestamp[1]);
  // A word split by a window boundary can be heard twice. Keep the longer copy; leave
  // genuinely different readings for the lyric aligner to skip as an extra ASR word.
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const out = [];
  for (const c of chunks) {
    const p = out[out.length - 1];
    if (p && norm(p.text) === norm(c.text) && Math.abs(p.timestamp[0] - c.timestamp[0]) < 0.4) {
      if (c.timestamp[1] - c.timestamp[0] > p.timestamp[1] - p.timestamp[0]) out[out.length - 1] = c;
      continue;
    }
    out.push(c);
  }
  return out;
}

self.onmessage = async (e) => {
  const d = e.data || {};
  if (d.type !== 'run') return;
  const { id, model, pcm, opts } = d;
  const sr = Number(d.sr) || 16000;
  const wantDevice = d.device === 'webgpu' ? 'webgpu' : 'wasm';
  try {
    await load(model, wantDevice, id);
    post({ type: 'device', id, device: loadedDevice });
    post({ type: 'run', id, device: loadedDevice });
    let chunks;
    try {
      chunks = await transcribe(pcm, opts, id, loadedDevice, sr);
    } catch (err) {
      // Inference failed (GPU OOM etc.): retry once on tiny + CPU.
      if (loadedModel === TINY && loadedDevice === 'wasm') throw err;
      pipe = null; key = '';
      await load(TINY, 'wasm', id);
      post({ type: 'device', id, device: 'wasm', fellBack: true });
      post({ type: 'run', id, device: 'wasm' });
      chunks = await transcribe(pcm, opts, id, 'wasm', sr);
    }
    post({ type: 'done', id, out: { text: '', chunks } });
  } catch (err) {
    post({ type: 'error', id, message: String((err && err.message) || err) });
  }
};
