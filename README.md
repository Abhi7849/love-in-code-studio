> 🤖 **Kisi bhi AI/agent ke liye:** pehle [`AI_GUIDE_PROMPT.md`](AI_GUIDE_PROMPT.md) padho — pura project, step-by-step guide, saare rules aur copy-paste master prompt wahi hai. Ek baar padhne se pura task samajh aa jayega.
>
> 🔒 **PERMISSION LOCK:** Abhishek ki permission ke bina koi bhi dusra AI/agent/insaan is repo ko edit nahi karega — code, docs, guide, README, version, settings, commit, push, kuch bhi nahi. Permission nahi hai toh sirf read-only (padho, samjho, plan batao). Har naye edit ke liye Abhishek ki fresh saaf permission chahiye; ye lock sirf Abhishek hata sakta hai.

## v99 — r is not defined fix + emoji pack + feature screenshots
- Root: improvement card code galti se `renderJudgePlaceholder(msg)` me tha jahan `r` defined nahi tha; rebuild par throw hokar presets error dikhta tha aur trending/Judge rukta tha. Card ab `renderJudgeReport(r)` me hai, placeholder safe hai. Runtime smoke placeholder+report pass.
- Emoji pack (`emoji-pack.js`): 12 categories (romantic/sad/happy/trending/attitude/fire/gaming/cinematic/devotional/nature/reaction/music), mood/word/energy match, beat intensity, dedupe, lazy cache, repeat avoid. Unicode system emoji — copyrighted pack download nahi; future source licence guard (Twemoji CC-BY/Noto OFL/OpenMoji CC-BY-SA metadata, paid/unknown reject). Bubble emoji default Off hi hai.
- Feature screenshots current UI preview se upgrade (desktop/phone/romantic/sad/attitude/lo-fi), honest preview cards.
- Saved keys/sync/trending/desktop default waise ke waise.

## v98
- 🎬 **Preview bada + saaf:** preview ab poori right column width lega (dominant) — v97 wala height-shrink hata, video aache se dikhega.
- ↕️ Right scrollbar patla dark (screenshot jaisa 5px), rating panel poori visible, scroll par milegi — cut nahi hogi.
- 📉 **Rating 92 se neeche = improvement option card:** kamzoriyan list + "Safe auto-fix lagao (same gaana)" button + original → final score. Fix ke baad Judge dobara check karega.
- ⚖️ Export integrity pre-export projected: encoder support + audio buffer + dimensions + duration asal measure karke max 8/10; aakhri 2 points final MP4 file ke. **92+ READY sirf final file check ke baad** — projected score kabhi quality-approved nahi. **Saved API keys waise ke waise**.

- 🎚️ Music Sync right column me timeline ke neeche (editor se pehle); video ready hote hi Quality Judge rating **auto** banegi, manual re-run nahi chahiye.

## v97
- ⚖️ **Rating panel clipped fix:** Quality Judge rating export button ke turant neeche, hamesha poori dikhegi — patli strip me cut nahi hogi.
- ↕️ Right column apna scroll (scrollbar dikhega), left/right dono alag scroll, preview+timeline+rating ek screen me fit.
- 🔁 Judge re-run button rating placeholder me bhi visible/clickable; naya score purane ko saaf karke aayega. **Saved API keys waise ke waise**.

## v92
- 🧩 **CIPHER V3 consolidation:** background ka **ek hi scheduler** (architecture orchestrator) — bg-engine/bg-skills ab sirf task producer hain, apna timer nahi.
- 🙌 **Manual setting jeetegi:** background Romanize/particles force nahi karega, sirf report karega.
- ✅ **Strong verification:** task pass tabhi jab `ok:true` + asal evidence ho — khaali result pass nahi hoga.
- 🛠️ Stale update banner aur Auto Improve purani health report fix; unified error log. **Saved API keys waise ke waise**.

## v91
- 🌌 **Premium 3D futuristic UI:** deep black, electric purple, neon blue, halka pink, glassmorphism — 3D hero logo, floating particles, parallax.
- 🔮 **CIPHER orb:** asal backend status par rang/state badlega (IDLE/THINKING/PROCESSING/COMPLETED/ERROR) — fake activity nahi.
- 🃏 6 tilt cards (Lyrics/Music/Video/Audio/Effects/CIPHER) seedha existing sections par le jate hain, naya tab/option nahi.
- 🎚️ Music viz asal waveform data se; preview dabaye rakho toh bina-filter (before), chhodo toh filter (after).
- 📱 Mobile par halka, reduced-motion respect, slow device par effects khud kam. Logic same, **saved API keys waise ke waise**.

## v90
- 🧠 **Architecture + CIPHER CORE V2 backend:** poora tree (Core/Video/Cipher/Security/Background — 21 components) backend registry me map ho gaya, existing code hi reuse hua, duplicate engine nahi.
- 📋 Central task manager (priority, status, verification), permission levels — delete/push/publish/keys bina approval kabhi auto nahi.
- 🤖 10 agents, repo vetting checklist, video style recommendations, self-improvement pipeline sandbox compare ke saath (merge approval se hi).
- 💾 Project memory (local, export/delete panel se), daily report din me ek baar app khulne par, recovery snapshot.
- Upar chhota **AI READY** status dikhega, baaki sab backend me — frontend same simple, koi naya option nahi. **Saved API keys waise ke waise**.

## v89
- ⏪ **Lyrics 1 second aage wala fix:** lyrics gaane se pehle aa rahe the — ab poora schedule **1 second peeche** kar diya hai (v88 se), taaki word gaate pal par hi dikhe, pehle nahi. Preview aur export dono me ek jaisa, video duration exact wahi.
- ✨ Latest version par purana "Naya version aa gaya hai" banner ab atka nahi rahega.
- Frontend same simple, koi naya option nahi — sab backend me hai. **Saved API keys waise ke waise**.

## v88
- ⏩ **Lyrics sync exact:** lyrics kabhi 1 second late, kabhi 1 second aage lag rahe the — ab schedule sirf **0.3 second** aage hai taaki pura word gaate pal par hi dikhe, na pehle na baad me. Preview aur export dono me ek jaisa lagega, segment ke pehle word 0 se pehle nahi jayega, video duration exact wahi rahegi.
- Frontend same simple, koi naya option nahi — sab backend me hai. **Saved API keys waise ke waise**.

## v87
- 🎵 **Trending = only songs, aur sakht:** faltu audio trending me nahi aayega — spoken/audiobook, ambient/nature/rain sounds, beat-only/lofi beats, dialogue/movie scene, meme/sound effect, WhatsApp status, ringtone, trailer/teaser/review, gaming, slowed+reverb/nightcore/8d/sped-up edit, karaoke/backing track — sab reject.
- 📝 Final trending pick sirf usi gaane ka hoga jiske **lyrics mil gaye**; lyrics na mile toh woh candidate skip, agla gaana. Ek bhi na mile toh known fallback gaana (Alfaaz/Kesariya type), faltu audio kabhi nahi.
- ⏱️ Duration 90 second se 8 minute ke beech hi chalega; general YouTube trending source hataya, sirf music chart sources rahe.
- Frontend same simple, v86 repeat-band aur v85 filters waise hi. **Saved API keys waise ke waise**.

## v86
- 🔥 **Trending repeat band:** trending auto-select ab wahi gaane (Kesariya/Perfect type cycle) baar-baar nahi dega. Last **30 trending gaane** browser me yaad rahenge — page reload ke baad bhi — aur har press par **alag gaana** aayega. Pool ke saare gaane ho jayein toh sabse purana suna gaana pehle ghumega.
- 🎯 Quality wahi: top trending gaano me se hi rotation hoga, ASMR/horror/non-song filter (v83) aur synced-lyrics preference waisa hi.
- Frontend same simple, desktop default same, bubble emoji default **Off**, v85 filters auto mood par. **Saved API keys waise ke waise** — history alag storage me hai.

