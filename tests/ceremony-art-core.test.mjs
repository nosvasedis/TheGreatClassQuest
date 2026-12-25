import test from 'node:test';
import assert from 'node:assert/strict';
import { VIOLET_FLAME, arenaLight, arenaPaintWidth, flameTable, hexRgb, mixHex, tiedLayout } from '../utils/ceremonyArtCore.mjs';

test('colours are read in both spellings and fall back to white', () => {
    assert.deepEqual(hexRgb('#ea580c'), [234, 88, 12]);
    assert.deepEqual(hexRgb('#fa0'), [255, 170, 0]);
    for (const bad of ['', null, 'gold', '#12']) assert.deepEqual(hexRgb(bad), [255, 255, 255]);
});

test('blending starts at the first colour and ends at the second', () => {
    assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
    assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
    assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
});

test('each month lights its own arena and the Hero\'s Challenge is always violet', () => {
    const month = { sky: ['#000', '#111', '#224466', '#335577'], flame: ['#0ea5e9', '#38bdf8', '#f0f9ff'], moon: ['#fff', '#dbeafe'] };
    assert.deepEqual(arenaLight(month).flame, month.flame);
    assert.notEqual(arenaLight(month).torch, arenaLight(null).torch);
    assert.deepEqual(arenaLight(month, 'violet'), arenaLight(null, 'violet'));
    assert.deepEqual(arenaLight(month, 'violet').flame, [...VIOLET_FLAME]);
});

test('a flame runs from clear to its solid white-hot heart', () => {
    const t = flameTable(['#ea580c', '#f59e0b', '#fef3c7']);
    assert.equal(t.length, 1024);
    assert.equal(t[3], 0);
    assert.deepEqual([...t.slice(-4)], [254, 243, 199, 255]);
    for (let i = 1; i < 256; i += 1) assert.ok(t[i * 4 + 3] >= t[(i - 1) * 4 + 3]);
});

test('the arena is never painted wider than the picture or the weak-PC limit', () => {
    assert.equal(arenaPaintWidth({ width: 1366 }), 1366);
    assert.equal(arenaPaintWidth({ width: 3840, dpr: 2 }), 1920);
    assert.equal(arenaPaintWidth({ width: 1920, lite: true }), 1366);
    assert.equal(arenaPaintWidth({ width: 0 }), 320);
});

test('a shared place of any size fits in at most three rows', () => {
    assert.deepEqual(tiedLayout(2), { cols: 2, rows: 1, dense: false });
    assert.deepEqual(tiedLayout(12), { cols: 6, rows: 2, dense: true });
    for (let n = 1; n <= 40; n += 1) {
        const { cols, rows } = tiedLayout(n);
        assert.ok(rows <= 3 && cols * rows >= n && cols * (rows - 1) < n, String(n));
    }
    assert.equal(tiedLayout(null).cols, 1);
});
