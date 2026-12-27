import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { evaluatePortal } from '../features/questRanksCore.mjs';
import { PLACE_IDS, dressPlace, placeSpot } from '../features/questWorld/land/placePlan.mjs';
import { FOLK_SPOTS, gateSteps, gateStory, keepersOf, placeInfo, rankRoad, runeStory, standing } from '../features/questWorld/places/placeCore.mjs';
import { folkHtml, keepersHtml, placeNavHtml, placeSheetHtml, placeSignHtml, postcardHtml } from '../features/questWorld/places/placeView.mjs';
import { MILESTONES, cardPlace } from '../features/questWorld/travel/travelMilestones.mjs';
import { describeWaySpot, nearestOnLine } from '../features/questWorld/mapJourney.mjs';
import { pinHtml, pinModel } from '../features/questWorld/travel/travelPin.js';
import { medalCrown, medalSeal, medalSrc } from '../features/questArt/classMedal.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
/** What is read or heard: no drawings, no addresses. */
const spoken = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/aria-label="([^"]*)"/g, '>$1<').replace(/<[^>]*>/g, ' ');
const status = (level, each = 26, focus = 90, completed = false) => evaluatePortal({ level, goal: 300, heroStars: Array(12).fill(each), virtueStars: { teamwork: 90, creativity: 90, respect: 90, focus }, completed });
const party = (id, reach, more = {}) => ({ id, name: `Class ${id}`, logo: '🐝', mine: false, cloth: 1, level: 4, goal: 300, stars: reach * 3, reach, at: Math.min(99.99, reach), portal: status(4, 26, 1), heroes: [], came: {}, ...more });
const inside = (id, day) => party(id, 104, { at: 104, up: true, level: 5, portal: status(4, 26, 90, true), completedAt: new Date(2026, 9, day, 12).getTime() });
const sealed = party('Bees', 105, { mine: true, sealed: true, owned: true });
const league = [sealed, inside('Cats', 9), inside('Dogs', 6), party('Owls', 40), party('Ants', 5, { level: 1, portal: status(1, 1) })];

test('every milestone has its painted place and its own things to tell', () => {
    assert.deepEqual([...PLACE_IDS].sort(), MILESTONES.map((m) => m.id).sort());
    const plans = MILESTONES.map((m) => m.id); plans.forEach((id) => assert.equal(typeof dressPlace, 'function', id));
    MILESTONES.forEach((m) => { const info = placeInfo(m.id, league); const html = placeSheetHtml(info, league, { monthKey: '2026-10' }) + placeSignHtml(info) + placeNavHtml(info) + postcardHtml(info); assert.doesNotMatch(html, /undefined|NaN|null/, m.id); assert.match(html, /data-place-close/); });
});

test('the runes window is split: ranks at the start, a rune in each realm, the gate at the Portal, the Keepers in the sky', () => {
    const sheet = (id) => spoken(placeSheetHtml(placeInfo(id, league), league, { monthKey: '2026-10', keepers: keepersOf(league, [{ classId: 'Owls', monthKey: '2026-09' }], ['2026-09', '2026-10'], '2026-10') }));
    assert.match(sheet('bronze'), /ranks of the road/); assert.match(sheet('silver'), /Four Virtues/); assert.match(sheet('gold'), /Rune of Lanterns/); assert.match(sheet('crystal'), /Our Own Light/);
    assert.match(sheet('portal'), /Portal Guardian/); assert.match(sheet('portal'), /Stepped through this month/); assert.match(sheet('moonstep'), /Portal Keepers/); assert.match(sheet('moonstep'), /Sep/);
    assert.doesNotMatch(sheet('silver'), /Lanterns|Guardian/);
});

test('a class with a full goal and a sleeping rune stands at the gate, not one star before it', () => {
    assert.deepEqual(placeInfo('portal', league).here.map((p) => p.id), ['Bees']); assert.ok(!placeInfo('crystal', league).here.some((p) => p.id === 'Bees')); assert.ok(placeInfo('crystal', league).passed.some((p) => p.id === 'Bees'));
    const words = spoken(placeSheetHtml(placeInfo('moonstep', league), league)); assert.match(words, /1 rune still asleep/); assert.doesNotMatch(words, /Class Bees\s+1 star to go/);
});

test('a rune is lit, asleep or not asked yet', () => {
    assert.equal(runeStory('silver', league).lit, false); assert.equal(runeStory('gold', league).lit, true); const own = runeStory('crystal', league); assert.equal(own.asked, false); assert.equal(own.from, 5);
    assert.ok(runeStory('silver', league).others.find((p) => p.id === 'Cats').lit, 'whoever stepped through left no rune asleep'); assert.equal(runeStory('bronze', league), null);
});

