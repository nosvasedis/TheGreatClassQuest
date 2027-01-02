const { test, expect } = require('./appTest.cjs');
const axe = require('axe-core');
const fs = require('node:fs');
const path = require('node:path');

const screenshotDir = path.resolve(__dirname, '..', 'artifacts', 'screenshots');

test.beforeAll(() => {
  fs.mkdirSync(screenshotDir, { recursive: true });
});

test('authentication shell is fast, clean, accessible, and signup remains available', async ({ page }, testInfo) => {
  const consoleErrors = [];
  const warnings = [];
  const code = [];
  const pictures = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
    if (message.type() === 'warning') warnings.push(message.text());
  });
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1')) return;
    (['script', 'stylesheet'].includes(request.resourceType()) ? code : pictures).push(request.url());
  });

  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('#auth-screen')).toBeVisible();
  await expect(page.locator('#login-form')).toBeVisible();
  await expect(page.locator('#signup-form')).toBeHidden();
  // Counted apart, because the pictures change with the hour, the season and the weather and the code does not.
  expect(code.length, code.join('\n')).toBeLessThanOrEqual(26);
  expect(pictures.length, pictures.join('\n')).toBeLessThanOrEqual(16);
  expect(consoleErrors).toEqual([]);
  expect(warnings.filter((text) => /tailwind.*cdn|production.*tailwind/i.test(text))).toEqual([]);

  await page.addScriptTag({ content: axe.source });
  const accessibility = await page.evaluate(async () => axe.run(document, {
    resultTypes: ['violations'],
  }));
  const serious = accessibility.violations.filter((item) => ['serious', 'critical'].includes(item.impact));
  expect(serious, serious.map((item) => `${item.id}: ${item.help}`).join('\n')).toEqual([]);

  await page.locator('#toggle-auth-mode').click();
  await expect(page.locator('#signup-form')).toBeVisible();
  await expect(page.locator('#signup-name')).toBeVisible();
  await expect(page.locator('#signup-email')).toBeVisible();
  await expect(page.locator('#signup-password')).toBeVisible();

  const suffix = testInfo.project.name === 'mobile' ? 'mobile' : 'desktop';
  await page.screenshot({ path: path.join(screenshotDir, `login-${suffix}.png`), fullPage: true });
});

test('a private Secretary setup fragment opens activation instead of teacher signup', async ({ page }) => {
  const token = 'a'.repeat(43);
  await page.goto(`/#secretary-setup=${token}`, { waitUntil: 'networkidle' });
  await expect(page.locator('#auth-screen')).toBeVisible();
  await expect(page.locator('#secretary-activation-form')).toBeVisible();
  await expect(page.locator('#login-form')).toBeHidden();
  await expect(page.locator('#signup-form')).toBeHidden();
  await expect(page.locator('#activation-display-name')).toBeVisible();
  await expect(page.locator('#activation-username')).toBeVisible();
  await expect(page.locator('#activation-password')).toBeVisible();
});
