const { test, expect } = require('@playwright/test');

const QUEST_URL = /url\("data:image\/webp;base64,[^)]*gcq-quest-cursor/;

async function openLogin(page) {
  await page.route(/cloudfunctions\.net\/getSecretaryBootstrapStatus$/, route =>
    route.fulfill({ json: { data: { state: 'active', requiresToken: false } } }));
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('#login-form')).toBeVisible();
}

async function addSurface(page, cursor = 'default', tag = 'button') {
  // Isolate cursor semantics from auth and loading-screen exit transitions.
  await page.evaluate(({ cursor, tag }) => {
    document.getElementById('cursor-test-surface')?.remove();
    const surface = document.createElement(tag);
    surface.id = 'cursor-test-surface';
    surface.textContent = 'Cursor test surface';
    surface.style.cssText = `position:fixed;inset:0;z-index:2000000000;cursor:${cursor};user-select:none`;
    document.body.append(surface);
  }, { cursor, tag });
}

test.beforeEach(async ({ page }, testInfo) => {
  await openLogin(page);
  await addSurface(page);
  // The in-betweens and rarer forms arrive once the page has settled; a touch screen fetches none.
  if (testInfo.project.name === 'mobile') return;
  await page.waitForFunction(() => document.getElementById('gcq-quest-cursor-more')?.sheet?.cssRules.length > 0);
});

test('cursor art is always a real native cursor, never a DOM image chasing the mouse', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Native cursor states require a mouse');
  const surface = page.locator('#cursor-test-surface');
  await surface.evaluate(button => {
    const area = document.createElement('div');
    area.id = button.id;
    area.style.cssText = button.style.cssText;
    area.textContent = button.textContent;
    button.replaceWith(area);
  });
  await page.mouse.move(420, 320);
  for (const state of ['wait', 'progress', 'default', 'pointer', 'text', 'grab', 'grabbing', 'move', 'help', 'crosshair', 'zoom-in', 'zoom-out', 'not-allowed']) {
    const mode = state === 'not-allowed' ? 'blocked' : state;
    await surface.evaluate((element, cursor) => { element.style.cursor = cursor; }, state);
    await expect(surface).toHaveAttribute('data-gcq-cursor', mode);
    await expect(surface).toHaveCSS('cursor', QUEST_URL);
    await expect(surface).toHaveCSS('cursor', new RegExp(`, ${state}$`));
  }
  // No element in the page ever tracks the pointer or hides the system cursor.
  expect(await page.locator('.gcq-cursor-visual, .gcq-cursor-glyph').count()).toBe(0);
  await surface.evaluate(element => { element.style.cursor = 'ew-resize'; });
  await expect(surface).not.toHaveAttribute('data-gcq-cursor');
  await expect(surface).toHaveCSS('cursor', 'ew-resize');
});

test('the hourglass turns smoothly while the mouse rests or moves, without restarting', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Native cursor animation requires a mouse');
  await page.locator('#cursor-test-surface').evaluate(element => { element.style.cursor = 'wait'; });
  await page.mouse.move(420, 320);
  await expect(page.locator('#cursor-test-surface')).toHaveAttribute('data-gcq-cursor', 'wait');
  await expect(page.locator('#cursor-test-surface')).toHaveAttribute('data-gcq-frame', /^wait\./);
  const samples = await page.evaluate(async () => {
    const surface = document.getElementById('cursor-test-surface');
    const frames = [];
    const start = performance.now();
    while (performance.now() - start < 2600) {
      await new Promise(requestAnimationFrame);
      frames.push({ frame: surface.dataset.gcqFrame, cursor: getComputedStyle(surface).cursor });
    }
    return frames;
  });
  const seen = new Set(samples.map(sample => sample.frame));
  expect(seen.size).toBeGreaterThan(12); // Draining and turning frames all appear.
  for (const sample of samples) {
    expect(sample.cursor).toMatch(QUEST_URL); // Never a system fallback flash.
    expect(sample.cursor).toMatch(/, wait$/);
  }
  // Frames only ever step forward (wrapping at the end of the loop).
  const order = samples.map(sample => Number(sample.frame?.split('.')[1] ?? 0));
  const backwards = order.filter((value, i) => i > 0 && value < order[i - 1]);
  expect(backwards.length).toBeLessThanOrEqual(2);

  // Movement does not reset the animation to its first frame.
  const before = Number((await page.locator('#cursor-test-surface').getAttribute('data-gcq-frame')).split('.')[1]);
  for (let i = 0; i < 10; i++) await page.mouse.move(420 + i * 6, 320 + i * 2);
  const after = Number((await page.locator('#cursor-test-surface').getAttribute('data-gcq-frame')).split('.')[1]);
  if (before > 2 && before < 10) expect(after).not.toBe(0);
});

