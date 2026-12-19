# Changelog

## v132 — Parallel integrate: ASR variant match + editor export verify + backend quotas/logs (local, publish baaki)
- ASR (`music-sync.js`): Roman spelling variants jo asal ASR deta hai
  (main/mein, hai/hain, aise/ese, aur/or, kaun/kon, yahan/yaha,
  mazha/mala) ab canon match hote hain — Hindi variant fixture
  0.438 -> 1.0, Malayalam fixture 1.0, Devanagari/Malayalam/Urdu
  script raaste safe. Wrong song ab bhi low (<=0.25), denominator/
  coverage/precision sach. Perfect match bhi akela VERIFIED nahi —
  bina independent ASR + forced alignment UNVERIFIED cap 89 hi.
- Editor (`exporter.js`): `editorFrame` export parity (crop rect,
  fade/slide/zoom alpha/offset preview jaisa) + corrupt editor state
  (NaN/Infinity/out-of-range crop/transition/duration, ganda grade
  css) par finite in-bounds frame — NaN drawImage/black frame nahi.
- Backend (`backend/src/app.js`): per-user row quotas har POST table
  par (projects 200, lyrics/cipher/history/usage 500, presets 100,
  connections 20; cap 500 clamp, quota full = 403 clear error,
  validator pehle 400, idempotent replay quota par bhi 201,
  concurrent burst lock). Structured request log: sirf method/
  route-pattern/status/duration/user-hash — body/token/key/email
  kabhi nahi, logger throw safe, test env quiet.
- v131 (unpublished) isme included: connections response se
  fingerprint hataya, dedupe DB filter se barkarar.
- Tests: run_all 50/50 suites (asr_match 32/32, editor_verify
  91/91, v132_check 10/10), backend 32/32, ESLint 0 errors
  (27 legacy warnings), size gzip 259.9/320 KiB. Keys/layout/
  bubble Off/score caps preserve. Live ke liye backend pehle
  publish + Vercel redeploy, phir frontend.

## v131 — Backend-first: stored-key fingerprint response se hataya (local, publish baaki)
- `GET/POST /api/connections` response me ab `fingerprint` (key ka
  SHA-256 prefix) nahi jaata — frontend use hi nahi karta tha, aur
  key-derived hash bahar dena offline guess-check kholta hai.
  `CONNECTION_COLS` se bhi hataya (DB se select hi nahi hota);
  dedupe DB fingerprint filter se barkarar (duplicate = 409),
  `masked` pehchan ke liye bacha, `encrypted_key` pehle jaisa kabhi
  bahar nahi.
- Backend tests 25/25 (naya v131 test), naya `tools/v131_check.js`
  11/11 behaviour. Keys/layout/features/score caps preserve.
  Live hone ke liye publish + Vercel backend redeploy chahiye.

## v130 — Lazy load + mobile CI + MP4 report (local, publish baaki)
- Lazy heavy JS: mp4mux/exporter/trending/audio-engine/recovery/final-validate/backend-client/independent-asr defer se idle/interaction load (app-gate respect, magic-link hash par turant), critical sync/rating defer hi. Payload gzip 295.0->259.6/320 KiB.
- Mobile: Playwright Pixel7 emulation CI project + mobile.spec (overflow/44px/pageerror), MOBILE_TEST_REPORT physical device BLOCKED honest. studio.css 100vh->100dvh.
- MP4_VERIFICATION_REPORT: Kesariya MP4 ffprobe PASS (30.016s, 900/900 frames, no black/freeze/clipping), lyric sync UNVERIFIED cap89 remains.
- Magic-link live BLOCKED authorized test account chahiye; DB hardening APPROVAL REQUIRED production nahi chalaya.
- Naya tools/v130_check.js 10/10. Keys/layout preserve.

