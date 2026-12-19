# V132 Status Dashboard (local, publish baaki)

| Task | Status | Evidence | Remaining blocker |
|---|---|---|---|
| Live baseline | v130 live, CI green (parent report) | badge v130, Playwright 4 pass | — |
| ASR variant match | VERIFIED (local fixtures) | asr_match 32/32, Hindi fixture 0.438->1.0, wrong-song <=0.25 | asal provider re-run live par |
| Audio/lyrics sync | UNVERIFIED | SYNC_VERIFICATION_REPORT.md | heard sync + forced alignment nahi |
| Rating cap | 89 | Judge gate, asr_match gate test | sync verify + owner approval bina nahi badhega |
| Editor export frame | VERIFIED (local behaviour) | editor_verify 91/91 parity + corrupt-state | asal MP4 grade/crop visual live par |
| Backend quotas + logs | VERIFIED (local) | backend 32/32, quota 403/replay/burst, log redacted | publish + Vercel redeploy |
| v131 fingerprint-free | VERIFIED (local) | v131_check 11/11 | v132 ke saath publish |
| Database hardening | AWAITING HUMAN APPROVAL | DB_HARDENING_PROPOSAL.md + rollback SQL | Abhishek explicit approval |
| Magic-link live test | BLOCKED | code + local tests | authorized test account/inbox |
| Physical mobile test | BLOCKED | MOBILE_TEST_REPORT.md, Pixel7 emulation CI | asal device (Abhishek phone check) |
| Playwright | 4 tests, CI green v130 | smoke + mobile spec | v132 CI run publish ke baad |
| Performance | gzip 259.9/320 KiB | size_budget_check PASS | Lighthouse asal device baaki |
| CI (local) | run_all 50/50, backend 32/32, ESLint 0 errors | TEST_REPORT.md v132 | GitHub CI publish ke baad |
| Production deployment | NOT YET (v132 local) | version.json 132, local serve 200 | backend pehle, phir frontend publish |

## Publish order
1. Backend: `backend/src/app.js`, `backend/tests/backend.test.js` -> Vercel redeploy + `/health/ready` + `/api/public-config` verify.
2. Root: `index.html`, `app.js`, `sw.js`, `version.json`, `quality-judge.js`, `music-sync.js`, `exporter.js`, `CHANGELOG.md`, `TEST_REPORT.md`, `V132_STATUS.md`, `agents/dashboard.json`.
3. Tools: `tools/asr_match_check.js`, `tools/editor_verify_check.js`, `tools/v131_check.js`, `tools/v132_check.js`.
4. Live verify: badge v132, keys 4 preserved, bubble Off, desktop 16:9, error 0, CI green, tabs close.

Rollback: pichla live v130 commits par revert (frontend files + backend app.js); DB migration chalaya hi nahi, isliye DB rollback ki zaroorat nahi. Keys (`lcv_api_keys_v1`) kisi step me touch nahi hote.
