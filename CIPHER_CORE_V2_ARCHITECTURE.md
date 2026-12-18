# CIPHER CORE V2 — Architecture (v90)

Abhishek ka architecture tree (2026-12-18), existing modules par mapped.
Backend registry asal code me hai: `architecture.js` (`LCVArchitecture.REGISTRY`).
Frontend simple hai — sirf chhota status indicator (AI READY / AI ANALYSING /
AI WAITING / AI CHECK) aur Advanced ke andar band panel. Koi naya option nahi.

```
LOVE IN CODE STUDIO
├── CORE ENGINE        Lyrics · Audio · Timing · Animation
├── VIDEO ENGINE       Effects · Color · Quality · Export
├── CIPHER CORE        Research · Quality · Error Detection ·
│                      Auto Improvement · Testing · Verification Agents
├── SECURITY           API Key Manager · Permission Manager · Privacy Protection
└── BACKGROUND SYSTEM  Idle Detection · Task Scheduler ·
                       Resource Manager · Recovery System
```

## Mapping (honest status)
Har component ka file/global/status `architecture.js` registry me hai aur
self-check use verify karta hai (5 groups, 21 components).
- **live** = asal code chal raha hai (lyrics/audio/timing/animation, effects,
  color, quality, export, quality/error/verification agents, teeno security,
  chaaro background).
- **partial** = Research (trend + repo vetting checklist; blind install nahi),
  Auto Improvement (11-step pipeline + sandbox compare; merge approval se),
  Testing (in-browser pure self-tests; poora suite `tools/` me publish se pehle).

## Central Task Manager
`createTaskManager` — har task: id, description, priority, status
(IDLE / PLANNING / RESEARCHING / EXECUTING / TESTING / VERIFYING / COMPLETED /
FAILED / WAITING_FOR_APPROVAL), resources, agent, start/complete time,
verification evidence. Priority queue, dedupe, cancel, retry limit (2),
session budget (20 auto tasks), cache. App band = queue rukti hai.

## Permission levels
READ-ONLY → SUGGEST → SANDBOX → APPROVAL → APPLY.
Delete / push / publish / install / keys / destructive / merge / send / pay
bina Abhishek ki approval ke kabhi auto nahi. Permission lock: sirf Abhishek
hata sakta hai; MR-AYIRUS (mrayirusyt-lang) code change kar sakta hai.

## Agents (10)
Project Analyst, Research, Code Quality, Video Quality, Audio Intelligence,
Lyrics Intelligence, Automation, Testing, Self-Improvement, Security —
har ek existing file se mapped (`LCVArchitecture.AGENTS`), duplicate engine nahi.

## Honest limits (static site)
- Site khud code rewrite/commit/push/publish **nahi** kar sakti. Self-improvement
  sandbox copy par compare karke suggestion deta hai; merge approval + agent se.
- Background/daily kaam sirf app **open + foreground** hone par, idle me.
  App band = koi timer/network/API kharch nahi.
- Daily intelligence report din me ek baar, app khulne par; auto update nahi.
- API keys sirf browser localStorage me; backend sirf count padhta hai.
