/* Love in Code — initial payload size budget check.
   node tools/size_budget_check.js [--json] [--budget-gzip-kib=320]

   Measures what a first visit loads upfront:
     index.html + studio.css
     + every local <script defer src="..."> referenced in index.html
       (query strings stripped, duplicates counted once)
     + presets.json when it is fetched upfront (referenced by
       index.html or by one of those defer scripts — app.js calls
       loadPresets() on load).
   Icons/manifest/preload-only refs are not counted (preload of a
   defer script is the same file, already counted once).

   Budget: total gzip <= 320 KiB. Over budget (or a referenced file
   missing) exits 1 so CI / run_all_checks.js go red. Per-file gzip
   at level 6 (typical server gzip), summed — each file is served
   as its own response. No dependencies: node:fs + node:zlib only.
   Note: tools/size_budget.js is the broader variant (all js/css
   refs + trends.json + a raw cap); this check is the defer-only
   initial-payload gate and is auto-discovered by run_all_checks.js
   via the *_check.js suffix, so it must pass standalone. */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const DEFAULT_BUDGET_GZIP_KIB = 320;

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const budgetArg = args.find(a => a.startsWith('--budget-gzip-kib='));
const budgetGzipKib = budgetArg
  ? Number(budgetArg.slice('--budget-gzip-kib='.length))
  : DEFAULT_BUDGET_GZIP_KIB;
if (!Number.isFinite(budgetGzipKib) || budgetGzipKib <= 0) {
  console.error('size_budget_check: --budget-gzip-kib must be a positive number');
  process.exit(1);
}

function initialFiles() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const seen = new Set();
  const files = [];
  const add = f => { if (f && !seen.has(f)) { seen.add(f); files.push(f); } };

  add('index.html');
  add('studio.css');

  // Defer scripts referenced in index.html, in document order.
  const tagRe = /<script\b[^>]*>/gi;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    const tag = m[0];
    if (!/\bdefer\b/i.test(tag)) continue;
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (!src) continue;
    const ref = src[1].split(/[?#]/)[0];
    if (/^(https?:)?\/\//i.test(ref) || /^data:/i.test(ref)) continue; // external
    add(ref.replace(/^\.\//, ''));
  }

  // presets.json counts only if fetched upfront: referenced by the
  // page itself or by a defer script that runs on load.
  if (fs.existsSync(path.join(ROOT, 'presets.json')) && !seen.has('presets.json')) {
    const upfront = html.includes('presets.json') || files.some(f => {
      try { return fs.readFileSync(path.join(ROOT, f), 'utf8').includes('presets.json'); }
      catch { return false; }
    });
    if (upfront) add('presets.json');
  }
  return files;
}

const rows = [];
const missing = [];
for (const f of initialFiles()) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) { missing.push(f); continue; }
  const buf = fs.readFileSync(p);
  rows.push({ file: f, raw: buf.length, gzip: zlib.gzipSync(buf, { level: 6 }).length });
}
rows.sort((a, b) => b.gzip - a.gzip);

const totalRaw = rows.reduce((s, r) => s + r.raw, 0);
const totalGzip = rows.reduce((s, r) => s + r.gzip, 0);
const budgetGzip = budgetGzipKib * 1024;
const ok = missing.length === 0 && totalGzip <= budgetGzip;
const kib = n => (n / 1024).toFixed(1) + ' KiB';

if (asJson) {
  console.log(JSON.stringify(
    { ok, files: rows, totalRaw, totalGzip, budgetGzip, missing }, null, 2));
} else {
  console.log('size_budget_check: initial payload (' + rows.length +
    ' files, gzip level 6, largest first)');
  for (const r of rows) {
    console.log('  ' + r.file.padEnd(24) +
      ' raw ' + kib(r.raw).padStart(10) +
      '  gzip ' + kib(r.gzip).padStart(10) +
      '  ' + (totalGzip ? (100 * r.gzip / totalGzip).toFixed(1) : '0.0') + '%');
  }
  console.log('  TOTAL raw ' + kib(totalRaw) +
    ' | gzip ' + kib(totalGzip) + ' / budget ' + kib(budgetGzip) +
    ' (headroom ' + kib(budgetGzip - totalGzip) + ')');
  if (missing.length) console.log('  MISSING: ' + missing.join(', '));
  console.log(ok
    ? 'size_budget_check: PASS — gzip ' + kib(totalGzip) + ' <= ' + kib(budgetGzip)
    : 'size_budget_check: FAIL — gzip ' + kib(totalGzip) + ' over budget ' +
      kib(budgetGzip) + (missing.length ? ' / missing files' : '') +
      '; lazy-load or split before raising the budget');
}
process.exit(ok ? 0 : 1);
