import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { airOf, PLACES, villageAt } from '../features/classPortrait/portraitPlaces.mjs';
import { firstTurn, FRAME, frameFor, MOODS, planGroup, poseFor, SHAPES, shortNames, swapPlaces, winged } from '../features/classPortrait/portraitPlan.mjs';
import { draw, feelingOf, FEELINGS, festive, MOMENTS, PODIUM, podiumPlays, podiumScene, podiumWait, roomFor, thanksFor } from '../features/heroArt/momentsCore.mjs';
import { heroFromPreset as heroFromPreset2 } from '../features/heroArt/recipe.mjs';
import * as F from '../features/heroForge/forgeCore.mjs';
import { choose, dressSteps, itemsFor, pots, reroll, shelfCards, shelvesFor, sortsFor, surprise, tabName, tabsFor, undressed, waitsFor, wornIn } from '../features/heroForge/forgeCore.mjs';
import { FORGE_ICON_NAMES, forgeIcon } from '../features/heroForge/forgeIcons.mjs';
import { askHtml, forgeHtml, mirrorHtml, railHtml, roadHtml, roomHeadHtml, shelfHtml, starLineHtml } from '../features/heroForge/forgeView.mjs';
import { KEEP_GREEK, KEEP_WORDS } from '../features/heroForge/keepWords.mjs';
import { afterChoice, asSlate, firstHero, stepAfter, STEPS, stepsOf } from '../features/heroForge/slate.mjs';
import { groupOf, sortOf, SORTS } from '../features/heroForge/sorts.mjs';
import { poseHero } from '../features/questWorld/travel/heroPose.mjs';
import { chosen, GROUPS, pageHtml, PAGES, picturesFor, readyIdOf } from '../features/teacherHero/makerView.mjs';
import { classesToRefresh, teacherFaceHtml, teacherPortraitOf } from '../features/teacherHero/teacherFace.mjs';
import { COLLECTIONS, collectionsFor, mayWear, quoteFor, setPrice, SLOTS, wardrobeOf, wareById, waresOf } from '../functions/livingHero/boutique.mjs';
import * as C from '../functions/livingHero/catalogue.mjs';
import { BACKS, KINDS, MAGICS, PRESETS, PROPS, VOICES } from '../functions/livingHero/catalogue.mjs';
import { callingName, CALLINGS, classClothes, dressed, inClassClothes, stepOf, withStanding as withStanding2, wornStep } from '../functions/livingHero/classClothes.mjs';
import { magicHtml } from '../functions/livingHero/magic.mjs';
import { heroFromPreset, heroKey, JOINTS, normalizeHero, partsOf, picturesOf, settleHero, withStanding } from '../functions/livingHero/recipe.mjs';
import { ROAD_SLOTS, roadAt, STAR_ROAD, starsFor, starsForPreset, withoutLocked } from '../functions/livingHero/starRoad.mjs';
import * as T from '../functions/livingHero/teacher.mjs';
import { GM_READY, normalizeTeacher } from '../functions/livingHero/teacher.mjs';
import { behindGlass, heldTreasure, HOLDER_IDS, HOLDERS, layInGlass, pictureName, pictureUrl, treasuresOf, withOwnTreasures } from '../functions/livingHero/treasures.mjs';
import { MODELS, setButton, wardrobeAisle } from '../ui/core/heroWardrobeView.mjs';
import { addDaysIso, buildSchoolCalendar, findClosureRange, weekdayOfIso } from '../utils/schoolCalendar.mjs';
import { SHOP_FESTIVAL_IDS } from '../utils/shopCalendar.js';
import { readFileSync } from './helpers/source.mjs';

