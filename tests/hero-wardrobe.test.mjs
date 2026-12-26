import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COLLECTIONS, collectionsFor, mayWear, quoteFor, setPrice, SLOTS, wardrobeOf, wareById, waresOf } from '../functions/livingHero/boutique.mjs';
import { BACKS, KINDS, MAGICS, PRESETS } from '../functions/livingHero/catalogue.mjs';
import { magicHtml } from '../functions/livingHero/magic.mjs';
import { heroFromPreset, settleHero } from '../functions/livingHero/recipe.mjs';
import { inClassClothes, withStanding, wornStep } from '../functions/livingHero/classClothes.mjs';
import { choose, dressSteps, itemsFor, pots, surprise, tabsFor, tabName, waitsFor, wornIn } from '../features/heroForge/forgeCore.mjs';
import { MODELS, setButton, wardrobeAisle } from '../ui/core/heroWardrobeView.mjs';
import { SHOP_FESTIVAL_IDS } from '../utils/shopCalendar.js';

const ids = Object.keys(COLLECTIONS); const book = JSON.parse(fs.readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8'));

test('every school month and every festival has a collection of its own; the summer has none', () => {
    for (const m of [9, 10, 11, 12, 1, 2, 3, 4, 5, 6]) assert.equal(collectionsFor(m).length, 1, `month ${m}`);
    for (const m of [7, 8]) assert.deepEqual(collectionsFor(m), []);
    for (const f of SHOP_FESTIVAL_IDS) assert.equal(COLLECTIONS[collectionsFor(12, f)[0]].festival, f, f);
    assert.equal(new Set(ids.flatMap((c) => waresOf(c).map((w) => w.id))).size, ids.flatMap((c) => waresOf(c)).length, 'nothing is sold in two collections');
    for (const c of ids) { const w = waresOf(c); assert.ok(w.length >= 4 && w.length <= 6, `${c} has ${w.length}`); assert.ok(w.some((x) => x.slot === 'outfit'), `${c} has clothes`); assert.ok(MODELS[c] && PRESETS.some((p) => p.id === MODELS[c]), `${c} has somebody for the mirror`); }
});
test('everything for sale has its picture, and its magic is drawn', () => {
    for (const c of ids) for (const w of waresOf(c)) { if (w.slot === 'magic') { assert.ok(magicHtml(w.value).length > 40, w.id); assert.ok(MAGICS[w.value]); continue; } const slot = w.slot === 'outfit' ? 'body' : w.slot; assert.ok(book.at[`${slot}_${w.value}`], w.id); assert.ok(book.thumbs[slot].includes(w.value), `${w.id} is in the small pictures`); assert.ok(w.price === SLOTS[w.slot].price && w.name); }
});
test('prices: the whole set saves, the rest of a set does not, a voucher comes last', () => {
    const all = waresOf('october'); const sum = all.reduce((n, w) => n + w.price, 0); assert.equal(quoteFor('set:october').price, Math.round(sum * 0.8));
    const rest = quoteFor('set:october', [all[0].id]); assert.equal(rest.price, sum - all[0].price); assert.equal(rest.wares.length, all.length - 1);
    assert.equal(quoteFor('set:october', all.map((w) => w.id)).wares.length, 0); assert.equal(quoteFor('hat:toadstool', ['hat:toadstool']).wares.length, 0);
    assert.equal(quoteFor('hat:toadstool', [], { voucher: 50 }).price, Math.round(wareById('hat:toadstool').price / 2)); assert.equal(quoteFor('hat:crown'), null); assert.equal(quoteFor('set:toString'), null); assert.equal(setPrice('october').saves, true);
});
test('only what is in the wardrobe can be saved on a hero, whatever a browser sends', () => {
    const hero = choose(choose(heroFromPreset('fox'), 'hat', 'toadstool'), 'outfit', 'harvestknit'); const without = settleHero(hero, {}, {}); assert.equal(without.hat, undefined); assert.equal(without.outfit, 'casual');
    const mine = settleHero(hero, { heroWardrobe: ['hat:toadstool', 'outfit:harvestknit', 'nonsense', 7] }, {}); assert.equal(mine.hat, 'toadstool'); assert.equal(mine.outfit, 'harvestknit');
    assert.deepEqual(wardrobeOf({ heroWardrobe: ['hat:toadstool', 'nonsense', 7] }), ['hat:toadstool']); assert.ok(mayWear('hat', 'crown', [])); assert.ok(!mayWear('hat', 'toadstool', []));
    const wings = settleHero(choose(heroFromPreset('dragon'), 'back', 'batwings'), {}, {}); assert.notEqual(wings.wings, 'batwings');
});
test('the Maker offers bought things and never deals what is for sale', () => {
    const fox = heroFromPreset('fox'); assert.ok(!itemsFor(fox, 'hat', { wardrobe: [] }).some((x) => x.sold)); assert.ok(itemsFor(fox, 'hat', { wardrobe: ['hat:toadstool'] }).some((x) => x.id === 'toadstool'));
    let n = 0; const rng = () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647); for (let i = 0; i < 250; i++) { const h = surprise(rng); for (const slot of Object.keys(SLOTS)) assert.ok(!SLOTS[slot].list[h[slot]]?.sold, `${slot} ${h[slot]}`); }
});
test('every kind finds wings in one tab, and capes and bags in another', () => {
    for (const kind of Object.keys(KINDS)) { const h = { ...heroFromPreset('fox'), ...choose(heroFromPreset('fox'), 'kind', kind) }; assert.ok(tabsFor(h, 'gear', {}).includes('wings') && !tabsFor(h, 'kind', {}).includes('wings'), kind); assert.equal(tabName(h, 'back'), 'Capes and bags'); const capes = itemsFor(h, 'back', {}).map((x) => x.id); const wings = itemsFor(h, 'wings', {}).map((x) => x.id); assert.ok(capes.includes('cape') && !capes.some((id) => BACKS[id]?.flaps), kind); assert.ok(wings.length > 8 && !wings.includes('cape'), kind); }
    const fox = heroFromPreset('fox'); const flying = choose(fox, 'wings', 'raven', { keep: true }); assert.equal(flying.back, 'raven'); assert.equal(wornIn(flying, 'wings'), 'raven'); assert.equal(choose(flying, 'wings', 'raven').back, undefined);
    const caped = choose(flying, 'back', 'cape'); assert.equal(caped.back, 'cape'); assert.equal(pots(caped, 'wings').length, 0); assert.ok(pots(caped, 'back').length); assert.equal(pots(flying, 'back').length, 0); assert.ok(pots(flying, 'wings').length);
    const dragon = heroFromPreset('dragon'); const both = choose(choose(dragon, 'wings', 'raven', { keep: true }), 'back', 'cape', { keep: true }); assert.equal(both.wings, 'raven'); assert.equal(both.back, 'cape');
    assert.equal(waitsFor(fox, 'wings', 'raven', { stars: 0 }), waitsFor(fox, 'back', 'raven', { stars: 0 }));
});
test('a hero of level 3 may wear any clothes already won, clothes of their own, or none', () => {
    const h = withStanding(heroFromPreset('cat'), { heroClass: 'Paladin', heroLevel: 3 }); const steps = dressSteps(h); assert.equal(steps.filter((s) => s.have).length, 4);
    assert.equal(wornStep(choose(h, 'dress', '1')), 1); assert.equal(wornStep(choose(h, 'dress', '5')), wornStep(h)); assert.ok(!inClassClothes(choose(h, 'dress', 'own')));
    const bare = choose(h, 'outfit', 'bare'); assert.ok(bare.bare); assert.ok(!inClassClothes(bare)); assert.equal(withStanding(choose(h, 'dress', '1'), { heroClass: 'Paladin', heroLevel: 4 }).step > 3, true);
});
test('the stall shows the festival first, and says what a set costs', () => {
    const html = wardrobeAisle({ month: 10, monthLabel: 'October', festival: 'halloween', festivalName: 'Halloween' }); assert.ok(html.indexOf('Pumpkin Night') < html.indexOf('Mushroom Ring')); assert.equal(html.match(/data-type="wardrobe"/g).length, waresOf('october').length + waresOf('halloween').length);
    assert.equal(wardrobeAisle({ month: 8 }), ''); assert.ok(!/fa-|<script/.test(html));
    assert.equal(setButton(quoteFor('set:october'), 500).state, 'cta'); assert.equal(setButton(quoteFor('set:october'), 1).state, 'short'); assert.equal(setButton(quoteFor('set:october'), null).off, true); assert.equal(setButton(quoteFor('set:october', waresOf('october').map((w) => w.id)), 9).state, 'owned');
});
