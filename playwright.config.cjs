const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  // The sign-in page draws a whole living valley: more of them at once only slow each other down, and a slow picture is
  // no fault. What must be quick is counted in requests and frames, not in seconds.
  expect: { timeout: 15_000 },
  workers: process.env.CI ? 2 : 6,
  fullyParallel: true,
  retries: 0,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
  projects: [
    // A check that needs a mouse, or a finger, runs only where there is one.
    { name: 'desktop', grepInvert: /@touch/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', grepInvert: /@mouse/, use: { ...devices['Pixel 7'] } },
  ],
});
