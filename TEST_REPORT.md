# Test Report — v132 (local)

run_all_checks 50/50 suites PASS (pehla run 49/50 — sirf agents/dashboard.json stale v131 tha, regenerate karke 50/50; koi assertion kamzor nahi). asr_match_check 32/32 (Hindi variant fixture match 1.0 coverage 1.0, Malayalam 1.0, wrong english 0.25, wrong hindi-vs-malayalam 0, gate UNVERIFIED hardCap 89). editor_verify_check 91/91 (crop/transition preview parity, corrupt state finite). v131_check 11/11, v132_check 10/10 behaviour. Backend node --test 32/32 (quota cap/per-table/idempotency-replay/concurrent-burst + structured log redaction naye). ESLint 0 errors, 27 legacy warnings. size_budget gzip 259.9/320 KiB PASS. Local serve index 200 + version.json 132. Unverified: live v132, heard sync cap89, physical mobile, magic-link live (authorized account blocked), DB migration approval required.

# Test Report — v130 (local)

run_all_checks 46/46 suites PASS. Backend 24/24. v130_check 10/10. size_budget gzip 259.6/320 KiB PASS (lazy heavy JS). Playwright list 4 tests, local browser run missing executable — CI proof baaki. Unverified: live v130, heard sync cap89, physical mobile, magic-link live (authorized account blocked), DB migration approval required.

# Test Report — v129 (local)

run_all_checks 45/45 suites PASS (pehla run hi pass, koi legacy fail nahi). Backend node --test 24/24 (public-config key validation naya test: publishable/legacy anon ok, service-role/secret/other-project/evil-host reject, endpoint 503 leak nahi, production assert throw). v129_check 14/14 behaviour. size_budget gzip 295.0/320 KiB PASS. Local serve index 200 + version.json 129. Unverified: live v129, share preview asal crawler, heard sync, mobile device, magic-link CRUD live.

# Test Report — v128 (local)

run_all_checks 44/44 suites PASS (pehla run 34/44 — quality-judge version string 127 par atka tha, 128 fix + dashboard regenerate). Backend node --test 23/23 (fail-closed production naya test). v128_check 9/9 behaviour. Local serve index 200 + version.json 128. Unverified: live v128, heard sync, mobile device, magic-link CRUD live.

# Test Report — v127 (local)

run_all_checks 43/43 suites PASS (pehla run 36/43, legacy SW precache assertions fix). Backend node --test 22/22 (deep JSON 20k/50k HTTP 400, key poison nahi). size_budget gzip 295.0 KiB <= 320 KiB PASS. v127_check 9/9. Unverified: live v127, Express path (local node_modules nahi), heard sync, mobile device.

# Test Report — v126 (local)

Parallel kaam ke baad pehla run: run_all 36/40 (editor_design/v96/v97/v98 legacy CSS assertions fail), backend 19/19 PASS. Legacy assertions current design sach par fix karke final run neeche counts me. v126_check 13/13 (escapeHtml behaviour, multi-agent docs real data, a11y labels, CSS tokens/gradient, keys/layout). Unverified: live v126, heard sync, mobile device, backend magic-link CRUD live.

# Test Report — v124 (local)

`tools/v124_check.js` 6/6 PASS (dynamic version, stale ?v refs nahi, v117 dynamic, koi suite hardcoded current-version nahi, CI no-secrets, keys/layout). v117_check 7/7, v123_check 9/9 dynamic ke baad. run_all counts neeche final run me. Unverified: live v124, GitHub CI asal run publish ke baad.

# Test Report — v121 (local)

# Test Report — v122 (local)

`tools/v122_check.js` + run_all (neeche counts). Unverified: live v122, heard sync, mobile device, backend CRUD live.

`tools/v121_check.js` 11/11 PASS (version 121, order same, bache gradient/glow solid, states 44px/focus, empty-state, skip-link, scroll-margin, tabular/pretty, reduced-motion, keys/bubble/desktop/ids, backend maujood). v120_check 14/14 (dynamic version). Unverified: live v121 asal browser screenshot, mobile asal device, heard sync.

# Test Report — v116 (local)