## v84
- 🔤 **English spelling safe:** English gaano (Rap God, Perfect jaise) ke words ab Hindi Roman correction se kharab nahi honge — `gotta`, `feel`, `all`, `call`, `speed`, `looking`, `keeping`, `well`, `will`, `barefoot`, `looked`, `carry`, `still`, `looks` waise ke waise rahenge. Language pehchan backend me hai: English line untouched, Hindi line correct, mixed line (Kar Gayi Chull type) dono sahi.
- 🇮🇳 Hindi spelling correction waisa hi chalega — `daayein baayein`, `ladki`, `nahi`, `kyunki`, `zindagi`.
- 🏷️ Manual gaana/hissa chunne par purana **"Trending hissa"** label saaf ho jayega, atka nahi rahega.
- Frontend same simple, desktop default same, bubble emoji default **Off**. **Saved API keys waise ke waise**.

## v83
- 🔥 **Trending = sirf asli gaana:** ASMR, massage, horror/scary, satisfying, meditation, podcast, gameplay, vlog, news, cartoon/nursery rhyme, compilation/jukebox aur 1-hour/8-minute se lambi video trending me kabhi select nahi hogi — pehla pick hi gaana hoga, fallback ka wait nahi.
- 🎯 Synced lyrics wale, 2–6 minute ke, official audio/video wale gaane trending me sabse upar rahenge. Search suggestions me bhi non-song neeche jayenge (tum khud wahi search karo toh tumhari marzi).
- Frontend same simple, desktop default same, bubble emoji default **Off**. **Saved API keys waise ke waise**.

## v82
- 🔥 **Trending select = wahi gaana har jagah:** trending ya search se naya gaana select karte hi purana audio/waveform/lyrics/clip/preview **turant saaf** ho jayega aur naye gaane ka naam + "audio aa raha hai" dikhega — purana gaana (jaise Tum Hi Ho ka waveform) naye naam ke neeche kabhi nahi atkege.
- 🛡️ **Race protection:** purane gaane ka late aaya lyrics/link/audio naye gaane ko overwrite nahi karega.
- ⏱️ **Timeout + agla trending:** ek trending gaane ka audio atke/na aaye toh agla trending candidate khud try hoga; sab fail hon toh saaf message milega, purana gaana wapas nahi dikhega.
- Frontend same simple, desktop default same, bubble emoji default **Off**. **Saved API keys waise ke waise**.

## v81
- 🎚️ **Waveform hissa = lyrics hissa:** gaana select karte hi clip ke saath usi hisse ke lyrics khud select honge. Waveform par hissa drag/scroll karoge toh lyrics bhi **usi hisse ke hisaab se live badlenge** — synced lines select + highlight hongi, typing wahi line se shuru hogi, manual Whisper ki zaroorat nahi. Duration/slider/time badalne par bhi yahi hoga.
- ✋ **Manual edit safe:** tumne lyrics khud badle hon toh auto unhe overwrite nahi karega.
- 🧹 **Extra options hataye:** duplicate/manual options (templates, duet, romanize, cover, audio checkbox, timing methods, slider/time, YouTube manual link, Whisper manual) hide ya collapse kar diye — sirf simple flow dikhega: gaana search/trending, waveform, duration, style, language, bubble, quality, preview, MP4/cancel. Advanced me API keys wahi hain.
- Frontend aur simple, desktop default same, bubble emoji default **Off**. **Saved API keys waise ke waise**.

## v80
- 🔤 **Auto spelling correct lyrics:** Roman Hindi spelling khud theek hogi jaise log likhte hain — `daanyeebaanye` → **daayein baayein**, `lakee` → **ladki**, `zindagee` → **zindagi**, `kyoonkee` → **kyunki**, `nahee` → **nahi**, `ttashan` → **tashan**. Joined words khud split honge, English words (beautiful, physics, moon) aur Tamil/Malayalam/Punjabi lyrics kharab nahi honge.
- ⚡ **Video sync burst typing:** ab pura word gaate hi turant dikhega (pehle chars poori window me phailte the, readable word late aata tha — video me lyrics slow lagte the). Karaoke glow uske baad sung time me sweep karega.
- Frontend same simple, desktop default same, bubble emoji default **Off**. **Saved API keys waise ke waise**.

## v79
- ⚡ **Accuracy fix 2 (song speed, lyrics slow):** fast gaane ki line ab pause wale gap me nahi phailegi — asal sung pace gaane ki dense lines se seekh kar words utne hi time me pure honge, phir completed line hold rahegi. Slow gaana slow hi rahega, jaldi khatm nahi hoga.
- 🎵 **Naya gaana, naya hissa:** dusra gaana select karne par purane gaane ka clip (kahan-se-kahan-tak) carry nahi hoga — naye gaane ka best hissa khud lagega, preview blank nahi padega.
- ✋ **Manual style hamesha jeetega:** tum khud jo look/style chuno woh gaana badalne par bhi wahi rahega, auto use override nahi karega. Trend suggestion me **Lagao** button tabhi dikhega jab trend style laga na ho; "lag gaya hai" sirf sach me lagne par.
- ✖ **Download cancel button:** MP4 bante time (audio wait + render dono me) saaf **"Download cancel karo"** button dikhega. Cancel karne par render rukega, aadha download nahi hoga, dobara export kar sakte ho.
- Frontend same simple, desktop default same, bubble emoji default **Off**. **Saved API keys waise ke waise** — storage naam nahi badla.

## v78
- ⚡ **Accuracy fix (song fast, video slow):** synced line ke words ab poore line-gap me phailenge (pehle typing jaldi khatm hokar dead pause aata tha), onset-snap sirf line ke pehle word par (har word drum beat par peeche nahi dhaklega), LRC offset sirf confident ho tabhi lagega, fast gaane par camera/band/typing animation khud tez ho jayegi, snake_case words ke bhi per-word deadline lagenge.
- 🔥 **Karaoke Glow Sweep (trending):** jo word ga raha hai woh glow ke saath left→right chamkega, aane wale words halke dim read-ahead dikhenge. Saath me **seamless loop ending**, neeche **edge spectrum bars**, aur editor khud suggest karega **"ye trend me hai"** (ek tap apply, manual choice jeetegi).
- 🎬 **Richer editing:** mood film grade, light-leak sweep zyada, beat flash, parallax depth, film grain — sab backend auto, frontend same simple, writing kabhi dhakegi nahi. Bubble emoji default **Off**.
- 🏷️ **Badge fix:** upar wala version badge ab hamesha asal version dikhayega (pehle v76 atka tha).
- Frontend same simple, desktop default same. **Saved API keys waise ke waise** — storage naam nahi badla.

