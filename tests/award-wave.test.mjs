import test from 'node:test';
import assert from 'node:assert/strict';
import { WAVE_MAX_CLOUDS, WAVE_START_MS, hasWave, planWave } from '../features/awardWavePlan.mjs';
import { planAwardShow, countShowLayers } from '../features/awardFxPlan.mjs';
import { awardScore } from '../utils/awardSound/scores.mjs';

const VIRTUES = ['teamwork', 'creativity', 'respect', 'focus'];
const view = { width: 1366, height: 650 };
const origin = { x: 700, y: 480 };
const clouds = [{ x: 1200, y: 100 }, { x: 760, y: 480 }, { x: 200, y: 480 }];
const plan = (virtue, more = {}) => planWave({ virtue, origin, view, clouds, ...more });
const shift = (frame) => frame.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/).slice(1).map(Number);

test('only three stars with a virtue send a wave, and never in a fast run or with reduced motion', () => {
    assert.deepEqual([1, 2, 3].map((stars) => planAwardShow({ stars, virtue: true }).wave), ['', '', 'full']);
    assert.equal(planAwardShow({ stars: 3 }).wave, '');
    assert.equal(planAwardShow({ stars: 3, virtue: true, lite: true }).wave, 'light');
    assert.equal(planAwardShow({ stars: 1, virtue: true, lite: true }).wave, '');
    assert.equal(planAwardShow({ stars: 3, virtue: true, recent: 6 }).wave, '');
    assert.equal(planAwardShow({ stars: 3, virtue: true, reduced: true }).wave, '');
    assert.ok(countShowLayers(planAwardShow({ stars: 3, virtue: true })) <= 15);
    assert.equal(planWave({ virtue: 'constructor', origin, view }), null);
    assert.equal(hasWave(undefined), false);
});

test('the wave leaves with the great chord', () => {
    const chord = awardScore('award_3_focus').notes.find((n) => n.i === 'crash');
    assert.equal(chord.t * 1000, WAVE_START_MS);
});

test('near clouds move first and most, and every cloud comes straight back', () => {
    for (const virtue of VIRTUES) {
        const { radius, travel, pushes } = plan(virtue);
        assert.ok(radius >= Math.hypot(700, 480), 'it reaches the far corner');
        assert.equal(pushes[0].index, 1);
        for (let i = 1; i < pushes.length; i += 1) {
            assert.ok(pushes[i].delay > pushes[i - 1].delay && pushes[i].strength < pushes[i - 1].strength);
        }
        for (const { delay, duration, frames } of pushes) {
            assert.ok(delay + duration <= travel + 1000 && duration <= 1000);
            assert.equal(frames[0].transform, frames.at(-1).transform);
            assert.deepEqual(shift(frames[0]), [0, 0]);
            assert.ok(Math.max(...frames.map((f) => Math.hypot(...shift(f)))) <= 26, 'a small swoosh: buttons stay under the finger');
        }
    }
});

test('clouds are pushed away from the hero; focus draws them in first; no two virtues move alike', () => {
    const left = (virtue) => plan(virtue).pushes.find((p) => p.index === 2).frames.map((f) => shift(f)[0]);
    for (const virtue of ['teamwork', 'creativity', 'respect']) assert.ok(left(virtue)[1] < 0, virtue);
    assert.ok(left('focus')[1] > 0 && left('focus')[2] < 0);
    assert.equal(new Set(VIRTUES.map((v) => JSON.stringify(plan(v).pushes[0].frames))).size, 4);
});

test('a full board moves only the nearest clouds', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ x: i * 40, y: 300 }));
    assert.equal(plan('teamwork', { clouds: many }).pushes.length, WAVE_MAX_CLOUDS);
    assert.doesNotMatch(JSON.stringify(plan('teamwork', { clouds: [origin] })), /NaN|null/);
});
