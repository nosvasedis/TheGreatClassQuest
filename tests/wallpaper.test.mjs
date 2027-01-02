import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { wonderOf } from '../features/homeWonderCore.mjs';
import * as library from '../features/wonderLibrary/index.mjs';
import { acrostic, constellationLayout, constellationLinks, countingField, COUNTRIES, findRisingStar, monthGrid, nextMilestone, numberCode, summariseClassMonth, weekendCountdown, weekPath, WORLD_CITIES, worldClocks } from '../ui/wallpaperAtlas.mjs';
import { buildSkyCardInner, CARD_FAMILIES, countDeckByFamily, describeArc, FAMILY_KEYS, filterDeckByFamilies, getCardFamilyKey, getLessonDialArc, getMoonPhase, getSeasonInfo, getSunProgress, listKnownCardTypes, moonPhaseSvg, normalizeWallpaperPrefs, pickForDay } from '../ui/wallpaperDeck.mjs';
import { lessonPhase, orderDeck, restOf } from '../ui/wallpaperDirector.mjs';
import { flagHtml } from '../ui/wallpaperFlags.mjs';
import { WALL_ICONS, wallIcon } from '../ui/wallpaperIcons.mjs';
import { queueProjectorCard, takeProjectorCard } from '../ui/wallpaperQueue.mjs';
import * as scene from '../ui/wallpaperScene.mjs';
import { CARD_STAGES, FAMILY_THING, layStage, sculptText, stageFor, stageHtml, thingOfGlyph } from '../ui/wallpaperStage.mjs';
import { formatWallTimer, HOURGLASS_MINUTES, hourglassTone, timeInWords } from '../ui/wallpaperTimer.mjs';
import { hydrateWonderCard, WONDER_CARD_TYPES, WONDER_FOR_AI_CARD } from '../ui/wallpaperWonderCards.js';
import { chooseCardPlacement, computeFreeRegions, rectsOverlap } from '../utils/wallpaperLayout.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Wallpaper atlas', () => {
const FAMILY_BY_PREFIX = { hero: 'heroes', class: 'quest', time: 'time', realm: 'realm', word: 'words', puzzle: 'puzzles', wonder: 'wonders', heart: 'heart', sky: 'sky' };

test('every Atlas card is dealt, dispatched and sits in the family its name promises', () => {
    const src = readFileSync(new URL('../ui/wallpaperAtlasCards.js', import.meta.url), 'utf8');
    const cases = [...src.matchAll(/case '([a-z_]+)': return/g)].map((m) => m[1]);
    const decks = [...src.matchAll(/const (?:CLASS_ATLAS|SHARED_ATLAS) = \[([\s\S]*?)\];/g)].map((m) => m[1]).join(',');
    const dealt = [...decks.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    assert.ok(cases.length >= 40);
    assert.deepEqual([...cases].sort(), [...dealt].sort());
    const known = new Set(listKnownCardTypes());
    for (const type of cases) {
        assert.ok(known.has(type), `${type} has no family`);
        assert.equal(getCardFamilyKey(type), FAMILY_BY_PREFIX[type.split('_')[0]], type);
    }
});

const at = (y, m, d, h = 10) => new Date(y, m, d, h).getTime();

test('a class month: totals, days, reasons and the first star of each day', () => {
    const logs = [
        { classId: 'c1', studentId: 'a', reason: 'focus', stars: 2, at: at(2026, 8, 3, 11) },
        { classId: 'c1', studentId: 'b', reason: 'teamwork', stars: 1, at: at(2026, 8, 3, 10) },
        { classId: 'c1', studentId: 'a', reason: 'focus', stars: 1, at: at(2026, 8, 7) },
        { classId: 'c2', studentId: 'z', reason: 'focus', stars: 5, at: at(2026, 8, 7) },
        { classId: 'c1', studentId: 'a', reason: 'focus', stars: 4, at: at(2026, 7, 30) }
    ];
    const month = summariseClassMonth(logs, 'c1', new Date(2026, 8, 20));
    assert.equal(month.total, 4);
    assert.equal(month.lessonDays, 2);
    assert.equal(month.byStudent.get('a'), 3);
    assert.equal(month.byReason.get('focus'), 3);
    assert.equal(month.daysByStudent.get('a').size, 2);
    assert.equal(month.firstByDay.get(3).studentId, 'b');
});

test('rising star needs a real climb over the week before', () => {
    const now = at(2026, 8, 20);
    const day = 86400000;
    const logs = [
        { classId: 'c1', studentId: 'a', stars: 5, at: now - 2 * day },
        { classId: 'c1', studentId: 'a', stars: 1, at: now - 9 * day },
        { classId: 'c1', studentId: 'b', stars: 3, at: now - 3 * day },
        { classId: 'c1', studentId: 'b', stars: 3, at: now - 10 * day }
    ];
    assert.deepEqual(findRisingStar(logs, 'c1', now), { studentId: 'a', gain: 4, recent: 5, before: 1 });
    assert.equal(findRisingStar(logs.slice(2), 'c1', now), null);
});

test('milestones, codes and name poems', () => {
    assert.deepEqual(nextMilestone(8), { target: 10, need: 2 });
    assert.deepEqual(nextMilestone(0), { target: 5, need: 5 });
    assert.equal(nextMilestone(999), null);
    assert.equal(numberCode('Hello'), '8 · 5 · 12 · 12 · 15');
    const poem = acrostic('Anna');
    assert.deepEqual(poem.map((r) => r.letter), ['A', 'N', 'N', 'A']);
    assert.ok(poem.every((r) => r.word[0].toUpperCase() === r.letter));
});

test('constellations and counting fields are seeded and stay in their box', () => {
    const values = [{ value: 9 }, { value: 4 }, { value: 1 }, { value: 6 }];
    const a = constellationLayout(values, 42);
    assert.deepEqual(a, constellationLayout(values, 42));
    assert.ok(a.every((p) => p.x >= 22 && p.x <= 278 && p.y >= 22 && p.y <= 158));
    assert.ok(a[0].r > a[2].r);
    assert.equal(constellationLinks(a).length, 3);
    const field = countingField(7);
    assert.ok(field.length >= 8 && field.length <= 17);
    assert.deepEqual(field, countingField(7));
});

test('weeks, weekends, months and world clocks', () => {
    const wed = new Date(2026, 8, 30, 12);
    const week = weekPath(['1', '3', '5'], wed);
    assert.equal(week.days[0].label, 'Mon');
    assert.equal(week.total, 3);
    assert.equal(week.left, 1);
    assert.ok(week.days[2].isToday);
    assert.equal(weekendCountdown(wed).sleeps, 3);
    assert.equal(weekendCountdown(new Date(2026, 9, 3)), null);
    const grid = monthGrid(wed);
    assert.equal(grid.filter(Boolean).length, 30);
    assert.equal(grid.findIndex(Boolean), 1); // 1 September 2026 is a Tuesday
    const [london] = worldClocks([{ city: 'London', zone: 'Europe/London' }], new Date(Date.UTC(2026, 0, 15, 9, 5)));
    assert.equal(london.time, '09:05');
    assert.equal(london.hour, 9);
});
});

