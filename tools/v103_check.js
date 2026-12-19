const fs = require('fs');
let pass = 0, fail = 0;
const t = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const app = fs.readFileSync('app.js', 'utf8'), index = fs.readFileSync('index.html', 'utf8'),
  sw = fs.readFileSync('sw.js', 'utf8'), exp = fs.readFileSync('exporter.js', 'utf8'),
  arch = fs.readFileSync('architecture.js', 'utf8'),
  ver = JSON.parse(fs.readFileSync('version.json', 'utf8'));
const A = require('../architecture.js');

t('version 103', +ver.version >= 103 && app.includes("APP_VERSION = '"+ver.version+"'") &&
  sw.includes('cache-v'+ver.version) && index.includes('app.js?v='+ver.version) && index.includes('>v'+ver.version+'<'));

// No auto song change on open
t('boot no recent auto-pick', !app.includes('pickSuggestion(__recent)') &&
  app.includes('const __restored = restoreLastSession();'));
t('session exact restore', app.includes("SESSION_KEY = 'lcv_last_session_v103'") &&
  app.includes('S.start = Math.max(0, +ses.start || 0)') &&
  app.includes('audio fetch bhi nahi') && app.includes('saveLastSession()'));
t('ensure audio no recent fallback', !/ensureNormalAudio[\s\S]{0,200}recentSongs/.test(app) &&
  app.includes('if(!S.songTitle) return false;'));
t('placeholder no recent', app.includes("if(!S.songTitle) return 'Judge rating: pehle gaana"));

// Audio multi-source + diagnosis + alternate version
t('invidious multi-host', app.includes('INVIDIOUS_HOSTS') && app.includes('inv.nadeko.net') &&
  app.includes('discoverInvidiousHosts') && app.includes('api.invidious.io/instances.json'));
t('piped multi-host', app.includes('pipedapi.leptons.xyz') && app.includes('pipedapi.kavin.rocks'));
t('source health+diag', app.includes('lcv_audio_source_health_v103') &&
  app.includes('audioHealthMark') && app.includes('sources fail:'));
t('alternate official version fallback', app.includes('alternate video fallback') &&
  app.includes('fetchYouTubeResults(q)') && app.includes('scoreYouTubeHit(v,song)'));
t('play waits audio + rating after', app.includes("pb.textContent='🎵 Audio la raha hu…'") &&
  app.includes('scheduleAutoJudge(); // rating audio ke baad auto'));
t('search multi-source', app.includes('api.piped.private.coffee/search') &&
  app.includes('inv.nadeko.net/api/v1/search'));

// Editor grade/crop/transition + auto-edit
for (const id of ['edbright', 'edcontrast', 'edsatur', 'edcropzoom', 'edcropx', 'edcropy',
  'edtransition', 'edtransdur', 'edgradereet'])
  t('editor id ' + id, index.includes('id="' + id + '"'));
t('auto-edit buttons', (index.match(/data-autoedit=/g) || []).length === 6 &&
  index.includes('data-autoedit="auto"') && index.includes('data-autoedit="cinematic"'));
t('grade css + sync exporter', app.includes('function editorGradeCss()') &&
  app.includes('window.LCVEditorGrade') && exp.includes('root.LCVEditorGrade'));
t('crop preview+export', app.includes('cropZoom') && exp.includes('eg.cropZoom') &&
  exp.includes('ctx.drawImage(img, sx, sy, sw, sh'));
t('transition preview+export', app.includes('function transitionAlpha(t, dur)') &&
  exp.includes("eg.transition === 'slide'") && exp.includes("eg.transition === 'zoom'"));
t('auto-edit presets real', app.includes('AUTO_EDIT_PRESETS') &&
  app.includes('__lcvApplyAutoEdit') && /romantic: \{ brightness:/.test(app) &&
  /attitude: \{[^}]*transition: 'zoom'/.test(app));
t('editor undo includes grade', app.includes('brightness: editorState.brightness') &&
  app.includes('snap.cropZoom == null ? 100'));
t('judge stale on grade', app.includes('editorState.brightness, editorState.contrast'));

// CIPHER execution logs runtime
(async () => {
  const store = { d: {}, getItem(k) { return this.d[k] || null; },
    setItem(k, v) { this.d[k] = v; } };
  const tm = A.createTaskManager({ isOpen: () => true, idle: (fn) => fn(), storage: store });
  tm.add({ name: 'self-check', agent: 'Testing Agent', action: 'report self check',
    fn: () => ({ ok: true, evidence: { checks: 'ok' } }) });
  const r = await tm.runOnce();
  const logs = tm.executionLog();
  t('cipher log runtime', r.ran && logs.some((l) => l.status === 'queued') &&
    logs.some((l) => l.status === 'running') && logs.some((l) => l.status === 'completed'));
  t('cipher log persisted', !!store.d['lcv_cipher_exec_log_v103'] &&
    JSON.parse(store.d['lcv_cipher_exec_log_v103']).length >= 3);
  const tm2 = A.createTaskManager({ storage: store });
  t('cipher log reload restore', tm2.executionLog().length >= 3);
  tm.logExec('Audio Agent', 'source fail host api_key=SECRETVALUE123', 'failed');
  t('cipher log redacted', !JSON.stringify(tm.executionLog()).includes('SECRETVALUE123'));
  t('cipher panel log UI', arch.includes('cipherexeclog') && arch.includes('__lcvCipherLog') &&
    app.includes('__lcvCipherLog'));
  t('keys safe', app.includes('lcv_api_keys_v1') &&
    !app.includes("localStorageRemove('lcv_api_keys_v1')"));
  t('bubble off preserved', index.includes('Bubble emoji: Off'));
  console.log(`v103_check ${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
})();
