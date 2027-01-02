// A page whose clock only moves when we say so: timers, requestAnimationFrame and CSS animations all stand still
// between two steps. A slow computer therefore sees the very same frames as a fast one, and a flash of a single
// frame is found every time. Chromium's headless shell only.
const { chromium } = require('@playwright/test');

const FLAGS = ['--enable-begin-frame-control', '--run-all-compositor-stages-before-draw', '--disable-new-content-rendering-timeout',
  '--disable-threaded-animation', '--disable-threaded-scrolling', '--disable-checker-imaging', '--disable-image-animation-resync'];

async function openSteppedPage({ width, height, init }) {
  // The school's own time zone: the sky is drawn for Athens, and on a computer set to UTC its sun would be down by 17:20.
  const browser = await chromium.launch({ args: FLAGS });
  const page = await browser.newPage({ viewport: { width, height }, timezoneId: 'Europe/Athens' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error.message)));
  // Fonts come from the web: without them the measured widths only differ a little.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
  if (init) await page.addInitScript(init);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Runtime.enable');
  const { virtualTimeTicksBase: base } = await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
  let clock = 0;

  /** Moves the page's clock on by `ms` and draws one frame. `loading`: files on their way hold the clock. */
  async function step(ms, { loading = false, shot = false } = {}) {
    clock += ms;
    const spent = new Promise((resolve) => { cdp.once('Emulation.virtualTimeBudgetExpired', resolve); });
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: loading ? 'pauseIfNetworkFetchesPending' : 'advance', budget: ms, maxVirtualTimeTaskStarvationCount: 100000 });
    await spent;
    const frame = await cdp.send('HeadlessExperimental.beginFrame', { frameTimeTicks: base + clock, interval: ms, ...(shot ? { screenshot: { format: 'jpeg', quality: 80 } } : {}) });
    return frame.screenshotData ? Buffer.from(frame.screenshotData, 'base64') : null;
  }

  async function ask(expression) {
    const answer = await cdp.send('Runtime.evaluate', { expression, returnByValue: true });
    if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description || answer.exceptionDetails.text);
    return answer.result.value;
  }

  return {
    errors, step, ask,
    goto: (url) => cdp.send('Page.navigate', { url }),
    close: () => browser.close(),
  };
}

module.exports = { openSteppedPage };