## v77
- 🎯 **Lyrics + audio matching accuracy:** lyrics chunne me ab **asal gaane ki duration** bhi match hogi — dusri release/remix/chhota version galat timing deta tha, woh neeche jayega. Synced timestamps gaane ke aadhe se pehle khatam hon toh woh version bhi reject-score hoga, duplicate/metadata synced lines saaf hongi, aur artist pakka pata ho toh dusre singer ke lyrics relaxed fallback se bhi nahi lagenge.
- ✍️ **Word pura lyrics se hi:** editor me dikhne wala har word exact lyric word hai — `printf`/`return`/`for`/`i`/`you` jaisa filler word gaya. Code look sirf **indentation + symbols** (`snake_case`, `.`, `()`, `{}`, `:`, `;`, `#`) se banta hai, max 3 lyric words per line. Programming language me **HTML** bhi add.
- 🎨 **4 naye styles:** 🌹 Rose Wave (romantic), 🌊 Ocean Rain (sad), ⚡ Neon Mass (attitude/energetic), 🌇 Sunset Lo-fi — Style chips + 5-style variants me hain, aur gaane ke mood se backend khud sahi style chunega (tum khud chuno toh tumhari choice jeetegi).
- ✨ **Naye editing effects:** beat par halke **beat rings**, mood style me **aurora light**, light sweep aur balanced sparks — mass par writing kabhi dhakegi nahi. Bubble emoji default **Off** hi hai.
- Frontend same simple, desktop default same, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v76
- 🩹 **29s end-clamp fix:** trending hissa gaane ke end ke paas ho, ya asal audio known duration se thoda chhota ho, toh pehle video **30s se kat kar 29s** ho jata tha. Ab end par **len nahi katega — start peeche shift hoga**, video hamesha **30s+** rahega. Gaana khud 29.x second ka ho toh bhi video 30s ka banega.
- Frontend same simple, desktop default same, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v75
- ⏱️ **Video hamesha 30s+:** trending video ab kabhi 30 second se kam nahi banega. Trending hook **37s ka hai toh video 37s** ka, hook **21s ka hai toh aas-paas ka music/lines jod kar 30s pura** hoga (hook beech me rahega). Zyada-se-zyada 60s. Gaana khud 30s se chhota ho toh pura gaana hi lagega.
- ✋ Manual duration/hissa user khud badle toh wahi jeetega, trending auto band ho jayega.
- Frontend same simple, desktop default same, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v74
- 🔥 **Trending duration hisaab se:** trending gaana select karne par video ab **fixed 30s ka nahi** banega — trending hook/chorus hissa **jitna lamba hai, video utna hi** hoga (jaise hook 21s ka toh 21s, 37s ka toh 37s; kam-se-kam 15s, zyada-se-zyada 60s, line boundary par). Kahan-se-kahan-tak status me dikhega.
- 🎯 Hook pehchan backend me hai: jo lines gaane me baar-baar aati hain (chorus, halki variation ke saath bhi) unka block hi trending hissa hai; repeat na mile toh sabse ghana phrase-section apni asal lambai dega. Synced lyrics na hon toh purana best-clip fallback rahega.
- ✋ **Manual hamesha jeetega:** user khud 30s/60s, kahan-se-kahan-tak, slider ya waveform se hissa badle toh trending auto-duration band ho jayega. Task me "trending" bolne par bhi yahi hoga; explicit duration bole toh wahi lagega.
- Frontend same simple, desktop default same, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v73
- ✍️ **Writing gayab fix:** video me likhi line ab gayab nahi hogi. Gap ke time khaali purple band + akela cursor nahi dikhega — purani likhi line hi focus me rahegi jab tak agli line ka pehla character type na ho; blank line kabhi active nahi hogi.
- 👓 Purani lines ka blur/fade halka kiya — peeche wali writing padhne layak rahegi, glow/motion-blur bhi cap me hai taaki text smear hokar gayab na lage. Autocomplete popup chhota aur kam der ka hai, writing zyada nahi dhakega.
- 🖥️ Desktop mode me poori lambi line frame ke andar fit hogi — writing explorer ke peeche ya right se cut nahi hogi, horizontal pan band hai. End par zoom-out/fade bhi halka hai.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v72
- 🔊 **Audio load fix (retest loop):** gaana select karne par audio ab saare sources se **parallel race** karke aayega — jo pehle pura audio de de wahi lagega, baaki ruk jayenge. Download atak jaye toh timeout se kat kar **fresh URLs ke saath 3 baar khud retry** hoga.
- 🛑 **Silent video kabhi nahi:** "Video me gaane ki awaaz" on hai toh MP4 banane se pehle audio ka wait + retry hoga; audio phir bhi na aaye toh video **rukega aur wajah saaf dikhegi** — bina awaaz wala galat video download nahi hoga. Bina awaaz chahiye toh woh option band kar do.
- 🎯 Quality check me audio tabhi pass hoga jab asal audio aa gaya ho — "aa raha hai" ko ready nahi bolega.
- Frontend same simple, desktop default same, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v71
- 🩹 **Trending audio/lyrics mismatch fix:** trending auto-select ab spam/AI-jukebox uploads ("New Song 2026", "Sagar Bairagi - New trend" jaise generic title) kabhi nahi uthayega, aur spam-prone search source hata diya — trending sirf chart sources (Apple Music most-played + YouTube trending) + backup list se aayega.
- 🎯 **Lyrics sirf sahi gaane ke:** lyrics tabhi lagenge jab gaane ka **naam + artist dono match** karein — dusre gaane ke lyrics is gaane ke audio par nahi chipkenge, audio aur screen ka text match rahega.
- Frontend same simple, desktop mode default same, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v70
- 🖥️ **Desktop mode hamesha default:** site/app khulte hi normally **Desktop VS Code (16:9)** mode rahega — preview, tag aur MP4 export sab desktop size me. **📱 Phone mode sirf tab aayega jab user khud Phone button select kare** (ya task me saaf phone/9:16 bole); sirf "reel" shabd se phone nahi hoga, aur agent/LLM bhi default ko phone nahi karega.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v69
- 🔥 **Trending gaana auto select:** Gaana search ke neeche ek hi button — **🔥 Trending gaana auto select**. Dabate hi backend Apple Music India most-played + YouTube trending check karke aaj ka best trending gaana khud select kar deta hai; lyrics, YouTube link aur audio existing auto flow se khud aa jate hain. Remix/cover/live/Shorts auto nahi lagega, synced lyrics wala gaana upar rahega, Recent top-3 repeat nahi hoga, aur dobara dabane par agla trending gaana milega. Net/source fail ho toh bhi backup trending gaana (Alfaaz — Hamza Malik) select ho jayega — button kabhi dead-end nahi dega.
- Frontend same simple (ek button), sab backend. App band ho toh kuch nahi chalega — trending sirf button dabane par check hota hai. **Saved API keys waise ke waise** — storage naam nahi badla.

## v68
- 🔁 **Reel style 1000-check loop:** backend me naya check skill/tool (`tools/reel_style_1000_check.js`) — 1000 alag song cases (kai languages ke Roman shapes, lambe words, numbers, punctuation, structural words, 15/30/60/90s, phone/desktop sizes) par exact lyric words/order, snake_case typing, indentation, `for`/comment/`AssertionError`/autocomplete, typing overlap, exact duration aur reel look check hota hai. **1000/1000 pass.**
- 🩹 Loop me mile bug fix: structural code ka typing lyric word se overlap ho raha tha (ab chhoti window me compress, exact audio pal par pura), lambi lines huge font me bahar ja rahi thi (ab line khud chhoti hoti hai), `i.i` / `return return` / `for for` duplicate structural word band, number/Unicode words exact preserve (`24/7` → `n24_7`).
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v67
- 🐍 **Logosi reel exact style:** effect, typing, indentation sab `love_me_not.py` reel jaisa hi — blue gradient par 3D tilted dark-navy editor, huge Python code, purple focus band, DOF blur, line numbers, pink/cyan/purple syntax colours.
- ⌨️ Lyrics quoted paragraph nahi: exact words snake_case method calls me type honge — `i.dont_need(you)`, `return i.miss(you)`, `for all_this_time in thinking:` ke andar zyada indent par `strong_enough("to sink in")`, `# oh, no...`, red squiggle + `AssertionError: False` pill aur autocomplete.
- 🎬 Structural code bhi char-by-char type hoga, lyric word exact audio pal par; slow smooth zoom/pan, extra particles/aurora/grain reel look me band. Mood jo bhi ho auto look yahi reel style rahega.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v66
- Quality check atka fix: "the fool velvet frequency c language me no bubble effect" jaisi task se gaana naam khud nikalta hai, gaana/lyrics/audio auto select hota hai.
- Timing-words check project ke asal words se hota hai; lyrics na aaye toh gaana dobara khud select karke chain chalti hai — video rukta nahi.
- Saved API keys waise ke waise, kabhi delete nahi hote.

## v65
- Gemini/Groq model 404 fix: current models (`gemini-flash-latest`, Groq `openai/gpt-oss-120b`), 404 par wahi key par agla model auto try.

