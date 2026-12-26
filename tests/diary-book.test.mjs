import assert from 'node:assert/strict';
import test from 'node:test';
import { monthPages, openAt, pageTurn, patchList } from '../ui/tabs/diaryBook.mjs';

test('a month reads from its first page to its newest, without touching the list it was given', () => {
    const logs = [{ id: 'c', t: 3 }, { id: 'a', t: 1 }, { id: 'b', t: 2 }];
    assert.deepEqual(monthPages(logs, (l) => l.t).map((l) => l.id), ['a', 'b', 'c']);
    assert.equal(logs[0].id, 'c');
    assert.deepEqual(monthPages(null, () => 0), []);
});

test('the book opens at the page asked for, else at today, else at the newest, and knows its neighbours', () => {
    const pages = monthPages([{ id: 'a', t: 1 }, { id: 'b', t: 2 }, { id: 'c', t: 3 }], (l) => l.t);
    const middle = openAt(pages, 'b');
    assert.equal(middle.page.id, 'b'); assert.equal(middle.index, 1);
    assert.ok(middle.before && middle.after);
    const newest = openAt(pages, 'gone', 'no such day');
    assert.equal(newest.page.id, 'c'); assert.ok(!newest.after);
    assert.ok(!openAt([], 'a', 'x').page);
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
