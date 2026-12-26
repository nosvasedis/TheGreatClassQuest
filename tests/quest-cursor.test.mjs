import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import postcss from 'postcss';
import questCursorCss from '../scripts/postcss-quest-cursor.cjs';
import { ALL_FRAMES, ANIMATED_STATES, CARRIED, EDGE, FIRST_FRAMES, FORMS, LOOPS, ROADS, SIZES, STEP_MS, cursorCss, cursorPath,
    edgeCss, edgeCuts, edgesAt, loopFrameAt, pathLength, patience, placeOf, resolveQuestCursor, restFrame, sizeFor } from '../ui/questCursorCore.mjs';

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
        for (const name of ALL_FRAMES.filter(frame => frame === state || new RegExp(`^${state}[.+!*~]`).test(frame))) {
            assert.deepEqual(all[name].slice(0, 2), [x, y], name);
        }
    }
});

test('any form can become any other, calmly, and only through pictures that exist', () => {
    const names = Object.keys(FORMS);
    for (const from of names) for (const to of names) {
        const path = cursorPath(from, to);
        assert.ok(path.every(frame => ALL_FRAMES.includes(restFrame(frame))), `${from} to ${to}: ${path}`);
        assert.equal(new Set(path).size, path.length);
        if (from === to) { assert.deepEqual(path, []); continue; }
        assert.ok(path.length >= 2, `${from} to ${to} never snaps`);
        assert.ok(pathLength(path) <= 520, `${from} to ${to} takes ${pathLength(path)}ms`);
        assert.ok(cursorPath(from, to, true).length <= 8, 'the brief way for slow machines');
        assert.deepEqual(path, cursorPath(to, from).reverse(), 'the way home is the same road');
    }
    for (const road of ROADS) {
        const [from, to] = road.split('>');
        assert.ok(cursorPath(from, to).every(frame => frame.startsWith(`${road}.`)), `${road} keeps its own road`);
        assert.ok(pathLength(cursorPath(from, to)) >= 200, 'time to breathe');
    }
    assert.ok(STEP_MS >= 30, 'the browser itself refreshes a still cursor only every 20ms or so');
    assert.deepEqual(cursorPath('native', 'pointer'), []);
});

test('a change called off halfway turns round where it is', () => {
    const path = cursorPath('default', 'pointer');
    assert.deepEqual(cursorPath(path[2], 'default'), [path[1], path[0]]);
    assert.deepEqual(cursorPath(path[2], 'pointer'), path.slice(3));
    assert.deepEqual(['pointer!press', 'default*2', 'wait.7', 'default>pointer.1', 'star+0'].map(placeOf), ['pointer', 'default', 'wait', 'default>pointer.1', 'star+0']);
});

test('the cursor waits a breath before it changes, except into and out of our care and after work', () => {
    assert.equal(patience('native', 'pointer'), 0);
    assert.equal(patience('default', 'native'), 0);
    assert.equal(patience('wait', 'default'), 0);
    for (const to of ['pointer', 'default', 'text', 'blocked']) assert.ok(patience(to === 'pointer' ? 'default' : 'pointer', to) >= 50 && patience('pointer', to) <= 120);
});

test('at every spot of the page one of the offered pictures fits, with the aiming point in place', () => {
    const width = 400, height = 300;
    for (const [state, hot] of Object.entries(FORMS)) {
        for (const x of [0, 1, 3, 11, 17, 40, 200, 370, 385, 396, 399]) for (const y of [0, 1, 2, 9, 15, 150, 270, 290, 297, 299]) {
            const sides = edgesAt({ x, y }, width, height);
            const fits = [[0, 0, 0, 0], ...edgeCuts(hot, sides)].find(([left, top, right, bottom]) =>
                x - hot[0] + left >= 0 && y - hot[1] + top >= 0 && x - hot[0] + 32 - right <= width && y - hot[1] + 32 - bottom <= height);
            assert.ok(fits, `${state} at ${x},${y} (${sides})`);
            assert.ok(hot[0] - fits[0] >= 0 && hot[1] - fits[1] >= 0 && 32 - fits[2] > hot[0] && 32 - fits[3] > hot[1], `${state}: aiming point kept`);
        }
    }
    assert.equal(edgesAt({ x: EDGE, y: EDGE }, width, height), '');
    assert.match(edgeCss([12, 3, 'AAAA'], [[12, 3, 'blob:x']], 48, 'pointer'), /^image-set\(url\("data:[^"]+"\) 1\.5x\) 12 3, image-set\(url\("blob:x#gcq-quest-cursor"\) 1\.5x\) 12 3, pointer$/);
});

test('the style sheets offer our pictures by name and keep the plain keyword', async () => {
    const { css } = await postcss([questCursorCss()]).process('a { cursor: pointer } b { cursor: none } i { cursor: not-allowed !important }', { from: undefined });
    assert.equal(css, 'a { cursor: var(--gcq-cursor-now, var(--gcq-cursor-rest,)) pointer } b { cursor: none } i { cursor: var(--gcq-cursor-now, var(--gcq-cursor-rest,)) not-allowed !important }');
    const keywords = new Set(Object.entries(FORMS).filter(([name]) => !['star', 'coin', 'quill'].includes(name)).map(([, [,, keyword]]) => keyword));
    assert.deepEqual(new Set(questCursorCss.FORMS), keywords);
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
    assert.ok(size(art[32].more) < 130, `${size(art[32].more)} KiB`);
});
