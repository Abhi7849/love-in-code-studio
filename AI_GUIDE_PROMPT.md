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

AUDIO-LYRICS SYNC MATCH RECIPE (dusra AI bhi isi order me kare):
Pehle sahi gaana + sahi version pakdo (title+artist+duration), phir exact
lyrics text alag rakho aur timing alag. Synced LRC/captions mile toh wahi
pehle use karo; Whisper sirf timing ke liye, lyrics invent/replace karne
ke liye nahi. LRC dusri release ka ho sakta hai, isliye asal audio ke onset
se ek global offset estimate karo, confident ho tabhi shift lagao. Line ke
andar words syllable/length weight se baanto, instrumental gap me mat
phailao, gaane ki apni pace seekho. Whisper lage toh selected hisse par
chalao, exact+fuzzy+phonetic matching se lyric words ko heard words se
anchor karo, miss hue words sirf anchored neighbours ke beech voice-active
time me baanto, phir onset-snap karo. Selected part ka clip offset hamesha
ghatao (relative time = song time - clipStart), purani/stale timing kabhi
reuse mat karo. Preview ka clock audio clock hi rakho (seek complete ke
baad play, playbackRate=1, heard mediaTime, frame floor — kabhi audio se
aage nahi). Export me har frame exact t=frame/fps par render karo aur
audio wahi clipStart se kaato. Detail neeche section 4A me hai — sync ka
kaam karne se pehle woh pura padho, ek bhi step skip mat karo.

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
| Output | Normally hamesha **Desktop MP4 (16:9)** default; Phone (9:16) sirf user ke select karne par. 480p / 720p / 1080p, exact 30s / 60s / full / custom part, auto-download |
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
   **Layout normally hamesha Desktop (16:9) default rahega** (v70);
   Phone (9:16) sirf user ke khud Phone select karne / saaf bolne par
   aayega — sirf "reel" shabd ya agent/LLM ke plan se phone nahi hoga.
   - C/C++ matlab user ko **sirf indentation** chahiye — `printf("...")`
     wali quoted lines nahi, words pure lyrics se.
7. Preview reel style me chalta hai — lyrics audio ke saath exact type hote
   hain, selected part se hi start hote hain, lyrics box bhi wahi line par
   scroll hota hai.
8. **MP4 banao** → quality check khud hota hai → pass ho toh video banta hai
   aur **khud device me download** ho jata hai.
9. Recent me sirf **top 3 gaane** rehte hain.
   Gaana search ke neeche **🔥 Trending gaana auto select** button hai (v69):
   dabane par hi backend Apple Music India most-played + YouTube trending
   check karke best trending gaana khud select karta hai (remix/cover/live/
   Shorts nahi, synced lyrics upar, Recent top-3 repeat nahi, dobara dabane
   par agla gaana), phir lyrics/link/audio existing auto flow se aata hai.
   Source fail ho toh backup trending gaana select hota hai, dead-end nahi.
   **Duration trending hisse ki lambai, par hamesha 30s+ (v75, end-clamp fix v76):**
   synced lines se hook/chorus block (repeat hone wali lines, halki
   variation bhi) ki asal lambai hi video ki duration hai (30–60s) —
   hook 37s toh video 37s, hook 21s toh aas-paas jod kar 30s pura,
   30s se kam kabhi nahi (gaana khud chhota ho toh pura gaana).
   Repeat na mile toh ghana phrase-section, woh bhi 30s+. Manual
   duration/hissa badalte hi trending auto-duration band — manual jeetega.
   Logic `synced.js` ke `trendingSegment()` me hai, check
   `tools/trending_duration_check.js` se karo.
   **End-clamp rule (v76):** clip gaane ke end se aage jaye toh len
   kabhi kaato mat (`floor(songDur-start)` 30s ko 29s kar deta tha) —
   `SyncedLyrics.clampClip()` se start peeche shift karo, len 30s+ wahi.
   Gaana 29.x s ka ho toh bhi video 30s (aakhir me <1s khamoshi chalegi);
   usse chhota gaana ho toh pura gaana hi max hai.
   Logic `trending.js` me hai; app band ho toh trending check nahi chalega.
   **Mismatch fix (v71):** spam/AI-jukebox generic title ("New Song 2026",
   "Sagar Bairagi - New trend") auto-select kabhi nahi honge, spam-prone
   search source trending me nahi hai (sirf chart sources + backup), aur
   lyrics tabhi lagenge jab naam + artist dono match karein (`sameSong`) —
   dusre gaane ke lyrics is gaane ke audio par nahi chipkenge.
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

## 4️⃣A Audio-Lyrics Sync Match — pura step-by-step (ek bhi step skip mat karo)

> Dusra AI/agent audio-lyrics sync nahi kar pa raha ho toh ye section hi
> uska ilaaj hai. Sync ek trick nahi hai — ye ek pipeline hai. Neeche ke
> steps **isi order me** karo. Koi step skip kiya toh sync phir bigdega.
> Har step par likha hai: kya karna hai, kya hoga, aur galti kya hoti hai.

### Step 0 — Teen cheezein alag-alag rakho (sabse badi galti yahi hoti hai)

1. **Lyrics text** = exact words, exact order (source se, kabhi invent nahi).
2. **Timing** = har word kab bola gaya (`{w, start, end, line}` seconds me).
3. **Audio** = asal gaana jo bajega/export hoga.

- Text aur timing ko ek hi cheez mat samjho. Whisper galat sun sakta hai —
  uska text lyrics nahi banega, sirf uski timing use hogi.
- Saari timing pehle **song time** me rakho (gaane ki shuruaat = 0).
  Clip-relative time baad me banta hai: `relative = songTime - clipStart`.
- **Kya hoga:** text sahi rahega, timing alag se sudhregi, dono ek dusre ko
  kharab nahi karenge.

### Step 1 — Sahi gaana, sahi version pakdo

