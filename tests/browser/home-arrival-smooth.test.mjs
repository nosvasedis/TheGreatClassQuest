// The way from the loading screen into Home, watched frame by frame in a real browser: nothing may blink, pop,
// jump or show before Lumi has settled on the header, whatever is added to Home or the header later on.
// The page is home-arrival-preview.html (the app's own modules, invented pupils, no database); its clock only moves
// when the test says so, so a slow computer sees the very same frames as a fast one. About a minute.
// Needs Playwright's Chromium (npx playwright install chromium); without it this file says so and is skipped.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let missing = '';
try {
    const { chromium } = require('@playwright/test');
    if (!existsSync(chromium.executablePath())) missing = 'Chromium is not installed: npx playwright install chromium';
} catch { missing = 'Playwright is not installed'; }

const DESKTOP = [1366, 650];
const PHONE = [390, 844];
const ARRIVALS = [
    ['a class, on the computer', 'cls=1', DESKTOP],
    ['the whole school, on the computer', 'time=17:20', DESKTOP],
    ['a free day at night, on the computer', 'day=6&time=21:30', DESKTOP],
    ['a weak laptop, the weather coming mid-light', 'low=1&sky=2700', DESKTOP],
    ['a class, on the phone', 'cls=1', PHONE],
    ['a free day at night, on the phone', 'day=6&time=21:30&sky=2300', PHONE],
];

// Each arrival has a browser of its own and its own clock, so how many run at once changes the minutes, never the frames.
const AT_ONCE = Math.max(3, Math.min(6, Math.floor(availableParallelism() / 3)));

describe('Lumi opens Home without a flicker', { skip: missing || false, concurrency: AT_ONCE, timeout: 280_000 }, () => {
    let server; let origin; let watch;
    before(async () => {
        watch = require('../../e2e/arrivalWatch.cjs');
        const { createServer } = await import('vite');
        const root = fileURLToPath(new URL('../..', import.meta.url));
        server = await createServer({ root, configFile: fileURLToPath(new URL('../../previews/home-arrival-preview.vite.mjs', import.meta.url)), logLevel: 'silent', server: { host: '127.0.0.1', port: 5320, strictPort: false } });
        await server.listen();
        origin = `http://127.0.0.1:${server.httpServer.address().port}`;
        await server.warmupRequest('/previews/home-arrival-preview.js');
    });
    after(() => server?.close());

    for (const [name, query, [width, height]] of ARRIVALS) {
        test(name, async () => {
            const seen = await watch.watchArrival(origin, { query, width, height });
            assert.deepEqual(seen.errors, []);
            assert.ok(seen.opened, 'Home never said it was open (gcq:home-open)');
            assert.ok(seen.seen > 100, `only ${seen.seen} pieces were seen: the watch is not looking at Home`);
            assert.deepEqual(watch.tellFaults(seen.faults), []);
        });
    }

    for (const [name, query, body, [width, height]] of [
        ['the sun, on the computer', 'time=11:00', 'sun', DESKTOP],
        ['the moon and stars, on the computer', 'time=21:45&date=2026-11-24', 'moon', DESKTOP],
        ['the moon and stars, on the phone', 'time=21:45&date=2026-11-24', 'moon', PHONE],
    ]) {
        test(`${name}: they stay where they are as the loading screen melts`, async () => {
            const { openSteppedPage } = require('../../e2e/steppedPage.cjs');
            const page = await openSteppedPage({ width, height });
            try {
                await page.goto(`${origin}/home-arrival-preview.html?late=0&${query}`);
                for (let i = 0; !(await page.ask("!!document.querySelector('.loading-screen-exit')")); i += 1) {
                    assert.ok(i < 600, 'the loading screen never left');
                    await page.step(50, { loading: true });
                }
                for (let i = 0; i < 12; i += 1) await page.step(25);
                const copies = await page.ask(`[...document.querySelectorAll('.gcq-heavens')].filter((el) => el.offsetWidth).map((el) => {
                    const way = el.querySelector('[data-body="${body}"]'); const at = way.firstElementChild.getBoundingClientRect(); const box = el.querySelector('svg').getBoundingClientRect();
                    return { shown: getComputedStyle(way).opacity, stars: getComputedStyle(el.querySelector('.gcq-stars')).opacity, light: [...el.querySelectorAll('.gcq-stars svg')].map((svg) => Number(getComputedStyle(svg).opacity).toFixed(2)).join(),
                        x: at.x, y: at.y, size: at.width, left: box.x, top: box.y, wide: box.width, high: box.height };
                })`);
                assert.equal(copies.length, 2, 'the loading screen has one sky, Home the other');
                const [screen, home] = copies;
                assert.equal(home.shown, '1');
                for (const same of ['shown', 'stars', 'light']) assert.equal(screen[same], home[same], same);
                for (const place of ['x', 'y', 'size', 'left', 'top', 'wide', 'high']) assert.ok(Math.abs(screen[place] - home[place]) < 1, `${place}: ${screen[place]} becomes ${home[place]}`);
            } finally { await page.close(); }
        });
    }

    test('the watch itself sees a blink, a pop, a jump and an early piece, and leaves a soft entrance alone', async () => {
        const { openSteppedPage } = require('../../e2e/steppedPage.cjs');
        const page = await openSteppedPage({ width: 600, height: 400, init: watch.WATCH });
        try {
            await page.goto('data:text/html,<main style="position:relative"><p>blinks</p><p>jumps</p><p style="opacity:0">pops</p><p style="opacity:0">soft</p></main>');
            for (let i = 0; i < 4; i += 1) await page.step(25, { loading: true });
            await page.ask(`window.empty = false; window.ps = document.querySelectorAll('p'); window.w = startSmoothWatch({ stepped: true, roots: ['main'], emptyWhile: () => window.empty }); 1`);
            const run = async (code, frames = 3) => { await page.ask(`${code}; 1`); for (let i = 0; i < frames; i += 1) { await page.step(25); await page.ask('window.w.tick()'); } };
            await run('0');
            await run("ps[0].style.opacity = '0'", 1);
            await run("ps[0].style.opacity = '1'");
            await run("ps[1].style.cssText = 'position:relative;left:60px'");
            await run("ps[2].style.opacity = '1'");
            await run("ps[3].style.opacity = '1'; ps[3].animate([{ opacity: 0 }, { opacity: 1 }], 500)", 24);
            const found = await page.ask('w.faults.map((f) => `${f.what} ${f.words}`)');
            for (const fault of ['blink blinks', 'jump jumps', 'pop pops']) assert.ok(found.includes(fault), `${fault} was missed: ${found}`);
            assert.ok(!found.some((f) => f.endsWith('soft')), String(found));
            await run('empty = true');
            assert.ok((await page.ask('w.faults.map((f) => f.what)')).includes('early'));
        } finally { await page.close(); }
    });
});
