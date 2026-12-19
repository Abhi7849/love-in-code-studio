# Love in Code Studio — Known Issues (honest, v117)

Ye list sach hai: jo verify nahi hua, woh "works" nahi likha.
Score/rating kabhi inflate nahi hota — evidence nahi toh cap lagta hai.

## Lyrics / sync
- **Heard sync independently verified nahi hai.** Browser gaana sun
  nahi sakta; typing timing synced-lyrics/ASR evidence par hai.
  Asal sun kar confirm sirf user kar sakta hai.
- **VERIFIED sirf pura evidence par:** identity accept + independent
  ASR match ≥85% + word-timestamp alignment coverage ≥90% + audio
  windows ≥80%. Warna status **UNVERIFIED, cap 89** — 92+ APPROVED
  nahi milega, download sirf explicit bypass se (NOT QUALITY APPROVED).
- Independent ASR asal me chala hai (Groq, Perfect par 98% match
  live v112), par regional gaano par match kam ho sakta hai
  (KALYANI par 32% tha v111; v112 transliteration ke baad asal
  number dobara confirm baaki hai).
- **Forced alignment (MFA/WhisperX) nahi hai.** Groq word-timestamps
  ko `groq-word-timestamp-alignment` label se use karte hain — ye
  forced alignment ka daava nahi hai.
- Fingerprint (ACRCloud/AudD/Chromaprint), vocal separation,
  denoise/master providers blocked hain — credentials nahi hain.
  Vocal activity sirf energy proxy hai, vocal detection nahi.
- Spelling correction best-effort dictionary hai; naya garbled word
  aa sakta hai. Uncertain word `-------` red underline se dikhta hai.

## Audio / export
- Audio source kabhi-kabhi down/bot-block hota hai; multi-source
  retry hai, phir bhi kuch gaano ka audio nahi mil sakta. Silent
  video kabhi nahi banta — export ruk kar wajah dikhata hai.
- **Final MP4 ka suna hua sync + lyrics re-verification baaki hai.**
  Final-file validation code hai (duration/audio/subtitle/clipping),
  par asal exported file par pura evidence run publish ke baad hoga.
- Export quality/resolution browser encoder par nirbhar hai;
  1080p har device par guarantee nahi.

## Backend / accounts
- Backend live hai (`/health/ready` ok, root 200), public-config
  sirf publishable anon key deta hai. **Magic-link sign-in +
  authenticated CRUD + Supabase persistence production me abhi
  live-verified nahi hai** (v116 readiness + security fixes local).
- API keys sirf browser localStorage me hain (`lcv_api_keys_v1`),
  update me delete nahi hoti. Backend encrypted key storage tabhi
  migration hoga jab backend verified ho aur user approve kare.
- Studio apna code khud rewrite/push nahi kar sakta; self-update
  sirf version check + trends config refresh hai.

## UI / device
- **Asal mobile device test baaki hai** — responsive CSS (44px
  touch, safe-area, 9:16 fit) local tested hai, device par nahi.
- Desktop 16:9 default hai; Phone sirf khud select karne par.
  Bubble emoji default Off hai.
- Trending fresh sources (Apple/iTunes regional, YouTube Music IN)
  cache 6h; source down ho toh honest cache/static label dikhta hai,
  fabricated stats nahi.

## QA
- Local regression: `node tools/run_all_checks.js` — saari suites
  ek saath. Local pass ka matlab live pass nahi; publish ke baad
  browser me badge/keys/error/trending/Judge dobara verify hota hai.
- Agents kuch hisso me mapped hain, sab independent nahi; CIPHER
  execution logs asal hain, par har agent ka real-world verification
  baaki hai.
