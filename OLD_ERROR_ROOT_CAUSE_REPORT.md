# OLD ERROR ROOT CAUSE REPORT — V134 Agent 3

Date: 2026-12-19 · Local only, no deploy.

## Exact error
`promise: LCVExport is not defined` — error log me har load par 1 entry
(clear karke reload karne par bhi wapas), v132 build se pehle se tha,
V133 publish me introduce nahi hua.

## Reproduction (before fix)
- New regression suite `tools/v134_export_lazy_check.js` fix se pehle:
  **2/8 FAIL** — `FAIL bare LCVExport use nahi (mile: 5)`,
  `FAIL ensureExport defined`, teeno call-site checks fail.
- Live evidence (parent browser report, 2026-12-19): log clear + reload
  par wahi ek error har load par recur.

## Root cause
1. **v130 lazy-load**: `exporter.js` (jo `window.LCVExport` define karta
   hai, `exporter.js:305`) defer list se hata kar idle/interaction par
   load hota hai (`index.html` lazy heavy loader, `requestIdleCallback`
   timeout 1200ms). Payload kam hua — ye sahi tha.
2. **Unguarded bare uses reh gaye** `app.js` me:
   - `updateCaps()` — `await LCVExport.capabilities(...)`
   - export handler — `await LCVExport.exportMP4({...})`
   - `makeCover()` — `await LCVExport.drawStage(...)`
   (Judge wale do uses `window.LCVExport &&` guard ke saath the — safe.)
3. **Trigger har load par**: restored session/project par boot/rebuild
   → `mount()` → `updateCaps()` idle-load se pehle chal jata hai jab
   `S.project` maujood ho. `updateCaps` async hai, isliye bare
   `LCVExport` ka ReferenceError rejected promise bana, koi caller
   catch nahi karta tha → `unhandledrejection` handler
   (`app.js` error-finder IIFE) use `promise: LCVExport is not defined`
   likh kar error log + toast recovery me daal deta tha.
4. **Pehla fix kyun nahi hua**: v133 me sirf SW cache-name bump
   (v133→v133b) hua, stale cache ka shak tha. Cache fresh hone par bhi
   race waisa hi raha, kyunki masla cache nahi, load-order tha.
   Fresh/incognito (bina restored project) par error nahi aata hoga —
   isliye kabhi-kabhi "theek" lagta tha.

Frontend error hai; backend/provider/DB/env se koi lena-dena nahi.
Feature band nahi hua tha (export click pointerdown par lazy load
trigger kar deta tha), sirf caps-check promise reject hota tha aur
error log ganda rehta tha. Export/cover bhi race me fail ho sakte the
agar click idle-load se pehle process ho (pointerdown load start karta
hai, par module aane ka wait koi nahi karta tha).

## Fix (app.js only)
- Naya `ensureExport(timeoutMs=15000)`: module ready ho toh turant;
  warna `window.__lcvLoadHeavy()` se lazy load trigger karke poll-wait;
  concurrent calls ek hi promise share (dedupe); timeout par
  `EXPORT_MODULE_LOAD_FAILED` saaf error aur promise-cache clear taaki
  retry chal sake. ReferenceError ab possible hi nahi.
- `updateCaps()`: `await ensureExport()` try/catch me — fail ho toh
  honest cap message ("Export module load nahi hua — net check karke
  page refresh karo") + Make disabled, unhandled rejection nahi.
- Export handler: `const expMod = await ensureExport()` phir
  `expMod.exportMP4(...)`; catch me `EXPORT_MODULE_LOAD_FAILED` ka
  saaf user message.
- `makeCover()`: `await ensureExport()` phir `expMod.drawStage(...)`
  (existing try/catch toast waisa hi).
- Judge ke guarded uses bhi `window.LCVExport.` form me — app.js me
  ab koi bare `LCVExport.` use nahi bacha.
- Lazy loading waisa hi raha (payload fix revert nahi), koi error
  hide/suppress nahi, koi generic catch-all nahi.

## Regression test
`tools/v134_export_lazy_check.js` (run_all me auto-include):
- Static: exporter lazy list me, `__lcvLoadHeavy` exposed, bare
  `LCVExport.` use = 0, teeno call sites `await ensureExport()`.
- Behaviour (vm me asal `ensureExport` chala kar): ready module turant;
  lazy module trigger+wait karke milta hai, dedupe (load 1 baar);
  kabhi na aaye toh `EXPORT_MODULE_LOAD_FAILED` (ReferenceError nahi)
  aur timeout ke baad retry kaam karta hai.
- Before fix: **2/8 FAIL**. After fix: **13/13 PASS**.

## Verification (local)
- `node --check app.js` OK.
- `v134_export_lazy_check` 13/13, `editor_verify_check` 91/91,
  `v133_frontend_check` 23/23, `asr_match_check` 32/32,
  `music_sync_check` 46/46 PASS.
- ESLint `app.js` + new test: **0 errors** (7 pre-existing warnings).
- `run_all_checks`: 11/52 — **ye meri change se nahi hai**: local tree
  me pehle se version inconsistency hai (`version.json`/`index.html`
  v133, lekin `app.js` `APP_VERSION='132'` — live par kiya gaya
  132→133 edit local me backport nahi hua). Failures version-consistency
  assertions hain (e.g. `v132_check: FAIL version>=132 consistent`
  9/10). Integration agent ko version strings ek saath 134 karne par
  ye suites phir green hone chahiye — verify karna hoga, assume nahi.
- Live/browser verify nahi kiya (local-only task, deploy nahi).
  Deploy ke baad: restored project ke saath reload → error log 0,
  yahi asal proof hoga.

## Files changed
- `app.js` — `ensureExport()` + 3 call sites + 2 guarded-use forms +
  export error message.
- `tools/v134_export_lazy_check.js` — naya regression suite.
- `OLD_ERROR_ROOT_CAUSE_REPORT.md` — ye report.
