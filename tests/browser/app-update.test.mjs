// The app lives through deploys in a real browser: the real app with an invented school (app-update-preview.vite.mjs),
// its real service worker, and a site that changes under it like the live one (e2e/updateSite.cjs). About a minute.
// Needs Playwright's Chromium (npx playwright install chromium); without it this file says so and is skipped.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let missing = '';
try {
    const { chromium } = require('@playwright/test');
    if (!existsSync(chromium.executablePath())) missing = 'Chromium is not installed: npx playwright install chromium';
} catch { missing = 'Playwright is not installed'; }

const DESKTOP = { viewport: { width: 1366, height: 650 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const GIFT = '.gcq-update-ready-button:visible';

/**
 * On every page: the prompts of a first visit answered, the loading valley's edges watched on every frame, and, while
 * an update is taken, where its village stands (kept across the reload).
 */
function watchPage() {
    try { localStorage.setItem('gcq_device_cache_choice_v1', 'shared'); } catch { /* not a page of ours */ }
    window.__bare = [];
    let awaited = Boolean(sessionStorage.getItem('gcq-update-scene'));
    const places = JSON.parse(sessionStorage.getItem('test-places') || '[]');
    const note = (place) => { if (JSON.stringify(places.at(-1)) !== JSON.stringify(place)) { places.push(place); sessionStorage.setItem('test-places', JSON.stringify(places)); } };
    const look = () => {
        const screen = document.querySelector('#app-root #loading-screen:not(.hidden)');
        const land = screen?.querySelector('.loading-land__view .story-land');
        if (land && land.offsetWidth) {
            const { left, right } = land.getBoundingClientRect();
            if (left > 1 || right < window.innerWidth - 1) window.__bare.push([Math.round(left), Math.round(right)]);
        }
        const held = document.querySelector('#gcq-held-scene .story-land');
        const taken = held || (screen?.matches('.loading-updating, .loading-from-update') && land);
        if (taken) {
            for (const el of new Set([taken, screen && land].filter(Boolean))) {
                const { left, top, width } = el.getBoundingClientRect();
                note([left, top, width].map((n) => Math.round(n * 10) / 10));
            }
            awaited = false;
        } else if (awaited) note('a frame without the valley');
        requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
}

describe('a new version reaches an open page', { skip: missing || false, timeout: 300_000 }, () => {
    let sharedSite;
    before(async () => {
        const { openSite } = require('../../e2e/updateSite.cjs');
        sharedSite = await openSite();
    });
    after(() => sharedSite?.close());

    /** A visitor with the app open and its worker in charge, on a site of their own (they deploy at different moments). */
    async function visit(t, options) {
        const site = await sharedSite.another();
        // Otherwise previous visitors keep animating until the whole suite ends, stealing
        // compositor frames from the next foreground tab (particularly on software-rendered CI).
        t.after(() => site.close());
        const context = await site.visitor(options);
        await context.addInitScript(watchPage);
        const open = async () => {
            const page = await context.newPage();
            const seen = { page, loads: 0 };
            page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) seen.loads += 1; });
            await page.goto(site.origin);
            await opened(page);
            return seen;
        };
        return { site, context, open };
    }
    const opened = async (page) => {
        await page.waitForFunction(() => document.getElementById('loading-screen')?.classList.contains('hidden') && navigator.serviceWorker.controller, null, { polling: 150, timeout: 40_000 });
    };
    const look = (page) => page.evaluate(() => window.dispatchEvent(new Event('focus')));
    const build = (page) => page.evaluate(() => window.__GCQ_BUILD_ID__.slice(-1));
    /** Browsers put a worker with nothing to do to sleep after half a minute, so that is how a press usually finds it. */
    const letWorkerSleep = async (page) => {
        const devtools = await page.context().newCDPSession(page);
        const workers = new Map();
        devtools.on('ServiceWorker.workerVersionUpdated', ({ versions }) => versions.forEach((version) => workers.set(version.versionId, version)));
        await devtools.send('ServiceWorker.enable');
        await page.waitForTimeout(300);
        const running = [...workers.values()].filter(({ status }) => status === 'activated');
        assert.equal(running.length, 1, 'the worker in charge was found');
        await devtools.send('ServiceWorker.stopWorker', { versionId: running[0].versionId });
        await devtools.detach();
    };
    const noBareEdge = async (page) => assert.deepEqual(await page.evaluate(() => window.__bare), [], 'the valley must reach both edges of the screen on every frame');

    /** From the press until the app is back, through the reload, the village never moves or changes size. */
    const villageStoodStill = async (page) => {
        const places = await page.evaluate(() => { const all = JSON.parse(sessionStorage.getItem('test-places') || '[]'); sessionStorage.removeItem('test-places'); return all; });
        assert.ok(places.length, 'the valley was watched');
        assert.ok(!places.includes('a frame without the valley'), 'the new page paints nothing before the valley is there');
        const spread = [0, 1, 2].map((i) => Math.max(...places.map((p) => p[i])) - Math.min(...places.map((p) => p[i])));
        assert.ok(Math.max(...spread) <= 1, `the village moved: ${JSON.stringify(places.slice(0, 12))}`);
        return places.at(-1);
    };

    describe('two visitors side by side', { concurrency: 2 }, () => {
        test('the gift is pressed once, on the computer: one reload, the same tab, no bare edge, no gift left', async (t) => {
            const { site, open } = await visit(t, DESKTOP);
            const seen = await open();
            const { page } = seen;
            await noBareEdge(page);
            assert.equal(seen.loads, 1, 'the first worker of a browser must not reload the page');
            await page.locator('.nav-button[data-tab="award-stars-tab"]').first().evaluate((el) => el.click());
            await page.waitForSelector('#award-stars-tab:not(.hidden)');
            site.deploy(2);
            await look(page);
            await page.waitForSelector(GIFT, { timeout: 30_000 });
            assert.equal(seen.loads, 1);
            await page.waitForTimeout(2300);
            await page.locator(GIFT).click();
            await page.waitForFunction(() => window.__GCQ_BUILD_ID__?.endsWith('2'), null, { timeout: 20_000 });
            // The old version's valley is up before the new one has drawn its own.
            await opened(page);
            assert.equal(seen.loads, 2, 'one reload for one press');
            await noBareEdge(page);
            await villageStoodStill(page);
            assert.ok(await page.locator('#award-stars-tab').isVisible(), 'back on the tab from before');
            assert.equal(await page.locator('#gcq-held-scene').count(), 0);
            await look(page);
            await page.waitForTimeout(2500);
            assert.equal(await page.locator('.gcq-update-ready-button').count(), 0, 'nothing newer: no gift');
            assert.equal(await page.evaluate(() => sessionStorage.getItem('gcq-update-arrival')), null);
        });

        test('a plain refresh brings the new version, on the phone: the waiting worker moves in without a gift or a reload', async (t) => {
            const { site, open } = await visit(t, PHONE);
            const seen = await open();
            const { page } = seen;
            await noBareEdge(page);
            site.deploy(2);
            await look(page);
            await page.waitForSelector(GIFT, { timeout: 30_000 });
            await page.reload();
            await opened(page);
            assert.equal(await build(page), '2');
            // Soon, not after the half minute Chrome takes when it has lost the invitation (ui/appUpdate.js#oldWorkerAside).
            let waiting = true;
            for (let i = 0; i < 40 && waiting; i += 1) {
                await page.waitForTimeout(500);
                waiting = await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting));
            }
            assert.equal(waiting, false, 'the new worker has moved in');
            await page.waitForTimeout(3000);
            assert.equal(await page.locator('.gcq-update-ready-button').count(), 0, 'the page is the newest already');
            assert.equal(seen.loads, 2);
            await noBareEdge(page);
            // The next version is offered as ever, and taken.
            site.deploy(3);
            await look(page);
            await page.waitForSelector(GIFT, { timeout: 30_000 });
            await page.waitForTimeout(2300);
            await page.locator(GIFT).click();
            await page.waitForFunction(() => window.__GCQ_BUILD_ID__?.endsWith('3'), null, { timeout: 20_000 });
            await opened(page);
            assert.equal(seen.loads, 3);
            await noBareEdge(page);
            await villageStoodStill(page);
        });

    });

    // Keep the two-tab retention scenario separate from the animated visitors above. It
    // needs both genuine tabs, but not unrelated browsers competing for compositor frames.
    test('another tab takes the update: this one never reloads, keeps working and gets its own gift', async (t) => {
        // Calm motion: this is about files that outlive two deploys. Without a graphics card (GitHub's machines) the full
        // scenery on several tabs froze the browser's software drawing. The first test above keeps the full motion.
        const { site, open } = await visit(t, { ...DESKTOP, reducedMotion: 'reduce' });
        const bringForward = async (page) => {
            await page.bringToFront();
            await page.waitForFunction(() => document.visibilityState === 'visible' && document.hasFocus(), null, { polling: 150 });
        };
        const quiet = await open();
        // Its version's files come in once it is quiet; what it needs later is then here although the site has moved on.
        await quiet.page.evaluate(async () => {
            const { active } = await navigator.serviceWorker.getRegistration();
            active.postMessage({ type: 'SETTLED', build: window.__GCQ_BUILD_ID__, keep: true });
        });
        const chunk = await quiet.page.evaluate(async () => {
            const { files } = await (await fetch('./build-files.json')).json();
            const name = files.find((file) => /\/pdf\.min-.*\.js$/.test(file));
            for (let i = 0; i < 80; i += 1) {
                if (await caches.match(new URL(name, location.href).href)) return name;
                await new Promise((resolve) => { setTimeout(resolve, 500); });
            }
            return 'never kept';
        });
        const busy = await open();
        site.deploy(2);
        await look(busy.page);
        // Delivery and installation are independent. This scenario targets
        // cross-version cache retention, so explicitly finish installing the worker.
        await busy.page.waitForSelector(GIFT, { timeout: 40_000 });
        await busy.page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
            null, { polling: 150, timeout: 70_000 });
        await busy.page.waitForTimeout(2300);
        await letWorkerSleep(busy.page);
        await bringForward(busy.page);
        await busy.page.locator(GIFT).click();
        await busy.page.waitForFunction(() => window.__GCQ_BUILD_ID__?.endsWith('2'), null, { polling: 150, timeout: 30_000 });
        await bringForward(quiet.page);
        await quiet.page.waitForSelector(GIFT, { timeout: 20_000 });
        assert.equal(quiet.loads, 1, 'a page never reloads by itself under a teacher');
        assert.equal(await build(quiet.page), '1');
        assert.match(await quiet.page.evaluate(async (name) => (await fetch(name)).headers.get('content-type'), chunk), /javascript/, 'the old version still has its files');
        // A second deployment while the original v1 teacher keeps working. A
        // synthetic focus event alone does not make a background page visible.
        await bringForward(busy.page);
        await opened(busy.page);
        site.deploy(3);
        // Wait for a real scheduled check if an earlier focus was coalesced.
        await busy.page.waitForTimeout(5100);
        await look(busy.page);
        // Delivery and installation are independent. This scenario targets
        // cross-version cache retention, so explicitly finish installing the worker.
        await busy.page.waitForSelector(GIFT, { timeout: 40_000 });
        await busy.page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
            null, { polling: 150, timeout: 70_000 });
        await busy.page.waitForTimeout(2300);
        await bringForward(busy.page);
        await busy.page.locator(GIFT).click();
        await busy.page.waitForFunction(() => window.__GCQ_BUILD_ID__?.endsWith('3'), null, { polling: 150, timeout: 30_000 });
        assert.equal(await build(quiet.page), '1');
        assert.match(await quiet.page.evaluate(async (file) => (await fetch(file)).headers.get('content-type'), chunk), /javascript/);
        const missing = await quiet.page.evaluate(async () => {
            const r = await fetch('./assets/absent-12345678.js');
            return [r.status, r.headers.get('content-type')];
        });
        assert.equal(missing[0], 404);
        assert.doesNotMatch(missing[1] || '', /html/);
        // A file that is gone after all: still no reload.
        await quiet.page.evaluate(() => { Promise.reject(new TypeError('Failed to fetch dynamically imported module: x')); });
        await quiet.page.waitForTimeout(1500);
        assert.equal(quiet.loads, 1);
    });

    // Alone, after the others: the flight draws the whole village, and machines without a graphics card have no room for more.
    test("the gift is pressed as Home flies into a class's house: the valley does not take up that zoom", async (t) => {
        const { site, open } = await visit(t, DESKTOP);
        const { page } = await open();
        const choose = async (name) => {
            // Not by the mouse: the clouds bob, and on a slow machine they never stand still long enough for it.
            await page.locator('#header-class-selector-btn').evaluate((el) => el.click());
            await page.waitForFunction((words) => {
                const panel = document.getElementById('header-class-selector-panel');
                [...panel.querySelectorAll('.csky-tile, .csky-bead')].find((el) => el.textContent.includes(words))?.click();
                return panel.classList.contains('is-picking');
            }, name, { timeout: 20_000, polling: 100 });
        };
        const flying = (yes) => page.waitForFunction((want) => Boolean(document.querySelector('.hh__world[data-flying]')) === want, yes, { timeout: 20_000, polling: 50 });
        // Once before the deploy, so the house's own files are here.
        await choose('Sky Foxes');
        await flying(true);
        await flying(false);
        await choose('General');
        await flying(true);
        await flying(false);
        site.deploy(2);
        await look(page);
        await page.waitForSelector(GIFT, { timeout: 30_000 });
        await page.waitForTimeout(2300);
        await choose('Sky Foxes');
        await flying(true);
        await page.locator(GIFT).evaluate((el) => el.click());
        await page.waitForFunction(() => window.__GCQ_BUILD_ID__?.endsWith('2'), null, { timeout: 20_000 });
        await opened(page);
        await noBareEdge(page);
        const [, , width] = await villageStoodStill(page);
        assert.equal(Math.round(width), DESKTOP.viewport.width);
        assert.match(await page.locator('#header-class-selector-text').innerText(), /Sky Foxes/, 'the class chosen before is open again');
    });
});
