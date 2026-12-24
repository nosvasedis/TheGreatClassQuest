// The Quiet Dragon's stage is built from pictures made by tools/quiet-dragon-art/render.mjs.
// These checks catch a picture that was renamed, forgotten or grown too heavy for a school line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PLACES, ANCHORS } from '../ui/quietDragonLayers.mjs';
import { DRAGON_PICTURES, picturesWhole } from '../ui/quietDragonPictures.js';
import { quietDragonHtml } from '../ui/quietDragonArt.js';
import { lairBackHtml, lairFrontHtml, journeyHtml, worldKeyframes, archKeyframes } from '../ui/quietDragonCave.js';
import * as view from '../ui/modals/quietDragonView.mjs';
import { HOARD_PIECES, createMoodHold } from '../features/quietDragonCore.mjs';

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
    assert.match(css, /\.qdr-stage--lite \.qdr-sparkle/);
    assert.match(css, /\.qdr-stage--still [^{]*\{ animation: none !important; \}/);
});

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const DRAGON_FILES = ['styles/quiet_dragon.css', 'styles/quiet_dragon_lair.css', 'ui/quietDragonArt.js', 'ui/quietDragonCave.js', 'ui/quietDragonPortal.js', 'ui/modals/quietDragon.js', 'ui/modals/quietDragonView.mjs'];

test('the dragon keeps its own class names, so no other screen can cut off its head', () => {
    for (const file of DRAGON_FILES) {
        const text = read(file).replace(/data-qd-[\w-]+/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
        assert.doesNotMatch(text, /(?<![\w-])(?:\.|--)?qd-[a-z]/, `${file} uses the day book's qd- prefix`);
    }
    for (const sheet of readdirSync(new URL('../styles/', import.meta.url)).filter((f) => f.endsWith('.css') && !f.startsWith('quiet_dragon'))) {
        assert.ok(!/(?<![\w-])\.qdr-/.test(read(`styles/${sheet}`)), `${sheet} styles the dragon`);
    }
});

test('everything the dragon writes is in Fredoka', () => {
    for (const file of DRAGON_FILES.slice(0, 2)) assert.doesNotMatch(read(file), /Cinzel|Lora|--gcq-font-(rune|serif|body|hand)/, file);
});

test('every class the markup uses for its boards has a style', () => {
    const css = DRAGON_FILES.slice(0, 2).map(read).join('');
    for (const [, name] of read('ui/modals/quietDragonView.mjs').matchAll(/class="(qdr-[\w-]+)/g)) assert.ok(css.includes(`.${name}`), name);
});

test('the mood shown rises at once and settles only after a calmer moment', () => {
    const hold = createMoodHold(1400);
    assert.equal(hold('stirring', 0), 'stirring');
    assert.equal(hold('asleep', 100), 'stirring');
    assert.equal(hold('stirring', 900), 'stirring', 'a voice at the limit does not flicker');
    assert.equal(hold('asleep', 1000), 'stirring');
    assert.equal(hold('asleep', 2500), 'asleep');
    assert.equal(hold('awake', 2501), 'awake');
});

test('the camera flight is written in whole numbers a browser can play', () => {
    const path = { from: 0, to: 4, ease: (t) => t };
    for (const frames of [worldKeyframes(path), archKeyframes(1, path)]) {
        assert.ok(frames.length > 30);
        for (const f of frames) assert.doesNotMatch(JSON.stringify(f), /NaN|undefined|null|Infinity/);
    }
    assert.equal(archKeyframes(1, path).at(-1).opacity, 0, 'an arch is gone once the camera has passed it');
});

test('hero names are escaped and told apart', () => {
    assert.deepEqual(view.heroLabels([{ id: 1, first: 'Anna', name: 'Anna Papa' }, { id: 2, first: 'Anna', name: 'Anna Leka' }]).map((h) => h.label), ['Anna P.', 'Anna L.']);
    const html = view.giftHtml({ gift: { hoard: { key: 'gold', amount: 2 }, treat: '<b>x' }, minutes: 5, early: false, heroes: [{ id: 1, first: '<i>', name: '<i>' }], from: 'header' });
    assert.ok(!html.includes('<b>x') && !html.includes('<i></li>'), 'escaped');
    assert.doesNotMatch(html, /undefined|NaN/);
});
