// Mobile EMULATION smoke (Pixel-class viewport + touch via Playwright device).
// This is NOT physical-device testing: no real Android/iOS hardware, no real
// Safari/Chrome-on-phone, no carrier network, no hardware audio path.
// Physical device test remains BLOCKED until Abhishek tests on his phone.
'use strict';
/* global window, document, getComputedStyle -- used inside page.evaluate (browser context) */
const { test, expect } = require('@playwright/test');

test('mobile emulation: loads, no horizontal overflow, judge + task visible', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err && err.message || err)));

  await page.goto('/index.html');

  await expect(page.locator('#appversion')).toHaveText(/^v\d+$/);
  await expect(page.locator('#taskpanel')).toBeVisible();
  await expect(page.locator('#judgereport')).toBeVisible();
  await expect(page.locator('#judgereport')).toContainText('/100');

  // Core mobile regression: page must not scroll sideways at phone width.
  const overflow = await page.evaluate(() => ({
    inner: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(overflow.scroll, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.inner + 1);
  expect(overflow.body, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.inner + 1);

  // Touch targets: primary buttons must be at least 44px tall on mobile.
  const smallButtons = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('.btn, summary').forEach((el) => {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && r.height < 43.5) {
        out.push((el.id || el.className || el.tagName) + ':' + Math.round(r.height));
      }
    });
    return out.slice(0, 10);
  });
  expect(smallButtons, 'buttons under 44px: ' + smallButtons.join(', ')).toEqual([]);

  expect(pageErrors, 'uncaught page errors: ' + pageErrors.join(' | ')).toEqual([]);
});

test('mobile emulation: task input usable with touch viewport', async ({ page }) => {
  await page.goto('/index.html');
  await page.tap('#tasktext');
  await page.fill('#tasktext', 'mobile smoke');
  await expect(page.locator('#tasktext')).toHaveValue('mobile smoke');
});
