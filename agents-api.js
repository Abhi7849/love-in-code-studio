// Agent API connector — browser seedha provider ko call karta hai.
// Key sirf chune hue provider ko jati hai, kahin aur nahi, log bhi nahi.
//
// v65 MODEL FALLBACK: purane model band ho jayen (404) toh wahi key par
// current model khud try hoga; key full nahi maani jayegi.
// v64 KEY FALLBACK: ek key full/galat/limit (403/401/429/402...) ho toh
// rukna nahi hai — agli saved key khud try hogi, chahe dusra provider ho
// ya usi provider ki dusri key. Full wali key yaad (cooldown) rahegi taaki
// agli baar woh pehle try na ho; woh delete kabhi nahi hoti, aur sab keys
// cooldown me hon toh woh aakhri me phir bhi try hogi.
(function (root) {
  'use strict';
  var PROVIDERS = {
    gemini: { label: 'Google Gemini', model: 'gemini-flash-latest', models: ['gemini-flash-latest','gemini-3.8-flash','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite'], chat: true },
    openai: { label: 'OpenAI', model: 'gpt-4o-mini', chat: true },
    claude: { label: 'Anthropic Claude', model: 'claude-3-5-haiku-latest', chat: true },
    groq: { label: 'Groq', model: 'openai/gpt-oss-120b', models: ['openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3.8-27b'], chat: true },
    openrouter: { label: 'OpenRouter', model: 'openai/gpt-4o-mini', chat: true },
    huggingface: { label: 'Hugging Face', model: 'meta-llama/Llama-3.1-8B-Instruct', chat: true },
    github: { label: 'GitHub Token', model: '', chat: false, why: 'GitHub token se agent chat yahan connect nahi hota — Gemini/OpenAI/Claude/Groq/OpenRouter key use karo.' },
    other: { label: 'Other', model: '', chat: false, why: '"Other" provider ka address site ko nahi pata — key add karte time sahi provider chuno (Gemini/OpenAI/Claude/Groq/OpenRouter).' }
  };
  var COOLDOWN_STORE = 'lcv_key_cooldown_v1'; // sirf "ye key abhi full hai" yaad; keys wala storage alag hai, use haath nahi lagta
  function redact(text, key) {
    var s = String(text == null ? '' : text);
    if (key) s = s.split(key).join('•••key•••');
    return s
      .replace(/https?:\/\/[^\s"'<>]+/gi, '[link]')            // manage-page URL / key-hash kabhi na dikhe
      .replace(/\b[0-9a-f]{24,}\b/gi, '•••')                   // lambe hex id/hash
      .replace(/(api[_-]?key|authorization|x-api-key)["':=\s]+[^\s"',}]+/gi, '$1 •••')
      .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|AQ\.[A-Za-z0-9_-]{8,}|gsk_[A-Za-z0-9_-]{8,}|hf_[A-Za-z0-9_-]{8,})\b/g, '•••key•••');
  }
  // Key ke prefix se provider pehchano — 'Other' me saved key bhi fallback me lage
  function detectProvider(v) {
    v = String(v || '');
    if (/^(AQ\.|AIza)/.test(v)) return 'gemini';
    if (/^sk-ant-/.test(v)) return 'claude';
    if (/^sk-or-/.test(v)) return 'openrouter';
    if (/^gsk_/.test(v)) return 'groq';
    if (/^hf_/.test(v)) return 'huggingface';
    if (/^(ghp_|gho_|github_pat_)/.test(v)) return 'github';
    if (/^sk-/.test(v)) return 'openai';
    return null;
  }
  // Saved entries -> chat me chal sakne wali keys. Provider galat/'Other'
  // ho toh prefix se sahi; ek hi key dobara nahi; usi provider ki alag
  // keys sab rahengi (ek full ho toh dusri wahi provider wali lagegi).
  function usableEntries(entries) {
    var seen = {}, out = [];
    (entries || []).forEach(function (e) {
      if (!e || !e.key || seen[e.key]) return;
      var provider = detectProvider(e.key) || e.provider;
      if (!PROVIDERS[provider] || !PROVIDERS[provider].chat) return;
      seen[e.key] = 1;
      out.push(Object.assign({}, e, { provider: provider }));
    });
    return out;
  }
  function modelList(provider, wanted) {
    var p = PROVIDERS[provider] || {}, out = [], seen = {};
    [wanted].concat(p.models || [p.model]).forEach(function (m) {
      m = String(m || '').trim(); if (m && !seen[m]) { seen[m] = 1; out.push(m); }
    });
    return out;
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
  // Error ki wajah pehchano — har wajah par agli key try hogi, bas cooldown
  // ka time wajah ke hisaab se hoga.
  function classifyError(status, msg) {
    var s = String(msg || '').toLowerCase();
    if (/limit exceeded|quota|insufficient|credit|billing|balance|payment required|exceeded your current/.test(s) || status === 402) return 'limit';
    if (status === 429 || /rate limit|too many requests/.test(s)) return 'rate';
    if (status === 401 || status === 403 || /invalid.*key|unauthorized|forbidden|revoked/.test(s)) return 'auth';
    if (status === 404 || /model.*(not found|does not exist)/.test(s)) return 'model';
    if (status >= 500) return 'server';
    return 'other';
  }
  var KIND_TEXT = {
    limit: 'key ki limit full hai', auth: 'key galat/revoke lagti hai',
    rate: 'abhi rate-limit hai', model: 'model nahi mila',
    server: 'provider server down hai', network: 'network/CORS se baat nahi hui',
    timeout: 'jawab me der lagi', empty: 'jawab khaali aaya',
    'bad-answer': 'jawab kaam ka nahi aaya', other: 'provider ne mana kiya'
  };
  function providerError(provider, data, status) {
    var msg = '';
    if (data && typeof data === 'object') {
      msg = (data.error && (data.error.message || data.error)) || data.message || '';
      if (typeof msg !== 'string') msg = JSON.stringify(msg);
    }
    var kind = classifyError(status, msg);
    var label = (PROVIDERS[provider] && PROVIDERS[provider].label) || provider || 'Provider';
    // Saaf chhota message — raw provider text/URL/hash user ko nahi dikhega
    return { kind: kind, message: label + ' ' + (KIND_TEXT[kind] || KIND_TEXT.other) + ' (HTTP ' + status + ')' };
  }
  function makeError(message, kind, status, provider) {
    var e = new Error(message);
    e.kind = kind || 'other'; e.status = status || 0; e.provider = provider || '';
    return e;
  }
  // ---- cooldown: full key yaad rakho, delete kabhi nahi ----
  function storage() {
    try { return root.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null); }
    catch (e) { return null; }
  }
  function entryId(entry) {
    return String(entry.provider || '') + ':' + String(entry.id || String(entry.key || '').slice(-4));
  }
  function loadCooldowns() {
    var st = storage(); if (!st) return {};
    try { var o = JSON.parse(st.getItem(COOLDOWN_STORE) || '{}'); return (o && typeof o === 'object') ? o : {}; }
    catch (e) { return {}; }
  }
  function saveCooldowns(o) {
    var st = storage(); if (!st) return;
    try { st.setItem(COOLDOWN_STORE, JSON.stringify(o)); } catch (e) {}
  }
  function cooldownMs(kind, msg) {
    // Provider reset time bole toh wahi (cap 31 din), warna wajah ke hisaab se
    var m = /resets?\s+(\d{4}-\d{2}-\d{2}[T ][0-9:]+(?:\.\d+)?Z?)/i.exec(String(msg || ''));
    if (m) {
      var t = Date.parse(m[1].replace(' ', 'T'));
      if (t > Date.now()) return Math.min(t - Date.now(), 31 * 24 * 3600 * 1000);
    }
    if (kind === 'limit') return 6 * 3600 * 1000;   // limit full: 6 ghante baad phir pehle try
    if (kind === 'auth') return 24 * 3600 * 1000;   // galat key: 1 din peeche
    if (kind === 'rate') return 15 * 60 * 1000;
    if (kind === 'model') return 3600 * 1000;
    return 5 * 60 * 1000;                            // server/network/timeout: thodi der peeche
  }
  function markCooldown(entry, err) {
    if (!entry) return;
    var o = loadCooldowns(), now = Date.now();
    Object.keys(o).forEach(function (k) { if (!o[k] || o[k].until <= now) delete o[k]; });
    o[entryId(entry)] = { until: now + cooldownMs(err && err.kind, err && err.rawMessage), kind: (err && err.kind) || 'other' };
    saveCooldowns(o);
  }
  function clearCooldown(entry) {
    if (!entry) return;
    var o = loadCooldowns();
    if (o[entryId(entry)]) { delete o[entryId(entry)]; saveCooldowns(o); }
  }
  // Jo key full yaad hai woh peeche, baaki pehle (input order waise ka waisa).
  // Sab cooldown me hon toh bhi sab try hongi — bas order badlega.
  function orderEntries(entries) {
    var o = loadCooldowns(), now = Date.now();
    return (entries || []).map(function (e, i) {
      var c = o[entryId(e)];
      return { e: e, i: i, until: (c && c.until > now) ? c.until : 0 };
    }).sort(function (a, b) {
      if (!!a.until !== !!b.until) return a.until ? 1 : -1;
      if (a.until && b.until && a.until !== b.until) return a.until - b.until;
      return a.i - b.i;
    }).map(function (x) { return x.e; });
  }
  // fetchFn injectable hai taaki mock test me asli key/network na lage.
  function runAgentModel(opts, fetchFn) {
    var provider = opts.provider, key = opts.key;
    var req;
    try { req = buildRequest(provider, key, opts.model, opts.system, opts.task); }
    catch (e) { return Promise.reject(makeError(redact(e.message, key), 'other', 0, provider)); }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, opts.timeoutMs || 30000) : null;
    if (ctrl) req.init.signal = ctrl.signal;
    return (fetchFn || fetch)(req.url, req.init).then(function (res) {
      return res.text().then(function (text) {
        var data = null; try { data = JSON.parse(text); } catch (e) {}
        if (!res.ok) {
          var pe = providerError(provider, data, res.status);
          var err = makeError(pe.message, pe.kind, res.status, provider);
          err.rawMessage = redact(text, key); // sirf reset-time padhne ke liye, dikhaya nahi jata
          throw err;
        }
        var out = parseResponse(provider, data);
        if (!out) throw makeError(((PROVIDERS[provider] || {}).label || provider) + ' se jawab khaali aaya', 'empty', res.status, provider);
        return redact(out, key);
      });
    }).catch(function (e) {
      if (e && e.kind) throw e;
      if (e && e.name === 'AbortError') throw makeError(((PROVIDERS[provider] || {}).label || provider) + ' jawab me der lagi', 'timeout', 0, provider);
      if (e instanceof TypeError) throw makeError(((PROVIDERS[provider] || {}).label || provider) + ' network/CORS se baat nahi hui', 'network', 0, provider);
      throw makeError(redact(e && e.message || e, key), 'other', 0, provider);
    }).then(function (v) { if (timer) clearTimeout(timer); return v; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  // 404/model-not-found par wahi key, agla current model. Dusri galti
  // (limit/auth/rate) par model badalna bekaar hai — seedha key fallback.
  function runAgent(opts, fetchFn) {
    var models = modelList(opts.provider, opts.model), i = 0;
    function next(lastErr) {
      if (i >= models.length) return Promise.reject(lastErr);
      var model = models[i++];
      return runAgentModel(Object.assign({}, opts, { model: model }), fetchFn)
        .catch(function (e) {
          if (e && e.kind === 'model' && i < models.length) return next(e);
          if (e) e.model = model;
          throw e;
        });
    }
    return next(null);
  }
  // ---- v64: ek key full ho toh dusri khud ----
  // entries: saved keys (usableEntries se saaf hongi), opts: {system,task,model,timeoutMs}
  // hooks: {onTry(entry,index,total,prevErr), validate(answer,entry)->bool, fetchFn}
  // Resolve: {answer, entry, tried:[{provider,label,kind,status}], switched}
  // Sab fail: aggregate error, .tried ke saath, saaf message (koi raw URL/key nahi)
  function runWithFallback(entries, opts, hooks) {
    opts = opts || {}; hooks = hooks || {};
    var list = orderEntries(usableEntries(entries));
    var tried = [];
    function attempt(i, prevErr) {
      if (i >= list.length) {
        var detail = tried.map(function (t) {
          return t.label + ' — ' + (KIND_TEXT[t.kind] || KIND_TEXT.other) + (t.status ? ' (HTTP ' + t.status + ')' : '');
        }).join('; ');
        var err = makeError(list.length
          ? 'Saari ' + list.length + ' key try ki, koi nahi chali: ' + detail + '. Nayi key add karo ya thodi der baad try karo — saved keys delete nahi hui hain.'
          : 'Koi chal sakne wali key saved nahi hai — Gemini/Groq/OpenRouter key add karo.', 'all-failed', 0, '');
        err.tried = tried; err.allFailed = true;
        return Promise.reject(err);
      }
      var entry = list[i];
      if (hooks.onTry) { try { hooks.onTry(entry, i, list.length, prevErr || null); } catch (e) {} }
      return runAgent({ provider: entry.provider, key: entry.key, model: opts.model || '',
        system: opts.system, task: opts.task, timeoutMs: opts.timeoutMs }, hooks.fetchFn)
        .then(function (answer) {
          if (hooks.validate && !hooks.validate(answer, entry)) {
            throw makeError(((PROVIDERS[entry.provider] || {}).label || entry.provider) + ' jawab kaam ka nahi aaya', 'bad-answer', 0, entry.provider);
          }
          clearCooldown(entry);
          return { answer: answer, entry: entry, tried: tried, switched: tried.length > 0 };
        })
        .catch(function (e) {
          tried.push({ provider: entry.provider,
            label: (PROVIDERS[entry.provider] || {}).label || entry.provider,
            kind: (e && e.kind) || 'other', status: (e && e.status) || 0 });
          if (!e || (e.kind !== 'bad-answer' && e.kind !== 'model')) markCooldown(entry, e); // model 404 = key buri nahi // jawab bura = key buri nahi
          return attempt(i + 1, e); // rukna nahi — dusri key khud
        });
    }
    return attempt(0, null);
  }
  var api = { PROVIDERS: PROVIDERS, buildRequest: buildRequest, parseResponse: parseResponse,
    redact: redact, runAgent: runAgent, runWithFallback: runWithFallback,
    usableEntries: usableEntries, detectProvider: detectProvider, orderEntries: orderEntries,
    classifyError: classifyError, modelList: modelList, COOLDOWN_STORE: COOLDOWN_STORE };
  root.LCVAgentsApi = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
