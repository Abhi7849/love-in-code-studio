# ❤️ Love in Code Studio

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
5. Bas! Lyrics aate hi preview ban jata hai, **Whisper** background me
   word timing sync kar deta hai. Phir **MP4 banao** → download.

Timing ke 3 tareeke: Auto (Whisper AI), Tap along (sabse sahi), Even (quick).

## Extra features

- **Template gallery**: ❤️ Romantic, 🥺 Sad, 🖤 Attitude, 🌙 Lo-fi,
  🐍 Python Trend (reel style: blue gradient, 3D tilted dark editor,
  `song_name.py`, `def song(you):`, `i.method(you)` lines, depth-of-field
  blur, autocomplete popup, `AssertionError: False` — Instagram coding trend)
- **Video shape**: 9:16 Reel, 1:1 Square, 16:9 Wide
- **Watermark naam, intro text, outro text**
- **Falling particles** (stars/hearts), **word karaoke highlight + beat pop**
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
