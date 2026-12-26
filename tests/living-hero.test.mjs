import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as C from '../functions/livingHero/catalogue.mjs';
import { heroFromPreset, heroKey, JOINTS, normalizeHero, partsOf, picturesOf, settleHero, withStanding } from '../functions/livingHero/recipe.mjs';
import { CALLINGS, callingName, classClothes, dressed, stepOf } from '../functions/livingHero/classClothes.mjs';
import { poseHero } from '../features/questWorld/travel/heroPose.mjs';
import * as F from '../features/heroForge/forgeCore.mjs';
import { FORGE_ICON_NAMES, forgeIcon } from '../features/heroForge/forgeIcons.mjs';
import { FORGE_GREEK } from '../features/heroForge/forgeGreek.mjs';

const book = JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8'));
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const files = new Set(readdirSync(new URL('../assets/heroes/', import.meta.url)).map((n) => n.replace('.webp', ''))); const relics = new Set(readdirSync(new URL('../assets/relics/', import.meta.url)).map((n) => `relic_${n.replace('.webp', '')}`));
const drawable = (h) => { for (const n of picturesOf(h)) assert.ok(files.has(n) || relics.has(n), `${heroKey(h)} needs ${n}`); };

test('46 ready heroes, every one drawable and different', () => {
    assert.equal(C.PRESETS.length, 46); assert.equal(new Set(C.PRESETS.map((p) => heroKey(heroFromPreset(p.id)))).size, 46);
    for (const p of C.PRESETS) { const h = heroFromPreset(p.id); drawable(h); assert.deepEqual(normalizeHero(h), h, p.id); assert.equal(h.kind, p.look.kind); assert.equal(h.outfit, p.look.outfit, p.id); }
});
test('any kind in any clothes, hat, hair and thing is drawable', () => {
    const base = heroFromPreset('wizard');
    for (const kind of Object.keys(C.KINDS)) for (const outfit of Object.keys(C.OUTFITS)) for (const prop of ['', 'sword', 'book']) drawable(normalizeHero({ ...base, kind, outfit, prop }));
    for (const hat of ['', ...Object.keys(C.HATS)]) for (const hair of ['', ...Object.keys(C.HAIRS)]) drawable(normalizeHero({ ...base, hat, hair }));
    for (const [slot, list] of [['face', C.FACES], ['back', C.BACKS], ['prop', C.PROPS], ['beard', C.BEARDS], ['eyes', C.EYES], ['iris', C.IRISES], ['brow', C.BROWS], ['mood', C.MOODS], ['mouth', C.MOUTHS], ['cheek', C.CHEEKS], ['tail', C.TAILS], ['charm', C.CHARMS], ['relic', C.RELICS], ['pattern', C.PATTERNS], ['aura', C.AURAS]]) for (const id of Object.keys(list)) drawable(normalizeHero({ ...base, [slot]: id }));
    for (const scene of Object.keys(C.SCENES)) for (const house of Object.keys(C.GUILDS)) assert.ok(files.has(C.sceneOf({ scene, house })), scene);
    for (const p of C.PRESETS) assert.ok(existsSync(new URL(`../assets/heroes/sound/cheer-${p.id}.mp3`, import.meta.url)), p.id);
});
test('a recipe keeps only what the catalogue knows', () => {
    for (const bad of [null, 'x', [], { kind: '__proto__', hat: 'constructor', outfit: 5 }, { wear: ['red', 'url(x)'], scene: '<b>', note: 'hello', coat: {} }]) { const h = normalizeHero(bad); drawable(h); assert.equal(h.note, undefined); for (const c of [...h.wear, ...h.coat, h.eye]) assert.match(c, /^#[0-9a-f]{6}$/); }
    assert.equal(normalizeHero({ ...heroFromPreset('fox'), outfit: 'own' }).outfit, 'own'); assert.equal(normalizeHero({ ...heroFromPreset('wizard'), outfit: 'scales' }).outfit, 'casual'); assert.equal(normalizeHero({ ...heroFromPreset('robot'), outfit: 'own' }).outfit, 'chassis');
    assert.ok(JSON.stringify(heroFromPreset('prince')).length < 900);
});
test('changing the body keeps the clothes: a fox can be a wizard', () => {
    const h = F.choose(heroFromPreset('wizard'), 'kind', 'fox'); assert.equal(h.outfit, 'robe'); assert.equal(h.hat, 'wizard'); assert.equal(h.hair, undefined); assert.deepEqual(h.wear, heroFromPreset('wizard').wear);
    const back = F.choose(h, 'kind', 'human'); assert.ok(back.hair); drawable(back);
});
test('pressing a thing twice takes it off; colours change one pot', () => {
    let h = heroFromPreset('knight'); h = F.choose(h, 'hat', 'helm'); assert.equal(h.hat, undefined); h = F.choose(h, 'hat', 'crown'); assert.equal(h.hat, 'crown');
    const c = F.recolour(h, 'hatWear.1', '#123456'); assert.equal(c.hatWear[1], '#123456'); assert.equal(c.hatWear[0], h.hatWear[0]); assert.equal(F.recolour(h, 'eye', 'nonsense').eye, heroFromPreset('knight').eye);
});
test('only colours that show are offered', () => {
    assert.deepEqual(F.pots(F.choose(heroFromPreset('knight'), 'hat', 'pumpkin'), 'hat', book), []); assert.equal(F.pots(heroFromPreset('superhero'), 'outfit', book).length, 3); assert.equal(F.pots(heroFromPreset('human'), 'kind', book)[0].name, 'Skin'); assert.equal(F.pots(heroFromPreset('fox'), 'kind', book)[0].name, 'Fur');
    for (const p of C.PRESETS) for (const s of F.shelvesFor(heroFromPreset(p.id))) for (const t of F.tabsFor(heroFromPreset(p.id), s.id)) for (const pot of F.pots(heroFromPreset(p.id), t, book)) assert.match(pot.colour, /^#/);
});
test('surprises and rerolls are always whole heroes, and a reroll touches one tab', () => {
    const rng = seeded(7); for (let i = 0; i < 150; i++) { const h = F.surprise(rng); drawable(h); for (const s of F.shelvesFor(h)) for (const t of F.tabsFor(h, s.id)) { const r = F.reroll(h, t, rng); drawable(r); assert.notEqual(heroKey(r), heroKey(h), t); } const r = F.reroll(h, 'hat', rng); assert.deepEqual({ ...r, hat: 0, hatWear: 0 }, { ...h, hat: 0, hatWear: 0 }); }
});
test('every card of every tab puts on exactly what it shows', () => {
    for (const p of C.PRESETS) { const h = normalizeHero(withStanding(heroFromPreset(p.id), { guildId: 'owl_wisdom' })); for (const s of F.shelvesFor(h)) for (const t of F.tabsFor(h, s.id)) { if (t === 'ready' || t === 'looks') continue; for (const x of F.itemsFor(h, t, { season: 'winter' })) { const g = F.tryOn(h, t, x.id); assert.equal(F.wornIn(g, t), x.id, `${p.id} ${t} ${x.id}`); drawable(g); } } }
});
test('every shelf and tab has a drawing, and Greek words', () => {
    for (const p of C.PRESETS) for (const st of [{}, { heroClass: 'Sage', heroLevel: 5, guildId: 'owl_wisdom' }]) { const h = normalizeHero(withStanding(heroFromPreset(p.id), st)); for (const s of F.shelvesFor(h)) { assert.ok(forgeIcon(s.id)); assert.ok(FORGE_GREEK[s.name], s.name); for (const t of F.tabsFor(h, s.id)) { assert.ok(FORGE_ICON_NAMES.includes(t), t); assert.ok(t === 'dress' || FORGE_GREEK[F.tabName(h, t)], t); } } }
    for (const id of Object.keys(C.POWERS)) assert.ok(forgeIcon(`p-${id}`), id); for (const id of Object.keys(C.VOICES)) assert.ok(forgeIcon(id), id);
});
test('a Hero Class dresses its hero, grander with every level, over the clothes the child chose', () => {
    for (const id of CALLINGS) {
        const looks = [0, 1, 2, 3, 4, 5].map((step) => { const h = normalizeHero({ ...heroFromPreset('fox'), calling: id, step }); drawable(h); return JSON.stringify(classClothes(id, step)); }); assert.equal(new Set(looks).size, 6, id);
        const h = withStanding(heroFromPreset('fox'), { heroClass: callingName(id), heroLevel: 2 }); assert.equal(h.outfit, heroFromPreset('fox').outfit); assert.deepEqual(withStanding(h, {}), heroFromPreset('fox'));
    }
    assert.deepEqual([0, 1, 2, 3].map((l) => stepOf('sage', l)), [0, 1, 2, 3]); assert.deepEqual([0, 1, 2, 3, 9].map((l) => stepOf('nomad', l)), [0, 1, 3, 5, 5]);
    const same = normalizeHero(withStanding(heroFromPreset('fox'), { heroClass: 'Paladin', heroLevel: 3 })); assert.equal(withStanding(same, { heroClass: 'Paladin', heroLevel: 3 }), same);
    const own = F.choose(normalizeHero(withStanding(heroFromPreset('fox'), { heroClass: 'Sage', heroLevel: 5 })), 'hat', 'crown'); assert.equal(dressed(own).hat, 'crown'); assert.equal(dressed(F.choose(own, 'hat', 'class')).crest, 'sage');
});
test('nobody wears their guild unless they choose to, and only their own', () => {
    const wears = (h) => picturesOf(h).filter((n) => /dragon_flame|grizzly_might|owl_wisdom|phoenix_rising/.test(n)); const h = normalizeHero(withStanding(heroFromPreset('fox'), { guildId: 'owl_wisdom' })); assert.deepEqual(wears(h), []);
    for (let i = 0, rng = seeded(5); i < 60; i++) assert.deepEqual(wears(F.surprise(rng, h)), []);
    assert.deepEqual(wears(F.choose(h, 'guild', 'badge')), ['badge_owl_wisdom']); assert.deepEqual(wears(F.choose(h, 'guild', 'mantle')), ['mantle_owl_wisdom']); assert.deepEqual(wears(F.choose(F.choose(h, 'guild', 'badge'), 'guild', '')), []);
    const moved = normalizeHero(withStanding(F.choose(h, 'guild', 'mantle'), { guildId: '' })); assert.deepEqual(wears(moved), []); assert.equal(normalizeHero({ ...h, mantle: 'owl_wisdom', mantleWear: ['#000000', '#000000', '#000000'] }).mantleWear[0], C.GUILDS.owl_wisdom.wear[0]);
});
test('the server gives only what the records say', () => {
    const h = settleHero({ ...heroFromPreset('fox'), relic: 'leg_quill', calling: 'sage', step: 5, house: 'owl_wisdom', badge: true }, { heroClass: 'Nomad' }, { heroLevel: 1, inventory: [{ id: 'leg_mirror' }] });
    assert.equal(h.relic, undefined); assert.equal(h.calling, 'nomad'); assert.equal(h.step, 1); assert.equal(h.house, undefined); assert.equal(h.badge, undefined);
    assert.equal(settleHero({ ...heroFromPreset('fox'), relic: 'leg_mirror' }, {}, { inventory: [{ id: 'leg_mirror' }] }).relic, 'leg_mirror');
});
test('a class is dealt different heroes', () => { const l = F.dealHeroes(60, seeded(3)); assert.equal(new Set(l.map(heroKey)).size, 60); assert.equal(new Set(l.slice(0, 46).map((h) => h.preset)).size, 46); });
test('steps back and forward', () => { const h = F.createHistory(heroFromPreset('fox')); assert.equal(h.push(heroFromPreset('fox')), false); h.push(heroFromPreset('owl')); h.push(heroFromPreset('cat')); assert.equal(h.back().preset, 'owl'); assert.equal(h.back().preset, 'fox'); assert.equal(h.canBack, false); assert.equal(h.forward().preset, 'owl'); h.push(heroFromPreset('dog')); assert.equal(h.canForward, false); });
test('the hero lives only while its own portrait is shown', () => { const s = { avatar: 'a', livingPortrait: 'a', livingHero: heroFromPreset('fox') }; assert.equal(F.livingHeroOf(s).kind, 'fox'); assert.equal(F.livingHeroOf({ ...s, avatar: 'b' }), null); assert.equal(F.livingHeroOf({ ...s, avatar: null, livingPortrait: null }), null); assert.equal(F.livingHeroOf(undefined), null); });
test('parts are drawn back to front and the resting picture has one face', () => { const n = partsOf(heroFromPreset('fox'), { giving: false }).map(([x]) => x); assert.ok(n.indexOf('tail') < n.indexOf('body') && n.indexOf('head') < n.indexOf('front') && n.indexOf('front') < n.indexOf('hold')); assert.ok(!picturesOf(heroFromPreset('human'), true).some((x) => x.includes('joy'))); });
test('a raised arm begins under the clothes and turns at the sculpted joints, on the page and on the map alike', () => {
    const css = readFileSync(new URL('../features/heroArt/element.css', import.meta.url), 'utf8');
    for (const [who, before] of [['child', ''], ['grown', '.grown ']]) for (const side of ['L', 'R']) {
        const { shoulder, elbow } = JOINTS[who][side];
        const near = (part, joint) => { const rule = [...css.matchAll(/([^{}]+)\{ transform-origin: ([\d.]+)% ([\d.]+)%/g)].filter(([, s]) => s.includes('.grown') === Boolean(before) && new RegExp(`\\.m-${part}${side}\\b`).test(s)).pop(); assert.ok(rule, part); joint.forEach((v, i) => assert.ok(Math.abs(Number(rule[2 + i]) * 10.8 - v) < 1, `${who} ${part}${side}`)); };
        near('up', shoulder); near('arm', shoulder); near('fore', elbow);
    }
    const names = partsOf(heroFromPreset('superhero')).map(([n]) => n); assert.ok(names.indexOf('upL') < names.indexOf('top') && names.indexOf('upR') < names.indexOf('top'));
    const order = poseHero({ act: 'wave', actT: 0.5 }).map(([n]) => n); assert.ok(order.indexOf('upL') < order.indexOf('top') && order.indexOf('top') < order.indexOf('foreL')); assert.ok(!order.includes('armL') && order.includes('armR'));
    const turnOf = (at) => { const [, m] = poseHero({ act: 'wave', actT: at }).find(([n]) => n === 'upL'); return Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI); };
    assert.equal(turnOf(0), -53, 'it starts where the resting arm hangs'); assert.equal(turnOf(1), -53); assert.equal(turnOf(0.5), -2);
});