## v64
- 🔑 **Ek key full ho toh dusri khud lagegi:** koi API key limit full (403 Key limit exceeded), galat/revoke (401), rate-limit (429) ya server/network se fail ho toh rukna nahi hai — **agli saved key automatically try hogi**, chahe dusra provider ho (Gemini/Groq/OpenRouter...) ya **usi provider ki dusri key**. Jawab ke upar likha bhi aayega ki pehli key full thi, dusri khud lag gayi.
- 🧠 **Full key yaad rahegi:** jo key full mili woh kuch der ke liye peeche chali jayegi taaki har baar wahi pehle try na ho; time pura hone par woh phir pehle try hogi. Key **delete kabhi nahi** hoti — sab keys cooldown me hon toh bhi sab try hongi, bas order badlega.
- 🩹 'Other' provider me saved key bhi ab prefix se pehchan kar fallback me lag jayegi. Saari key fail hon toh saaf summary aayegi (kaunsi key kyun nahi chali) — raw provider link/hash wala bada error nahi dikhega.
- 🚪 **App open na ho toh kuch nahi:** app band/background me ho toh agents, skills, Auto Improve aur update-check **kuch nahi karenge** — koi timer, koi network, koi background kaam nahi. **App open hote hi sab active** ho jayenge, aur band/hidden karte hi ruk jayenge.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v63
- </> **Programming language option:** Look section me **C / C++ / Python / JavaScript / Java** choose karo — default **C program**. Code bilkul programming jaisa lagega: `#include <stdio.h>` aur `int main(void) {` alag lines par, andar **proper indentation (4 spaces)**, har statement apni line par (`printf("hum tere bin\n");`), `return 0;` aur `}` bhi alag line. Python me `def song(you):`, Java me class + main ke andar double indent — sab sahi.
- 📏 **Ek line me pura nahi:** ek code line me max **3 lyric words** — lambi line screen par ghusegi nahi, lyrics exact order me rahenge.
- 🫧 **Bubble emoji toggle:** Look section me **Bubble emoji On/Off** — default **Off (emoji nahi)**. Chahiye toh On kar do, choice yaad rahegi. Task me "bubble on / emoji nahi" bolne par bhi wahi lagega.
- 🐌 **Slow-mo + zoom effect:** camera dheere pan hoga, 10 second me smooth slow zoom-in phir zoom-out, beat par bhi naram slow zoom. Lyrics/audio timing exact wahi rahegi — sirf visual slow-mo hai, gaana slow nahi hoga.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v62
- 🕘 **Recent me sirf top 3 gaane:** search box ke neeche Recent me ab sabse naye **3 gaane** hi rahenge — list lambi nahi hogi. Purani list me 3 se zyada gaane hon toh woh bhi khud top 3 par trim ho jayegi, naya gaana select karne par sabse purana hat jayega.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v61
- 🔄 **Auto Improve me Refresh (Naye ideas) button:** Advanced → Auto Improve me ab **🔄 Naye ideas** button hai. Ideas pasand na aaye toh dabao — dusre update ideas aa jayenge. Har Refresh par pehle na dikhe hue 5 naye ideas aate hain (36 ideas ka pool), pool khatam hone par naya cycle shuru hota hai lekin abhi wale ideas turant repeat nahi hote.
- ✋ Tumhare khud **Add** kiye ideas Refresh me kabhi delete nahi hote — woh queue me sabse upar safe rehte hain.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v60
- 🎬 **480p quality add:** Preview ke upar ab **480p / 720p / 1080p** chips — 480p matlab 480×854 video (desktop par 854×480), file chhota (~1.6 Mbps), data bachega. Choice yaad rahegi, Extra wale select me bhi 480p hai.
- ✨ **Effects auto-best select:** gaana select karte hi mood ke hisaab se sabse achha effect combo khud lag jata hai — mood look (Romantic glow / Sad soft / Attitude mass / Lo-fi chill / Energetic neon / Python Trend) + particles + emoji bubble pops + duet colour (2 singer ho toh). Best Editing task me bhi effects auto-best hi chune jate hain; "480p me best editing karo" ya "chhota file banao" bolne par quality 480p ho jayegi, "effects band" bolne par simple video banega.
- 🎵 **Task se gaana auto-select fix:** pehle search slow hote hi result phenk diya jata tha, gaana select hi nahi hota tha. Ab fast pakka-match pehle, phir pura search — gaana khud select, lyrics/link/audio automatic. Footer bhi sahi: audio aa raha ho toh wahi likha aayega, purana 'mp3 chuno, link se gaana nahi aata' wala galat text gaya.
- 🔍 **Quality check loop:** edit dikhane se pehle khud check hota hai — lyrics, sahi size/duration, editing text = lyrics text pura match, words sequence me, audio, effects, frame blank toh nahi. Fail ho toh khud fix karke dobara dekhta hai (3 baar tak); pass ho tabhi preview/play/export, warna sach bata deta hai, jhootha 'ready' nahi.
- ⚡ **Repeated task speed:** wahi gaana/search/link dobara maango toh seekha hua cache se turant lagega — reload ke baad bhi yaad rahega (search 7 din, YouTube link 30 din, recent gaana bina search select). API keys wala storage alag hai, cache use haath nahi lagata.
- ✋ Tum khud look ya effect badlo toh tumhari choice jeet-ti hai — auto use override nahi karta.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v59
- ⭐ **Best Editing ab khud edit karta hai, suggestions nahi:** pehle agent sirf chat tha — page ke controls ka access nahi tha, isliye "access nahi hai, suggestions deta hu" bolta tha. Ab backend me **Edit Director skill** hai: agent JSON plan deta hai aur page khud execute karta hai — gaana search/select, best part (chorus/energy wala hissa), gaane ke mood wala look, 1080p top quality, particles, preview play. Task box me bas bolo "best editing karo" ya "Tum Hi Ho par romantic reel banao 60s" — edit khud lag jayega.
- 🔑 **Key na ho tab bhi edit lagega:** local director task samajh kar top-quality edit khud laga deta hai; API key ho toh LLM plan aur behtar hota hai. LLM suggestions de ya galat JSON de toh woh dikhaya nahi jata — local edit hi final hai. Gaana/export/cover sirf jab tum bolo, lyrics exact source se hi aate hain (LLM ke banaye nahi).
- 🩹 Saath me ek purana bug fix: gaana naam se search karne par lyrics ke baad link/audio ruk jata tha (galat function ki lines) — ab recent/artwork/duet bhi sahi jagah save hote hain.
- Frontend same simple, sab backend. **Saved API keys waise ke waise** — storage naam nahi badla.

## v58
- 🕘 **Recent songs history:** gaana select karte hi recent me save ho jata hai (cover photo ke saath, 8 gaane tak) — ek tap me wahi gaana dobara, lyrics/link/audio automatic.
- 🖼️ **Cover thumbnail auto:** Preview ke paas **Cover** button — reel ke liye 1080×1920 PNG cover khud ban kar download hoga (video wala frame + gaane ka naam/artist + album cover photo).
- 👆 **Lyrics line tap timing:** Timing section me line list — gaana chalao aur sahi pal par line tap karo, usi line ki timing wahi ho jayegi. Line tap se gaana wahi se chalega bhi, −/+ se 0.1s theek kar sakte ho.
- 🎬 **1080p quality:** Preview ke upar 720p / **1080p** chip — 1080×1920 video, zyada bitrate (~8 Mbps), choice yaad rahegi.
- 👥 **Duet colour:** 2 singer wala gaana (artist me comma/&/feat ya lyrics me Male/Female) khud pehchan kar singer 1 💗 pink, singer 2 💙 cyan lines rang dega; Look section se khud On/Off bhi kar sakte ho.
- Auto Improve queue ke 5 points pure hue, naye ideas queue me aaye. Frontend same simple, **saved API keys waise ke waise**.

## v57
- 🚀 **Auto Improve suggestions check karke update:** purani queue ke ho chuke kaam (beat pop, template gallery, best-30s suggest) hataye, naye useful ideas aaye (recent songs history, cover thumbnail, lyrics line tap-timing, 1080p export, duet colours). Health ab asli state dikhati hai — audio, lyrics lines, timing, look/mood, download ready, saved keys count. Gaane ke mood wala look ab Trend par force nahi hota, aur auto-run chup-chaap chalta hai (toast/setting-change sirf manual Chalao par).
- 🩺 **Error log fix:** har load par 'naya version mila' error log me jaakar hamesha '1 error hai' dikhata tha — update/recovery ab error count nahi hote, same error baar-baar count nahi hota, benign network/abort errors ignore hote hain, aur Saaf dabane par Auto Improve bhi turant saaf dikhata hai. Version mismatch (55 vs 56) bhi theek.
- Frontend same simple, sab backend auto. **Saved API keys waise ke waise** — storage naam nahi badla, keys delete nahi hongi.

