/* ============================================================
   INDEPENDENT ASR ADAPTER (v113)
   Dusra ASR provider — local Xenova Whisper se alag run.
   - Groq: dedicated Whisper transcription endpoint (saved Groq key),
     verbose_json + word timestamps maangta hai.
   - Gemini: multimodal audio transcription (saved Gemini key),
     text evidence hai, word timestamps ka daava NAHI.
   - OpenRouter: dedicated ASR endpoint adapter nahi hai — chat
     model ko ASR bolke fake independent nahi banayenge (blocked).
   Keys: caller browser localStorage (lcv_api_keys_v1) se entries
   deta hai; ye file storage padhti/likhti/delete NAHI karti.
   Key sirf usi provider ko jaati hai, result/log me kabhi nahi.
   Mock result hamesha mock:true labelled — evidence me independent
   kabhi count nahi hoga.
   ============================================================ */
(function (root) {
  'use strict';
  var PROVIDERS = {
    groq: { id: 'groq', label: 'Groq Whisper', kind: 'dedicated-asr',
      endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions',
      models: ['whisper-large-v3-turbo', 'whisper-large-v3'],
      timedWords: true, freeTier: 'provider free tier (key owner ke account par)' },
    gemini: { id: 'gemini', label: 'Google Gemini audio', kind: 'multimodal-transcription',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/',
      models: ['gemini-flash-latest'],
      timedWords: false, freeTier: 'provider free tier (key owner ke account par)' },
    openrouter: { id: 'openrouter', label: 'OpenRouter', kind: 'blocked-no-dedicated-asr',
      endpoint: null, models: [], timedWords: false,
      reason: 'OpenRouter ke liye dedicated ASR transcription adapter nahi hai — chat/audio model ko independent ASR nahi mana jayega' }
  };
  var ORDER = ['groq', 'gemini'];
  function detectProvider(v) {
    v = String(v || '');
    if (/^(AQ\.|AIza)/.test(v)) return 'gemini';
    if (/^sk-or-/.test(v)) return 'openrouter';
    if (/^gsk_/.test(v)) return 'groq';
    return null;
  }
  // Saved entries -> independent ASR me chal sakne wali keys (read-only).
  // Groq pehle (dedicated + timed words), phir Gemini. OpenRouter blocked list me.
  function usableEntries(entries) {
    var seen = {}, out = [], blocked = [];
    (entries || []).forEach(function (e) {
      if (!e || !e.key || seen[e.key]) return;
      seen[e.key] = 1;
      var provider = detectProvider(e.key) || e.provider;
      if (provider === 'openrouter') { blocked.push('openrouter'); return; }
      if (ORDER.indexOf(provider) < 0) return;
      out.push({ provider: provider, key: e.key, id: e.id || null });
    });
    out.sort(function (a, b) { return ORDER.indexOf(a.provider) - ORDER.indexOf(b.provider); });
    return { entries: out, blockedProviders: blocked };
  }
  function status(entries) {
    var u = usableEntries(entries);
    var configured = {};
    u.entries.forEach(function (e) { configured[e.provider] = true; });
    var providers = Object.keys(PROVIDERS).map(function (id) {
      var p = PROVIDERS[id];
      return { id: id, label: p.label, kind: p.kind, timedWords: p.timedWords,
        configured: !!configured[id],
        state: p.kind === 'blocked-no-dedicated-asr' ? 'blocked-provider'
          : configured[id] ? 'configured-unverified' : 'blocked-no-key',
        reason: p.reason || (configured[id]
          ? 'Saved key mili — asal provider run ke baad hi evidence milega, abhi verified claim nahi'
          : 'Saved ' + p.label + ' key nahi mili') };
    });
    var ready = u.entries.length > 0;
    return { state: ready ? 'configured-unverified' : 'blocked-no-key',
      ready: ready, providers: providers,
      preferred: ready ? u.entries[0].provider : null,
      text: ready
        ? '🎙️ Independent ASR: ' + PROVIDERS[u.entries[0].provider].label +
          ' key saved hai (asal run par evidence, abhi verified claim nahi)'
        : '🎙️ Independent ASR: blocked — saved Groq/Gemini key nahi mili (OpenRouter dedicated ASR nahi), fake independent nahi' };
  }
  /* ---------- WAV encode (16-bit mono PCM) ---------- */
  function encodeWav(pcm, sampleRate) {
    var n = pcm ? pcm.length : 0, sr = sampleRate || 16000;
    var buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function str(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data');
    v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var s = Math.max(-1, Math.min(1, pcm[i] || 0));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Uint8Array(buf);
  }
  function base64(bytes) {
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
    var bin = '', CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(bin);
  }
  function redact(text, key) {
    var s = String(text == null ? '' : text);
    if (key) s = s.split(key).join('•••key•••');
    return s.replace(/\b(gsk_[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|AQ\.[A-Za-z0-9_-]{8,}|sk-or-[A-Za-z0-9_-]{8,})\b/g, '•••key•••')
      .replace(/https?:\/\/[^\s"'<>]+/gi, '[link]').slice(0, 220);
  }
  /* ---------- request builders (mock-testable, key header me hi) ---------- */
  function buildGroqRequest(key, wavBytes, opts) {
    opts = opts || {};
    var fd = new FormData();
    var blob = typeof Blob !== 'undefined'
      ? new Blob([wavBytes], { type: 'audio/wav' }) : wavBytes;
    fd.append('file', blob, 'clip.wav');
    fd.append('model', opts.model || PROVIDERS.groq.models[0]);
    fd.append('response_format', 'verbose_json');
    fd.append('timestamp_granularities[]', 'word');
    fd.append('timestamp_granularities[]', 'segment');
    if (opts.language) fd.append('language', opts.language);
    // Script hint sirf (lyrics kabhi prompt me nahi — independence safe):
    // Roman Hindi lyrics se match ke liye Roman output madad karta hai.
    fd.append('prompt', 'Song lyrics transcription. ' +
      (opts.languageName ? 'The song language is ' + opts.languageName + '. ' : '') +
      'Hindi, Urdu, Malayalam, Tamil, Telugu, Kannada or Bengali words in Roman letters.');
    fd.append('temperature', '0');
    return { url: PROVIDERS.groq.endpoint,
      init: { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd } };
  }
  function buildGeminiRequest(key, wavBytes, opts) {
    opts = opts || {};
    var model = opts.model || PROVIDERS.gemini.models[0];
    return { url: PROVIDERS.gemini.endpoint + encodeURIComponent(model) + ':generateContent',
      init: { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [
          { text: 'Transcribe only the sung/spoken words in this audio clip, in order, exactly as heard. ' +
            (opts.languageName ? 'The song language is ' + opts.languageName + '. ' : '') +
            'Return plain text only — no timestamps, no explanation, no invented lyrics. ' +
            'Write Hindi, Urdu, Malayalam, Tamil, Telugu, Kannada or Bengali words in Roman letters. ' +
            'If no words are audible, return empty text.' },
          { inline_data: { mime_type: 'audio/wav', data: base64(wavBytes) } }
        ] }], generationConfig: { temperature: 0 } }) } };
  }
  function wordsFromText(text) {
    return String(text || '').split(/\s+/).filter(Boolean)
      .map(function (w) { return { w: w, start: null, end: null }; });
  }
  function parseGroq(data) {
    if (!data || typeof data !== 'object') return null;
    var words = (data.words || []).map(function (w) {
      return { w: String(w.word || w.text || '').trim(),
        start: isFinite(+w.start) ? +w.start : null,
        end: isFinite(+w.end) ? +w.end : null };
    }).filter(function (w) { return w.w; });
    var text = String(data.text || '').trim();
    if (!words.length && text) words = wordsFromText(text);
    if (!words.length) return null;
    return { text: text || words.map(function (w) { return w.w; }).join(' '),
      words: words, timedWords: words.some(function (w) { return w.start != null; }),
      language: data.language || null, duration: data.duration || null };
  }
  function parseGemini(data) {
    var c = data && (data.candidates || [])[0];
    var text = c && c.content && c.content.parts
      ? c.content.parts.map(function (x) { return x.text || ''; }).join(' ').trim() : '';
    if (!text) return null;
    return { text: text, words: wordsFromText(text), timedWords: false, language: null };
  }
  function providerError(provider, status, bodyText, key) {
    var kind = status === 401 || status === 403 ? 'auth'
      : status === 429 ? 'rate' : status === 402 ? 'limit'
      : status === 404 ? 'model' : status >= 500 ? 'server' : 'other';
    return { provider: provider, kind: kind, httpStatus: status || 0,
      reason: PROVIDERS[provider].label + ' ASR nahi chala (' + kind +
        (status ? ', HTTP ' + status : '') + ') — ' + redact(bodyText, key) };
  }
  /* ---------- transcribe: saved key ho toh asal provider run ---------- */
  function transcribe(opts) {
    opts = opts || {};
    var u = usableEntries(opts.entries || []);
    if (!u.entries.length) {
      return Promise.resolve({ ok: false, status: 'blocked-no-key', fake: false,
        independent: false, mock: false,
        reason: 'Saved Groq/Gemini key nahi mili — independent ASR blocked, fake result nahi' +
          (u.blockedProviders.length ? ' (OpenRouter key hai par dedicated ASR adapter nahi)' : '') });
    }
    if (!opts.pcm || !opts.pcm.length) {
      return Promise.resolve({ ok: false, status: 'blocked-no-audio', fake: false,
        independent: false, mock: false, reason: 'Audio PCM nahi hai — independent ASR nahi chalega' });
    }
    var fetchFn = opts.fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) return Promise.resolve({ ok: false, status: 'blocked-provider', fake: false,
      independent: false, mock: false, reason: 'fetch available nahi' });
    var wav = encodeWav(opts.pcm, opts.sampleRate || 16000);
    var tried = [];
    function attempt(i) {
      if (i >= u.entries.length) {
        return { ok: false, status: 'provider-error', fake: false, independent: false,
          mock: false, tried: tried,
          reason: 'Independent ASR provider nahi chala: ' +
            tried.map(function (t) { return t.provider + ' (' + t.kind + ')'; }).join(', ') };
      }
      var entry = u.entries[i], provider = entry.provider;
      var models = PROVIDERS[provider].models;
      function tryModel(mi) {
        var model = models[mi];
        var req = provider === 'groq'
          ? buildGroqRequest(entry.key, wav, { model: model, language: opts.language, languageName: opts.languageName })
          : buildGeminiRequest(entry.key, wav, { model: model, languageName: opts.languageName });
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, opts.timeoutMs || 60000) : null;
        if (ctrl) req.init.signal = ctrl.signal;
        return fetchFn(req.url, req.init).then(function (res) {
          return res.text().then(function (text) {
            var data = null; try { data = JSON.parse(text); } catch (e) {}
            if (!res.ok) {
              var pe = providerError(provider, res.status, text, entry.key);
              if (pe.kind === 'model' && mi + 1 < models.length) return tryModel(mi + 1);
              tried.push(pe); return attempt(i + 1);
            }
            var parsed = provider === 'groq' ? parseGroq(data) : parseGemini(data);
            if (!parsed) {
              tried.push({ provider: provider, kind: 'empty', httpStatus: res.status,
                reason: PROVIDERS[provider].label + ' se words nahi aaye' });
              return attempt(i + 1);
            }
            return { ok: true, status: 'provider-responded', fake: false, mock: !!opts.mockTransport,
              independent: !opts.mockTransport, provider: provider, model: model,
              label: PROVIDERS[provider].label, kind: PROVIDERS[provider].kind,
              text: parsed.text, words: parsed.words, timedWords: parsed.timedWords,
              language: parsed.language || null, tried: tried,
              languageHint: opts.language ? { code: opts.language, name: opts.languageName || null } : null,
              note: opts.mockTransport ? 'MOCK transport test — asal provider run nahi, independent evidence nahi'
                : provider === 'groq'
                ? 'Groq Whisper asal provider run — local Whisper se alag independent ASR'
                : 'Gemini asal provider transcription — text evidence, word timestamps ka daava nahi' };
          });
        }).catch(function (err) {
          tried.push({ provider: provider,
            kind: err && err.name === 'AbortError' ? 'timeout' : 'network', httpStatus: 0,
            reason: redact(err && err.message || err, entry.key) });
          return attempt(i + 1);
        }).then(function (v) { if (timer) clearTimeout(timer); return v; },
                function (e) { if (timer) clearTimeout(timer); throw e; });
      }
      return tryModel(0);
    }
    return Promise.resolve().then(function () { return attempt(0); });
  }
  /* Evidence: asal provider result hi independent count hoga.
     Mock/blocked/self result independent NAHI. v113: Groq asal
     word timestamps + matched coverage >=90% + timed words >=90%
     + median anchor delta <=0.8s ho toh ye asal word-timestamp
     alignment evidence hai (method groq-word-timestamp-alignment,
     MFA/WhisperX forced alignment ka daava nahi). Gemini untimed,
     mock, kam coverage — approximate hi rahega. */
  function buildIndependentEvidence(input) {
    input = input || {};
    var result = input.result || null, ms = input.musicSync ||
      (root.LCVMusicSync || null);
    if (!result || !result.ok || !ms || !ms.buildAsrEvidence) return null;
    var ev = ms.buildAsrEvidence({ lyricWords: input.lyricWords || [],
      asrWords: result.words || [], lyricsFromAsr: false, clipLen: input.clipLen || 0, clipStart: input.clipStart || 0,
      model: (result.provider || '') + '/' + (result.model || '') });
    if (!ev) return null;
    var independent = !!(result.independent && !result.mock && !result.fake &&
      ORDER.indexOf(result.provider) >= 0);
    ev.asr.independent = independent;
    ev.asr.selfCheck = false;
    ev.asr.provider = result.provider;
    ev.asr.mock = !!result.mock;
    ev.asr.timedWords = !!result.timedWords;
    var timed = (result.words || []).filter(function (w) {
      return w && isFinite(+w.start) && isFinite(+w.end) && +w.end >= +w.start; }).length;
    var timedRatio = (result.words || []).length ? timed / result.words.length : 0;
    var fa = ev.forcedAlignment || {};
    var alignOk = !!(independent && result.provider === 'groq' && result.timedWords &&
      timedRatio >= 0.9 && fa.coverage >= 0.9 && fa.anchors >= 5 &&
      fa.medianAnchorDeltaSec != null && fa.medianAnchorDeltaSec <= 0.8);
    if (alignOk) {
      var med = fa.medianAnchorDeltaSec;
      ev.forcedAlignment = { performed: true, approximate: false,
        method: 'groq-word-timestamp-alignment',
        label: 'Groq word-timestamp alignment (asal provider word timestamps; MFA forced alignment nahi)',
        coverage: fa.coverage, timedWordRatio: Math.round(timedRatio * 1000) / 1000,
        confidence: Math.round(Math.min(0.95, fa.coverage *
          (med <= 0.35 ? 1 : med <= 0.8 ? 0.85 : 0.55)) * 1000) / 1000,
        medianAnchorDeltaSec: med,
        signedMedianOffsetSec: fa.signedMedianOffsetSec != null ? fa.signedMedianOffsetSec : null,
        offsetSpreadSec: fa.offsetSpreadSec != null ? fa.offsetSpreadSec : null,
        within035Pct: fa.within035Pct != null ? fa.within035Pct : null,
        offsetDirection: fa.offsetDirection || 'insufficient-anchors',
        offsetDefinition: fa.offsetDefinition || null,
        anchors: fa.anchors };
    }
    // v114: alignment threshold pura na ho tab bhi asal timed
    // evidence (timed ratio/anchors/median) validate tak jaye —
    // pehle ye wiring me gir jaata tha aur Judge sirf
    // approximate dekh kar evidence counted hi nahi karta tha.
    if (!alignOk && ev.forcedAlignment) {
      ev.forcedAlignment.timedWords = !!result.timedWords;
      ev.forcedAlignment.timedWordRatio = Math.round(timedRatio * 1000) / 1000;
      ev.forcedAlignment.provider = result.provider;
    }
    ev.asr.note = independent
      ? result.label + ' asal independent ASR run (match evidence)' +
        (alignOk ? ' + Groq word-timestamp alignment coverage ' +
          Math.round(ev.forcedAlignment.coverage * 100) + '%'
          : ' — word-timestamp alignment threshold pura nahi, approximate hi')
      : 'Mock/blocked ASR result — independent evidence NAHI, labelled mock';
    return ev;
  }
  var api = { PROVIDERS: PROVIDERS, ORDER: ORDER, detectProvider: detectProvider,
    usableEntries: usableEntries, status: status, encodeWav: encodeWav,
    buildGroqRequest: buildGroqRequest, buildGeminiRequest: buildGeminiRequest,
    parseGroq: parseGroq, parseGemini: parseGemini, transcribe: transcribe,
    buildIndependentEvidence: buildIndependentEvidence, redact: redact };
  root.LCVIndependentAsr = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
