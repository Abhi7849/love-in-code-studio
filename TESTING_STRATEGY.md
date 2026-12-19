# Testing Strategy — Love in Code Studio

- Regression: `node tools/run_all_checks.js` — saari
  `tools/*_check.js` suites, ek fail = exit 1. CI
  (`.github/workflows/ci.yml`) har push/PR par yahi + syntax +
  backend tests chalata hai. Koi secret nahi chahiye.
- Har version ka apna `vNNN_check.js`: version consistency,
  feature wiring, keys/layout preserve, honest caps (UNVERIFIED
  cap 89, score inflate kabhi nahi).
- Backend: `node --test backend/tests/backend.test.js`.
- Mock labelled hota hai (`mock:true`), mock kabhi independent/
  verified evidence nahi banta.
- NOT VERIFIED list MASTER_AUDIT.md / KNOWN_ISSUES.md me rehti hai:
  heard sync, live magic-link CRUD, asal mobile device, final MP4
  re-verification. Test pass = code path sahi, live daava nahi.
