# 🤖 Love in Code Studio — AI Guide + Master Prompt

> **Koi bhi AI (ChatGPT / Claude / Gemini / Muse / koi bhi agent) is file ko
> padh le, toh use pura project, pura task aur saare rules ek baar me samajh
> aa jayenge. Pehle ye file padho, phir kaam shuru karo. Kuch guess mat karo.**

- **Live site / App:** https://abhi7849.github.io/love-in-code-studio/
- **Repo:** https://github.com/Abhi7849/love-in-code-studio
- **Naam:** Love in Code (Studio) — naam kabhi change mat karo.
- **Owner:** Abhishek (beginner developer, B.Tech CSIT student).
  Usse simple, short Hinglish me baat karo. Woh short fragments me bolta hai —
  samjho, full sentence mat maango. Latest instruction hamesha purani ko
  override karti hai.

> ## 🔒 PERMISSION LOCK — SABSE PEHLA RULE (2026-12-17)
>
> **Abhishek ki permission ke bina koi bhi dusra AI / agent / insaan is repo
> ko edit nahi karega.**
>
> - Repo me koi bhi change — code, docs, guide, README, version, settings,
>   branch, commit, push, PR merge, file add/delete/rename — **sirf tab**
>   hoga jab Abhishek usi kaam ke liye saaf permission de.
> - Permission nahi hai toh **sirf padh sakte ho** (read-only): repo dekho,
>   samjho, sawal ka jawab do, plan/suggestion batao — lekin edit mat karo.
> - Purani permission, purana task, "standing permission", Auto Improve ke
>   ideas, ya khud ka achha idea — **ye sab naye edit ki permission nahi hai.**
>   Har naye edit ke liye Abhishek ki fresh, saaf permission chahiye.
> - Permission mile toh sirf **usi kaam** tak edit karo jo bola gaya hai.
>   Usse zyada / alag change karna ho toh pehle dobara permission lo.
> - Permission par doubt ho toh ruk jao aur Abhishek se poochho. Guess karke
>   edit karna galat hai.
> - Ye lock tab tak rahega jab tak Abhishek khud isse hatane ko na bole.
>   Koi AI apne aap is rule ko hata / badal nahi sakta.

---

## 📋 COPY-PASTE MASTER PROMPT (kisi bhi AI ko ye de do)

