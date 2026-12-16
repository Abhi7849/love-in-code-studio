// Agent API connector — browser seedha provider ko call karta hai.
// Key sirf chune hue provider ko jati hai, kahin aur nahi, log bhi nahi.
(function (root) {
  'use strict';
  var PROVIDERS = {
    gemini: { label: 'Google Gemini', model: 'gemini-2.0-flash', chat: true },
    openai: { label: 'OpenAI', model: 'gpt-4o-mini', chat: true },
    claude: { label: 'Anthropic Claude', model: 'claude-3-5-haiku-latest', chat: true },
    groq: { label: 'Groq', model: 'llama-3.3-70b-versatile', chat: true },
    openrouter: { label: 'OpenRouter', model: 'openai/gpt-4o-mini', chat: true },
    huggingface: { label: 'Hugging Face', model: 'meta-llama/Llama-3.1-8B-Instruct', chat: true },
    github: { label: 'GitHub Token', model: '', chat: false, why: 'GitHub token se agent chat yahan connect nahi hota — Gemini/OpenAI/Claude/Groq/OpenRouter key use karo.' },
    other: { label: 'Other', model: '', chat: false, why: '"Other" provider ka address site ko nahi pata — key add karte time sahi provider chuno (Gemini/OpenAI/Claude/Groq/OpenRouter).' }
  };
  function redact(text, key) {
    var s = String(text == null ? '' : text);
    if (key) s = s.split(key).join('•••key•••');
    return s.replace(/(api[_-]?key|authorization|x-api-key)["':=\s]+[^\s"',}]+/gi, '$1 •••');
  }
  function buildRequest(provider, key, model, system, task) {
    var p = PROVIDERS[provider];
    if (!p) throw new Error('Provider nahi pehchana: ' + provider);
    if (!p.chat) throw new Error(p.why);
    model = (model || p.model).trim();
    var json = { 'Content-Type': 'application/json' };
    if (provider === 'gemini') {
      return { url: 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
        init: { method: 'POST', headers: Object.assign({}, json, { 'x-goog-api-key': key }),
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: task }] }] }) } };
    }
    if (provider === 'claude') {
      return { url: 'https://api.anthropic.com/v1/messages',
        init: { method: 'POST', headers: Object.assign({}, json, { 'x-api-key': key,
            'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }),
          body: JSON.stringify({ model: model, max_tokens: 1500, system: system,
            messages: [{ role: 'user', content: task }] }) } };
    }
    var urls = { openai: 'https://api.openai.com/v1/chat/completions',
      groq: 'https://api.groq.com/openai/v1/chat/completions',
      openrouter: 'https://openrouter.ai/api/v1/chat/completions',
      huggingface: 'https://router.huggingface.co/v1/chat/completions' };
    return { url: urls[provider],
      init: { method: 'POST', headers: Object.assign({}, json, { Authorization: 'Bearer ' + key }),
        body: JSON.stringify({ model: model, messages: [
          { role: 'system', content: system }, { role: 'user', content: task }] }) } };
  }
  function parseResponse(provider, data) {
    if (!data || typeof data !== 'object') return '';
    if (provider === 'gemini') {
      var c = (data.candidates || [])[0];
      return c && c.content && c.content.parts ? c.content.parts.map(function (x) { return x.text || ''; }).join('').trim() : '';
    }
    if (provider === 'claude') {
      return (data.content || []).map(function (x) { return x.text || ''; }).join('').trim();
    }
    var m = (data.choices || [])[0];
    return m && m.message ? String(m.message.content || '').trim() : '';
  }
  function providerError(data, status) {
    var msg = '';
    if (data && typeof data === 'object') {
      msg = (data.error && (data.error.message || data.error)) || data.message || '';
      if (typeof msg !== 'string') msg = JSON.stringify(msg);
    }
    var hint = status === 401 || status === 403 ? 'Key galat/revoke ho sakti hai — nayi key bana ke add karo.'
      : status === 429 ? 'Limit khatam (429) — thodi der baad try karo ya dusri key chuno.'
      : status === 404 ? 'Model naam galat ho sakta hai — model box check karo.'
      : '';
    return ('Provider ne mana kiya (HTTP ' + status + ')' + (msg ? ': ' + msg : '') + (hint ? ' ' + hint : '')).slice(0, 500);
  }
  // fetchFn injectable hai taaki mock test me asli key/network na lage.
  function runAgent(opts, fetchFn) {
    var provider = opts.provider, key = opts.key;
    var req;
    try { req = buildRequest(provider, key, opts.model, opts.system, opts.task); }
    catch (e) { return Promise.reject(e); }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, opts.timeoutMs || 60000) : null;
    if (ctrl) req.init.signal = ctrl.signal;
    return (fetchFn || fetch)(req.url, req.init).then(function (res) {
      return res.text().then(function (text) {
        var data = null; try { data = JSON.parse(text); } catch (e) {}
        if (!res.ok) throw new Error(redact(providerError(data, res.status), key));
        var out = parseResponse(provider, data);
        if (!out) throw new Error('Provider se jawab khaali aaya. Model naam check karke dobara try karo.');
        return redact(out, key);
      });
    }).catch(function (e) {
      if (e && e.name === 'AbortError') throw new Error('60 second me jawab nahi aaya — internet check karke dobara try karo.');
      if (e instanceof TypeError) throw new Error('Browser se provider tak baat nahi hui (network/CORS). Internet check karo; kuch provider browser call rok sakte hain — dusri key/provider try karo.');
      throw new Error(redact(e && e.message || e, key));
    }).then(function (v) { if (timer) clearTimeout(timer); return v; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  var api = { PROVIDERS: PROVIDERS, buildRequest: buildRequest, parseResponse: parseResponse, redact: redact, runAgent: runAgent };
  root.LCVAgentsApi = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
