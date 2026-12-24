import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Normalise line endings: a Windows checkout (core.autocrlf) turns \n into \r\n, and the
// multi-line source checks below are written with \n.
const readSource = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const portal = readSource('../ui/wallpaperPortal.js');
const wallpaper = readSource('../ui/wallpaper.js');
const css = readSource('../styles/wallpaper_sky.css');

const openBody = portal.slice(portal.indexOf('export async function playPortalOpen'), portal.indexOf('export async function playPortalClose'));
const closeBody = portal.slice(portal.indexOf('export async function playPortalClose'));

test('portal exports an opening and a closing and wallpaper.js uses both', () => {
    assert.match(portal, /export async function playPortalOpen/);
    assert.match(portal, /export async function playPortalClose/);
    assert.match(wallpaper, /playPortalOpen\(wallpaperEl, \{ onCovered: enterProjectorMode \}\)/);
    assert.match(wallpaper, /playPortalClose\(wallpaperEl, \{ onWake: wakeApp \}\)/);
});

test('projector page styles (they hide the header) wait until Home is covered', () => {
    const opening = wallpaper.slice(wallpaper.indexOf('if (isHidden) {'), wallpaper.indexOf('} else {', wallpaper.indexOf('if (isHidden) {')));
    assert.doesNotMatch(opening, /^\s*document\.body\.classList\.add\('projector-mode'\);/m);
    assert.ok(portal.indexOf("wallEl.style.visibility = '';\n    onCovered?.();") > 0);
});

test('the app sleeps behind the wall and is awake again before the way back measures Home', () => {
    assert.match(readFileSync(new URL('../styles/projector.css', import.meta.url), 'utf8'), /body\.projector-resting #app-screen \{ content-visibility: hidden; \}/);
    // Once in the reduced-motion path, once in the flight, and always before Home is measured.
    assert.equal(closeBody.match(/onWake\?\.\(\);/g).length, 2);
    assert.ok(closeBody.lastIndexOf('onWake?.();') < closeBody.indexOf('buildStage('));
    // Whatever goes wrong on the way back, the app never stays asleep.
    assert.match(wallpaper, /\.catch\(\(\) => \{\s*portalBusy = false;\s*wakeApp\(\);/);
});

test('nothing melts or glides on the whole wall, only on the sky itself', () => {
    const sky = readFileSync(new URL('../styles/sky_weather.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    for (const [, selector, body] of sky.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (/#dynamic-wallpaper-screen\s*(,|$)/.test(selector.trim())) assert.doesNotMatch(body, /transition:/, selector);
    }
});

test('toggle ignores presses while the portal is animating', () => {
    assert.match(wallpaper, /if \(portalBusy\) return;/);
});

test('the flight never leaves before its land is unpacked, so no stretch of it is ever empty', () => {
    for (const body of [openBody, closeBody]) {
        assert.ok(body.indexOf('landIsReady(') > 0);
        assert.ok(body.indexOf('landIsReady(') < body.indexOf('buildStage('));
        assert.ok(body.indexOf('hangRealm(') < body.indexOf('buildStage('), "the wallpaper's own picture hangs before it is copied");
    }
    assert.match(openBody, /if \(!landed \|\| prefersReducedMotion\(\)\)/, 'no land: a plain fade instead');
    assert.match(css, /\.wp-stretch__glade/);
    assert.match(readSource('../features/home.js'), /warmPortal\(\)/, 'the pictures are unpacked while Home rests');
});

test('the village stands exactly where Home shows it, and the wallpaper lies at the other end', () => {
    assert.match(portal, /function measureVillage\(/);
    assert.match(portal, /function measureRealm\(/);
});

test('full screen is settled before anything is measured', () => {
    assert.ok(openBody.indexOf('await enterFullscreen()') < openBody.indexOf('buildStage('));
    assert.ok(closeBody.indexOf('leaveFullscreen()') < closeBody.indexOf('buildStage('));
});

test('foreground only fades and comes into focus, it never moves or resizes', () => {
    const arrive = openBody.slice(openBody.indexOf('const arrive'), openBody.indexOf('await settle(arrive)'));
    assert.ok(arrive.length > 0);
    assert.doesNotMatch(arrive, /transform|scale|translate/);
});

test('the stage is laid out unseen before the flight, and goes only after it has come to rest', () => {
    for (const body of [openBody, closeBody]) {
        assert.ok(body.indexOf('buildStage(') < body.indexOf('fly('));
        assert.ok(body.indexOf('await settle(flight)') < body.indexOf('set.stage.remove()'));
    }
});

test("Home's words step aside for the flight and come back with it", () => {
    assert.match(openBody, /homeWords\(set\.village\)/);
    assert.match(closeBody, /holdHidden\(words\)/);
});

test("holds never overwrite the foreground's inline opacity (the quote sets its own)", () => {
    const writes = portal.match(/[\w.]+\.style\.opacity/g) || [];
    assert.ok(writes.every((w) => w === 'stage.style.opacity'), writes.join(', '));
});

test('the flight never animates a clip-path (browsers may run those on the GPU, where they flicker)', () => {
    assert.doesNotMatch(portal, /animate\([^;]*clipPath/s);
    assert.match(css, /\.is-journeying :is\(#wall-center-hub/);
});

test('Esc from full screen closes the projector smoothly instead of half-closing it', () => {
    assert.match(portal, /navigator\.keyboard\?\.lock\?\.\(\['Escape'\]\)/);
    assert.match(wallpaper, /addEventListener\('fullscreenchange', handleWallFullscreenChange\)/);
    assert.match(wallpaper, /function handleWallFullscreenChange\(\) \{\n\s+if \(document\.fullscreenElement \|\| !isRunning \|\| portalBusy \|\| fullscreenSwitching\) return;\n\s+toggleWallpaperMode\(\);/);
});

test('a resize keeps the showing card in its region and glides it there', () => {
    assert.match(wallpaper, /keepRegion: refit \? el\.dataset\.region : ''/);
    assert.match(wallpaper, /refitFloatingCard\(\{ glide: true \}\)/);
});

test('only the light stage moves, never the wallpaper itself', () => {
    assert.doesNotMatch(portal, /wallEl\.style\.(transform|clipPath|transformOrigin)/);
    assert.match(css, /\.wp-stage \{[^}]*position: fixed/);
    // The wallpaper is switched on and off only behind the stage's opaque sky.
    assert.match(openBody, /await wait\(FLIGHT_MS \* SCORE\.change\);[\s\S]*?wallEl\.style\.visibility = '';/);
    assert.match(closeBody, /await wait\(RETURN_MS \* \(1 - SCORE\.change\)\);\n\s*wallEl\.style\.visibility = 'hidden';/);
});

test('reduced motion skips the journey', () => {
    assert.match(portal, /prefersReducedMotion\(\)/);
});