`tools/v116_check.js` 21/21 PASS (version/keys/bubble, backend source guards, fixation reject/pending accept, secret queue-block, explicit dedupe, flush drop+delete404, expired auto-refresh, 401 retry, signout revoke — mock fetch/storage). Backend `node --test` 16/16 (purane 10 + JWT no-exp/no-aud/nbf, validation/uuid/allowlist/409/me, pagination, pre-auth IP limit, store owner/health, migration). Existing v104 20/20, v105 41/41, v106 21/21, v107 19/19, v108 17/17, v109 20/20, v110 15/15, v111 14/14, v112 33/33, v113 24/24, v114 14/14, v115 37/37, music_sync 46/46. HTTP smoke (dev auth, memory store): /health 200 security headers, /api/me 200 CORS allowlist origin par hi, evil origin par ACAO nahi + 401, title:number 400, bad JSON 400. Unverified: live v116, asal magic-link email flow, Supabase authenticated CRUD rows, hardening migration live DB par, heard sync, final MP4.

# Test Report — v113 (local)

`tools/v113_check.js` 14/14 PASS (version/keys, Groq timed alignment performed honest method, full-evidence VERIFIED cap100, Gemini/mock/low-coverage/shifted approximate, no-windows/identity-low/fake-method UNVERIFIED, app status). Existing v104–v112 + music_sync pass (obsolete forced-missing assertions v113 sach par update). Unverified: live v113 asal Groq run par VERIFIED, heard sync, final MP4.

# Test Report — v112 (local)

`tools/v112_check.js` 33/33 PASS (version/keys, Hindi Roman vs Urdu/Devanagari high, KALYANI-like Malayalam script match 100% fixture, Roman variants joined/split/nasal match 100% fixture, Tamil/Telugu/Kannada/Bengali script match, phonetic zh/aspirate/voicing/nasal, wrong song low, function words false-eq nahi, repeated chorus no inflate, denominator/coverage/precision honest, unsupported script honest 0 + UNVERIFIED cap89, independent Malayalam evidence forced-alignment nahi, language hint ml/kn/ta/te/bn/hi/en/unknown-null, Groq/Gemini hint wired lyrics-free, app manual-wins wiring). Existing: v111 14/14, v110 15/15, v109 20/20, v108 17/17, v107 19/19, v106 21/21, v105 41/41, v104 20/20, music_sync 46/46. Syntax changed files pass, local serve index/version/music-sync/independent-asr 200. Unverified: live v112, asal Groq/Gemini run KALYANI clip par language hint ke saath (publish ke baad browser me match% + heard sample se confirm hoga; fixture 100% asal gaane ka daava nahi), heard sync, forced alignment.

# Test Report — v112 (local)

`tools/v112_check.js` 21/21 PASS (version/keys, Hindi Roman vs Urdu ≥80% + Devanagari ≥85%, KALYANI-like synthetic Malayalam-script heard 0%→100% + Roman variants joined/split/elongated ≥90%, Tamil/Telugu/Kannada/Bengali script match, phonetic zh/aspirate/voicing/nasal, wrong song ≤20% + wrong English <34%, function-word false-eq nahi, repeated chorus coverage ≤55% no-inflate, denominator/coverage/precision honest, unsupported script match 0 + dropped count, empty null, independent Malayalam evidence forced-alignment nahi, forced missing UNVERIFIED cap89, Groq regional Roman hint lyrics-free). Existing: v111 14/14 (Tamil assertion v112 supported-script behaviour par update), v110 15/15, v109 20/20, v108 17/17, v107 19/19, v106 21/21, v105 41/41, v104 20/20, music_sync 46/46. Syntax changed files pass. quality_judge_check 31/36 — 5 fail purane v103-era assertions (badge/precache/score), v112 se sambandh nahi. Unverified: live v112, asal Groq/Gemini run KALYANI clip par (publish ke baad browser me heard sample/match se confirm hoga), heard sync, forced alignment. Publish baaki — local only.

# Test Report — v111 (local)