1. Search result ko title + artist + duration teeno se score karo.
   Exact title partial title se upar (Perfect ≠ Perfect Two).
2. Remix / live / cover / karaoke / sped-up version auto mat lagao —
   unki timing asal gaane se alag hoti hai.
3. Same naam, dusra singer = galat lyrics = sync kabhi match nahi hoga.
   Score kam ho toh woh hit reject karo, agla source try karo.
- **Kya hoga:** lyrics, audio aur timing teeno ek hi version ke honge —
  sync ki neev yahi hai.

### Step 2 — Timing ka source priority order me chuno

Isi order me try karo, pehla jo mile wahi jeetega:

1. **Synced lyrics (LRC timestamps)** — LRCLIB `syncedLyrics`, har line par
   `[mm:ss.xx]` stamp. Ye sabse sahi aur turant hai, model download nahi.
2. **YouTube captions (VTT)** — plain + synced dono banao, rolling duplicate
   lines hatao.
3. **Whisper (ASR)** — sirf tab jab upar kuch na mile, ya plain lyrics ki
   timing nikaalni ho. Whisper = timing only (Step 6).
4. **Tap timing** — user gaane ke saath line tap kare (manual, sabse sahi
   par mehnat wala).
5. **Even/proportional timing** — aakhri fallback, video rukna nahi chahiye
   isliye hai. Ise "sync ho gaya" kabhi mat bolo.
- **Galti:** plain lyrics milte hi barabar baant dena (even timing) aur use
  sync samajhna. Even timing gaane ki speed se match nahi karti.

### Step 3 — Synced LRC ko word timing me badlo (`synced.js`)

1. LRC parse karo: har line `{t, text}` (t = song seconds), time se sort.
2. Lyrics box se overlap check karo (`overlapRatio`): synced text box se
   45% se kam match kare toh box galat gaane ka hai — box ko synced lines
   se restore karo, Whisper par mat giro.
3. **Pace calibration:** gaane ki apni speed usi gaane ki lines se seekho.
   Har line ka gap ÷ syllable-weight (vowel groups + word length) ka
   median lo, 0.09–0.30 s/weight me clamp karo. Fast gaana fast type hoga,
   slow gaana slow — fixed pace dono par galat padta hai.
4. **Sung window:** line ke baad ka poora gap instrumental pause bhi ho
   sakta hai. Lyrics ko poore gap me mat phailao — natural sung time =
   total weight × pace; gap pace ke paas ho toh exact gap, warna sung
   window chhota rakho. Line end agle stamp se 0.05s pehle, max 7s cap.
5. Line ke andar words syllable/length weight ke hisaab se baanto
   (lamba word = zyada time), har word `{w, start, end, line}` banao.
6. Clip ke beech se line kat rahi ho toh sung window ke proportion se
   pehle wale words skip karo — aadhi line clip me sahi jagah se aayegi.
- **Kya hoga:** line-level stamps se word-level timing banegi jo gaane ki
  asal speed par chalegi, pause me lyrics nahi phailenge.

### Step 4 — Global offset correction (dusri release ka LRC)

LRC stamps aksar dusri release ke hote hain; user ka mp3/m4a thoda pehle
ya baad me shuru ho sakta hai. Isliye:

1. Asal audio se **onset envelope** banao (energy ke achanak badhne ki
   jagah — jahan awaaz/beat shuru hoti hai), hop ~0.05s, cache karo.
2. Har sambhav shift (−2.5s se +2.5s, hop step) par score karo: line
   starts par onset strength kitni hai.
3. Shift tabhi accept karo jab best score base (shift 0) se saaf zyada ho
   (kam se kam 1.2× aur ek minimum threshold). Confident na ho toh
   offset = 0 — sahi timing ko kabhi mat bigaado.
4. 0.08s se chhota shift ignore karo (noise hai). Accept hua offset saari
   lines, lyrics-box scroll aur preview — teeno par ek saath lagao.
- **Kya hoga:** poora gaana ek saath sahi jagah par aa jayega; har line ko
  alag-alag hilane ki zaroorat nahi padegi.

### Step 5 — Selected part (clip) ka hisaab sahi rakho

1. User ne hissa chuna hai (`pickedStart`) toh woh hissa **kabhi auto-move
   mat karo** — na best-clip, na mp3 load, na duration change use hilayega.
2. User ne nahi chuna aur synced lines hain toh `bestClipStart`: sabse
   zyada lyric words wala window, line start se 0.3s pehle align (pehla
   word kate nahi). Intro me 3–4 lines par mat atko.
3. Timing hamesha clip-relative banao: `relative = songTime - clipStart`.
   Clip se pehle/baad ke words kaato. Sparse synced (1 line bhi) user ke
   chune hisse me valid hai — reject karke even timing par mat giro,
   warna lyrics gaane ki starting se aa jayenge (ye asal bug tha).
4. Plain (untimed) lyrics par bhi yahi rule: pehle estimate karo kaunsi
   lines chune hisse me padti hain (`wordsEvenClip`), sirf unhi ko time
   do — line 1 se shuru karna galat hai.
5. Lyrics box bhi selected line par scroll karo; chorus repeat ho toh
   sahi occurrence (offset-corrected time se), pehli wali nahi.
6. **Stale timing guard:** lyrics, clip start ya length badle toh purani
   timing invalid hai. Clip key (`file|start|len|lyrics`) se pehchano,
   purana result naye hisse par kabhi mat lagao. Export se pehle timing
   exact chune hisse par fresh rebuild karo.
- **Kya hoga:** jahan se select kiya, lyrics/video wahi se start honge.

### Step 6 — Whisper lage toh aise chalao (timing only)

1. Whisper **selected hisse** par chalao: user se kahan-se-kahan-tak
   option lo, wahi clip audio/lyrics/video ka hoga. Audio na ho toh pehle
   auto-audio lao, phir usi hisse par Whisper.
2. Decode window me halka context pad do (clip edges par ~0.5s tak), par
   30s encoder chunk boundary ke paar pad mat karo.
