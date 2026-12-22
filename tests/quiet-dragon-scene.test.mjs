// The Quiet Dragon's stage is built from pictures made by tools/quiet-dragon-art/render.mjs.
// These checks catch a picture that was renamed, forgotten or grown too heavy for a school line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PLACES, ANCHORS } from '../ui/quietDragonLayers.mjs';
import { DRAGON_PICTURES, picturesWhole } from '../ui/quietDragonPictures.js';
import { quietDragonHtml } from '../ui/quietDragonArt.js';
import { lairBackHtml, lairFrontHtml, journeyHtml } from '../ui/quietDragonCave.js';
import { HOARD_PIECES } from '../features/quietDragonCore.mjs';

const dir = new URL('../assets/quiet-dragon/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.webp')).map((f) => f.replace('.webp', '')).sort();

test('every picture on disk is listed, and every listed picture is on disk', () => {
    assert.deepEqual(Object.keys(DRAGON_PICTURES).sort(), files);
    for (const name of Object.keys(PLACES)) assert.ok(files.includes(name), name);
});

test('the pictures stay light', () => {
    const total = files.reduce((sum, f) => sum + statSync(new URL(`${f}.webp`, dir)).size, 0);
    assert.ok(total < 1.6 * 1024 * 1024, `${Math.round(total / 1024)} KB`);
});

test('the stage uses every picture and holds all eight treasures', () => {
    const html = quietDragonHtml() + lairBackHtml('') + lairFrontHtml() + journeyHtml(false);
    for (const [name, url] of Object.entries(DRAGON_PICTURES)) assert.ok(html.includes(url), name);
    for (let n = 1; n <= HOARD_PIECES; n++) assert.equal(html.split(`data-hoard="${n}"`).length, 2, `treasure ${n}`);
    assert.ok(!/NaN|undefined/.test(html));
});

test('a pose counts as whole only when every one of its pictures can be painted', async () => {
    // `fails`: how many times this picture fails before it loads
    const img = (fails) => ({ src: 'x.webp', tries: 0, decode() { this.tries += 1; return this.tries > fails ? Promise.resolve() : Promise.reject(new Error('broken')); } });
    assert.equal(await picturesWhole([img(0), img(0)], { wait: 0 }), true);
    assert.equal(await picturesWhole([img(0), img(1)], { wait: 0 }), true, 'a failed picture is asked for once more');
    assert.equal(await picturesWhole([img(0), img(9)], { wait: 0 }), false);
});

test('joints and nostrils lie inside the picture', () => {
    for (const pose of ['sleep', 'awake', 'pleased']) for (const [x, y] of Object.values(ANCHORS[pose])) assert.ok(x > 0 && x < 100 && y > 0 && y < 100, pose);
});

test('weak laptops and reduced motion keep their quieter stage', () => {
    const css = readFileSync(new URL('../styles/quiet_dragon_lair.css', import.meta.url), 'utf8');
    assert.match(css, /\.qd-stage--lite \.qd-sparkle/);
    assert.match(css, /\.qd-stage--still [^{]*\{ animation: none !important; \}/);
});
