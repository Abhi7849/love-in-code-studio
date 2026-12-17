// Agent-task fallback binder v13 — independent safety net (keystore jaisa).
// Bug tha: app.js me $/toast pehle IIFE ke andar band the aur agent code
// bahar tha, isliye "Abhi chalao" click par silent ReferenceError hota tha,
// status "Auto mode ready" par atka rehta tha. app.js ab fix hai aur
// window.__lcvTaskBound set karta hai; agar kabhi app init pehle hi marr
// jaye toh ye file khud task box bind kar deti hai. Saved keys sirf padhti
// hai, delete kabhi nahi karti. Har haal me visible status dikhta hai.
(function () {
  'use strict';
  if (window.__lcvTaskBound) return;
  var $ = function (id) { return document.getElementById(id); };
  var btn = $('taskrun'), box = $('tasktext'), out = $('taskout');
  if (!btn || !box || !out) return;
  var STORE = 'lcv_api_keys_v1';
  var LABEL = { gemini: 'Google Gemini', groq: 'Groq', openrouter: 'OpenRouter', openai: 'OpenAI', claude: 'Anthropic Claude', huggingface: 'Hugging Face' };
  var ORDER = ['gemini', 'groq', 'openrouter', 'openai', 'claude', 'huggingface'];
  function keys() {
    try {
      var a = JSON.parse(localStorage.getItem(STORE) || '[]');
      if (!Array.isArray(a)) a = [];
      var old = localStorage.getItem('lcv_agent_api_key');
      if (old && !a.some(function (x) { return x && x.key === old; })) a.push({ name: 'Meri pehli key', provider: localStorage.getItem('lcv_agent_provider') || 'gemini', key: old });
      return a.filter(function (x) { return x && x.key && LABEL[x.provider]; })
        .sort(function (x, y) { return ORDER.indexOf(x.provider) - ORDER.indexOf(y.provider); });
    } catch (e) { return []; }
  }
  var running = false, timer = null, lastHash = '';
  function run(manual) {
    var task = box.value.trim();
    if (!task) { if (manual) { out.textContent='⚠️'; box.focus(); } return; }
    if (running || (!manual && task === lastHash)) return;
    // v59 fallback bhi editing khud apply karta hai (DOM controls se),
    // suggestions nahi deta — chahe key ho ya na ho.
    if (/(best editing|edit|reel|video|gaana|song|look|style|1080|720|480|effect|preview|mp4)/i.test(task) && !/(caption|hashtag)/i.test(task)) {
      var t = task.toLowerCase(), done = [];
      var tpl = /romantic|love|pyaar/.test(t) ? 'romantic' : /sad|dard/.test(t) ? 'sad' : /attitude|swag/.test(t) ? 'attitude' : /lofi|lo-fi|chill/.test(t) ? 'lofi' : 'trend';
      var tb = document.querySelector('#templates button[data-tpl="' + tpl + '"]');
      if (tb) { tb.click(); done.push('🎨 Look: ' + tpl); }
      var qid = /480|chhota file|small file|data saver/.test(t) ? 'q480' : /720/.test(t) ? 'q720' : 'q1080';
      var q = document.getElementById(qid);
      if (q) { q.click(); done.push('🎬 Quality: ' + qid.slice(1) + 'p'); }
      var dur = /60\s*(s|sec)/.test(t) ? '60' : /pura|full/.test(t) ? 'full' : '30';
      var db = document.querySelector('#durbtns button[data-dur="' + dur + '"]');
      if (db) { db.click(); done.push('⏱️ Duration: ' + dur + (dur === 'full' ? '' : 's') + ' (best part)'); }
      var fp = document.getElementById('fxparticles'); if (fp) { fp.checked = !/(particle|effect).*(band|off)/.test(t); done.push('✨ Effects auto-best: ' + tpl + ' look + particles ' + (fp.checked ? 'On' : 'Off') + ' + slow-mo zoom'); }
      var lang = /c\+\+|cpp/.test(t) ? 'cpp' : /javascript/.test(t) ? 'javascript' : /python/.test(t) ? 'python' : /\bjava\b/.test(t) ? 'java' : /c program|c language/.test(t) ? 'c' : '';
      if (lang) { var lb = document.querySelector('#codelangbtns button[data-codelang="' + lang + '"]'); if (lb) { lb.click(); done.push('</> Programming language: ' + lang); } }
      var bub = document.getElementById('bubblebtn');
      if (bub) { var wantBub = /bubble on|emoji chahiye/.test(t); var isOn = /:\s*On/.test(bub.textContent); if (wantBub !== isOn) bub.click(); done.push('🫧 Bubble emoji ' + (wantBub ? 'On' : 'Off')); }
      if (manual) { var pv = document.getElementById('s5'); if (pv) pv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var play = document.getElementById('play'); if (play && !play.disabled) setTimeout(function () { play.click(); }, 300);
        done.push('▶️ Preview play kar diya'); }
      lastHash = task;
      out.dataset.answer = '⭐ Best Editing ho gaya — khud apply kiya:\n\n' + done.map(function (x) { return '• ' + x; }).join('\n');
      out.textContent = out.dataset.answer;
      return;
    }
    var entries = keys();
    if (!entries.length) { out.textContent='⚠️ Key add karo'; return; }
    if (!window.LCVAgentsApi) { out.textContent='⚠️ Reload'; return; }
    running = true; lastHash = task; btn.disabled = true; btn.textContent='⏳';
    out.textContent='⏳';
    var system = 'Tum Love in Code Studio ke auto agent ho. User Abhishek hai, Hinglish me short saaf jawab do. Editing ka kaam page khud apply karta hai — suggestions/steps mat do.';
    var i = 0, lastErr = null;
    (function tryNext() {
      if (i >= entries.length) {
        running = false; lastHash = ''; btn.disabled = false; btn.textContent='▶️ Chalao';
        var msg = window.LCVAgentsApi.redact(lastErr && lastErr.message || lastErr || 'unknown error', entries[0].key);
        out.textContent='⚠️ '+msg;
        return;
      }
      var entry = entries[i++];
      window.LCVAgentsApi.runAgent({ provider: entry.provider, key: entry.key, model: '', system: system, task: task })
        .then(function (answer) {
          running = false; btn.disabled = false; btn.textContent='▶️ Chalao';
          out.dataset.answer = answer;
          out.textContent = answer;
        })
        .catch(function (e) { lastErr = e; tryNext(); });
    })();
  }
  btn.addEventListener('click', function () { run(true); });
  box.addEventListener('paste', function () { clearTimeout(timer); timer = setTimeout(function () { run(false); }, 700); });
  box.addEventListener('input', function () {
    clearTimeout(timer);
    if (box.value.trim().length >= 4) timer = setTimeout(function () { run(false); }, 3000);
  });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); clearTimeout(timer); run(true); }
  });
  var copy = $('taskcopy');
  if (copy) copy.addEventListener('click', function () {
    var t = out.dataset.answer || '';
    if (t && navigator.clipboard) navigator.clipboard.writeText(t).then(function () { say('✅ Jawab copy ho gaya.', 'ok'); });
    else say('⚠️ Pehle agent chalao, phir copy hoga.');
  });
  window.__lcvTaskBound = 'fallback';
  window.__lcvRunAutoTask = run;
})();
