# Multi-Agent Development System — Love in Code Studio

## Decision (2026-12-19)
Agent Swarm (desplega-ai, MIT) inspect kiya: self-host ke liye Docker +
4 vCPU / 8 GB RAM / 40 GB disk + harness credential chahiye. Is host par
Docker nahi hai aur resources usse kam hain, isliye **install nahi kiya**
(risky/paid VPS bhi nahi). Uske badle Muse ke existing subagents +
workflow + cron hi orchestrator hain — wahi kaam, bina naya infra.

| Capability | Agent Swarm | Muse (current) |
|---|---|---|
| Lead + parallel workers | Docker containers | subagents, parallel spawn |
| Isolation | container/worktree | file-ownership rule (team.json) |
| Dashboard | hosted UI | agents/dashboard.json (real data) |
| Scheduling | built-in | cron daily-improve + CI |
| Cost | VPS + provider keys | existing plan, no extra |
| Approval | dashboard | chat/WhatsApp approval cards |

## Team
`agents/team.json` — Lead + 9 specialists, har ek ki file ownership.
Parallel sirf tab jab files alag hon; shared file par serial.
Reviewer implementer se alag hota hai.

## Dashboard (real data)
`node agents/dashboard-data.js` → `agents/dashboard.json`
(version, agents, test suites, known issues — sab repo se gina hua).

## Safety
Production deploy/destructive migration/credentials/paid = Abhishek approval.
Quiet hours 23:30–06:30 IST. Score kabhi inflate nahi.
Agent Swarm tabhi reconsider hoga jab Docker wala host + approval mile.