3. Model chain: tiny + CPU safe default hai (base/GPU gaane par aksar
   `[no words]` deta hai). Words na mile toh fallback chain try karo
   (dusra model/device/tareeka), har attempt ka result check karo.
4. PCM normalize karo. Worker me chalao taaki page responsive rahe aur
   Cancel kaam kare. Audio ko 15s slices me kaato, har slice ke stamps
   me slice offset jodo — offset bhoolna = timing 15s galat.
5. **Hallucination guard:** Whisper gaane par ek invented line loop kar
   sakta hai. Repeat-loop pehchano, woh result phenko, agla attempt lo.
   Lyrics box khaali ho aur Whisper hi lyrics likhe toh bhi guard lagega.
6. Words phir bhi na mile toh dead-end mat do: synced pehle try ho chuka
   hai, ab even timing laga kar video banao aur sach batao ki Tap se aur
   sahi hoga.
- **Kya hoga:** Whisper sirf "kab bola gaya" batayega, "kya bola gaya"
  hamesha asal lyrics se rahega.

### Step 7 — Whisper words ko lyric words se align karo (`lcv-core.js`)

1. Dono taraf normalize karo (lowercase, punctuation hatao, accents fold).
2. Pehle **exact matching blocks** pakdo (lambe same sequence = pakke
   anchor). Anchor words ki timing seedhi Whisper se lo.
3. Blocks ke beech ke gap me **fuzzy matching** (edit distance) chalao:
   similarity ≥ 0.7 aur word ≥ 3 letters ho tabhi match. Order kabhi
   ulta nahi hoga (monotonic alignment — aage ka word peeche nahi jayega).
4. **Phonetic matching** bhi rakho: Roman Hindi/Tamil lyrics vs Whisper ki
   English spelling — ph=f, bh=b, dh=d, th=t, kh=k, v=w, z=j, ee=i, oo=u,
   ai=e, au=o, double letter single, aakhir ka h hatao. Same awaaz,
   alag spelling = match hona chahiye.
5. Match ratio **chune hisse ke words** par ginno, poore gaane par nahi —
   warna mid-song clip ka ratio kam dikhega aur system even timing par
   gir kar lyrics starting se le aayega (ye asal bug tha).
6. Sirf **heard region** rakho: pehle anchored word se aakhri anchored
   word tak (`clipAlignedWords`). Usse pehle ke unmatched words t=0 par
   squeeze mat karo.
- **Kya hoga:** har lyric word ko asal suni hui awaaz ka time milega,
  spelling alag ho tab bhi.

### Step 8 — Miss hue words ko sahi jagah baanto

1. Jo words Whisper ne miss kiye, unhe anchored neighbours ke beech ke
   asal gap me length-weight se baanto (lamba word = zyada time).
2. Sirf peeche anchor hai toh local measured rate (median word duration)
   se aage badho; sirf aage anchor hai toh peeche ki taraf layout karo,
   zaroorat pade toh compress karo. Dono na ho toh shuruaat se rate par.
3. **VAD redistribution:** miss hue words ko instrumental/silent gap me
   mat phailao. Audio energy se voice-active time pehchano (RMS envelope,
   floor/peak threshold) aur words sirf active time me baanto. Flat audio
   (koi VAD signal nahi) ho toh words jaise hain waise rakho.
4. Aakhir me saaf-safai: start ≥ 0, end ≥ start + 0.1, agle word se
   overlap nahi, order monotonic.
- **Kya hoga:** miss hue words bhi wahi aayenge jahan awaaz hai, khaali
  music par lyrics nahi type honge.

### Step 9 — Onset-snap: har word ko asal awaaz ke pal par rakho

1. Whisper/LRC stamps aksar 100–200ms aage-peeche hote hain. Audio se
   high-pass energy onset envelope banao (10ms hop).
2. Har word start ke ±0.16s ke andar sabse mazboot onset dhoondho,
   doori ke hisaab se weight ghatao (Gaussian) taaki door ka beat na
   kheench le.
3. Onset saaf ho (mean + 0.9×sd se upar) tabhi snap karo; saaf onset na
   ho toh asal stamp hi rakho — andha snap timing bigaadta hai.
4. Ye refine **synchronous, preview/export se pehle** karo, background me
   baad me nahi — pehle Play se hi har word asal pal par type hona chahiye.
5. Snap ke baad order phir monotonic karo (har start pichhle se ≥ 0.02s
   aage), end duration asal wali rakho, agle start se aage mat badhao.
- **Kya hoga:** word tabhi type hoga jab awaaz asal me aayegi — na pehle
  pop, na baad me late.

### Step 10 — Typing schedule: char-by-char bhi sync me

1. Har code chunk ko per-character schedule (`ct`) do: structural hissa
   (`i.` / `return` / brackets) chhoti window me compress hokar type ho,
   lyric word **exact audio pal par pura** ho.
2. Characters ko poori phrase par linear mat phailao — har word apni asal
   audio window ke andar type hoga.
3. Structural typing lyric word se overlap nahi karegi; duplicate
   structural word (`i.i`, `return return`) nahi banega.
- **Kya hoga:** typing dekhne me reel jaisi, sunne me exact sync.

### Step 11 — Preview clock = audio clock (alag timer kabhi nahi)

1. Preview ka time `performance.now()` wale alag timer se **mat** chalao —
   woh audio se drift karega. Video ka clock gaane ka clock hi hai.
2. Play se pehle `playbackRate = 1` set karo, `currentTime = clipStart +
   t0` seek karo, **seek complete hone ke baad** hi play/tick shuru karo.
3. Sunaai dene wala time lo: `getOutputTimestamp().mediaTime` mile aur
   `currentTime` se fark 0–0.4s ke andar ho toh wahi use karo (speaker
   latency gin kar deta hai), warna `currentTime`.
