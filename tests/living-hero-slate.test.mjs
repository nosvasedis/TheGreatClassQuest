import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../functions/livingHero/catalogue.mjs';
import { heroFromPreset, heroKey, normalizeHero, settleHero } from '../functions/livingHero/recipe.mjs';
import { choose, itemsFor, shelfCards, shelvesFor, sortsFor, surprise, tabsFor } from '../features/heroForge/forgeCore.mjs';
import { groupOf, SORTS, sortOf } from '../features/heroForge/sorts.mjs';
import { afterChoice, asSlate, firstHero, stepAfter, STEPS, stepsOf } from '../features/heroForge/slate.mjs';
import { askHtml, forgeHtml, mirrorHtml, railHtml, roomHeadHtml, shelfHtml } from '../features/heroForge/forgeView.mjs';
import { KEEP_GREEK, KEEP_WORDS } from '../features/heroForge/keepWords.mjs';
import { readdirSync, readFileSync } from 'node:fs';

const kinds = Object.keys(C.KINDS).map((kind) => choose(firstHero(), 'kind', kind)); const everything = { owned: Object.keys(C.RELICS), treasures: [{ id: 'a', name: 'A', pic: 'https://x.test/a.png' }] };

test('every kind of hero has at most six tabs on a shelf, each tab once, and a short list on every page', () => {
    for (const h of kinds) for (const shelf of shelvesFor(h, everything)) {
        const tabs = tabsFor(h, shelf.id, everything); const heads = new Set(tabs.map((t) => groupOf(t)?.name || t)); assert.ok(heads.size <= 6, `${h.kind} ${shelf.id}: ${[...heads]}`);
        for (const tab of tabs) { const { kinds: list } = sortsFor(h, tab, everything); const all = itemsFor(h, tab, { ...everything, wardrobe: [] });
            for (const { id } of list.filter((k) => k.id !== 'market')) { const page = shelfCards(h, tab, { ...everything, group: id, wardrobe: [], all: true }); assert.ok(page.open.length <= 18, `${h.kind} ${tab} ${id}: ${page.open.length}`); }
            if (SORTS[tab] && all.length > 8) for (const x of all) assert.ok(sortOf(tab, x) || x.none || x.live || ['', 'class', 'none'].includes(x.id), `${tab} ${x.id} has no place`); }
    }
});
test('nothing is on two pages, and no page names a thing that does not exist', () => {
    const lists = { kind: C.KINDS, tail: C.TAILS, hair: C.HAIRS, mood: C.MOODS, cheek: C.CHEEKS, charm: C.CHARMS, outfit: C.OUTFITS, hat: C.HATS, prop: C.PROPS, wings: C.BACKS, magic: C.MAGICS, power: C.POWERS, scene: C.SCENES };
    for (const [tab, list] of Object.entries(lists)) { const ids = SORTS[tab].flatMap((s) => [...s.has]); assert.equal(new Set(ids).size, ids.length, tab); for (const id of ids) assert.ok(list[id], `${tab} ${id}`); }
});
test('the open page is the one of the thing worn, until another is asked for; what was bought has its own', () => {
    const h = choose(firstHero(), 'hat', 'pirate'); const { kinds: list, open } = sortsFor(h, 'hat'); assert.equal(list.find((k) => k.id === open).name, 'Brave'); assert.equal(sortsFor(h, 'hat', { group: 'hat-0' }).open, 'hat-0');
    const mine = sortsFor(h, 'hat', { wardrobe: ['hat:toadstool'], group: 'market' }); assert.equal(mine.open, 'market'); assert.deepEqual(shelfCards(h, 'hat', { wardrobe: ['hat:toadstool'], group: 'market' }).open.map((x) => x.id), ['', 'toadstool']);
});
test('a new hero starts as moonstone and is made in four steps, or three for an animal', () => {
    const h = firstHero(); assert.deepEqual(normalizeHero(h), h); const none = asSlate(h, new Set()); assert.equal(none.hair, undefined); assert.notDeepEqual(none.coat, h.coat); assert.notDeepEqual(none.wear, h.wear);
    assert.equal(heroKey(asSlate(h, new Set(STEPS))), heroKey({ ...h, scene: 'night' })); assert.deepEqual(stepsOf(h, {}), STEPS); assert.deepEqual(stepsOf(choose(h, 'kind', 'fox'), {}), ['kind', 'face', 'outfit']);
    assert.equal(stepAfter(h, new Set(['kind']), 'kind', {}), 'face'); assert.equal(stepAfter(h, new Set(['kind', 'hair', 'outfit']), 'outfit', {}), 'face'); assert.equal(stepAfter(h, new Set(['kind', 'hair', 'face']), 'outfit', {}), '');
});
test('every shelf opens the moment the clothes are chosen, never because of a ready hero or a surprise', () => {
    for (const made of [new Set(), new Set(['kind', 'face'])]) for (const got of [afterChoice(made, 'ready', 'ready'), afterChoice(made, 'kind', 'kind', true), afterChoice(made, 'outfit', 'kind', true)]) {
        assert.ok(got); assert.ok(!got.has('outfit')); const h = choose(firstHero(), 'ready', 'witch'); assert.equal(stepAfter(h, got, 'ready', {}), 'outfit'); assert.equal(heroKey(asSlate(h, got)), heroKey({ ...h, scene: 'night' }), 'the ready hero is seen as it is');
        assert.equal(afterChoice(got, 'outfit', 'outfit'), null); assert.equal(afterChoice(got, 'outfit', 'dress'), null);
    }
    assert.deepEqual([...afterChoice(new Set(['kind']), 'face', 'mood')], ['kind', 'face']); assert.ok(afterChoice(new Set(['kind']), 'outfit', 'pattern')); assert.equal(afterChoice(new Set(['kind']), 'outfit', 'outfit'), null);
});
test('the simple hero can be saved by a child without a single star, exactly as it is', () => {
    const h = firstHero(); assert.equal(heroKey(settleHero(h, {}, { totalStars: 0 })), heroKey(h));
});
test('in the clothes of a class the moonstone still shows', () => {
    const h = settleHero(firstHero(), { heroClass: 'Paladin', heroLevel: 3 }, {}); const s = asSlate(h, new Set(['kind'])); assert.equal(s.dress, 'own'); assert.equal(s.outfit, 'casual');
});
test('while a hero is made the rail shows its steps, nothing is chosen for the child and closed chests stay away', () => {
    const h = firstHero(); const rail = railHtml(h, 'kind', {}, stepsOf(h, {}), new Set(['kind'])); assert.deepEqual([...rail.matchAll(/data-hf-shelf="(\w+)"/g)].map((m) => m[1]), [...STEPS, 'ready']); assert.equal(rail.match(/hfg-tab__done/g).length, 1);
    const html = shelfHtml(h, 'kind', {}, { fresh: true, slate: true, stars: 0 }); assert.ok(!/hfg-later|data-hf-waits/.test(html)); assert.ok(!/data-hf-value="\w*" aria-pressed="true"/.test(html)); assert.ok(html.includes('data-hf-value="human"')); for (const s of STEPS) assert.ok(askHtml(s).includes('hfg-ask'));
});
test('the child always makes the hero in English; only the window that spends the Mirror can be Greek', () => {
    const greek = /[\u0370-\u03ff]/; for (const f of readdirSync(new URL('../features/heroForge/', import.meta.url))) if (f !== 'keepWords.mjs') assert.ok(!greek.test(readFileSync(new URL(`../features/heroForge/${f}`, import.meta.url), 'utf8')), f);
    assert.deepEqual(Object.keys(KEEP_GREEK), Object.keys(KEEP_WORDS)); for (const w of Object.values(KEEP_GREEK)) assert.match(w, greek);
    const html = mirrorHtml(true, KEEP_GREEK); for (const w of ['title', 'now', 'new', 'text', 'keep', 'use']) assert.ok(html.includes(KEEP_GREEK[w]), w); assert.match(mirrorHtml(true), /Keep this hero\?/); assert.match(forgeHtml({ name: 'Maria', words: 'x', mirror: true }), /The Mirror of Many Faces/);
});
test('one tab for a group: the eyes of a robot and of a fox are found in the same place', () => {
    for (const kind of ['fox', 'robot']) { const html = roomHeadHtml(choose(firstHero(), 'kind', kind), 'face', kind === 'robot' ? 'led' : 'iris', {}); assert.equal(html.match(/>Eyes</g).length, 1); assert.equal(html.match(/hfg-slip"/g).length, 4); }
    assert.ok(surprise(Math.random, heroFromPreset('fox')).kind);
});