```text
Tum Love in Code Studio par kaam kar rahe ho.
Live: https://abhi7849.github.io/love-in-code-studio/
Repo: https://github.com/Abhi7849/love-in-code-studio
Pehle repo ki AI_GUIDE_PROMPT.md aur README.md puri padho, phir kaam karo.

Project kya hai: Gaana select karo -> lyrics automatic (original language,
Roman/English letters me, translation NAHI) -> lyrics VS Code editor me
code ki tarah type hote hain, gaane ke audio ke saath exact sync me ->
30s/60s/full exact duration ka vertical MP4 reel download hota hai.
Sab kuch browser me hota hai, static GitHub Pages site hai, koi server nahi.
Ye ek installable PWA app bhi hai (Android + desktop).

SABSE BADE RULES (kabhi todna mat):
0. PERMISSION LOCK: Abhishek ki permission ke bina koi bhi dusra AI/agent/
   insaan is repo ko edit nahi karega — code, docs, guide, README, version,
   settings, branch, commit, push, PR merge, file add/delete/rename, kuch
   bhi nahi. Permission nahi hai toh sirf read-only: padho, samjho, plan/
   suggestion batao. Purani permission / standing permission / Auto Improve
   idea naye edit ki permission nahi hai — har naye edit ke liye Abhishek ki
   fresh saaf permission chahiye, aur sirf usi kaam tak edit hoga jo bola
   gaya. Doubt ho toh ruk kar poochho. Ye lock sirf Abhishek hata sakta hai.
1. Frontend bilkul simple, normal. Saari automation/backend invisible.
   Extra tabs/buttons/options/lambi writings frontend par mat daalo.
2. Style bilkul Logosi love_me_not.py reel jaisa: blue gradient, 3D tilted
   dark-navy editor, huge font, purple focus band, DOF blur, line numbers,
   pink/cyan/purple syntax colours, slow smooth zoom-in/zoom-out + slow-mo
   camera, autocomplete popup, red squiggle + AssertionError pill.
3. Words PURE lyrics se hi aayenge — exact words, exact order. Random/
   invented words, quoted paragraph, printf-wali lines bilkul nahi.
   Lyrics snake_case code me type honge, proper indentation ke saath,
   ek line me pura nahi (max ~3 lyric words per code line).
4. Lyrics + audio + editing text pura match: jab audio aaye tabhi type ho,
   jis speed se gaana aaye usi speed me lyrics/video. Selected part
   (kahan se kahan tak) se hi lyrics start hon, gaane ki starting se nahi.
   Chuna duration exact ho (60s chuna toh 60s hi, 30s ya 2x speed nahi).
5. Bubble emoji default OFF hai. Emoji tabhi aaye jab user On kare ya
   task me bole. "Emoji nahi" bola toh bilkul nahi.
6. Saved API keys kabhi delete mat karo. Keys sirf user ke browser
   localStorage me hain (lcv_api_keys_v1) — repo me kabhi commit nahi,
   chat me kabhi mat maango/dikhao. Ek key full/fail ho toh dusri saved
   key automatically try ho.
7. App open na ho toh kuch na kare — agents/skills/timers/network sab
   band. App open hote hi sab active.
8. Agent sirf suggestions nahi dega — khud edit apply karega (backend
   Edit Director). Quality check pass ho tabhi preview dikhao.
9. Verify-before-done: pehle khud test karo (asli user flow, kai songs,
   kai languages, exact duration/part), fix karo, phir push karo, phir
   live site par check karke batao. Bina test "done/live" kabhi mat bolo.
10. User ki personal details (password, OTP, API key, private data) kabhi
    repo/site/chat me mat daalo, kisi ko mat do.

Kaam ka tareeka: problem reproduce karo -> sabse chhota sahi fix karo ->
node --check + tools/reel_style_1000_check.js chalao -> version bump karo
(index.html ?v=, sw.js, version.json, app.js APP_VERSION, README) ->
GitHub par push -> live site par v-badge, error log clean, saved keys
count aur ek asli gaana test karke confirm karo -> user ko short Hinglish
me report do: kya hua, test proof, live link.
```

---

## 1️⃣ Project ek nazar me

| Cheez | Detail |
|---|---|
| Kaam | Gaane ke lyrics ko code-typing reel video banana |
| Input | Gaana search / YouTube link / mp3-m4a file / lyrics paste / transcript paste |
| Output | Vertical MP4 (9:16 reel), 480p / 720p / 1080p, exact 30s / 60s / full / custom part, auto-download |
| Style | Logosi `love_me_not.py` reel exact (neeche detail) |
| Platform | Static site (GitHub Pages) + installable PWA, phone + desktop |
| Backend | Koi server nahi — sab browser me (canvas, WebAudio, WebCodecs, Whisper WASM) |
| Languages | Lyrics koi bhi language (Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Punjabi, Urdu, English...) — dikhenge Roman/English letters me, **translation nahi**, language wahi rahegi |

## 2️⃣ User ka flow (step by step — aisa hi rehna chahiye)

1. User site/app kholta hai. **Ek hi simple screen** — "Gaana daalo, video ready".
2. **Gaana search** me type karta hai → related songs ki list aati hai
   (YouTube jaisi suggestions, famous ho ya bilkul obscure/low-views wala,
   galat spelling bhi chalegi) → user select karta hai.
   Ya YouTube link paste karta hai, ya mp3/m4a file chunta hai.
3. Select karte hi **sab automatic**: YouTube link khud aa jata hai,
   lyrics khud aa jate hain (Roman letters), audio (m4a) khud aa jata hai.
   "Online lyrics nahi mile" jaisa error message **kabhi nahi** dikhna chahiye.
4. **Lyrics section me hi pura edit hai** (upar alag edit nahi):
   gaana chuno, search, YouTube link, waveform, Length 30s/60s/Pura gaana,
   Start/Length sliders, "Kahan se / Kahan tak", "Ye hissa suno".
   Waveform par chuna hissa drag karke move/resize hota hai, wahi hissa
   auto play hota hai.