test('the gate keeps the order of the days, and only the owner can call the Guardian', () => {
    const gate = gateStory(league, '2026-10'); assert.deepEqual(gate.through.map((p) => p.id), ['Dogs', 'Cats']); assert.equal(gate.open, false); assert.equal(gate.canFace, false);
    const ready = party('Bees', 105, { mine: true, sealed: true, owned: true, portal: status(4) }); assert.equal(gateStory([ready], '2026-10').canFace, true); assert.equal(gateStory([{ ...ready, owned: false }], '2026-10').canFace, false);
    assert.match(placeSheetHtml(placeInfo('portal', [ready]), [ready], { monthKey: '2026-10' }), /data-face-guardian="Bees"/);
});

test('the gate says what to do, and how far the class is with it', () => {
    const steps = gateStory(league, '2026-10').steps; assert.deepEqual(steps.map((s) => s.id), ['stars', 'virtues', 'lanterns', 'guardian']); assert.deepEqual(steps.map((s) => s.lit), [true, false, true, false]);
    assert.match(steps[1].now, /^Still needed: Focus \d+$/); const words = spoken(placeSheetHtml(placeInfo('portal', league), league, { monthKey: '2026-10' }));
    assert.match(words, /How to open the Portal/); assert.match(words, /2 of 4 done/); assert.match(words, /See it at Silver Peaks/);
    const five = gateSteps(party('E', 50, { mine: true, level: 5, portal: status(5) })); assert.equal(five.at(-1).id, 'guardian', 'the Guardian is always last');
    const all = spoken(placeSheetHtml(placeInfo('portal', [party('Owls', 40)]), [party('Owls', 40)], { monthKey: '2026-10' })); assert.match(all, /Level 2\+/); assert.match(all, /Level 5\+/); assert.doesNotMatch(all, /To do|undefined/);
});

test('each class wears one rank, and yours is the marked one', () => {
    const road = rankRoad(league); assert.equal(road.length, 7); assert.equal(road.flatMap((r) => r.classes).length, league.length); assert.deepEqual(road.filter((r) => r.current).map((r) => r.level), [4]);
});

test('the youngest league hears no counts, no ranks and no order', () => {
    MILESTONES.forEach((m) => {
        const info = placeInfo(m.id, league); const all = placeSheetHtml(info, league, { quiet: true, monthKey: '2026-10', keepers: keepersOf(league, [], ['2026-10'], '2026-10') }) + placeSignHtml(info, true) + postcardHtml(info, true) + standing(info.here).map((s) => folkHtml(s, info, true)).join('');
        const words = spoken(all).replace(/\d+ Oct/g, ''); assert.doesNotMatch(words, /\d|Level|Starseekers|Wayfinders/, `${m.id}: ${words.match(/.{0,40}(\d|Level|Starseekers|Wayfinders).{0,30}/)?.[0]}`);
    });
});

test('names are escaped wherever they stand', () => {
    const wild = [party('<i>', 45, { name: '<b>x</b>', mine: true, heroes: [{ id: 'h', name: '<u>y', hero: {} }] })];
    MILESTONES.forEach((m) => { const info = placeInfo(m.id, wild); assert.doesNotMatch(placeSheetHtml(info, wild) + postcardHtml(info) + standing(info.here).map((s) => folkHtml(s, info)).join('') + keepersHtml(keepersOf(wild, [], ['2026-10'], '2026-10')), /<b>x|<u>y/); });
});

test('the classes stand in the picture, yours nearest, and never more than there is room for', () => {
    FOLK_SPOTS.forEach(([x, z]) => { const s = placeSpot(x, 0, z); assert.ok(s.x > 100 && s.x < 1500 && s.y > 400 && s.y < 860, `${x},${z}: ${s.x},${s.y}`); });
    const many = standing(Array.from({ length: 9 }, (_, i) => party(`c${i}`, 40, { mine: i === 7 }))); assert.equal(many.length, FOLK_SPOTS.length); assert.equal(many[0].party.id, 'c7');
});

test('the card of the road tells the stretch, and speaks gently to the youngest', () => {
    const who = { name: 'Bees', logo: '🐝', at: 40 }; const ahead = pinModel(50, { realm: 'Silver Peaks', passed: false, starsLabel: '30★' }, who);
    assert.deepEqual([ahead.from, ahead.to, ahead.big], ['silver', 'gold', '30 stars to here']); assert.ok(ahead.here > ahead.walked); assert.equal(pinModel(50, { realm: '', starsLabel: '1★' }, who).big, '1 star to here');
    assert.equal(pinModel(100, { realm: 'Crystal Realm', starsLabel: '9★' }, who).to, 'portal'); assert.equal(pinModel(10, { realm: 'Bronze Meadows' }, null).big, 'Bronze Meadows');
    assert.doesNotMatch(spoken(pinHtml(pinModel(50, { realm: 'Silver Peaks', starsLabel: '30★' }, who, true))), /\d/);
});