`tools/v111_check.js` 14/14 PASS (version/keys, Tum Hi Ho 3:23-4:03 Roman-vs-Urdu match ≥80%, absolute lyric/heard time correction, diagnostics heard sample/count/script, heard outside-clip drop count, zero-match reason, unsupported script honest evidence, relative no false correction, independent Urdu evidence, app fingerprint retry + clipStart/diagnostics status). Existing: v110 15/15, v109 20/20, v108 17/17, v107 19/19, v106 21/21, v105 41/41, v104 20/20, music_sync 46/46. Syntax pass. Unverified: live v111, asal Groq run Tum Hi Ho clip par (publish ke baad browser me heard sample se confirm hoga asal kaaran), heard sync, forced alignment.

# Test Report — v110 (local)

`tools/v110_check.js` 15/15 PASS (version/keys, Kesariya Roman-vs-Devanagari match ≥90%, transliteration tokens, Tum Hi Ho Devanagari, Roman spelling variants fuzzy, snake/multiword flatten, clip words filter, zero-match honest evidence, empty null, independent Kesariya evidence, forced missing UNVERIFIED cap89, Groq/Gemini script hint lyrics-free, app clipLen/status). Existing: v109 20/20, v108 17/17, v107 19/19, v106 21/21, v105 41/41, v104 20/20, music_sync 46/46. Syntax changed files pass. Unverified: live v110, asal Groq/Gemini run Kesariya clip par (publish ke baad browser me), heard sync, forced alignment.

# Test Report — v109 (local)

`tools/v109_check.js` 20/20 PASS (version/wiring, keys read-only, provider detect/status, no-key + OpenRouter-only blocked, WAV encode, Groq/Gemini request builders key-header-only, parsers timed/untimed honest, MOCK transport labelled + mock evidence independent nahi, independent evidence shape, forced-alignment missing par UNVERIFIED cap89, Groq→Gemini fallback mock, error redact). Existing: v108 17/17, v107 19/19, v106 21/21, v105 41/41, v104 20/20, music_sync 46/46. Unverified: live v109, asal Groq/Gemini provider run browser me (saved key par hi chalega), heard sync, forced alignment provider blocked. Web research search fail hua tha — endpoint existing provider pattern + known OpenAI-compatible Groq transcription par hai, asal run se hi confirm hoga.

# Test Report — v108 (local)

`tools/v108_check.js` 17/17 PASS (evidence match, approximate label, anchor delta, UNVERIFIED cap89, self-check, wrong lyrics, approximate-as-performed blocked, repeated chorus). Existing: v107 19/19, v106 21/21, v105 41/41, v104 20/20, music_sync 46/46. Unverified: live v108, asal Whisper run browser me, heard sync, independent ASR/forced alignment provider blocked.

# Test Report — v107 (local)

`tools/v107_check.js` 19/19 PASS (version/assets, keys, bubble Off, mobile CSS, reduced-motion, lazy precache, freshness live/cache/stale/static-fallback, emoji NaN, effects NaN). Existing: v106 21/21, v105 41/41, v104 20/20, music_sync 46/46, filters ALL PASS, trending_duration PASS. Syntax changed files pass, local serve index/version/css 200. Unverified: live v107, asal mobile device, heard sync, final MP4.

# Test Report — v106 Phase 2+ (local)

`tools/v106_check.js` 21/21 PASS, `tools/v105_check.js` 41/41, `tools/v104_check.js` 20/20 (obsolete version/storage assertions update), `tools/music_sync_check.js` 46/46, backend `node --test tests/backend.test.js` 10/10 (public-config secret-free, lyrics cross-user 403, iss/aud/alg). Live backend `/health/ready` 200 supabase; `/api/public-config` live 404 (deploy baaki — CRUD live unverified). Unverified: magic-link asal email flow, Supabase CRUD asal project par, final MP4 validation asal export par, heard sync, mobile.

# Test Report — v105 Phase 1 P0 (local)

`tools/v105_check.js` 41/41 PASS — false VERIFIED loopholes, timing tags, Judge fail-closed, audio engine local analysis + provider-blocked regression. `tools/music_sync_check.js` 46/46 PASS. Local serve smoke index/audio-engine/version 200. Existing checks: reel1000/trending/filters/spelling PASS; quality/v100/v101/v102/v103/v104/consolidation me sirf purane version-number assertions fail (obsolete, logic fail nahi). Unverified: live v105, real ASR/alignment provider, heard sync, mobile, backend CRUD.

# Test Report — v104 backend integration (local)

