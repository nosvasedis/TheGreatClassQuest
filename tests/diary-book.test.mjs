import assert from 'node:assert/strict';
import test from 'node:test';
import { pageTurn, patchList, trailPath, trailPoints, trailStops } from '../ui/tabs/diaryBook.mjs';

test('stops walk left to right and stay on the page, even in a full month', () => {
    for (const count of [1, 3, 9, 23]) {
        const points = trailPoints(count);
        assert.equal(points.length, count);
        points.forEach((p, i) => {
            assert.ok(p.x >= 8 && p.x <= 72 && p.y > 20 && p.y < 80);
            if (i) assert.ok(p.x > points[i - 1].x);
        });
    }
    assert.deepEqual(trailPoints(0), []);
    assert.match(trailPath(), /^M0 [\d.]+(L\d+ [\d.]+){20}$/);
});

test('the trail runs from the first page to the newest without touching the list it was given', () => {
    const logs = [{ id: 'c', t: 3 }, { id: 'a', t: 1 }, { id: 'b', t: 2 }];
    assert.deepEqual(trailStops(logs, (l) => l.t).map((s) => s.log.id), ['a', 'b', 'c']);
    assert.equal(logs[0].id, 'c');
    assert.deepEqual(trailStops(null, () => 0), []);
});

test('the leaf turns forward for a later month, back for an earlier one, also over New Year', () => {
    assert.equal(pageTurn('12-2026', '01-2027'), 1);
    assert.equal(pageTurn('01-2027', '09-2026'), -1);
    assert.equal(pageTurn('10-2026', '10-2026'), 0);
    assert.equal(pageTurn('', '10-2026'), 0);
});

/** Just enough of a DOM list for patchList. */
function fakeRoot() {
    const children = [];
    const el = (id) => ({
        dataset: { logId: id },
        remove() { children.splice(children.indexOf(this), 1); },
        replaceWith(next) { children[children.indexOf(this)] = next; }
    });
    return {
        children, el,
        insertBefore(node, ref) {
            if (children.includes(node)) children.splice(children.indexOf(node), 1);
            children.splice(ref ? children.indexOf(ref) : children.length, 0, node);
        }
    };
}

test('an unchanged page keeps its element; a changed one is replaced, a removed one goes', () => {
    const root = fakeRoot();
    const make = (html) => root.el(html.split(':')[0]);
    assert.deepEqual(patchList(root, [{ id: 'a', html: 'a:1' }, { id: 'b', html: 'b:1' }], make), ['a', 'b']);
    const [a, b] = root.children;
    assert.deepEqual(patchList(root, [{ id: 'n', html: 'n:1' }, { id: 'a', html: 'a:1' }, { id: 'b', html: 'b:2' }], make), ['n']);
    assert.deepEqual(root.children.map((c) => c.dataset.logId), ['n', 'a', 'b']);
    assert.equal(root.children[1], a);
    assert.notEqual(root.children[2], b);
    patchList(root, [{ id: 'a', html: 'a:1' }], make);
    assert.deepEqual(root.children, [a]);
});
