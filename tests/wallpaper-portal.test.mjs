import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Normalise line endings: a Windows checkout (core.autocrlf) turns \n into \r\n, and the
// multi-line source checks below are written with \n.
const readSource = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const portal = readSource('../ui/wallpaperPortal.js');
const wallpaper = readSource('../ui/wallpaper.js');

const closeBody = portal.slice(portal.indexOf('export async function playPortalClose'));

test('the app sleeps behind the wall and is awake again before the way back measures Home', () => {
    assert.match(readFileSync(new URL('../styles/projector.css', import.meta.url), 'utf8'), /body\.projector-resting #app-screen \{ content-visibility: hidden; \}/);
    // Once in the reduced-motion path, once in the flight, and always before Home is measured.
    assert.equal(closeBody.match(/onWake\?\.\(\);/g).length, 2);
    assert.ok(closeBody.lastIndexOf('onWake?.();') < closeBody.indexOf('buildStage('));
    // Whatever goes wrong on the way back, the app never stays asleep.
    assert.match(wallpaper, /\.catch\(\(\) => \{\s*portalBusy = false;\s*wakeApp\(\);/);
});

test('toggle ignores presses while the portal is animating', () => {
    assert.match(wallpaper, /if \(portalBusy\) return;/);
});