describe('Wallpaper deck', () => {
test('every card type the Director can deal belongs to a family', () => {
    const src = readFileSync(new URL('../ui/wallpaper.js', import.meta.url), 'utf8');
    const pools = [...src.matchAll(/const (?:globalPool|classPool) = \[([\s\S]*?)\];/g)].map((m) => m[1]).join(',');
    const types = [...pools.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
    assert.ok(types.length > 50);
    const known = new Set(listKnownCardTypes());
    const missing = types.filter((type) => !known.has(type));
    assert.deepEqual(missing, []);
});

test('card families: prefixes and unknown types', () => {
    assert.equal(getCardFamilyKey('stu_spotlight:abc'), 'heroes');
    assert.equal(getCardFamilyKey('lang_word_scramble'), 'words');
    assert.equal(getCardFamilyKey('sky_moon_phase'), 'sky');
    assert.equal(getCardFamilyKey('something_new'), 'realm');
    // Cards for the October 2026 features land in the right Sky Deck family.
    assert.equal(getCardFamilyKey('quest_rank_portal'), 'quest');
    assert.equal(getCardFamilyKey('hero_seals_week'), 'heroes');
    assert.equal(getCardFamilyKey('hero_duels_today'), 'heroes');
    assert.equal(getCardFamilyKey('starfall_waiting'), 'heroes');
    assert.equal(getCardFamilyKey('hero_paths_class'), 'heroes');
    assert.equal(getCardFamilyKey('quiet_dragon_week'), 'heart');
    assert.equal(getCardFamilyKey('special_day'), 'time');
    assert.equal(getCardFamilyKey('guild_chapter_chronicle'), 'realm');
    assert.equal(CARD_FAMILIES.length, 9);
});

test('prefs are normalised and the deck filter never empties the sky', () => {
    const prefs = normalizeWallpaperPrefs({ durationS: 7, families: { heroes: false, puzzles: 'no' }, quote: false });
    assert.equal(prefs.durationS, 60);
    assert.equal(prefs.families.heroes, false);
    assert.equal(prefs.families.puzzles, true);
    assert.equal(prefs.quote, false);
    assert.equal(normalizeWallpaperPrefs({ durationS: 120 }).durationS, 120);

    const deck = ['stu_spotlight:a', 'bday:b', 'emoji_riddle', 'weather'];
    assert.deepEqual(filterDeckByFamilies(deck, { families: { heroes: false } }), ['bday:b', 'emoji_riddle', 'weather']);
    const allOff = Object.fromEntries(CARD_FAMILIES.map((f) => [f.key, false]));
    assert.deepEqual(filterDeckByFamilies(deck, { families: allOff }), deck);
    assert.equal(countDeckByFamily(deck).heroes, 2);
});

test('moon phase: a known full moon and a known new moon', () => {
    assert.equal(getMoonPhase(new Date(Date.UTC(2024, 0, 25, 18))).name, 'Full Moon');
    assert.equal(getMoonPhase(new Date(Date.UTC(2024, 1, 9, 23))).name, 'New Moon');
    const moon = getMoonPhase(new Date(Date.UTC(2024, 0, 25, 18)));
    assert.ok(moon.illumination >= 98);
    assert.match(moonPhaseSvg(0.25), /<path d="M 50 10/);
    assert.doesNotMatch(moonPhaseSvg(0), /<path/);
});

test('lesson ring on the dial', () => {
    const at = (h, m) => new Date(2026, 8, 28, h, m);
    assert.equal(getLessonDialArc('17:00', '18:00', at(12, 0)), null);
    const arc = getLessonDialArc('17:00', '18:00', at(17, 30));
    assert.equal(arc.startDeg, 150);
    assert.equal(arc.sweepDeg, 30);
    assert.equal(arc.minutesLeft, 30);
    assert.ok(Math.abs(arc.elapsedDeg - 15) < 0.01);
    const before = getLessonDialArc('17:00', '18:00', at(16, 45));
    assert.equal(before.started, false);
    assert.equal(before.elapsedDeg, 0);
    assert.equal(getLessonDialArc('bad', '18:00', at(17, 30)), null);
    assert.match(describeArc(100, 100, 93, 0, 90), /^M 100 7 A 93 93 0 0 1 193 100$/);
});

test('sun progress, seasons and daily picks', () => {
    assert.equal(getSunProgress(150, 100, 200), 0.5);
    assert.equal(getSeasonInfo(new Date(2026, 8, 28)).key, 'autumn');
    assert.equal(getSeasonInfo(new Date(2027, 0, 2)).key, 'winter');
    assert.equal(getSeasonInfo(new Date(2026, 5, 21)).dayOf, 1);
    const list = ['a', 'b', 'c'];
    assert.equal(pickForDay(list, new Date(2026, 8, 28, 9)), pickForDay(list, new Date(2026, 8, 28, 17)));
});

test('Sky Card frame carries its scene, seal, family label, body and life bar', () => {
    const html = buildSkyCardInner({ family: 'puzzles', title: 'Riddle', bodyHtml: '<p>Q?</p>', scene: '<i class="s"></i>', seal: '<img alt="">', hint: 'Think first…' });
    assert.match(html, /sky-card__scene"><i class="s">/);
    assert.match(html, /sky-card__seal/);
    assert.match(html, /Puzzle Nook/);
    assert.match(html, /<h4 class="sky-card__title">Riddle<\/h4>/);
    assert.match(html, /data-sky-life/);
    assert.match(html, /Think first…/);
});
});

describe('Wallpaper layout', () => {
const hub = { left: 610, right: 1310, top: 180, bottom: 900 };
const viewport = { width: 1920, height: 1080 };

function placedRect(placement, card) {
    return {
        left: placement.left,
        top: placement.top,
        right: placement.left + card.width * placement.scale,
        bottom: placement.top + card.height * placement.scale
    };
}

test('cards never overlap the clock hub on a wide projector', () => {
    const card = { width: 400, height: 420 };
    for (let i = 0; i < 50; i++) {
        const placement = chooseCardPlacement({ viewport, hub, cardSize: card, topReserve: 100, bottomLimit: 1000 });
        const rect = placedRect(placement, card);
        assert.equal(rectsOverlap(rect, hub), false, `run ${i} overlapped (${placement.region})`);
        assert.ok(rect.left >= 0 && rect.right <= viewport.width, 'stays on screen horizontally');
        assert.ok(rect.top >= 100 && rect.bottom <= 1000, 'stays clear of controls and quote dock');
    }
});

test('on a small projector the card shrinks instead of covering the hub or leaving the screen', () => {
    const smallViewport = { width: 1366, height: 768 };
    const smallHub = { left: 358, right: 1008, top: 60, bottom: 700 };
    const card = { width: 400, height: 460 };
    const placement = chooseCardPlacement({ viewport: smallViewport, hub: smallHub, cardSize: card, topReserve: 90, bottomLimit: 720 });
    assert.ok(placement.scale < 1);
    const rect = placedRect(placement, card);
    assert.equal(rectsOverlap(rect, smallHub), false);
    assert.ok(rect.left >= 0 && rect.right <= smallViewport.width);
});

test('free regions respect the reserved top strip and bottom dock', () => {
    const regions = computeFreeRegions(viewport, hub, { topReserve: 120, bottomLimit: 1000, margin: 24 });
    const left = regions.find((region) => region.name === 'left');
    assert.equal(left.top, 144);
    assert.equal(left.bottom, 976);
    assert.ok(regions.every((region) => region.right > region.left && region.bottom > region.top));
});

test('the previous region is avoided when another full-size spot exists', () => {
    const card = { width: 300, height: 300 };
    for (let i = 0; i < 20; i++) {
        const placement = chooseCardPlacement({ viewport, hub, cardSize: card, avoidRegion: 'left' });
        assert.notEqual(placement.region, 'left');
    }
});

test('returns null without a measurable card', () => {
    assert.equal(chooseCardPlacement({ viewport, hub, cardSize: { width: 0, height: 0 } }), null);
});

test('a card refitted after a resize keeps its region and its spot inside it', () => {
    const card = { width: 300, height: 300 };
    const first = chooseCardPlacement({ viewport, hub, cardSize: card, random: () => 0.9 });
    for (let i = 0; i < 20; i++) {
        const again = chooseCardPlacement({ viewport, hub, cardSize: card, avoidRegion: first.region, keepRegion: first.region, spot: first.spot });
        assert.equal(again.region, first.region);
        assert.equal(again.left, first.left);
        assert.equal(again.top, first.top);
    }
});
});

describe('Wallpaper portal', () => {
// Normalise line endings: a Windows checkout (core.autocrlf) turns \n into \r\n, and the
// multi-line source checks below are written with \n.
const readSource = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const portal = readSource('../ui/wallpaperPortal.js');
const wallpaper = readSource('../ui/wallpaper.js');

const closeBody = portal.slice(portal.indexOf('export async function playPortalClose'));

test('the app sleeps behind the wall and is awake again before the way back measures Home', () => {
    assert.match(readFileSync(new URL('../styles/projector.css', import.meta.url), 'utf8'), /body\.projector-resting #app-screen \{ content-visibility: hidden; \}/);
    // Once in the reduced-motion path, once in the flight, and always before Home is measured.
    assert.equal(closeBody.match(/onWake\?\.\(\);/g).length, 2);
    assert.ok(closeBody.lastIndexOf('onWake?.();') < closeBody.indexOf('buildStage('));
    // Whatever goes wrong on the way back, the app never stays asleep.
    assert.match(wallpaper, /\.catch\(\(\) => \{\s*portalBusy = false;\s*wakeApp\(\);/);
});

test('toggle ignores presses while the portal is animating', () => {
    assert.match(wallpaper, /if \(portalBusy\) return;/);
});
});

describe('Wallpaper stage', () => {
test('the wall countdown rounds up and reads like a clock', () => {
    assert.equal(formatWallTimer(60000), '1:00');
    assert.equal(formatWallTimer(59001), '1:00');
    assert.equal(formatWallTimer(45000), '0:45');
    assert.equal(formatWallTimer(0), '0:00');
    assert.equal(formatWallTimer(-500), '0:00');
    assert.equal(formatWallTimer(80 * 60000), '1:20:00');
    assert.equal(formatWallTimer((2 * 24 + 3) * 3600000 + 10 * 60000), '2d 03:10');
});

test('every hourglass starts calm and only hurries near its end', () => {
    for (const minutes of HOURGLASS_MINUTES) {
        const total = minutes * 60000;
        assert.equal(hourglassTone(total, total), 'calm');
        assert.equal(hourglassTone(total / 3, total), 'warning');
        assert.equal(hourglassTone(9000, total), 'critical');
    }
    assert.equal(hourglassTone(31000, 15 * 60000), 'warning');
});

test('the clock card says the time as people do', () => {
    assert.equal(timeInWords(17, 15), 'It’s quarter past five');
    assert.equal(timeInWords(10, 30), 'It’s half past ten');
    assert.equal(timeInWords(17, 49), 'It’s nearly ten to six');
    assert.equal(timeInWords(17, 51), 'It’s just after ten to six');
    assert.equal(timeInWords(11, 58), 'It’s nearly twelve o’clock');
    assert.equal(timeInWords(23, 45), 'It’s quarter to twelve');
    assert.equal(timeInWords(0, 0), 'It’s twelve o’clock');
    for (let m = 0; m < 1440; m++) assert.doesNotMatch(timeInWords(Math.floor(m / 60), m % 60), /undefined|NaN/);
});

const hasPicture = (name) => existsSync(new URL(`../assets/pages/${name}.webp`, import.meta.url));

test('every card is set in a painted place among sculpted things that exist', () => {
    assert.deepEqual(Object.keys(FAMILY_THING).sort(), [...FAMILY_KEYS].sort());
    for (const thing of Object.values(FAMILY_THING)) assert.ok(hasPicture(thing), thing);
    for (const [type, { place, things }] of Object.entries(CARD_STAGES)) {
        assert.ok(hasPicture(`at-${place}`), `${type}: at-${place}`);
        for (const thing of things) assert.ok(hasPicture(thing), `${type}: ${thing}`);
    }
    for (const type of listKnownCardTypes()) {
        for (let month = 0; month < 12; month += 1) {
            const stage = stageFor({ id: type, family: getCardFamilyKey(type), html: '<p>A cat</p>', sigil: '⭐' }, { month, night: month % 2 === 0 });
            assert.ok(stage.things.length, `${type} has nothing on its stage`);
            const html = stageHtml(stage, { src: (name) => (hasPicture(name) ? `${name}.webp` : '') });
            assert.doesNotMatch(html, /NaN|undefined|\[object|src=""/, type);
        }
    }
});

test('heroes stand inside the stage, whether one or eight', () => {
    for (let n = 1; n <= 8; n += 1) {
        const cast = Array.from({ length: n }, (_, i) => ({ id: `s${i}` }));
        const html = stageHtml(stageFor({ id: 'hero_line_up', family: 'heroes', html: '', cast }), { src: (name) => name });
        assert.equal((html.match(/data-cast=/g) || []).length, n);
        assert.ok(layStage(stageFor({ id: 'hero_line_up', family: 'heroes', html: '', cast })));
    }
});

test('a riddle never shows its answer on the stage', () => {
    const stage = stageFor({ id: 'ai_riddle', family: 'puzzles', html: '<p>What has hands but no arms?</p><div class="wallpaper-card-answer-blur"><p>An elephant</p></div>' });
    assert.ok(!stage.things.includes('elephant'));
});

test('emoji in the words become things, tags and attributes stay as they are', () => {
    assert.equal(thingOfGlyph('⭐'), 'star');
    assert.equal(sculptText('<p title="⭐">⭐ and 🦄</p>', (glyph, thing) => (thing ? `[${thing}]` : '')), '<p title="⭐">[star] and 🦄</p>');
});

test('the Director knows the moment of the lesson', () => {
    const cls = { timeStart: '17:00', timeEnd: '18:30' };
    const at = (h, m) => lessonPhase(cls, new Date(2026, 10, 18, h, m));
    assert.deepEqual([at(16, 50), at(17, 5), at(17, 40), at(18, 20), at(18, 30)], ['before', 'opening', 'main', 'winddown', 'after']);
    assert.equal(lessonPhase(null), 'free');
});

test('no card is lost, none comes back too soon, and a family does not follow itself', () => {
    const types = listKnownCardTypes();
    const now = Date.now();
    const history = [];
    let twice = 0;
    for (let i = 0; i < 300; i += 1) {
        const order = orderDeck(types, { history, now: now + i * 60000, phase: 'main', familyOf: getCardFamilyKey });
        assert.equal(order.length, new Set(types).size);
        const past = history.findLast((h) => h.id === order[0]);
        if (past) assert.ok(now + i * 60000 - past.time >= restOf(order[0]), order[0]);
        if (history.length && getCardFamilyKey(history.at(-1).id) === getCardFamilyKey(order[0])) twice += 1;
        history.push({ id: order[0], time: now + i * 60000 });
    }
    assert.ok(twice < 30, `${twice} times the same family in a row`);
});

test('the wonder on Home can go to the wall, the very same one', async () => {
    const dealt = new Set([...WONDER_CARD_TYPES, ...Object.keys(WONDER_FOR_AI_CARD)]);
    for (const league of ['Pre-Junior', 'Junior B', 'B', 'D']) {
        for (let turn = 0; turn < 12; turn += 1) {
            const wonder = wonderOf(library, { league, classId: 'a', date: new Date(), turn });
            const [type, id] = wonder.wall.split(':');
            assert.ok(dealt.has(type), wonder.wall);
            const card = await hydrateWonderCard(type, league, id);
            const plain = (text) => String(text).replace(/[“”]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
            assert.ok(card.html.replace(/[“”]/g, '').includes(plain(wonder.say)), `${wonder.wall}: ${wonder.say}`);
        }
    }
    queueProjectorCard('ai_joke:x', null);
    assert.equal(takeProjectorCard('any-class').type, 'ai_joke:x');
    queueProjectorCard('class_teams_today', 'a');
    assert.equal(takeProjectorCard('b'), null);
    assert.equal(takeProjectorCard('a').type, 'class_teams_today');
});

test('every country the cards speak of has a drawn flag', () => {
    for (const { flag } of [...COUNTRIES, ...WORLD_CITIES]) {
        assert.match(flagHtml(flag), /^<svg/, flag);
        assert.doesNotMatch(flagHtml(flag), /NaN|undefined/);
    }
    assert.equal(flagHtml('🏴'), '🏴');
});

test('the drawings are whole pictures with no broken numbers', () => {
    for (const html of [scene.TOWER_TOP, scene.HOURGLASS, scene.gearSvg(12), ...WALL_ICONS.map(wallIcon)]) {
        assert.doesNotMatch(html, /NaN|undefined|\[object/);
        assert.equal((html.match(/<svg/g) || []).length, (html.match(/<\/svg>/g) || []).length);
    }
});
});
