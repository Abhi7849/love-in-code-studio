# Love in Code Studio — V105 Phase 0 Audit + Phase 1 P0 (local, 2026-12-19)

Baseline v104 (live deployment independently verified nahi is audit me —
local source snapshot par kaam hua; backup copy
`~/workspace/proactivity/love-in-code-v105/backup-v104/`).
Ye document Phase 0 issue inventory + Phase 1 fix record hai.
**V105 COMPLETE nahi hai** — Phase 2+ (fingerprint, vocal detection,
independent ASR wiring, forced alignment engine, recovery, backend
CRUD integration, Supabase integration tests) abhi baaki hai.

## Architecture snapshot (verified from code)
- Frontend static (GitHub Pages): `app.js` (~5960 lines, UI+flow+export
  gate), `engine.js` (render), `lcv-core.js` (align/even/tap/project),
  `synced.js` (LRC line timing), `music-sync.js` (identity/validation),
  `quality-judge.js` (rating/gate), `trending.js`, `exporter.js`
  (WebCodecs MP4), `asr-worker.js`/`whisper-chain.js` (Whisper tiny),
  `backend-client.js` (health only).
- Backend: `backend/src/*` Express + Supabase store, Vercel entry
  `backend/api/index.js`; frontend se sirf `/health/ready` juda hai,
  CRUD/auth frontend me wired nahi.
- Storage: browser localStorage (saved keys `lcv_api_keys_v1` — kabhi
  delete nahi), Supabase 10 tables RLS (live check is audit me nahi).

## Issue inventory

### P0 — Critical verification/security (Phase 1 me fix)
1. **False VERIFIED** — `music-sync.js validateLyricsAudio`: identity
   metadata accept + `timingSource:'synced'` + RMS windows par
   `VERIFIED`/hardCap 100 milta tha; audio windows missing par bhi
   (checked=0) VERIFIED possible tha. Independent ASR / forced
   alignment evidence manga hi nahi gaya. Segment bhi `verified`.
   **Fix:** VERIFIED sirf identity accept + audio windows ≥80% words
   checked + independent ASR match ≥85% + forced alignment coverage
   ≥90%/conf ≥75% par. Missing evidence = `UNVERIFIED` cap 89,
   mismatch cap 79, wrong song cap 39. Segment verified bhi sirf
   full evidence par. Confidence cap evidence-based (bina ASR/
   alignment ≤74).
2. **Timing-source attribution galat** — `app.js buildProjectFor`:
   `syncedTiming` hone se hi `'synced'` infer hota tha (ASR/even words
   par bhi); LRC line stamp ko word-level trusted jaisa treat kiya
   gaya jabki `synced.js buildSyncedWords` word timing line ke andar
   interpolate karta hai. **Fix:** per-word `timingMethod` tag —
   `line-timestamp-interpolated` (synced), `asr-timestamp` (anchored),
   `interpolated-estimate` (even/unanchored), `manual-line-interpolated`
   (tap), `manual-adjustment` (line edit), `+onset-refined` sirf asal
   snap par. Judge/diagnostics attribution ab word tags se.
3. **Judge fail-open (app)** — `app.js` export: `judgeOk = !finalJudge
   || finalJudge.canDownload` (Judge missing = download OK); download
   link click par report na ho toh koi block nahi; share par koi gate
   nahi; override `overrideAllowed` check nahi karta tha (timeout par
   bhi bypass); pre-judge timeout/error par export aage badhta tha.
   **Fix:** sab fail-closed — missing/timeout/error Judge =
   NOT APPROVED, download/share block, override sirf
   `overrideAllowed` (final-file report, non-critical) par, pre-judge
   fail = export block.
4. **Judge fail-open (engine)** — `quality-judge.js judge()`:
   `lyricsValidation` null ho toh koi cap nahi, 92+ READY possible;
   final file sirf blobSize/type se `finalFileVerified=true` (MP4
   parse/probe bina); timeout report purana total current score jaisa
   rakhta tha; `projectedTotal` cap se upar ja sakta tha.
   **Fix:** missing/unverified validation cap 89 + NOT_APPROVED,
   mismatch 79, wrong 39; final verified sirf MP4 parse ok +
   playable probe par; timeout/error report `total:null`,
   `approvalState:'NOT_APPROVED'`; projected cap respect karega;
   explicit `approvalState`/`qualityApproved` sirf full gate par.