describe('Living hero', () => {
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
test('every shelf and tab has a drawing', () => {
    for (const p of C.PRESETS) for (const st of [{}, { heroClass: 'Sage', heroLevel: 5, guildId: 'owl_wisdom' }]) { const h = normalizeHero(withStanding(heroFromPreset(p.id), st)); for (const s of F.shelvesFor(h)) { assert.ok(forgeIcon(s.id)); for (const t of F.tabsFor(h, s.id)) { assert.ok(FORGE_ICON_NAMES.includes(t), t); } } }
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
});

// The server's saveLivingHero with a stand-in database and storage: who may save, what is stored, what is refused.
describe('Living hero save', () => {
const writes = []; const files = []; const deleted = [];
let currentStudent; let currentScore; let afterUpload;
const get = (path) => { const data = path.includes('/student_scores/') ? currentScore : currentStudent; return { exists: Boolean(data), data: () => structuredClone(data) }; };
const db = {
    doc: (path) => ({ path, get: async () => get(path) }),
    runTransaction: async (run) => run({ get: async (r) => get(r.path), update: (r, data) => writes.push({ path: r.path, data }) })
};
class HttpsError extends Error { constructor(code, message, details) { super(message); this.code = code; this.details = details; } }
const fakes = {
    'firebase-admin/firestore': { FieldValue: { serverTimestamp: () => 'now' }, getFirestore: () => db },
    'firebase-functions/v2/https': { HttpsError },
    'firebase-admin/storage': { getStorage: () => ({ bucket: () => ({ name: 'b', file: (path) => ({ save: async (bytes) => { files.push({ path, size: bytes.length }); afterUpload?.(); }, delete: async () => deleted.push(path) }) }) }) },
    './shop/ai': { shopAiImage: async () => Buffer.alloc(64) }
};
const load = Module._load; Module._load = function (id, ...rest) { return fakes[id] || load.call(this, id, ...rest); };
const { createAvatarForgeHandlers } = createRequire(import.meta.url)('../functions/avatarForge.js');
const student = { avatar: 'https://x/painted', createdBy: { uid: 't1' } };
const make = (s = student, elite = true) => { currentStudent = structuredClone(s); currentScore = { heroLevel: 2, inventory: [], totalStars: 40 }; afterUpload = null;
    return createAvatarForgeHandlers({
    requireStudentManager: async (r) => { if (r.auth.uid !== s.createdBy.uid) throw new HttpsError('permission-denied', 'no'); return { student: s }; },
    requireFeatureEnabled: async () => { if (!elite) throw new HttpsError('failed-precondition', 'Elite'); }, publicDataPath: () => 'artifacts/school/public/data'
    });
};
const picture = `data:image/webp;base64,${Buffer.alloc(200, 1).toString('base64')}`;
const ask = (data, uid = 't1') => ({ auth: { uid }, data: { studentId: 's1', hero: heroFromPreset('fox'), imageDataUrl: picture, ...data } });

test('saves the checked recipe with its own portrait file and keeps the painted portrait', async () => {
    writes.length = files.length = 0; const out = await make().saveLivingHero(ask({ hero: { ...heroFromPreset('fox'), hat: 'evil', stars: 99 } }));
    assert.match(files[0].path, /^avatars\/s1\/living-[0-9a-f-]{36}\.webp$/); assert.equal(writes[0].path, 'artifacts/school/public/data/students/s1');
    const d = writes[0].data; assert.deepEqual(Object.keys(d).sort(), ['avatar', 'livingHero', 'livingPortrait', 'portraitBefore', 'updatedAt']); assert.equal(d.avatar, d.livingPortrait); assert.equal(d.portraitBefore, 'https://x/painted'); assert.ok(!d.livingHero.hat); assert.equal(d.livingHero.stars, undefined); assert.equal(out.avatar, d.avatar);
});
test('a second save does not forget the painted portrait', async () => {
    writes.length = 0; await make({ ...student, avatar: 'L', livingPortrait: 'L', portraitBefore: 'P' }).saveLivingHero(ask({})); assert.equal(writes[0].data.portraitBefore, 'P');
    writes.length = 0; await make({ createdBy: { uid: 't1' } }).saveLivingHero(ask({})); assert.equal(writes[0].data.portraitBefore, null);
});
test('refuses another teacher, a school without Elite, and things that are not a hero or a picture', async () => {
    writes.length = files.length = 0;
    await assert.rejects(make().saveLivingHero(ask({}, 't2')), { code: 'permission-denied' }); await assert.rejects(make(student, false).saveLivingHero(ask({})), { code: 'failed-precondition' });
    for (const bad of [{ hero: null }, { hero: 'fox' }, { imageDataUrl: 'https://x/y.png' }, { imageDataUrl: 'data:image/svg+xml;base64,AAAA' }, { studentId: '' }, { imageDataUrl: `data:image/webp;base64,${Buffer.alloc(1024 * 1024 + 5).toString('base64')}` }]) await assert.rejects(make().saveLivingHero(ask(bad)), { code: 'invalid-argument' });
    assert.equal(writes.length + files.length, 0);
});

test('a late background save cannot replace a paid Mirror, a removed avatar or a different manager', async () => {
    for (const change of [{ avatar: 'new-paid-robot' }, { avatar: null }, { createdBy: { uid: 'new' } }]) {
        writes.length = files.length = deleted.length = 0;
        const service = make(); afterUpload = () => Object.assign(currentStudent, change);
        await assert.rejects(service.saveLivingHero(ask({ seen: student.avatar })), (e) => e.details?.reason === 'changed');
        assert.equal(writes.length, 0); assert.deepEqual(deleted, [files[0].path]);
    }
});
test('rejects a stale caller before upload and checks the current standing on settlement', async () => {
    writes.length = files.length = deleted.length = 0; const service = make();
    await assert.rejects(service.saveLivingHero(ask({ seen: 'old-revision' })), (e) => e.details?.reason === 'changed');
    assert.equal(files.length, 0);
    afterUpload = () => { currentStudent.heroClass = 'Sage'; currentScore.heroLevel = 4; };
    await assert.rejects(service.saveLivingHero(ask({ seen: student.avatar })), (e) => e.details?.reason === 'changed');
    assert.equal(writes.length, 0); assert.deepEqual(deleted, [files[0].path]);
});
});

describe('Living hero slate', () => {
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
});

describe('Living hero treasures', () => {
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
});

describe('Living hero voices', () => {
const dir = new URL('../assets/heroes/sound/voice/', import.meta.url);
const words = JSON.parse(readFileSync(new URL('words.json', dir), 'utf8'));

test('every hero has all four voices, distinct audio and matching captions', () => {
    const audio = new Set();
    assert.deepEqual(Object.keys(VOICES).sort(), ['flint', 'indigo', 'reed', 'sunny']);
    for (const [voice, { name }] of Object.entries(VOICES)) {
        const cheers = new Set();
        for (const { id } of PRESETS) {
            const hero = choose(heroFromPreset(id), 'voice', voice);
            assert.equal(hero.voice, voice);
            assert.deepEqual(choose(hero, 'voice', voice), hero);
            assert.equal(words[voice + '-cheer-' + id], words['flint-cheer-' + id]);
            cheers.add('cheer-' + id);
        }
        assert.equal(new Set([...cheers].map((cue) => words[voice + '-' + cue])).size, PRESETS.length);
        assert.ok(words[voice + '-preview'].includes(name));
        for (const cue of [...cheers, 'preview', 'hello', 'quest', 'show', 'explore', 'team', 'together', 'star']) {
            const key = voice + '-' + cue;
            assert.ok(words[key]?.trim(), key);
            const clip = readFileSync(new URL(key + '.mp3', dir));
            assert.ok(clip.length > 1000, key);
            const hash = createHash('sha256').update(clip).digest('hex');
            assert.ok(!audio.has(hash), key);
            audio.add(hash);
        }
    }
});

test('the voice shelf holds the four voices and nothing else', () => {
    const html = shelfHtml(heroFromPreset('dragon'), 'voice', {});
    for (const label of ['Girl · Bright', 'Woman · Warm', 'Man · Deep', 'Boy · Playful']) assert.ok(html.includes(label));
    assert.equal(html.match(/data-hf-key="voice"/g).length, 4);
    assert.deepEqual(readdirSync(new URL('../', dir)).filter((f) => f.endsWith('.mp3')), ['mirror.mp3']);
});
});

describe('Hero wardrobe', () => {
const ids = Object.keys(COLLECTIONS); const book = JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8'));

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
    const h = withStanding2(heroFromPreset('cat'), { heroClass: 'Paladin', heroLevel: 3 }); const steps = dressSteps(h); assert.equal(steps.filter((s) => s.have).length, 4);
    assert.equal(wornStep(choose(h, 'dress', '1')), 1); assert.equal(wornStep(choose(h, 'dress', '5')), wornStep(h)); assert.ok(!inClassClothes(choose(h, 'dress', 'own')));
    const bare = choose(h, 'outfit', 'bare'); assert.ok(bare.bare); assert.ok(!inClassClothes(bare)); assert.equal(withStanding2(choose(h, 'dress', '1'), { heroClass: 'Paladin', heroLevel: 4 }).step > 3, true);
});
test('the stall shows the festival first, and says what a set costs', () => {
    const html = wardrobeAisle({ month: 10, monthLabel: 'October', festival: 'halloween', festivalName: 'Halloween' }); assert.ok(html.indexOf('Pumpkin Night') < html.indexOf('Mushroom Ring')); assert.equal(html.match(/data-type="wardrobe"/g).length, waresOf('october').length + waresOf('halloween').length);
    assert.equal(wardrobeAisle({ month: 8 }), ''); assert.ok(!/fa-|<script/.test(html));
    assert.equal(setButton(quoteFor('set:october'), 500).state, 'cta'); assert.equal(setButton(quoteFor('set:october'), 1).state, 'short'); assert.equal(setButton(quoteFor('set:october'), null).off, true); assert.equal(setButton(quoteFor('set:october', waresOf('october').map((w) => w.id)), 9).state, 'owned');
});
});

