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
  var btn = $('taskrun'), box = $('tasktext'), out = $('taskout'), status = $('autotaskstatus');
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
  function say(t, cls) { if (status) { status.textContent = t; status.className = 'hint' + (cls ? ' ' + cls : ''); } }
  var running = false, timer = null, lastHash = '';
  function run(manual) {
    var task = box.value.trim();
    if (!task) { if (manual) { out.textContent = '⚠️ Bas task likho — agent apne aap chal jayega.'; say('⚠️ Task khaali hai — kuch likho, phir auto chalega.'); box.focus(); } return; }
    if (running || (!manual && task === lastHash)) return;
    var entries = keys();
    if (!entries.length) { out.textContent = '⚠️ Chat wali saved key nahi mili. Upar Gemini/Groq/OpenRouter key add karo — saved keys delete nahi hongi.'; say('⚠️ Koi chat key saved nahi hai — pehle key add karo.'); return; }
    if (!window.LCVAgentsApi) { out.textContent = '⚠️ Connector load nahi hua — page reload karo.'; say('⚠️ Connector load nahi hua — reload karo.'); return; }
    running = true; lastHash = task; btn.disabled = true; btn.textContent = '⏳ Auto agent chal raha hai…';
    say('⏳ Agent chal raha hai… (' + LABEL[entries[0].provider] + ' auto key)');
    out.textContent = '⏳ Jawab aa raha hai…';
    var system = 'Tum Love in Code Studio ke auto agent ho. User Abhishek hai, Hinglish me short saaf jawab do. Jo kaam asal me nahi kar sakte, "ho gaya" jhooth mat bolo — steps batao.';
    var i = 0, lastErr = null;
    (function tryNext() {
      if (i >= entries.length) {
        running = false; lastHash = ''; btn.disabled = false; btn.textContent = '▶️ Abhi chalao';
        var msg = window.LCVAgentsApi.redact(lastErr && lastErr.message || lastErr || 'unknown error', entries[0].key);
        out.textContent = '⚠️ ' + msg + ' (saved keys safe hain, delete nahi hui)';
        say('⚠️ Agent ruk gaya: ' + msg);
        return;
      }
      var entry = entries[i++];
      say('⏳ Agent chal raha hai… (' + LABEL[entry.provider] + ' auto key)');
      window.LCVAgentsApi.runAgent({ provider: entry.provider, key: entry.key, model: '', system: system, task: task })
        .then(function (answer) {
          running = false; btn.disabled = false; btn.textContent = '▶️ Abhi chalao';
          out.dataset.answer = answer;
          out.textContent = '🤖 Auto agent ka jawab (' + LABEL[entry.provider] + '):\n\n' + answer;
          say('✅ Jawab aa gaya (' + LABEL[entry.provider] + ' auto key).', 'ok');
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
