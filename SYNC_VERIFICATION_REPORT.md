# WS3 — Heard Sync & Lyrics Verification Report (evidence only)

Date: 2026-12-19 IST · Repo version local: v129 (live v128 at inspection; v129 publish in progress by parent)
Status: **UNVERIFIED — rating cap 89 PRESERVED. Do not lift.**

## Acceptance criteria (measurable, from code)
VERIFIED only if ALL pass (`music-sync.js validateLyricsAudio`):
1. Identity accept, confidence ≥70 (reject/<45 = wrong song FAILED cap 39)
2. Audio windows usable, ≥80% words checked, quietRatio ≤0.28
3. Independent ASR performed, matchRatio ≥0.85 (self-Whisper/mock never counts)
4. Alignment performed, method in {forced-alignment, groq-word-timestamp-alignment, whisperx-*, mfa-*}, coverage ≥0.90, confidence ≥0.75 — or timed anchors + verifiedShare ≥0.90
5. verifiedShare ≥0.90, no major/critical issue, trusted timing (not interpolated-estimate)
Otherwise: UNVERIFIED hardCap 89; MISMATCH 79; wrong song 39. Judge (`quality-judge.js`) enforces same cap, NOT FULLY VERIFIED, download only explicit bypass labelled NOT QUALITY APPROVED.

## Evidence run this session (local, actual)
- music_sync_check 46/46 PASS
- v105_check 41/41 PASS (fail-closed loopholes)
- v108_check 17/17 PASS (Whisper evidence, independent:false)
- v109_check 20/20 PASS (mock labelled, real provider unverified in suite)
- v110_check 15/15 PASS (Devanagari→Roman)
- v111_check 14/14 PASS (Urdu, diagnostics)
- v112_check 33/33 PASS (regional Indic)
- v113_check 24/24 PASS (Groq word-timestamp alignment gate)
- v114_check 14/14 PASS — Kesariya-like fixture: UNVERIFIED conf 89 cap 89 verifiedShare 0.719 missing [segment-confidence]

## Real-song evidence (prior live, from KNOWN_ISSUES.md)
- Perfect: independent ASR (Groq) match 98% (v112 live) — text match strong; alignment/heard still not full VERIFIED evidence recorded.
- KALYANI: 32% (v111); v112 regional fix fixture 100%, real re-run number not confirmed.
- Tum Hi Ho: Judge 79, confidence 60 (v114 live).
- Kesariya MP4: Judge 89 NOT QUALITY APPROVED bypass; heard sync unverified.

## Failed / missing
- Heard vocal sync: browser cannot listen; no independent heard verification. FAIL (missing evidence).
- Forced alignment MFA/WhisperX: absent. Groq word-timestamp is labelled honestly, strict thresholds only.
- Gemini fallback real run: unverified. OpenRouter: blocked-provider.
- Fingerprint/vocal separation: blocked, no credentials.
- Edge cases covered in fixtures: wrong song low, repeated chorus no inflate, unsupported script honest 0, silence/quiet mismatch, fast-rap density, instrumental gap, missing segment. Real tempo-change/provider-failure heard cases: not verified.

## Recommendation
Cap 89 stays. Lift only after a real song run records identity≥70 + independent ASR≥85% + alignment coverage≥90%/verifiedShare≥90% + windows≥80% in one project, plus user heard confirmation. No code changed in WS3 (evidence only).
