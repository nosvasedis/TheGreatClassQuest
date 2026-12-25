import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOUND_NAMES, TAB_SOUNDS, MOMENT_BEATS, isAwardSound, starSound } from '../utils/awardSound/cues.mjs';
import { awardScore, VIRTUE_VOICES } from '../utils/awardSound/scores.mjs';
import { INSTRUMENTS, renderScore } from '../utils/awardSound/synth.mjs';

const VIRTUES = Object.keys(VIRTUE_VOICES);
const RATE = 22050; // plenty for measuring, half the work
const cache = new Map();
const rendered = (name) => {
    if (!cache.has(name)) cache.set(name, renderScore(awardScore(name), RATE));
    return cache.get(name);
};

/** The loudest tenth of a second, in decibels. */
function loudness({ left, right }) {
    const window = RATE / 10;
    let best = 0;
    for (let from = 0; from + window <= left.length; from += window) {
        let sum = 0;
        for (let i = from; i < from + window; i += 1) sum += (left[i] ** 2 + right[i] ** 2) / 2;
        best = Math.max(best, sum / window);
    }
    return 10 * Math.log10(best);
}

test('every sound has a score of known instruments that starts and ends inside its recording', () => {
    for (const name of SOUND_NAMES) {
        const score = awardScore(name);
        assert.ok(score.notes.length > 0, name);
        for (const note of score.notes) {
            assert.ok(INSTRUMENTS.has(note.i), `${name}: ${note.i}`);
            assert.ok((note.t || 0) >= 0 && (note.t || 0) < score.seconds, `${name}: ${note.i} at ${note.t}`);
            assert.ok(note.v > 0 && note.v <= 1, `${name}: ${note.i} loudness ${note.v}`);
        }
    }
    assert.equal(awardScore('nothing'), null);
    assert.equal(isAwardSound('constructor'), false);
});

test('every sound renders cleanly: no gaps in the numbers, never over full, silent at the end', () => {
    for (const name of SOUND_NAMES) {
        const { left, right } = rendered(name);
        let top = 0;
        for (let i = 0; i < left.length; i += 1) top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]));
        assert.ok(Number.isFinite(top) && top > 0.05 && top <= 0.95, `${name}: ${top}`);
        assert.ok(Math.abs(left.at(-1)) < 0.001, `${name} does not click at the end`);
    }
});

test('one star is small, two are bigger, three are massive, whatever the virtue', () => {
    for (const virtue of VIRTUES) {
        const [one, two, three] = [1, 2, 3].map((n) => rendered(starSound(n, virtue)));
        assert.ok(loudness(two) - loudness(one) >= 3, `${virtue}: two over one`);
        assert.ok(loudness(three) - loudness(two) >= 5, `${virtue}: three over two`);
        assert.ok(one.left.length < two.left.length && two.left.length < three.left.length);
    }
});

test('the virtue changes the colour of a star, not its size', () => {
    for (const tier of [1, 2, 3]) {
        const levels = VIRTUES.map((v) => loudness(rendered(starSound(tier, v))));
        assert.ok(Math.max(...levels) - Math.min(...levels) < 3.5, `tier ${tier}: ${levels.map((l) => l.toFixed(1))}`);
        assert.equal(new Set(VIRTUES.map((v) => JSON.stringify(awardScore(starSound(tier, v)).notes))).size, 4);
    }
    assert.equal(starSound(9, 'nonsense'), 'award_3');
});

test('a tap on a virtue is quieter than the star it leads to', () => {
    for (const virtue of VIRTUES) assert.ok(loudness(rendered(`virtue_${virtue}`)) < loudness(rendered(`award_1_${virtue}`)), virtue);
});

test('the beats of a moment follow each other, and its music has a note on each', () => {
    const { crown, laurel, gift, fly, home, end } = MOMENT_BEATS.hero;
    assert.ok(crown < laurel && laurel < gift && gift < fly && fly < home && home < end);
    const times = awardScore('hero_crown').notes.map((n) => n.t);
    for (const beat of [crown, laurel, gift, fly, home]) assert.ok(times.includes(beat));
});

test('the page only loads names; the orchestra stays in the worker', () => {
    const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(read('utils/awardSound/player.js'), /^import .*(synth|scores)\.mjs/m);
    assert.doesNotMatch(read('utils/awardSound/cues.mjs'), /^import /m);
    assert.ok(TAB_SOUNDS.every(isAwardSound));
});

test('every sound the app asks for by name exists', () => {
    const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    for (const file of ['ui/awardMoments.js', 'ui/awardFx.js', 'ui/core/listeners.js', 'ui/boonSponsorPicker.js', 'ui/modals/teacherBoon.js', 'ui/core/marketParcel.js', 'features/trainingGrounds.js']) {
        for (const [, name] of read(file).matchAll(/playSound\('((?:award|virtue|boon|hero|teacher|welcome)_\w+)'\)/g)) {
            assert.ok(isAwardSound(name), `${file}: ${name}`);
        }
    }
});
