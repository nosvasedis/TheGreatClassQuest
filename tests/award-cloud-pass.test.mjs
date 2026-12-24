import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { billowKeyframes, bringToFront, edgePulls, mergePulls, pullTransform } from '../features/awardCloudPassPlan.mjs';

const box = (left, top, width = 440, height = 450) => ({ left, top, width, height, right: left + width, bottom: top + height });

/** Where the edges of a box are once its transform is applied about its middle. */
function moved(b, transform) {
    const [x, y, sx, sy] = transform.match(/-?\d+(\.\d+)?/g).map(Number);
    const cx = b.left + b.width / 2 + x;
    const cy = b.top + b.height / 2 + y;
    return { left: cx - (b.width * sx) / 2, right: cx + (b.width * sx) / 2, top: cy - (b.height * sy) / 2, bottom: cy + (b.height * sy) / 2 };
}

test('side by side, only the touching edges draw in, until there is sky between them', () => {
    const a = box(100, 60);
    const b = box(512, 75);
    const pulls = edgePulls(a, b);
    const left = moved(a, pullTransform(a, pulls.mine));
    const right = moved(b, pullTransform(b, pulls.other));
    assert.ok(left.right < right.left);
    assert.ok(Math.abs(left.left - a.left) < 0.1 && Math.abs(right.right - b.right) < 0.1, 'the far edges stay put');
});

test('one above the other part up and down; clouds that are apart are left alone', () => {
    const a = box(100, 60);
    const below = box(110, 495);
    const pulls = edgePulls(a, below);
    assert.ok(pulls.mine.bottom > 0 && pulls.other.top > 0 && pulls.mine.right === 0);
    assert.equal(edgePulls(a, box(560, 60)), null);
    assert.equal(edgePulls(a, box(520, 490)), null, 'corners that barely meet');
});

test('a cloud between two neighbours draws in both sides, and always comes to rest', () => {
    const middle = box(500, 60);
    const pull = mergePulls([edgePulls(middle, box(80, 60)).mine, edgePulls(middle, box(920, 60)).mine]);
    assert.ok(pull.left > 0 && pull.right > 0);
    [true, false].forEach((inFront) => {
        assert.equal(billowKeyframes(middle, pull, inFront).at(-1).transform.replaceAll('-0', '0'), 'translate(0px, 0px) scale(1, 1)');
    });
});

test('the chosen cloud comes to the front and nobody else changes order', () => {
    assert.deepEqual(bringToFront(['a', 'b', 'c', 'd'], 'b'), ['a', 'c', 'd', 'b']);
});

test('no hover rule lifts a cloud in one frame', () => {
    const css = readFileSync(new URL('../styles/award_stars.css', import.meta.url), 'utf8');
    assert.doesNotMatch(css, /\.award-card-mount[^{]*:hover[^{]*\{[^}]*z-index/);
});
