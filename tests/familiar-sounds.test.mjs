import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIAR_SOUND_NAMES, FORMS, MOMENT, MOODS, SPECIES, SPECIES_SOUNDS, callSound, denSounds, isFamiliarSound, momentSounds } from '../utils/familiarSound/cues.mjs';
import { familiarScore, renderFamiliarSound } from '../utils/familiarSound/scores.mjs';
import { INSTRUMENTS } from '../utils/awardSound/synth.mjs';
import { THROATS } from '../utils/familiarSound/throat.mjs';
import { FAMILIAR_FORMS } from '../features/familiarForge.mjs';

const RATE = 11000; // plenty for measuring, a quarter of the work
const cache = new Map();
const rendered = (name) => cache.get(name) || cache.set(name, renderFamiliarSound(name, RATE)).get(name);
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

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
/** The middle of a voice's pitches, in hertz. */
function pitchOf(name) {
    const all = familiarScore(name).notes.filter((n) => n.i === 'beast').flatMap((n) => n.line.map(([, hz]) => Math.log2(hz)));
    return 2 ** (all.reduce((a, b) => a + b, 0) / all.length);
}

test('every species of the Forge has every sound', () => {
    assert.deepEqual([...SPECIES].sort(), Object.keys(FAMILIAR_FORMS).sort());
    for (const s of SPECIES) {
        for (const kind of SPECIES_SOUNDS) assert.ok(isFamiliarSound(`${kind}_${s}`), `${kind}_${s}`);
        for (const level of [0, 1, 5]) assert.ok(denSounds(s, level).every(isFamiliarSound), s);
        for (const [from, to] of [[0, 1], [2, 3], [4, 5]]) assert.ok(momentSounds(s, from, to).every(isFamiliarSound));
    }
    assert.equal(isFamiliarSound('constructor'), false);
    assert.equal(familiarScore('nothing'), null);
    assert.equal(callSound('frostpaw', 9, 'nonsense'), 'call_frostpaw_5_hello');
});

test('every score uses known instruments and starts inside its recording', () => {
    for (const name of FAMILIAR_SOUND_NAMES) {
        const { notes, seconds } = familiarScore(name);
        assert.ok(notes.length > 0, name);
        for (const note of notes) {
            assert.ok(INSTRUMENTS.has(note.i) || THROATS[note.i], `${name}: ${note.i}`);
            assert.ok((note.t || 0) >= 0 && (note.t || 0) < seconds, `${name}: ${note.i} at ${note.t}`);
        }
    }
});

test('every sound renders cleanly: real numbers, never over full, silent at the end', () => {
    for (const name of FAMILIAR_SOUND_NAMES) {
        const { left, right } = rendered(name);
        let top = 0;
        for (let i = 0; i < left.length; i += 1) top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]));
        assert.ok(Number.isFinite(top) && top > 0.03 && top <= 0.8, `${name}: ${top}`);
        if (name !== 'parade') assert.ok(Math.abs(left.at(-1)) < 0.002, `${name} does not click at the end`);
    }
});

test('the parade joins its own beginning without a jump', () => {
    const { left } = rendered('parade');
    let step = 0;
    for (let i = 1; i < left.length; i += 1) step = Math.max(step, Math.abs(left[i] - left[i - 1]));
    assert.ok(Math.abs(left[0] - left.at(-1)) <= step);
});

test('a familiar sounds bigger as it grows', () => {
    for (const s of SPECIES) for (const mood of MOODS) for (const f of [2, 3, 4]) assert.ok(pitchOf(callSound(s, f, mood)) > pitchOf(callSound(s, f + 1, mood)), `${s} ${mood} ${f}`);
});

test('no two species say hello alike, and a mood changes the words', () => {
    const say = (name) => JSON.stringify(familiarScore(name).notes);
    for (const form of FORMS) assert.equal(new Set(SPECIES.map((s) => say(callSound(s, form)))).size, SPECIES.length);
    for (const s of SPECIES) assert.equal(new Set(MOODS.map((m) => say(callSound(s, 3, m)))).size, MOODS.length, s);
});

test('footsteps stay under the voice, and the moments grow with the form', () => {
    for (const s of SPECIES) {
        assert.ok(loudness(rendered(`step_${s}`)) < loudness(rendered(callSound(s, 3))) - 4, `${s} walks quietly`);
        const [born, grown, crowned] = ['born', 'grown', 'crowned'].map((k) => loudness(rendered(`${k}_${s}`)));
        assert.ok(born < grown && grown < crowned, `${s}: ${born} ${grown} ${crowned}`);
    }
});

test('the build-up strikes exactly when the picture flashes', () => {
    for (const kind of ['hatch', 'grow', 'mythic']) assert.ok(familiarScore(`${kind}_tidefin`).notes.some((n) => n.i === 'boom' && n.t === MOMENT.flash));
    assert.ok(MOMENT.morph < MOMENT.flash && MOMENT.flash < MOMENT.reveal);
});

test('the page only loads names; voices and music stay in the worker', () => {
    assert.doesNotMatch(read('utils/familiarSound/player.js'), /^import .*(scores|voices|throat|synth)\.mjs/m);
    assert.doesNotMatch(read('utils/familiarSound/cues.mjs'), /^import /m);
});
