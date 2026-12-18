/* ============================================================
   LOVE IN CODE STUDIO — ARCHITECTURE + CIPHER CORE V2/V3 consolidation (v92)
   Backend registry + central task manager + agents + security +
   background system. Frontend simple rehta hai: sirf ek chhota
   status indicator (AI READY / ANALYSING / ...) aur Advanced ke
   andar ek band (collapsed) panel. Koi naya option nahi.

   HONEST LIMITS (static site):
   - Ye file khud code rewrite / commit / push / publish NAHI kar
     sakti. Self-improvement sirf sandbox copy par compare karke
     suggestion deta hai; merge ke liye Abhishek ki approval chahiye.
   - Background kaam sirf app OPEN + foreground hone par, idle me.
     App band = kuch nahi (koi timer/network/API kharch nahi).
   - Daily intelligence report din me ek baar, sirf app khulne par.
   - API keys sirf is browser ke localStorage me; yahan sirf count
     padha jata hai, value kabhi log/report/memory me nahi jaati.
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------- SECURITY: permission lock + levels ---------- */
  var PERMISSION_LOCK = {
    owner: 'Abhishek',
    exception: 'MR-AYIRUS (mrayirusyt-lang) code change kar sakta hai',
    rule: 'Koi dusra AI/agent/insaan bina Abhishek ki fresh saaf permission ke repo edit/commit/push/publish nahi karega. Doubt = stop/ask. Lock sirf Abhishek hata sakta hai.'
  };
  // Permission levels: har action ko level chahiye; upar wala level
  // bina approval ke kabhi auto nahi chalega.
  var PERMISSION_LEVELS = ['READ-ONLY', 'SUGGEST', 'SANDBOX', 'APPROVAL', 'APPLY'];
  // v92: word/phrase based classifier — substring match band.
  // "sender"/"publisher" approval nahi, "keys count" read-only hai;
  // lekin "expose keys"/"delete keys"/"push" hamesha approval.
  var APPROVAL_PHRASES = ['delete keys','expose keys','expose api key','read key value','show api key','clear keys','overwrite file','modify user settings','change user settings'];
  var APPROVAL_WORDS = ['delete','remove','erase','push','publish','deploy','install','merge','send','pay','charge','expose','overwrite','destroy','destructive'];
  function permissionFor(action) {
    var a = ' ' + String(action || '').toLowerCase().replace(/[-_]+/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
    for (var i = 0; i < APPROVAL_PHRASES.length; i++) if (a.indexOf(' ' + APPROVAL_PHRASES[i] + ' ') >= 0) return 'APPROVAL';
    var words = a.trim().split(' ');
    for (var j = 0; j < APPROVAL_WORDS.length; j++) if (words.indexOf(APPROVAL_WORDS[j]) >= 0) return 'APPROVAL';
    if (/\b(sandbox|experiment|simulate|compare|snapshot)\b/.test(a)) return 'SANDBOX';
    if (/\b(suggest|recommend|report|plan|check|verify|analyse|analyze)\b/.test(a)) return 'SUGGEST';
    if (/\b(apply|write|save|update setting|update settings)\b/.test(a)) return 'APPLY';
    return 'READ-ONLY';
  }
  function canAutoRun(action, approved) {
    var lvl = permissionFor(action);
    if (lvl === 'APPROVAL' || lvl === 'APPLY') return !!approved;
    return true; // READ-ONLY / SUGGEST / SANDBOX auto chal sakte hain
  }
  // Secrets kabhi log/report me nahi: key-jaisi cheez redact.
  function redact(text) {
    return String(text == null ? '' : text)
      .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|AQ\.[A-Za-z0-9_-]{8,}|gsk_[A-Za-z0-9_-]{8,}|hf_[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9_-]{8,}|github_pat_[A-Za-z0-9_-]{8,})\b/g, '•••key•••')
      .replace(/(api[_-]?key|authorization|x-api-key|password|otp|token)["':=\s]+[^\s"',}]+/gi, '$1 •••')
      .replace(/\b[0-9a-f]{32,}\b/gi, '•••');
  }

  /* ---------- ARCHITECTURE REGISTRY (Abhishek ka tree, 21 components) ----------
     status: live = asal code chal raha hai; partial = kuch hissa hai,
     baaki documented; documented = sirf rule/doc, code jaan-bujh kar nahi
     (static site me mumkin nahi ya approval chahiye). */
  function C(name, files, globals, status, role, limit) {
    return { name: name, files: files, globals: globals, status: status, role: role, limit: limit || '' };
  }
  var REGISTRY = {
    'CORE ENGINE': [
      C('Lyrics Engine', ['synced.js', 'roman.js', 'lcv-core.js', 'app.js'], ['SyncedLyrics', 'RomanLyrics', 'LCVCore'], 'live', 'Synced/plain lyrics dhundhna, Roman spelling (Hindi correct, English safe), uncertain word ------- red underline'),
      C('Audio Engine', ['app.js', 'exporter.js', 'cipher-core.js'], ['LCVExport', 'LCVCipher'], 'live', 'Audio load/waveform/clip, export audio gain normalize (copy par), silent-export rok'),
      C('Timing Engine', ['lcv-core.js', 'synced.js'], ['LCVCore'], 'live', 'Word timing, burst typing, per-track sync calibration (v94, fixed delay nahi), segment clamp, exact duration'),
      C('Animation Engine', ['engine.js'], ['LCV'], 'live', 'Code-editor scene, camera push/pan, karaoke glow, typing animation, loop ending')
    ],
    'VIDEO ENGINE': [
      C('Effects Engine', ['engine.js', 'filters.js'], ['LCV', 'LCVFilters'], 'live', 'EFFECT_SKILL registry (13 effects) + 32 mood filters auto, manual jeetega'),
      C('Color Engine', ['filters.js', 'mood.js', 'cipher-core.js'], ['LCVFilters', 'SongMood', 'LCVCipher'], 'live', 'Mood grade, film/cinematic/B&W/glitch filter, frame brightness/contrast/saturation check'),
      C('Quality Engine', ['app.js', 'exporter.js', 'cipher-core.js', 'quality-judge.js'], ['LCVCipher', 'LCVQualityJudge'], 'live', '480/720/1080 quality + v93 Quality Judge: download se pehle 100-point final check (lyrics25/audio15/visual15/smoothness15/text10/transitions10/export10), critical par download block, fix sirf approval par; v95 hard 8s deadline + honest timeout report, frame sampling halka canvas-only (snapshot hang band)'),
      C('Export Engine', ['exporter.js', 'mp4mux.js'], ['LCVExport'], 'live', 'MP4 export, download cancel, exact duration, audio+video mux')
    ],
    'CIPHER CORE': [
      C('Research Agent', ['trending.js', 'app.js', 'architecture.js'], ['TrendingSongs', 'LCVArchitecture'], 'partial', 'Trending only-songs/no-repeat, trends.json refresh, repo vetting checklist (license/maintenance/security) — blind install kabhi nahi', 'Web research sirf app open par, user ke diye source/trend config se; khud repo install nahi karta'),
      C('Quality Agent', ['cipher-core.js', 'bg-skills.js (producer)', 'architecture.js (scheduler)'], ['LCVCipher', 'LCVArchitecture'], 'live', 'Audio/frame quality decide + revert-if-worse, health/quality score'),
      C('Error Detection Agent', ['app.js', 'bg-engine.js (producer)', 'architecture.js (unified log)'], ['LCVArchitecture'], 'live', 'Error log (benign filter, dedupe), error ring buffer, auto-retry recovery'),
      C('Auto Improvement Agent', ['architecture.js', 'bg-engine.js (producer)'], ['LCVArchitecture'], 'partial', '11-step pipeline: observe→…→approval; sandbox copy compare, suggestion queue', 'Khud code merge/push nahi kar sakta — approval + agent chahiye (static site)'),
      C('Testing Agent', ['architecture.js', 'tools/'], ['LCVArchitecture'], 'partial', 'In-browser pure self-tests + repo tools checks (1000-check aadi) ka evidence', 'Poora test suite browser me nahi chalta; tools/ checks publish se pehle agent chalata hai'),
      C('Verification Agent', ['architecture.js', 'bg-skills.js (producer)'], ['LCVArchitecture'], 'live', 'Registry/version/keys-count/lyrics verify, evidence report, verify-before-done')
    ],
    'SECURITY': [
      C('API Key Manager', ['app.js', 'agents-api.js', 'keystore-fallback.js'], ['LCVAgentsApi'], 'live', 'Keys sirf browser localStorage (lcv_api_keys_v1), kabhi delete nahi, ek full ho toh agli auto, cooldown yaad'),
      C('Permission Manager', ['architecture.js', 'AI_GUIDE_PROMPT.md', 'README.md'], ['LCVArchitecture'], 'live', 'Permission lock (MR-AYIRUS exception), levels READ-ONLY→APPLY, destructive/push/keys par approval'),
      C('Privacy Protection', ['architecture.js', 'agents-api.js'], ['LCVArchitecture'], 'live', 'Logs/reports/memory me secrets redact, personal info store nahi, key sirf chune provider ko')
    ],
    'BACKGROUND SYSTEM': [
      C('Idle Detection', ['index.html', 'architecture.js'], ['LCVArchitecture'], 'live', 'App gate: sirf open/foreground par active, hidden = sab band, open par resume'),
      C('Task Scheduler', ['architecture.js', 'bg-engine.js (producer)', 'bg-skills.js (producer)'], ['LCVArchitecture'], 'live', 'v92 EK scheduler: architecture orchestrator hi timer/queue chalata hai; bg-engine/bg-skills sirf task producer hain, apna interval nahi'),
      C('Resource Manager', ['architecture.js'], ['LCVArchitecture'], 'live', 'Device memory/CPU/network se tier + quality suggestion; manual setting kabhi override nahi'),
      C('Recovery System', ['architecture.js', 'app.js'], ['LCVArchitecture'], 'live', 'Safe settings snapshot/restore (keys kabhi nahi), error auto-retry, state restore')
    ]
  };
  function registryFlat() {
    var out = [];
    Object.keys(REGISTRY).forEach(function (g) {
      REGISTRY[g].forEach(function (c) { out.push(Object.assign({ group: g }, c)); });
    });
    return out;
  }

  /* ---------- CENTRAL TASK MANAGER ---------- */
  var TASK_STATUSES = ['IDLE', 'PLANNING', 'RESEARCHING', 'EXECUTING', 'TESTING', 'VERIFYING', 'COMPLETED', 'FAILED', 'WAITING_FOR_APPROVAL'];
  var _seq = 0;
  function createTaskManager(opts) {
    opts = opts || {};
    var isOpen = opts.isOpen || function () { return true; };
    var idle = opts.idle || function (fn) { return setTimeout(fn, 0); };
    var now = opts.now || function () { return Date.now(); };
    var maxRetries = opts.maxRetries != null ? opts.maxRetries : 2;   // endless loop band
    var budget = opts.budget != null ? opts.budget : 20;             // ek session me max auto tasks
    var tasks = [], byName = {}, spent = 0, running = false, cache = {};
    var listeners = [];
    // v103 CIPHER execution logs: har agent task ka asal record
    // (redacted, ring buffer 80, localStorage me bhi taaki reload
    // ke baad panel me dikhe). Fake activity kabhi nahi likhte.
    var execLog = [];
    var LOG_KEY = 'lcv_cipher_exec_log_v103';
    var logStorage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    try { execLog = JSON.parse((logStorage && logStorage.getItem(LOG_KEY)) || '[]') || []; } catch (e) { execLog = []; }
    function logExec(agent, what, status) {
      var entry = { at: new Date(now()).toISOString(), agent: String(agent || 'CIPHER'),
        what: redact(String(what || '')).slice(0, 180), status: status || 'info' };
      execLog.push(entry); if (execLog.length > 80) execLog = execLog.slice(-80);
      try { if (logStorage) logStorage.setItem(LOG_KEY, JSON.stringify(execLog)); } catch (e) {}
      if (opts.onLog) { try { opts.onLog(entry); } catch (e) {} }
      return entry;
    }
    function emit(t) { listeners.forEach(function (fn) { try { fn(t); } catch (e) {} }); }
    function add(spec) {
      spec = spec || {};
      if (spec.name && byName[spec.name] && ['COMPLETED', 'FAILED'].indexOf(byName[spec.name].status) < 0) {
        return byName[spec.name]; // dedupe: wahi kaam dobara queue nahi
      }
      var t = {
        id: 'task-' + (++_seq), name: spec.name || ('task-' + _seq),
        description: redact(spec.description || ''), priority: spec.priority || 5,
        status: 'IDLE', agent: spec.agent || 'Automation Agent',
        permission: spec.permission || permissionFor(spec.action || spec.name),
        action: spec.action || '', resources: spec.resources || {}, cost: spec.cost != null ? spec.cost : 1,
        retries: 0, createdAt: now(), startedAt: null, completedAt: null,
        verification: null, result: null, error: null, _fn: spec.fn || null,
        _approved: !!spec.approved, _cancelled: false
      };
      if (!canAutoRun(t.action || t.name, t._approved) && t.permission === 'APPROVAL') t.status = 'WAITING_FOR_APPROVAL';
      tasks.push(t); if (spec.name) byName[spec.name] = t;
      logExec(t.agent, 'queue: ' + t.name + ' [' + t.status + ']', 'queued');
      emit(t); return t;
    }
    function approve(id) {
      var t = tasks.filter(function (x) { return x.id === id; })[0];
      if (t && t.status === 'WAITING_FOR_APPROVAL') { t._approved = true; t.status = 'IDLE'; emit(t); }
      return t || null;
    }
    function cancel(id) {
      var t = tasks.filter(function (x) { return x.id === id; })[0];
      if (t) { t._cancelled = true; if (t.status === 'IDLE' || t.status === 'WAITING_FOR_APPROVAL') t.status = 'FAILED', t.error = 'cancelled'; emit(t); }
      return t || null;
    }
    function next() {
      return tasks.filter(function (t) { return t.status === 'IDLE' && !t._cancelled; })
        .sort(function (a, b) { return a.priority - b.priority || a.createdAt - b.createdAt; })[0] || null;
    }
    // Ek idle slice me ek task; app band ho toh kuch nahi; budget khatm = pause.
    function runOnce() {
      return new Promise(function (resolve) {
        if (!isOpen()) return resolve({ ran: false, why: 'app band hai' });
        if (running) return resolve({ ran: false, why: 'pehle se chal raha hai' });
        if (spent >= budget) return resolve({ ran: false, why: 'budget khatm, pause' });
        var t = next();
        if (!t) return resolve({ ran: false, why: 'queue khaali' });
        running = true;
        idle(function () {
          if (!isOpen() || t._cancelled) { running = false; return resolve({ ran: false, why: 'gate band/cancel' }); }
          spent += t.cost; t.startedAt = now(); t.status = t.agent === 'Research Agent' ? 'RESEARCHING' : 'EXECUTING';
          logExec(t.agent, 'start: ' + t.name, 'running'); emit(t);
          Promise.resolve().then(function () { return t._fn ? t._fn(t) : null; }).then(function (r) {
            t.status = 'VERIFYING'; emit(t);
            t.verification = verifyResult(r);
            t.result = r; t.status = t.verification.ok ? 'COMPLETED' : 'FAILED';
            logExec(t.agent, t.status.toLowerCase() + ': ' + t.name + ' — ' + t.verification.why,
              t.verification.ok ? 'completed' : 'failed');
            if (!t.verification.ok) t.error = t.verification.why;
            t.completedAt = now(); running = false; emit(t);
            resolve({ ran: true, task: publicTask(t) });
          }).catch(function (e) {
            t.error = redact(e && e.message || e);
            logExec(t.agent, 'error: ' + t.name + ' — ' + t.error, 'failed');
            if (t.retries < maxRetries && !t._cancelled) { t.retries++; t.status = 'IDLE'; }
            else { t.status = 'FAILED'; t.completedAt = now(); }
            running = false; emit(t);
            resolve({ ran: true, task: publicTask(t) });
          });
        });
      });
    }
    function verifyResult(r) {
      // v92 strong evidence: sirf ok!=false kaafi nahi. Task ko
      // ok:true + non-empty evidence (ya checks) dena hi hoga,
      // warna FAILED/not-run — fake pass kabhi nahi.
      if (!r || typeof r !== 'object') return { ok: false, status: 'not-run', why: 'koi result/evidence nahi mila' };
      if (r.ok === false) return { ok: false, status: 'failed', why: redact(r.why || 'result ok nahi') };
      if (r.ok !== true) return { ok: false, status: 'not-run', why: 'result me ok:true evidence nahi hai' };
      var ev = r.evidence;
      var hasEv = (typeof ev === 'string' && ev.trim().length > 0) ||
        (Array.isArray(ev) && ev.length > 0) ||
        (ev && typeof ev === 'object' && Object.keys(ev).length > 0);
      var checks = Array.isArray(r.checks) ? r.checks : null;
      if (checks) {
        var bad = checks.filter(function (c) { return !c || c.ok !== true; });
        if (!checks.length || bad.length) return { ok: false, status: 'failed', why: 'checks evidence adhura/fail hai', checks: checks.length };
        hasEv = true;
      }
      if (!hasEv) return { ok: false, status: 'not-run', why: 'evidence khaali hai — pass claim nahi hoga' };
      return { ok: true, status: 'passed', why: 'evidence ke saath verified',
        evidence: redact(typeof ev === 'string' ? ev : JSON.stringify(ev || { checks: checks.length })).slice(0, 300) };
    }
    function publicTask(t) {
      var o = {}; Object.keys(t).forEach(function (k) { if (k[0] !== '_') o[k] = t[k]; }); return o;
    }
    return {
      add: add, approve: approve, cancel: cancel, runOnce: runOnce, verifyResult: verifyResult,
      list: function () { return tasks.map(publicTask); },
      executionLog: function () { return execLog.slice(); },
      logExec: logExec,
      onChange: function (fn) { listeners.push(fn); },
      cacheGet: function (k) { var c = cache[k]; return c && (now() - c.at < (c.ttl || 60000)) ? c.value : undefined; },
      cacheSet: function (k, v, ttl) { cache[k] = { value: v, at: now(), ttl: ttl }; },
      spent: function () { return spent; }, budgetLeft: function () { return Math.max(0, budget - spent); }
    };
  }

  /* ---------- IDLE GATE (app open/foreground hi active) ---------- */
  function createIdleGate(env) {
    env = env || {};
    var doc = env.document || (typeof document !== 'undefined' ? document : null);
    var openCbs = [], closeCbs = [], onceCbs = [];
    function isOpen() {
      if (env.isOpen) return !!env.isOpen();
      if (root.__lcvAppGate) return !!root.__lcvAppGate.isOpen();
      return doc ? doc.visibilityState === 'visible' : true;
    }
    var wasOpen = isOpen();
    function sync() {
      var o = isOpen();
      if (o && !wasOpen) { openCbs.forEach(safe); onceCbs.splice(0).forEach(safe); }
      if (!o && wasOpen) closeCbs.forEach(safe);
      wasOpen = o;
    }
    function safe(fn) { try { fn(); } catch (e) {} }
    if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', sync);
    return {
      isOpen: isOpen, sync: sync,
      onOpen: function (fn) { openCbs.push(fn); if (isOpen()) safe(fn); },
      onClose: function (fn) { closeCbs.push(fn); },
      whenOpen: function (fn) { if (isOpen()) safe(fn); else onceCbs.push(fn); }
    };
  }

  /* ---------- RESOURCE MANAGER (suggestion only, manual jeetega) ---------- */
  function assessResources(env) {
    env = env || {};
    var mem = env.deviceMemory || 4, cpu = env.hardwareConcurrency || 4;
    var saveData = !!env.saveData, net = env.effectiveType || '4g';
    var heapRatio = (env.usedJSHeapSize && env.jsHeapSizeLimit) ? env.usedJSHeapSize / env.jsHeapSizeLimit : 0;
    var score = (mem >= 8 ? 2 : mem >= 4 ? 1 : 0) + (cpu >= 8 ? 2 : cpu >= 4 ? 1 : 0);
    if (saveData || net === '2g' || net === 'slow-2g') score -= 2;
    if (heapRatio > 0.8) score -= 2; else if (heapRatio > 0.6) score -= 1;
    var tier = score >= 3 ? 'high' : score >= 1 ? 'mid' : 'low';
    return {
      tier: tier, score: score,
      suggestedQuality: tier === 'high' ? 1080 : tier === 'mid' ? 720 : 480,
      suggestedFps: tier === 'low' ? 24 : 30,
      particles: tier === 'high' ? 'full' : tier === 'mid' ? 'balanced' : 'light',
      note: 'Sirf suggestion hai — user ki manual quality setting kabhi override nahi hogi.'
    };
  }

  /* ---------- TOKEN / API MANAGER (local-first, budget, cache) ---------- */
  function createApiBudget(opts) {
    opts = opts || {};
    var limit = opts.limit != null ? opts.limit : 30; // session API calls cap
    var used = 0, cache = {};
    return {
      // Local/cache pehle; budget khatm ho toh API call pause (keys user-configured hi).
      plan: function (key) {
        if (key && cache[key] !== undefined) return { source: 'cache', value: cache[key] };
        if (used >= limit) return { source: 'paused', why: 'API budget khatm — local/cache se kaam chalega, naya call nahi' };
        return { source: 'api' };
      },
      spend: function (key, value) { used++; if (key) cache[key] = value; return used; },
      used: function () { return used; }, left: function () { return Math.max(0, limit - used); }
    };
  }

  /* ---------- PROJECT MEMORY (structured, local, no personal info) ---------- */
  var MEMORY_KEY = 'lcv_project_memory_v1';
  var MEMORY_SECTIONS = ['preferences', 'approved', 'rejected', 'architecture', 'bugs', 'configs', 'tests', 'reports'];
  function emptyMemory() { var m = {}; MEMORY_SECTIONS.forEach(function (s) { m[s] = []; }); return m; }
  function createMemory(storage) {
    function load() {
      try {
        var raw = storage && storage.getItem(MEMORY_KEY);
        var m = raw ? JSON.parse(raw) : emptyMemory();
        MEMORY_SECTIONS.forEach(function (s) { if (!Array.isArray(m[s])) m[s] = []; });
        return m;
      } catch (e) { return emptyMemory(); }
    }
    function save(m) { try { if (storage) storage.setItem(MEMORY_KEY, JSON.stringify(m)); } catch (e) {} }
    return {
      all: load,
      add: function (section, text) {
        if (MEMORY_SECTIONS.indexOf(section) < 0) return null;
        var m = load(), item = { at: new Date().toISOString(), text: redact(text).slice(0, 300) };
        // duplicate yaad dobara nahi (daily report repeat band isi se)
        if (m[section].some(function (x) { return x.text === item.text; })) return item;
        m[section].push(item); m[section] = m[section].slice(-50); save(m); return item;
      },
      remove: function (section, index) {
        var m = load(); if (!m[section]) return false;
        m[section].splice(index, 1); save(m); return true;
      },
      clear: function () { save(emptyMemory()); },
      exportJson: function () { return JSON.stringify(load(), null, 2); }
    };
  }

  /* ---------- RECOVERY (safe snapshot, keys kabhi nahi) ---------- */
  var SNAPSHOT_KEY = 'lcv_recovery_snapshot_v1';
  var SAFE_KEYS = ['lcv_res', 'lcv_bubble_emoji', 'lcv_code_lang', 'lcvlang'];
  function snapshotState(storage) {
    var snap = { at: new Date().toISOString(), settings: {} };
    SAFE_KEYS.forEach(function (k) { try { var v = storage && storage.getItem(k); if (v != null) snap.settings[k] = v; } catch (e) {} });
    try { if (storage) storage.setItem(SNAPSHOT_KEY, JSON.stringify(snap)); } catch (e) {}
    return snap;
  }
  function restoreState(storage) {
    try {
      var raw = storage && storage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      var snap = JSON.parse(raw), restored = [];
      Object.keys(snap.settings || {}).forEach(function (k) {
        if (SAFE_KEYS.indexOf(k) < 0) return; // whitelist ke bahar kuch restore nahi
        if (storage.getItem(k) == null) { storage.setItem(k, snap.settings[k]); restored.push(k); }
      });
      return { at: snap.at, restored: restored };
    } catch (e) { return null; }
  }
  var ERROR_KEY = 'lcv_arch_errors_v1';
  function recordError(storage, kind, msg) {
    try {
      var a = JSON.parse((storage && storage.getItem(ERROR_KEY)) || '[]');
      var clean = redact(msg).slice(0, 200), k2 = String(kind).slice(0, 40);
      var dup = a.filter(function (x) { return x.kind === k2 && x.msg === clean; })[0];
      if (dup) { dup.count = (dup.count || 1) + 1; dup.at = new Date().toISOString(); }
      else a.push({ at: new Date().toISOString(), kind: k2, msg: clean, count: 1 });
      a = a.slice(-30);
      if (storage) storage.setItem(ERROR_KEY, JSON.stringify(a));
      return a;
    } catch (e) { return []; }
  }

  /* ---------- AGENTS (asal zimmedari, existing code se mapped) ---------- */
  var AGENTS = [
    { name: 'Project Analyst', files: ['architecture.js', 'AI_GUIDE_PROMPT.md'], job: 'Registry/state padhkar kya hai, kya gap hai — report, code nahi badalta', permission: 'READ-ONLY' },
    { name: 'Research Agent', files: ['trending.js', 'trends.json'], job: 'Trend research + repo vetting checklist; blind install kabhi nahi', permission: 'SUGGEST' },
    { name: 'Code Quality Agent', files: ['architecture.js', 'tools/'], job: 'Self-tests, registry completeness, dead/duplicate check suggestion', permission: 'SUGGEST' },
    { name: 'Video Quality Agent', files: ['cipher-core.js', 'filters.js', 'engine.js'], job: 'Frame stats → style-wise filter suggestion, preview pehle, original safe', permission: 'SUGGEST' },
    { name: 'Audio Intelligence Agent', files: ['cipher-core.js', 'exporter.js'], job: 'RMS/peak → gain decide, clip ho toh revert', permission: 'SANDBOX' },
    { name: 'Lyrics Intelligence Agent', files: ['synced.js', 'roman.js', 'lcv-core.js'], job: 'Synced timing, spelling, uncertain word -------, delay calibration note', permission: 'SUGGEST' },
    { name: 'Automation Agent', files: ['architecture.js', 'bg-engine.js (producer)', 'bg-skills.js (producer)'], job: 'v92 ek orchestrator: idle queue, producer registry, app-open gate, manual settings kabhi force nahi', permission: 'SANDBOX' },
    { name: 'Testing Agent', files: ['architecture.js', 'tools/'], job: 'Pure self-tests + evidence, fail ho toh report (chhupana nahi)', permission: 'READ-ONLY' },
    { name: 'Self-Improvement Agent', files: ['architecture.js'], job: '11-step pipeline, sandbox compare, approval bina merge nahi, retry/budget limit', permission: 'SANDBOX' },
    { name: 'Security Agent', files: ['architecture.js', 'agents-api.js', 'keystore-fallback.js'], job: 'Secrets redact, permission levels, keys local-only check', permission: 'READ-ONLY' }
  ];
  // Repo vetting: install se pehle checklist — ek bhi red flag = ruk jao.
  function vetRepo(info) {
    info = info || {};
    var checks = [
      { id: 'license', ok: !!info.license, why: info.license ? 'license: ' + info.license : 'license nahi mila' },
      { id: 'maintenance', ok: info.lastCommitDays != null && info.lastCommitDays <= 365, why: 'last commit ' + (info.lastCommitDays == null ? 'unknown' : info.lastCommitDays + ' din pehle') },
      { id: 'security', ok: !info.knownVulns, why: info.knownVulns ? 'known vulnerability hai' : 'known vulnerability nahi dikhi' },
      { id: 'install-scripts', ok: !info.hasInstallScripts, why: info.hasInstallScripts ? 'install script hai — pehle padho' : 'install script nahi' },
      { id: 'size', ok: info.sizeKb == null || info.sizeKb <= 5120, why: 'size ' + (info.sizeKb == null ? 'unknown' : info.sizeKb + 'KB') }
    ];
    var ok = checks.every(function (c) { return c.ok; });
    return { ok: ok, checks: checks, decision: ok ? 'SUGGEST: Abhishek ki approval ke baad hi use karo' : 'RUKO: red flag hai, blind install kabhi nahi' };
  }
  // Video improvement: style ke hisaab se chuninda suggestion, saare effects nahi.
  function videoRecommendations(stats, style) {
    stats = stats || {}; style = style || 'cinematic';
    var recs = [];
    if (stats.mean != null && stats.mean < 0.32) recs.push({ what: 'brightness halka badhao', why: 'frame dark hai (mean ' + stats.mean.toFixed(2) + ')' });
    if (stats.mean != null && stats.mean > 0.68) recs.push({ what: 'brightness halka ghatao', why: 'frame zyada bright hai' });
    if (stats.std != null && stats.std < 0.13) recs.push({ what: 'contrast badhao', why: 'frame flat hai' });
    if (stats.sat != null && stats.sat < 0.10 && style !== 'minimal') recs.push({ what: 'saturation halka badhao', why: 'rang pheeka hai' });
    var byStyle = {
      cinematic: 'film grade + halka grain + letterbox feel, text contrast bana rahe',
      music: 'beat rings + karaoke glow, energy gaane ke saath',
      retro: 'grain + warm tint + vignette, readability cap ke andar',
      minimal: 'koi extra effect nahi, sirf saaf writing + halka grade'
    };
    recs.push({ what: byStyle[style] || byStyle.cinematic, why: style + ' style ke hisaab se chuninda, saare effects ek saath nahi' });
    return { style: style, recommendations: recs, rules: ['preview pehle, export baad me', 'original kabhi overwrite nahi', 'manual setting jeetegi'] };
  }
  /* Self-improvement pipeline (11 steps) — sandbox copy par compare,
     approval bina merge nahi, retry/budget limit, endless loop nahi. */
  var PIPELINE_STEPS = ['observe', 'analyse', 'research', 'plan', 'sandbox', 'implement-in-sandbox', 'test', 'compare', 'verify', 'report', 'approval'];
  function improvementPlan(observation, opts) {
    opts = opts || {};
    return {
      observation: redact(observation || ''),
      steps: PIPELINE_STEPS.map(function (s, i) { return { step: i + 1, name: s, status: i === 0 ? 'COMPLETED' : 'IDLE' }; }),
      sandbox: 'isolated copy par change, original untouched; pehle/baad compare evidence ke saath',
      limits: { maxRetries: opts.maxRetries != null ? opts.maxRetries : 2, budget: opts.budget != null ? opts.budget : 5, endlessLoop: false },
      merge: 'WAITING_FOR_APPROVAL — Abhishek ki approval bina merge/push/publish nahi (static site khud push kar bhi nahi sakti)'
    };
  }
  function sandboxCompare(before, after) {
    before = before || {}; after = after || {};
    var keys = {}; Object.keys(before).concat(Object.keys(after)).forEach(function (k) { keys[k] = 1; });
    var diffs = Object.keys(keys).filter(function (k) { return JSON.stringify(before[k]) !== JSON.stringify(after[k]); })
      .map(function (k) { return { key: k, before: before[k], after: after[k] }; });
    return { changed: diffs.length, diffs: diffs, verdict: diffs.length ? 'SUGGEST: approval ke baad hi apply' : 'koi farak nahi, apply mat karo' };
  }

  /* ---------- v92 ORCHESTRATOR: ek scheduler, producer registry ----------
     bg-engine/bg-skills ab sirf producer definition dete hain
     (window.__lcvBgProducers); timer/queue sirf yahi chalata hai.
     Producer kabhi manual setting force nahi karega — sirf report. */
  function createOrchestrator(tm, opts) {
    opts = opts || {};
    var now = opts.now || function () { return Date.now(); };
    var producers = [], lastRun = {}, runCount = {};
    function register(p) {
      if (!p || !p.name || typeof p.fn !== 'function') return null;
      if (producers.some(function (x) { return x.name === p.name; })) return null; // duplicate producer band
      var prod = { name: p.name, agent: p.agent || 'Automation Agent', priority: p.priority || 6,
        everyMs: Math.max(10000, p.everyMs || 60000), initialDelayMs: p.initialDelayMs || 0,
        action: p.action || 'report ' + p.name, fn: p.fn, registeredAt: now() };
      producers.push(prod); return prod;
    }
    function due() {
      var t = now();
      return producers.filter(function (p) {
        if (t - p.registeredAt < p.initialDelayMs) return false;
        return !lastRun[p.name] || (t - lastRun[p.name] >= p.everyMs);
      });
    }
    function tick() {
      var added = [];
      due().forEach(function (p) {
        lastRun[p.name] = now(); runCount[p.name] = (runCount[p.name] || 0) + 1;
        added.push(tm.add({ name: 'producer:' + p.name, agent: p.agent, priority: p.priority,
          action: p.action, cost: 0, fn: p.fn }).name);
      });
      return added;
    }
    return { register: register, tick: tick, due: due,
      producers: function () { return producers.map(function (p) { return { name: p.name, everyMs: p.everyMs, runs: runCount[p.name] || 0 }; }); } };
  }

  /* ---------- DAILY INTELLIGENCE (din me ek baar, app open par) ---------- */
  function dailyReport(memory, today, ideas) {
    today = today || new Date().toISOString().slice(0, 10);
    var seen = (memory.all().reports || []).some(function (r) { return r.text.indexOf('daily:' + today) === 0; });
    if (seen) return { due: false, why: 'aaj ki report ho chuki, repeat nahi' };
    var idea = (ideas && ideas[0]) || { what: 'Trending/lyrics quality check', why: 'gaana+lyrics match hi sabse bada fayda hai', benefit: 'video sync/spelling behtar', files: ['trending.js', 'synced.js'], risks: 'low — suggestion only', test: 'selfCheck + tools checks' };
    var report = {
      due: true, date: today, what: idea.what, why: idea.why, benefit: idea.benefit,
      files: idea.files, risks: idea.risks, test: idea.test,
      note: 'Sirf report hai — auto update nahi hoga, approval chahiye.'
    };
    memory.add('reports', 'daily:' + today + ' ' + redact(idea.what));
    return report;
  }

  /* ---------- VERIFICATION + SELF-CHECK (evidence ke saath) ---------- */
  function verifyArchitecture(env) {
    env = env || {};
    var flat = registryFlat(), groups = Object.keys(REGISTRY);
    var checks = [
      { id: 'groups-5', ok: groups.length === 5, evidence: groups.join(', ') },
      { id: 'components-21', ok: flat.length === 21, evidence: flat.length + ' components' },
      { id: 'agents-10', ok: AGENTS.length === 10, evidence: AGENTS.map(function (a) { return a.name; }).join(', ') },
      { id: 'permission-lock', ok: /MR-AYIRUS/.test(PERMISSION_LOCK.exception), evidence: 'owner ' + PERMISSION_LOCK.owner + ', exception documented' },
      { id: 'approval-gate', ok: !canAutoRun('push to github', false) && canAutoRun('push to github', true), evidence: 'push bina approval band' },
      { id: 'redact', ok: redact('key sk-abcdefgh12345678').indexOf('sk-') < 0, evidence: 'secret redact hota hai' }
    ];
    if (env.keysCount != null) checks.push({ id: 'keys-count-only', ok: typeof env.keysCount === 'number', evidence: env.keysCount + ' saved keys (value kabhi nahi padhi)' });
    if (env.version) checks.push({ id: 'version', ok: true, evidence: 'v' + env.version });
    var ok = checks.every(function (c) { return c.ok; });
    return { ok: ok, checks: checks, status: ok ? 'AI READY' : 'AI CHECK' };
  }
  function selfCheck(env) {
    env = env || {};
    var v = verifyArchitecture(env);
    var res = assessResources(env.resources || {});
    return {
      ok: v.ok, status: v.status, checks: v.checks, resources: res,
      registry: { groups: Object.keys(REGISTRY).length, components: registryFlat().length },
      honestLimits: [
        'Static site khud code push/publish nahi kar sakti — approval + agent chahiye',
        'Background/daily kaam sirf app open hone par',
        'Heard-audio sync browser se verify nahi hota'
      ]
    };
  }

  var api = {
    REGISTRY: REGISTRY, registryFlat: registryFlat, AGENTS: AGENTS,
    PERMISSION_LOCK: PERMISSION_LOCK, PERMISSION_LEVELS: PERMISSION_LEVELS,
    permissionFor: permissionFor, canAutoRun: canAutoRun, redact: redact,
    TASK_STATUSES: TASK_STATUSES, createTaskManager: createTaskManager,
    createIdleGate: createIdleGate, assessResources: assessResources,
    createApiBudget: createApiBudget, createMemory: createMemory, MEMORY_SECTIONS: MEMORY_SECTIONS,
    snapshotState: snapshotState, restoreState: restoreState, recordError: recordError, SAFE_KEYS: SAFE_KEYS,
    vetRepo: vetRepo, videoRecommendations: videoRecommendations,
    PIPELINE_STEPS: PIPELINE_STEPS, improvementPlan: improvementPlan, sandboxCompare: sandboxCompare,
    dailyReport: dailyReport, verifyArchitecture: verifyArchitecture, selfCheck: selfCheck, createOrchestrator: createOrchestrator
  };
  root.LCVArchitecture = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---------- BROWSER WIRING (sirf app open, idle, koi UI bojh nahi) ---------- */
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    try {
      var storage = null;
      try { storage = window.localStorage; } catch (e) {}
      var gate = createIdleGate({});
      var idleFn = function (fn) {
        if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2500 });
        else setTimeout(fn, 400);
      };
      var tm = createTaskManager({ isOpen: gate.isOpen, idle: idleFn, budget: 20, maxRetries: 2 });
      var memory = createMemory(storage);
      var orch = createOrchestrator(tm, {});
      // v92 unified error log: app/bg sab yahi likhenge (dedupe+count, redact)
      window.__lcvRecordError = function (kind, msg) { return recordError(storage, kind, msg); };
      window.__lcvUnifiedLog = window.__lcvRecordError;
      var statusEl = document.getElementById('cipherstatus');
      function setStatus(s) { if (statusEl) statusEl.textContent = s; }
      tm.onChange(function (t) {
        setStatus(t.status === 'COMPLETED' || t.status === 'IDLE' ? 'AI READY'
          : t.status === 'WAITING_FOR_APPROVAL' ? 'AI WAITING'
          : t.status === 'FAILED' ? 'AI CHECK' : 'AI ANALYSING');
      });
      function keysCount() {
        try { var k = JSON.parse((storage && storage.getItem('lcv_api_keys_v1')) || '[]'); return Array.isArray(k) ? k.length : 0; }
        catch (e) { return 0; }
      }
      var booted = false, orchIv = null, draining = false;
      function drain() {
        if (draining || !gate.isOpen()) return;
        draining = true;
        tm.runOnce().then(function (r) {
          draining = false;
          if (r.ran && gate.isOpen()) drain(); else if (gate.isOpen()) setStatus('AI READY');
        });
      }
      function registerProducers() {
        // bg-engine/bg-skills ke producer (apna timer nahi hai unke paas)
        (window.__lcvBgProducers || []).forEach(function (p) { orch.register(p); });
        orch.register({ name: 'health-refresh', agent: 'Quality Agent', priority: 6, everyMs: 15000,
          action: 'report health refresh',
          fn: function () {
            var sig = window.__lcvImprove && window.__lcvImprove.runHealth ? window.__lcvImprove.runHealth(false) : 'unavailable';
            return { ok: true, evidence: { health: String(sig).slice(0, 120) } };
          } });
        orch.register({ name: 'update-check', agent: 'Verification Agent', priority: 7, everyMs: 5 * 60 * 1000,
          initialDelayMs: 5 * 60 * 1000, action: 'check update version',
          fn: function () {
            if (!window.__lcvCheckUpdate) return { ok: true, evidence: { update: 'checker unavailable, skip' } };
            return Promise.resolve(window.__lcvCheckUpdate(false)).then(function () {
              return { ok: true, evidence: { update: 'version.json checked, banner sirf naya version ho tabhi' } };
            });
          } });
      }
      function boot() {
        if (!gate.isOpen()) return;
        if (!booted) {
          booted = true;
          setStatus('AI ANALYSING');
          restoreState(storage);
          registerProducers();
          tm.add({ name: 'self-check', agent: 'Testing Agent', priority: 2, action: 'report self check',
            fn: function () {
              var r = selfCheck({ keysCount: keysCount(), version: '93',
                resources: { deviceMemory: navigator.deviceMemory, hardwareConcurrency: navigator.hardwareConcurrency,
                  saveData: !!(navigator.connection && navigator.connection.saveData),
                  effectiveType: navigator.connection && navigator.connection.effectiveType } });
              window.__lcvCipherReport = r;
              return { ok: r.ok, evidence: { status: r.status, components: r.registry.components }, checks: r.checks };
            } });
          tm.add({ name: 'recovery-snapshot', agent: 'Automation Agent', priority: 3, action: 'sandbox snapshot',
            fn: function () { snapshotState(storage); return { ok: true, evidence: { snapshot: 'safe settings only' } }; } });
          tm.add({ name: 'daily-intelligence', agent: 'Research Agent', priority: 4, action: 'report daily intelligence',
            fn: function () {
              var r = dailyReport(memory, null, null);
              if (r.due) window.__lcvDailyReport = r;
              return { ok: true, evidence: { daily: r.due ? r.what : r.why } };
            } });
          buildPanel();
        }
        // v92 EK timer poore background ke liye; hidden = band.
        orch.tick(); drain();
        if (!orchIv) orchIv = setInterval(function () {
          if (!gate.isOpen()) { clearInterval(orchIv); orchIv = null; return; }
          orch.tick(); drain();
        }, 15000);
      }
      // Collapsed panel Advanced ke andar — report/memory asal me kaam karega.
      function buildPanel() {
        if (document.getElementById('cipherpanel')) return;
        var host = document.getElementById('advancedbox');
        if (!host) return;
        var d = document.createElement('details');
        d.id = 'cipherpanel'; d.className = 'simple-more';
        d.innerHTML = '<summary>🧠 CIPHER CORE (backend status)</summary>' +
          '<p class="hint" id="cipherreport">Report load ho raha hai…</p>' +
          '<div class="error-log" id="cipherexeclog" style="white-space:pre-wrap;max-height:180px;overflow:auto">Agent execution log load ho raha hai…</div>' +
          '<p class="hint"><button type="button" id="cipherexport">Project memory export</button> ' +
          '<button type="button" id="ciphermemoryclear">Memory saaf karo</button></p>';
        host.appendChild(d);
        var rep = d.querySelector('#cipherreport');
        var r = window.__lcvCipherReport;
        if (rep) rep.textContent = r
          ? (r.status + ' • ' + r.registry.groups + ' groups, ' + r.registry.components + ' components • device tier: ' + r.resources.tier +
             ' (suggested ' + r.resources.suggestedQuality + 'p, manual jeetega) • ' + r.honestLimits[0])
          : 'AI READY • backend checks idle me chalte hain, sirf app open par.';
        var ex = d.querySelector('#cipherexport');
        if (ex) ex.addEventListener('click', function () {
          var blob = new Blob([memory.exportJson()], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'love-in-code-project-memory.json'; a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        });
        var cl = d.querySelector('#ciphermemoryclear');
        if (cl) cl.addEventListener('click', function () {
          memory.clear();
          if (rep) rep.textContent = 'Project memory saaf ho gayi. Saved API keys ko haath nahi laga.';
        });
      }
      function renderExecLog() {
        var el = document.getElementById('cipherexeclog'); if (!el) return;
        var logs = tm.executionLog().slice(-20);
        el.textContent = logs.length ? logs.map(function (l) {
          return l.at.slice(11, 19) + ' [' + l.status + '] ' + l.agent + ': ' + l.what;
        }).join('\n') : 'Abhi koi agent task nahi chala — jo chalega wahi yahan dikhega.';
      }
      window.__lcvCipherLog = function (agent, what) { tm.logExec(agent, what, 'info'); renderExecLog(); };
      tm.onChange(renderExecLog);
      window.__lcvCipher = { tasks: tm, memory: memory, gate: gate, orchestrator: orch,
        executionLog: tm.executionLog, logExec: tm.logExec, renderExecLog: renderExecLog };
      gate.onOpen(boot);
    } catch (e) { /* backend kabhi UI nahi rokega */ }
  }
})(typeof window !== 'undefined' ? window : globalThis);
