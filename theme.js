/* Love in Code — dark/light theme. Preference localStorage me,
   pehli baar system preference, user override hamesha jeetega. */
(function (root) {
  'use strict';
  var KEY = 'lcv_theme_v1';
  function resolveTheme(stored, systemLight) {
    if (stored === 'light' || stored === 'dark') return stored;
    return systemLight ? 'light' : 'dark';
  }
  function nextTheme(current) { return current === 'light' ? 'dark' : 'light'; }
  var api = { KEY: KEY, resolveTheme: resolveTheme, nextTheme: nextTheme };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.LCVTheme = api;
  var doc = root.document;
  function stored() { try { return root.localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(theme, save) {
    doc.documentElement.setAttribute('data-theme', theme);
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f6fb' : '#0b0e14');
    var btn = doc.getElementById('themetoggle');
    if (btn) {
      btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
      btn.setAttribute('aria-label', theme === 'light' ? 'Dark theme karo' : 'Light theme karo');
      btn.textContent = theme === 'light' ? '🌙 Dark' : '☀️ Light';
    }
    if (save) { try { root.localStorage.setItem(KEY, theme); } catch (e) {} }
    return theme;
  }
  api.apply = apply;
  api.current = function () { return doc.documentElement.getAttribute('data-theme') || 'dark'; };
  api.toggle = function () { return apply(nextTheme(api.current()), true); };
  function init() {
    var sysLight = root.matchMedia && root.matchMedia('(prefers-color-scheme: light)').matches;
    apply(resolveTheme(stored(), sysLight), false);
    var btn = doc.getElementById('themetoggle');
    if (btn) btn.addEventListener('click', api.toggle);
    /* system badle aur user ne khud choose na kiya ho toh follow karo */
    if (root.matchMedia) {
      var mq = root.matchMedia('(prefers-color-scheme: light)');
      var onChange = function (e) { if (!stored()) apply(e.matches ? 'light' : 'dark', false); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
