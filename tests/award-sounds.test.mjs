import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { isAwardSound, MOMENT_BEATS, SOUND_NAMES, starSound, TAB_SOUNDS } from '../utils/awardSound/cues.mjs';
import { awardScore, VIRTUE_VOICES } from '../utils/awardSound/scores.mjs';
import { INSTRUMENTS, renderScore } from '../utils/awardSound/synth.mjs';
import { BANK_SFX, loopSeconds, MUSIC_BOWS, PLING_STEPS, SFX_LEVELS, sfxFile, tallyTicks } from '../utils/ceremonySoundMap.mjs';
import { EVERYDAY_SOUNDS, isEverydaySound, PRESS_SOUNDS, soundForPress, wordsOf } from '../utils/sound/cues.mjs';
import { everydayScore, trimTail } from '../utils/sound/scores.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Award sounds', () => {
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

test('every tab has its own sound in the bank', () => {
    assert.ok(TAB_SOUNDS.length && TAB_SOUNDS.every(isAwardSound));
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

test('every sound the app asks for by name exists', () => {
    const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    for (const file of ['ui/awardMoments.js', 'ui/awardFx.js', 'ui/core/listeners.js', 'ui/boonSponsorPicker.js', 'ui/modals/teacherBoon.js', 'ui/core/marketParcel.js', 'features/trainingGrounds.js']) {
        for (const [, name] of read(file).matchAll(/playSound\('((?:award|virtue|boon|hero|teacher|welcome)_\w+)'\)/g)) {
            assert.ok(isAwardSound(name), `${file}: ${name}`);
        }
    }
});
});

describe('Everyday sounds', () => {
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

});

describe('Ceremony sound map', () => {
const recorded = (file) => existsSync(new URL(`../assets/ceremony/fx/${file}.mp3`, import.meta.url));

test('every effect a ceremony loads has a volume and a recording', () => {
    for (const [bank, names] of Object.entries(BANK_SFX)) {
        for (const name of names) {
            const file = sfxFile(name);
            assert.ok(file, `${bank}: ${name} has no volume`);
            assert.ok(recorded(file), `${bank}: ${file}.mp3 is missing`);
        }
    }
});

test('every named effect resolves to a real recording', () => {
    for (const name of Object.keys(SFX_LEVELS)) assert.ok(recorded(sfxFile(name)), name);
    for (let i = 0; i < PLING_STEPS; i += 1) assert.equal(sfxFile(`pling-${i}`), `pling-${i}`);
});

test('unknown names stay silent, inherited ones included', () => {
    assert.equal(sfxFile('nope'), null);
    assert.equal(sfxFile('toString'), null);
    assert.equal(sfxFile(undefined), null);
});

test('the music only bows for effects that exist', () => {
    for (const [name, [down, held]] of Object.entries(MUSIC_BOWS)) {
        assert.ok(sfxFile(name), name);
        assert.ok(down > 0 && held > 0);
    }
});

test('a loop lasts whole bars of four beats', () => {
    assert.equal(loopSeconds(8, 120), 16);
    assert.equal(loopSeconds(1, 60), 4);
});

test('a count ticks forward, climbs in pitch and ends with the number', () => {
    for (const steps of [1, 3, 10, 40, 'x']) {
        const ticks = tallyTicks(1.2, steps);
        assert.ok(ticks.length >= 3 && ticks.length <= 16);
        assert.ok(Math.abs(ticks.at(-1).at - 1.2) < 1e-9);
        for (let i = 1; i < ticks.length; i += 1) {
            assert.ok(ticks[i].at > ticks[i - 1].at);
            assert.ok(ticks[i].rate > ticks[i - 1].rate);
        }
    }
});
});