4. Frame hamesha floor karo: `frame = floor(t × 30)` — kabhi audio se
   aage ka frame mat dikhao. Buffering par preview bhi rukega, kyunki
   clock audio ka hai.
5. Bina audio ke preview chalana pade toh woh sirf rough hai — use sync
   proof mat samjho.
- **Kya hoga:** jo sunai de raha hai, screen par wahi type ho raha hoga.

### Step 12 — Export me bhi wahi sync (preview = export)

1. Export se pehle fresh rebuild: project duration = chuna length,
   project start = clipStart, audio start = clipStart — teeno match na
   ho toh rebuild karo, purana project export mat karo.
2. Har frame exact `t = frame / fps` par render karo (60s = 1800 frames
   @30fps). Frame time guess/round-up mat karo.
3. Audio wahi clipStart se kaato, exact chuni length ka. Duration
   collapse (60s → 30s/5s) ya 2x speed kabhi nahi.
4. Quality check pass ho tabhi export/preview dikhao: lyrics hain, text
   match, words sequence me, timing-words hain, audio hai, frame blank
   nahi. Fail ho toh khud fix karke recheck (3 baar tak) — atka rehna
   bug hai.
- **Kya hoga:** download hua MP4 bhi preview jaisa hi sync hoga.

### Step 13 — Sync test aise karo (verify-before-done)

1. Kai songs, kai languages chalao: Hindi (Tum Hi Ho, Kesariya),
   Malayalam (Kalyani), Tamil (Kolaveri), Telugu (Butta Bomma),
   English (Perfect — artist ke saath), obscure (The Fool — Velvet
   Frequency), galat spelling ("tum hii ho").
2. Har song me check karo: pehla word sahi pal par aaya? Selected part
   (mid-song, jaise 1:28–1:58) se lyrics wahi se start hue? Chorus
   repeat par sahi occurrence? Instrumental gap me lyrics ruke rahe?
   30s aur 60s dono exact duration? Bina mp3 bhi part selection chala?
3. `node tools/reel_style_1000_check.js` 1000/1000 pass hona chahiye.
4. Jo verify nahi ho paya (asli phone par sun kar check), woh sach
   batao — "sync perfect hai" bina sune mat bolo.

### Sync ki aam galtiyaan (dusra AI yahi karta hai — mat karo)

- ❌ Plain lyrics ko barabar baant kar (even timing) sync bolna
- ❌ Whisper ke sune hue text ko lyrics bana dena (hallucination aa jayegi)
- ❌ LRC ko bina offset check ke asal audio par chipka dena
- ❌ Line ke poore gap (instrumental pause samet) me words phaila dena
- ❌ Fixed typing pace har gaane par lagana (fast/slow dono galat)
- ❌ Clip offset ghataana bhoolna — lyrics starting se aana isi se hota hai
- ❌ Match ratio poore gaane par ginna, chune hisse par nahi
- ❌ Purani (stale) timing naye clip/lyrics par reuse karna
- ❌ Preview ko alag timer se chalana (audio se drift pakka hai)
- ❌ Seek complete se pehle play shuru karna, playbackRate 1 na rakhna
- ❌ Frame round-up karke audio se aage dikhana
- ❌ Slice/chunk offset bhoolna (Whisper timing 15s/30s idhar-udhar)
- ❌ Ek hi song test karke "sync ho gaya" bolna

- 🔊 **v72 audio load:** audio sources parallel race, poori blob download par timeout, 3 fresh-URL attempts; export se pehle `ensureAudioForExport()` — awaaz on ho toh silent MP4 kabhi nahi, audio na aaye toh export ruk kar wajah dikhayega. Quality check audio sirf asal buffer par pass.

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
| `trending.js` | Trending gaana auto-select ki pure logic (parse/score/choose, v69) |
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
- **v73 writing gayab fix:** line tabhi active hogi jab pehla character type ho (blank/gap me purani line focus me), DOF blur/fade halka (opacity floor 0.66), motion-blur cap, autocomplete chhota/1.35s, desktop zoom poori line fit + horizontal pan band, outro zoom/fade halka. Writing kabhi khaali band, blur, crop ya popup se gayab nahi honi chahiye — `tools/writing_visible_check.js` chalao.
- **v74 trending duration:** trending select/task par video hook/chorus block ki asal lambai ka (15–60s), fixed 30s kabhi force mat karo; explicit/manual duration hamesha jeetega. `tools/trending_duration_check.js` chalao.
- **v75 hamesha 30s+:** trending video 30s se kam kabhi nahi — hook lamba toh hook jitna (max 60s), hook chhota toh 30s pura karo. `tools/trending_duration_check.js` chalao.
- **v76 29s end-clamp fix:** end par len kaatna band — `clampClip()` start peeche shift karega, slider step start 0.1/len 0.5 exact, `floor(songDur)` kahin nahi. Video 29s dikhe toh yahi bug wapas aaya hai. `tools/trending_duration_check.js` chalao.
- **v77 lyrics-only + naye styles:** editor ka har visible word exact lyric word hai (printf/return/for/i/you filler band, sirf indentation+symbols), max 3 words/line, HTML language add. Lyrics scoring me duration-match + synced-coverage, confident artist mismatch par relaxed fallback band, synced duplicate/metadata saaf. Naye styles rosewave/oceanrain/neonmass/sunsetlofi (mood-auto backend, manual jeetega), beat rings/aurora/sweep/sparks balanced, bubble default Off.

- **v78 accuracy + trending:** buildSyncedWords gap-trusting sung window (outlier instrumental gap hi natural window), refineWordTimings sirf line-first word onset-snap, estimateOffset confident-only + shift penalty, engine fast-song adaptive camera/pop/band (median line gap <2.1s), attachTypingSchedule snake_case per-word deadlines. Karaoke glow sweep + ghost read-ahead (fx.karaoke), seamless loop ending last 0.6s camera opening framing, edge spectrum fx.edgeBars pure-t, mood gradeTint/grainAmt, auto trend suggestion one-line (trendPick, manual wins, dismiss session). Badge APP_VERSION se set hota hai.

