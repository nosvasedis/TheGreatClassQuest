import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heavensAt, moonPosition, paintedPlace, sunPosition } from '../features/heavensPlan.mjs';
import { approxSunTimes } from '../features/skyMemory.mjs';
import { heavensHtml, starsHtml } from '../ui/heavens.js';

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const MINUTE = 60000;

test('the sun stands on the horizon at sunrise and sunset, and due south at noon', () => {
    for (const day of [Date.UTC(2026, 5, 21, 9), Date.UTC(2026, 11, 21, 9), Date.UTC(2026, 2, 20, 9)]) {
        const { sunrise, sunset } = approxSunTimes(day);
        near(sunPosition(sunrise).altitude, -0.8, 0.7, 'sunrise');
        near(sunPosition(sunset).altitude, -0.8, 0.7, 'sunset');
        near(sunPosition((sunrise + sunset) / 2).azimuth, 0, 1.5, 'noon');
    }
});

test('a full moon stands opposite the sun, a new one beside it', () => {
    const full = Date.UTC(2026, 10, 24, 15); // full moon on 24 November 2026, 14:53 UTC
    near(moonPosition(full).altitude, -sunPosition(full).altitude, 7, 'full moon');
    const fresh = Date.UTC(2026, 10, 9, 7); // new moon on 9 November 2026, 07:02 UTC
    near(moonPosition(fresh).altitude, sunPosition(fresh).altitude, 7, 'new moon');
});

test('both cross the painted sky from left to right, in steps too small to see', () => {
    const { sunrise, sunset } = approxSunTimes(Date.UTC(2026, 10, 3, 9));
    const scene = { sun: true, moon: true, stars: true };
    let last = null;
    for (let at = sunrise + 10 * MINUTE; at < sunset - 10 * MINUTE; at += MINUTE / 4) {
        const { sun } = heavensAt(at, { scene });
        if (last) {
            assert.ok(sun.x > last.x);
            assert.ok((sun.x - last.x) * 1920 < 1 && Math.abs(sun.up - last.up) * 500 < 1, `a jump at ${new Date(at).toISOString()}`);
        }
        last = sun;
    }
    assert.ok(paintedPlace({ altitude: 75, azimuth: 0 }).up > paintedPlace({ altitude: 28, azimuth: 0 }).up, 'higher in summer');
});

test('nothing shows that the clouds or the horizon hide', () => {
    const noon = Date.UTC(2026, 10, 3, 10);
    assert.equal(heavensAt(noon, { scene: { sun: false } }).sun.shown, false);
    assert.equal(heavensAt(noon, { scene: { sun: true } }).sun.shown, true);
    assert.equal(heavensAt(Date.UTC(2026, 10, 3, 19, 30), { scene: { moon: true } }).moon.shown, false, 'the moon is not up');
    assert.equal(heavensAt(noon, {}).stars, '0');
    assert.equal(heavensAt(noon, { scene: { stars: true } }).stars, 'dim');
});

test('every copy of the sky has the very same stars, and no stardust falls as Lumi flies', () => {
    assert.ok(heavensHtml().includes(starsHtml()));
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    for (const path of ['templates/app/header.js', 'templates/roles.js', 'mobile/templates.js']) assert.match(read(path), /header-night-stars[^\n]*\$\{starsHtml\(\)\}/, path);
    assert.doesNotMatch(read('templates/loading.js'), /stardust-veil|loading-stardust|courier__dust/);
    assert.match(read('templates/loading.js'), /gcq-lumi-courier__trail/);
});