## v56
- 🔎 **Obscure / galat-spelling gaane bhi milenge:** kuch gaane LRCLIB par hote hi nahi (jaise 'The Fool' - Velvet Frequency) ya spelling alag likhi jati hai (tum hii ho, kesriya, butta boma, arjit). Ab search backend me spelling/phonetic variants, Hindi/Roman word swaps (hii->hi, pyaar/pyar, aashiqui/ashiqui), artist+title dono order, Devanagari->Roman, aur partial naam try karta hai.
- 🎵 **Suggestions zyada sources se:** LRCLIB (q/track/artist) ke saath iTunes catalog aur YouTube results bhi — gaana list me aa jayega chahe lyrics online na hon. Select karne par lyrics chain khud chalti hai: LRCLIB variants -> lyrics.ovh -> YouTube captions (official lyrics video) -> audio aate hi Whisper. Artist pakka pata ho toh same-naam dusre singer ke lyrics galti se nahi lagenge.
- Frontend same simple, sab backend auto. **Saved API keys waise ke waise** — storage naam nahi badla, keys delete nahi hongi.

## v55
- 📲 **App (PWA) ban gaya:** phone par **App install** button dabao (Chrome/Android) ya iPhone Safari me Share → **Add to Home Screen** — Love in Code Studio home screen par app ki tarah khulega, apna icon (dil + code) ke saath, full-screen, bina browser bar ke.
- 📴 **Offline bhi chalega:** ek baar khulne ke baad app shell (page, styles, scripts, icons) phone me save ho jata hai — net na ho toh bhi app khulega aur mp3 se video banega. Gaana search/lyrics/audio ke liye net chahiye (woh online aata hai).
- 🎵 Naam **Love in Code** hi hai. Sab features aur **saved API keys waise ke waise** — storage naam nahi badla, keys delete nahi hongi.

## v54
- 🎯 Exact sequence: jab audio aaye tabhi type ho. Structural code (def/return/i./quotes) pehle lyric word se 0.28s pehle type ho jata tha — ab woh usi pal aata hai jab word gaaya jata hai, pehla lyric char exact audio pal par, preview clock sunaai dene wali awaaz ka clock hai (speaker latency gin kar), frame kabhi audio se aage nahi. Onset-refine ab turant hota hai (background wait nahi) taaki pehle Play/export se hi har word asal audio onset par type ho, LRC release-offset chhota bhi pakda jata hai, aur typing pace usi gaane ki lines se calibrate hoti hai (fast gaana fast, slow gaana slow).
- ✨ Effects balanced: v53 mass effects aadhe kar diye — aurora/flash/glow halke, spark particles 56→28 aur overlay orbs 42→20, grain/sweep/RGB-split kam, zoom punch naram, colour grade halka. Lyrics ab saaf padhenge, look phir bhi cinematic rahega. Frontend same simple, sab backend auto.

## v53
- 🔥 Mass cinematic editing effects (sab backend auto, frontend same simple): aurora light leaks jo gaane ke saath behte hain, har beat par soft flash + vignette pulse + RGB split, 56 spark/star particles float + twinkle, 42 glowing orbs overlay, film grain, diagonal light sweep, panel/band/cursor glow beat par badhta hai, active line pop transition, zoom punch aur strong (beat + line-start), bubble emoji par expanding ring burst, cinematic fade in/out aur colour grade aur rich. Sab deterministic hai — preview me jo dikhega, export MP4 me bhi wahi aayega.

## v52
- 🎯 Selected part se hi lyrics start: Whisper/Kahan se-kahan tak me hissa (jaise Ab tum hi ho) select karne par lyrics box bhi wahi line par scroll ho jata hai (line 1 par atka nahi rehta, repeated chorus me sahi occurrence), preview ki pehli line bhi selected hisse ki hi hoti hai (static frame 45% mid se nahi, pehli selected lyric line se; Play clip start se). Sparse synced clip (1 line) user ke chune hisse par accept hota hai taaki even/proportion fallback first lines par na le jaye, timing ready hone se pehle bhi preview synced clip words se banta hai, purane hisse ki stale timing naye hisse par nahi lagti, waveform keyboard arrows par bhi rebuild hota hai.

## v51
- 🎵 Song-speed exact sync: gaana jis speed se aayega, lyrics aur video usi speed me aayenge. Typing ab word ki asal sung window me linear chalti hai (62% tez wala hata diya), lambe instrumental gap me lyrics phailte nahi (sung pace se window), lyric chunk kabhi shift nahi hota, preview ka clock sirf audio clock hai (seek ke baad play, playbackRate 1, buffer par video bhi rukega, alag timer nahi bhagega). Export frame time bhi exact audio time par hai.

## v50
- 🎵 Auto audio browser fix: latest_version ke pehle 302 redirect par CORS header nahi tha, isliye browser audio rok deta tha. Ab API se companion proxy URL seedha fetch hota hai (200 + CORS), piped delay hata diya, streaming fallback se Play bhi chalega.

## v49
- 🎵 Gaana select karte hi lyrics + audio (m4a) automatic backend se; manual mp3 chuna ho toh wohi rahega.
- ✍️ Lyrics chain: LRCLIB exact/search/relaxed → lyrics.ovh → YouTube captions → Whisper khud chal jata hai. 'Online lyrics nahi mile' message hata diya.
- 🎙 Whisper click par kahan se kahan tak ka option; usi hisse ka audio/lyrics/video kaam karta hai.

## v46
- Upar wala Step 1 edit pura remove kar diya. Gaana chuno, Gaana search, YouTube link, Lyrics lao, waveform, Length 30s/60s/Pura gaana, Part sliders, Ye hissa suno, Kahan se/Kahan tak — ab sab sirf Lyrics section me hai, ek hi jagah se kaam hoga. Duplicate sync code bhi hata diya.

## v45
- Screenshot wala pura Gaana edit Step 2 Lyrics me daal diya: Gaana chuno, Gaana search (related songs), YouTube link, Lyrics lao, Length 30s/60s/Pura gaana, Part sliders (Start/Length), Ye hissa suno, Kahan se/Kahan tak + Ye hissa lo — sab yahi se kaam karega, Whisper ke paas. Upar Step 1 simple rakha: sirf Gaana chuno + search dikhta hai, baki edit 'Edit' me band hai. Dono jagah ke search/link/sliders/hissa sync rehte hain.

## v44
- Step 2 Lyrics me song edit option: Whisper ke neeche 30s/60s/Full, Kahan se/Kahan tak + Ye hissa lo, Ye hissa suno aur chuna hissa dikhta hai — yahi se kaam ho jata hai. Upar Step 1 wala edit simple rakha hai aur dono sync rehte hain (ek jagah badlo, dusri jagah apne aap badal jata hai).

## v43
- Song select karte hi YouTube link automatic aa jata hai: select karte hi box me YouTube search link, phir background me asli watch link search karke (bina-key public YouTube frontends, gaane ke naam + artist + duration se sahi video score karke) wahi box me badal jata hai. Search fail ho toh search link hi rehta hai. Box khaali ho, search link ho ya gaane ka naam likha ho — 'Lyrics lao' par 'Ye YouTube link samajh nahi aaya' error nahi aata, link khud search hoke aa jata hai.

## v42
- Bina mp3 part selection fix: search se gaana select karne ke baad Kahan se / Kahan tak + 'Ye hissa lo' aur Start/Length sliders bina mp3 bhi kaam karte hain ('Pehle gaana chuno' error gaya). Gaane ki duration search/synced lyrics se milti hai, custom length (jaise 1:03-1:48) reset nahi hoti, Kahan se/tak box chune hisse se sync rehta hai, aur synced timing bina mp3 bhi exact chune hisse par lagti hai (lyrics starting se nahi).

## v41
- Bubble emojis: emoji ab glass bubble ke andar float karta hai (halki safed chamak, kinare par light border, andar highlight), light colour me dikhta hai (brightness + safed/pink glow, dark shadow hata, dark emojis 🖤🕶️☠️ sets se hataye) aur slowly gayab hota hai (3s bubble, naram pop-in, lamba smooth fade-out). Preview + MP4 dono me.

## v40
- Selected part lyrics fix: video me lyrics starting se aa rahe the, chune hue hisse se nahi. Root cause Whisper match ratio pure gaane ke words se tha (30s clip hamesha fail -> even timing line 1 se). Ab ratio clip ke sune words se, sirf heard region, plain/even lyrics bhi clip offset ke hisaab se slice, synced timing exact selected part, user ka chuna start auto-move/reset nahi (waveform/slider/time, 30/60 change, mp3 load), export se pehle fresh synced rebuild + stale clip guard.

