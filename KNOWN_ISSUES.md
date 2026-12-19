# Love in Code Studio — Known Issues (honest, v127)

Ye list sach hai: jo verify nahi hua, woh "works" nahi likha.
Score/rating kabhi inflate nahi hota — evidence nahi toh cap lagta hai.
v127 live verify hua hai (badge v127, saved keys 4, error 0, backend
health ok) — par neeche wali cheezein abhi bhi baaki/unverified hain.

## Lyrics / sync
- **Heard sync independently verified nahi hai.** Browser gaana sun
  nahi sakta; typing timing synced-lyrics/ASR evidence par hai.
  Asal sun kar confirm sirf user kar sakta hai.
- **VERIFIED sirf pura evidence par:** identity accept + independent
  ASR match ≥85% + alignment coverage ≥90% (ya ≥90% words verified
  segments me) + audio windows ≥80% + verifiedShare ≥90%. Warna
  status **UNVERIFIED, cap 89** — 92+ APPROVED nahi milega, download
  sirf explicit bypass se (NOT QUALITY APPROVED label ke saath).
- Independent ASR asal me chala hai (Groq saved key se): Perfect par
  98% match (v112 live), KALYANI par 32% (v111; v112 regional
  transliteration ke baad asal number dobara confirm baaki), Tum Hi
  Ho par Judge 79 / confidence 60 (v114 live). Regional/Hindi gaano
  par match gaane ke hisaab se kam ho sakta hai. Gemini fallback ka
  asal provider run abhi unverified hai; OpenRouter dedicated ASR
  nahi hai — honest blocked-provider.
- **Forced alignment (MFA/WhisperX) nahi hai.** Groq word-timestamps
  ko `groq-word-timestamp-alignment` label se use karte hain, sakht
  thresholds par hi evidence count hota hai — ye forced alignment
  ka daava nahi hai.
- Fingerprint (ACRCloud/AudD/Chromaprint), vocal separation
  (Demucs), denoise/master providers blocked hain — credentials
  nahi hain. Vocal activity sirf energy proxy hai, vocal detection
  nahi.
- Spelling correction best-effort dictionary hai; naya garbled word
  aa sakta hai. Uncertain word `-------` red underline se dikhta
  hai. Mixed slow/fast gaane me verse thoda fast type ho sakta hai.

## Audio / export
- Audio source kabhi-kabhi down/bot-block hota hai; multi-source
  retry hai, phir bhi kuch gaano ka audio nahi mil sakta. Silent
  video kabhi nahi banta — export ruk kar wajah dikhata hai.
- **Final MP4 ka suna hua sync + lyrics re-verification baaki hai.**
  Ek asal MP4 test hua hai (Kesariya 30s, Judge 89, NOT QUALITY
  APPROVED bypass) — par exported file ke lyrics/audio ka pura
  evidence run aur heard sync abhi bhi unverified hai.
- Export quality/resolution browser encoder par nirbhar hai;
  1080p har device par guarantee nahi. Editor grade/crop/transition
  ka asal MP4 par visual check baaki hai.

## Backend / accounts
- Backend live hai (`/health/ready` ok, root 200), public-config
  sirf publishable anon key deta hai. **Magic-link sign-in +
  authenticated CRUD + Supabase persistence + cross-user RLS
  production me abhi live-verified nahi hai** (code + local tests
  hain, asal email sign-in run baaki hai).
- **Supabase hardening migration live DB par abhi nahi chali**
  (`202612190002_hardening.sql`) — composite FK/unique/checks app
  level par hain, DB level par baaki. Chalane se pehle backup +
  user approval chahiye.
- Direct Supabase/PostgREST access RLS owner policies se backend
  controls (validators, rate limit, idempotency) bypass kar sakta
  hai — direct table privileges revoke karna baaki hai.
- Idempotency cache (v125) instance-local hai (10 min, max 1000):
  serverless multi-instance par duplicate window sirf kam hota hai,
  DB unique constraint ka daava nahi hai. Rate limit bhi
  per-instance hai; per-user storage quota abhi nahi hai.
- Stored-key response se fingerprint v131 me hataya (masked pehchan
  ke liye bacha hai; publish + backend redeploy ke baad live hoga).
  Encryption key rotation abhi nahi
  hai. Audit logging + DB query timeouts baaki hain.
- API keys sirf browser localStorage me hain (`lcv_api_keys_v1`),
  update me delete nahi hoti. Backend encrypted key storage tabhi
  migration hoga jab backend verified ho aur user approve kare.
- Studio apna code khud rewrite/push nahi kar sakta; self-update
  sirf version check + trends config refresh hai.

## UI / device / performance
- **Asal mobile device test baaki hai** — responsive CSS (44px
  touch, safe-area, 9:16 fit, a11y labels/focus v126) local tested
  hai, device par nahi.
- Desktop 16:9 default hai; Phone sirf khud select karne par.
  Bubble emoji default Off hai. Layout: hero → 6 cards → Task
  panel left → workspace.
- Initial payload ~295 KiB gzip / 320 KiB budget (v127 size check
  CI me) — `app.js` abhi bhi sabse badi file hai (~6,100 lines),
  modular split jaari hai. Heavy modules lazy-load abhi poori tarah
  nahi hue.
- SW precache sirf shell hai (v127): bilkul pehli visit par hi
  offline ho jao toh non-shell modules runtime-cache me nahi
  honge; dusri online load ke baad sab cache ho jata hai.
- Trending fresh sources (Apple/iTunes regional, YouTube Music IN)
  cache 6h; source down ho toh honest cache/static label dikhta
  hai, fabricated stats nahi.

## Multi-agent / QA
- **Agent Swarm install nahi hua** — Docker is host par available
  nahi aur host requirements (4 vCPU/8GB) se kam hai. Muse
  subagents hi orchestrator hain (`MULTI_AGENT.md`,
  `agents/team.json` Lead + 9 specialists, file-ownership ke saath;
  shared file par kaam serial hota hai, parallel nahi).
- `agents/dashboard.json` generated real data hai, live dashboard
  nahi — numbers regenerate karne par hi update hote hain.
- Local regression: `node tools/run_all_checks.js` (v127 par 43/43
  suites) + backend tests 22/22. Zyada-tar frontend suites static
  string assertions hain — behaviour/E2E (Playwright) aur lint CI
  me abhi nahi hain, isliye kuch live-only bugs CI se nahi pakde
  ja sakte. Local pass ka matlab live pass nahi; publish ke baad
  browser me badge/keys/error/trending/Judge dobara verify hota hai.
- Agents kuch hisso me mapped hain, sab independent nahi; CIPHER
  execution logs asal hain, par har agent ka real-world verification
  baaki hai.
