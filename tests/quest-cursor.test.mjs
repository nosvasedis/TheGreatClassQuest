import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { ALL_FRAMES, ANIMATED_STATES, CARRIED, FIRST_FRAMES, FORMS, LOOPS, ROADS, SIZES, cursorCss, cursorPath,
    loopFrameAt, pathLength, resolveQuestCursor, restFrame, sizeFor } from '../ui/questCursorCore.mjs';

const art = Object.fromEntries(await Promise.all(SIZES.map(async size => [size, {
    first: (await import(`../ui/questCursorArt/first${size}.js`)).default,
    more: (await import(`../ui/questCursorArt/more${size}.js`)).default,
}])));

test('cursor policy follows semantic controls and editable or selectable text', () => {
    assert.equal(resolveQuestCursor(), 'default');
    assert.equal(resolveQuestCursor({ interactive: true, text: true }), 'pointer');
    assert.equal(resolveQuestCursor({ text: true }), 'text');
    for (const cursor of ['pointer', 'text', 'grab', 'grabbing', 'move', 'help', 'crosshair', 'zoom-in', 'zoom-out']) {
        assert.equal(resolveQuestCursor({ cursor }), cursor);
    }
});

test('loading wins over disabled state but does not turn every disabled control into loading', () => {
    assert.equal(resolveQuestCursor({ disabled: true, interactive: true }), 'blocked');
    assert.equal(resolveQuestCursor({ disabled: true, busy: true }), 'progress');
    assert.equal(resolveQuestCursor({ busy: 'wait', interactive: true }), 'wait');
    assert.equal(resolveQuestCursor({ cursor: 'wait', disabled: true }), 'wait');
    assert.equal(resolveQuestCursor({ cursor: 'progress', disabled: true }), 'progress');
    assert.equal(resolveQuestCursor({ cursor: 'no-drop' }), 'blocked');
});

test('OS resize, precision, invisible and application-supplied cursors survive', () => {
    for (const cursor of ['none', 'ew-resize', 'ns-resize', 'nwse-resize', 'nesw-resize', 'col-resize', 'row-resize', 'vertical-text', 'copy', 'alias', 'cell', 'url("custom.svg") 2 2, pointer']) {
        assert.equal(resolveQuestCursor({ cursor, interactive: true, busy: true }), 'native', cursor);
    }
    assert.equal(resolveQuestCursor({ native: true, interactive: true }), 'native');
});

test('special forms appear only where the plain one would, and only in fields and beloved places', () => {
    assert.equal(resolveQuestCursor({ cursor: 'text', field: true }), 'quill');
    assert.equal(resolveQuestCursor({ text: true, field: true }), 'quill');
    assert.equal(resolveQuestCursor({ cursor: 'text' }), 'text');
    assert.equal(resolveQuestCursor({ cursor: 'pointer', interactive: true, gift: 'star' }), 'star');
    assert.equal(resolveQuestCursor({ cursor: 'pointer', interactive: true, gift: 'coin' }), 'coin');
    assert.equal(resolveQuestCursor({ interactive: true, gift: 'star', disabled: true }), 'blocked');
    assert.equal(resolveQuestCursor({ interactive: true, gift: 'coin', busy: true }), 'progress');
    assert.equal(resolveQuestCursor({ interactive: true, gift: 'anything' }), 'pointer');
});