## v39
- Song search: gaana type karte hi related sabhi songs suggestions dropdown me aate hain (LRCLIB, synced wale pehle); koi bhi select karo, lyrics automatic lag jate hain. Step 1 search + Auto wala Gaana box dono par kaam karta hai.

## v38
- Camera pan editor ko frame se bahar dhakel raha tha (khaali blue background) — fix: pan sign sahi + hard clamp, panel edges frame ko cover karte hain; zoom pulse/drift ke baad bhi final clamp, editor hamesha visible.

## v37
- Emoji pops preview me dikh nahi rahe the — fix: pops ghane (har ~1.35s, 1.9s lambe, bade) + intro pop, Particles toggle se alag hamesha on, timing ready na ho toh wordsEven fallback, overlay z-index/emoji font pakka.
- Editor zoom far-out + khaali blue fix: focus zoom fitZ se 1.5x bada (reel jaisa bada font, camera cursor ke saath pan), zoom-out window zf ke 55% se neeche nahi, panel top frame se chipka (upar khaali blue nahi).

## v36
- Emoji pops expanded: love ke liye saare hearts (❤️💖💕💗💓💞💘💝🩷) + stars/sparkles (⭐🌟✨💫🌠) + phool + pyaar faces; sad/attitude/lo-fi/energetic/trend ke bhi bade mood sets. Keyword (dil/raat/baarish/king/dance…) par usi theme ke emojis rotate hote hain.

## v35
- Bada word pill popup (Oruthi/Ninte jaisa gradient pill) video se removed. Emoji pops, typing speed aur zoom same.

## v34
- Typing speed up: lyrics chunk ke pehle ~62% me type complete, structural code bhi tez (sync start same).
- Emoji pops: song mood + lyric word ke hisaab se emoji (❤️🥺🌙🔥👑…) pop-up hoke bada hota hai, phir gayab; apne aap change hote rehte hain (Particles toggle se band). Preview + MP4 dono me.
- Zoom in/out zyada: har beat par smooth sine pulse + slow breathing zoom, jerk nahi.

## v32
- Bina mp3 bhi 30s/60s/Full selector dikhta hai; 60s choose = exact 60s video (2x speed nahi), Full = synced pura gaana.
- Synced clip auto-select: intro se sirf 4 lines wala mismatch fix, sabse zyada lyrics wala hissa clip banta hai (88 lines me se sahi window).

## v31
- Export hang fix: bina mp3 silent MP4, exact chuna duration (30s->5s collapse fix), turant progress, har step timeout + saaf error/recovery, black frame fix (SVG filter/&nbsp;).

## v30
Multi-language test loop (Hindi/Malayalam/Tamil/Telugu/English/Kannada): exact-title search (Perfect != Perfect Two, Butta Bomma != Butta), remix/live penalty, track_name search, fetch retry + fewer parallel requests (faster), 2-word title split fix, 'song' noise strip, Roman readability (mujhko/koi, no triple letters), typing chunk overlap fix.

## v29
Synced LRCLIB lyrics priority; Whisper sirf timing, lyrics replace nahi; repetition/hallucination guard.

## v28
Lyrics typing readable fix: explorer code ke upar nahi, longest line screen me fit, reflection/minimap overlap removed, max 4 words per code line.

## v27
Lyrics automatic match aur sahi (sab background, frontend same): synced timing ka offset mp3 ke hisaab se auto-correct, word starts onset par snap, Whisper se miss hue words sirf awaaz wale hisse me (instrumental gap me nahi), Roman spelling variants (hee/hi, kee/ki) bhi match.

## v26
- 60s/full choose karne par video exact utna hi (file load par 30s reset nahi), lyrics timing chune hue hisse se match, purani timing stale guard, export se pehle fresh rebuild.

## v25
Waveform par chuna hua hissa drag karke move/resize karo (touch + mouse) — wahi hissa automatic loop play hoga, start/end update ho jayega.

## v24
Minimal frontend: short labels only, no long explanations. Safety short in Advanced. Keys/features preserved.

# 🎵 Love in Code Studio

Gaana daalo, lyrics daalo — video apne aap banega. Lyrics VS Code-style
editor me code ki tarah type hote hain, gaane ke saath word-by-word sync me.
Vertical 1080×1920 MP4, Instagram Reels ready. Sab kuch tumhare browser me
hota hai — kuch bhi upload nahi hota.

**Live:** https://abhi7849.github.io/love-in-code-studio/

## Kaise use karein (phone par bhi chalega)

