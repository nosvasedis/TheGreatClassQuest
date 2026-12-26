import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../functions/livingHero/catalogue.mjs';
import { heroFromPreset, heroKey, normalizeHero, settleHero } from '../functions/livingHero/recipe.mjs';
import { ROAD_SLOTS, roadAt, STAR_ROAD, starsFor, starsForPreset, withoutLocked } from '../functions/livingHero/starRoad.mjs';
import * as F from '../features/heroForge/forgeCore.mjs';
import { shelfHtml, starLineHtml, roadHtml } from '../features/heroForge/forgeView.mjs';
import { addDaysIso, buildSchoolCalendar, findClosureRange, weekdayOfIso } from '../utils/schoolCalendar.mjs';

const LISTS = { kind: C.KINDS, outfit: C.OUTFITS, hat: C.HATS, face: C.FACES, back: C.BACKS, prop: C.PROPS, charm: C.PENDANTS, mane: C.MANES, tail: C.TAILS, mark: C.MARKS, hairMix: C.HAIR_MIXES, iris: C.IRISES, cheek: C.CHEEKS, pattern: C.PATTERNS, magic: C.MAGICS, aura: C.AURAS, power: C.POWERS, scene: C.SCENES };
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const lessons = (year, days, until = `${year + 1}-06-15`) => { const { ranges } = buildSchoolCalendar([], { now: new Date(year, 10, 1) }); let n = 0; for (let d = `${year}-09-15`; d <= until; d = addDaysIso(d, 1)) if (days.includes(weekdayOfIso(d)) && !findClosureRange(d, ranges)) n++; return n; };
const PAIRS = [[1, 3], [2, 4], [1, 4], [2, 5], [3, 5]];

