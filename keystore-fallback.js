// Keystore fallback binder v11 — independent safety net.
// app.js ka key handler bade app init ke baad bind hota hai; agar usse pehle
// koi JS error aa jaye toh "Key add karo" button dead ho jata tha (screenshot
// wala bug). Ye chhoti file app.js ke baad chalti hai: agar app.js ne handler
// bind kar diya hai (window.__lcvKeyBound) toh ye kuch nahi karti, warna khud
// save + verify + box-empty + list wala handler laga deti hai.
// Keys sirf browser localStorage me rehti hain, kahin bheji nahi jati.
(function () {
  'use strict';
  if (window.__lcvKeyBound) return;
  var $ = function (id) { return document.getElementById(id); };
  var btn = $('apikeysave');
  if (!btn) return;
  var STORE = 'lcv_api_keys_v1';
  var LABEL = { gemini: 'Google Gemini', openai: 'OpenAI', claude: 'Anthropic Claude', groq: 'Groq', openrouter: 'OpenRouter', huggingface: 'Hugging Face', github: 'GitHub Token', other: 'Other' };
  function load() { try { var a = JSON.parse(localStorage.getItem(STORE) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && x.key; }) : []; } catch (e) { return []; } }
  function detect(v) {
    if (/^(AQ\.|AIza)/.test(v)) return 'gemini';
    if (/^sk-ant-/.test(v)) return 'claude';
    if (/^sk-or-/.test(v)) return 'openrouter';
    if (/^gsk_/.test(v)) return 'groq';
    if (/^hf_/.test(v)) return 'huggingface';
    if (/^(ghp_|gho_|github_pat_)/.test(v)) return 'github';
    if (/^sk-/.test(v)) return 'openai';
    return null;
  }
  function renderList() {
    var box = $('apikeylist'), keys = load(), status = $('apikeystatus');
    if (status) {
      status.textContent = keys.length ? '● ' + keys.length + ' key(s) is browser me saved hain' : '○ Koi key saved nahi hai';
      status.className = 'secure-key-status' + (keys.length ? ' on' : '');
    }
    if (!box) return;
    box.innerHTML = '';
    if (!keys.length) { box.innerHTML = '<p class="hint">Abhi koi key saved nahi hai. Upar naam + provider + key daal ke add karo.</p>'; return; }
    keys.forEach(function (entry) {
      var row = document.createElement('div'); row.className = 'api-key-item';
      var info = document.createElement('div'); info.className = 'api-key-info';
      var t = document.createElement('b'); t.textContent = '🔑 ' + (entry.name || 'Bina naam');
      var m = document.createElement('small'); m.textContent = (LABEL[entry.provider] || entry.provider) + ' · ••••••••' + String(entry.key).slice(-4);
      info.append(t, m);
      var del = document.createElement('button'); del.type = 'button'; del.className = 'btn ghost'; del.textContent = '🗑';
      del.addEventListener('click', function () {
        localStorage.setItem(STORE, JSON.stringify(load().filter(function (x) { return x.id !== entry.id; })));
        renderList();
      });
      row.append(info, del); box.appendChild(row);
    });
  }
  function say(t, ok) {
    var msg = $('apikeymsg');
    if (msg) { msg.textContent = t; msg.className = 'hint' + (ok ? ' ok' : ''); }
    if (window.__lcvToast) window.__lcvToast(t);
  }
  btn.addEventListener('click', function () {
    var v = ($('apikey').value || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    if (!v) { say('⚠️ Pehle API key paste karo, phir Key add karo dabao'); $('apikey').focus(); return; }
    if (v.length < 8) { say('⚠️ Ye key bahut chhoti lag rahi hai — poori key paste karo'); return; }
    var provider = $('apiprovider').value, note = '', det = detect(v);
    if (det && det !== provider) { note = ' Provider khud sahi kiya: ' + LABEL[det] + '.'; provider = det; $('apiprovider').value = det; }
    var name = ($('apikeyname').value.trim() || LABEL[provider] + ' key');
    var total = 0, verified = false;
    try {
      var keys = load(), dup = -1;
      keys.forEach(function (x, i) { if (x.key === v) dup = i; });
      if (dup >= 0) keys[dup] = Object.assign({}, keys[dup], { name: name, provider: provider });
      else keys.push({ id: 'k' + Date.now() + Math.random().toString(36).slice(2, 7), name: name, provider: provider, key: v });
      localStorage.setItem(STORE, JSON.stringify(keys));
      var back = JSON.parse(localStorage.getItem(STORE) || '[]');
      verified = Array.isArray(back) && back.some(function (x) { return x && x.key === v && x.provider === provider; });
      total = Array.isArray(back) ? back.length : 0;
      if (!verified) throw new Error('verify fail');
    } catch (e) { say('⚠️ Key save verify nahi hui — normal tab me kholo (incognito nahi) aur phir try karo'); return; }
    // Verified — saved key list me rahegi, sirf input box empty honge
    $('apikey').value = ''; $('apikeyname').value = ''; $('apikey').type = 'password';
    try { renderList(); } catch (e) {}
    say('✅ Verified — "' + name + '" (' + LABEL[provider] + ') save ho gayi! Kul ' + total + ' key(s), agents ACTIVE. Box empty hai — dusri key add karo.' + note, true);
    $('apikeyname').focus();
  });
  var tog = $('apikeytoggle');
  if (tog) tog.addEventListener('click', function () {
    var inp = $('apikey'), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    tog.textContent = show ? '🙈 Chhupao' : '👁 Dikhao';
    if (show) setTimeout(function () { inp.type = 'password'; tog.textContent = '👁 Dikhao'; }, 15000);
  });
  var rem = $('apikeyremove');
  if (rem) rem.addEventListener('click', function () {
    try { localStorage.removeItem(STORE); } catch (e) {}
    $('apikey').value = ''; $('apikeyname').value = ''; renderList();
    say('Sab keys delete ho gayi, agents OFF');
  });
  renderList();
  window.__lcvKeyBound = 'fallback';
})();