1. **Gaana chuno** — mp3/m4a/wav file pick karo.
   Ya **YouTube link paste karo** — gaane ka naam aur lyrics
   [LRCLIB](https://lrclib.net) se auto aa jayenge.
2. **Lyrics** — do option hain:
   - **✨ Auto Generate lyrics**: gaana ka naam likho, YouTube link paste karo,
     ya sirf mp3 chuno — lyrics `lyrics.txt` box me apne aap aa jayenge.
     Koi bhi language ho (Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali,
     Punjabi, Gujarati, Urdu...), lyrics **English (Roman) letters** me
     dikhenge. Original script chahiye toh Roman wala tick hata do.
   - **📋 Khud paste karo**: koi bhi language paste karo, Roman letters me
     apne aap badal jayega.
   - Online lyrics na mile toh **🎙 Whisper se lyrics banao**: mp3 chuno,
     Whisper gaana sun ke Roman lyrics khud likh dega. YouTube ke lambe
     titles ("OFFICIAL MUSIC VIDEO | singer | ...") bhi auto saaf hoke
     sahi gaana dhundhte hain (LRCLIB + lyrics.ovh dono try hote hain).
3. **Duration** chuno: **30s / 60s** (best/chorus hissa auto) ya **Pura gaana**.
4. **Look** chuno — 16 presets, default 🐍 **Python Trend (reel style)**: blue gradient par tilted dark editor, `def song(you):`, bade Python lyric lines, autocomplete popup, `AssertionError: False` punchline.
5. **Layout** — normally hamesha 🖥️ **Desktop VS Code (16:9)** default rahega; 📱 **Phone Reel (9:16)** sirf khud Phone select karne par aayega
   (sidebar Explorer, tabs aur neeche blue status bar ke saath; preview aur
   MP4 export dono me aata hai).
6. Bas! Lyrics aate hi preview ban jata hai, **Whisper** background me
   word timing sync kar deta hai. Phir **MP4 banao** → download.

Timing ke 3 tareeke: Auto (Whisper AI), Tap along (sabse sahi), Even (quick).

## Extra features

- **Template gallery**: ❤️ Romantic, 🥺 Sad, 🖤 Attitude, 🌙 Lo-fi,
  🐍 Python Trend (reel style: blue gradient, 3D tilted dark editor,
  `song_name.py`, `def song(you):`, `i.method(you)` lines, depth-of-field
  blur, autocomplete popup, `AssertionError: False` — Instagram coding trend)
- **Video shape**: 9:16 Reel, 1:1 Square, 16:9 Wide
- **Watermark naam, intro text, outro text**
- **Falling particles** (stars/hearts), **mood emoji pops + beat zoom**
- **Typing sound** preview me (toggle)
- Lyrics editor me **tabs (main.py / love.py / lyrics.txt), line numbers, minimap**

- **🩺 Auto Update + Error Finder**: naya version aate hi banner dikhega
  ("Reload karke update karo"), service worker network-first hai taaki
  purani cache na atke. Koi error aaye toh friendly message + auto-retry,
  aur error log section jise copy karke bhej sakte ho. Kuch bhi kahin
  bheja nahi jata — sab sirf tumhare browser me.

## YouTube se audio download (optional, apne computer par)

Static website browser me yt-dlp nahi chala sakti. Apne computer par:

```bash
pip install yt-dlp
python tools/yt_helper.py "https://youtube.com/watch?v=..."
```

MP3 `downloads/` me aa jayega — use studio me pick kar lo.
Sirf wahi content download karo jiska haq tumhare paas ho.

## Tech

- In-browser Whisper (Transformers.js) word-level sync — Hindi, Tamil,
  Telugu, Kannada, English + aur languages
- WebCodecs MP4 export (Chrome / Android Chrome recommended)
- Hinglish + English + Indonesian UI

## Credits

Based on the open-source [lyric-code-video](https://github.com/BalRpehh/lyric-code-video)
by BalRpehh (MIT License — see [LICENSE](LICENSE)). Adapted and rebranded
as Love in Code Studio by [Abhishek Pradhan](https://github.com/Abhi7849).

## Timing fix + Agents (2026-12-16)
- **Synced lyrics timing first:** LRCLIB `syncedLyrics` timestamps are used automatically when available — instant exact timing, no Whisper download needed. Whisper is only a fallback.
- **Whisper reliability:** tiny model is default (phone-friendly, q8 CPU), CDN fallbacks (jsDelivr/unpkg/esm.sh), automatic fallback WebGPU → CPU → tiny, and the real error detail is shown instead of a dead end. Tap-sync remains last fallback.
- **Agents Team + API Key:** 12 agents (Solver, Checker/Verify, Research, Coding, Best Editing ⭐, Memory, Planner, Browser, Design, Data, Voice, Reel/Social). Entering an API key marks them ACTIVE. The key is stored **only in your browser's localStorage** — never committed to this repo, never uploaded. Do not share your key; remove it on shared computers.


## Auto Improve Agent + Link Auto-Flow

- 🚀 Auto Improve Agent: health check (version/errors/features), safe settings auto-fix, improvement ideas queue (browser localStorage only, no personal data sent).
- Sirf YouTube/song link paste karo: Roman lyrics, synced timing (jab mile), Python Trend reel template aur preview auto start. Audio ke liye sirf mp3 chunna padega.

## Secure API Key Store (2026-12-16)

- 🔐 Masked password box with 👁 show / 🙈 hide (auto re-masks after 15 seconds), secure save and 🗑 delete buttons, and a saved/not-saved status.
- The key is stored **only in your browser's localStorage** — never committed, uploaded, or sent anywhere. Never paste your key in chat or screenshots; if you did, revoke it and create a new one.

- 🔐 Secure API Key Store: sabhi API keys naam + provider ke saath add/edit/delete, masked, sirf browser localStorage me — kahin send/commit nahi.

## Agents connect — saved key se task chalao (2026-12-16)

- ▶️ **Bas task likho — agent apne aap chalega (v12):** "Agent chuno" /
  "Saved key chuno" selector hata diya. Task likhte/paste karte hi sahi
  agent aur saved key apne aap chun ke kaam start ho jata hai; sirf
  YouTube link do toh Best Editing auto-flow (lyrics+template+preview)
  chalta hai. Pehli key fail ho toh dusri saved key apne aap try hoti hai.
  Browser seedha auto-chune hue provider ko call karta hai — Gemini,
  OpenAI, Claude, Groq, OpenRouter, Hugging Face (CORS allow kare toh).
- 🔐 **Saved API keys update me delete nahi hoti:** update, migration aur
  cache clear sirf app files/cache saaf karte hain — localStorage ki
  saved keys hamesha preserve rehti hain.
- Key sirf usi provider ko jati hai — kahin aur send/commit/log nahi hoti.
  GitHub Token / "Other" se chat nahi chalta, site saaf bata deti hai.
- Galat key (401), limit (429), galat model (404) ya network/CORS par
  saaf Hinglish error milta hai, key error me bhi nahi dikhti.

## v13 — Agent task fix + CIPHER CORE auto quality (2026-12-16)

- **Agent task silent-fail fix:** `$`/`toast` helpers pehle IIFE ke andar
  band the aur agent code bahar tha, isliye "Abhi chalao" click par silent
  error hota tha aur status "Auto mode ready" par atka rehta tha. Ab helpers
  agent section me bhi hain, ek independent `agenttask-fallback.js` binder
  safety net hai (keystore fallback jaisa), aur har haal me visible
  running/error/done status dikhta hai. Paste, Enter, button aur likhne par
  (3s) auto-run chalta hai. Saved API keys preserve rehti hain.
- **CIPHER CORE (invisible, koi naya tab/button nahi):** mp3/video upload
  par background me awaaz analyse hoti hai (RMS/peak, async chunked, UI
  block nahi hota); export par ek sample frame analyse hota hai
  (brightness/contrast/colour). Sirf zaroorat ho tabhi audio normalization
  (gain + compressor, peak ceiling ke saath) aur halka video filter lagta
  hai — woh bhi sirf export copy par, **original file/buffer kabhi
  overwrite nahi hota**. Quality check me clipping ka risk mile toh change
  revert ho jata hai ("already balanced" par kuch nahi badalta). Chhota
  status existing message area me dikhta hai. Honest limit: ye browser
  canvas/WebAudio hai — AI upscaling/de-noise nahi hai, aur generated
  code-video frames aam taur par pehle se balanced hote hain.

### Research: listed repos — selected / rejected for this static site

Ye site static GitHub Pages hai (koi server/Python/GPU nahi), isliye sirf
browser-feasible equivalents liye gaye; heavy models blindly clone nahi kiye.
Licence bundle karne se pehle phir verify karna — neeche wale aam licence hain.

| Repo | Licence (aam) | Hardware/runtime | Faisla |
|---|---|---|---|
| FFmpeg | LGPL/GPL (build par) | native; ffmpeg.wasm ~25MB+, slow, GPL core | Reject bundle; equivalent: WebCodecs export jo pehle se hai |
| OpenCV | Apache-2.0 | opencv.js kai MB wasm | Reject bundle; equivalent: canvas frame-stats (cipher-core.js) |
| MoviePy / PyAV | MIT / BSD-3 | Python + FFmpeg native | Reject: browser me Python pipeline nahi |
| GStreamer | LGPL | native plugins | Reject: browser runtime nahi |
| Real-ESRGAN | BSD-3 | GPU/ncnn Vulkan, bade weights | Reject: phone browser par heavy, AI upscale ka daava nahi |
| REAL-Video-Enhancer | AGPL (GUI) | desktop + GPU models | Reject: desktop app, licence bhi sakht |
| RIFE | MIT | GPU frame interpolation | Reject: generated 30fps video ko zaroorat nahi, heavy |
| BasicSR | Apache-2.0 | PyTorch/GPU research toolbox | Reject |
| OpenColorIO | BSD-3 | native colour pipeline | Reject bundle; equivalent: canvas brightness/contrast/saturate |
| PySceneDetect | BSD-3 | Python/OpenCV | Reject; scene-cut yahan kaam ka nahi |
| auto-editor | Unlicense (approx) | Python + FFmpeg | Reject; silence-cut lyrics video ke liye galat hoga |
| OpenTimelineIO | Apache-2.0 | Python/C++ interchange | Reject; timeline interchange ki zaroorat nahi |
| SAM2 | Apache-2.0 | GPU segmentation model | Reject: segmentation feature hi nahi hai yahan |
| DeepFilterNet | MIT/Apache-2.0 | ONNX/wasm mumkin par model+worklet jodna padega | Future candidate; abhi compressor/gain equivalent, de-noise ka daava nahi |
| Silero VAD | MIT | chhota ONNX, CPU | Future candidate; abhi synced-lyrics/Whisper timing kaafi hai |
| faster-whisper | MIT | Python/CTranslate2, CPU int8/GPU | Reject bundle; equivalent: browser Whisper (transformers.js) pehle se hai |
| WhisperX | BSD-2 | Python + alignment/diarisation models | Reject; word timing synced lyrics se milta hai |
| Demucs | MIT | PyTorch, CPU slow/GPU | Reject: stem separation yahan chahiye nahi, heavy |

Selected equivalents (working, tested): canvas frame analysis +
`ctx.filter` (OpenCV/OpenColorIO ka halka equivalent), WebAudio gain +
DynamicsCompressor normalization (FFmpeg loudnorm ka halka equivalent),
WebCodecs MP4 export (FFmpeg ka browser equivalent), transformers.js
Whisper fallback (faster-whisper/WhisperX ka browser equivalent).

## v14 — Exact lyrics typing (2026-12-16)
Typing animation ab asli gaane ke lyrics words order me, exactly jaise likhe hain (Roman) type karti hai. Random/generated code words (`the_only("one...`, snake_case, `i.method(you)`, autocomplete `move_on/mute`) hata diye. Reel visual style waisa hi hai. Saved API keys preserved.


## v15 — Whisper timing fix + Desktop VS Code

- Whisper default **tiny + CPU (safe)** hai. Base/GPU par gaane me aksar
  `[no words]` aata tha — ab empty result par bhi auto fallback chain chalti
  hai: chuna model/device → wahi model CPU → tiny CPU → tiny CPU dusre
  tareeke (segment timing) se. Synced (LRCLIB) timing hamesha pehle try hoti
  hai; sab fail ho aur lyrics box me hon toh barabar timing lag jati hai —
  dead-end error nahi, video hamesha banega. Status har try saaf dikhata hai.
- Step 3 me **Layout**: 📱 Phone Reel (9:16) / 🖥️ Desktop VS Code (16:9,
  Explorer sidebar + tabs + status bar), preview + export dono me.
- Exact lyrics typing, auto effects aur saved API keys waise ke waise.
- **📜 Transcript paste** (Step 2): YouTube transcript (`0:01 line`), SRT,
  VTT ya LRC paste karo — lyrics + timestamp timing apne aap lag jati hai.
  Lyrics box me transcript paste karne par bhi auto pehchan leta hai.
- Confusing options hata diye: Whisper model/GPU/language aur shape selectors
  gayab — sab simple auto defaults (tiny/CPU, layout buttons se shape).
- **Background skills invisible** chalte hain: auto quality (CIPHER),
  error finder, auto improve safe fixes, verify-before-done — koi extra
  UI clutter nahi, koi data kahin bheja nahi jata.

## v16 — Step 5 style variants + screenshots

Edit achha nahi laga toh Step 5 me **🎨 5 style banao** dabao: Python
Trend, Romantic, Sad, Attitude aur Lo-fi — har style ka actual preview
thumbnail (exact lyrics, phone/desktop layout ke hisaab se) ban jata hai.
Card tap karke preview dekho, jo achha lage uska **⬇️ Ye wala** dabao,
wahi style MP4 download hoga (file naam me style bhi aayega).
**🔀 Style badlo** ek click me agla style preview me laga deta hai.
Saved API keys, exact lyrics aur desktop/phone layout waise ke waise.

### Screenshots

| Phone Reel | Desktop VS Code |
|---|---|
| ![Phone](screenshots/phone-trend.png) | ![Desktop](screenshots/desktop-vscode.png) |

| Romantic | Sad | Attitude | Lo-fi |
|---|---|---|---|
| ![Romantic](screenshots/style-romantic.png) | ![Sad](screenshots/style-sad.png) | ![Attitude](screenshots/style-attitude.png) | ![Lo-fi](screenshots/style-lofi.png) |

## v17 — Transcript Roman + coding visual
- Transcript koi bhi language me paste karo (Hindi/Tamil/Telugu/etc.): English/Roman letters me convert hota hai, timestamps preserve rehte hain, clip transcript se match hota hai.
- Lyrics exact words/order me rehte hain, lekin paragraph nahi — coding jaisa dikhta hai: line numbers, syntax colours, indent, `def song(you):` / function wrapper, tabs, cursor, autocomplete (next exact lyric words).

## v18 — Full coding syntax
- `def song(you):`, `()`, `:`, quotes, `[] {}`, `=`, `.`, commas, `#` comments aur indent levels ke saath exact lyrics code me wrap hote hain.


## v20 — better than reel
Smooth eased typing, full VS Code chrome (sidebar/tabs/breadcrumb/status bar/minimap/scrollbar), indent guides, bracket colours, error squiggle, autocomplete, smooth cursor blink, glow/DOF/camera, beat sync, colour grade, subtle particles. Exact lyrics in snake_case code.


## v21 — Look automatic by song mood
Step 3 look auto-selects from song title/lyrics mood: romantic→Dracula, sad→Nord, attitude→Cyberpunk, lo-fi→Mac, energetic→Synthwave, else Python Trend. Manual look tap always wins.


## v22 — Simple UI
Step 1–5 clean with big clear buttons. Advanced/backend/agents/API-key/error/auto-improve sections are collapsed under “⚙️ Advanced (optional)”; all features and saved keys are preserved.

## v23 — One-screen simple
Link/mp3 daalo → lyrics/look/timing/effects automatic → preview → download. Auto settings (Step 2–4) ek band box me, Advanced me agents/API keys/features safe. Backend web par nahi dikhta.


## v33 — Auto download + awaaz saaf
Export complete hote hi MP4 khud device me download hota hai (dusra tap nahi; iOS par Share/save, kyunki Safari auto-download nahi karta). Bina mp3 video bina awaaz banta hai — YouTube link se browser me gaana nahi aa sakta, sirf lyrics; awaaz ke liye mp3 chuno button result me bhi dikhta hai.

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

## v95 — Judge hang asal fix + Premium design + Mini editor
- Quality Judge: hard 8s deadline, honest timeout report (purana score
  rakha, naya pass claim nahi), orphan generation guard. Frame
  sampling halka canvas-only — foreignObject snapshot ka synchronous
  hang band, isiliye toast/timer atakna band. Toast corner me chhota,
  controls/preview kabhi na dhake, hamesha clear hota hai.
- Premium design: preview bada main attraction (right column zyada),
  controls compact/grouped, empty space kam, hero+workspace ek hi
  identity, template/music visual cards, #080810/#11111D
  purple/cyan/pink, typography/spacing system, mobile no-overflow,
  focus/contrast/reduced-motion.
- Mini editor (asal, fake nahi): timeline ruler + video/audio/lyrics
  tracks + playhead, click seek, kinare drag trim (asal S.start/S.len),
  volume/mute/fade-in/fade-out preview + export dono me, text overlay
  (position/size/colour) preview + export, preview speed/fullscreen,
  undo/redo supported editor ops par.
- Sync/judge scoring/trending/filters/spelling same. Saved keys safe.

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

## v100 Quality ratings
Overall = AudioSync20+Effects15+Beat15+Visual15+Emoji10+Lyrics10+
Transitions10+Rendering5. Editing Quality aur Audio-Video Sync
alag diagnostic ratings hain, overall me double-count nahi hoti.
92+ READY sirf final file verified hone par; projected score par nahi.

## v101 Beat tracker
Visual beats ab lyric chunks se nahi, asal audio se aate hain:
10ms energy + low-band (kick/bass) + diff-flux onset novelty,
adaptive threshold, autocorrelation tempo grid. Beat rings/flash/
punch aur typing burst (80ms ke andar ho toh) audio beat par lagte
hain, lyric timestamps nahi badalte. Judge beat score =
detector confidence 3 + visual beat events 7 + lyric line phase 5,
distance-weighted aur random-phase baseline calibrated — score
fake nahi badhta, misaligned events par sach me kam aata hai.

## v102 Strict lyrics validation + fresh trending + normal-open audio
Lyrics identity/timing/vocal-activity segment validation: wrong song FAILED, mismatch/unverified hard cap below 92, repair same-song refetch/realign. Trending Apple IN/US + iTunes Kannada/Hindi/Telugu/Tamil/English + YouTube Music, 6h cache, manual fresh refresh, source+timestamp, ISRC/title-artist dedupe, returning-trend label. Normal open recent song audio auto-load; Play audio retry/autoplay handling; Judge reason placeholder and auto rating after audio.

## v103 Gaana auto-change band + audio multi-source + editor grade/crop/transition
Open par last selected gaana exactly restore hota hai, apne aap dusra gaana nahi lagta aur audio Play dabane par hi aata hai. Audio kai Invidious/Piped sources + usi gaane ke dusre official version se try hota hai; source fail ho toh naam ke saath wajah dikhti hai. Editor me brightness/contrast/saturation, crop zoom/position, fade/slide/zoom transition aur ek-tap Auto Edit presets (Romantic/Sad/Attitude/Lo-fi/Cinematic) hain — preview aur export dono me. CIPHER agent execution log Advanced panel me dikhta hai.
