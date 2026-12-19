// Playwright smoke E2E (v130 WS8) — critical journey only, no live providers.
// Serves the static site locally; CI installs Chromium only (free, no paid service).
'use strict';
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Local machines with a system Chromium can set PW_CHROMIUM_PATH.
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  projects: [
    { name: 'desktop-chromium', testMatch: /smoke\.spec\.js/ },
    // Mobile EMULATION only (Pixel 7 viewport/touch/UA in Chromium).
    // Not a physical device; iOS/WebKit emulation is not in CI because
    // CI installs Chromium only.
    {
      name: 'mobile-emulation-pixel7',
      testMatch: /mobile\.spec\.js/,
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
