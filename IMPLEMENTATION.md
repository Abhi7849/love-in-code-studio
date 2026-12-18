# Implementation — CIPHER CORE V2 (v90)

## Phases
1. **Registry + permission** — architecture tree `architecture.js` me mapped,
   permission lock/levels, redact. ✅
2. **Task manager + background** — priority queue, idle gate (app-open only),
   dedupe/debounce/cache/cancel, retry+budget limits. ✅
3. **Agents** — 10 agents existing code se mapped; repo vetting checklist,
   video style recommendations, audio/lyrics intelligence reuse. ✅
4. **Self-improvement pipeline** — 11 steps observe→approval, sandbox compare,
   WAITING_FOR_APPROVAL merge gate. ✅ (merge khud nahi — static limit)
5. **Memory + daily + recovery** — structured project memory (preferences/
   approved/rejected/architecture/bugs/configs/tests/reports) localStorage me,
   export/delete panel se; daily report once/day; safe-settings snapshot/restore. ✅
6. **Status UI** — AI READY/ANALYSING/WAITING/CHECK indicator + collapsed
   Advanced panel (report, memory export/clear). ✅

## Reuse (duplicate engine nahi)
cipher-core.js (audio/frame quality), bg-engine.js/bg-skills.js (idle tasks),
agents-api.js (key fallback/cooldown/redact), engine.js EFFECT_SKILL,
filters.js (32 filters), synced.js/roman.js/lcv-core.js (lyrics/timing),
whisper-chain.js, keystore-fallback.js, trending.js (only-songs/no-repeat).

## Token/API manager
Local/cache pehle, session budget cap, budget khatm = API pause (local se kaam),
keys sirf user-configured. Background API waste nahi: sirf app open + idle.

## Preserve
v89 LYRIC_DELAY 0.7s, v87 only-songs, v86 no-repeat, v85 filters, spelling,
desktop default, bubble Off, saved keys untouched.
