import test from 'node:test';
import assert from 'node:assert/strict';
import { isleSpots, riseOf, starSpot, classCloud, packHeroes, fleetSpots, crowdSpots } from '../features/heroDuelsSky.mjs';

test('isles keep to the sky, apart from each other and from the team boards', () => {
    for (const boards of [false, true]) for (let n = 2; n <= 6; n += 1) {
        const spots = isleSpots(n, { boards });
        assert.equal(spots.length, n);
        const lane = spots[1].x - spots[0].x;
        assert.ok(25 * spots[0].k <= lane * 1.06, `${n} isles overlap`);
        assert.ok(spots[0].x - 12.5 * spots[0].k >= (boards ? 12 : 4), `${n}: the first isle runs off`);
        assert.ok(starSpot(spots) > spots[0].x && starSpot(spots) < spots.at(-1).x);
    }
});

test('an isle climbs to the golden line and never far beyond it', () => {
    assert.equal(riseOf(0, { target: 5 }), 0);
    assert.equal(riseOf(5, { target: 5 }), 1);
    assert.ok(riseOf(9, { target: 5 }) <= 1.04);
    // Without a target the leader always has some sky left, however many points there are.
    for (const top of [1, 6, 14, 60]) assert.ok(riseOf(top, { top }) < 0.9);
    assert.ok(riseOf(3, { top: 9 }) < riseOf(9, { top: 9 }));
});

test('the class fits on its cloud and the teams on their isles', () => {
    for (let n = 2; n <= 40; n += 1) {
        const c = classCloud(n);
        assert.ok(c.cols * c.rows >= n && c.cols * c.cell <= 92.1);
    }
    for (let teams = 1; teams <= 6; teams += 1) {
        const spots = fleetSpots(teams);
        const { rows, cell } = packHeroes(Math.ceil(36 / teams), spots[0].crew);
        assert.ok(cell > 2.5 && Math.ceil(36 / teams / rows) * cell <= spots[0].crew + 0.1, `${teams} teams`);
    }
});

test('everyone who watches has a place in the crowd', () => {
    assert.deepEqual(crowdSpots(0, isleSpots(2)).places, []);
    for (const boards of [false, true]) for (let n = 2; n <= 6; n += 1) for (const count of [1, 12, 30]) {
        const { size, places } = crowdSpots(count, isleSpots(n, { boards }));
        assert.equal(places.length, count);
        assert.ok(size >= 1.8 && places.every((p) => p.x > 0 && p.x < 100 && p.row < 4));
    }
});
