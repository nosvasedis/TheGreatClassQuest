import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { waveMoment } from '../ui/homeArrivalPlan.mjs';

const star = { x: 200, y: 30 };

test('nothing on Home opens before Lumi has settled on the header', () => {
    for (const p of [star, { x: 0, y: 0 }, { x: 1366, y: 768 }]) assert.ok(waveMoment(star, p, { from: 2230 }) >= 2230);
});

test('the light runs out from her: near pieces open first, the far corner within a second', () => {
    const at = [[200, 120], [300, 400], [900, 600], [1360, 760]].map(([x, y]) => waveMoment(star, { x, y }));
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    assert.ok(at[3] <= 1000);
});

test('the loading view rests on Home\'s own frame, and Home does not step closer a second time', () => {
    const land = readFileSync(new URL('../templates/loadingLand.js', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../styles/home_arrival.css', import.meta.url), 'utf8');
    assert.match(land, /homeLandFrame\(/);
    assert.match(css, /is-from-story\.is-greeting-intro \.hv-land \{ animation: none; \}/);
});
