import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPRITES } from '../features/questWorld/land/landSprites.mjs';
import { SKY_SPRITES } from '../features/questWorld/land/skySprites.mjs';
import { VoicePool } from '../utils/voiceBank.js';

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const listIn = (text, name) => [...text.match(new RegExp(`${name} = Object\\.freeze\\(\\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('every piece of the map and the sky is painted before a race needs it', () => {
    const painter = source('features/questWorld/worldPainter.js');
    const ahead = new Set([...listIn(painter, 'LAND_PIECES'), ...listIn(painter, 'SKY_PIECES')]);
    [...Object.keys(SPRITES), ...Object.keys(SKY_SPRITES)].forEach((name) => assert.ok(ahead.has(name), `${name} would be painted during the race`));
});

test('the signs of the race hang ready-made crests, never the drawings themselves', () => {
    const show = source('features/questWorld/journeyShow.js');
    assert.doesNotMatch(show, /src="\$\{(REALM_CRESTS|PORTAL_SWIRL)/);
    assert.match(show, /warmJourneyShow = [\s\S]{0,60}readyCrests\(\)/);
    assert.match(source('features/worldMap.js'), /stageReady\.then\(whenCloudOpens\)/);
});

test('voices tuned ahead stay in their seats until the race plays', () => {
    let clock = 0;
    class Voice { connect() { return this; } dispose() { this.gone = true; } }
    const pool = Object.create(VoicePool.prototype);
    Object.assign(pool, { Voice, options: {}, output: {}, voices: [], maxPolyphony: 3, Tone: { getContext: () => ({ currentTime: clock }), now: () => clock } });
    pool.prepare(25);
    pool.prepare(25);
    clock = 20;
    pool._trim();
    assert.equal(pool.voices.length, 2);
});