5. **Obsolete tests loophole ko lock kar rahe the** —
   `tools/v102_check.js` metadata-only VERIFIED expect karta tha,
   `tools/quality_judge_check.js`/`v100_check.js` bina lyrics
   validation ke Excellent/READY. **Fix:** assertions update —
   good fixture ab synthetic full-evidence validation deta hai
   (fixture hai, real provider verification nahi), naya
   `tools/v105_check.js` har loophole ka regression test.

### P1 — Core functionality (baaki, Phase 2-8)
- Audio fingerprint/song identity asal audio se nahi (metadata only);
  remix/live/slowed detection title-based hai.
- Vocal detection nahi — RMS energy proxy hai, drums/instrumental
  vocal se alag nahi hota.
- Independent ASR verification wired nahi (Whisper timing ke liye
  hai, lyrics correctness compare nahi); forced alignment engine nahi.
- Segment recovery engine nahi (auto-repair sirf gain/rebuild/refetch).
- Final rendered video ka audio/subtitle re-verification nahi
  (MP4 parse+probe+frame sample hai, rendered lyrics compare nahi).
- Audio source reliability external hosts par nirbhar; identity
  check download ke baad audio content se nahi.
- Backend CRUD/auth frontend se disconnected; Supabase CRUD/
  cross-user integration test asal project par nahi hua.
  Backend store me lyrics→project ownership cross-check nahi
  (`backend/src/app.js` crud generic hai) — Phase 12 fix.
- Auth: HS256 path me iss/aud check nahi (`backend/src/auth.js`);
  asymmetric path Supabase Auth API par hai.

### P2 — Integration/reliability (baaki)
- Trending: source attribution/cache hai, par live freshness har
  region me verified nahi; static fallback alag label check baaki.
- Emoji/effects: mood/beat based hai, lyrics-meaning context nahi.
- Backend integration: health only (Phase 11).

### P3 — UI/UX/performance (baaki)
- Mobile asal device test nahi; editor timeline professional
  multi-track nahi; bade app.js ka load/perf measure nahi.

### P4 — Optional
- Paid emoji packs, native app, domain — approval bina nahi.

## Advanced Audio Engine (mandate, v105 local)
- Naya `audio-engine.js`: capability matrix (local / local-estimate /
  partial-proxy / blocked-provider), provider adapters honest blocked
  (fingerprint, source separation, independent ASR, forced alignment,
  denoise/master — bina configured provider ke `blocked-provider`,
  fake result kabhi nahi; configured ho toh `configured-unverified`
  jab tak asal provider test na ho).
- Local feasible analysis asal PCM par: RMS/peak/clipping/crest/
  silence/onset peaks, FFT spectral centroid/rolloff85/band energy/
  flatness, chroma + key estimate (estimate label ke saath), vocal
  activity sirf energy proxy (vocal detection claim nahi).
- UI: Advanced > Update me ek capability line + sync diagnostics me
  summary; main frontend simple waise hi, koi naya option nahi.

## Phase 1 me kya badla (local only, publish nahi)
Files: `audio-engine.js` (naya), `music-sync.js`, `quality-judge.js`, `app.js`, `synced.js`,
`lcv-core.js`, `index.html`, `sw.js`, `version.json` (v105),
`tools/v105_check.js` (naya), `tools/v102_check.js`,
`tools/quality_judge_check.js`, `tools/v100_check.js` (obsolete
assertions), `V105_AUDIT.md`, `CHANGELOG.md`, `TEST_REPORT.md`.
Preserved: saved keys storage naam, bubble Off default, desktop
16:9 default, saare features/IDs, backend health client.
Honest state: app ab lyrics ko **UNVERIFIED (cap 89)** hi bolega jab
tak Phase 2 ka independent ASR + forced alignment wired nahi hota —
iska matlab overall 92+ APPROVED abhi milega hi nahi; download sirf
explicit bypass (NOT QUALITY APPROVED label) se hoga. Ye jaan-bujh
kar fail-closed hai, rating manipulate nahi ki gayi.