test('the loading screen shows the hourglass and hands over without a gap', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Native cursor animation requires a mouse');
  await page.evaluate(() => document.getElementById('cursor-test-surface').remove());
  // The real loading screen must have finished its own farewell, or it hides itself again mid-test.
  await expect(page.locator('#loading-screen')).toHaveClass(/(^|\s)hidden(\s|$)/);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const screen = document.getElementById('loading-screen');
    screen.classList.remove('hidden', 'loading-screen-exit', 'opacity-0', 'pointer-events-none');
    document.body.append(screen);
    screen.style.setProperty('z-index', '2000000000', 'important');
  });
  await page.mouse.move(400, 300);
  const hovered = page.locator('[data-gcq-cursor]');
  await expect(hovered).toHaveAttribute('data-gcq-cursor', 'wait');
  // Moving across the scene's many layers keeps one continuous hourglass.
  const frames = [];
  for (let i = 0; i < 30; i++) {
    await page.mouse.move(400 + i * 9, 300 + (i % 5) * 7);
    frames.push(await page.evaluate(() => {
      const marked = document.querySelectorAll('[data-gcq-cursor]');
      return { count: marked.length, mode: marked[0]?.dataset.gcqCursor, cursor: marked[0] && getComputedStyle(marked[0]).cursor };
    }));
  }
  for (const frame of frames) {
    expect(frame.count).toBe(1);
    expect(frame.mode).toBe('wait');
    expect(frame.cursor).toMatch(QUEST_URL);
  }
  await page.evaluate(() => document.getElementById('loading-screen').classList.add('hidden'));
  await expect(page.locator('[data-gcq-cursor="wait"]')).toHaveCount(0);
});

test('one form melts into the next and presses respond instantly', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Mouse cursor poses require a mouse');
  const surface = page.locator('#cursor-test-surface');
  await page.mouse.move(420, 320);
  await expect(surface).toHaveAttribute('data-gcq-cursor', 'pointer');
  await expect(surface).not.toHaveAttribute('data-gcq-frame');
  const samples = await page.evaluate(async () => {
    const surface = document.getElementById('cursor-test-surface');
    surface.style.cursor = 'text';
    const frames = [];
    const start = performance.now();
    while (performance.now() - start < 700) {
      await new Promise(requestAnimationFrame);
      frames.push({ mode: surface.dataset.gcqCursor, frame: surface.dataset.gcqFrame ?? null, cursor: getComputedStyle(surface).cursor });
    }
    return frames;
  });
  // The hand stays a breath longer, then folds into its star and opens as the beam.
  const changed = samples.slice(samples.findIndex(sample => sample.mode === 'text'));
  const poses = [...new Set(changed.map(sample => sample.frame))];
  expect(poses[0]).toBe('pointer~0');
  expect(poses.length).toBeGreaterThan(3);
  expect(poses.at(-1)).toBe(null);
  for (const sample of changed) {
    expect(sample.mode).toBe('text');
    expect(sample.cursor).toMatch(QUEST_URL);
    expect(sample.cursor).toMatch(/, (pointer|default|text)$/);
  }
  await surface.evaluate(element => { element.style.cursor = ''; });
  await expect(surface).toHaveAttribute('data-gcq-cursor', 'pointer');
  await expect(surface).not.toHaveAttribute('data-gcq-frame');
  await page.mouse.down();
  await expect(surface).toHaveAttribute('data-gcq-frame', 'pointer!press');
  await expect(surface).toHaveCSS('cursor', QUEST_URL);
  await expect(page.locator('.gcq-cursor-spark')).toHaveCount(1);
  await page.mouse.up();
  await expect(surface).not.toHaveAttribute('data-gcq-frame');
});

test('at the edge of the window the browser is offered pictures that fit there', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Window edges matter to a mouse');
  const surface = page.locator('#cursor-test-surface');
  const pictures = () => surface.evaluate(element => getComputedStyle(element).cursor.match(/gcq-quest-cursor/g)?.length || 0);
  await page.mouse.move(420, 320);
  await expect(surface).toHaveAttribute('data-gcq-cursor', 'pointer');
  expect(await pictures()).toBe(1);
  const { width, height } = page.viewportSize();
  for (const [x, y] of [[420, height - 2], [width - 2, 320], [2, 320], [420, 1], [width - 2, height - 2]]) {
    await page.mouse.move(x, y);
    await expect(surface).toHaveAttribute('data-gcq-edge', '');
    expect(await pictures()).toBeGreaterThan(2);
    await expect(surface).toHaveCSS('cursor', /, pointer$/);
  }
  await page.mouse.move(420, 320);
  await expect(surface).not.toHaveAttribute('data-gcq-edge');
});

