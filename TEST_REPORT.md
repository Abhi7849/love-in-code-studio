# Test Report — v93 Quality Judge (local, publish se pehle)

`tools/quality_judge_check.js` **36/36 PASS**: weights 25/15/15/15/
10/10/10 sum 100, good input Excellent >=95, MP4 box parse
(ftyp/moov/mdat/vide/soun/duration/fps), critical block (no audio
stream, silent audio, all black frames, duration mismatch — override
nahi), uninspected cap 84 + category half, even-timing deduct +
timestamp, clipping/silence-interruption timestamps, gain-down fix
approval-gated, missing text, frame pixel inspector, app wiring
(pre+post judge, download block/guard, task-manager record, SW
precache, badge v93, keys untouched).
Unverified: live v93 badge, asal browser export par judge report/
probe, heard vocal sync (browser measure nahi kar sakta), mobile.

# Test Report — v92 consolidation (local, publish se pehle)

`tools/consolidation_check.js` **32/32 PASS**: bg producers ke paas
interval/fetch/force nahi, analyseAudioBuffer fix, ek orchestrator timer,
SW banner blind nahi, health signature refresh, permission word-based
(sender/publisher/keys-count safe, push/expose-keys approval), strong
verification (evidence bina pass nahi), orchestrator due/dedupe/cost-0,
unified error dedupe+count. Existing checks sab PASS (neeche v90 list +
writing_visible v92).
Unverified: live v92 badge/orb, asli device idle/mobile perf, heard sync,
export validity — publish ke baad browser verify. 95+ remaining: V93-V100.

# Test Report — v90 (local, publish se pehle)

Custom architecture test (`/tmp/test90.js`) **58/58 PASS** + existing repo checks sab PASS
(reel_style_1000 1000/1000, trending_duration, writing_visible v90,
audio_load race 7/7, filters, spelling_double_letter; node --check sab files).
- Registry: 5 groups, 21 named components, status honest (live/partial).
- Task manager: priority order, dedupe, approval gate (push WAITING),
  cancel, retry limit, budget pause, app-band gate, verification evidence.
- Idle gate: open/close callbacks, whenOpen queue.
- Resource manager: low/mid/high tier, suggestion only.
- API budget: cache-first, budget khatm = pause.
- Memory: sections, duplicate band, redact, export, delete/clear.
- Recovery: snapshot whitelist (keys nahi), restore sirf missing setting.
- Agents: 10 agents, repo vetting red-flag, video style recommendations,
  11-step pipeline, sandbox compare.
- Daily report: din me ek baar, repeat nahi, auto-update nahi.
- Existing: node --check, reel_style_1000_check, trending_duration_check,
  writing_visible_check, audio_load_check, filters_check,
  spelling_double_letter_check.

## Unverified (sach)
Live v90 badge/status indicator/panel, asli device par idle behaviour,
heard-audio sync — publish ke baad browser me verify hoga.
