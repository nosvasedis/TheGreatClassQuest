import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MAX_BEAD, MIN_BEAD, beadAt, scrollFor } from '../ui/questRailCore.mjs';

const page = { view: 500, full: 2000, rail: 400 };

test('the bead shows how much of the page is seen and how far it has travelled', () => {
    assert.deepEqual(beadAt({ ...page, top: 0 }), { size: 100, share: 0, y: 0 });
    assert.deepEqual(beadAt({ ...page, top: 750 }), { size: 100, share: 0.5, y: 150 });
    assert.equal(beadAt({ ...page, top: 1500 }).y, 300);
    assert.equal(beadAt({ ...page, top: 9999 }).y, 300, 'never leaves the rail');
    assert.equal(beadAt({ ...page, full: 600, top: 0 }).size, MAX_BEAD, 'never a long bar');
    assert.equal(beadAt({ ...page, full: 90000, top: 0 }).size, MIN_BEAD, 'always large enough to catch');
});

test('no bead when there is nothing to scroll', () => {
    assert.equal(beadAt({ ...page, full: 501, top: 0 }), null);
    assert.equal(beadAt({ view: 0, full: 0, top: 0, rail: 0 }), null);
});

test('pulling the bead lands on the same place it shows', () => {
    const { size, y } = beadAt({ ...page, top: 600 });
    assert.equal(scrollFor(y, { ...page, size }), 600);
    assert.equal(scrollFor(-50, { ...page, size }), 0);
    assert.equal(scrollFor(5000, { ...page, size }), 1500);
});

test('the page keeps its full width: <main> hides its own bar and wears the rail', () => {
    const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.match(read('templates/app/tabs/index.js'), /<main class="[^"]*quest-railed/);
    assert.match(read('styles/scrollbars.css'), /\.quest-railed \{ scrollbar-width: none; \}/);
    // One look everywhere: these two properties would switch the drawn scrollbar off in Chrome.
    for (const dir of ['styles', 'mobile/styles', 'features/campfire']) {
        for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((n) => n.endsWith('.css') && n !== 'scrollbars.css')) {
            assert.doesNotMatch(read(`${dir}/${f}`), /scrollbar-width: ?thin|scrollbar-color:/, `${dir}/${f}`);
        }
    }
});