test('leaving a button, or a window opening under the mouse, never shows another form first', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Changes of form need a mouse');
  await page.evaluate(() => {
    document.getElementById('cursor-test-surface').remove();
    const field = document.createElement('div');
    field.id = 'cursor-field';
    field.style.cssText = 'position:fixed;inset:0;z-index:2000000001;background:#fff;user-select:none';
    field.innerHTML = '<button style="position:absolute;left:200px;top:200px;width:200px;height:80px">.</button>';
    const sheet = document.createElement('div');
    sheet.id = 'cursor-sheet';
    sheet.hidden = true;
    sheet.style.cssText = 'position:fixed;inset:0;z-index:2000000002;background:#eef;user-select:none';
    sheet.innerHTML = '<button style="position:absolute;inset:100px">.</button>';
    field.firstChild.onclick = () => { sheet.hidden = false; };
    document.body.append(field, sheet);
  });
  const field = page.locator('#cursor-field'), button = field.locator('button');
  const now = locator => locator.evaluate(element => getComputedStyle(element).getPropertyValue('--gcq-cursor-now').length);
  await page.mouse.move(300, 240);
  await expect(button).toHaveAttribute('data-gcq-cursor', 'pointer');
  await expect(button).not.toHaveAttribute('data-gcq-frame');
  expect(await now(field)).toBeGreaterThan(0); // The ground around the button already carries the hand ...
  // ... and keeps it until the change begins: marked as the hand first, never bare.
  const first = page.evaluate(() => new Promise(resolve => {
    const field = document.getElementById('cursor-field');
    new MutationObserver((_, watch) => { watch.disconnect(); resolve(field.dataset.gcqCursor); }).observe(field, { attributes: true, attributeFilter: ['data-gcq-cursor'] });
  }));
  await page.mouse.move(600, 500);
  expect(await first).toBe('pointer');
  await expect(field).not.toHaveAttribute('data-gcq-cursor', 'pointer');
  await expect(page.locator('[data-gcq-now]')).toHaveCount(0); // The page rests as the arrow again.
  await page.mouse.move(300, 240);
  await expect(button).toHaveAttribute('data-gcq-cursor', 'pointer');
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator('#cursor-sheet')).toBeVisible();
  expect(await now(page.locator('#cursor-sheet'))).toBeGreaterThan(0);
});

test('a pane sliding over its own button on the way in does not change the cursor of a resting mouse', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Changes of form need a mouse');
  await page.evaluate(() => {
    document.getElementById('cursor-test-surface').remove();
    const field = document.createElement('div');
    field.id = 'cursor-field';
    field.style.cssText = 'position:fixed;inset:0;z-index:2000000001;background:#fff;user-select:none';
    field.innerHTML = '<button style="position:absolute;left:200px;top:200px;width:200px;height:80px">.</button>';
    const pane = document.createElement('div');
    pane.hidden = true;
    pane.style.cssText = 'position:fixed;inset:0;z-index:2000000002;background:#eef;user-select:none';
    field.firstChild.onclick = () => { pane.hidden = false; setTimeout(() => { pane.hidden = true; }, 350); };
    document.body.append(field, pane);
  });
  const button = page.locator('#cursor-field button');
  await page.mouse.move(300, 240);
  await expect(button).toHaveAttribute('data-gcq-cursor', 'pointer');
  await expect(button).not.toHaveAttribute('data-gcq-frame');
  await page.waitForTimeout(150);
  const frames = page.evaluate(() => new Promise(resolve => {
    const seen = new Set();
    const watch = new MutationObserver(records => records.forEach(({ target }) => target.dataset.gcqFrame && seen.add(target.dataset.gcqFrame)));
    watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-gcq-frame'] });
    setTimeout(() => { watch.disconnect(); resolve([...seen]); }, 1000);
  }));
  await page.mouse.down();
  await page.mouse.up();
  for (const frame of await frames) expect(frame).toMatch(/^pointer[!*]/); // A press and its spring, nothing else.
  await expect(button).toHaveAttribute('data-gcq-cursor', 'pointer');
});

