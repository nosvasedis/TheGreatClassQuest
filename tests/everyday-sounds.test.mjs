import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EVERYDAY_SOUNDS, PRESS_SOUNDS, isEverydaySound, soundForPress, wordsOf } from '../utils/sound/cues.mjs';
import { everydayScore, trimTail } from '../utils/sound/scores.mjs';
import { awardScore } from '../utils/awardSound/scores.mjs';
import { isAwardSound } from '../utils/awardSound/cues.mjs';
import { INSTRUMENTS, renderScore } from '../utils/awardSound/synth.mjs';

const RATE = 22050;
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cache = new Map();
const rendered = (name) => {
    if (!cache.has(name)) cache.set(name, trimTail(renderScore(everydayScore(name), RATE), RATE));
    return cache.get(name);
};
const peakOf = ({ left, right }) => {
    let top = 0;
    for (let i = 0; i < left.length; i += 1) top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]));
    return top;
};
/** The loudest twentieth of a second, in decibels. */
function loudness({ left, right }) {
    const window = Math.round(RATE / 20);
    let best = 0;
    for (let from = 0; from + window <= left.length; from += window) {
        let sum = 0;
        for (let i = from; i < from + window; i += 1) sum += (left[i] ** 2 + right[i] ** 2) / 2;
        best = Math.max(best, sum / window);
    }
    return 10 * Math.log10(best);
}

test('every everyday sound has a score of known instruments and renders cleanly', () => {
    for (const name of EVERYDAY_SOUNDS) {
        const score = everydayScore(name);
        for (const note of score.notes) {
            assert.ok(INSTRUMENTS.has(note.i), `${name}: ${note.i}`);
            assert.ok((note.t || 0) >= 0 && (note.t || 0) < score.seconds, `${name}: ${note.i} at ${note.t}`);
            assert.ok(note.v > 0 && note.v <= 1, `${name}: ${note.i} loudness ${note.v}`);
        }
        const sound = rendered(name);
        const top = peakOf(sound);
        assert.ok(Number.isFinite(top) && top > 0.03 && top < 0.5, `${name}: ${top}`);
        assert.ok(Math.abs(sound.left.at(-1)) < 0.001, `${name} does not click at the end`);
    }
    assert.equal(everydayScore('nothing'), null);
    assert.equal(isEverydaySound('constructor'), false);
});

test('a press answers at once: its sound is there within three thousandths of a second', () => {
    for (const name of PRESS_SOUNDS) {
        const { left, right } = rendered(name);
        const loud = peakOf(rendered(name)) * 0.2;
        let i = 0;
        while (Math.abs(left[i]) < loud && Math.abs(right[i]) < loud) i += 1;
        assert.ok(i / RATE < 0.003, `${name}: ${(i / RATE * 1000).toFixed(1)} ms`);
    }
});

test('presses are discreet: far under a single Award star, and the ordinary button least of all', () => {
    const star = loudness(renderScore(awardScore('award_1'), RATE));
    const level = (name) => loudness(rendered(name));
    for (const name of PRESS_SOUNDS) assert.ok(level(name) < star - 6, `${name}: ${level(name).toFixed(1)} under ${star.toFixed(1)}`);
    const taps = PRESS_SOUNDS.filter((name) => name.startsWith('tap_')).map(level);
    assert.ok(Math.max(...taps) < star - 10, taps.map((l) => l.toFixed(1)).join(' '));
    assert.ok(Math.max(...taps) - Math.min(...taps) < 3, 'the notes of the tapping tune are equally soft');
    for (const name of ['send', 'cloud_0', 'cloud_9']) assert.ok(level(name) > Math.max(...taps), name);
    assert.ok(level('magic_chime') > level('send') + 4, 'moments still stand out');
});

test('every sound the app asks for by name exists', () => {
    const root = new URL('../', import.meta.url);
    const files = ['ui', 'features', 'mobile', 'db'].flatMap((dir) => readdirSync(new URL(`${dir}/`, root), { recursive: true })
        .filter((file) => /\.m?js$/.test(file)).map((file) => `${dir}/${file.replaceAll('\\', '/')}`));
    let asked = 0;
    for (const file of files) {
        for (const [, call] of read(file).matchAll(/\bplaySound\(([^)]*)\)/g)) {
            // Only names given on the spot: 'x', or cond ? 'x' : 'y'.
            for (const [, name] of call.replace(/[=!]==? *'[^']*'/g, '').matchAll(/'(\w+)'/g)) {
                asked += 1;
                assert.ok(name === 'click' || isEverydaySound(name) || isAwardSound(name), `${file}: ${name}`);
            }
        }
    }
    assert.ok(asked > 100, `${asked} sounds found`);
});

test('a press gets the sound of what it does', () => {
    const named = (...names) => ({ words: wordsOf(...names) });
    assert.equal(soundForPress(named('dk-win__close')), 'close');
    assert.equal(soundForPress(named('modal-cancel-btn')), 'close');
    assert.equal(soundForPress(named('modalConfirmBtn')), 'send');
    assert.equal(soundForPress(named('prev-month-btn')), 'prev');
    assert.equal(soundForPress(named('quiz-next-btn')), 'next');
    assert.equal(soundForPress(named('storybook-viewer-delete-btn')), 'trash');
    assert.equal(soundForPress({ role: 'tab', index: 3 }), 'tab_3');
    assert.equal(soundForPress({ role: 'tab', index: 11 }), 'tab_3');
    assert.equal(soundForPress({ role: 'radio' }), 'pick');
    assert.equal(soundForPress({ on: true }), 'on');
    assert.equal(soundForPress({ on: false }), 'off');
    assert.equal(soundForPress({ popup: true }), 'open');
    assert.equal(soundForPress({ expanded: 'true' }), 'close');
    assert.equal(soundForPress({ expanded: 'false' }), 'open');
    assert.equal(soundForPress({ type: 'submit' }), 'send');
    assert.equal(soundForPress({}), 'tap');
});

test('how a button looks does not change what it says', () => {
    assert.deepEqual(wordsOf('is-open has-next hover:close w-[back] big-feedback'), ['big', 'feedback']);
    assert.equal(soundForPress({ words: wordsOf('is-open bubbly-button') }), 'tap');
});

test('the page only loads names and the player: no Tone.js, no scores', () => {
    for (const file of ['utils/sound/engine.js', 'utils/sound/taps.js', 'utils/sound/cues.mjs']) {
        assert.doesNotMatch(read(file), /^import .*(synth|scores|tone|lazyLibraries|audio)\b/mi, file);
    }
});