5. **Whisper** dabane par option aata hai: kahan se kahan tak whisper karna
   hai. Usi hisse ka audio/lyrics/video kaam karta hai.
6. Look section: programming language (C / C++ / Python / JavaScript / Java,
   default reel wala Python style), Bubble emoji On/Off (default **Off**),
   quality 480p/720p/1080p, duet colour, cover thumbnail.
   - C/C++ matlab user ko **sirf indentation** chahiye — `printf("...")`
     wali quoted lines nahi, words pure lyrics se.
7. Preview reel style me chalta hai — lyrics audio ke saath exact type hote
   hain, selected part se hi start hote hain, lyrics box bhi wahi line par
   scroll hota hai.
8. **MP4 banao** → quality check khud hota hai → pass ho toh video banta hai
   aur **khud device me download** ho jata hai.
9. Recent me sirf **top 3 gaane** rehte hain.
10. Advanced (band box) me: agents, API keys, Auto Improve (🔄 Naye ideas
    refresh button ke saath), error log. Ye sab frontend par clutter nahi
    banega.

**Task box:** user bas likh de — "the fool velvet frequency c language me
no bubble effect" ya "best editing karo 60s" — toh agent khud gaana
dhundh kar, select karke, best part + best effects auto chun kar, edit
apply karke preview chala dega. Sirf suggestions dena **galat** hai.

## 3️⃣ Reel style — exact kaisa dikhna chahiye

Reference reel: Logosi Institute, `love_me_not.py` (Ravyn Lenae — Love Me Not).
User ne bola hai: *"i want effect typing style indentation everything like
this only"* — toh default/auto look hamesha yahi rahega, mood jo bhi ho.

- Blue gradient background, **3D tilted dark-navy editor**, huge font.
- **Purple focus band** current line par, upar-neeche lines par **DOF blur**.
- Line numbers, pink/cyan/purple syntax colours, indent guides.
- Lyrics **quoted paragraph nahi** — exact lyric words snake_case code me:
  `i.dont_need(you)`, `return i.miss(you)`,
  `for all_this_time in thinking:` ke andar zyada indent par
  `strong_enough("to sink in")`, `# oh, no...` comment line,
  red squiggle + `⊘ AssertionError: False` pill, autocomplete popup
  (next exact lyric words).
- **Words pure lyrics se hi** — koi random/invented word nahi, order exact.
  Structural code (brackets, dot, indent) sirf look ke liye hai; lyric word
  kabhi drop/change nahi hoga. Duplicate structural word bhi nahi
  (`i.i`, `return return`, `for for` galat hai).
- **Proper indentation**, ek line me pura nahi — max ~3 lyric words per line,
  lambi line screen se bahar nahi jayegi.
- Typing char-by-char, **exact audio pal par** pura hota hai — pehle pop
  nahi hota, audio se aage nahi bhagta.
- Slow smooth **zoom-in / zoom-out + slow-mo camera** pan. Editor frame se
  bahar kabhi nahi jayega (khaali blue background galat hai).
- Reel clean hai: extra particles/aurora/grain/flash reel look me **band**.
  Bada word-pill popup (Oruthi/Ninte jaisa) **nahi** aayega.
- Bubble emoji sirf tab, jab user On kare — glass bubble, light colour,
  slowly gayab. Default Off.

## 4️⃣ Lyrics / audio / timing — kabhi galat nahi hona chahiye