test('busy controls, reduced motion, contrast and preference keep usable cursors', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Native cursor preferences require a mouse');
  const surface = page.locator('#cursor-test-surface');
  await page.mouse.move(420, 320);
  await surface.evaluate(element => { element.disabled = true; });
  await expect(surface).toHaveAttribute('data-gcq-cursor', 'blocked');
  await surface.evaluate(element => { element.setAttribute('aria-busy', 'true'); });
  await expect(surface).toHaveAttribute('data-gcq-cursor', 'progress');
  await expect(surface).toHaveAttribute('data-gcq-frame', /^progress\.\d+$/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(surface).not.toHaveAttribute('data-gcq-frame');
  await expect(surface).toHaveCSS('cursor', /4 3, progress$/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(surface).toHaveAttribute('data-gcq-frame', /^progress\.\d+$/);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.locator('html')).not.toHaveClass(/gcq-quest-cursor/);
  await expect(surface).not.toHaveCSS('cursor', QUEST_URL);
  await page.emulateMedia({ forcedColors: 'none' });
  await page.mouse.move(430, 330);
  await expect(surface).toHaveAttribute('data-gcq-cursor', 'progress');
  await page.evaluate(() => {
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.id = 'quest-cursor-toggle';
    document.body.append(toggle);
    toggle.checked = false;
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.locator('html')).not.toHaveClass(/gcq-quest-cursor/);
  await expect(surface).not.toHaveAttribute('data-gcq-cursor');
  await expect(surface).not.toHaveCSS('cursor', QUEST_URL);
});

test('touch input never applies Quest cursors', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Touch behavior is checked in the mobile project');
  const surface = page.locator('#cursor-test-surface');
  await surface.evaluate(element => { element.setAttribute('aria-busy', 'true'); });
  await surface.tap();
  await expect(page.locator('html')).not.toHaveClass(/gcq-quest-cursor/);
  await expect(surface).not.toHaveAttribute('data-gcq-cursor');
});

test('steady pointer movement never queries styles', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Native pointer movement requires a mouse');
  await page.mouse.move(100, 100);
  for (const state of ['default', 'wait']) {
    await page.locator('#cursor-test-surface').evaluate((element, cursor) => { element.style.cursor = cursor; }, state);
    await expect(page.locator('#cursor-test-surface')).toHaveAttribute('data-gcq-cursor', state === 'default' ? 'pointer' : 'wait');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.evaluate(() => {
      window.cursorQueryCount = 0;
      window.cursorOriginalGetStyle = window.getComputedStyle;
      window.getComputedStyle = (...args) => { window.cursorQueryCount++; return window.cursorOriginalGetStyle(...args); };
    });
    for (let i = 0; i < 20; i++) await page.mouse.move(100 + i * 5, 100 + i * 3);
    const queries = await page.evaluate(() => {
      window.getComputedStyle = window.cursorOriginalGetStyle;
      return window.cursorQueryCount;
    });
    // The page's own clock may change something once meanwhile; the twenty moves themselves ask nothing.
    expect(queries).toBeLessThanOrEqual(2);
    await expect(page.locator('#cursor-test-surface')).not.toHaveCSS('cursor', 'none');
  }
});

test('sweeping over many buttons stays calm: no in-betweens, no lasting timers', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Sweeping needs a mouse');
  await page.evaluate(() => {
    const field = document.createElement('div');
    field.style.cssText = 'position:fixed;inset:0;z-index:2000000001;display:flex;gap:10px;background:#fff';
    field.innerHTML = Array.from({ length: 40 }, () => '<button style="width:14px;flex:none">.</button>').join('');
    document.body.append(field);
    window.cursorFrames = [];
    new MutationObserver(records => records.forEach(({ target }) => target.dataset.gcqFrame && window.cursorFrames.push(target.dataset.gcqFrame)))
      .observe(field, { subtree: true, attributes: true, attributeFilter: ['data-gcq-frame'] });
  });
  await page.mouse.move(4, 300);
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.cursorFrames.length = 0; });
  await page.mouse.move(900, 300, { steps: 60 });
  // At most one change of form is played; the rest of the sweep keeps what it has.
  expect(await page.evaluate(() => window.cursorFrames.length)).toBeLessThanOrEqual(12);
});

test('native images match regular and high-DPI displays', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Mouse artwork is checked at desktop DPI scales');
  const check = async (candidate, expectedDpr) => {
    await candidate.locator('#cursor-test-surface').evaluate(element => { element.style.cursor = 'wait'; });
    await candidate.mouse.move(420.25, 320.75);
    await expect(candidate.locator('#cursor-test-surface')).toHaveAttribute('data-gcq-cursor', 'wait');
    const frame = await candidate.evaluate(async () => {
      const cursor = getComputedStyle(document.getElementById('cursor-test-surface')).cursor;
      const picture = Object.assign(new Image(), { src: cursor.match(/data:image[^"]*/)[0] });
      await picture.decode();
      return { dpr: devicePixelRatio, cursor, width: picture.naturalWidth };
    });
    expect(frame.dpr).toBe(expectedDpr);
    expect(frame.width).toBe(32 * expectedDpr);
    if (expectedDpr > 1) expect(frame.cursor).toMatch(/image-set\(/);
  };
  await check(page, 1);
  const context = await browser.newContext({ deviceScaleFactor: 2 });
  try {
    const retina = await context.newPage();
    await openLogin(retina);
    await addSurface(retina, 'wait', 'div');
    await check(retina, 2);
    await retina.setViewportSize({ width: 1000, height: 700 });
    await expect(retina.locator('[data-gcq-cursor]')).toHaveCount(0);
    await check(retina, 2);
  } finally {
    await context.close();
  }
});