- **v79 accuracy 2 + cancel:** buildSyncedWords pace dense lines (25th percentile ratio) se — gap natural sung se 1.45x+ bada ho toh words natural window me pure, completed line pause me hold; gap natural ke paas ho toh poora gap (slow gaana). Naya gaana select (pickSuggestion/resetClipForNewSong) purana clip reset karega, setLyrics bestClipStart lagayega, loadAudioFile purana start nahi lega. Manual style (S.styleManual, chip/template/variant/Lagao) auto/force se kabhi override nahi; autoMoodLook manual par bhi trend suggestion dikhayega taaki Lagao mile. Download cancel: exportUiBusy pure export (audio wait+render) me Cancel button, AbortController signal exporter har frame/audio chunk/mux se pehle check karta hai, cancel par partial download/result nahi, UI ready state. Badge APP_VERSION='79'.

## Video Editing + Effect-Adding Skill (v78, backend pura)
Ye studio ka built-in editing skill hai — frontend simple, sab backend auto. User sirf gaana chunta hai; mood/beat/section/fast-slow dekh kar sahi effect combo khud lagta hai, self-check ke saath. Koi naya button/tab/writing frontend par nahi aayega.

### Effect registry (engine.js `EFFECT_SKILL` + `effectPlan(fx,ctx)` + `effectSelfCheck`)
| Effect | Flag | Rule |
|---|---|---|
| Karaoke Glow Sweep | `fx.karaoke` (default on) | active word glow left→right sung duration me, ghost read-ahead dim 0.20, writing crisp |
| Edge Spectrum | `fx.edgeBars` (0–1) | panel bottom edge 36 bars, pure function of t (export=preview), height ≤2.6% frame, text ke upar kabhi nahi |
| Seamless Loop Ending | hamesha | aakhri 0.6s camera opening framing par ease, text opacity kabhi kam nahi |
| Beat Rings | `fx.beatRing` | beat par halka gola, writing ke peeche |
| Aurora Light | `fx.aurora` | mood colour blobs + camera parallax, opacity cap |
| Light Leak Sweep | `fx.sweep` | har ~5.5s halki sweep |
| Sparks/Particles | `fx.sparks` count | balanced; bubble emoji isse alag, default **Off**, auto kabhi on nahi |
| Mood Film Grade | `fx.gradeTint` | soft-light mood tint, text contrast bana rahe |
| Film Grain | `fx.grainAmt` ≤0.09 | halka grain, readability cap |
| Beat Flash | hamesha | beat par max 0.13 opacity |
| Camera Push/Pan/Tilt | `cam` preset | fast gaana (median line gap <2.1s) tez camera tau 0.16, slow gaana slow zoom; panel frame se bahar nahi (clamp) |
| Depth Blur | `fx.dofPx/dofFade` | purani lines halki blur, opacity ≥0.66, gayab kabhi nahi |
| Auto Trend Suggestion | app `trendPick` | mood se "ye trend me hai" one-line, one-tap apply, manual choice jeetegi, dismiss ke baad nag nahi |

### Naya effect jodne ke steps (effect-adding skill)
1. `EFFECT_SKILL` me entry daalo (id, name, flag, rule) aur `effectPlan` me on/off logic.
2. Presets me `fx.<flag>` value do (mood ke hisaab se strength; sab par ek jaisa zor nahi).
3. Render sirf deterministic t-based rakho (preview frame = export frame), koi live analyser/random nahi.
4. Writing kabhi dhake nahi: effect text ke peeche/edge par, opacity/height cap registry rule me likho.
5. Sync exact rahe: effect word timing/duration nahi badlega; typing deadline word end ke andar.
6. `effectSelfCheck` me guard jodo agar zyada strength writing bigaad sakti hai.
7. Test: effect on/off plan, fake-DOM render start/mid/end, writing_visible_check, fast-song simulation, 30/60 exact duration — sab pass tabhi publish.
8. Bubble emoji default Off hi rahega; koi auto-effect use on nahi karega. Saved API keys kabhi delete/commit nahi.

## Khud update hote rehna (v78, honest limits)
Static GitHub Pages par jo sach me possible hai, wahi laga hai:
1. **Auto-update check:** app khulte hi `version.json` no-cache check + service worker update; naya version mile toh banner + auto reload (ek baar, loop nahi). SW sirf Cache Storage saaf karta hai — saved API keys/localStorage kabhi delete nahi hote.
2. **Auto trend refresh:** trend suggestion `trends.json` (repo-hosted) se aati hai, cache-bust fetch ke saath. Sirf `trends.json` update karne se sab users ki suggestion badal jayegi, code change nahi chahiye. Fetch fail ho toh built-in mood profiles fallback hain.
3. **Auto-improve (safe bounds):** gaana select hote hi backend mood/trend se best style+effects khud lagata hai, Auto Improve ideas refresh hote hain.
4. **Limit (saaf):** studio apna code khud rewrite/AI-edit karke repo me push nahi kar sakta — uske liye Abhishek ki fresh permission + ek agent chahiye (permission lock). "Khud update" ka matlab upar wale 1–3 hai, isse zyada claim kabhi mat karo.

- **v80 spelling + burst sync:** roman.js `correctRoman` layer toRoman ke andar — Devanagari ya already-Roman Hindi (marker detection) par readable spelling (ee->i, oo->u, internal/final aa->a, retroflex tt/dd/nn/ll/rr simplify, schwa fixes, common-word dictionary + joined-word splits daanyeebaanye->daayein baayein). English wordlist protect, Tamil/Malayalam/Punjabi script par Hindi rules nahi. Split words ka timing buildSyncedWords line window me khud redistribute hota hai. Burst typing: lcv-core buildProject + attachTypingSchedule me lyric word ke chars start se min(0.15s, window/2) me pure — pura word sung time +0.15s ke andar visible, karaoke glow sung window me sweep. Export clock check: render(n/fps) + audio prepareAudio(audioStart=S.start) dono clip-relative t=0 se, koi double offset nahi mila. Badge APP_VERSION='80'.

