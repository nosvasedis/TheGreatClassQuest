import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { behindGlass, heldTreasure, HOLDER_IDS, HOLDERS, layInGlass, pictureName, pictureUrl, treasuresOf, withOwnTreasures } from '../functions/livingHero/treasures.mjs';
import { heroFromPreset, heroKey, normalizeHero, picturesOf, settleHero } from '../functions/livingHero/recipe.mjs';
import { choose, reroll, surprise, tabsFor, undressed, wornIn } from '../features/heroForge/forgeCore.mjs';
import { roomHeadHtml, shelfHtml } from '../features/heroForge/forgeView.mjs';

const pic = (n) => `https://firebasestorage.googleapis.com/v0/b/x/o/shop_items%2F${n}.png?alt=media&token=1`;
const bought = (n, more = {}) => ({ id: `item-${n}`, name: `Thing ${n}`, image: pic(n), tier: 'rare', ...more });
const N = 120;
/** A picture nobody has seen before: a coloured thing somewhere on a background. */
function picture({ back, thing = [200, 40, 60], cx = 0.5, cy = 0.5, r = 0.2 }) { const d = new Uint8ClampedArray(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const inside = Math.hypot(x / N - cx, y / N - cy) < r; const c = inside ? (typeof thing === 'function' ? thing(x / N - cx, y / N - cy) : thing) : back(x, y); d.set([...c, 255], (y * N + x) * 4); } return d; }
const at = (d, x, y) => [...d.slice((Math.round(y * N) * N + Math.round(x * N)) * 4, (Math.round(y * N) * N + Math.round(x * N)) * 4 + 3)];

