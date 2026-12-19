// Smoke journey: page loads, hero/cards/Task/Judge visible, no page errors.
// No song search / provider calls — those need network + keys and stay manual.
'use strict';
const { test, expect } = require('@playwright/test');

test('studio loads clean: badge, hero, task panel, judge rating', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err && err.message || err)));

  await page.goto('/index.html');

  await expect(page.locator('#appversion')).toHaveText(/^v\d+$/);
  await expect(page.getByText('LOVE IN CODE', { exact: false }).first()).toBeVisible();
  await expect(page.locator('#taskpanel')).toBeVisible();
  await expect(page.locator('#tasktext')).toBeVisible();
  // Quality Judge rating panel always visible (placeholder before a song).
  await expect(page.locator('#judgereport')).toBeVisible();
  await expect(page.locator('#judgereport')).toContainText('/100');
  // Desktop 16:9 default + bubble emoji Off are product defaults.
  await expect(page.locator('body')).not.toContainText('r is not defined');

  expect(pageErrors, 'uncaught page errors: ' + pageErrors.join(' | ')).toEqual([]);
});

test('task panel accepts input without error', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err && err.message || err)));
  await page.goto('/index.html');
  await page.fill('#tasktext', 'smoke test task');
  await expect(page.locator('#tasktext')).toHaveValue('smoke test task');
  expect(pageErrors).toEqual([]);
});