`tools/v104_check.js` 20/20 PASS: version 104/assets, index/sw me stale v103 nahi, storage keys preserve (`lcv_api_keys_v1`, `lcv_last_session_v103`), backend status+button sirf Advanced ke andar, script + SW precache wired, bubble Off, desktop default, client storage/secret-free, mock health ok supabase + URL/credentials-omit, 60s cache, force recheck, offline/503 graceful, render ok/down.
Local serve smoke: index/backend-client/version/sw sab 200. Live backend `/health/ready` asal check: `{"ok":true,"store":"supabase"}`.
Unverified: live v104 browser me Advanced kholkar status line, mobile device, heard sync (v104 me sync/audio code nahi badla).

# Test Report — v103 (local)

`tools/v103_check.js` 34/34 PASS: version/assets, boot par recent auto-pick nahi + exact session restore, ensure-audio me recent fallback nahi, Invidious/Piped multi-host + discovery + health/diag, alternate official version fallback, Play wait + rating after audio, editor grade/crop/transition IDs + preview/export wiring, auto-edit 6 buttons/presets, undo grade, judge stale on grade, CIPHER log runtime queue/running/completed + persist + reload + redaction + panel UI, keys safe, bubble Off.
Audio source asal diagnosis: chocolatemoo 403, Piped streams bot-block LOGIN_REQUIRED, darkness/leptons/kavin/projectsegfau band ya 502/521 — isliye multi-source + alternate version. Live browser me asal gaane par audio/rating publish ke baad verify hoga; sab source ek saath block hon toh audio nahi aayega aur wajah saaf dikhegi (mp3 raasta hamesha hai).
Unverified: live v103, asal browser audio load, mobile device, heard sync, export grade/crop/transition asal MP4 par.

# Test Report — v99 r-fix + emoji pack (local)

`tools/v99_check.js` runtime smoke placeholder+report (r error nahi), emoji 12 categories/mood/licence/dedupe, screenshots PNG, version/assets/bubble Off/keys. Existing checks neeche.
Unverified: live v99 browser/trending/Judge, heard sync, mobile.

# Test Report — v98 bada preview + improvement + auto Judge (local)

`tools/v98_check.js` 41/41 PASS: version/assets/badge v98, preview
full-width dominant (shrink calc nahi v98 block me), right patla
dark 5px scrollbar, rating visible+padding, improvement card
weaknesses/safe auto-fix/original->final, preflight measured
8/10 max + evidence, projected 92+ NOT READY/not approved,
unmeasured cap 84, encoder/audio-buffer critical, short-buffer/
dimension deduct, below-92 improvement data, final file 92+
READY + export 10/10, Music Sync timeline ke neeche/editor se
pehle IDs preserved, auto-Judge rebuild schedule/conditions/
debounce+signature/below-92 repair, keys untouched.
Existing sab PASS: audio_load (race 7/7), consolidation 32/32,
editor_design 45/45, filters 32, music_sync 46/46,
quality_judge 36/36, reel_style_1000 1000/1000, spelling,
trending_duration, v96_check 43/43, v97_check 17/17,
writing_visible v98. Saari JS `node --check` pass.
Unverified: live v98 visual asal browser/device, auto-Judge asal
gaane par timing, heard-audio sync, final export 92+ asal file par.

# Test Report — v97 rating clipped fix (local)

`tools/v97_check.js` 17/17 PASS: judge after make/before variants+capmsg,
right overflow-y auto + visible scrollbar, card overflow visible,
judge min-height/no-clip, left independent scroll, preview viewport
fit, editor collapsed, placeholder re-run, score clear, keys safe.
Unverified: live v97 visual asal browser/device.

# Test Report — v94 Music Sync (local, publish se pehle)

`tools/music_sync_check.js` **46/46 PASS**: identity accept/wrong-song
reject/same-title-diff-artist reject/original-vs-remix warn, fixed
LYRIC_DELAY=0, per-track offset store/reset/clamp, 1s ahead/behind
aur 11s behind correction, trim rebasing + partial line, seek
fwd/back, pause/resume, slow/fast active word, switch-while-loading
stale guard, wide onset estimate (11s/1s/synced/silent), energy
alignment, app wiring (identity in setLyrics, per-track applyOffset,
stale guards, calibration UI, keys untouched), judge hang guards
(frame/probe deadlines, re-entrancy, overall timeout, expbox reset),
diagnostics honesty.
Unverified: live v94 badge, asal gaane par heard vocal sync (browser
measure nahi kar sakta), mobile calibration UI, judge re-run live.

