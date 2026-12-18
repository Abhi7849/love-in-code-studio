/* v92 CONSOLIDATION: bg-skills ab sirf TASK PRODUCER hai.
   Apna interval NAHI — architecture.js orchestrator schedule karta hai.
   Health report sirf Auto Improve likhega; ye sirf verify evidence deta hai. */
(function () {
  'use strict';
  var report = { runs: 0, fixes: [], errors: 0, verified: false, at: null, keysSaved: 0 };
  function $(id) { return document.getElementById(id); }
  function run() {
    report.runs++; report.at = new Date().toISOString();
    report.errors = (window.__lcvErrors || []).length;
    var lyr = $('lyrics'), make = $('make');
    report.verified = !!(lyr && lyr.value.trim() && make);
    try {
      var k = JSON.parse(localStorage.getItem('lcv_api_keys_v1') || '[]');
      report.keysSaved = Array.isArray(k) ? k.length : 0;
    } catch (e) { report.keysSaved = 0; }
    window.__lcvBgSkills = report;
    return { ok: true, evidence: { verified: report.verified, errors: report.errors, savedKeys: report.keysSaved } };
  }
  window.__lcvBgProducers = (window.__lcvBgProducers || []).concat([
    { name: 'bg-skills-verify', agent: 'Verification Agent', priority: 7, everyMs: 60 * 1000,
      action: 'verify project state', fn: run }
  ]);
  window.__lcvBgSkills = report;
  window.__lcvBgSkillsRun = run; // manual compatibility, khud schedule nahi karta
})();
