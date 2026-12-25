import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PRIZE_PICTURES, hasPrizePicture, prizeIconHtml, splitPrizeLabel } from '../ui/guildPrizes.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('every sign on the Wheel has a picture in the Guild Hall', () => {
    const signs = [...read('features/fortunesWheel.js').matchAll(/\{ id: '\w+',\s+emoji: '([^']+)'/g)].map((m) => m[1]);
    assert.ok(signs.length > 60);
    assert.deepEqual(signs.filter((s) => !hasPrizePicture(s)), []);
});

test('every picture has its file and its style', () => {
    const css = read('styles/guild_prizes.css');
    for (const name of new Set(Object.values(PRIZE_PICTURES))) {
        assert.ok(existsSync(new URL(`../assets/guild-hall/prizes/${name}.svg`, import.meta.url)), name);
        assert.ok(css.includes(`.ghp--${name} {`), name);
    }
});

test('a saved label splits into its sign and its words', () => {
    assert.deepEqual(splitPrizeLabel('🗺️ Quest Surge'), ['🗺️', 'Quest Surge']);
    assert.deepEqual(splitPrizeLabel('🌪️ Whirlwind → 🌊 Golden Tide'), ['🌪️', 'Whirlwind → Golden Tide']);
    assert.deepEqual(splitPrizeLabel('An old name'), ['✨', 'An old name']);
    assert.deepEqual(splitPrizeLabel(''), ['✨', 'A spin']);
    assert.match(prizeIconHtml('🌊'), /ghp--wave/);
    assert.match(prizeIconHtml('🪙'), /gq-gold/);
    assert.match(prizeIconHtml('🦄'), /ghi--sparkle/);
});
