/* v92 CONSOLIDATION: bg-engine ab sirf TASK PRODUCER hai.
   Apna interval/fetch/queue NAHI — ek scheduler architecture.js
   orchestrator chalata hai. Manual settings (Romanize, fxparticles)
   background kabhi force nahi karega, sirf report karega.
   Keys kabhi touch nahi, sirf count. */
(function () {
  'use strict';
  function log(kind, msg) {
    // Unified error log (architecture.js) pehle; na ho toh purana local.
    if (window.__lcvUnifiedLog) { window.__lcvUnifiedLog(kind, msg); return; }
    try {
      var k = 'lcv_bg_log', a = JSON.parse(localStorage.getItem(k) || '[]');
      a.push({ t: Date.now(), kind: kind, msg: String(msg).slice(0, 160) });
      localStorage.setItem(k, JSON.stringify(a.slice(-40)));
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { log('error-finder', e.message || 'error'); });
  window.addEventListener('unhandledrejection', function (e) {
    log('error-finder', (e.reason && e.reason.message) || 'promise');
  });
  function keysCount() {
    try { var k = JSON.parse(localStorage.getItem('lcv_api_keys_v1') || '[]'); return Array.isArray(k) ? k.length : 0; }
    catch (e) { return 0; }
  }
  var producers = [
    { name: 'verify-keys-count', agent: 'Security Agent', priority: 5, everyMs: 5 * 60 * 1000,
      action: 'report keys count',
      fn: function () { return { ok: true, evidence: { savedKeys: keysCount(), valuesRead: false } }; } },
    { name: 'quality-cipher', agent: 'Video Quality Agent', priority: 6, everyMs: 5 * 60 * 1000,
      action: 'report quality cipher',
      fn: function () {
        var c = window.LCVCipher || {};
        // v92 fix: asal export analyseAudioBuffer hai (purana analyse galat tha)
        var ready = typeof c.analyseAudioBuffer === 'function' && typeof c.decideAudioGain === 'function';
        return { ok: ready, why: ready ? '' : 'cipher-core load nahi hua',
          evidence: { analyseAudioBuffer: typeof c.analyseAudioBuffer, frameStats: typeof c.frameStats } };
      } },
    { name: 'manual-settings-report', agent: 'Automation Agent', priority: 8, everyMs: 60 * 1000,
      action: 'report manual settings',
      fn: function () {
        // Sirf padho, kabhi badlo mat — user ki setting jeetegi.
        var r = document.getElementById('romanize'), fx = document.getElementById('fxparticles');
        return { ok: true, evidence: { romanize: r ? !!r.checked : null, fxparticles: fx ? !!fx.checked : null, forced: false } };
      } },
    { name: 'error-summary', agent: 'Error Detection Agent', priority: 6, everyMs: 60 * 1000,
      action: 'report error summary',
      fn: function () {
        var n = (window.__lcvErrors || []).length;
        return { ok: true, evidence: { realErrors: n } };
      } }
  ];
  window.__lcvBgProducers = (window.__lcvBgProducers || []).concat(producers);
  // Compatibility: purana runAll ab orchestrator ko tick karne ko kehta hai,
  // khud kuch schedule nahi karta.
  window.LCVBgEngine = {
    log: log, producers: producers,
    runAll: function () {
      if (window.__lcvCipher && window.__lcvCipher.orchestrator) {
        var added = window.__lcvCipher.orchestrator.tick();
        return Promise.resolve({ ran: added.length > 0, queued: added });
      }
      return Promise.resolve({ ran: false, why: 'orchestrator load nahi hua — background band hai, fake run nahi' });
    }
  };
})();
