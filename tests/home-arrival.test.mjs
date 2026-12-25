import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { passMoment } from '../ui/homeArrivalPlan.mjs';

const path = [0, 1, 2, 3, 4].map((i) => ({ t: 300 + i * 500, x: i * 300, y: 500 }));

test('a piece of Home wakes just after Lumi has passed it, in the order she flies', () => {
    const at = [0, 300, 900, 1200].map((x) => passMoment(path, { x, y: 520 }));
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    assert.ok(at[1] > 800 && at[1] < 900);
});

test('nothing wakes while the loading scene still covers it, and far pieces wake a little later', () => {
    assert.ok(passMoment(path, { x: 0, y: 500 }, { from: 790 }) >= 790);
    assert.ok(passMoment(path, { x: 600, y: 60 }) > passMoment(path, { x: 600, y: 480 }));
});

test('the loading view rests on Home\'s own frame, and Home does not step closer a second time', () => {
    const land = readFileSync(new URL('../templates/loadingLand.js', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../styles/home_arrival.css', import.meta.url), 'utf8');
    assert.match(land, /homeLandFrame\(/);
    assert.match(css, /is-from-story\.is-greeting-intro \.hv-land \{ animation: none; \}/);
});
