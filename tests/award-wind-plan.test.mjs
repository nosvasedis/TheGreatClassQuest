import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WIND_TIMES, windInDelays, windInKeyframes, windOut } from '../features/awardWindPlan.mjs';

const grid = [0, 1, 2, 3, 4, 5].map((n) => ({ left: 40 + (n % 3) * 430, top: 150 + Math.floor(n / 3) * 470, width: 420, height: 440 }));
const read = (frame) => {
    if (frame.transform === 'none') return { x: 0, y: 0, turn: 0, scale: 1 };
    const [x, y, turn, scale] = frame.transform.match(/-?\d+(\.\d+)?/g).map(Number);
    return { x, y, turn, scale };
};

test('clouds fly in from the left, a little past their place, and land exactly on it', () => {
    grid.forEach((box, n) => {
        const frames = windInKeyframes(box, n, 1366);
        const path = frames.map(read);
        assert.ok(path[0].x < -300, 'starts well to the left');
        assert.equal(frames[0].opacity, 0, 'out of sight until the breeze has it');
        const past = Math.max(...path.map((p) => p.x));
        assert.ok(past > 4 && past < 60, `swings gently past its place (${past})`);
        assert.deepEqual(frames.at(-1), { transform: 'none', opacity: 1 });
        assert.ok(Math.abs(path.at(-2).x) < 3 && Math.abs(path.at(-2).y) < 1 && Math.abs(path.at(-2).turn) < 0.3, 'no snap at the end');
    });
});

test('the flight is one soft curve: speed never jumps from one moment to the next', () => {
    grid.forEach((box, n) => {
        const path = windInKeyframes(box, n, 1366).map(read);
        const steps = path.slice(1).map((p, i) => p.x - path[i].x);
        const span = Math.abs(path[0].x);
        steps.slice(1).forEach((s, i) => assert.ok(Math.abs(s - steps[i]) < span * 0.05, `cloud ${n}, moment ${i}`));
    });
});

test('the furthest cloud of a row sets off first and nobody waits long', () => {
    const waits = windInDelays(grid);
    assert.equal(Math.min(...waits), 0);
    assert.ok(waits[2] < waits[1] && waits[1] < waits[0]);
    const crowd = Array.from({ length: 30 }, (_, n) => ({ left: (n % 3) * 430, top: Math.floor(n / 3) * 470, width: 420, height: 440 }));
    assert.ok(Math.max(...windInDelays(crowd)) <= WIND_TIMES.longestWait);
    assert.deepEqual(windInDelays([]), []);
});

test('the breeze takes every cloud away before the new ones are drawn', () => {
    grid.forEach((box, n) => {
        const { delay, to } = windOut(box, n, 1366);
        assert.ok(delay >= 0 && delay <= WIND_TIMES.outSpread);
        assert.equal(to.opacity, 0);
        assert.ok(read(to).x > 0, 'the same way the new ones travel');
    });
    assert.ok(WIND_TIMES.out + WIND_TIMES.outSpread <= WIND_TIMES.away + 50);
});

test('choosing a class draws Award Stars once, and no class always means the class clouds', () => {
    const source = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const selectors = source('../ui/tabs/log.js').match(/export function updateAllClassSelectors[\s\S]*?\n}/)[0];
    assert.doesNotMatch(selectors, /renderAwardStars/, 'the tab refresh that follows draws it');
    const award = source('../ui/tabs/award.js');
    const named = award.match(/export function renderAwardStarsStudentList[\s\S]*?\n}/)[0];
    assert.match(named, /renderAwardStarsTab\(/, 'one way in, so a missing class cannot draw an empty cloud');
    assert.doesNotMatch(award, /renderAwardEmptyState\(\w+, '/, 'an empty state always has its icon, title and line');
});
