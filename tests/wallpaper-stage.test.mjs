import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { HOURGLASS_MINUTES, formatWallTimer, hourglassTone, timeInWords } from '../ui/wallpaperTimer.mjs';
import { FAMILY_KEYS, getCardFamilyKey, listKnownCardTypes } from '../ui/wallpaperDeck.mjs';
import { CARD_STAGES, FAMILY_THING, layStage, sculptText, stageFor, stageHtml, thingOfGlyph } from '../ui/wallpaperStage.mjs';
import { lessonPhase, orderDeck, restOf } from '../ui/wallpaperDirector.mjs';
import { queueProjectorCard, takeProjectorCard } from '../ui/wallpaperQueue.mjs';
import { WALL_ICONS, wallIcon } from '../ui/wallpaperIcons.mjs';
import { wonderOf } from '../features/homeWonderCore.mjs';
import * as library from '../features/wonderLibrary/index.mjs';
import { WONDER_CARD_TYPES, WONDER_FOR_AI_CARD, hydrateWonderCard } from '../ui/wallpaperWonderCards.js';
import { flagHtml } from '../ui/wallpaperFlags.mjs';
import { COUNTRIES, WORLD_CITIES } from '../ui/wallpaperAtlas.mjs';
import * as scene from '../ui/wallpaperScene.mjs';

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

test('projector controls show one tooltip: the styled tip, never a native title as well', () => {
    const template = readFileSync(new URL('../templates/app/screens/wallpaper.js', import.meta.url), 'utf8');
    const live = readFileSync(new URL('../ui/wallpaper.js', import.meta.url), 'utf8');
    assert.doesNotMatch(template, /<button[^>]* title=/);
    assert.doesNotMatch(live, /\b(?:pin|closer)\.title\s*=/);
});