## v129 — Parallel frontend share/a11y + backend public-config validation (local, publish baaki)
- Frontend: og:image absolute URL, og:url + canonical + twitter summary_large_image (share preview fix), range slider focus-visible 2px ring (keyboard a11y), chhota text 11px->12px (judge-honest/agent-card/secure-key-status/suggest-badge).
- Backend: /api/public-config key validation fail-closed — sirf sb_publishable_* ya legacy anon JWT (role=anon, ref SUPABASE_URL project se match, https://<ref>.supabase.co host allowlist) public hota hai; sb_secret_*, service_role JWT, dusre project ki key, service-role ke barabar value, non-Supabase host — sab reject, endpoint 503 bina kuch leak kiye; assertProductionConfig deploy par hi galat anon key par fail.
- Naya tools/v129_check.js behaviour test. Keys/layout/features preserve.
## v128 — Parallel backend fail-closed + KNOWN_ISSUES refresh (local, publish baaki)
- Parallel specialist tasks: backend production fail-closed (VERCEL/VERCEL_ENV/VERCEL_URL detect — NODE_ENV missing/mis-set par bhi dev auth band, localhost CORS band, assertProductionConfig required env maangta hai, memory-store chup fallback nahi; auth.js defence-in-depth dev: token production par reject; app.js CORS localhost guard), KNOWN_ISSUES.md v127 live sach par refresh (heard sync/VERIFIED cap89, magic-link CRUD, hardening migration, Agent Swarm — sab honest unverified).
- Naya tools/v128_check.js behaviour test (loadConfig/assert/auth asal run). Keys/layout/features preserve.

## v127 — Parallel backend depth + SW trim + size budget (local, publish baaki)
- Parallel 3 specialist tasks: backend JSON depth cap 32 (deep-nested body 400, stable depth-capped, top-level 500 JSON wrap — authenticated DoS fix), SW precache sirf shell 8 entries (~43KB aur kam, heavy modules runtime-cache), size budget check gzip 295.0/320 KiB CI me.
- Test par 7 legacy suites fail (purane SW precache assertions): current shell-precache/runtime-cache sach par update, assertion kamzor nahi. Final run_all 43/43, backend 22/22.
- Keys/layout/features preserve. Express path local node_modules bina fallback HTTP par test hua — live verify publish ke baad.

## v126 — Parallel multi-agent kaam + test/error fix (local, publish baaki)
- Parallel specialist tasks ek saath: frontend a11y (aria-labels, label for=), central `escapeHtml` (app-utils) innerHTML audit, CSS dead-layer cleanup (gradient 81->25, 1215->1058 lines), multi-agent system docs (`MULTI_AGENT.md`, `agents/team.json` Lead+9 specialists file-ownership ke saath, `agents/dashboard.json` real data — Agent Swarm install nahi: Docker unavailable + host requirements se kam, Muse subagents hi orchestrator).
- Test par 4 legacy suites fail hue (editor_design/v96/v97/v98 — purane v95-v98 CSS string assertions current v98/v120 design se match nahi karte the): assertions current sach par update (tokens #0b0e14/#10141d, hero padding, sticky height:auto, preview poori column width, judge min-height+overflow visible), koi assertion kamzor nahi.
- Naya `tools/v126_check.js` (dynamic version, escapeHtml behaviour asal run, multi-agent docs, a11y, keys/layout preserve). Backend tests 19/19. Keys/layout/features preserve, score caps same.

## v124 — CI fix: v117_check dynamic version (local, publish baaki)
- `tools/v117_check.js` legacy version assertion dynamic: version `version.json` se derive, stale `?v=` refs generic check (asr-worker apni independent version exempt), saari suites me hardcoded current-version assert band. `tools/v123_check.js` bhi dynamic (bump par CI nahi tootega), naya `tools/v124_check.js`. Version bump 124 (index/app/sw/judge/CI comment). Keys/features/layout/backend preserve.

## v122 — Master audit stage 1-2 (local, publish baaki)
- MASTER_AUDIT.md/TECH_STACK.md/ARCHITECTURE.md distilled; framework migration nahi (benefit nahi, working PWA). Bugs fix: audio upload 80MB+type guard, upload objectURL leak, AudioContext decode-error leak. Frontend Impeccable same, backend bilkul untouched (md5 same), keys/IDs/layout preserve.

## v121 — Impeccable polish/audit/critique, frontend only (local, publish baaki)
- Critique: v120 ke baad bhi #make, layout-on, method-on, tap button par purane gradient/glow bache the — sab solid ek-accent system par. Khaali taskout/hint box jagah gherte the — empty state collapse. Anchor scroll sticky topbar ke neeche chhup sakta tha — scroll-margin.
- Audit: skip-link + main id (keyboard), summary/range/select focus saaf, desktop par bhi har button 44px, lambe label overflow-wrap, tabular numerals data par, hint text-wrap pretty, reduced-motion me transform band par colour badlav bacha.
- Backend bilkul untouched (md5 same), layout order hero -> cards -> Task left, IDs/features/keys/desktop/bubble Off waisi.

## v116 — Backend authenticated CRUD readiness + security audit fixes (local, publish baaki)
- Audit findings fix: JWT bina `exp` kabhi expire nahi hota tha (ab exp mandatory, aud/iss/role/nbf strict, token cap, Auth-API timeout); rate limit auth ke baad tha (unauth flood Supabase Auth ko unthrottled — ab IP limit pehle + Retry-After); partial-update type crash 500 (title:number), bina-cap content/timing/payload, arbitrary provider/status, NaN tokens, settings wipe — sab validators strict + JSON size caps; list unbounded + har table par project_id filter 500 — pagination limit<=500, filter sirf lyrics; non-UUID id DB error 500 — 404; memory store row id/user_id override, health DB error leak, anon-key store fallback — band; duplicate stored key 409; `GET /api/me` session verify.
- Frontend client: session-fixation guard (hash token sirf pending sign-in par), refresh-token store + auto-refresh + 401 par ek retry, fetch timeout, queue me secret kabhi nahi (connections/apiKey blocked), queue byte-cap/quota-safe, dedupe sirf explicit opId, flush permanent-4xx drop + DELETE-404 done (queue hamesha block nahi), signOut server revoke, full CRUD surface (lyrics/presets/connections/history/usage/cipher get/update/delete).
- DB: `backend/supabase/migrations/202612190002_hardening.sql` — lyrics composite FK (project owner), unique(user,fingerprint), length/status/provider/token checks (NOT VALID), indexes. Live Supabase par chalana baaki, code bina iske bhi chalta hai.
- Keys preserve, frontend clutter nahi. Live authenticated CRUD (magic-link asal email + Supabase rows) abhi bhi unverified — publish + sign-in ke baad hi confirm hoga.

## v113 — Groq word-timestamp alignment evidence (local, publish baaki)
- Groq asal provider word timestamps + matched coverage >=90% + timed words >=90% + anchors>=5 + median anchor delta <=0.8s ho toh alignment evidence performed, method `groq-word-timestamp-alignment` (MFA/WhisperX forced alignment ka daava nahi). Gemini untimed/mock/kam coverage/shifted timing approximate hi.
- VERIFIED sirf identity accept + independent ASR match >=85% + alignment coverage >=90% + audio windows checked >=80% + koi major issue nahi par; warna UNVERIFIED cap 89. Fake alignment method blocked.
- Keys preserve, app status me alignment coverage sach me dikhta hai.

## v112 — Regional ASR match improvement (local, publish baaki)
- Live KALYANI match sirf 32%: kaaran — Malayalam/Tamil/Telugu/Kannada/Bengali script heard `norm()` me strip ho jaata tha, Roman spelling variants (zh/aspirate/voicing/nasal ending/elongated vowel) fuzzy se bahar the, joined/split words (enmanassil, thiri ke) LCS me match hi nahi hote the, aur ASR ko language hint hi nahi milta tha.
- `music-sync.js`: generic Indic script→Roman transliteration (chillu/south vowel/nukta handle), phonetic key (zh/l, sh/s, ch/j, aspirate, voicing g/k d/t b/p, nasal ending) len-guard ke saath (hai/ho/hi function words false-match nahi), split/joined-word LCS moves sakht joinEq ke saath, denominator/coverage/precision sach me report. Repeated chorus inflate nahi, wrong song low hi rehta hai.
- Language hint lyrics se: script pakka ho toh wahi, Roman ho toh Malayalam/Kannada/Tamil/Telugu/Bengali/Hindi/English word-list score; sirf `{code,name}` provider ko jaata hai, lyric text kabhi nahi. Manual `asrlang` chuna ho toh wahi jeetega. Pakka na ho toh hint null — galat language force nahi.
- `independent-asr.js`: Groq `language` field + prompt me language name, Gemini instruction me language name; result me `languageHint` record, status line me dikhta hai.
- Keys preserve (`lcv_api_keys_v1` read-only), forced alignment abhi bhi nahi — UNVERIFIED cap 89, fake VERIFIED nahi.

## v112 — ASR match improvement, regional scripts (local, publish baaki)
- KALYANI match 32% ka diagnosis: (1) heard Malayalam/Tamil/Telugu/Kannada/Bengali script me aaye toh `norm()` strip kar deta tha — heard canon tokens gir jaate the (synthetic Malayalam-script case v111 me 0%, heard canon 0). Ab generic Indic offset transliteration (Bengali/Gurmukhi/Gujarati/Odia/Tamil/Telugu/Kannada/Malayalam, chillu/virama/matra/anusvara) — wahi synthetic case ab 100%. (2) Roman spelling variants edit-distance-1 se bahar the — phonetic key (zh/l, sh/s, ch/j, aspirate th/t, voicing g/k d/t b/p, nasal ending nahin/nahi + pranayam/pranayan, vowel length) len guard ke saath; hai/ho/hi, dil/dal, man/manassil galat match nahi. (3) Joined/split words (enmanassil, thiri ke) LCS me match nahi hote the — split/merge sequence alignment sakht join-equality ke saath; repeated chorus ek heard chorus se inflate nahi hota (coverage ~aadha sach me report).
- Denominator sach me: `matchRatio=matched/min(lyric,heard)` ke saath `coverage=matchedLyric/lyric`, `precision=matchedHeard/heard`, `denominator` evidence + diagnostics me. Unsupported script tokens dropped-count diagnostics me.
- Groq/Gemini prompt hint ab regional languages bhi Roman letters me (lyrics prompt me kabhi nahi, independence safe). Frontend clutter nahi, selected song auto-change nahi, keys preserve.
- Forced alignment abhi bhi nahi — status UNVERIFIED cap 89, fake VERIFIED/92+ nahi. Live/heard sync unverified, publish baaki.

## v111 — ASR match 0% debug fix (local, publish baaki)
- Live Tum Hi Ho clip 3:23–4:03 match 0%: teen kaaran fix — (1) Groq Hindi aksar Urdu script deta hai, `norm()` use strip karke heard tokens khaali kar deta tha; ab Urdu→Roman transliteration + fold (iy/i, ai/e-a). (2) Lyric/heard words absolute song-time me hon toh clipStart ghata kar relative — pehle clip filter me gir jaate the. (3) Stale even-timing judgeWords par attempt lock ho jaata tha; ab words fingerprint attempt key me, segment badle toh dobara check.
- Diagnostics: status me heard canon/raw count, script, heard sample (8 words), 0% reason (instrumental/script/wrong-segment). Evidence `asr.diagnostics` me dropped-outside-clip counts + absolute-time correction flags.
- Keys preserve, forced alignment abhi bhi nahi — UNVERIFIED cap 89, fake VERIFIED nahi.

## v110 — Independent ASR match evidence fix (local, publish baaki)
- Live Kesariya bug: lyrics Roman Hindi, Groq/Gemini ASR Devanagari — exact token match 0, evidence null ("words mile par match evidence nahi bana").
- `music-sync.js`: Devanagari→Roman transliteration (nukta/virama/matra/anusvara), spelling fold (aa/a, ee/i, oo/u, ph/f, q/k, v/w, doubled), fuzzy token equality, snake_case/multi-word flatten, clip ke bahar ke lyric words filter. Zero-match par bhi honest evidence (match 0%), null sirf empty tokens par.
- `independent-asr.js`: Groq prompt + Gemini instruction me sirf script hint (Hindi/Urdu Roman letters) — lyrics prompt me kabhi nahi, independence safe. App status me provider + heard word count.
- Keys preserve, forced alignment abhi bhi nahi — status UNVERIFIED cap 89 hi rahega jab tak woh na ho, fake VERIFIED nahi.

## v109 — Independent ASR free provider adapter (local, publish baaki)
- Naya `independent-asr.js`: saved Groq key par dedicated Whisper transcription (`whisper-large-v3-turbo`, verbose_json + word timestamps), saved Gemini key par multimodal audio transcription (text evidence, word timestamps ka daava nahi), OpenRouter dedicated ASR adapter nahi — honest blocked, chat model ko ASR nahi mana.
- Keys browser localStorage se read-only (adapter storage chhuta hi nahi, delete kabhi nahi); key sirf usi provider ko, result/error me redact. Key nahi toh `blocked-no-key`, fake result nahi. Mock transport hamesha `mock:true` labelled — independent evidence count nahi hota.
- App: project ready hote hi clip (≤120s) saved-key provider se check, clip/lyrics badle toh stale evidence reject, Judge ko independent evidence; forced alignment abhi bhi nahi isliye status UNVERIFIED cap 89 hi rahega jab tak woh na ho.

## v108 — Whisper ASR evidence wiring (local, publish baaki)
- `music-sync.js buildAsrEvidence`: Whisper chain ke sune words vs lyrics LCS match/coverage + anchor timing delta. Evidence asal hai par `independent:false` — dusra ASR provider nahi. Lyrics khud Whisper se bane hon toh self-check flag.
- Alignment `approximate-asr-anchor-alignment` label ke saath, `performed:false` — forced alignment ka daava nahi; approximate ko performed bolne par bhi validation block.
- App: Whisper success par evidence clip-guarded store, Judge/recovery ko jaata hai; clip badle/clear ho toh evidence null. Status ab bhi UNVERIFIED cap 89 jab tak independent ASR + asal forced alignment na ho. Keys preserve.

## v107 — UI/mobile + trending freshness + emoji/effects + lazy perf (local, publish baaki)
- Trending freshness honest: live chart (fetch umar ke saath) / Cache fresh-stale (umar+sources) / static fallback (live trending nahi) / returning trend. Live source khaali aaye toh "Live refresh" nahi bolega, empty cache bhi nahi hoga.
- Mobile/responsive: 640px/380px par overflow band, touch target 44px, preview/judge poora width, reduced-motion respect. Desktop/default waisa hi.
- Emoji/effects reliability: NaN index/energy, unknown mood, invalid filter, NaN canvas size/time par crash nahi, bubble Off default preserve.
- Performance lazy: agents/cipher/whisper/bg/architecture SW precache se bahar (idle load par runtime-cache), offscreen card content-visibility (preview/rating kabhi lazy-hide nahi).
- Saved keys/features preserve. Mobile asal device + live v107 unverified.

## v106 — Phase 2+ backend CRUD/auth + recovery/confidence + final validation (local, publish baaki)
- Backend: `GET /api/public-config` (sirf publishable anon key + URL, service/encryption secret kabhi nahi), lyrics cross-user project guard 403, HS256 JWT alg/iss/aud check.
- Frontend `backend-client.js`: Supabase email magic-link sign-in (Advanced only), session sessionStorage me, CRUD projects/lyrics/presets/settings/history/usage/cipher, unauth write local queue (dedupe) + sign-in ke baad sync, read unauth honest fail. Saved keys kabhi touch nahi.
- Naya `recovery.js`: segment confidence HIGH/MEDIUM/LOW/UNRESOLVED evidence-based, bounded recovery (default 2 attempts), correction sirf strong evidence par, original history me preserve.
- Naya `final-validate.js`: final rendered file validation (duration/audio/subtitle coverage/overlap/clipping/instrumental/stale signature), final inspect nahi = NOT_APPROVED. Judge post-export approval ke liye finalValidation + unresolved segment gate.
- Honest: live backend par `/api/public-config` abhi 404 hai (backend deploy update baaki) — magic-link/CRUD live tabhi chalega jab backend redeploy hoga. Independent ASR/forced alignment/fingerprint provider abhi bhi blocked, lyrics UNVERIFIED hi rahega.

## v105 — Phase 1 P0 verification repair (local, publish baaki)
- False VERIFIED band: lyrics VERIFIED sirf identity + audio windows + independent ASR match + forced alignment evidence par. Evidence missing = UNVERIFIED, overall cap 89 (92+ APPROVED nahi milega jab tak Phase 2 evidence wired nahi).
- Timing attribution sach: per-word timingMethod (line-timestamp-interpolated / asr-timestamp / interpolated-estimate / manual), syncedTiming hone se infer nahi.
- Quality Judge fail-closed: Judge missing/timeout/error, validation missing, final MP4 parse/probe adhoora = NOT APPROVED, download/share block. Bypass sirf final-file non-critical report par, NOT QUALITY APPROVED label ke saath.
- Advanced Audio Engine: capability matrix + local PCM/spectral/chroma analysis + provider adapters honest blocked (fingerprint/separation/independent ASR/alignment fake nahi), Advanced me ek line.
- Phase 0 audit: V105_AUDIT.md (P0-P4 inventory). Saved keys, bubble Off, desktop default preserve.

## v104 — Backend live integration (Advanced status only)
- Backend live hai: https://love-in-code-backend.vercel.app (Vercel) + Supabase, `/health/ready` = `{"ok":true,"store":"supabase"}`.
- Naya `backend-client.js`: Advanced kholne par hi health check (6s timeout, 60s memory cache, app gate — hidden ho toh network nahi), status Advanced > Update me ek line + "Backend check" recheck button. Main frontend par koi naya button/tab/option nahi, simple waise hi.
- Backend band/jawab na de toh honest status dikhega aur studio local waise hi chalega.
- Client localStorage ko haath nahi lagata: saved keys (`lcv_api_keys_v1`) aur purane storage naam (`lcv_last_session_v103` aadi) bilkul preserve, koi secret frontend me nahi.
- Bubble Off default, desktop 16:9 default, baaki sab preserve.

## v103 — Gaana auto-change band + audio multi-source + editor grade/crop/transition + CIPHER logs
- Open par gaana apne aap change/load nahi hoga: v102 recent auto-load hata. Last selected gaana exactly restore hota hai (naam/lyrics/clip/look, `lcv_last_session_v103`) bina audio fetch ke; session na ho toh khaali. Recent sirf chip click par.
- Audio diagnosis (asal check 2026-12-19): yt.chocolatemoo53 API 403, Piped streams par YouTube bot-block (LOGIN_REQUIRED), kuch instances band. Fix: kai Invidious (dynamic discovery api.invidious.io, sirf api+cors) + kai Piped instances parallel, source health yaad (`lcv_audio_source_health_v103`), fail source naam ke saath message, ek video fail ho toh usi gaane ka dusra official/topic version auto try. iTunes preview full audio ki jagah nahi liya (30s preview ka segment alag hota, lyrics mismatch hota).
- Play audio ka wait karega (button par "Audio la raha hu…"), bina awaaz preview nahi; audio aate hi Judge rating auto.
- Editor: brightness/contrast/saturation, crop zoom + position, transition none/fade/slide/zoom + time — preview + export dono me, undo/redo me shaamil, grade badle toh purani rating stale.
- Auto-edit presets ek tap: Auto (mood se) / Romantic / Sad / Attitude / Lo-fi / Cinematic — grade+transition+fade, gaana/lyrics/clip nahi badlega.
- CIPHER execution logs: har agent task queue/start/complete/fail asal record (redacted, 80 ring, localStorage), Advanced CIPHER panel me dikhta hai. Fake activity nahi.
- Saved keys (`lcv_api_keys_v1`) untouched, bubble Off default, desktop default.

## v99 — r is not defined fix + emoji pack + feature screenshots
- Root: improvement card code galti se `renderJudgePlaceholder(msg)` me tha jahan `r` defined nahi tha; rebuild par throw hokar presets error dikhta tha aur trending/Judge rukta tha. Card ab `renderJudgeReport(r)` me hai, placeholder safe hai. Runtime smoke placeholder+report pass.
- Emoji pack (`emoji-pack.js`): 12 categories (romantic/sad/happy/trending/attitude/fire/gaming/cinematic/devotional/nature/reaction/music), mood/word/energy match, beat intensity, dedupe, lazy cache, repeat avoid. Unicode system emoji — copyrighted pack download nahi; future source licence guard (Twemoji CC-BY/Noto OFL/OpenMoji CC-BY-SA metadata, paid/unknown reject). Bubble emoji default Off hi hai.
- Feature screenshots current UI preview se upgrade (desktop/phone/romantic/sad/attitude/lo-fi), honest preview cards.
- Saved keys/sync/trending/desktop default waise ke waise.

## v98 — Bada preview + patla scrollbar + improvement option + projected preflight
- Preview shrink calc `(100dvh-560px)*16/9` hata: `.phone.desktop`
  width 100% dominant, rating panel visible (right scroll par).
- Right (aur left) scrollbar patla dark 5px `#343949`, screenshot jaisa.
- Below-92 improvement card: weaknesses (category score/max),
  safe auto-fix button (same-song repair, limit 3), original→final.
- Export preflight projected measured: H.264/AAC encoder support,
  audio buffer duration/sampleRate/channels clip-cover, dimensions,
  duration/fps — max 8/10, 2 points final file reserved. Projected
  92+ bhi NOT FULLY VERIFIED, READY/approved sirf final file par.
  Unmeasured check par points nahi, cap 84 waise hi.

- Music Sync right column timeline ke neeche/editor se pehle;
  Judge auto-run project+lyrics+audio ready par (debounce+signature,
  below-92 same-song auto-repair max 3); rating padding left-clip fix.

## v97 — Rating panel clipped fix
- Root: v96 right studio/card `overflow:hidden` + viewport max-height
  se judge panel thin strip me cut hota tha, right scroll bhi nahi tha.
- Judge rating export (make) button ke turant neeche above-fold;
  right column `overflow-y:auto` visible scrollbar, studio-card
  overflow visible, preview viewport-fit, left/right independent scroll.
- Placeholder me bhi Judge re-run button; render par purana score clear.
- Editor box default collapsed taaki rating fold ke andar rahe.


## v94 — Music Sync & Song Verification Engine + Judge hang fix
- `music-sync.js` (`LCVMusicSync`): song identity verification —
  title/artist/track-video ID/version (original/remix/cover/live)/
  language/duration/lyrics-content confidence 0-100. Accept >=70,
  warn 45-69 (warning dikhega), reject <45 (galat gaane ke lyrics
  apply nahi honge, manual verify ka raasta). Same title + alag
  artist = dusra gaana, reject. Original vs remix silent accept nahi.
- Fixed global 0.7s lyric delay hata diya (default offset 0).
  Correction sirf per-track: auto onset offset + Advanced ke
  Music Sync box se manual calibration (−0.5/−0.1/+0.1/+0.5/reset),
  offset sirf usi gaane par (`lcv_sync_offsets_v1`, keys alag safe).
- Wide onset offset estimate ±15s: dusri release ka intro fark
  (11s peeche wala case) bhi pakdega, sirf confident improvement
  par lagega. Ye estimate hai, fake 100% sync claim nahi —
  line-level/word-estimated/estimated timing alag likha hai.
- Stale async guards: gaana badalne par purane lyrics/audio result
  ignore (generation token har lyrics path par). Sync diagnostics
  Advanced me: identity, source, segment, correction, errors.
- Quality Judge re-run hang fix: frame sampling per-frame 1.8s +
  kul 6s deadline, export probe 8s deadline, judge re-entrancy
  guard + 15s overall timeout, khatm hone par PROCESSING stuck nahi.
- Trending history/filter, judge, filters, spelling same.
  Saved API keys waise ke waise.

## v93 — CIPHER Quality Judge Agent
- Download se pehle 100-point final check: lyrics 25, audio 15,
  visual 15, smoothness 15, text 10, transitions 10, export 10.
- Critical failure (silent/no audio stream, corrupt MP4, all black,
  bada duration mismatch) par download block; improvements par
  warning ke saath download; not-ready par user override (critical
  par nahi).
- Report: category scores, problem timestamps, fixes — fix sirf
  approval par apply, original safe. Measured vs subjective alag,
  inspect nahi hua toh pass claim nahi (cap 84).
- Saved API keys waise ke waise.

## v92 — CIPHER V3 consolidation (ek scheduler)
- architecture.js orchestrator hi background timer/queue chalata hai;
  bg-engine/bg-skills sirf producer, manual settings force band.
- LCVCipher.analyseAudioBuffer fix, unified error log (dedupe+count).
- Stale update banner + Auto Improve health refresh fix.
- Strong verification evidence, word-based permission classifier.
- Saved API keys waise ke waise.

## v90 — Architecture + CIPHER CORE V2 backend
- Architecture tree (5 groups, 21 components) backend registry me mapped,
  existing modules reuse, duplicate engine nahi.
- Central task manager: priority/status/verification, approval gate,
  retry+budget limits, app-open idle gate.
- 10 agents mapped; repo vetting, video style recommendations,
  11-step self-improvement pipeline (sandbox compare, approval merge).
- Project memory (structured, local, export/delete), daily intelligence
  report once/day app-open par, recovery snapshot (keys kabhi nahi).
- Chhota status indicator (AI READY/ANALYSING/WAITING/CHECK) + Advanced
  me band panel. Frontend simple, koi naya option nahi.
- Docs: CIPHER_CORE_V2_ARCHITECTURE.md, IMPLEMENTATION.md, SECURITY.md,
  TEST_REPORT.md, CHANGELOG.md.
- v89 lyric delay / only-songs / no-repeat / filters / spelling waise hi.
  Saved API keys waise ke waise.

## v95
- Judge hard deadline 8s + timeout report + canvas-only frame sampling.
- Toast corner, hamesha clear, controls na dhake.
- Premium workspace: bada preview, compact controls, template cards.
- Mini editor: timeline trim/seek, volume/mute/fade, text overlay,
  preview speed/fullscreen, undo/redo.

## v96 — Compact agents + lyrics compress + rating ON + 92+ gate
- Advanced Agents: 13 bade cards ki jagah compact icon buttons
  (Solver/Checker/Research/Coding/Best Editing/Memory/Planner/
  Browser/Design/Data/Voice/Auto Improve/Reel-Social). Click par
  ek hi detail popup (status/kaam/skill/example), dusra click
  update karega. Default bada Best Editing panel band.
- lyrics.txt compress default hai; button click karte hi tabs
  (main.c/love.c/lyrics.txt) + line numbers ke saath khulta hai,
  dobara click band. Editor IDs waise ke waise.
- Quality Judge rating hamesha ON: gaana select se pehle
  placeholder, phir score — timeout/reload/gaana badalne par
  gayab nahi, honest reset hota hai.
- 92+ gate: 92-100 READY FOR EXPORT (95+ Excellent), below 92
  QUALITY REPAIR REQUIRED / NOT FULLY VERIFIED, critical BLOCK.
  Auto-repair max 3 (clipping gain, rebuild, re-export), agent
  assign + repair history, original safe. Bypass sirf user
  marzi se aur label NOT QUALITY APPROVED. Score manipulate nahi.
- Frame sampling asal DOM scaled render se hota hai, isliye
  visual/smoothness/transitions inspect hote hain (pehle canvas
  na hone par not-inspected aata tha).
- Preview sticky pinned, left column apna scroll, right side
  khaali black scroll band. Saved keys waise ke waise.

## v100 — Accurate rating + editing evaluation (local, publish baaki)
- Overall formula: AudioSync20 + Effects15 + Beat15 + Visual15 +
  Emoji10 + Lyrics10 + Transitions10 + Rendering5 = 100.
- Editing Quality (Creativity15 Cuts15 Effects15 Music/Beat15
  Composition10 Color10 Text/Emoji/Animation10 Storytelling5
  Rendering5) aur Audio-Video Sync alag diagnostic ratings;
  overall me dobara add nahi (no double-count).
- Har score measured evidence/deduction reason ke saath; jo inspect
  nahi hua pass nahi, total cap 84. Projected pre-export score READY
  nahi; 92+ READY sirf final MP4 file check ke baad.
- Strengths/weaknesses, previous vs new rating, version/date,
  edit par purani rating stale invalid. Below 92 same-song safe
  auto-repair max 3, original safe.
- Known issues: heard vocal sync browser measure nahi kar sakta;
  creativity/storytelling/visual sundarta subjective proxies par hai;
  beat onset energy proxy hai, asal beat tracker nahi; live v100,
  mobile asal device aur asal export 92+ publish ke baad verify hoga.

## v101 — Asal audio beat tracker (local, publish baaki)
- Root cause: visual beats lyric chunks se bante the aur Judge ka
  0.25s RMS + 1.7x onset threshold compressed gaano par beat miss
  karta tha (live Overall 91.9, beat 7.4/15).
- Naya `detectBeats`: 10ms hop, energy + low-band (4ms sub-block
  mean, kick/bass) + diff-flux novelty, adaptive median/MAD
  threshold, autocorrelation + grid-score tempo (60-200 BPM),
  phase grid. Grid pakka na ho toh strong onsets hi events; soft
  gaane par beat invent nahi hota.
- App: beat track cache (same gaana/segment), project.beats asal
  audio beats — rings/flash/punch/transition unhi par; typing
  burst beat 80ms ke andar aage ho toh wahi se shuru, lyric
  timestamp same, word apni window me pura.
- Judge beat 15 = detector confidence 3 + visual beat events 7 +
  lyric line phase 5, distance-weighted, random-phase baseline
  0.45 calibrated. Evidence me BPM/onsets/confidence/alignment.
- Known: tempo subdivision ambiguity (hat-heavy gaano me BPM
  estimate idhar-udhar ho sakta hai, confidence kam dikhta hai);
  heard vocal sync browser measure nahi karta.

## v102 — Strict validation, fresh trending, normal-open audio (local)
Wrong-song FAILED/hard caps, segment confidence, regional trending cache/refresh, recent audio auto-load, Play retry, Judge auto after audio.

## v114 — Judge evidence wiring
- Per-segment ASR coverage + audio-windows share + alignment anchors counted in lyrics validation; graduated confidence cap (flat 84 ceiling removed); uncertain/unverified segments reduce overall confidence; VERIFIED only with full evidence and >=90% verified segments. Recovery now receives real alignConfidence/audioCoverage. Keys preserved.

## v115 — Mobile/responsive + Judge safe auto-fix (local, publish baaki)
- Mobile: sab controls asal 44px touch target (music-sync/judge/
  transport/toggle/popup/lang/icon — class-specificity se pehle chhote
  reh gaye the), input/textarea 16px (iOS focus-zoom band), range
  thumb 26px + height 44px, timeline trim handle 26px, safe-area
  left/right padding, lambe button text wrap, 9:16 phone preview
  viewport-height fit, landscape-phone compact hero. Desktop layout/
  default bilkul waisa hi (sab sirf chhoti-screen media me).
- Judge auto-fix measured: clipping/quiet problem asal peak/RMS/
  clipRatio measure leke aata hai; gain-down peak ko 0.89 (zyada
  clipping par 0.80) tak, gain-up RMS ~0.06 tak par peak ceiling
  0.89 se upar kabhi nahi — fixed 0.72/1.25 andaza band, dheema
  gaana tez karte-karte clipping nahi banega. Manual approve-fix
  bhi wahi measured factor use karta hai.
- Repair plan priority: critical > major > minor, safe-auto pehle;
  ek action kai problem se aaye toh badi severity jeetegi;
  gain-down+gain-up conflict me ek hi chalega (oscillation band);
  rebuild/refetch ke baad bekaar reexport attempt nahi khaayega.
- Worse-score rollback: fix se score gira toh gain purana wapas,
  bigda fix compound nahi hoga. Phase guard: post-export repair ka
  result pre-export projected score se judge nahi hoga.
- Score/VERIFIED/caps bilkul waise hi — koi inflation nahi.
  Saved API keys waise ke waise.

## v103–v113 — summary (detail TEST_REPORT / git history me)
- v103: song khud change nahi hoga, session exact restore, multi-source
  audio, editor grade/crop/transition, Auto Edit presets, CIPHER logs.
- v104: backend live (Vercel) + frontend health check (Advanced me).
- v105: verification fail-closed — bina independent ASR + alignment
  evidence lyrics UNVERIFIED cap 89, fake VERIFIED band; audio engine
  capability matrix honest (blocked provider = blocked).
- v106: backend CRUD/auth client (magic-link, offline queue), segment
  recovery bounded, final-render validation gate.
- v107: trending freshness honest label, mobile CSS, lazy loading.
- v108–v111: Whisper + independent ASR (Groq/Gemini) evidence,
  Devanagari/Urdu transliteration, diagnostics sample/reason.
- v112: regional (Malayalam/Tamil/Telugu/Kannada/Bengali) script
  transliteration + phonetic match + language hint (lyrics provider
  ko kabhi nahi). Live: Perfect par Groq ASR match 98%.
- v113: Groq word-timestamp alignment evidence (forced alignment ka
  daava nahi); VERIFIED sirf pura evidence par.

## v116 — Backend authenticated CRUD readiness + security (local)
- JWT exp/aud/iss strict, pre-auth IP rate limit, input validation/
  pagination/uuid, provider/status allowlist, duplicate key 409,
  /api/me, refresh-token flow, session-fixation guard, queue
  secret-block + permanent-failure drop, full CRUD client, DB
  hardening migration. Live authenticated CRUD abhi unverified hai.

## v117 — Final QA regression consolidation (local, publish baaki)
- Ek runner: `node tools/run_all_checks.js` — 32/32 suites PASS.
- Obsolete version assertions dynamic (version.json se); purane
  "good" fixtures me ab pura evidence (lyrics VERIFIED + final
  validation + beat events) hai, taaki READY path asal me test ho —
  score inflate nahi kiya, fail-closed caps waise hi hain.
- Asal stale refs fix: `sw.js?v=103` aur `presets.json?v=103` ab
  current version par; static badge v105 ki jagah v117.
- `KNOWN_ISSUES.md` — honest list: heard sync, forced alignment,
  backend live CRUD, mobile device, final MP4 sab unverified likha hai.
- Usage guide v116 tak update (your_files). Keys preserve.

## v118 — Task panel sabse upar (local, publish baaki)
- Screenshot wala Task panel Advanced/Agents ke andar se nikaal kar
  main ke sabse upar (hero se pehle) rakh diya — scroll/Advanced
  khole bina seedha dikhega. Label v105/v117 se v118.
- IDs/wiring waisi hi (tasktext/taskrun/taskcopy/taskout), Chalao/
  Copy/auto-run same; agent example click par panel tak scroll hoga;
  lazy agents load ab task panel touch par bhi trigger hoga.
- Frontend simple: koi naya button/option nahi, keys preserve.

## v119 — Layout order: hero, cards, Task left (local, publish baaki)
- Order Abhishek ke screenshot/correction par: LOVE IN CODE hero,
  phir 6 cards (Lyrics/Music/Video/Audio/Effects/CIPHER), phir Task
  panel unke niche — sirf left column me, full width nahi (layout ke
  pehle column jitna 440px, <=1020px par 380px, mobile par full).
- Cards strip ab index.html ke `#cardslot` (hero aur Task ke beech)
  me insert hota hai, taaki order DOM me pakka rahe. Label v119,
  IDs/wiring waisi hi, koi naya button/option nahi, keys preserve.

## v120 — Impeccable redesign, frontend only (local, publish baaki)
- pbakaus/impeccable skill seekha (repo read-only inspect, Apache-2.0,
  installer/binary/hooks nahi chalaye, paid kuch nahi) aur distilled
  skill `~/workspace/custom-skills/impeccable/SKILL.md` me rakha.
- Operate mode redesign: solid ink editor-desk surface, solid type
  (CODE rose), ek cyan accent. AI-slop hataya: purple-blue gradient,
  gradient text, glass blur, glow halo, grid background, particles,
  3D tilt/magnetic/cursor, eyebrow label, chamakta orb (flat status
  disc, asal CIPHER state waisa hi), gradient buttons/templates.
- Sirf frontend: index.html, studio.css, ui3d.js (version comment),
  app.js/quality-judge.js/sw.js/version.json me sirf version strings.
  **Backend files bilkul nahi chhue** (backend/ + backend-client.js
  checksum se verify).
- Layout order hero -> 6 cards -> Task panel left waisa hi; saare
  IDs/features/saved keys/desktop default/bubble Off preserve.
- Empty-space fix: Task panel left ke right wala bada khaali black
  space khatm — CSS grid se preview/workspace Task ki row se upar
  align, controls Task ke neeche left column me. DOM order same.

## v123 — Master stage 3, backend-first (local, publish baaki)
- Modular split (chhota, safe): pure helpers (localStorage guard,
  fmt/parseTime, withTimeout, normKey/stripTitleNoise/phoneticKey/
  editDist/wordFuzzy/tokenCover) app.js se `app-utils.js`
  (window.LCVUtils) me; app.js sirf alias leta hai, baaki logic
  bilkul same. app.js 6143 -> 6093 lines.
- CI: `.github/workflows/ci.yml` — push/PR par syntax +
  run_all_checks + backend tests, contents:read, koi secret nahi.
- Standards docs: FRONTEND_STANDARDS.md, BACKEND_STANDARDS.md,
  SECURITY_CHECKLIST.md, TESTING_STRATEGY.md.
- Backend files bilkul nahi chhue (checksum verify). Keys/layout/
  features preserve.

## v124 — CI fix (local, publish baaki)
- v117/v123 legacy version assertions dynamic (version.json se).

## v125 — Master backend-first: idempotency + lean queries (local, publish baaki)
- Backend `POST /api/*` par `Idempotency-Key`: same user+path+key+body
  retry par wahi 201 replay (`Idempotency-Replayed: true`), duplicate
  row nahi; same key alag body = 409; invalid key = 400; fail (non-201)
  cache nahi hota, retry allowed. Concurrent duplicate bhi ek row.
  Cache instance-local (10 min/1000 max) — DB constraint ka daava nahi.
- Frontend client: queue opId hi Idempotency-Key; network-fail POST
  queue hota hai, flush par wahi key — response kho jaaye toh bhi
  duplicate project/history/usage row nahi banega.
- Lean list columns: connections list + duplicate-check sirf public
  columns fetch karte hain (`encrypted_key` DB se aata hi nahi,
  fingerprint filter + limit 1, pehle 500 rows scan hote the);
  usage summary sirf kind/tokens. Store column naam allowlist-shape.
- Keys/layout/features/score caps preserve. Backend deploy ke baad
  hi live hoga (Vercel redeploy publish ke saath).