# Test Report — v93 Quality Judge (local, publish se pehle)

`tools/quality_judge_check.js` **36/36 PASS**: weights 25/15/15/15/
10/10/10 sum 100, good input Excellent >=95, MP4 box parse
(ftyp/moov/mdat/vide/soun/duration/fps), critical block (no audio
stream, silent audio, all black frames, duration mismatch — override
nahi), uninspected cap 84 + category half, even-timing deduct +
timestamp, clipping/silence-interruption timestamps, gain-down fix
approval-gated, missing text, frame pixel inspector, app wiring
(pre+post judge, download block/guard, task-manager record, SW
precache, badge v93, keys untouched).
Unverified: live v93 badge, asal browser export par judge report/
probe, heard vocal sync (browser measure nahi kar sakta), mobile.

# Test Report — v92 consolidation (local, publish se pehle)

`tools/consolidation_check.js` **32/32 PASS**: bg producers ke paas
interval/fetch/force nahi, analyseAudioBuffer fix, ek orchestrator timer,
SW banner blind nahi, health signature refresh, permission word-based
(sender/publisher/keys-count safe, push/expose-keys approval), strong
verification (evidence bina pass nahi), orchestrator due/dedupe/cost-0,
unified error dedupe+count. Existing checks sab PASS (neeche v90 list +
writing_visible v92).
Unverified: live v92 badge/orb, asli device idle/mobile perf, heard sync,
export validity — publish ke baad browser verify. 95+ remaining: V93-V100.

# Test Report — v90 (local, publish se pehle)

Custom architecture test (`/tmp/test90.js`) **58/58 PASS** + existing repo checks sab PASS
(reel_style_1000 1000/1000, trending_duration, writing_visible v90,
audio_load race 7/7, filters, spelling_double_letter; node --check sab files).
- Registry: 5 groups, 21 named components, status honest (live/partial).
- Task manager: priority order, dedupe, approval gate (push WAITING),
  cancel, retry limit, budget pause, app-band gate, verification evidence.
- Idle gate: open/close callbacks, whenOpen queue.
- Resource manager: low/mid/high tier, suggestion only.
- API budget: cache-first, budget khatm = pause.
- Memory: sections, duplicate band, redact, export, delete/clear.
- Recovery: snapshot whitelist (keys nahi), restore sirf missing setting.
- Agents: 10 agents, repo vetting red-flag, video style recommendations,
  11-step pipeline, sandbox compare.
- Daily report: din me ek baar, repeat nahi, auto-update nahi.
- Existing: node --check, reel_style_1000_check, trending_duration_check,
  writing_visible_check, audio_load_check, filters_check,
  spelling_double_letter_check.

## Unverified (sach)
Live v90 badge/status indicator/panel, asli device par idle behaviour,
heard-audio sync — publish ke baad browser me verify hoga.

## v95
- tools/editor_design_check.js: judge deadline/timeout, toast clear,
  layout guards, timeline/editor wiring, export fade/volume.
- Existing sab checks dobara (neeche final report me asal numbers).
- Unverified: live visual/mobile asal device, heard sync, asal export
  judge re-run — publish ke baad browser me verify hoga.

## v96 — Compact agents + lyrics compress + rating ON + 92+ gate (local)
`tools/v96_check.js` **43/43 PASS**: version/badge/assets/SW v96,
13 compact icon agents + detail popup hidden default, lyrics.txt
compressed default + toggle + tabs/IDs preserved, rating placeholder
always visible + never hidden, scaled DOM frame sampling wiring,
92+ gate (good READY, not-inspected NOT FULLY VERIFIED cap 84,
below-92 bypass-only NOT QUALITY APPROVED), repair plan agent
assign, projected pre-export score, auto-repair limit 3 + history,
same-song snapshot/rollback/original→improved display, sticky
preview + left own scroll + overflow guard, keys untouched.
Existing sab PASS: audio_load, consolidation 32/32, editor_design
45/45, filters 32, music_sync 46/46, quality_judge 36/36,
reel_style_1000 1000/1000, spelling, trending_duration,
writing_visible v96. Saari JS `node --check` pass.
Unverified: live v96 badge/look, asal browser frame sample score,
auto-repair loop asal export par, mobile layout, heard sync.

