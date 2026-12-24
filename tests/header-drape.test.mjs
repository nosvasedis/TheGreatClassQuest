import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESKTOP_PINS, PHONE_PINS, bandPath, clothMask, clothPath, cordPath, drapeHtml } from '../ui/headerDrape.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the cord hangs from every star and runs past both edges of the header', () => {
    for (const pins of [DESKTOP_PINS, PHONE_PINS]) {
        const cord = cordPath(pins);
        for (const x of pins) assert.ok(cord.includes(` ${x * 10} 3`), `the cord is pinned at ${x}%`);
        const xs = [...cord.matchAll(/(-?[\d.]+) 3(?=Q|$)/g)].map((m) => Number(m[1]));
        assert.ok(Math.min(...xs) <= 0, 'starts at or before the left edge');
        assert.ok(Math.max(...xs) >= 1000, 'ends at or after the right edge');
        assert.equal(clothPath(pins).startsWith(cord), true, 'the cloth ends exactly on the cord');
        assert.match(bandPath(pins, 4), /Z$/);
    }
});

test('the stylesheets cut the sky with the same drape the cord follows', () => {
    assert.ok(read('styles/header_flourish.css').includes(clothMask(DESKTOP_PINS)), 'desktop --drape is out of step with ui/headerDrape.mjs');
    assert.ok(read('mobile/styles/chrome.css').includes(clothMask(PHONE_PINS)), 'phone --drape is out of step with ui/headerDrape.mjs');
});

test('the stars sit on the pins, and the cord keeps the class the Award sky unwraps', () => {
    const beads = (src) => [...src.matchAll(/--x: (\d+)%/g)].map((m) => Number(m[1]));
    const without50 = (pins) => pins.filter((x) => x !== 50);
    for (const x of without50(DESKTOP_PINS)) assert.ok(beads(read('templates/app/header.js')).includes(x), `desktop star at ${x}%`);
    for (const x of without50(PHONE_PINS)) assert.ok(beads(read('mobile/templates.js')).includes(x), `phone star at ${x}%`);
    assert.match(drapeHtml(DESKTOP_PINS, 'gcq-header-trim__thread'), /^<span class="gcq-header-trim__thread">/);
});