test('the road is as long as a real school year: 2 stars a lesson and some absences open every chest around the end of May', () => {
    const end = STAR_ROAD.at(-1).stars; assert.equal(STAR_ROAD.length, 24); assert.equal(end, 120);
    for (let y = 2026; y < 2034; y++) for (const days of PAIRS) { const all = lessons(y, days); assert.ok(all >= 64 && all <= 72, `${y} ${days}: ${all}`); assert.ok(lessons(y, days, `${y + 1}-06-05`) * 0.94 * 2 >= end, `${y} ${days}`); assert.ok(lessons(y, days, `${y + 1}-03-31`) * 2 < end, 'and not long before the spring'); }
});
test('every chest holds real things, once each, nothing from the Market, and always new clothes', () => {
    const seen = new Set();
    for (const c of STAR_ROAD) { assert.ok(c.things.some((t) => t.slot === 'outfit'), c.name); for (const t of c.things) { const key = `${t.slot}:${t.id}`; assert.ok(ROAD_SLOTS.includes(t.slot) && LISTS[t.slot][t.id], key); assert.ok(!LISTS[t.slot][t.id].sold, key); assert.ok(!seen.has(key), key); seen.add(key); assert.equal(starsFor(t.slot, t.id), c.stars); } }
    const own = Object.entries(C.OUTFITS).filter(([id, x]) => !x.sold && !C.BARE.has(id)); const shut = own.filter(([id]) => starsFor('outfit', id)); assert.ok(shut.length / own.length > 0.6, 'most clothes wait'); assert.ok(own.length - shut.length >= 8, 'but there is a first wardrobe');
});
test('things of a season open while their season lasts', () => {
    const ends = { autumn: '11-30', winter: '02-28', summer: '06-10' };
    for (const slot of ['outfit', 'hat']) for (const [id, x] of Object.entries(LISTS[slot])) if (x.season) { const y = x.season === 'autumn' ? 2026 : 2027; assert.ok(lessons(2026, [1, 3], `${y}-${ends[x.season]}`) * 0.94 * 2 >= starsFor(slot, id), `${id} opens after its ${x.season}`); }
});
test('on the first day there are heroes for everybody, and glasses and hair are never locked', () => {
    const ready = C.PRESETS.filter((p) => !starsForPreset(p.id, { stars: 0 })); assert.ok(ready.length >= 12, ready.map((p) => p.id).join()); assert.ok(C.PRESETS.every((p) => starsForPreset(p.id, { stars: 0 }) <= 120));
    for (const id of ['round_glasses', 'square_glasses']) assert.equal(starsFor('face', id), 0); for (const slot of ['hair', 'eyes', 'mood', 'mouth', 'brow', 'voice', 'beard']) assert.ok(!ROAD_SLOTS.includes(slot));
    for (const p of ready) assert.equal(normalizeHero(withoutLocked(heroFromPreset(p.id), 0)).outfit, p.look.outfit, p.id);
});
test('the server keeps closed chests closed, whatever a browser sends, and never undresses a saved hero', () => {
    const knight = heroFromPreset('knight'); const early = settleHero(knight, {}, { totalStars: 79 }); assert.equal(early.outfit, 'casual'); assert.equal(early.hat, undefined); assert.equal(early.hatWear, undefined); assert.equal(early.prop, undefined); assert.equal(early.back, 'cape'); assert.equal(early.power, 'starburst');
    assert.deepEqual(settleHero(knight, {}, { totalStars: 80 }), knight); assert.deepEqual(settleHero(knight, { livingHero: knight }, { totalStars: 0 }), knight, 'a new school year');
    const robot = settleHero(heroFromPreset('robot'), {}, {}); assert.equal(robot.kind, 'human'); assert.equal(robot.outfit, 'casual');
    assert.notEqual(settleHero({ ...heroFromPreset('phoenix'), wings: 'dragon' }, {}, { totalStars: 119 }).wings, 'dragon');
});
test('what the Maker shows is exactly what the server saves', () => {
    const rng = seeded(11);
    for (const stars of [0, 4, 23, 60, 119, 300]) for (let i = 0; i < 60; i++) {
        const o = { stars, wardrobe: [] }; const steps = F.createHistory(F.surprise(rng, null, o), 60, { heroClass: i % 2 ? 'Sage' : '', heroLevel: 3 }, o); const same = () => assert.equal(heroKey(settleHero(steps.now, { heroClass: i % 2 ? 'Sage' : '' }, { totalStars: stars, heroLevel: 3 })), heroKey(steps.now));
        same(); for (const s of F.shelvesFor(steps.now, o)) for (const t of F.tabsFor(steps.now, s.id, o)) { if (t === 'relic') continue; steps.push(F.reroll(steps.now, t, rng, o)); same(); } steps.push(heroFromPreset('dragon')); same();
    }
    const kids = Array.from({ length: 25 }, (_, i) => ({ stars: i % 3 })); const dealt = F.dealHeroes(25, rng, kids); assert.equal(new Set(dealt.map(heroKey)).size, 25); for (const h of dealt) assert.equal(heroKey(settleHero(h, {}, {})), heroKey(h));
});
test('a shelf shows what is open first, then the nearest closed things, and a kept thing is open', () => {
    const h = heroFromPreset('wizard'); const o = { stars: 47, wardrobe: [], season: 'winter', group: 'outfit-2' }; const c = F.shelfCards(h, 'outfit', o); assert.ok(c.open.every((x) => !x.waits) && c.open.some((x) => x.id === 'viking' && x.fresh)); assert.ok(c.shut.length && c.shut.every((x, i) => x.waits > 47 && (!i || x.waits >= c.shut[i - 1].waits))); const none = { ...o, stars: 0 }; assert.equal(F.shelfCards(h, 'outfit', none).shut.length, 6); assert.ok(F.shelfCards(h, 'outfit', none).hidden > 0); assert.equal(F.shelfCards(h, 'outfit', { ...none, all: true }).hidden, 0);
    assert.equal(F.shelfCards(h, 'outfit', { season: 'winter' }).shut.length, 0, 'no number of stars: everything is open'); assert.equal(F.waitsFor(h, 'outfit', 'armour', { ...o, kept: heroFromPreset('knight') }), 0);
    const html = shelfHtml(h, 'outfit', {}, none); assert.match(html, /data-hf-waits="45"/); assert.ok(!/data-hf-value="armour"/.test(html)); assert.match(html, /data-hf-act="all"/);
    assert.match(starLineHtml(o, false), /Clockwork City<\/b> opens with 3 more stars/); assert.match(starLineHtml({ stars: 200 }, false), /Every chest is open/); assert.equal(starLineHtml({}, false), ''); assert.equal(roadHtml(o, {}).match(/<li /g).length, 24); assert.equal(roadAt(49.5).left, 1);
});
