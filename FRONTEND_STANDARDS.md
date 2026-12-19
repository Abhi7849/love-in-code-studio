# Frontend Standards — Love in Code Studio

- Stack: vanilla JS PWA, zero build, GitHub Pages. Framework migration
  nahi — benefit nahi, working app todne ka risk hai (TECH_STACK.md).
- Frontend simple, backend/automation invisible. Extra tabs/buttons/
  options nahi. Layout order: hero → 6 cards → Task panel left →
  workspace. Desktop 16:9 default, phone sirf select karne par.
- Design: Impeccable Operate mode — solid surface, ek accent, no
  gradient/glass/glow/particles/tilt/custom-cursor. Contrast tokens,
  44px touch targets, reduced-motion respect, skip-link.
- Modular split dheere-dheere: pure helpers `app-utils.js`
  (window.LCVUtils) me; app.js sirf alias leta hai. Naya pure code
  pehle alag module me, DOM/state wala code app.js me hi jab tak
  safe boundary na mile. Ek baar me ek chhota split + test.
- Saved API keys (`lcv_api_keys_v1`, browser localStorage) kabhi
  delete/migrate nahi bina verified backend + owner approval ke.
- Har version: version.json + `?v=` refs + SW cache + badge ek saath
  bump, `tools/vNNN_check.js` naya, run_all_checks pass.
