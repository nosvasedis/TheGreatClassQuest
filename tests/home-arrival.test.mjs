import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WAVE_MS, waveMoment } from '../ui/homeArrivalPlan.mjs';

const star = { x: 200, y: 30 };

test('nothing on Home opens before Lumi has settled on the header', () => {
    for (const p of [star, { x: 0, y: 0 }, { x: 1366, y: 768 }]) assert.ok(waveMoment(star, p, { from: 2230 }) >= 2230);
});

test('the light runs out from her: near pieces open first, the far corner last', () => {
    const at = [[200, 120], [300, 400], [900, 600], [1360, 760]].map(([x, y]) => waveMoment(star, { x, y }));
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    assert.ok(at[3] <= WAVE_MS && at[3] > WAVE_MS * 0.7);
});

test('the loading view rests on Home\'s own frame, and Home does not step closer a second time', () => {
    const land = readFileSync(new URL('../templates/loadingLand.js', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../styles/home_arrival.css', import.meta.url), 'utf8');
    assert.match(land, /homeLandFrame\(/);
    assert.match(css, /is-from-story\.is-greeting-intro \.hv-land \{ animation: none; \}/);
});

test('phone light reaches the title, class controls, greeting and dock in order', () => {
    for (const [wide, high] of [[390, 844], [844, 390], [768, 1024]]) {
        const source = { x: wide / 2, y: 0 };
        const times = [20, 72, 150, high - 80].map(y => waveMoment(source, { x: source.x, y }, { from: 560, wide, high }));
        assert.ok(times[0] > 560 && times[3] < 560 + WAVE_MS);
        assert.ok(times.every((t, i) => !i || t > times[i - 1]));
    }
});
