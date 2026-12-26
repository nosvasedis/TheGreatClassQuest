import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cssPicture } from '../ui/core/pictureScene.mjs';
import { closeUpWordsHtml, pagerHtml, relicMoment, riteLook, sceneHtml, splitKeptPromise, titleHtml } from '../ui/core/itemWindowView.mjs';
import { keepsakeDrawing } from '../ui/core/itemArt.mjs';
import { LEGENDARY_ARTIFACTS } from '../features/legendaryCatalog.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const look = riteLook({ kind: 'treasure', tier: 'rare' });

test('a picture paints the whole stage, and its address cannot break out', () => {
    const url = 'https://x.test/o/a%2Fb.png?alt=media&token=1';
    const html = sceneHtml({ kind: 'treasure', image: url }, look);
    assert.match(html, /itw-scene--picture/);
    assert.ok(html.includes(`--pic:url('${url.replace('&', '&amp;')}')`));
    assert.equal(cssPicture(`a');color:red;x:url("b\\`), "url('a%27%29;color:red;x:url%28%22b%5c')");
    assert.doesNotMatch(sceneHtml({ image: '"><script>x' }, look), /<script>/);
});

test('things without a background of their own stand on the stone, drawn by us', () => {
    const none = sceneHtml({ kind: 'treasure', tier: 'rare', icon: '🎁' }, look);
    assert.match(none, /itw-scene--drawn/);
    assert.match(none, /itw-chest/);
    assert.doesNotMatch(none, /🎁/);
    assert.match(sceneHtml({ kind: 'keepsake', image: 'data:image/svg+xml,%3Csvg%3E' }, look), /itw-scene--drawn/);
    for (const { id } of LEGENDARY_ARTIFACTS) assert.match(sceneHtml({ kind: 'relic', id, artId: id }, look), /<span class="lg-live itw-drawing itw-relic"><relic-aurora /, id);
    assert.match(sceneHtml({ kind: 'relic', artId: 'leg_luck' }, look), /itw-drawing/);
    assert.deepEqual(['ember_o1', 'starpath_3_h', 'starpath_8_h', 'starpath_12_h', 'w1'].map(keepsakeDrawing), ['ember', 'charm', 'map', 'astrolabe', '']);
});

test('the words say when a relic can be used', () => {
    const at = (id, about = {}) => relicMoment(id, { guildId: 'g', timers: 1, monthKey: '2026-12', name: 'Ana', ...about });
    for (const { id } of LEGENDARY_ARTIFACTS) assert.equal(at(id).tone, 'ready', id);
    assert.match(at('leg_quill', { count: 3 }).text, /3 uses left/);
    assert.equal(at('leg_hourglass', { timers: 0 }).tone, 'wait');
    assert.equal(at('leg_pathfinder', { mapUsed: true }).tone, 'wait');
    assert.match(at('leg_bulwark', { guildId: '' }).text, /Ana is not in one/);
    assert.equal(at('leg_gilded', { score: { hasGildedEffect: true } }).tone, 'spare');
    const voucher = { aurumVoucherPercent: 25, aurumVoucherMonth: '2026-12' };
    assert.equal(at('leg_aurum_silver', { score: voucher }).tone, 'wait');
    assert.equal(at('leg_aurum', { score: voucher }).tone, 'ready', 'a bigger discount may replace a smaller one');
    assert.equal(at('leg_aurum_silver', { score: { ...voucher, aurumVoucherMonth: '2026-11' } }).tone, 'ready');
});