test('every picture is on file in every size, as a real WebP cursor with an aiming point inside it', () => {
    for (const size of SIZES) {
        const { first, more } = art[size];
        assert.deepEqual(Object.keys(first), FIRST_FRAMES);
        assert.deepEqual(new Set([...Object.keys(first), ...Object.keys(more)]), new Set(ALL_FRAMES));
        for (const [name, [x, y, data]] of Object.entries({ ...first, ...more })) {
            const bytes = Buffer.from(data, 'base64');
            assert.equal(bytes.toString('latin1', 0, 4) + bytes.toString('latin1', 8, 12), 'RIFFWEBP', name);
            // Lossless WebP: 14 bits of width - 1, then 14 bits of height - 1.
            const at = bytes.indexOf('VP8L') + 9, bits = bytes.readUInt32LE(at);
            assert.deepEqual([(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1], [size, size], name);
            assert.ok(Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < 32 && y >= 0 && y < 32, name);
        }
    }
});

test('the aiming point is the same in a form, its press, its gleam and its busy loop', () => {
    const all = { ...art[32].first, ...art[32].more };
    for (const [state, [x, y]] of Object.entries(FORMS)) {
        for (const name of ALL_FRAMES.filter(frame => frame === state || new RegExp(`^${state}[.+!*]`).test(frame))) {
            assert.deepEqual(all[name].slice(0, 2), [x, y], name);
        }
    }
});

test('any form can become any other, quickly, and only through pictures that exist', () => {
    const names = Object.keys(FORMS);
    for (const from of names) for (const to of names) {
        const path = cursorPath(from, to);
        assert.ok(path.every(frame => ALL_FRAMES.includes(frame)), `${from} to ${to}: ${path}`);
        assert.equal(new Set(path).size, path.length);
        if (from === to) { assert.deepEqual(path, []); continue; }
        if (CARRIED[from] !== to) assert.ok(path.length, `${from} to ${to}`);
        assert.ok(pathLength(path) <= 180, `${from} to ${to} takes ${pathLength(path)}ms`);
        assert.ok(cursorPath(from, to, true).length <= 1, 'the brief way for slow machines');
    }
    for (const road of ROADS) {
        const [from, to] = road.split('>');
        assert.deepEqual(cursorPath(from, to), cursorPath(to, from).reverse(), 'the way home is the same road');
    }
    assert.deepEqual(cursorPath('native', 'pointer'), []);
});

test('the hourglass loops: sand only runs down, then the glass turns over', () => {
    assert.deepEqual(new Set(Object.keys(LOOPS)), ANIMATED_STATES);
    for (const [state, steps] of Object.entries(LOOPS)) {
        const sand = steps.map(step => step.sand), angles = steps.map(step => step.angle);
        assert.equal(sand[0], 0);
        assert.ok(sand.every((value, i) => i === 0 || value >= sand[i - 1]));
        assert.ok(angles.every((value, i) => i === 0 || (value >= angles[i - 1] && value - angles[i - 1] <= 60)));
        assert.ok(angles.at(-1) < 180 && angles.at(-1) > 135, 'the last turn leads straight back to the start');
        const cycle = steps.reduce((sum, step) => sum + step.duration, 0);
        assert.ok(cycle >= 1500 && cycle <= 2600, `calm cycle (${cycle}ms)`);
        assert.equal(loopFrameAt(state, 0).frame, restFrame(state));
        assert.equal(loopFrameAt(state, cycle).frame, restFrame(state));
        assert.equal(loopFrameAt(state, cycle - 1).frame, `${state}.${steps.length - 1}`);
    }
});

test('each screen gets one sharp size, always 32 CSS pixels wide', () => {
    assert.deepEqual([undefined, 1, 1.1, 1.25, 1.5, 1.75, 2, 3].map(sizeFor), [32, 32, 40, 40, 48, 64, 64, 64]);
    assert.match(cursorCss([4, 3, 'AAAA'], 32, 'default'), /^url\("data:image\/webp;base64,AAAA#gcq-quest-cursor"\) 4 3, default$/);
    assert.match(cursorCss([4, 3, 'AAAA'], 48, 'default'), /^image-set\(url\([^)]+\) 1\.5x\) 4 3, default$/);
    for (const [state, [x, y, keyword]] of Object.entries(FORMS)) {
        if (['star', 'coin', 'quill'].includes(state)) continue;
        assert.equal(resolveQuestCursor({ cursor: cursorCss([x, y, 'AAAA'], 40, keyword) }), state, 'our own picture never changes its meaning');
    }
});

test('the first pictures stay a small part of the first load', () => {
    const size = part => gzipSync(JSON.stringify(part)).length / 1024;
    assert.ok(size(art[32].first) < 25, `${size(art[32].first)} KiB`);
    assert.ok(size(art[64].first) < 60, `${size(art[64].first)} KiB`);
    assert.ok(size(art[32].more) < 115, `${size(art[32].more)} KiB`);
});
