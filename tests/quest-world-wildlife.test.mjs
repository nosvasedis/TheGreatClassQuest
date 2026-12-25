import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mesh } from '../features/questWorld/land/meshKit.mjs';
import { SPRITES } from '../features/questWorld/land/landSprites.mjs';
import { HERD } from '../features/questWorld/land/wildlife.mjs';
import { buildWorldSprites } from '../features/questWorld/worldArt.mjs';
import { pointAtProgress } from '../features/questWorld/worldGeometry.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the wildlife is modelled: every piece has a sound mesh inside its picture', () => {
    ['swan', 'cygnet', 'geese-up', 'geese-down', 'eagle', 'fish', 'lantern'].forEach((name) => {
        const m = new Mesh();
        const { model, centre, half } = SPRITES[name];
        model(m, {});
        assert.ok(m.count > 300, name);
        for (let i = 0; i < m.count; i += 1) {
            const at = [0, 1, 2].map((k) => m.f[i * 7 + k]);
            assert.ok(at.every(Number.isFinite), name);
            assert.ok(Math.abs(at[0] - centre[0]) <= half, `${name} fits its width`);
        }
    });
});

test('the deer stand clear of the road', () => {
    assert.equal(HERD.length, 3);
    HERD.forEach(([x, y, , draw]) => {
        const m = new Mesh();
        draw(m);
        assert.ok(m.count > 500);
        for (let p = 0; p <= 100; p += 0.5) {
            const road = pointAtProgress(p);
            assert.ok(Math.hypot(road.x - x, road.y - y) > 45, `deer at ${x},${y}`);
        }
    });
});

test('the living pieces of the map are painted by the land\'s own renderer', () => {
    const sprites = buildWorldSprites();
    ['geese', 'swan', 'lanterns', 'fish', 'eagle'].forEach((kind) => {
        const found = sprites.filter((sprite) => sprite.kind === kind);
        assert.ok(found.length, kind);
        found.forEach((sprite) => {
            assert.match(sprite.html, /data-qw-prop=/);
            assert.doesNotMatch(sprite.html, /<svg/);
        });
    });
    assert.doesNotMatch(read('features/questWorld/worldScene.js') + read('styles/quest_world.css'), /tq-lt__|leagueTouch/);
});
