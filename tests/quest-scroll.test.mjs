import test from 'node:test';
import assert from 'node:assert/strict';
import { OPEN_RADIUS, ROLLED_RADIUS, SCROLL_BOX, scrollRolls } from '../features/questWorld/scrollGeometry.mjs';
import { CORD_PIECES, CORD_TIME, cordSvg, createCord } from '../features/questWorld/scrollCord.mjs';
import { CLOSING, OPENING, bloomDistance, closingAt, openingAt, whenAt } from '../features/questWorld/scrollShow.mjs';

test('the rolls start touching, end past the paper and stay on the canvas', () => {
    const shut = scrollRolls(0);
    const open = scrollRolls(1);
    assert.ok(Math.abs(shut.right - shut.left - 2 * ROLLED_RADIUS) < 1e-9);
    assert.ok(open.left < 0 && open.right > 1 && Math.abs(open.radius - OPEN_RADIUS) < 1e-9);
    assert.ok(open.left - open.radius >= SCROLL_BOX[0]);
    assert.deepEqual(scrollRolls('x'), shut);
});

test('opening is smooth, ends open with every corner in colour, and parties leave last', () => {
    for (const tier of ['full', 'lite']) {
        const c = OPENING[tier];
        let before = openingAt(0, tier);
        assert.equal(before.open, 0);
        for (let ms = 16; ms <= c.total; ms += 16) {
            const now = openingAt(ms, tier);
            assert.ok(Math.abs(now.open - before.open) < 0.03, `${tier} jumps at ${ms}`);
            assert.ok(now.bloom >= before.bloom - 1e-9);
            before = now;
        }
        const end = openingAt(c.total, tier);
        assert.ok(end.done && end.open === 1);
        assert.ok(end.bloom >= Math.max(...[[0, 0], [1, 0], [0, 0.5625], [1, 0.5625]].map(([x, y]) => bloomDistance(x, y))));
        assert.ok(c.go >= c.part + c.open, 'parties wait for the rolls to rest');
    }
});

test('the cord is pulled loose as one string: no jumps, no stretching, gone while the rolls part', () => {
    assert.match(cordSvg(), /data-cord="loop-l".*data-cord="loop-r"/s);
    const cord = createCord();
    const all = () => CORD_PIECES.flatMap((name) => cord.piece(name));
    const reach = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
    const loop = reach(cord.piece('loop-l'));
    let before = cord.end('r');
    for (let ms = 16; ms <= CORD_TIME.gone; ms += 16) {
        cord.advance(ms);
        const end = cord.end('r');
        assert.ok(Math.hypot(end.x - before.x, end.y - before.y) < 45, `the end jumps at ${ms}`);
        before = end;
        assert.ok(all().flat().every(Number.isFinite));
        assert.ok(reach(cord.piece('loop-l')) < loop * 1.35, `the string stretches at ${ms}`);
    }
    assert.equal(cord.alpha, 0);
    assert.ok(all().every(([, y]) => y > 60), 'it has dropped clear of the seal');
    for (const tier of ['full', 'lite']) {
        const c = OPENING[tier];
        assert.ok(c.pull < c.melt && c.part >= c.pull + 0.8 * CORD_TIME.slip && c.pull + CORD_TIME.gone < c.part + c.open);
    }
});

test('closing ends rolled, and a half-open scroll can be taken over', () => {
    const end = closingAt(CLOSING.total);
    assert.ok(end.done && end.open < 1e-6);
    const at = whenAt(closingAt, 'open', 0.5, CLOSING.total);
    assert.ok(Math.abs(closingAt(at).open - 0.5) < 0.03);
});