## v100 — final local verification
`tools/v100_check.js` 16/16 PASS: exact overall/editing weights,
three ratings, category-sum no double-count, strengths/deductions,
previous-vs-new, stale invalidation, projected not READY, weak
editing deductions, same-song repair plan, emoji relevance, UI wiring.
Existing checks bhi final run me chalaye gaye (parent report me asal
numbers). Unverified: live v100 badge/look, asal browser trending+
Judge auto score, asal MP4 export final 92+, mobile device,
heard-audio vocal sync.

## v101 — beat tracker local verification
`tools/v101_check.js` 14/14 PASS: compressed synthetic 120 BPM
detected (confidence 0.75), grid kick phase par (offbeat nahi),
80 BPM detected, soft gaane par fake beat nahi, aligned beat
14.3/15, misaligned (beat/hat ke beech) 10.3/15, syncopation
12.7/15 partial, visual events na hon toh 10.8/15 (points free
nahi), typing burst beat snap <=80ms, door beat par delay nahi.
Existing saare checks PASS (audio_load, consolidation 32/32,
editor_design 45/45, filters 32, music_sync 46/46, quality_judge
36/36, reel1000 1000/1000, spelling, trending, v96 43/43,
v97 17/17, v98 41/41, v99 20/20, v100 16/16, writing_visible
v101), saari JS node --check pass. Unverified: live v101 badge,
asal gaane par beat score (91.9 wala case), mobile, heard sync.

## v102 local verification
`tools/v102_check.js` 18/18 PASS. Live/browser/heard sync unverified locally.

## v114
- tools/v114_check.js: Kesariya-like fixture (3 strong lines + 1 partial) confidence 89 (was flat 84), status honestly UNVERIFIED cap 89, verifiedShare 0.719; full-evidence fixture VERIFIED cap 100; no-windows/mock/weak-ASR not verified.

## v115 — mobile + Judge safe auto-fix (local)
- `tools/v115_check.js` **37/37 PASS**: version/assets/SW 115, keys
  preserve, bubble Off, desktop untouched, mobile touch-44
  specificity/iOS-16px/range-thumb/trim/safe-area/preview-fit/
  landscape/wrap CSS, measured gain (peak 1.0→×0.89, heavy clip
  →×0.80, quiet RMS + peak ceiling, no-measure conservative),
  repair priority/conflict/supersede/dedupe/safe-first, judge()
  asal clipping/quiet problem me measure + improvement factor,
  app measured-apply/worse-rollback/phase-guard/manual wiring.
- Existing: v114 14/14, v113 24/24, v112 33/33, v111 14/14,
  v110 15/15, v109 20/20, v108 17/17, v107 19/19, v106 21/21,
  v105 41/41, v104 20/20, music_sync 46/46, filters, trending,
  spelling PASS. Syntax pass, local serve 200 (index/version/css/
  judge/app), CSS braces balanced.
- Purane obsolete-version suites waise hi fail (v115 se nahi):
  quality_judge 31/36 (v103 assertions), consolidation 31/32
  (badge v102), editor_design 42/45 (v99 + purana timeout-total),
  audio_load (version77 assertion).
- Unverified: live v115, asal mobile device layout/touch, asal
  gaane par measured-gain repair ka score asar, heard sync,
  final MP4 — publish ke baad browser/device me verify hoga.

## v116 (local)
- `tools/v116_check.js` 21/21 PASS; backend `node --test
  tests/backend.test.js` 16/16 PASS. Live authenticated CRUD /
  magic-link / Supabase persistence unverified.

## v117 — final QA regression consolidation (local)
- `node tools/run_all_checks.js`: **32/32 suites PASS** (audio_load,
  consolidation 32/32, editor_design 45/45, filters, music_sync
  46/46, quality_judge 36/36, reel1000 1000/1000, spelling,
  trending, v96 43/43, v97 17/17, v98 41/41, v99 20/20, v100 16/16,
  v101 14/14, v102 18/18, v103 34/34, v104 20/20, v105 41/41,
  v106 21/21, v107 19/19, v108 17/17, v109 20/20, v110 15/15,
  v111 14/14, v112 33/33, v113 24/24, v114 14/14, v115 37/37,
  v116 21/21, v117 7/7, writing_visible).
