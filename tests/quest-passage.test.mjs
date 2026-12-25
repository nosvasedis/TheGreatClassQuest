import test from 'node:test';
import assert from 'node:assert/strict';
import { coverClouds, growPose } from '../features/questPassageCore.mjs';

const box = (left, top, width, height) => ({ left, top, width, height });

test('the picture grows until the same thing lies in the same place', () => {
    const view = box(200, 20, 500, 300);
    const from = box(150, -10, 640, 360);
    const to = box(-300, -80, 1920, 1080);
    const pose = growPose(view, from, to);
    assert.equal(pose.scale, 3);
    // A point of the picture moves to left + x + (point - left) × scale.
    assert.equal(view.left + pose.x + (from.left - view.left) * pose.scale, to.left);
    assert.equal(view.top + pose.y + (from.top - view.top) * pose.scale, to.top);
    assert.equal(growPose(view, box(0, 0, 0, 0), to), null);
});

test('every cloud leaves the screen on its own side', () => {
    for (const [width, height] of [[1366, 768], [1920, 1080], [390, 844]]) {
        assert.equal(coverClouds({ width, height }, { lite: true }).length, 4);
        for (const c of coverClouds({ width, height })) {
            const x = c.x + c.awayX; const y = c.y + c.awayY; const half = c.width / 2;
            const tall = c.width * 0.45;
            assert.ok(x + half <= 0 || x - half >= width || y + tall <= 0 || y - tall >= height, `${width}×${height} ${c.picture} at ${x},${y}`);
        }
    }
});
