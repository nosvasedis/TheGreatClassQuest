const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const src = (file) => readFileSync(resolve(__dirname, '..', file), 'utf8');
const modules = [
  'ui/modals/base.js', 'features/secretary/officeModal.js', 'templates/modals/base.js',
  'ui/motionCore.mjs', 'ui/windowMotion.js', 'ui/confirmLook.mjs',
];
const stubs = {
  'audio.js': 'export const playSound = () => {};',
  'features/tts.js': 'export const isSpeaking = () => false; export const stopSpeech = () => {};',
  'ui/leagueControlsStyles.js': 'export const loadLeagueControlStyles = () => {};',
  'state.js': '', 'constants.js': '', 'styles/confirm_dialog.css': '', 'styles/plan_window.css': '',
};

// Exercise the real DOM template, handlers and animations, but never start Firebase,
// play audio or make a network request. No pupil/teacher account is needed.
test.beforeEach(async ({ page }) => {
  const fixtures = new Map(modules.map(file => [file, src(file)]));
  const css = ['styles/office_wizards.css', 'styles/misc_end.css', 'styles/confirm_dialog.css'].map(src).join('\n');
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), file = url.pathname.slice(1);
    if (url.hostname !== 'gcq.test') return route.abort();
    if (!file) return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
      <meta name="viewport" content="width=device-width, initial-scale=1"><style>
      *{box-sizing:border-box}.fixed{position:fixed}.inset-0{inset:0}.flex{display:flex}
      .items-center{align-items:center}.justify-center{justify-content:center}.p-4{padding:1rem}
      ${css}
      .hidden{display:none!important}</style><button id="opener">Open</button>
      <div id="secretary-screen" class="hidden"></div><script type="module">
      import {baseModalsHTML} from '/templates/modals/base.js';
      import * as dialogs from '/ui/modals/base.js';
      document.body.insertAdjacentHTML('beforeend',baseModalsHTML);
      window.dialogs=dialogs;</script>` });
    if (fixtures.has(file) || Object.hasOwn(stubs, file)) return route.fulfill({
      contentType: 'application/javascript', body: fixtures.get(file) ?? stubs[file],
    });
    return route.abort();
  });
  await page.goto('http://gcq.test/');
  await page.waitForFunction(() => !!window.dialogs);
  await page.locator('#opener').focus();
});

test('one answer, even during exit; a follow-up stays open and restores keyboard focus', async ({ page }) => {
  await page.evaluate(() => {
    window.answers = 0;
    window.dialogs.showModal('First?', 'First message', () => {
      window.answers++;
      window.dialogs.showModal('Second?', 'Second message', () => {});
    });
  });
  await expect(page.getByRole('alertdialog')).toBeFocused();
  await page.evaluate(() => {
    const first = document.querySelector('#modal-confirm-btn');
    first.focus(); first.click(); first.click();
  });
  await expect(page.locator('#modal-title')).toHaveText('Second?');
  // Wait beyond the previous dialog's exit fallback.
  await page.waitForTimeout(425);
  await expect(page.getByRole('alertdialog')).toBeVisible();
  expect(await page.evaluate(() => window.answers)).toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await expect(page.locator('#opener')).toBeFocused();
});

test('a closing Office question cannot hide its teacher-side replacement', async ({ page }) => {
  await page.evaluate(() => {
    document.querySelector('#secretary-screen').classList.remove('hidden');
    window.dialogs.showModal('Office', 'Office message', () => {});
  });
  await expect(page.locator('#confirmation-modal')).toHaveClass(/office-modal/);
  await page.evaluate(() => {
    window.dialogs.hideModal('confirmation-modal');
    document.querySelector('#secretary-screen').classList.add('hidden');
    window.dialogs.showModal('Teacher', 'Teacher message', () => {});
  });
  await page.waitForTimeout(450);
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expect(page.locator('#confirmation-modal')).not.toHaveClass(/office-modal/);
  await expect(page.locator('#modal-title')).toHaveText('Teacher');
});

test('long typed confirmation can scroll without hiding either answer on short screens', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 320 });
  await page.evaluate(() => window.dialogs.showTypedConfirmationModal({
    title: 'Delete?', message: Array(50).fill('Please review this example text.').join('<br>'),
    expectedText: 'DELETE', onConfirm: () => { window.confirmed = true; },
  }));
  const input = page.getByRole('textbox'), ok = page.locator('#modal-confirm-btn');
  await expect(input).toBeFocused();
  await expect(ok).toBeDisabled();
  await expect(ok).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#modal-cancel-btn')).toBeInViewport({ ratio: 1 });
  const scrollable = await page.locator('#modal-message').evaluate(el => el.scrollHeight > el.clientHeight && el.clientHeight > 0);
  expect(scrollable).toBe(true);
  await input.fill('DELETE'); await ok.click();
  expect(await page.evaluate(() => window.confirmed)).toBe(true);
});

test('the first answer settles the question for both mouse and keyboard during its exit', async ({ page }) => {
  await page.evaluate(() => {
    window.answers = [];
    window.dialogs.showModal('Apply?', 'Example only', () => window.answers.push('yes'), 'Apply', 'Cancel', () => window.answers.push('no'));
  });
  await expect(page.getByRole('alertdialog')).toBeFocused();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.evaluate(() => {
    const yes = document.querySelector('#modal-confirm-btn'), no = document.querySelector('#modal-cancel-btn');
    yes.focus(); yes.click(); yes.click(); no.click();
  });
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.answers)).toEqual(['yes']);
  await expect(page.locator('#opener')).toBeFocused();
});

test('closing a typed dialog before the next paint does not steal focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(async () => {
    window.dialogs.showTypedConfirmationModal({
      title: 'Reset?', message: 'Example only', expectedText: 'RESET', onConfirm: () => {},
    });
    window.dialogs.hideModal('confirmation-modal');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await expect(page.locator('#opener')).toBeFocused();
});

// The app-wide rule (ui/windowMotion.js): a window grows out of the pressed button and folds back into it.
const watchCard = (page, selector) => page.evaluate(selector => {
  window.frames = [];
  const look = () => {
    const card = document.querySelector(selector);
    const box = card?.getClientRects().length ? card.getBoundingClientRect() : null;
    window.frames.push(box && { width: box.width, middle: box.left + box.width / 2, seen: +getComputedStyle(card).opacity });
    window.watching = requestAnimationFrame(look);
  };
  cancelAnimationFrame(window.watching);
  look();
}, selector);

test('a window built on the spot grows from the press and folds away, even when its sheet holds it', async ({ page }) => {
  await page.evaluate(async () => {
    const { popIn, popAway } = await import('/ui/windowMotion.js');
    const style = document.createElement('style');
    style.textContent = `@keyframes held { from { opacity: 0 } to { opacity: 1; transform: translate(-50%, -50%) } }
      #spot-card { position: absolute; left: 50%; top: 50%; width: 400px; height: 300px; transform: translate(-50%, -50%); animation: held 1ms both; background: gold }
      #opener { position: absolute; left: 10px; top: 10px }`;
    document.head.append(style);
    window.spot = { popIn, popAway, gone: 0 };
    document.querySelector('#opener').onclick = () => {
      document.body.insertAdjacentHTML('beforeend', '<div id="spot" class="fixed inset-0"><div id="spot-card" role="dialog">Hello</div></div>');
      popIn(document.querySelector('#spot'));
    };
  });
  await watchCard(page, '#spot-card');
  await page.locator('#opener').click();
  await page.waitForTimeout(700);
  const opening = (await page.evaluate(() => window.frames)).filter(Boolean);
  const middle = page.viewportSize().width / 2;
  expect(opening[0].width).toBeLessThan(300);
  expect(opening[0].middle).toBeLessThan(middle - 100); // towards the button, on the left
  expect(opening.at(-1).width).toBeCloseTo(400, 0);
  expect(opening.at(-1).middle).toBeCloseTo(middle, 0); // rests where its own sheet puts it

  await watchCard(page, '#spot-card');
  await page.evaluate(() => {
    const el = document.querySelector('#spot'), then = () => { window.spot.gone++; el.remove(); };
    window.spot.popAway(el, { then }); window.spot.popAway(el, { then });
  });
  await expect(page.locator('#spot')).toHaveCount(0);
  await page.waitForTimeout(100);
  const closing = (await page.evaluate(() => window.frames)).filter(Boolean);
  expect(closing.filter(f => f.seen > 0.02 && f.seen < 0.98).length).toBeGreaterThan(3); // it fades, it does not blink out
  expect(closing.at(-1).width).toBeLessThan(300);
  expect(await page.evaluate(() => window.spot.gone)).toBe(1);
});

test('Esc presses the X of the newest window only, and never throws typed words away at once', async ({ page }) => {
  await page.evaluate(() => {
    for (const id of ['under', 'over']) {
      document.body.insertAdjacentHTML('beforeend', `<div id="${id}" class="fixed inset-0 flex items-center justify-center hidden">
        <div class="pop-in" style="width:400px;height:300px;background:#fff"><button class="gcq-close" aria-label="Close">x</button><textarea></textarea></div></div>`);
      document.querySelector(`#${id} button`).onclick = () => window.dialogs.hideModal(id);
      window.dialogs.showAnimatedModal(id);
    }
  });
  await page.waitForTimeout(600);
  await page.locator('#over textarea').fill('A story not saved yet');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await expect(page.locator('#over')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#over')).toBeHidden();
  await expect(page.locator('#under')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#under')).toBeHidden();
});