describe('Hero moments', () => {
const element = readFileSync(new URL('../features/heroArt/element.js', import.meta.url), 'utf8');
const known = (acts) => acts.split('>').every((a) => a === 'power' || new RegExp(`[{ ]${a}: \\d`).test(element));

test('every feeling, thanks and podium scene is made of acts the heroes know', () => {
    for (const [name, all] of Object.entries(FEELINGS)) for (const a of all) assert.ok(known(a), `${name}: ${a}`);
    for (const v of ['teamwork', 'creativity', 'respect', 'focus', '']) for (const n of [1, 2, 3]) for (const a of thanksFor(n, v)) assert.ok(known(a), a);
    for (const s of PODIUM) for (const [, , a] of s.beats) assert.ok(known(a), a);
    for (const [where, f] of MOMENTS) assert.ok(FEELINGS[f] || known(f), where);
});
test('one, two and three stars never feel the same', () => {
    for (const v of ['teamwork', 'creativity', 'respect', 'focus', undefined]) { const all = [1, 2, 3].map((n) => thanksFor(n, v)); assert.equal(new Set(all.flat()).size, all.flat().length); }
});
test('a feeling is drawn by lot and never twice running', () => {
    let last = ''; for (let i = 0; i < 60; i += 1) { const now = draw('spark', last); assert.notEqual(now, last); assert.ok(FEELINGS.spark.includes(now)); last = now; }
    assert.equal(draw('hop', 'hop'), 'hop'); assert.equal(draw(['a'], 'a'), 'a');
});
test('the podium plays only with heroes who stand there, within what the computer carries, and only sometimes', () => {
    for (let i = 0; i < 200; i += 1) { const s = podiumScene([2, 3], { most: 2 }); assert.ok(s.beats.every(([p]) => p !== 1)); assert.ok(new Set(s.beats.map(([p]) => p)).size <= 2); }
    for (let i = 0; i < 60; i += 1) { const s = podiumScene([1, 2, 3], { most: 1, last: 4 }); assert.equal(new Set(s.beats.map(([p]) => p)).size, 1); assert.notEqual(s.id, 4); }
    assert.equal(podiumScene([], {}), null); assert.equal(podiumPlays(() => 0.9), false); assert.ok(podiumWait(() => 0) >= 20000);
});
test('the youngest never tease each other', () => { for (let i = 0; i < 80; i += 1) for (const [, , acts] of podiumScene([1, 2, 3], { kind: true }).beats) assert.ok(FEELINGS.hello.includes(acts)); });
test('a portrait finds the feeling of its place; a weak computer carries one hero', () => {
    assert.equal(feelingOf({ matches: (q) => q.includes('.hdd-medal__face') }), 'crowned'); assert.equal(feelingOf({ matches: () => false }), 'hello');
    assert.deepEqual([roomFor('high').most, roomFor('low').most, roomFor('low').stay], [3, 1, false]);
});
test('every hero can hold a thing in the open hand and in the fist', () => {
    const files = new Set(Object.keys(JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8')).at));
    for (const id of Object.keys(PRESETS)) { const { outfit } = heroFromPreset(id); for (const n of [`arm_${outfit}_r_hold`, `arm_${outfit}_r_cup`, `grip_${outfit}`]) assert.ok([...files].some((f) => f.startsWith(n)), `${id}: ${n}`); }
    assert.ok(Object.values(PROPS).some((p) => p.held === 'cup')); assert.ok(Object.values(PROPS).every((p) => !('over' in p)));
});
test('the feast look is only for the moment and never takes a chosen glow away', () => {
    const h = heroFromPreset('fox'); const own = { ...h, aura: 'moon' }; const plain = { ...h, aura: 'none' };
    assert.equal(festive(plain, 'crowned').aura, 'sun'); assert.equal(plain.aura, 'none'); assert.equal(festive(own, 'crowned'), own); assert.equal(festive(plain, 'spark'), plain);
});
});

describe('Star road', () => {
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
});

describe('Teacher hero', () => {
const book = JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8'));
const files = (list) => list.map((n) => (typeof n === 'string' ? n : n[0]));

test('any record becomes a whole figure, and only known choices survive', () => {
    for (const bad of [null, 5, {}, { look: null }, { look: { skin: 99, hair: 'mohawk', outfit: 'constructor', cloth: '__proto__', thing: 'sword', place: 'castle', mood: 'cheeky', beard: 'braided' } }]) {
        const t = T.normalizeTeacher(bad); assert.equal(t.gm, true); assert.ok(T.GM_OUTFITS[t.look.outfit]); assert.ok(T.GM_CLOTHS[t.look.cloth]); assert.equal(t.look.thing, ''); assert.ok(T.GM_PLACES[t.look.place]); assert.equal(t.wear.length, 3); assert.equal(t.look.beard, '');
    }
    const saved = T.teacherRecord(T.GM_READY[1]); assert.deepEqual(T.teacherRecord(JSON.parse(JSON.stringify(saved))), saved); assert.ok(JSON.stringify(saved).length < 400);
});

test('every choice has its pictures, for the resting figure and for its other faces', () => {
    const base = T.normalizeTeacher(T.GM_READY[0]);
    for (const outfit of Object.keys(T.GM_OUTFITS)) for (const thing of ['', ...Object.keys(T.GM_THINGS)]) for (const n of files(picturesOf(T.withLook(T.withLook(base, 'outfit', outfit), 'thing', thing), false))) assert.ok(book.at[n], `${outfit} ${thing}: ${n}`);
    for (const [key, list] of [['hair', T.GM_HAIRS], ['beard', T.GM_BEARDS], ['glasses', T.GM_GLASSES], ['mood', T.GM_MOODS]]) for (const id of list) for (const n of files(picturesOf(T.withLook(base, key, id), false))) assert.ok(book.at[n], `${key} ${id}: ${n}`);
    for (const place of Object.keys(T.GM_PLACES)) assert.ok(existsSync(new URL(`../assets/heroes/scene-${place}.webp`, import.meta.url)), place);
});

test('a teacher is a grown-up: own body, a smaller and higher head; a child\'s hero is untouched', () => {
    const names = (h) => partsOf(h).flatMap(([, l]) => l.map(([f]) => f)); const t = names(T.normalizeTeacher(T.GM_READY[0])); assert.ok(t.includes('gm_body_guide')); assert.ok(!t.some((n) => /^(body|arm)_/.test(n)));
    assert.ok(!names(normalizeHero(heroFromPreset('fox'))).some((n) => n.startsWith('gm_')));
    const head = T.raised({ x: 400, y: 300, w: 280, h: 300 }); assert.ok(head.w < 280 && head.y < 300); assert.deepEqual(head.u, { x: 400, y: 300, w: 280, h: 300 });
    const by = Object.fromEntries(partsOf(T.withLook(T.normalizeTeacher(T.GM_READY[0]), 'thing', 'book'))); assert.deepEqual(by.hold.map(([f]) => f), ['gm_arm_guide_r_cup', 'gm_prop_book', 'gm_grip_guide'], 'a book lies between the hand and its thumb'); assert.equal(by.armR, undefined, 'never two right arms');
});

test('surprises differ from the figure on show and need no more than the shelf has', () => {
    let t = T.normalizeTeacher(T.GM_READY[0]); let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 60; i++) { const next = T.surpriseTeacher(t, rnd); assert.notDeepEqual(next.look, t.look); assert.deepEqual(T.normalizeTeacher(next).look, next.look); t = next; }
});

test('the workshop: every choice on a page can be chosen and is then the pressed one', () => {
    const t = T.normalizeTeacher(T.GM_READY[2]); assert.equal(readyIdOf(t), 'stargazer');
    for (const p of PAGES) {
        for (const g of p.groups) for (const id of GROUPS[g].dots ? GROUPS[g].dots.map((_, i) => i) : GROUPS[g].list().map((x) => x.id)) { const next = chosen(t, g, id); assert.equal(g === 'ready' ? readyIdOf(next) : next.look[g], id, `${g} ${id}`); }
        assert.equal((pageHtml(t, p.id).match(/aria-pressed="true"/g) || []).length, p.groups.length, p.id); for (const w of picturesFor(t, p.id)) assert.ok(pageHtml(t, p.id).includes(`data-tmk-live="${w.slot}"`));
    }
});

test('old teacher beards keep their silhouettes and can be changed independently', () => {
    const front = (t) => new Map(partsOf(t)).get('front')?.map(([file]) => file) || [];
    for (const [beard, file] of [['short', 'gm_beard_trim'], ['long', 'beard_long'], ['moustache', 'beard_moustache']]) {
        const old = T.normalizeTeacher({ look: { beard, hair: '' } });
        assert.deepEqual(front(old), [file]);
        assert.deepEqual(T.normalizeTeacher(T.teacherRecord(old)), old);
    }
    const long = T.normalizeTeacher({ beard: 'long', hair: '' });
    assert.deepEqual(front(chosen(long, 'moustache', '')), ['gm_beard_long']);
    const bad = T.normalizeTeacher({ moustache: 'constructor', beardColour: 99 });
    assert.equal(bad.look.moustache, '');
    assert.equal(bad.look.beardColour, -1);
});

test('every teacher beard and moustache pair saves, paints and follows the selected colour', () => {
    const seen = new Set();
    for (const beard of ['', ...T.GM_BEARDS]) for (const moustache of ['', ...T.GM_MOUSTACHES]) {
        const t = T.normalizeTeacher({ hair: '', hairColour: 1, beard, moustache, beardColour: 6 });
        assert.deepEqual(T.normalizeTeacher(JSON.parse(JSON.stringify(T.teacherRecord(t)))), t);
        const layers = (hero) => new Map(partsOf(hero)).get('front') || [];
        const names = layers(t).map(([file]) => file);
        seen.add(names.join(','));
        for (const [file, colours] of layers(t)) {
            assert.ok(book.at[file] && existsSync(new URL('../assets/heroes/' + file + '.webp', import.meta.url)), file);
            assert.deepEqual(colours, [T.GM_HAIR_COLOURS[6]]);
        }
        const match = chosen(t, 'beardColour', -1);
        for (const [, colours] of layers(match)) assert.deepEqual(colours, [match.hairColour]);
        assert.equal(chosen(t, 'beard', '').look.moustache, moustache);
        assert.equal(chosen(t, 'moustache', '').look.beard, beard);
    }
    assert.equal(seen.size, (1 + T.GM_BEARDS.length) * (1 + T.GM_MOUSTACHES.length));
});

test('new face features, colourable frames and highlights paint with existing reactions', () => {
    const base = T.normalizeTeacher({ hair: 'slick', frame: 2, hairMix: 'pepper', glasses: 'round_glasses' });
    for (const [key, list] of Object.entries({ ...T.GM_FEATURES, hair: T.GM_HAIRS, glasses: T.GM_GLASSES })) {
        for (const id of list) {
            const t = chosen(base, key, id);
            assert.deepEqual(T.normalizeTeacher(T.teacherRecord(t)), t);
            for (const n of files(picturesOf(t, false))) {
                assert.ok(book.at[n] && existsSync(new URL('../assets/heroes/' + n + '.webp', import.meta.url)), n);
            }
        }
    }
});

test('saved outfits are bounded, survive a save and never replace facial identity', () => {
    const t = T.normalizeTeacher({ hair: 'buzz', eyes: 'soft', cheek: 'freckles', beard: 'stubble', greeting: 'wink' });
    const outfit = T.outfitOf({ outfit: 'campus', cloth: 'sky', thing: 'flask', trim: 2, place: 'gm_tower' });
    const saved = T.teacherRecord({ ...t, wardrobe: [{ ...outfit, hair: 'bob' }, null, { outfit: 'constructor' }, outfit] });
    assert.deepEqual(saved.wardrobe, [outfit, null, null]);
    const dressed = T.wearOutfit(t, saved.wardrobe[0]);
    assert.deepEqual(dressed.look, { ...t.look, ...outfit });
    assert.deepEqual(T.teacherRecord(JSON.parse(JSON.stringify(saved))), saved);
});

test('a class shows its own teacher only', () => {
    const url = 'https://x/avatars/t1/t1/quest-master.webp?a=1&b=2'; const mine = { id: 'a', createdBy: { uid: 't1' }, teacherPortrait: { uid: 't1', url } };
    assert.equal(teacherPortraitOf(mine), url); assert.equal(teacherPortraitOf({ ...mine, createdBy: { uid: 't2' } }), '', 'handed over to a colleague'); assert.equal(teacherPortraitOf({ createdBy: {} }), '');
    assert.equal(teacherFaceHtml('javascript:alert(1)', 'x'), ''); assert.match(teacherFaceHtml(url, 'cw-teacher'), /&amp;b=2/); assert.match(teacherFaceHtml(url, 'x'), /data-no-hero-face/);
    const bare = { id: 'b', createdBy: { uid: 't1' } }; const other = { id: 'c', createdBy: { uid: 't2' } }; const old = { id: 'd', status: 'archived', createdBy: { uid: 't1' } };
    assert.deepEqual(classesToRefresh([mine, bare, other, old], 't1', url).map((c) => c.id), ['b']); assert.deepEqual(classesToRefresh([mine, bare, other], 't1', '').map((c) => c.id), ['a']);
});

test('a closed or old-year class cannot prevent active class portraits refreshing', () => {
    const owner = { createdBy: { uid: 'teacher' }, schoolYearKey: '2026' };
    const rows = [{ ...owner, id: 'live' }, { ...owner, id: 'closed', status: 'closed' }, { ...owner, id: 'old', schoolYearKey: '2025' }, { ...owner, id: 'old-active', activeSchoolYearKey: '2025' }];
    assert.deepEqual(classesToRefresh(rows, 'teacher', 'https://x/new.webp', '2026').map((c) => c.id), ['live']);
});
});

describe('Class portrait', () => {
const some = (n, wings = 0) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, winged: i < wings }));
const plans = function* () { for (const shape of Object.keys(SHAPES)) for (const teacher of [true, false]) for (let n = 1; n <= 32; n++) for (const seed of [1, 77]) yield { shape, teacher, n, S: SHAPES[shape], plan: planGroup({ heroes: some(n, n % 5), teacher, pets: some(Math.floor(n / 2)), shape, seed }) }; };

