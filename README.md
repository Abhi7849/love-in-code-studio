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
2. **Lyrics** auto aa jayenge, ya khud paste karo (ek line = ek line).
3. **Duration** chuno: **30s / 60s** (best/chorus hissa auto) ya **Pura gaana**.
4. **Look** chuno — 15 presets, default VS Code dark.
5. Bas! Lyrics aate hi preview ban jata hai, **Whisper** background me
   word timing sync kar deta hai. Phir **MP4 banao** → download.

Timing ke 3 tareeke: Auto (Whisper AI), Tap along (sabse sahi), Even (quick).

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