- **v81 waveform-lyrics segment + simple UI:** synced.js `segmentLines(lines,start,len)` (overlap lines, rebased t, partial edge flags) + `segmentTextRange`; app.js `applyRangeLyrics/scheduleRangeLyrics(180ms)` central path — waveform drag live (pointermove), slider, duration, kahan-se-kahan-tak, song select sab yahi se lyrics segment rebuild karte hain; `highlightSegmentLines` line-numbers/minimap/textarea selection + lyreditinfo me lines count. Manual protection: `S.lyricsManual/lyricsAutoText` — user edit ke baad trySyncedTiming/scheduleAuto/buildProjectFor synced fallback box/text overwrite nahi karte, manual text ka proportional hissa lagta hai. Plain (no synced) par wordsEvenClip proportional segment. Extra UI options hide/collapse (templates/duet/romanize/cover/inclaudio/ID lang hidden; manual lyrics-Whisper/YouTube link/slider-time/timing-methods/line-tap/5-variants details me) — essential flow hi visible, DOM ids sab rakhe taaki JS na toote. Badge APP_VERSION='81'.
- **v82 naya gaana turant saaf + race token:** app.js `songGen/beginNewSong(title)/isCurrentSong(gen)/withTimeout` — trending click aur har pickSuggestion/YouTube-link select par purana buf/peaks/fileName/songDur/lyrics/syncedTiming/clip/project/preview/aud.src turant clear, waveform card naye title + loading dikhata hai (purana waveform kabhi nahi). Har async path (lyrics fetch, autoFillYouTubeLink, autoFetchAudio deadline 60s/trending 30s, loadAudioFile decode, autoGenerateLyrics, ytFetchLyrics) gen check karta hai — stale result discard. Trending: candidates fetch 12s timeout, enrich 15s, candidate audio fail par agla candidate (max 3), sab fail toh saaf error + audioLoading off. raceAudioDownload timeout total budget hai per-batch nahi. Badge APP_VERSION='82'.
- **v83 trending non-song filter:** trending.js `NON_SONG/LONG_TITLE/isNonSong(c)/musicSignal(c)` — title/artist/_ytTitle/_channel/_genre kahin bhi ASMR/massage/horror/scary/satisfying/meditation/podcast/gameplay/vlog/tutorial/livestream/cartoon/nursery-rhyme/compilation/playlist/jukebox/kahani/sleep-music phrase ya title me 1 hour/60+ minutes ho toh scoreCandidate -9999; duration >480s reject, 120-360s bonus, syncedLyrics +42, musicSignal (official audio/video, vevo/topic/records, artist-title format, Apple chart) bonus. parseVideoItems `_channel`, parseAppleRss `_genre` rakhta hai, choose merge me ye fields bachte hain — fallback candidates bhi isi filter se guzarte hain. app.js rankSuggestions non-song -90 (query me wahi shabd ho toh nahi), duration>480 -45; scoreYouTubeHit non-song video -999. 'story/sleep/radio' akela shabd reject nahi (Love Story jaise gaane safe), phrase roop me hai. Badge APP_VERSION='83'.
- **v84 English spelling protection:** roman.js `countMarks/ENGLISH_MARK/ENGLISH_KEEP/isEnglishWord` — double letters (ll/tt/ee/oo) akela Hindi ka saboot nahi; looksHindiRoman ko Hindi markers English se zyada chahiye; correctRoman line-by-line gate (English line untouched, Devanagari source forceHindi); medial ll/nn/rr kabhi strip nahi, sirf initial double + retroflex tt/dd; English suffix/ee-oo-ending/double-pattern words protected. Hindi dictionary correction (daayein baayein/ladki/nahi/kyunki/zindagi) aur mixed line (beautiful/physics) dono sahi. app.js clearTrendingPart + beginNewSong purana 'Trending hissa/select' label saaf karte hain. Badge APP_VERSION='84'.
- **v86 trending no-repeat:** trending.js `normalizeHistory/recordHistory/HISTORY_MAX=30` + choose hard-exclude seen (history+recent+lastKey), top quality window (best-35 score, max 6) me score-weighted random pick (`opts.random` test injection, `opts.preferKey` enrich ke baad pick stable, `opts.rotate=false` pure ranked), pool exhausted par oldest-first rotation, returned candidate par `_trendKey`. app.js `lcv_trending_history_v1` persistent (migration: recent top-3 + lastKey seed), `recordTrendingHistory` attempt par bhi record (audio fail wala bhi), enrich spelling badle toh dono keys record; Apple chart 25->50. Saved keys storage `lcv_api_keys_v1` alag, kabhi delete nahi. Badge APP_VERSION='86'.

