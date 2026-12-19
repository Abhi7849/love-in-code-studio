# Final MP4 Verification Report — Kesariya test export

Date: 2026-12-19 · Tool: ffprobe/ffmpeg (actual exported file inspected, not preview)
File: browser-download-20261219T031631...-Arijit-Singh-Kesariya-rosewave.mp4 (6,503,131 bytes)
Origin: approved MP4 test 2026-12-19, Kesariya clip 0:40–1:10, Judge 89/100 NOT QUALITY APPROVED (bypass export)

## Measured (ffprobe/ffmpeg, this run)
| Check | Result |
|---|---|
| Container duration | 30.016 s |
| Video | H.264 High, 854×480 (16:9), 30 fps, 900 frames counted, duration 30.000 s, first PTS 0.000, last PTS 29.967 |
| Audio | AAC-LC stereo 48 kHz, 128 kbps, duration 30.016 s, first PTS 0.000, last PTS 29.995 |
| A/V start offset | 0.000 s (both start at 0) |
| A/V end difference | audio ends 16 ms after video (one AAC frame) — no drift evidence |
| Mean / max volume | −14.9 dB / −3.8 dB — no clipping (true peak −3.78 dBTP, loudness −12.53 LUFS) |
| Silence | none >0.5 s at −50 dB |
| Black frames | none (blackdetect d=0.1) |
| Freeze | none >1 s (freezedetect) |
| Missing frames | 900/900 expected at 30 fps × 30 s |

## Verdict
- Container/stream integrity: **PASS** — durations match, no black/freeze/clipping/silence defects.
- Lyric-to-audio sync inside the MP4: **UNVERIFIED** — ffprobe cannot hear lyrics; heard sync + final MP4 lyric re-verification still pending (browser could not transcribe page audio in prior tests).
- Rating cap **89 remains** — this report does not lift it. Heard sync is a separate gate (see SYNC_VERIFICATION_REPORT.md).
- Note: export is 854×480 despite higher quality selection in earlier tests — resolution selection should be re-checked in editor/export workstream.
