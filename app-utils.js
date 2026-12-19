/* Love in Code — app-utils.js (v123 modular split, stage 3)
   Pure helpers jo pehle app.js ke andar the. Koi DOM state, koi
   saved-key access nahi — sirf time/format/text-match utilities.
   app.js inhe window.LCVUtils se leta hai; behaviour bilkul waisa
   hi hai jaisa split se pehle tha (tools/v123_check.js se verify). */
(function (global) {
  'use strict';

  function localStorageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function localStorageSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  // Seconds -> "m:ss"
  function fmtTime(s) {
    return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  }

  // "1:03" / "63" / "1:03.5" -> seconds, galat ho toh null
  function parseTime(v) {
    var m = String(v || '').trim().match(/^(?:(\d+):)?([0-5]?\d)(?:\.(\d+))?$/);
    if (!m) return null;
    return (+(m[1] || 0)) * 60 + (+m[2]) + (m[3] ? +('0.' + m[3]) : 0);
  }

  function withTimeout(promise, ms, fallback) {
    return Promise.race([Promise.resolve(promise),
      new Promise(function (r) { setTimeout(function () { r(fallback); }, ms); })]);
  }

  // User/API text ko innerHTML me daalne se pehle hamesha ye lagao.
  // & < > " ' sab escape — text aur attribute dono context safe.
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normKey(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function stripTitleNoise(s) {
    return String(s || '')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\((?:official|lyric|lyrics|audio|video|music|hd|4k|full|visualizer|mv)[^)]*\)/gi, ' ')
      .replace(/\b(official\s+)?(music\s+)?(video|audio)\b/gi, ' ')
      .replace(/\b(lyric\s*video|lyrics|full\s+song|video\s+song|visualizer|hd|4k|mv|song|gaana)\b/gi, ' ')
      .replace(/\b(mp3|m4a|320\s?kbps|256\s?kbps|128\s?kbps|kbps|pagalworld|djpunjab|mrjatt|download|www|com|in)\b/gi, ' ')
      .replace(/\b\d{3,}\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function phoneticKey(s) {
    return normKey(s)
      .replace(/ph/g, 'f').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/z/g, 'j')
      .replace(/v/g, 'w').replace(/chh/g, 'ch').replace(/sh/g, 's')
      .replace(/(kh|gh|jh|th|dh|bh|ch)/g, function (m) { return m[0]; })
      .replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u')
      .replace(/ai/g, 'e').replace(/au/g, 'o').replace(/ei/g, 'e').replace(/ou/g, 'o')
      .replace(/(.)\1+/g, '$1').replace(/\bh(?=[aeiou])/g, '').trim();
  }

  function editDist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var dp = Array.from({ length: b.length + 1 }, function (_, i) { return i; });
    for (var i = 1; i <= a.length; i++) {
      var prev = dp[0]; dp[0] = i;
      for (var j = 1; j <= b.length; j++) {
        var cur = dp[j];
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
      }
    }
    return dp[b.length];
  }

  function wordFuzzy(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (phoneticKey(a) === phoneticKey(b)) return 0.94;
    if (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a))) return 0.82;
    var d = editDist(a, b), lim = Math.max(a.length, b.length) >= 7 ? 2 : 1;
    return d <= lim ? 0.9 - d * 0.18 : 0;
  }

  function tokenCover(query, text) {
    var qw = normKey(query).split(' ').filter(function (w) { return w.length > 1; });
    var tw = normKey(text).split(' ').filter(Boolean);
    if (!qw.length || !tw.length) return 0;
    var sum = 0;
    qw.forEach(function (w) {
      sum += Math.max.apply(null, [0].concat(tw.map(function (t) { return wordFuzzy(w, t); })));
    });
    return sum / qw.length;
  }

  var api = {
    localStorageGet: localStorageGet,
    localStorageSet: localStorageSet,
    fmtTime: fmtTime,
    parseTime: parseTime,
    withTimeout: withTimeout,
    escapeHtml: escapeHtml,
    normKey: normKey,
    stripTitleNoise: stripTitleNoise,
    phoneticKey: phoneticKey,
    editDist: editDist,
    wordFuzzy: wordFuzzy,
    tokenCover: tokenCover
  };

  global.LCVUtils = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