- **v87 trending only-songs strict:** trending.js NON_SONG expanded (audiobook/spoken/narration, ambient/nature/rain/thunder/white-brown-pink noise, study/chill/lofi/type/free beat, backing-track/minus-one/no-vocals/acapella, ringtone/notification/alarm/SFX/meme, whatsapp-status/status-video, dialogue/movie-best-comedy-entry scene, trailer/teaser/review/unboxing/walkthrough/gaming/bgm/background-theme music, slowed-reverb/nightcore/8d/sped-up/bass-boosted, lyrics/song status, viral/original/trending/reel audio, fan/audio edit, phonk drift) + genre comedy/spoken/podcast/audiobook/ambient/relaxation/new-age/instrumental/nature/meditation reject. `GENERIC_ARTIST/hasLyrics(c)/isOnlySong(c)`: generic artist/channel, track >12 words, duration <90s ya >480s reject; trending-youtube candidate ko duration + musicSignal>=2 (official/vevo/records/artist-title/artist-in-title-channel/synced) ya lyrics chahiye. scoreCandidate `opts.requireLyrics` par hasLyrics (synced >=4 stamps ya plain >=200 chars/4 lines) bina -9999. app.js: Piped general trending source removed (sirf Apple chart + Invidious type=Music + fallback), enrich top 8, final choose sirf withLyrics par requireLyrics:true, ek bhi na mile toh FALLBACK choose (known gaane) — faltu audio select nahi hoga. v86 history/no-repeat, v85 filters, keys storage unchanged. Badge APP_VERSION='87'.
- **v89 lyric delay (lyrics ~1s aage fix):** Abhishek 2026-12-18 21:23 'ab bhi 1 sec speed hi hai'. Export audit: frames render(n/fps), prepareAudio src.start(0,start), AudioData ts off/48000, mux 1024/48000 — koi 1s audio/frame offset nahi (AAC priming ~0.021s), preview heard-clock sahi; schedule/source hi aage tha. v88 lead +0.3 par bhi ~1s aage => schedule +1.0s shift: lcv-core `LYRIC_LEAD=-0.7`/`LYRIC_DELAY=0.7`, applyLyricLead negative lead support (clamp -2..2), start>=0, monotonic 0.03s, tail end<=clipLen, preview+export same. Banner: checkUpdate sirf remote>APP par banner, latest par hide (stale banner fix). Badge APP_VERSION='89'.
- **v88 lyric lead (exact sync, na late na aage):** lcv-core `LYRIC_LEAD=0.3` conservative + `applyLyricLead(words,clipLen)`; app.js buildProjectFor rel words ko abs/attachTypingSchedule se pehle shift — preview+export same schedule, karaoke shifted. History: lyrics ~1s late lage, full ~1s lead par Abhishek bola 'ab ek sec aage hogaya', isliye lead sirf asal code delays (burst +0.15s, frame 0.033s, AAC priming ~0.02-0.04s) ke barabar rakha: typing sung-0.3s, pura word sung-0.15s visible (±0.2s andar). Clamp start>=0, monotonic 0.03s, end<=clipLen, exact duration. Backend-only constant. Badge APP_VERSION='88'.

