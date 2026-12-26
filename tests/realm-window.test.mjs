import test from 'node:test';
import assert from 'node:assert/strict';
import { REALM_VIEWS, placeParties, realmCamera } from '../features/questWorld/realmWindowCore.mjs';
import { WORLD_H, WORLD_W, pointAtProgress } from '../features/questWorld/worldGeometry.mjs';

const party = (id, progress, extra = {}) => ({ id, name: id, logo: '🦊', level: 1, stars: progress, goal: 100, progress, ...extra });

test('every window stays inside the map at any size', () => {
    for (const [w, h] of [[640, 420], [900, 520], [340, 240], [500, 700]]) {
        Object.keys(REALM_VIEWS).forEach((place) => {
            const { scale, x, y } = realmCamera(place, w, h);
            assert.ok(x <= 0 && y <= 0 && x + WORLD_W * scale >= w - 0.01 && y + WORLD_H * scale >= h - 0.01, `${place} ${w}x${h}`);
        });
    }
});

test('parties stand on the road and apart from each other', () => {
    const one = placeParties([party('a', 44)])[0];
    const at = pointAtProgress(44);
    assert.ok(Math.hypot(one.x - at.x, one.y - at.y) < 0.01);
    const many = placeParties([44, 44, 45, 46].map((p, i) => party(`p${i}`, p)));
    many.forEach((a, i) => many.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 80)));
    assert.deepEqual(placeParties([]), []);
});
