import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bendFrames, curlShare, monthsBetween, shadeSpan, skimPause } from '../features/calendarTurn.mjs';

const names = (list) => list.map((d) => `${d.getFullYear()}-${d.getMonth() + 1}`);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('back to today leafs through every month in between, in order', () => {
    const today = new Date(2026, 11, 24);
    const list = monthsBetween(new Date(2026, 8, 1), today);
    assert.deepEqual(names(list), ['2026-10', '2026-11', '2026-12']);
    assert.equal(list.at(-1), today);
});

test('skimming works backwards and across the new year', () => {
    assert.deepEqual(names(monthsBetween(new Date(2027, 1, 1), new Date(2026, 10, 9))), ['2027-1', '2026-12', '2026-11']);
    assert.deepEqual(names(monthsBetween(new Date(2026, 11, 1), new Date(2026, 11, 24))), ['2026-12']);
});

test('a long skim still takes about two seconds', () => {
    for (let n = 1; n <= 12; n += 1) assert.ok(skimPause(n) * n <= 2000, `${n} months`);
});

test('the curl is shared out in full, most of it at the foot', () => {
    const shares = [0, 1, 2, 3, 4, 5].map((i) => curlShare(i, 6));
    assert.ok(Math.abs(shares.reduce((a, b) => a + b) - 1) < 1e-9);
    assert.ok(shares[5] > shares[1]);
});

test('the shade runs on from strip to strip without a seam', () => {
    for (let i = 0; i < 5; i += 1) assert.equal(shadeSpan(i, 6)[1], shadeSpan(i + 1, 6)[0]);
});

test('a sheet starts flat and ends gone, moving only transform and opacity', () => {
    const { turn, shade, fade } = bendFrames(0, 6);
    assert.equal(turn[0].transform, 'rotateX(0deg)');
    assert.equal(fade.at(-1).opacity, 0);
    [...turn, ...shade, ...fade].forEach((f) => Object.keys(f).forEach((k) => assert.ok(['offset', 'transform', 'opacity'].includes(k))));
});

test('no splash covers the calendar while its stars load', () => {
    assert.doesNotMatch(read('templates/app/tabs/calendar.js'), /calendar-loader|Counting the stars/);
    assert.doesNotMatch(read('ui/core/listeners.js'), /qc-travel/);
    assert.match(read('db/actions/history.js'), /gcq:stars-loading/);
});