- **v90 Architecture + CIPHER CORE V2:** `architecture.js` backend registry (5 groups/21 components, status live/partial honest), central task manager (id/desc/priority/status IDLE..WAITING_FOR_APPROVAL/resources/agent/start/complete/verification, dedupe/cancel/retry2/budget20/cache), permission levels READ-ONLY/SUGGEST/SANDBOX/APPROVAL/APPLY (delete/push/publish/install/keys/destructive/merge/send/pay approval bina auto nahi), 10 agents mapped existing files se, repo vetting checklist, video style recommendations, 11-step self-improvement pipeline + sandboxCompare (merge WAITING_FOR_APPROVAL, static site khud push nahi kar sakti), project memory lcv_project_memory_v1 (8 sections, redact, export/delete panel), daily report once/day app-open par, recovery snapshot whitelist (keys kabhi nahi), resource tier suggestion (manual jeetega), API budget cache-first. UI: #cipherstatus AI READY/ANALYSING/WAITING/CHECK + Advanced collapsed #cipherpanel. Docs: CIPHER_CORE_V2_ARCHITECTURE.md IMPLEMENTATION.md SECURITY.md TEST_REPORT.md CHANGELOG.md. Badge APP_VERSION='90'.
- **v91 premium 3D UI:** `ui3d.js` visual layer only (logic untouched) — hero canvas particles/parallax, 3D logo CSS, CIPHER orb `#cipherorb[data-state]` mapCipherStatus(#cipherstatus text + expbox/result/errorlog) states IDLE/THINKING/RESEARCHING/PROCESSING/TESTING/COMPLETED/ERROR, 6 `.card3d` anchors existing sections (#s2/#s5/#s3/#advancedbox), music viz #wave canvas waveform columns playhead ke aas-paas (barsFromColumns, beat energy orb scale), tilt/magnetic/cursor sirf fine-pointer, scroll reveal, preview hold before/after (#fxoverlay opacity), FPS tier high/low/off particleCount adaptive, reduced-motion/saveData/weak/hidden par band-halka, dispose(). CSS studio.css v91 section, mobile 2-col cards no overflow. Badge APP_VERSION='91'.
- **v92 CIPHER V3 consolidation:** `architecture.js` createOrchestrator = EK background scheduler (15s tick, sirf app open/foreground, hidden band). `bg-engine.js`/`bg-skills.js` sirf producer definitions `window.__lcvBgProducers` me dete hain — apna setInterval/fetch/queue nahi, manual Romanize/fxparticles force band (sirf report). Quality producer asal export `LCVCipher.analyseAudioBuffer` check karta hai (purana `analyse` galat tha). Unified error log `__lcvRecordError`/`recordError` dedupe+count+redact; app logError wahi likhta hai. Update: banner sirf version.json remote>APP_VERSION par, SW updatefound blind banner nahi, periodic check orchestrator producer (5min), app sirf pehla+manual. Auto Improve health signature-guarded refresh (audio/lyrics/timing/errors badle toh report fresh, stale 'audio nahi aaya' band), orchestrator health-refresh producer 15s. Strong verification: verifyResult ko ok:true + non-empty evidence/checks chahiye, warna FAILED/not-run. Permission classifier word/phrase-based (sender/publisher approval nahi, keys-count read-only, expose/delete keys approval). Producer tasks cost 0, budget sirf asal kaam par. Badge APP_VERSION='92'. Remaining 95+ phases: V93 task graph, V94 QA/Bug Hunter, V95 security/API budget, V96 music/lyrics confidence, V97 video/perf, V98 memory/recovery, V99 UI/docs, V100 verification freeze.

## v93 — CIPHER Quality Judge Agent (download se pehle final check)
- `quality-judge.js` (`LCVQualityJudge`): Creative Director + Final
  Export Judge. Score 100 = Lyrics sync 25, Audio 15, Visual 15,
  Smoothness 15, Text 10, Transitions 10, Export integrity 10.
  95–100 Excellent, 85–94 Ready, 70–84 Improvements, <70 Not ready,
  critical technical failure = download BLOCK (score chahe jo ho).
- Pre-export: project schedule/timing source, asal audio buffer
  windows (silence/clipping/interruption/duration), stage frame
  samples (black/frozen/contrast), text rendered/missing/uncertain.
  Post-export: asal MP4 bytes box-parse (ftyp/moov/mdat, vide/soun
  streams, duration, fps, resolution, AV duration match) + video
  element probe/frame samples — download uske baad hi khulta hai.
- Report export area me compact: total, category scores, problems
  exact timestamps ke saath, recommended fixes, final decision.
  Fix sirf suggest hota hai; apply sirf user ke "Approve fix" click
  par (gain kam/zyada, rebuild, re-export — export copy par, original
  safe). Not-ready (non-critical) par user override de sakta hai,
  critical par override nahi. Judge re-run button bhi hai.
- Honesty: jo inspect nahi hua woh pass nahi — category
  not-inspected, aadhe se zyada points nahi, total cap 84. Visual
  sundarta subjective hai, measured contrast/brightness se alag
  likha hai. Heard vocal sync browser measure nahi kar sakta —
  lyrics score timing source + schedule + audio-energy par hai.
- CIPHER architecture task manager me judge evidence record hota
  hai (duplicate manager nahi). Frontend simple, saved keys safe.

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

## v95 note
Judge hard 8s deadline hai; timeout par honest timeout report aayega,
purana score pass claim nahi hoga. Frame sampling canvas-only hai
(snapshot hang band). Mini editor timeline trim asal S.start/S.len
badalta hai; volume/mute/fade/text overlay export me bhi lagta hai;
speed sirf preview ki hai. Design: preview bada, controls compact,
toast corner me. Keys/sync/trending rules waise hi.

## v97 — Rating clipped fix
Judge rating export button ke neeche above-fold, right column overflow-y auto visible scrollbar, card overflow visible, preview viewport-fit, left/right independent scroll, placeholder Judge re-run, score clear. Keys safe.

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

## v99 — r is not defined fix + emoji pack + feature screenshots
- Root: improvement card code galti se `renderJudgePlaceholder(msg)` me tha jahan `r` defined nahi tha; rebuild par throw hokar presets error dikhta tha aur trending/Judge rukta tha. Card ab `renderJudgeReport(r)` me hai, placeholder safe hai. Runtime smoke placeholder+report pass.
- Emoji pack (`emoji-pack.js`): 12 categories (romantic/sad/happy/trending/attitude/fire/gaming/cinematic/devotional/nature/reaction/music), mood/word/energy match, beat intensity, dedupe, lazy cache, repeat avoid. Unicode system emoji — copyrighted pack download nahi; future source licence guard (Twemoji CC-BY/Noto OFL/OpenMoji CC-BY-SA metadata, paid/unknown reject). Bubble emoji default Off hi hai.
- Feature screenshots current UI preview se upgrade (desktop/phone/romantic/sad/attitude/lo-fi), honest preview cards.
- Saved keys/sync/trending/desktop default waise ke waise.

## v98 — Bada preview + improvement option + projected preflight
Preview poori right column width (dominant, shrink calc hata), right patla dark 5px scrollbar, rating panel visible. Rating <92 par improvement option card: kamzoriyan + safe auto-fix button (same gaana, limit 3) + original→final score. Export integrity pre-export projected measured hai (encoder support/audio buffer/dimensions/duration, max 8/10, 2 points final file reserved); projected 92+ bhi READY/quality-approved nahi — final MP4 check ke baad hi 92+ gate pass hoga. Unmeasured par points nahi. Keys safe.
Music Sync right column me timeline ke neeche, editor se pehle hai (IDs same). Judge video/project+lyrics+audio ready hote hi auto chalega (900ms debounce, signature guard, below-92 same-song repair max 3); manual re-run sirf option hai.

## v100 rating engine
Overall weights 20/15/15/15/10/10/10/5 aur editing weights
15/15/15/15/10/10/10/5/5 kabhi score badhane ke liye mat badlo.
Teen ratings (Editing, Audio-Video Sync, Overall) dikhao; diagnostic
ratings overall me dobara add mat karo. Edit par purani rating stale
invalid karo. Below 92 sirf same-song safe repair, max 3, phir re-judge.

## v101 beat tracker
Beats hamesha asal audio se (`LCVQualityJudge.detectBeats`), lyric
chunks se kabhi nahi jab audio ho. Judge beat score ka formula
confidence3+visual7+lyric-phase5 mat badlo score badhane ke liye;
misaligned par kam score sach hai. Typing burst sirf 80ms ke andar
wale beat par snap hota hai, lyric timestamps kabhi beat ke liye
mat kheecho. Soft gaane par beat invent mat karo.

## v102
Lyrics mismatch kabhi 92+ nahi; wrong song FAILED. Trending source+time/cache/refresh. Normal open recent audio, Play retry, Judge reason/auto.

## v103
- Boot par recent/trending gaana auto-load kabhi mat karo. `restoreLastSession()` sirf last selected exact restore karta hai (bina audio fetch); audio sirf Play/user select par, rating audio ke baad auto.
- Audio sources: Invidious multi-host + dynamic discovery (api+cors only), Piped multi-host, health `lcv_audio_source_health_v103`, fail diag user ko dikhao. Ek video fail ho toh usi gaane ka dusra official/topic version try karo; iTunes 30s preview ko full audio mat bano (segment mismatch).
- Editor grade/crop/transition `editorState` + `window.LCVEditorGrade` se preview/export same rakho; auto-edit presets gaana/lyrics/clip nahi badalte.
- CIPHER execution log `lcv_cipher_exec_log_v103` redacted ring buffer hai; sirf asal task activity likho, fake log kabhi nahi.