test('everybody is on the picture once, whatever the size of the class', () => {
    for (const { shape, teacher, n, S, plan } of plans()) {
        assert.equal(new Set(plan.people.map((p) => p.id)).size, n + (teacher ? 1 : 0), `${shape} ${n}`); assert.equal(plan.pets.length, Math.floor(n / 2));
        for (const p of plan.people) { assert.ok(p.x - p.paper * 0.15 > 0 && p.x + p.paper * 0.15 < S.w, `${shape} ${n} ${p.id} across`); assert.ok(p.y - p.paper * 0.66 > 0 && p.y < S.h - S.foot * 0.7, `${shape} ${n} ${p.id} up`); }
        for (const p of plan.pets) assert.ok(p.x > S.w * 0.03 && p.x < S.w * 0.97, `${shape} ${n} pet`);
    }
});
test('no face is straight behind another', () => {
    for (const { shape, n, plan } of plans()) {
        const kids = plan.people.filter((p) => !p.air && p.id !== 'teacher');
        for (const a of kids) for (const b of kids) if (b.row === a.row + 1) assert.ok(Math.abs(a.x - b.x) > a.paper * 0.11, `${shape} ${n}: ${a.id} hides ${b.id}`);
    }
});
test('the teacher stands near the middle, taller than the children', () => {
    for (const { teacher, S, plan } of plans()) { if (!teacher) continue; const t = plan.people.find((p) => p.id === 'teacher'); assert.ok(Math.abs(t.x - S.w / 2) < S.w * 0.2); assert.ok(plan.people.every((p) => p.id === 'teacher' || p.paper < t.paper)); }
});
test('only heroes with wings fly; the same class and seed give the same picture', () => {
    const o = { heroes: some(20, 6), teacher: true, seed: 5 }; const plan = planGroup(o); const up = plan.people.filter((p) => p.air); assert.equal(up.length, 4); assert.ok(up.every((p) => Number(p.id.slice(1)) < 6)); assert.deepEqual(planGroup(o), plan);
    assert.equal(winged(heroFromPreset2('dragon')), true); assert.equal(winged(heroFromPreset2('robot')), false);
});
test('two heroes change places and nobody else moves', () => {
    const plan = planGroup({ heroes: some(9), teacher: true }); const at = (p, id) => { const { x, y } = p.people.find((q) => q.id === id); return [x, y]; }; const next = swapPlaces(plan, [['s1', 's7'], ['s1', 'gone']]);
    assert.deepEqual(at(next, 's1'), at(plan, 's7')); assert.deepEqual(at(next, 's7'), at(plan, 's1')); assert.deepEqual(at(next, 's3'), at(plan, 's3'));
});
test('poses: a full hand is never raised, nobody weeps, and the next press gives another pose', () => {
    const knight = heroFromPreset2('knight'); const teacher = normalizeTeacher(GM_READY[0]);
    for (const mood of Object.keys(MOODS)) for (let i = 0; i < 12; i++) {
        for (const hero of [knight, teacher]) { const { pose } = poseFor(hero, mood, i); assert.ok(!String(pose.up || '').includes('R')); assert.ok(!(pose.right < 0)); assert.notDeepEqual(poseFor(hero, mood, i + 1).pose, pose); }
    }
    assert.equal(poseFor({ ...knight, mood: 'touched' }, 'classic', 0).hero.mood, 'kind'); assert.equal(poseFor(teacher, 'cheer', 0).air, 0); assert.ok(firstTurn(3, 9) >= 0);
});
test('painted portraits: the next press gives another frame, and no frame hides the one behind it', () => {
    for (const mood of Object.keys(MOODS)) for (let i = 0; i < 50; i++) { const one = frameFor(mood, i); assert.ok(['crown', 'star', 'gem', 'bow'].includes(one.top)); assert.ok(one.jewel >= 0 && one.jewel < 6); assert.notDeepEqual(frameFor(mood, i + 1), one); }
    const framed = (all) => (h, i) => ({ ...h, framed: all || i % 2 === 0 });
    for (const shape of Object.keys(SHAPES)) for (const all of [true, false]) for (let n = 1; n <= 32; n++) {
        const plan = planGroup({ heroes: some(n).map(framed(all)), teacher: true, shape, seed: 3 }); assert.ok(plan.frame > 0.33 && plan.frame <= FRAME.alone);
        const kids = plan.people.filter((p) => p.id !== 'teacher'); const mid = (p) => [p.x, p.y - p.paper * FRAME.up];
        for (const a of kids) for (const b of kids) if (a !== b) { const [ax, ay] = mid(a); const [bx, by] = mid(b); assert.ok(Math.hypot(ax - bx, ay - by) > a.paper * plan.frame * 0.9, `${shape} ${n}: ${a.id} on ${b.id}`); }
    }
});
test('first names, with a letter more only when two share one', () => {
    const names = shortNames([{ id: 'a', name: 'Maria Vale' }, { id: 'b', name: 'maria Pine' }, { id: 'c', name: 'Leo Oak' }, { id: 'd', name: '' }]);
    assert.deepEqual([...names.values()], ['Maria V.', 'maria P.', 'Leo', '']);
});
test('the places follow the month', () => {
    assert.equal(villageAt(9, 'golden'), 'october-golden'); assert.equal(villageAt(0, 'night'), 'january-night'); assert.equal(airOf(0, 'village'), 'snow'); assert.equal(airOf(0, 'room'), 'motes'); assert.equal(Object.keys(PLACES).length, 5);
});
});