- Pehle fail hone wali obsolete suites ka kaaran frozen version
  assertions (v103/v116 hardcode) aur purane fixtures me final
  evidence missing tha — dono fix, koi assertion kamzor nahi ki:
  good fixture ko pura evidence diya, timeout report ab total null
  (v105 fail-closed) assert karta hai.
- Backend tests 16/16 PASS. Saari root JS `node --check` pass.
  Local serve: index 200, version.json 117.
- Unverified: live v117, heard sync, asal mobile device, final MP4
  evidence run, backend authenticated CRUD live. KNOWN_ISSUES.md dekho.

## v118 — Task panel upar (local)
- `tools/v118_check.js` 8/8 PASS (panel main me hero/layout/Advanced
  se pehle, ek hi baar, label v118, wiring/lazy-trigger/CSS, keys).
- `node tools/run_all_checks.js`: **33/33 suites PASS**.
- Syntax app/quality-judge/sw pass; local serve index 200,
  version.json 118, task-before-hero confirm.
- Unverified: live v118 (badge/keys 4/bubble Off/desktop/error 0,
  panel upar dikhna + Chalao) publish ke baad browser me.

## v119 — Layout order hero/cards/Task-left (local)
- `tools/v119_check.js` **12/12 PASS**: version 119 consistent,
  order hero -> `#cardslot` -> Task panel -> layout, panel ek hi
  baar, label v119 + Chalao/Copy controls, Task sirf left column
  (440px, <=1020px par 380px, mobile full — full width nahi),
  6 cards exact order Lyrics/Music/Video/Audio/Effects/CIPHER,
  strip slot me insert (Task ke upar), card targets waisi hi,
  wiring/lazy-trigger/keys/bubble-Off/desktop.
- `node tools/run_all_checks.js`: **34/34 suites PASS**
  (v118 8/8 dynamic version/order par update).
- Unverified: live v119 — badge/keys 4/bubble Off/desktop/error 0
  aur asal browser me hero -> cards -> Task-left order, publish
  ke baad confirm hoga.

## v120 Impeccable redesign (frontend only)
- tools/v120_check.js 13/13 PASS; v119 layout test dynamic version par.
- Backend checksum before/after same (backend/src + backend-client.js).
- Live v120 / asal browser screenshot abhi unverified (publish baaki).
- Impeccable critique me mili purani frontend galtiyaan (v119):
  1. Purple-blue gradient har jagah + gradient text (CODE).
  2. Glass blur panels + glow halo + grid background + particles.
  3. Eyebrow kicker label hero ke upar.
  4. 3D tilt/magnetic/custom-cursor/reveal — scattered motion.
  5. Chamkata CIPHER orb rings/sparks ke saath, status se zyada sajawat.
  6. Gradient buttons + gradient template tiles, rang ka koi ek system nahi.
  7. Cards nested/glass, icon tile har card par, sab ek jaise weight.
  8. Task panel left ke right bada khaali black space, workspace neeche.
  9. Dim/faint text contrast kamzor, focus/selection/caret default-ish.
  10. Step number tile sajawat; sequence hai par visual weight zyada.
  Sab v120 me frontend-only fix; backend untouched.

## v123 Master stage 3 (local)
- tools/v123_check.js + run_all_checks (neeche asal count).
- Backend checksum before/after same.
- Live v123 / CI asal GitHub run abhi unverified (publish baaki).

## v125 Master backend-first (local)
- Backend tests 19/19 PASS (16 purane + 3 v125: idempotency replay/
  409/user-scope/fail-retry, concurrent duplicate ek row, lean
  columns + Supabase select columns + unsafe column filter).
- tools/v125_check.js 7/7 PASS (version, backend guards, client
  header/flush/network-fail queue same key mock fetch par, keys/layout).
- `node tools/run_all_checks.js`: **40/40 suites PASS**.
- Unverified: live v125 (publish + Vercel backend redeploy ke baad),
  asal magic-link CRUD, multi-instance idempotency (instance-local hai).
