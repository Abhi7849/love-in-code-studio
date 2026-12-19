# Mobile Test Report — Love in Code Studio v129 (2026-12-19)

## Status: PHYSICAL DEVICE — BLOCKED / NOT AVAILABLE
Koi physical Android/iOS device is environment me available nahi hai.
Emulation ko physical-device testing **nahi** kaha gaya hai.
Asal device test tabhi hoga jab Abhishek apne phone par
https://abhi7849.github.io/love-in-code-studio/ kholkar check kare
(ya device access mile). Tab tak ye task VERIFIED nahi hai.

## Emulation / static evidence (jo asal me chala)
- Static CSS audit (studio.css, 1058 lines): breakpoints 1080/1020/900/
  640/560/380px + landscape `max-height:500px`; `overflow-x:clip`;
  ≤900px single-column (preview order:-1, controls full width);
  ≤640px touch target min-height 44px (btn/summary/lang/music-sync/
  judge/transport/icon 44x44), input/select/textarea 16px (iOS zoom
  rokne ke liye), range height 44px + 26px thumb, trim handle 26px,
  safe-area insets (top/bottom/left/right), 9:16 preview
  `min(100%, (100dvh-150px)*9/16)`, toast full-width bottom;
  ≤380px brand-name hide, cards/templates 2-column.
- Viewport meta: `width=device-width, initial-scale=1, viewport-fit=cover`
  (user-scalable band nahi — zoom allowed, a11y sahi).
- Video `playsinline` hai (iOS fullscreen hijack nahi); manifest
  standalone/portrait, icons 192/512/maskable, screenshots maujood.
- Existing checks asal run: `tools/v115_check.js` **37/37 PASS**,
  `tools/v107_check.js` **19/19 PASS** (mobile css assertions included).

## Fix is pass me
1. **CI mobile emulation project add** (`playwright.config.js`):
   `mobile-emulation-pixel7` (Pixel 7 viewport/touch/UA, Chromium) +
   naya `tests/e2e/mobile.spec.js`: load, badge, Task + Judge visible,
   **horizontal overflow check** (scrollWidth ≤ innerWidth+1),
   **44px touch-target check** (.btn/summary), pageerror 0, tap+fill input.
   Desktop smoke alag project me waisa hi.
   - `npx playwright test --list`: 4 tests (2 desktop + 2 mobile) ✅
   - Local run: **FAIL — browser executable missing** is host par
     (`~/.cache/ms-playwright` khaali, system Chromium nahi). CI
     `playwright install --with-deps chromium` chalata hai, isliye
     pehla CI run hi emulation ka asal proof hoga. Local pass ka
     daava nahi hai.
   - ESLint nayi files par: pehle 5 `no-undef` (evaluate ke browser
     globals), `/* global */` comment ke baad **LINT_OK**.
   - iOS/WebKit emulation CI me nahi (sirf Chromium install hota hai);
     Safari-specific behaviour isse cover nahi hota.
2. `studio.css` ek bacha `100vh` → `100dvh` (mobile browser chrome
   ke saath height jump kam; baaki jagah pehle se dvh tha).

## Minor observations (fix nahi, note)
- Timeline track label mobile par 9.5px, kuch mono labels 9–10.5px —
  padhne me chhote, par layout todte nahi. Bada karna ho toh
  timeline left-offset ke saath test karke.
- `.hero` base grid 380px column hai par ≤900/560 media use
  override kar deta hai — static audit me overflow path nahi mila,
  asal proof CI emulation overflow check dega.

## Physical device par Abhishek ko ye check karna hai
1. Site khule, badge v129, rating panel dikhe, side scroll na ho.
2. Trending gaana select, Play par audio aaye, lyrics sync lage.
3. Desktop 16:9 default; Phone select par 9:16 sahi fit.
4. Buttons ungli se aaram se dabain, keyboard khulne par input zoom na ho.
5. MP4 download phone par chale.
Jo bhi toote, screenshot bhej dena — fix usi par hoga.

## Publish list (is pass ki)
`playwright.config.js`, `tests/e2e/mobile.spec.js` (new),
`studio.css` (1-line dvh), `MOBILE_TEST_REPORT.md` (new)
