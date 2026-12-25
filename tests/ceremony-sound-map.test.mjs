import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { BANK_SFX, SFX_LEVELS, MUSIC_BOWS, PLING_STEPS, loopSeconds, sfxFile, tallyTicks } from '../utils/ceremonySoundMap.mjs';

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