test('the paper keeps every fact, escapes names and never cuts a long one', () => {
    const info = {
        kind: 'treasure', tier: 'rare', name: '<b>Lamp</b>', kicker: 'Treasure · Rare', owner: 'Ana', ownerWord: 'treasure', description: 'Warm & bright',
        set: { tier: 'rare', need: 2, inSet: 1, filled: 1, toNext: 1 }, tags: [{ icon: 'stall', text: 'Mystic Market' }, { icon: 'calendar', text: 'Found Oct 2026' }], action: null, status: null,
    };
    const html = closeUpWordsHtml(info, { name: 'Ana' });
    for (const part of ['&lt;b&gt;Lamp', 'Treasure · Rare', 'Ana</b>’s treasure', 'Warm &amp; bright', '2 Rare treasures = +6', '1 set filled.', '1 more for the next.', 'Mystic Market', 'Found Oct 2026', '>Back<']) assert.ok(html.includes(part), part);
    assert.doesNotMatch(html, /data-icu="use"/);
    const relic = closeUpWordsHtml({ ...info, set: null, action: { label: 'Use it' } }, null);
    assert.match(relic, /itw-btn--gold" data-icu="use"/);
    assert.match(relic, /Keep it/);
    assert.match(titleHtml('t', 'Counterclockwise Thunderstormwatcher'), /is-longer/);
    assert.doesNotMatch(titleHtml('t', 'Sky Map'), /is-long/);
    assert.equal(pagerHtml(0, 1), '');
    assert.match(pagerHtml(2, 13), /<b>3<\/b> of 13/);
    assert.deepEqual(splitKeptPromise("Kept The Artist's Promise: I draw: daily"), { oath: "The Artist's Promise", promise: 'I draw: daily' });
});

test('the window has only our own signs, and only transform and opacity move', () => {
    for (const file of ['itemWindowView.mjs', 'itemArt.mjs', 'itemCloseUp.js', 'itemUseRite.js']) assert.doesNotMatch(read(`../ui/core/${file}`), /class="fa[sb]? |fa-solid|\p{Extended_Pictographic}/u, file);
    for (const sheet of ['item_window', 'item_closeup', 'item_use']) {
        const css = read(`../styles/${sheet}.css`);
        for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
            assert.match(name, /^(itw|iur)-/);
            assert.deepEqual([...body.matchAll(/([\w-]+):/g)].map((m) => m[1]).filter((p) => !['transform', 'opacity'].includes(p)), [], name);
        }
        assert.doesNotMatch(css, /backdrop-filter|:has\(/);
    }
});

test('snapshot copies and reordered inventories preserve a viewed relic stack or treasure, not the old index', async () => {
    const { itemSelection, findSelection } = await import('../ui/core/itemCloseUpSelection.mjs');
    const { buildTrophySatchel } = await import('../features/trophyRoomCore.mjs');
    const bag = (list) => buildTrophySatchel(list, { isUsable: (name) => name.startsWith('Relic') });
    const a = { id: 'a', name: 'Relic A' }, b = { id: 'b', name: 'Relic B' };
    const p = { id: 'treasure', name: 'Treasure', acquiredAt: '2026-12-01' }, q = { ...p, acquiredAt: '2026-12-02' };
    const old = [a, b, p, q]; const fresh = structuredClone([q, b, p, { ...b, acquiredAt: '2026-12-03' }]);
    assert.equal(findSelection(itemSelection(old, bag(old), 1), fresh, bag(fresh)), 1);
    assert.equal(findSelection(itemSelection(old, bag(old), 2), fresh, bag(fresh)), 2);
    const removed = fresh.filter((i) => i.acquiredAt !== p.acquiredAt);
    assert.equal(findSelection(itemSelection(old, bag(old), 2), removed, bag(removed)), -1);
    const noFirstB = fresh.filter((i) => i !== fresh[1]);
    assert.equal(findSelection(itemSelection(old, bag(old), 1), noFirstB, bag(noFirstB)), 2);
});

test('a replaced portrait must not produce a wardrobe celebration or discard tried choices', async () => {
    const source = read('../ui/core/heroWardrobeStall.js');
    const start = source.indexOf('async function wear()');
    const body = source.slice(start, source.indexOf('async function make()', start)).replace("await import('../../features/heroForge/heroClothes.js')", '({ wearHero: save })');
    const create = Function('save', 'paintRoom', 'showToast', 'inMirror', 'quietly', "let shopper='a', tried=new Map([['hat','hat:owl']]), busy=false;" + body + ';return {wear, tried: () => tried.size, busy: () => busy};');
    const acts = []; const errors = [];
    const fixture = create(async () => false, (opt) => acts.push(opt?.act), (...args) => errors.push(args), () => ({ own: {}, hero: {} }), () => () => {});
    await fixture.wear(); assert.equal(fixture.tried(), 1); assert.equal(fixture.busy(), false); assert.ok(!acts.includes('spin>proud')); assert.equal(errors.length, 1);
});