test('beyond the Portal the card of the road tells the stretch between two landmarks of the sky', () => {
    const up = { name: 'Bees', logo: '🐝', at: 118, reach: 118, stars: 118, goal: 100, up: true }; const card = (at, who, quiet) => pinModel(at, describeWaySpot(at, who), who, quiet);
    const ahead = card(130, up); assert.deepEqual([ahead.from, ahead.to, ahead.scene, ahead.big, ahead.small], ['comet', 'crown', 'comet', '12 stars to here', 'Bees · Starward Way']);
    const own = card(120, up); assert.ok(own.on && own.here > own.walked && !own.passed); assert.equal(card(112, up).big, 'Been here!');
    const first = card(104, up); assert.deepEqual([first.from, first.to, first.scene], ['portal', 'moonstep', 'moonstep']); assert.equal(card(200, up).to, 'palace');
    // Still on the land: nothing is passed up here, not even with a full goal behind a sealed Portal.
    const below = { ...up, at: 40, reach: 40, stars: 40, up: false }; assert.deepEqual([card(110, below).big, card(110, below).small, card(110, below).on], ['70 stars to here', 'Bees · beyond the Portal', false]);
    const sealedUp = card(103, { ...up, at: 100, reach: 106, stars: 106, up: false }); assert.deepEqual([sealedUp.big, sealedUp.passed], ['Open the Portal first', false]);
    assert.equal(card(130, null).big, 'The Starward Way'); assert.doesNotMatch(spoken(pinHtml(card(130, up, true))), /\d/);
});

test('the hand finds the road between its points too', () => {
    const near = nearestOnLine([{ at: 110, x: 0, y: 0 }, { at: 111, x: 100, y: 0 }, { at: 112, x: 100, y: 80 }], 50, 6); assert.deepEqual(near, { d: 6, x: 50, y: 0, at: 110.5 });
});

test('a badge per colour, drawn once', () => {
    assert.equal(new Set([0, 1, 2, 3, 4, 5].map((c) => medalSrc(c))).size, 6); assert.equal(medalSrc(2), medalSrc(2)); [medalSrc(0), medalCrown(0), medalSeal(1)].forEach((src) => { assert.match(src, /^data:image\/svg/); assert.doesNotMatch(decodeURIComponent(src), /NaN|undefined/); });
});

test('the old window is gone, and every door leads to the places', () => {
    ['ui/modals/crystalPortal.js', 'ui/modals/realmOverview.js', 'styles/crystal_portal.css'].forEach((file) => assert.ok(!existsSync(new URL(`../${file}`, import.meta.url)), file));
    ['ui/tabs/leaderboard.js', 'features/questWays.js'].forEach((file) => assert.match(read(file), /questPlace\.js/));
    const window_ = read('ui/modals/questPlace.js'); assert.match(window_, /getLeaderboardEffectiveLeague\(\)/); assert.doesNotMatch(window_, /get\('globalSelectedLeague'\)/, 'null in the general view: the places would never open');
});

test('the places move with transform and opacity only, and rest with reduced motion', () => {
    const css = read('styles/quest_places.css'); assert.match(css, /prefers-reduced-motion/);
    for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)/g)) for (const [, prop] of body.matchAll(/[{;]\s*([\w-]+)\s*:/g)) assert.ok(['transform', 'opacity', 'translate', 'scale', 'rotate'].includes(prop), `${name} moves ${prop}`);
});

test('the postcard never slips under the header or the dock', () => {
    const room = { width: 1366, height: 520 }; const box = [296, 230];
    for (let y = 60; y < 460; y += 20) for (let x = 40; x < 1340; x += 100) { const at = cardPlace({ x, y }, 40, 30, box, room, 70, 70); assert.ok(at.y >= 82 && at.y + box[1] <= 438 && at.x >= 12 && at.x + box[0] <= 1354, `${x},${y}: ${at.x},${at.y}`); }
});

test('the Keepers of the youngest league stand by name, not by count', () => {
    const rows = keepersOf([party('Zed', 40), party('Abe', 40)], [{ classId: 'Zed', monthKey: '2026-09' }], ['2026-09'], '2026-10');
    assert.ok(keepersHtml(rows).indexOf('Zed') < keepersHtml(rows).indexOf('Abe')); assert.ok(keepersHtml(rows, true).indexOf('Abe') < keepersHtml(rows, true).indexOf('Zed'));
});
