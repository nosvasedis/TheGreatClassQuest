// Plays home-arrival-preview.html frame by frame (e2e/steppedPage.cjs) with the watch of tools/smoothWatch.js on it.
// Used by tests/browser/home-arrival-smooth.test.mjs. By hand, with the preview served on 5197:
//   node e2e/arrivalWatch.cjs "cls=1" 390 844
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { openSteppedPage } = require('./steppedPage.cjs');

const WATCH = `${readFileSync(join(__dirname, '../tools/smoothWatch.js'), 'utf8').replace(/^export /gm, '')};window.startSmoothWatch = startSmoothWatch;`;
const FRAME_MS = 25;
/** While the loading film plays nothing of Home can be seen and nothing is judged, so the clock goes in bigger steps. */
const FILM_MS = 150;
/** The sky with its stars and the painted land are there from the start; Lumi's own trail and the rolling quote move by themselves. */
const SCENERY = '.gcq-heavens__sun, .gcq-heavens__moon, .gcq-heavens__moon svg, .gcq-stars, .gcq-stars svg, .award-header-atmosphere, .greeting-panel, .m-header--teacher, .m-header__glow, .hv-page, .hv-pic';
const ALIVE = '.gcq-pixie-lane, .gcq-quote__track, .hr-art';

async function watchArrival(origin, { query = '', width = 1366, height = 650 } = {}) {
  const page = await openSteppedPage({ width, height, init: WATCH });
  try {
    await page.goto(`${origin}/home-arrival-preview.html?${query}`);
    const has = (what) => page.ask(`!!window.__pvLog?.some((entry) => entry[0] === '${what}')`);
    let watching = false; let lifted = false;
    for (let i = 0; !(await has('hidden')); i += 1) {
      if (i > 600) throw new Error(`The loading screen never left. ${page.errors.join(' | ')}`);
      await page.step(lifted ? 50 : FILM_MS, { loading: true });
      lifted ||= await has('liftoff');
      if (!watching && await has('exit')) {
        watching = true;
        await page.ask(`window.__watch = startSmoothWatch({ stepped: true, roots: ['#app-screen'], ignore: '${ALIVE}', scenery: '${SCENERY}',
          camera: () => (document.querySelector('.hh__world[data-flying]') ? '.hh, .hv-land, .hv-box, .hr' : ''),
          emptyWhile: () => document.documentElement.classList.contains('is-lumi-on-her-way') }); 1`);
      }
    }
    // Until Home is open, and on through everything that still arrives or settles after it.
    let after = 0;
    for (let i = 0; i < 300 && after < 85; i += 1) {
      await page.step(FRAME_MS);
      await page.ask('window.__watch.tick()');
      if (await has('open')) after += 1;
    }
    const { log, watch } = await page.ask('({ log: window.__pvLog, watch: window.__watch.stop() })');
    return { ...watch, errors: page.errors, log: log.map(([what, at]) => `${what} ${at}`), opened: after > 0 };
  } finally {
    await page.close();
  }
}

/** One line per fault, for a message a person can read. */
const tellFaults = (faults) => faults.map((f) => `${f.what} at ${f.clock} ms: ${f.name} "${f.words}" (${f.place}) ${JSON.stringify({ from: f.from, to: f.to, low: f.low, px: f.px })}`);

module.exports = { watchArrival, tellFaults, WATCH };

if (require.main === module) {
  const [query, width = 1366, height = 650] = process.argv.slice(2);
  watchArrival('http://127.0.0.1:5197', { query, width: Number(width), height: Number(height) }).then(({ faults, ...rest }) => {
    console.log(JSON.stringify(rest)); console.log(tellFaults(faults).join('\n') || 'smooth');
  }).catch((error) => { console.error(error); process.exitCode = 1; });
}
