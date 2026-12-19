/* Love in Code — ek hi regression runner (v117).
   node tools/run_all_checks.js [--only substring]
   Saare tools/*_check.js chalata hai, har suite ka asal PASS/FAIL
   dikhata hai, koi suite fail ho toh exit 1. Version assertions
   ab dynamic hain (version.json se) — naya version aane par purani
   suites bina wajah fail nahi hongi. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const dir = __dirname;
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const suites = fs.readdirSync(dir)
  .filter(f => f.endsWith('_check.js'))
  .filter(f => !only || f.includes(only))
  .sort();
let pass = 0, fail = 0; const failed = [];
for (const f of suites) {
  const r = spawnSync(process.execPath, [path.join(dir, f)],
    { encoding: 'utf8', timeout: 180000, cwd: path.join(dir, '..') });
  const out = (r.stdout || '') + (r.stderr || '');
  const last = out.trim().split('\n').filter(Boolean).slice(-1)[0] || '';
  const ok = r.status === 0 && !/\bFAIL\b/.test(out.split('\n').filter(l => /^FAIL|_FAIL|CHECK FAIL/.test(l)).join('\n'));
  if (ok) { pass++; console.log('PASS ' + f + ' — ' + last.slice(0, 110)); }
  else {
    fail++; failed.push(f);
    console.log('FAIL ' + f + ' (exit ' + r.status + ')');
    out.split('\n').filter(l => /FAIL|Error/.test(l)).slice(0, 6)
      .forEach(l => console.log('     ' + l.slice(0, 160)));
  }
}
console.log('run_all_checks: ' + pass + '/' + (pass + fail) + ' suites PASS' +
  (failed.length ? ' — failed: ' + failed.join(', ') : ''));
process.exit(fail ? 1 : 0);
