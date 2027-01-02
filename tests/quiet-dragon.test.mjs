import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { calibrateFloor, clampMinutes, countsAsCalm, createDragonEars, createMoodHold, describeGift, formatClock, giftIsReady, HOARD_PIECES, hoardPiecesFor, levelByKey, normalizeGift, rmsDb, tuneBy } from '../features/quietDragonCore.mjs';
import * as view from '../ui/modals/quietDragonView.mjs';
import { quietDragonHtml } from '../ui/quietDragonArt.js';
import { archKeyframes, journeyHtml, lairBackHtml, lairFrontHtml, worldKeyframes } from '../ui/quietDragonCave.js';
import { ANCHORS, PLACES } from '../ui/quietDragonLayers.mjs';
import { DRAGON_PICTURES, picturesWhole } from '../ui/quietDragonPictures.js';
import { readFileSync } from './helpers/source.mjs';

describe('Quiet dragon', () => {
function run(ears, db, seconds, dt = 0.15) {
    let last = null;
    for (let t = 0; t < seconds; t += dt) last = ears.step(db, dt);
    return last;
}

test('a quiet room keeps the dragon asleep', () => {
    const ears = createDragonEars({ floor: -55, margin: 12 });
    assert.equal(run(ears, -54, 30).mood, 'asleep');
    assert.equal(ears.wakes, 0);
});

test('a short bump only stirs it; steady talk wakes it within seconds', () => {
    const ears = createDragonEars({ floor: -55, margin: 12 });
    const bump = run(ears, -20, 0.3);
    assert.notEqual(bump.mood, 'awake');
    assert.notEqual(bump.mood, 'asleep');
    run(ears, -55, 12);
    assert.equal(ears.mood, 'asleep');
    const talk = run(ears, -40, 2.5);
    assert.equal(talk.mood, 'awake');
    assert.equal(ears.wakes, 1);
});

test('waking is final: the dragon never lies back down', () => {
    const ears = createDragonEars({ floor: -55, margin: 12 });
    let woke = 0;
    for (let t = 0; t < 5; t += 0.15) if (ears.step(-30, 0.15).woke) woke += 1;
    assert.equal(woke, 1);
    assert.equal(run(ears, -60, 60).mood, 'awake');
    assert.equal(ears.wakes, 1);
});

test('noise adds up: two bumps close together wake it', () => {
    const ears = createDragonEars({ floor: -55, margin: 12 });
    run(ears, -20, 0.45);
    assert.notEqual(ears.mood, 'awake');
    run(ears, -55, 2);
    run(ears, -20, 0.45);
    assert.equal(ears.mood, 'awake');
});

test('chatter in the "stirs" zone never calms it down', () => {
    const ears = createDragonEars({ floor: -55, margin: 12 });
    run(ears, -20, 0.3);
    const before = ears.annoyance;
    run(ears, -45, 20); // ratio ~0.83: loud enough to stir, below the limit
    assert.ok(ears.annoyance >= before - 1e-9);
});

test('the teacher speaking freezes the dragon', () => {
    const ears = createDragonEars({ floor: -55, margin: 12 });
    let last;
    for (let i = 0; i < 60; i++) last = ears.step(-20, 0.15, { held: true });
    assert.equal(last.mood, 'asleep');
    assert.equal(countsAsCalm('asleep', true), false);
    assert.equal(countsAsCalm('stirring', false), true);
    assert.equal(countsAsCalm('awake', false), false);
});

test('a softer level is stricter than a louder one', () => {
    const strict = createDragonEars({ floor: -55, margin: levelByKey('test').margin });
    const loose = createDragonEars({ floor: -55, margin: levelByKey('soft').margin });
    assert.equal(run(strict, -45, 6).mood, 'awake');
    assert.notEqual(run(loose, -45, 6).mood, 'awake');
});

test('calibration, loudness and tuning stay in range', () => {
    assert.equal(calibrateFloor([]), -55);
    assert.equal(calibrateFloor([-90, -95]), -72);
    assert.equal(calibrateFloor([-10, -12]), -32);
    assert.equal(calibrateFloor([-60, -50, -58, -20, -59]), -58);
    assert.ok(Math.abs(rmsDb(new Float32Array(100).fill(0.5)) - -6.02) < 0.05);
    assert.equal(rmsDb([]), -100);
    assert.equal(tuneBy(0, 1), 2);
    assert.equal(tuneBy(6, 1), 6);
    assert.equal(tuneBy(-6, -1), -6);
});

test('hoard pieces, clock and minutes', () => {
    assert.equal(hoardPiecesFor(0), 0);
    assert.equal(hoardPiecesFor(0.124), 0);
    assert.equal(hoardPiecesFor(0.125), 1);
    assert.equal(hoardPiecesFor(1), 8);
    assert.equal(hoardPiecesFor(3), 8);
    assert.equal(formatClock(905), '15:05');
    assert.equal(formatClock(0.2), '0:01');
    assert.equal(clampMinutes('abc'), 15);
    assert.equal(clampMinutes(200), 60);
});

test('gifts are cleaned and described', () => {
    assert.equal(giftIsReady({ hoard: { key: 'none' }, treat: '  ' }), false);
    assert.equal(giftIsReady({ hoard: { key: 'none' }, treat: 'Free time' }), true);
    assert.deepEqual(normalizeGift({ hoard: { key: 'gold', amount: 9 } }).hoard, { key: 'gold', amount: 1 });
    assert.deepEqual(normalizeGift({ hoard: { key: 'nope' } }).hoard, { key: 'none', amount: 0 });
    assert.equal(describeGift({ hoard: { key: 'stars', amount: 0.5 }, treat: 'A game' }), '+½ star for every hero here + A game');
    assert.equal(describeGift({ hoard: { key: 'quest', amount: 2 } }), "+2 to the class's Team Quest");
});

test('tiny sounds (a pencil tap, a chair creak) never annoy it; steady whispering still does', () => {
    const ears = createDragonEars({ floor: -60, margin: levelByKey('whisper').margin });
    for (let i = 0; i < 8; i++) { run(ears, -25, 0.15); run(ears, -60, 1.5); }
    assert.equal(ears.annoyance, 0);
    assert.equal(ears.mood, 'asleep');
    for (let i = 0; i < 6; i++) { run(ears, -48, 0.3); run(ears, -60, 0.7); }
    assert.equal(ears.annoyance, 0);
    assert.equal(run(ears, -47, 4).mood, 'awake');
});
});

