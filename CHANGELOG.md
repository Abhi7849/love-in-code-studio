# Changelog

## v93 — CIPHER Quality Judge Agent
- Download se pehle 100-point final check: lyrics 25, audio 15,
  visual 15, smoothness 15, text 10, transitions 10, export 10.
- Critical failure (silent/no audio stream, corrupt MP4, all black,
  bada duration mismatch) par download block; improvements par
  warning ke saath download; not-ready par user override (critical
  par nahi).
- Report: category scores, problem timestamps, fixes — fix sirf
  approval par apply, original safe. Measured vs subjective alag,
  inspect nahi hua toh pass claim nahi (cap 84).
- Saved API keys waise ke waise.

## v92 — CIPHER V3 consolidation (ek scheduler)
- architecture.js orchestrator hi background timer/queue chalata hai;
  bg-engine/bg-skills sirf producer, manual settings force band.
- LCVCipher.analyseAudioBuffer fix, unified error log (dedupe+count).
- Stale update banner + Auto Improve health refresh fix.
- Strong verification evidence, word-based permission classifier.
- Saved API keys waise ke waise.

## v90 — Architecture + CIPHER CORE V2 backend
- Architecture tree (5 groups, 21 components) backend registry me mapped,
  existing modules reuse, duplicate engine nahi.
- Central task manager: priority/status/verification, approval gate,
  retry+budget limits, app-open idle gate.
- 10 agents mapped; repo vetting, video style recommendations,
  11-step self-improvement pipeline (sandbox compare, approval merge).
- Project memory (structured, local, export/delete), daily intelligence
  report once/day app-open par, recovery snapshot (keys kabhi nahi).
- Chhota status indicator (AI READY/ANALYSING/WAITING/CHECK) + Advanced
  me band panel. Frontend simple, koi naya option nahi.
- Docs: CIPHER_CORE_V2_ARCHITECTURE.md, IMPLEMENTATION.md, SECURITY.md,
  TEST_REPORT.md, CHANGELOG.md.
- v89 lyric delay / only-songs / no-repeat / filters / spelling waise hi.
  Saved API keys waise ke waise.