test('only pictures of Market treasures can be shown, each once and the newest first', () => {
    const list = treasuresOf([bought(1), bought(2), bought(1), { id: 'leg_mirror', name: 'Mirror', image: pic(9) }, { id: 'k', name: 'Ember', source: 'ember_oath', image: pic(8) }, { id: 'egg', kind: 'familiar', name: 'Egg', image: pic(7) }, { id: 'bare', name: 'No picture', image: '' }, bought(3, { source: 'quiz_treasure' }), null]);
    assert.deepEqual(list.map((t) => t.id), ['item-3', 'item-1', 'item-2']); assert.deepEqual(treasuresOf(undefined), []);
    for (const bad of ['javascript:alert(1)', 'http://x.test/a.png', 'https://x.test/a"b.png', `https://x.test/${'a'.repeat(900)}`, null]) assert.equal(heldTreasure({ id: 'a', pic: bad }), null);
});
test('the server takes a treasure and its picture only from the Satchel; what is already shown stays', () => {
    const raw = { ...heroFromPreset('fox'), globe: { id: 'item-1', pic: 'https://evil.test/x.png' }, locket: { id: 'not-mine', pic: pic(5) }, shield: { id: 'old', pic: pic(6) } };
    const hero = settleHero(raw, { livingHero: { shield: { id: 'old', pic: pic(4) } } }, { totalStars: 200, inventory: [bought(1)] });
    assert.deepEqual(hero.globe, { id: 'item-1', pic: pic(1) }); assert.equal(hero.locket, undefined); assert.deepEqual(hero.shield, { id: 'old', pic: pic(4) });
    const plain = heroFromPreset('fox'); assert.equal(withOwnTreasures(plain, []), plain);
});
test('what the Maker shows is what the server settles, so a save never bounces', () => {
    const inventory = [bought(1), bought(2)]; const treasures = treasuresOf(inventory); let h = heroFromPreset('wizard'); for (const [slot, id] of [['globe', 'item-1'], ['locket', 'item-2'], ['shield', 'item-1']]) h = choose(h, slot, id, { treasures });
    assert.equal(heroKey(settleHero(h, {}, { totalStars: 200, inventory })), heroKey(h)); assert.deepEqual(normalizeHero(h), h);
});
test('every holder has its picture, in the browser and in the workshop', () => {
    const { at: book } = JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8')); const treasures = treasuresOf([bought(1)]);
    for (const id of HOLDER_IDS) {
        const { picture: name, seat: [cx, cy, rx, ry] } = HOLDERS[id]; assert.ok(existsSync(new URL(`../assets/heroes/${name}.webp`, import.meta.url))); const [x, y, w, h] = book[name];
        assert.ok(cx - rx > x - 4 && cx + rx < x + w + 4, id); if (id !== 'globe') assert.ok(cy - ry > y && cy + ry < y + h, id);
        const names = picturesOf(choose(heroFromPreset('knight'), id, 'item-1', { treasures })); assert.ok(names.indexOf(pictureName(pic(1))) >= 0 && names.includes(name)); assert.equal(pictureUrl(pictureName(pic(1))), pic(1)); assert.equal(pictureUrl('hat_wizard'), '');
    }
});
test('a shield rests the thing in the hand and a locket the necklace; both come back', () => {
    const treasures = treasuresOf([bought(1)]); const knight = choose(heroFromPreset('knight'), 'prop', 'sword', { keep: true }); const h = choose(knight, 'shield', 'item-1', { treasures });
    assert.ok(!picturesOf(h).includes('prop_sword')); assert.notEqual(wornIn(h, 'prop'), 'sword'); assert.ok(picturesOf(choose(h, 'shield', 'item-1', { treasures })).includes('prop_sword'));
    const sword = choose(h, 'prop', 'sword'); assert.equal(sword.shield, undefined); assert.equal(sword.prop, 'sword');
    const worn = choose(choose(knight, 'charm', 'star', { keep: true }), 'locket', 'item-1', { treasures }); assert.ok(!picturesOf(worn).includes('charm_star')); assert.ok(picturesOf(choose(worn, 'locket', '')).includes('charm_star'));
});
test('the Treasures tab is there only for a child who has some, and a new hero keeps them', () => {
    const treasures = treasuresOf([bought(1), bought(2, { name: 'Moss <Lantern>' })]); const h = choose(heroFromPreset('fox'), 'globe', 'item-1', { treasures });
    assert.ok(!tabsFor(h, 'gear', {}).includes('globe')); assert.deepEqual(tabsFor(h, 'gear', { treasures }).slice(-3), HOLDER_IDS); assert.equal(roomHeadHtml(h, 'gear', 'shield', { treasures }).match(/Treasures/g).length, 1);
    const html = shelfHtml(h, 'globe', {}, { treasures }); assert.ok(html.includes('Moss &lt;Lantern&gt;')); assert.equal(html.match(/hfg-case--globe/g).length, 2);
    assert.deepEqual(surprise(Math.random, h, { treasures }).globe, h.globe); assert.deepEqual(choose(h, 'ready', 'witch').globe, h.globe); assert.equal(undressed(h).globe, undefined); assert.equal(reroll(h, 'globe', () => 0.9, { treasures }).globe.id, 'item-2');
});
test('any treasure on a plain or shaded background: found, centred and the background turned into light', () => {
    const backs = { white: () => [255, 255, 255], grey: (x, y) => [118 - y / 6, 118 - y / 6, 124 - y / 6], brown: (x) => [90 + x, 80 + x, 60 + x], night: () => [18, 16, 30] };
    for (const [name, back] of Object.entries(backs)) for (const [cx, cy, r] of [[0.5, 0.5, 0.2], [0.35, 0.6, 0.12], [0.55, 0.45, 0.4]]) {
        const d = picture({ back, cx, cy, r }); const lies = behindGlass(d, N, HOLDERS.globe.light); assert.ok(lies.plain, name); assert.ok(Math.hypot(lies.cx - cx, lies.cy - cy) < 0.03, name); assert.ok(Math.abs(lies.r - r) < 0.05, `${name} ${lies.r}`);
        const sky = at(d, 0.03, 0.03); assert.ok(sky[2] > 200 && sky[2] > sky[0], `${name} ${sky}`); assert.deepEqual(at(d, cx, cy), [200, 40, 60]);
        const { size, x, y } = layInGlass(lies); assert.ok(Math.hypot(x + cx * size, y + cy * size) < 0.1); assert.ok(lies.r * size < 0.9);
    }
});
test('white paint inside a thing stays white on a white background', () => {
    const d = picture({ back: () => [255, 255, 255], r: 0.3, thing: (x, y) => (Math.hypot(x, y) < 0.15 ? [255, 255, 255] : [30, 90, 60]) }); behindGlass(d, N, HOLDERS.globe.light); assert.deepEqual(at(d, 0.5, 0.5), [255, 255, 255]);
});
test('a busy, empty or broken picture is shown as it is', () => {
    let s = 7; const noise = () => { s = (s * 16807) % 2147483647; return s % 256; }; const busy = picture({ back: () => [noise(), noise(), noise()] }); const was = busy.slice();
    const lies = behindGlass(busy, N, HOLDERS.globe.light); assert.equal(lies.plain, false); assert.deepEqual(busy, was); assert.equal(layInGlass(lies).size, 2);
    assert.equal(behindGlass(picture({ back: () => [250, 250, 250], thing: [250, 250, 250] }), N, HOLDERS.globe.light).plain, false);
});