describe('Quiet dragon pending', async () => {
const store = new Map();
globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
};
const { keepPendingGift, dropPendingGift, readPendingGifts, payPendingGifts, isChunkLoadError } = await import('../features/quietDragonPending.js');

test('a gift waits until it is saved, then is paid on the next start', async () => {
    store.clear();
    keepPendingGift({ sessionId: 'a', heroIds: ['s1'] }, 't1');
    keepPendingGift({ sessionId: 'b', heroIds: ['s2'] }, 't2');
    keepPendingGift({ sessionId: 'a', heroIds: ['s1'] }, 't1'); // kept once
    assert.equal(readPendingGifts().length, 2);
    const paid = [];
    const saved = await payPendingGifts('t1', async (args) => { paid.push(args.sessionId); return { paid: true }; });
    assert.equal(saved, 1);
    assert.deepEqual(paid, ['a']); // another teacher's gift is left for them
    assert.deepEqual(readPendingGifts().map((g) => g.args.sessionId), ['b']);
});

test('a failed save keeps the gift', async () => {
    store.clear();
    keepPendingGift({ sessionId: 'c' }, 't1');
    assert.equal(await payPendingGifts('t1', async () => { throw new Error('offline'); }), 0);
    assert.equal(await payPendingGifts('t1', async () => ({ paid: false })), 0);
    assert.equal(readPendingGifts().length, 1);
    dropPendingGift('c');
    assert.equal(readPendingGifts().length, 0);
});

test('stale chunk errors are recognised', () => {
    assert.ok(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/quietDragon-CJHV6C-6.js')));
    assert.ok(!isChunkLoadError(new Error('Missing or insufficient permissions.')));
});
});

// The Quiet Dragon's stage is built from pictures made by tools/quiet-dragon-art/render.mjs.
// These checks catch a picture that was renamed, forgotten or grown too heavy for a school line.
describe('Quiet dragon scene', () => {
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
});
