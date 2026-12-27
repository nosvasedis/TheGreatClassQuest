import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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

test('phone light reaches the title, class controls, greeting and dock in order', () => {
    for (const [wide, high] of [[390, 844], [844, 390], [768, 1024]]) {
        const source = { x: wide / 2, y: 0 };
        const times = [20, 72, 150, high - 80].map(y => waveMoment(source, { x: source.x, y }, { from: 560, wide, high }));
        assert.ok(times[0] > 560 && times[3] < 560 + WAVE_MS);
        assert.ok(times.every((t, i) => !i || t > times[i - 1]));
    }
});

test('no stylesheet animates a bare state class (.is-turning): it would play on every other screen too, as it once did on the village', () => {
    const dir = new URL('../styles/', import.meta.url);
    const loose = [];
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selectors] of css.matchAll(/(?<=^|[{}])\s*([^{}@%]+)\{[^{}]*animation(?:-name)?:(?!\s*none)/g)) {
            selectors.split(/,(?![^(]*\))/).forEach((s) => { if (/^\s*\.is-[\w-]+(::?[\w-]+)?\s*$/.test(s)) loose.push(`${file}: ${s.trim()}`); });
        }
    }
    assert.deepEqual(loose, []);
});

test('no stylesheet hides a bare state class (.is-tucked): Home once took the marketkeeper off the Market that way', () => {
    const dir = new URL('../styles/', import.meta.url);
    const loose = [];
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selectors] of css.matchAll(/(?<=^|[{}])\s*([^{}@%]+)\{[^{}]*(?:display:\s*none|visibility:\s*hidden)/g)) {
            selectors.split(/,(?![^(]*\))/).forEach((s) => { if (/^\s*\.is-[\w-]+\s*$/.test(s)) loose.push(`${file}: ${s.trim()}`); });
        }
    }
    assert.deepEqual(loose, []);
});