- **Search:** LRCLIB + iTunes (IN/US) + YouTube results, spelling/phonetic
  variants, Hindi-Roman swaps (hii→hi), Devanagari→Roman, artist+title dono
  order. Obscure/low-views gaane bhi milne chahiye (test: "the fool velvet
  frequency"). Same-naam dusre singer ke lyrics galti se nahi lagenge;
  remix/live/cover version auto nahi lagega.
- **Lyrics chain (automatic):** LRCLIB exact → LRCLIB search/relaxed →
  lyrics.ovh → YouTube captions → audio aate hi Whisper khud.
  Synced (timestamp wale) lyrics hamesha pehle — Whisper sirf timing ke
  liye hai, sahi lyrics ko replace nahi karega, hallucination/repetition
  guard rahega.
- **Roman conversion:** original language wahi, sirf letters English/Roman.
  "kya hua, kya kar rahe ho" jaisa — translation kabhi nahi.
- **Auto audio:** gaana select karte hi m4a audio backend se khud aata hai
  (public instances, CORS-safe proxy URL). Manual mp3 chuna ho toh wohi
  jeetega. Instance down ho toh chup-chaap mp3 fallback — jhootha "audio aa
  gaya" mat bolo.
- **Exact sync:** jab audio aaye tabhi type ho; gaana jis speed se aaye usi
  speed me lyrics/video; preview clock = sunaai dene wali awaaz ka clock;
  frame kabhi audio se aage nahi. Lambe instrumental gap me lyrics phailte
  nahi.
- **Selected part:** user jahan se select kare, lyrics/video wahi se start
  hon — gaane ki starting se nahi. Lyrics box bhi selected line par scroll
  ho (repeated chorus me sahi occurrence).
- **Exact duration:** 30s chuna toh 30s, 60s chuna toh exact 60s
  (1800 frames @30fps), 2x speed kabhi nahi, duration collapse (30s→5s)
  kabhi nahi. Bina mp3 bhi duration selector + part selection kaam kare.
- **Quality check loop:** edit dikhane se pehle khud check — lyrics hain?,
  size/duration sahi?, editing text = lyrics text pura match?, words
  sequence me?, audio?, effects?, frame blank toh nahi? Fail ho toh khud
  fix karke dobara check (3 baar tak). Pass ho tabhi preview/export.
  Quality check me atka rehna (video hi na banna) bug hai — fix karo.

## 5️⃣ Agents, API keys, Auto Improve (sab backend)

- 12+ agents (Solver, Checker/Verify, Research, Coding, Best Editing ⭐,
  Memory, Planner, Browser, Design, Data, Voice, Reel/Social, Auto Improve).
  User task likhe toh sahi agent + saved key **khud** chun kar kaam start
  ho jata hai — agent/key selector frontend par nahi hai.
- **Best Editing = Edit Director:** LLM sirf JSON plan deta hai, page khud
  execute karta hai (gaana search/select, best part, look, quality,
  effects, preview play). LLM suggestions de toh woh dikhaya nahi jata —
  local director ka edit hi final hai. Key na ho tab bhi edit lagega.
  Gaana/export/cover sirf jab user bole. Lyrics hamesha exact source se,
  LLM ke banaye hue kabhi nahi.
- **API keys:** naam + provider (Gemini/OpenAI/Claude/Groq/OpenRouter/
  Hugging Face/Other) ke saath masked store, sirf browser localStorage
  (`lcv_api_keys_v1`). **Update me keys kabhi delete nahi hongi** — storage
  naam mat badlo, `localStorage.removeItem/clear` keys par mat chalao.
  Key sirf usi provider ko jati hai. Repo/chat/screenshot me key kabhi nahi.
  User key chat me paste kar de toh use mat karo — revoke karke nayi key
  sirf site ke secure box me dalne ko bolo.
- **Key fallback:** ek key full (403 limit), galat (401), rate-limit (429),
  server/network fail ya empty jawab → **agli saved key automatically**
  try hogi (dusra provider ya usi provider ki dusri key). Model 404 ho toh
  wahi key par agla current model try hoga. Full key kuch der cooldown me
  peeche jayegi, delete kabhi nahi. Saari fail hon toh saaf summary —
  raw provider link/hash wala error nahi.
- **App gate:** app band/background me ho toh agents, skills, Auto Improve,
  update-check — kuch nahi chalega (koi timer/network nahi). App open hote
  hi sab active. User ka chal raha export hide par force-stop nahi hoga.
- **Auto Improve:** health check (version/errors/audio/lyrics/timing/keys
  count), safe fix khud, ideas queue + 🔄 Refresh (naye ideas, repeat nahi,
  user ke Add kiye ideas kabhi delete nahi). Error log saaf rehna chahiye —
  update/recovery error count nahi hote.
- **Speed:** repeated task cache se turant (search 7 din, YouTube link
  30 din, recent gaana bina search). Cache API keys ko haath nahi lagata.

## 6️⃣ Code map (kaunsi file kya karti hai)

| File | Kaam |
|---|---|
| `index.html` | Page structure, saare controls (Lyrics/Look/Timing/Advanced) |
| `studio.css` | Frontend styling — simple, saaf |
| `app.js` | Main app: search, lyrics chain, audio, part selection, agents UI, Auto Improve, version check (`APP_VERSION`) |
| `lcv-core.js` | Lyrics → code project banana (reel grammar, snake_case, indentation, timing words) |
| `engine.js` | Canvas render: tilted editor, purple band, DOF, typing, zoom/slow-mo, effects (preview = export, deterministic) |
| `exporter.js` + `mp4mux.js` | WebCodecs MP4 export, exact duration, auto-download |
| `roman.js` | Koi bhi script → Roman letters (offline transliteration) |
| `synced.js` | LRCLIB synced timestamps, offset auto-correct, onset snap |
| `transcript.js` | YouTube transcript / SRT / VTT / LRC paste parser |
| `whisper-chain.js` + `asr-worker.js` | In-browser Whisper (tiny/CPU safe) fallback chain |
| `mood.js` | Gaane ke mood se look (backend; auto look ab reel style hi) |
| `agents-api.js` | Provider calls + key fallback (`runWithFallback`) |
| `keystore-fallback.js` / `agenttask-fallback.js` | Keys/task ke safety-net binders |
| `bg-engine.js` / `bg-skills.js` / `cipher-core.js` | Invisible backend: quality, error finder, audio/frame analysis (original kabhi overwrite nahi) |
| `presets.json` | Look presets (Python Reel default) |
| `manifest.json` + `icon*.png/svg` | PWA app (install, naam Love in Code) |
| `sw.js` + `version.json` | Service worker (offline shell, auto-update) + version |
| `tools/reel_style_1000_check.js` | 1000-case reel style check (neeche) |
| `tools/yt_helper.py` | Optional: apne computer par yt-dlp se mp3 |
| `README.md` | Version history + user guide (har update me entry) |
| `AI_GUIDE_PROMPT.md` | Ye file — AI ke liye pura guide + master prompt |

Static site hai: Python/GPU/server wala code browser me nahi chalega.
Heavy repo blindly clone mat karo — browser-feasible equivalent hi lo,
licence check karke. (FFmpeg→WebCodecs, Whisper→transformers.js, aise hi.)

## 7️⃣ Koi bhi change karne ka step-by-step tareeka

0. **🔒 Permission check (sabse pehle):** kya Abhishek ne **isi edit** ke liye
   saaf permission di hai? Nahi di, ya doubt hai — toh yahi ruk jao. Sirf
   read-only kaam karo (padho, samjho, plan batao) aur permission maango.
   Permission hai toh sirf bole gaye kaam tak hi aage badho.
1. **Samjho:** user ki latest baat + ye file + README ka latest version padho.
   Screenshot/task exact waisa hi reproduce karo jaisa user ne bola.
2. **Reproduce karo:** bug pehle khud dekho (local server ya live site).
   Root cause pakdo — symptom par patch mat lagao.
3. **Chhota sahi fix:** minimal edit, pura rewrite nahi. Frontend simple
   rakho, kaam backend me karo. Saved keys/storage naam mat chhedo.
4. **Self-test (verify-before-done):**
   ```bash
   node --check app.js engine.js lcv-core.js   # saare badle JS
   node tools/reel_style_1000_check.js          # 1000/1000 pass hona chahiye
   python3 -m http.server 8000                  # local par asli flow test
   ```
   Asli user flow test karo: gaana search → select → lyrics/link/audio auto
   → part select → preview reel style → exact duration → export/download.
   Kai songs, kai languages test karo (neeche list). 60s wala bhi ek baar.
5. **Version bump (har publish par):** `index.html` ke saare `?v=NN`,
   `sw.js` cache version, `version.json`, `app.js` ka `APP_VERSION`,
   aur `README.md` me upar nayi version entry (short Hinglish).
6. **Publish:** GitHub repo `Abhi7849/love-in-code-studio` main branch par
   push (badli hui files hi). GitHub Pages khud deploy hoga.
7. **Live verify:** https://abhi7849.github.io/love-in-code-studio/ kholo —
   naya v-badge dikhe, error log clean (0), Advanced me saved keys count
   waisa ka waisa, ek asli gaana select karke preview reel jaisa dikhe,
   bubble emoji na aaye (default Off), lyrics selected part se start hon.
   Cache purana page dikhaye toh `?v=NN` laga kar check karo.
8. **Report:** user ko short Hinglish me — kya fix hua, test proof, live
   link. Jo verify nahi ho paya woh sach batao, "done" jhooth mat bolo.

### Test songs (har bade change par inme se kai chalao)

- Hindi: Tum Hi Ho, Kesariya · Malayalam: Kalyani (ARJN)
- Tamil: Kolaveri, Vaathi Coming · Telugu: Samajavaragamana, Butta Bomma
- English: Perfect (Ed Sheeran — artist ke saath), Shape of You
- Kannada: Singara Siriye · Obscure: **The Fool — Velvet Frequency**
- Galat spelling: "tum hii ho", "kesriya", "butta boma"
- Edge cases: lyrics me `i / return / for / assert`, numbers (`24/7`),
  lambe words, 15/30/60/90s, phone (9:16) + desktop (16:9)

## 8️⃣ Kabhi mat karo (hard rules)

- ❌ **🔒 Abhishek ki permission ke bina repo edit karna** — code, docs, guide,
  README, version, settings, branch, commit, push, PR merge, file
  add/delete/rename, kuch bhi nahi. Permission nahi = sirf read-only.
  Purani/standing permission ya Auto Improve idea ko naye edit ki permission
  samajhna bhi galat hai. Permission Lock sirf Abhishek hata sakta hai.
- ❌ Saved API keys delete/change, storage naam badalna, key repo/chat me dalna
- ❌ Frontend par extra tabs/buttons/lambi writings/backend labels dikhana
- ❌ Random/invented lyric words, quoted paragraph, `printf("...")` lines,
  bada word-pill popup, default bubble emoji
- ❌ Lyrics translation karna (language wahi, sirf Roman letters)
- ❌ Selected part ki jagah gaane ki starting se lyrics chalana
- ❌ Duration galat (60s ki jagah 30s, 2x speed, collapse)
- ❌ "Online lyrics nahi mile" / "Ye YouTube link samajh nahi aaya" jaise
  dead-end error dikhana — chain khud chalegi
- ❌ Agent ka sirf suggestions dena — edit khud apply hoga
- ❌ Bina test kiye "done / live / perfect" bolna
- ❌ Naam badalna (Love in Code hi rahega), user ki personal data kahin dalna
- ❌ App band ho tab background me kuch chalana

## 9️⃣ User ko jawab kaise do

- Short, simple Hinglish (jaise woh likhta hai): "Haa buddy, ho gaya ✅"
- Pehle kaam, phir ek chhoti report: kya hua + test proof + live link.
- **🔒 Repo edit ke liye permission lock hai:** Abhishek ki fresh saaf
  permission ke bina repo me koi edit nahi hoga — ye rule kisi bhi purani /
  standing permission se upar hai. Baaki chhote kaam (padhna, samjhna, plan
  batana) bina approval ke karo; sign-in/security, paisa, ya bilkul naya
  bada faisla ho toh bhi poochho.
- Galti ho toh seedha maano, fix karo, dobara test karke batao.
- Goodbye par hamesha words me warm "see ya later" bolo — sirf reaction
  ya chup rehna rude hai.

---

*Ye guide project ke saath update hoti rahegi. Naya bada rule/feature aaye
toh is file me bhi likh do, taaki agla AI bhi ek baar me sab samajh jaye.*
