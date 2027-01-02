import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { medalCrown, medalSeal, medalSrc } from '../features/questArt/classMedal.mjs';
import { QUEST_MAP_ZONES } from '../features/questMapZones.mjs';
import { coverClouds, growPose } from '../features/questPassageCore.mjs';
import { evaluatePortal } from '../features/questRanksCore.mjs';
import { crystalSkyHtml, crystalSkyInkSvg, skyWayHtml } from '../features/questWorld/crystalSky.mjs';
import { buildCampPlan, CAMP_REALMS, CAMP_SIZE, campLamps, campRealm, campSpot } from '../features/questWorld/land/campPlan.mjs';
import { dressPlace, PLACE_IDS, placeSpot } from '../features/questWorld/land/placePlan.mjs';
import { cloudBank, flightPose } from '../features/questWorld/mapFlightCore.mjs';
import { CAMERA_LIMITS, cameraOn, clampCamera, describeRoadSpot, describeWaySpot, footstepPlan, measureTrail, nearestOnLine, nearestOnRoad, trailPath, trailPoints } from '../features/questWorld/mapJourney.mjs';
import { assignStableMapLanes, cubicBezier, getRoutePoint } from '../features/questWorld/mapRouteCore.mjs';
import { describePlace, placeTipHtml } from '../features/questWorld/placeTips.mjs';
import { FOLK_SPOTS, gateSteps, gateStory, keepersOf, placeInfo, rankRoad, runeStory, standing } from '../features/questWorld/places/placeCore.mjs';
import { folkHtml, keepersHtml, placeNavHtml, placeSheetHtml, placeSignHtml, postcardHtml } from '../features/questWorld/places/placeView.mjs';
import { placeParties, REALM_VIEWS, realmCamera } from '../features/questWorld/realmWindowCore.mjs';
import { BEYOND_FROM, BEYOND_MAX, beyondLanes, beyondLitShare, beyondMarkFor, beyondPoint, beyondShare, beyondStones, isBeyond, nextBeyondMark, WAY_POINTS } from '../features/questWorld/starwardWay.mjs';
import { campPageHtml } from '../features/questWorld/travel/campPage.mjs';
import { CLASS_WAYS, createCampPlay, seatsFor } from '../features/questWorld/travel/campPlay.mjs';
import { ACTS, poseCamp } from '../features/questWorld/travel/campPose.mjs';
import { poseHero } from '../features/questWorld/travel/heroPose.mjs';
import { BOUNDS, DISTANCES, flight, keepInside, LAND_PLACE, lens, onScreen, PAINTED, reliefFrom, SKY_PLACE, wholeView, wholeZoom } from '../features/questWorld/travel/travelCamera.mjs';
import { cardPlace, milestoneInfo, milestoneLine, MILESTONES, milestoneWhere } from '../features/questWorld/travel/travelMilestones.mjs';
import { pinHtml, pinModel } from '../features/questWorld/travel/travelPin.js';
import { placeSigns, roadUnder } from '../features/questWorld/travel/travelSigns.mjs';
import { catmullRomBeziers, furthestRealm, landGrade, LANTERN_STOPS, lanternPositions, litLanternCount, pointAtProgress, PORTAL, REALM_BREAKS, REALM_LANDMARKS, REALM_PLACES, realmStates, resolveSceneTier, ROUTE_POINTS, routeSegments, SAFE_MARGIN, SCENE_TIERS, scenePlan, WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';
import { describeQuestRaceGaps, describeQuestRaceLine, QUEST_ROAD_STOPS } from '../features/teamQuestRace.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Map flight', () => {
test('the first pose of the flight lies exactly over the map it leaves', () => {
    const from = { left: 205, top: 211, width: 956, height: 538 };
    const to = { left: 52, top: 29, width: 1262, height: 710 };
    const { x, y, scale } = flightPose(from, to);
    const middle = [to.left + to.width / 2 + x, to.top + to.height / 2 + y];
    assert.ok(Math.abs(middle[0] - (to.width * scale) / 2 - from.left) < 0.01);
    assert.ok(Math.abs(middle[1] - (from.top + from.height / 2)) < 0.01);
});

test('every cloud has left the window when it is over, half to each side', () => {
    for (const view of [{ width: 1366, height: 768 }, { width: 2560, height: 1080 }, { width: 1024, height: 768 }]) {
        for (const lite of [false, true]) {
            const bank = cloudBank(view, { lite });
            assert.equal(bank.filter((c) => c.toX < 0).length, bank.length / 2);
            bank.forEach((c) => {
                const middle = c.x + c.toX;
                const half = (c.width * c.big) / 2;
                assert.ok(middle + half <= 0 || middle - half >= view.width, `${c.picture} at ${view.width}`);
            });
        }
    }
});
});

describe('Map route', () => {
test('cubicBezier keeps the ends fixed and matches a linear curve', () => {
    const ease = cubicBezier(0.3, 0.02, 0.16, 1);
    assert.ok(Math.abs(ease(0)) < 1e-6);
    assert.ok(Math.abs(ease(1) - 1) < 1e-6);
    assert.ok(ease(0.5) > 0.5, 'an ease-out curve is ahead at the halfway point');
    const linear = cubicBezier(0, 0, 1, 1);
    for (const t of [0.1, 0.25, 0.5, 0.9]) assert.ok(Math.abs(linear(t) - t) < 1e-4);
});

test('parties close on the road get side-by-side lanes that stay put', () => {
    const items = [
        { tokenKey: 'c', pct: 41 },
        { tokenKey: 'a', pct: 40 },
        { tokenKey: 'b', pct: 42 },
        { tokenKey: 'z', pct: 80 },
    ];
    assignStableMapLanes(items);
    const lane = Object.fromEntries(items.map((i) => [i.tokenKey, i.lane]));
    assert.deepEqual(lane, { a: 0, b: -1, c: 1, z: 0 });

    // the same parties a little further on keep the same lanes
    const later = items.map((i) => ({ tokenKey: i.tokenKey, pct: i.pct + 2 }));
    assignStableMapLanes(later);
    assert.deepEqual(Object.fromEntries(later.map((i) => [i.tokenKey, i.lane])), lane);
});

test('getRoutePoint walks a straight segment and gives its normal', () => {
    // a horizontal road 100 units long from (0, 50) to (100, 50)
    const path = { getPointAtLength: (len) => ({ x: len, y: 50 }) };
    const segments = [
        { minProgress: 0, maxProgress: 50, totalLength: 100, path },
        { minProgress: 50, maxProgress: 100, totalLength: 100, path: { getPointAtLength: (len) => ({ x: 100, y: 50 + len }) } },
    ];
    const quarter = getRoutePoint(segments, 25);
    assert.equal(quarter.x, 50);
    assert.equal(quarter.y, 50);
    assert.ok(Math.abs(quarter.normalX - 0) < 1e-9 && Math.abs(quarter.normalY - 1) < 1e-9);
    // out-of-range progress is clamped onto the road
    assert.deepEqual(getRoutePoint(segments, -10).x, 0);
    const end = getRoutePoint(segments, 140);
    assert.equal(end.x, 100);
    assert.equal(end.y, 150);
});
});

describe('Quest map journey', () => {
test('a trail follows the road from one share of the journey to another', () => {
    const points = trailPoints(10, 30);
    assert.ok(points.length > 20);
    const start = pointAtProgress(10);
    const end = pointAtProgress(30);
    assert.ok(Math.hypot(points[0].x - start.x, points[0].y - start.y) < 0.01);
    assert.ok(Math.hypot(points.at(-1).x - end.x, points.at(-1).y - end.y) < 0.01);
    assert.deepEqual(trailPoints(30, 10), [], 'no trail backwards');
    const d = trailPath(0, 50);
    assert.match(d, /^M[\d.]+ [\d.]+ L/);
    assert.doesNotMatch(d, /NaN|undefined/);
    assert.equal(trailPath(40, 40), '');
});

test('trail lengths grow along the road and shares run from 0 to 1', () => {
    const { total, shares } = measureTrail(trailPoints(0, 100, 1));
    assert.ok(total > 1500, `the road is ${Math.round(total)} long`);
    assert.equal(shares[0], 0);
    assert.equal(shares.at(-1), 1);
    shares.slice(1).forEach((share, i) => assert.ok(share >= shares[i]));
});

test('the nearest spot on the road is found from a point beside it', () => {
    [5, 27, 48, 66, 83, 97].forEach((progress) => {
        const point = pointAtProgress(progress);
        const near = nearestOnRoad(point.x + point.normalX * 8, point.y + point.normalY * 8);
        assert.ok(Math.abs(near.progress - progress) <= 1, `${progress}% found as ${near.progress}%`);
        assert.ok(near.distance < 10);
    });
    assert.ok(nearestOnRoad(1590, 890).distance > 40, 'a far corner is not on the road');
});

test('a spot on the road says its realm and how far a party is from it', () => {
    const party = { name: 'Junior B', progress: 34, stars: 48, goal: 140 };
    const ahead = describeRoadSpot(73, party);
    assert.equal(ahead.realm, 'Golden Citadel');
    assert.equal(ahead.passed, false);
    assert.equal(ahead.starsAway, Math.ceil(140 * 0.73 - 48));
    assert.equal(ahead.starsLabel, `${ahead.starsAway}★`);
    const behind = describeRoadSpot(20, party);
    assert.equal(behind.passed, true);
    assert.equal(behind.realm, 'Bronze Meadows');
    const bare = describeRoadSpot(90);
    assert.equal(bare.percent, 90);
    assert.equal(bare.party, undefined);
    assert.ok(describeRoadSpot(34.5, party).starsAway >= 1, 'a spot just ahead is at least a star away');
    assert.equal(describeRoadSpot(99.75).percent, 99, 'the road just below the Portal never reads 100%');
    assert.equal(describeRoadSpot(100).percent, 100);
});

test('footsteps fall along the walk, alternate feet and stay in order', () => {
    const steps = footstepPlan(10, 40);
    assert.ok(steps.length >= 8 && steps.length <= 26);
    steps.forEach((step, i) => {
        assert.ok(Number.isFinite(step.x) && Number.isFinite(step.y) && Number.isFinite(step.angle));
        if (i) {
            assert.ok(step.share > steps[i - 1].share);
            assert.notEqual(step.side, steps[i - 1].side);
        }
    });
    assert.deepEqual(footstepPlan(40, 40.5), []);
    assert.ok(footstepPlan(0, 100).length <= 26, 'a long walk is capped');
});

test('the camera never shows past the edge of the world', () => {
    const w = 1200;
    const h = 675;
    assert.deepEqual(clampCamera({ x: 50, y: 50, zoom: 2 }, w, h), { zoom: 2, x: 0, y: 0 });
    assert.deepEqual(clampCamera({ x: -5000, y: -5000, zoom: 2 }, w, h), { zoom: 2, x: -1200, y: -675 });
    assert.equal(clampCamera({ zoom: 9 }, w, h).zoom, CAMERA_LIMITS.max);
    assert.equal(clampCamera({ zoom: 0.2 }, w, h).zoom, 1);
});

test('the camera can centre a place, as far as the edges allow', () => {
    const w = 1600;
    const h = 900;
    const camera = cameraOn(800, 450, 2, w, h);
    assert.deepEqual([800 * camera.zoom + camera.x, 450 * camera.zoom + camera.y], [800, 450]);
    const corner = cameraOn(0, 0, 2, w, h);
    assert.deepEqual({ x: corner.x, y: corner.y }, { x: 0, y: 0 }, 'a corner stays a corner');
});

test('the road is tinted by realm, blending where two realms meet', async () => {
    const { realmAt, realmRoadPieces, REALM_HUES } = await import('../features/questWorld/mapJourney.mjs');
    assert.equal(realmAt(10), 'bronze');
    assert.equal(realmAt(30), 'silver');
    assert.equal(realmAt(72), 'gold');
    assert.equal(realmAt(99), 'crystal');
    const pieces = realmRoadPieces();
    assert.equal(pieces[0].from, 0);
    assert.equal(pieces[pieces.length - 1].to, 100);
    for (let i = 1; i < pieces.length; i += 1) assert.ok(Math.abs(pieces[i].from - pieces[i - 1].to) < 1e-6, 'pieces join without gaps');
    const middle = (realm) => pieces.find((piece) => piece.realm === realm && piece.to - piece.from > 5);
    assert.equal(middle('silver').light, `rgb(${REALM_HUES.silver.light.join(', ')})`);
    assert.equal(middle('crystal').ink, `rgb(${REALM_HUES.crystal.ink.join(', ')})`);
});
});

describe('Quest passage', () => {
const box = (left, top, width, height) => ({ left, top, width, height });

test('the picture grows until the same thing lies in the same place', () => {
    const view = box(200, 20, 500, 300);
    const from = box(150, -10, 640, 360);
    const to = box(-300, -80, 1920, 1080);
    const pose = growPose(view, from, to);
    assert.equal(pose.scale, 3);
    // A point of the picture moves to left + x + (point - left) × scale.
    assert.equal(view.left + pose.x + (from.left - view.left) * pose.scale, to.left);
    assert.equal(view.top + pose.y + (from.top - view.top) * pose.scale, to.top);
    assert.equal(growPose(view, box(0, 0, 0, 0), to), null);
});

test('every cloud leaves the screen on its own side', () => {
    for (const [width, height] of [[1366, 768], [1920, 1080], [390, 844]]) {
        assert.equal(coverClouds({ width, height }, { lite: true }).length, 4);
        for (const c of coverClouds({ width, height })) {
            const x = c.x + c.awayX; const y = c.y + c.awayY; const half = c.width / 2;
            const tall = c.width * 0.45;
            assert.ok(x + half <= 0 || x - half >= width || y + tall <= 0 || y - tall >= height, `${width}×${height} ${c.picture} at ${x},${y}`);
        }
    }
});
});

describe('Quest places', () => {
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

test('the postcard never slips under the header or the dock', () => {
    const room = { width: 1366, height: 520 }; const box = [296, 230];
    for (let y = 60; y < 460; y += 20) for (let x = 40; x < 1340; x += 100) { const at = cardPlace({ x, y }, 40, 30, box, room, 70, 70); assert.ok(at.y >= 82 && at.y + box[1] <= 438 && at.x >= 12 && at.x + box[0] <= 1354, `${x},${y}: ${at.x},${at.y}`); }
});

test('the Keepers of the youngest league stand by name, not by count', () => {
    const rows = keepersOf([party('Zed', 40), party('Abe', 40)], [{ classId: 'Zed', monthKey: '2026-09' }], ['2026-09'], '2026-10');
    assert.ok(keepersHtml(rows).indexOf('Zed') < keepersHtml(rows).indexOf('Abe')); assert.ok(keepersHtml(rows, true).indexOf('Abe') < keepersHtml(rows, true).indexOf('Zed'));
});
});

describe('Quest signs', () => {
/** The whole view, laid flat: the world in the middle of a window. */
const scene = (place, width, height, zoom, classes = []) => {
    const to = (p) => ({ x: width / 2 + (p.x - 800) * zoom, y: height / 2 + (p.y - 450) * zoom });
    const marks = MILESTONES.filter((m) => m.place === place).map((m) => ({ id: m.id, ...to(m), rx: m.rx * zoom, ry: m.ry * zoom, w: 190, h: 44 }));
    const road = Array.from({ length: 201 }, (_, i) => { const p = to(place === 'sky' ? beyondPoint(BEYOND_FROM + ((200 - BEYOND_FROM) * i) / 200) : pointAtProgress(i / 2)); return [p.x, p.y]; });
    const taken = classes.map((at) => { const p = to(pointAtProgress(at)); return { x: p.x - 45, y: p.y - 55, w: 90, h: 95 }; });
    return { marks, road, taken, room: { left: 10, right: width - 10, top: 60, bottom: height - 60 } };
};
const boxes = (s, signs) => s.marks.map((m) => { const [dx, dy] = signs[m.id]; return { id: m.id, x: m.x + dx - m.w / 2, y: m.y + dy - m.h / 2, w: m.w, h: m.h }; });

test('no sign hangs over the road, over another sign or outside the picture', () => {
    for (const place of ['land', 'sky']) for (const [w, h, zoom] of [[1366, 700, 0.72], [1920, 1000, 1.05], [1366, 560, 0.58]]) {
        const s = scene(place, w, h, zoom, place === 'land' ? [9, 26, 48, 68, 80] : []); const hung = boxes(s, placeSigns(s));
        hung.forEach((b, i) => {
            assert.equal(roadUnder(b, s.road, 0), 0, `${b.id} at ${w}x${h} lies on the road`);
            assert.ok(b.x >= 8 && b.y >= 58 && b.x + b.w <= w - 8 && b.y + b.h <= h - 58, `${b.id} at ${w}x${h} leaves the picture`);
            hung.slice(i + 1).forEach((o) => assert.ok(b.x >= o.x + o.w || o.x >= b.x + b.w || b.y >= o.y + o.h || o.y >= b.y + b.h, `${b.id} on ${o.id}`));
        });
    }
});

test('a sign stays where it is while its place is as good', () => {
    const s = scene('land', 1366, 700, 0.72, [40]); const first = placeSigns(s); s.marks.forEach((m) => { m.x += 1; });
    assert.deepEqual(placeSigns({ ...s, held: first }), first);
});

test('the Portal has its sign above it, the Crystal Realm right of the stair, the Citadel by its castle', () => {
    for (const [w, h, zoom] of [[1366, 700, 0.72], [1920, 1000, 1.05], [1366, 560, 0.58]]) {
        const s = scene('land', w, h, zoom, [48, 68, 80]); s.room.top = 4; const b = Object.fromEntries(boxes(s, placeSigns(s)).map((o) => [o.id, o])); const at = Object.fromEntries(s.marks.map((m) => [m.id, m]));
        assert.ok(b.portal.y + b.portal.h / 2 < at.portal.y - at.portal.ry * 0.4, 'above the Portal');
        const stair = s.road.slice(171).filter(([, y]) => y > b.crystal.y && y < b.crystal.y + b.crystal.h).map(([x]) => x); assert.ok(b.crystal.x > Math.max(0, ...stair), 'right of the stair');
        assert.ok(b.silver.x + b.silver.w <= at.silver.x - at.silver.rx * 0.55, 'left of the castle of the peaks');
        assert.ok(Math.abs(b.gold.x + b.gold.w / 2 - at.gold.x) < at.gold.rx, 'by the castle');
    }
});

test('with a class standing in the Portal its sign steps aside, still higher than the Crystal Realm’s', () => {
    const s = scene('land', 1366, 560, 0.5, [100, 80]); s.room.top = 30; const b = Object.fromEntries(boxes(s, placeSigns(s)).map((o) => [o.id, o])); assert.ok(b.portal.y < b.crystal.y);
});
});

describe('Quest starward way', () => {
test('a party steps onto the Starward Way just past its goal and stops at the Celestial Palace', () => {
    assert.equal(isBeyond(100), false);
    assert.equal(isBeyond(100.6), false);
    assert.equal(isBeyond(121), true);
    assert.equal(beyondShare(100), 0);
    assert.equal(BEYOND_MAX, 200);
    assert.equal(beyondShare(150), 0.5);
    assert.equal(beyondShare(BEYOND_MAX), 1);
    assert.equal(beyondShare(240), 1);
    assert.deepEqual(beyondPoint(240), beyondPoint(BEYOND_MAX));
});

test('the Way rises out of the cloud sea and climbs the Crystal Sky to the Palace', () => {
    const start = beyondPoint(100);
    const palace = beyondPoint(BEYOND_MAX);
    assert.ok(start.y > 800, 'starts low, at the Portal in the clouds');
    assert.ok(palace.y < 260, 'ends high, at the Palace');
    assert.ok(beyondPoint(150).y < beyondPoint(125).y, 'the Star Crown sits above Comet’s Rest');
    assert.ok(beyondPoint(105).y < 790, 'the first stone is already above the clouds');
    for (let reach = 100; reach <= BEYOND_MAX; reach += 2.5) {
        const point = beyondPoint(reach);
        assert.ok(point.x > 120 && point.x < 1480, `inside the sky at ${reach}%: ${point.x}`);
        assert.ok(point.y > 100 && point.y < 900, `inside the sky at ${reach}%: ${point.y}`);
    }
    // Every 5% of the goal is about the same distance along the Way.
    const steps = [];
    for (let reach = 105; reach <= BEYOND_MAX; reach += 5) {
        const a = beyondPoint(reach - 5);
        const b = beyondPoint(reach);
        steps.push(Math.hypot(b.x - a.x, b.y - a.y));
    }
    assert.ok(Math.max(...steps) / Math.min(...steps) < 1.25);
    assert.equal(beyondLitShare(100), 0);
    assert.ok(beyondLitShare(150) > 0.5 && beyondLitShare(150) < 0.56);
    assert.equal(Math.round(beyondLitShare(BEYOND_MAX) * 1000), 1000);
});

test('the Crystal Sky is drawn once and moves only by transform and opacity', () => {
    const html = crystalSkyHtml({ vortexSrc: 'v.webp', wayHtml: skyWayHtml(121) });
    assert.match(html, /tqs-isle/);
    assert.match(html, /tqs-portal/);
    assert.match(html, /Moonstep/);
    assert.match(html, /is-reached/);
    assert.match(crystalSkyInkSvg(), /tq-living-map__ink-sky/);
    const css = readFileSync(new URL('../styles/quest_sky.css', import.meta.url), 'utf8');
    const frames = [...css.matchAll(/@keyframes\s+[\w-]+\s*\{([\s\S]*?)\}\s*\}/g)].map((match) => match[1]);
    assert.ok(frames.length > 5);
    frames.forEach((body) => {
        const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map((match) => match[1]);
        props.forEach((prop) => assert.ok(['transform', 'opacity', 'translate'].includes(prop), `keyframes animate ${prop}`));
    });
});

test('stones light up as far as the furthest party, with named marks', () => {
    const stones = beyondStones(121);
    assert.equal(stones.length, 20);
    assert.deepEqual(stones.filter((stone) => stone.lit).map((stone) => stone.at), [105, 110, 115, 120]);
    assert.equal(stones.find((stone) => stone.at === 110).kind, 'knot');
    assert.equal(stones.find((stone) => stone.at === 150).kind, 'crown');
    assert.equal(stones.at(-1).kind, 'palace');
    assert.equal(beyondMarkFor(121).label, 'Moonstep');
    assert.equal(nextBeyondMark(121).label, 'Comet’s Rest');
    assert.equal(beyondMarkFor(104), null);
    assert.equal(nextBeyondMark(160).label, 'Aurora Bridge');
    assert.equal(beyondMarkFor(163).label, 'The Star Crown');
    assert.equal(nextBeyondMark(200), null);
});

test('parties close together on the Way walk side by side', () => {
    const lanes = beyondLanes([{ key: 'a', reach: 121 }, { key: 'b', reach: 123 }, { key: 'c', reach: 140 }, { key: 'd', reach: 240 }, { key: 'e', reach: 205 }]);
    assert.equal(lanes.get('a'), 0);
    assert.equal(lanes.get('b'), 1);
    assert.equal(lanes.get('c'), 0);
    // Past the Palace they all wait at its gate: side by side.
    assert.deepEqual([lanes.get('e'), lanes.get('d')].sort(), [0, 1]);
});

test('the Portal card shows the real share past the goal', () => {
    const parties = [
        { name: 'Junior A', logo: '🦉', progress: 100, reach: 121, inside: true },
        { name: 'Junior B', logo: '📚', progress: 100, reach: 100.2, inside: true },
        { name: 'Junior C', logo: '🌟', progress: 80, reach: 80, inside: false }
    ];
    const portal = placeTipHtml(describePlace('portal', parties));
    assert.match(portal, /121%/);
    assert.doesNotMatch(portal, />100%</);
});

test('the race gap counts the stars past the goal too', () => {
    const gaps = describeQuestRaceGaps([
        { id: 'a', name: 'Junior A', progress: (221 / 140) * 100, currentMonthlyStars: 221, goals: { diamond: 140 } },
        { id: 'b', name: 'Junior B', progress: 127, currentMonthlyStars: 178, goals: { diamond: 140 } }
    ]);
    assert.equal(describeQuestRaceLine(gaps.get('b')), '43★ to catch Junior A');
});

test('the Celestial Palace crowns the Way at 200% and lights up when a party arrives', () => {
    const dim = skyWayHtml(163);
    assert.match(dim, /tqs-palace"/);
    assert.match(dim, /The Celestial Palace/);
    assert.match(dim, /Aurora Bridge/);
    assert.match(dim, /tqs-mark--crown is-reached/);
    assert.doesNotMatch(dim, /tqs-mark--palace is-reached/);
    const lit = skyWayHtml(204);
    assert.match(lit, /tqs-palace is-lit/);
    assert.match(lit, /tqs-mark--palace is-reached/);
    assert.match(crystalSkyHtml(), /tqs-bridge/);
});
});

describe('Realm window', () => {
const party = (id, progress, extra = {}) => ({ id, name: id, logo: '🦊', level: 1, stars: progress, goal: 100, progress, ...extra });

test('every window stays inside the map at any size', () => {
    for (const [w, h] of [[640, 420], [900, 520], [340, 240], [500, 700]]) {
        Object.keys(REALM_VIEWS).forEach((place) => {
            const { scale, x, y } = realmCamera(place, w, h);
            assert.ok(x <= 0 && y <= 0 && x + WORLD_W * scale >= w - 0.01 && y + WORLD_H * scale >= h - 0.01, `${place} ${w}x${h}`);
        });
    }
});

test('parties stand on the road and apart from each other', () => {
    const one = placeParties([party('a', 44)])[0];
    const at = pointAtProgress(44);
    assert.ok(Math.hypot(one.x - at.x, one.y - at.y) < 0.01);
    const many = placeParties([44, 44, 45, 46].map((p, i) => party(`p${i}`, p)));
    many.forEach((a, i) => many.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 80)));
    assert.deepEqual(placeParties([]), []);
});
});

describe('Quest world geometry', () => {
const inWorld = ({ x, y }) => x >= 0 && x <= WORLD_W && y >= 0 && y <= WORLD_H;

test('the road is one unbroken line through the four realms', () => {
    const segments = routeSegments();
    assert.deepEqual(segments.map((segment) => segment.id), ['bronze', 'silver', 'gold', 'crystal']);
    for (let i = 1; i < segments.length; i += 1) {
        const previousEnd = segments[i - 1].curves.at(-1)[3];
        const start = segments[i].curves[0][0];
        assert.deepEqual(start, previousEnd, `${segments[i].id} starts where ${segments[i - 1].id} ends`);
        assert.equal(segments[i].minProgress, segments[i - 1].maxProgress);
    }
    assert.equal(segments[0].minProgress, 0);
    assert.equal(segments.at(-1).maxProgress, 100);
    segments.forEach((segment) => assert.match(segment.d, /^M [\d.]+ [\d.]+ C /));
});

test('realm breaks match the realms the rest of the app uses', () => {
    assert.deepEqual(
        REALM_BREAKS.map(({ id, progress }) => [id, progress]),
        QUEST_MAP_ZONES.map(({ id, minPercent }) => [id, minPercent])
    );
    assert.deepEqual(
        QUEST_ROAD_STOPS.filter((stop) => stop.progress < 100).map((stop) => stop.progress),
        REALM_BREAKS.slice(1).map((realm) => realm.progress)
    );
});

test('neighbouring curve pieces share their tangent (no kinks at realm gates)', () => {
    const curves = catmullRomBeziers(ROUTE_POINTS);
    for (let i = 1; i < curves.length; i += 1) {
        const [, , inbound, joint] = curves[i - 1];
        const [, outbound] = curves[i];
        const a = Math.atan2(joint[1] - inbound[1], joint[0] - inbound[0]);
        const b = Math.atan2(outbound[1] - joint[1], outbound[0] - joint[0]);
        const turn = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        assert.ok(turn < 0.02, `joint ${i} turns by ${turn.toFixed(3)} rad`);
    }
});

test('progress walks the road from the meadow start to the Portal', () => {
    const start = pointAtProgress(0);
    const end = pointAtProgress(100);
    assert.deepEqual([Math.round(start.x), Math.round(start.y)], ROUTE_POINTS[0]);
    assert.deepEqual([Math.round(end.x), Math.round(end.y)], ROUTE_POINTS.at(-1));
    REALM_BREAKS.forEach(({ index, progress }) => {
        const point = pointAtProgress(progress);
        assert.ok(Math.hypot(point.x - ROUTE_POINTS[index][0], point.y - ROUTE_POINTS[index][1]) < 1, `realm gate at ${progress}%`);
    });
    for (let p = 0; p <= 100; p += 2.5) {
        const point = pointAtProgress(p);
        assert.ok(inWorld(point), `${p}% stays inside the world`);
        assert.ok(Math.abs(Math.hypot(point.normalX, point.normalY) - 1) < 1e-6);
    }
    assert.deepEqual(pointAtProgress(-20), pointAtProgress(0));
    assert.deepEqual(pointAtProgress(Number.NaN), pointAtProgress(0));
    assert.deepEqual(pointAtProgress(180), pointAtProgress(100));
});

test('landmarks and lanterns stand inside the world', () => {
    Object.values(REALM_LANDMARKS).forEach((spot) => assert.ok(inWorld(spot)));
    const lanterns = lanternPositions();
    assert.equal(lanterns.length, LANTERN_STOPS.length);
    lanterns.forEach((lantern) => assert.ok(inWorld(lantern)));
});

test('lanterns light up to the furthest party', () => {
    assert.equal(litLanternCount(0), 0);
    assert.equal(litLanternCount(LANTERN_STOPS[0]), 1);
    assert.equal(litLanternCount(50), LANTERN_STOPS.filter((stop) => stop <= 50).length);
    assert.equal(litLanternCount(100), LANTERN_STOPS.length);
});

test('realms sleep until a party reaches them, and stir just before', () => {
    assert.deepEqual(realmStates(0), { bronze: 'awake', silver: 'asleep', gold: 'asleep', crystal: 'asleep' });
    assert.deepEqual(realmStates(22), { bronze: 'awake', silver: 'waking', gold: 'asleep', crystal: 'asleep' });
    assert.deepEqual(realmStates(30), { bronze: 'awake', silver: 'awake', gold: 'asleep', crystal: 'asleep' });
    assert.deepEqual(realmStates(84.9), { bronze: 'awake', silver: 'awake', gold: 'awake', crystal: 'waking' });
    assert.deepEqual(realmStates(100), { bronze: 'awake', silver: 'awake', gold: 'awake', crystal: 'awake' });
    assert.equal(furthestRealm(0), 'bronze');
    assert.equal(furthestRealm(59.9), 'silver');
    assert.equal(furthestRealm(60), 'gold');
    assert.equal(furthestRealm(97), 'crystal');
});

test('each tier runs within its caps, and lite keeps only lite pieces', () => {
    const sprites = Array.from({ length: 80 }, (_, i) => ({ id: `s${i}`, tier: i % 3 === 0 ? 'lite' : 'full' }));
    const full = scenePlan('full', sprites);
    const lite = scenePlan('lite', sprites);
    const still = scenePlan('still', sprites);
    assert.ok(full.sprites.length <= SCENE_TIERS.full.maxSprites);
    assert.ok(lite.sprites.length <= SCENE_TIERS.lite.maxSprites);
    assert.ok(lite.sprites.every((sprite) => sprite.tier === 'lite'));
    assert.ok(still.sprites.every((sprite) => sprite.tier === 'lite'));
    assert.equal(lite.parallax, false);
    assert.equal(lite.tilt, 0);
    assert.equal(still.tilt, 0);
    assert.ok(full.tilt > 0 && full.tilt <= 8, 'the diorama tilt stays gentle');
    assert.equal(scenePlan('unknown', sprites).maxSprites, SCENE_TIERS.lite.maxSprites);
});

test('the tier follows reduced motion first, then the effects setting', () => {
    assert.equal(resolveSceneTier({ fx: 'full', reducedMotion: true }), 'still');
    assert.equal(resolveSceneTier({ fx: 'lite' }), 'lite');
    assert.equal(resolveSceneTier({ fx: 'full' }), 'full');
    assert.equal(resolveSceneTier(), 'full');
});

test('the road and the realm places stay on the map (nothing clipped by the frame)', () => {
    for (let p = 0; p <= 100; p += 1) {
        const point = pointAtProgress(p);
        assert.ok(point.x >= SAFE_MARGIN + 60 && point.x <= WORLD_W - SAFE_MARGIN, `road x at ${p}%: ${point.x}`);
        assert.ok(point.y >= SAFE_MARGIN + 60 && point.y <= WORLD_H - SAFE_MARGIN, `road y at ${p}%: ${point.y}`);
    }
    REALM_PLACES.forEach((place) => {
        assert.ok(place.x - place.rx >= 0 && place.x + place.rx <= WORLD_W, `${place.id} place x`);
        assert.ok(place.y - place.ry >= 0 && place.y + place.ry <= WORLD_H, `${place.id} place y`);
    });
    for (let i = 0; i < REALM_PLACES.length; i += 1) {
        for (let j = i + 1; j < REALM_PLACES.length; j += 1) {
            const a = REALM_PLACES[i];
            const b = REALM_PLACES[j];
            assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > Math.max(a.rx, b.rx), `${a.id} and ${b.id} places are apart`);
        }
    }
    assert.deepEqual(REALM_PLACES.map((place) => place.progress), REALM_BREAKS.map((realm) => realm.progress));
});

test('the road passes in front of the citadel walls, through the market', () => {
    // The painted citadel's front wall runs along y ≈ 545 between x 1060 and 1250.
    for (let p = 52; p <= 85; p += 0.25) {
        const point = pointAtProgress(p);
        if (point.x < 1060 || point.x > 1250) continue;
        assert.ok(point.y > 545, `road at ${p}% (${Math.round(point.x)}, ${Math.round(point.y)}) runs into the citadel`);
    }
});

test('the Crystal Realm stands clear of the citadel', () => {
    const crystal = REALM_PLACES.find((place) => place.id === 'crystal');
    const gold = REALM_PLACES.find((place) => place.id === 'gold');
    assert.ok(crystal.x - crystal.rx > gold.x, 'the portal isle lies beyond the citadel');
    assert.ok(PORTAL.x > gold.x + gold.rx, 'the Portal is right of the citadel');
});

test('the land is painted for the light and washed with the weather of the shared sky', () => {
    const day = landGrade('day', 'fair');
    assert.equal(day.key, 'day-fair');
    assert.equal(day.soft, false, 'a fair sun casts clear shadows');
    assert.equal(day.weatherAlpha, 0);
    assert.equal(landGrade('night', 'fair').light, 'night');
    const storm = landGrade('day', 'storm');
    assert.equal(storm.soft, true, 'cloud spreads the light');
    assert.ok(storm.brightness < day.brightness, 'a storm darkens the land');
    assert.ok(landGrade('night', 'fog').weatherAlpha < landGrade('day', 'fog').weatherAlpha, 'pale weather never glows in the dark');
    assert.equal(landGrade('nonsense', 'nonsense').key, 'day-fair');
    ['dawn', 'day', 'golden', 'twilight', 'night'].forEach((light) => {
        ['fair', 'grey', 'rain', 'storm', 'snow', 'fog', 'ice'].forEach((tone) => {
            const grade = landGrade(light, tone);
            assert.ok(grade.saturate > 0.6 && grade.saturate <= 1.2, `${light}-${tone} saturate`);
            assert.ok(grade.brightness > 0.6 && grade.brightness <= 1.2, `${light}-${tone} brightness`);
        });
    });
});

test('the Portal ring sits at the end of the road, inside the map', () => {
    const end = pointAtProgress(100);
    assert.ok(Math.hypot(PORTAL.x - end.x, PORTAL.y - end.y) < PORTAL.r * 2.2, 'the ring is where the stair ends');
    assert.ok(PORTAL.y < end.y - PORTAL.r * 0.9, 'the ring stands above where the road arrives');
    assert.ok(PORTAL.y - PORTAL.r - 40 > 0 && PORTAL.x + PORTAL.r + 30 < WORLD_W, 'ring and crown are on the map');
});
});

describe('Quest world place tips', () => {
const parties = [
    { name: 'Junior A', logo: '🦉', progress: 72 },
    { name: 'Junior B', logo: '📚', progress: 64, isMine: true },
    { name: 'Junior C', logo: '🌟', progress: 41 },
    { name: 'Junior D', logo: '🦊', progress: 12 }
];

test('a realm card lists the parties standing in it, leader first', () => {
    const gold = describePlace('gold', parties);
    assert.equal(gold.title, 'Golden Citadel');
    assert.equal(gold.status, 'here');
    assert.deepEqual(gold.here.map((p) => p.name), ['Junior A', 'Junior B']);
    assert.equal(gold.from, 'From 60% of the month’s goal');
    const bronze = describePlace('bronze', parties);
    assert.deepEqual(bronze.here.map((p) => p.name), ['Junior D']);
    assert.equal(bronze.from, 'Where every quest begins');
});

test('a realm nobody has reached says how far the leader still is', () => {
    const crystal = describePlace('crystal', parties);
    assert.equal(crystal.status, 'ahead');
    assert.equal(crystal.gap, 13);
    assert.match(placeTipHtml(crystal), /leading party is 13% away/);
});

test('a realm every party has left says so', () => {
    const late = parties.map((p) => ({ ...p, progress: p.progress + 40 }));
    assert.equal(describePlace('bronze', late).status, 'passed');
    assert.match(placeTipHtml(describePlace('bronze', late)), /Every party has passed through/);
});

test('the Portal card counts the parties who stepped through', () => {
    const portal = describePlace('portal', [...parties, { name: 'Finishers', logo: '🐉', progress: 100 }]);
    assert.equal(portal.title, 'The Crystal Portal');
    assert.deepEqual(portal.here.map((p) => p.name), ['Finishers']);
    assert.match(placeTipHtml(portal), /Through the Portal/);
    assert.equal(describePlace('portal', parties).status, 'ahead');
});

test('only parties that stepped through are inside; a full party still outside waits at the gate', () => {
    const map = [
        { name: 'Inside', logo: '🦉', progress: 100, inside: true },
        { name: 'AtGate', logo: '🦊', progress: 100, inside: false },
        { name: 'Road', logo: '📚', progress: 50, inside: false }
    ];
    const portal = describePlace('portal', map);
    assert.deepEqual(portal.here.map((p) => p.name), ['Inside']);
    assert.deepEqual(portal.gate.map((p) => p.name), ['AtGate']);
    const html = placeTipHtml(portal);
    assert.match(html, /Through the Portal/);
    // The card follows the party at the gate, so it says so there rather than in a second list.
    assert.equal(portal.focus.name, 'AtGate');
    assert.match(html, /at the gate/);
    const two = describePlace('portal', [...map, { name: 'AlsoGate', logo: '🐸', progress: 100, inside: false }]);
    assert.match(placeTipHtml(two), /Waiting at the sealed gate/);
    assert.deepEqual(describePlace('crystal', map).here.map((p) => p.name), ['AtGate']);
    // Every party inside is named, never "+N".
    const many = Array.from({ length: 6 }, (_, i) => ({ name: `C${i}`, progress: 100, inside: true }));
    const tip = placeTipHtml(describePlace('portal', many));
    assert.doesNotMatch(tip, /chip--more/);
    assert.match(tip, /6 parties through the Portal/);
});

test('the card escapes names and marks the active class', () => {
    const html = placeTipHtml(describePlace('gold', [{ name: '<b>x</b>', logo: '"', progress: 70, isMine: true }]), { badge: 'a.webp' });
    assert.doesNotMatch(html, /<b>x<\/b>/);
    assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
    assert.match(html, /tq-tip__chip is-mine/);
    assert.match(html, /src="a\.webp"/);
});

test('a crowded realm shows four chips and a count for the rest', () => {
    const crowd = Array.from({ length: 7 }, (_, i) => ({ name: `C${i}`, progress: 65 }));
    const html = placeTipHtml(describePlace('gold', crowd));
    assert.equal((html.match(/class="tq-tip__chip"/g) || []).length, 4);
    assert.match(html, /\+3/);
    assert.match(html, /7 parties here now/);
});

test('the Portal card counts the stars this class still needs, then its runes', () => {
    const runes = [
        { id: 'virtues', short: 'Four Virtues', icon: 'fa-clover', met: true },
        { id: 'lanterns', short: 'Lanterns', icon: 'fa-fire-flame-curved', met: false }
    ];
    const map = [
        { name: 'Owls', logo: '🦉', progress: 92, stars: 129, goal: 140, inside: false, isLeader: true },
        { name: 'Books', logo: '📚', progress: 79, stars: 111, goal: 140, inside: false, isMine: true, portal: { state: 'road', runes } }
    ];
    const portal = describePlace('portal', map);
    assert.equal(portal.focus.name, 'Books');
    assert.equal(portal.focus.starsLeft, 29);
    assert.equal(portal.chaser.name, 'Owls');
    assert.equal(portal.chaser.starsLeft, 11);
    const html = placeTipHtml(portal);
    assert.match(html, /<b>29<\/b><span>stars to go<em>111 of 140★<\/em>/);
    assert.match(html, /Then one rune to light/);
    assert.match(html, /tq-tip__rune is-lit/);
    assert.match(html, /11★ to go/);
    assert.doesNotMatch(html, /leading party is/);
});

test('a class with every star but a sleeping rune waits at the gate, never "100%" on the road', () => {
    const sealed = describePlace('portal', [{
        name: 'Books', logo: '📚', progress: 100, stars: 140, goal: 140, inside: false, isMine: true,
        portal: { state: 'sealed', runes: [{ id: 'virtues', short: 'Four Virtues', icon: 'fa-clover', met: false }] }
    }]);
    assert.equal(sealed.focus.starsMet, true);
    const html = placeTipHtml(sealed);
    assert.match(html, /Stars gathered/);
    assert.match(html, /One rune still sleeps/);
    const nearly = describePlace('portal', [{ name: 'Owls', logo: '🦉', progress: 99.8, stars: 139.7, goal: 140, isMine: true }]);
    assert.equal(nearly.focus.percent, 99);
    assert.equal(nearly.focus.starsLeft, 1);
    assert.match(placeTipHtml(nearly), /star to go/);
});
});

describe('Quest travel', () => {
const VIEWS = [{ width: 1366, height: 650 }, { width: 1920, height: 945 }, { width: 1024, height: 768 }, { width: 390, height: 844 }];

test('what the camera looks at stands in the middle of the screen, in both places', () => {
    for (const place of [LAND_PLACE, SKY_PLACE]) for (const view of VIEWS) for (const step of [1, 2.35, 5]) {
        const camera = keepInside({ x: 900, y: 420, zoom: wholeZoom(view, place) * step }, view, place);
        const at = onScreen(lens(camera, view, { place }), camera.x, camera.y, place.depth(camera.y));
        assert.ok(Math.abs(at.x - view.width / 2) < 0.01 && Math.abs(at.y - view.height / 2) < 0.01);
        assert.ok(Math.abs(at.size - camera.zoom) < 0.001);
    }
});

test('a flat lens is the plain map: slide and grow, nothing else', () => {
    const view = VIEWS[0]; const camera = { x: 700, y: 400, zoom: 2 };
    const at = onScreen(lens(camera, view, { flat: true }), 760, 430, 120);
    assert.ok(Math.abs(at.x - (683 + 120)) < 0.01 && Math.abs(at.y - (325 + 60)) < 0.01);
});

test('near things pass faster than far ones as the camera travels', () => {
    const view = VIEWS[0]; const zoom = wholeZoom(view) * 2.35;
    const slide = (depth) => onScreen(lens({ x: 700, y: 450, zoom }, view), 800, 450, depth).x - onScreen(lens({ x: 900, y: 450, zoom }, view), 800, 450, depth).x;
    assert.ok(slide(110) > slide(150) && slide(150) > slide(230));
});

test('the camera never leaves the painting, and the whole road is in sight from furthest away', () => {
    for (const view of VIEWS.slice(0, 2)) {
        for (const [x, y] of [[-999, -999], [9999, 9999]]) {
            const c = keepInside({ x, y, zoom: 0 }, view);
            assert.ok(c.x - view.width / 2 / c.zoom >= BOUNDS[0] - 0.01 && c.x + view.width / 2 / c.zoom <= BOUNDS[2] + 0.01);
            assert.ok(c.y - view.height / 2 / c.zoom >= BOUNDS[1] - 0.01 && c.y + view.height / 2 / c.zoom <= BOUNDS[3] + 0.01);
        }
        for (const [place, points] of [[LAND_PLACE, ROUTE_POINTS], [SKY_PLACE, WAY_POINTS.slice(1)]]) {
            const l = lens(keepInside({ x: 800, y: 420, zoom: 0 }, view, place), view, { place });
            points.forEach(([x, y]) => { const s = onScreen(l, x, y, place.depth(y)); assert.ok(s.x > 0 && s.x < view.width && s.y > 0 && s.y < view.height, `${x},${y}`); });
        }
    }
});

test('a flight starts and ends exactly where it should', () => {
    const from = { x: 200, y: 700, zoom: 1.7 }; const to = { x: 1300, y: 200, zoom: 3 }; const f = flight(from, to, VIEWS[0]);
    for (const [t, c] of [[0, from], [1, to]]) { const at = f.at(t); assert.ok(Math.abs(at.x - c.x) < 0.01 && Math.abs(at.zoom - c.zoom) < 0.001); }
    assert.ok(f.at(0.5).zoom < Math.min(from.zoom, to.zoom));
});

test('the relief never steps sharply behind a tower', () => {
    const width = 256; const height = 133; const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) { const near = x > 100 && x < 130 && y > 40; const v = Math.round(((near ? 130 : 230) / 320) * 65535); data.set([v >> 8, v & 255, near ? 2 : 1, 255], (y * width + x) * 4); }
    const relief = reliefFrom({ data, width, height }, 128);
    for (let i = 1; i <= relief.columns; i += 1) { const o = 60 * (relief.columns + 1) + i; assert.ok(Math.abs(1 / relief.depth[o] - 1 / relief.depth[o - 1]) <= (1.5e-5 * PAINTED[2]) / 128 + 1e-7); }
});

const party = (name, at, extra = {}) => ({ id: name, name, logo: '', at, goal: 100, stars: at, ...extra });
test('a milestone says who is here, who has passed and who is coming, land and sky alike', () => {
    const parties = [party('Owls', 128), party('Books', 88, { mine: true }), party('Foxes', 34)];
    const comet = milestoneInfo('comet', parties);
    assert.deepEqual(comet.here.map((p) => p.name), ['Owls']);
    assert.deepEqual(comet.coming.map((p) => [p.name, p.starsLeft]), [['Books', 37], ['Foxes', 91]]);
    assert.equal(milestoneLine(comet), 'Owls is here');
    assert.equal(milestoneLine(milestoneInfo('crown', parties)), 'Beyond the Portal · Books: 62 stars to go');
    assert.deepEqual(milestoneInfo('gold', parties).passed.map((p) => p.name), ['Owls', 'Books']);
    assert.equal(milestoneInfo('nowhere', parties), null);
});

test('every milestone has its tale and the ten follow each other up the whole journey', () => {
    assert.equal(MILESTONES.length, 10);
    MILESTONES.forEach((m, i) => { assert.ok(m.tale && m.label); if (i) assert.ok(m.at > MILESTONES[i - 1].at); });
    assert.deepEqual([milestoneInfo('portal', []).before, milestoneInfo('portal', []).after], ['crystal', 'moonstep']);
});
});

describe('Quest camp', () => {
test('a camp wave keeps its forearm, and carried things follow the same shoulder on both stages', () => {
    const wave = poseCamp({ acts: [{ act: 'wave', s: 1 }] });
    const names = wave.map(([name]) => name);
    assert.ok(names.includes('upL') && names.includes('foreL') && !names.includes('armL'));
    assert.ok(names.indexOf('upL') < names.indexOf('top'));
    assert.ok(names.indexOf('foreL') > names.indexOf('front'));
    for (const pose of [
        poseCamp({ holds: true, acts: [{ act: 'raise', s: 1 }] }),
        poseHero({ act: 'cheer', actT: 0.5 }),
        poseHero({ run: 1, t: 1.2 })
    ]) {
        const layers = new Map(pose);
        assert.ok(layers.has('sleeve') && layers.has('hold'));
        assert.deepEqual(layers.get('sleeve'), layers.get('hold'));
        const order = [...layers.keys()];
        assert.ok(order.indexOf('sleeve') < order.indexOf('top'));
        assert.ok(order.indexOf('hold') > order.indexOf('top'));
    }
});

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const callings = Object.keys(CLASS_WAYS);
const sitting = (many) => seatsFor(many).map(([x, z], i) => ({ id: `k${i}`, seed: (i * 0.618) % 1, x, z, calling: callings[i % callings.length], guild: ['dragon_flame', 'owl_wisdom', ''][i % 3], mood: ['happy', 'shy', 'sleepy'][i % 3], holds: i % 4 === 0 })).sort((a, b) => a.x - b.x);

test('every class, from nobody to sixteen heroes, has seats that stand apart and never behind the flames', () => {
    for (let many = 0; many <= 16; many += 1) {
        const seats = seatsFor(many); assert.equal(seats.length, many);
        seats.forEach(([x, z], i) => { assert.ok(Math.abs(x) <= 8.7 && Number.isFinite(z)); seats.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(x - a, z - b) > 0.7, `${many}: two in one seat`)); if (z < 0) assert.ok(Math.abs(x) > 0.6, `${many}: behind the flames`); });
    }
});

test('the evening at the fire goes on for minutes without a broken pose or an unknown act', () => {
    for (const many of [0, 1, 2, 5, 9]) {
        const play = createCampPlay({ kids: sitting(many), seed: 3 }); const beats = new Set();
        for (let t = 0; t < 240; t += 0.2) {
            const now = play.at(t); beats.add(now.beat);
            now.kids.forEach((kid) => { kid.acts.forEach((a) => assert.ok(ACTS[a.act], a.act)); poseCamp({ t, seed: kid.me.seed, ...kid }).forEach(([part, m]) => assert.ok(m.every(Number.isFinite), `${part} in ${now.beat}`)); });
        }
        if (many > 1) assert.ok(beats.size >= 4, `${many} heroes do only ${[...beats]}`);
    }
});

test('each realm has its own clearing, and the camp is pitched where the class stands', () => {
    assert.deepEqual([0, 30, 60, 85].map((at) => campRealm(at)), ['bronze', 'silver', 'gold', 'crystal']); assert.equal(campRealm(140, true), 'sky');
    for (const realm of CAMP_REALMS) { assert.ok(buildCampPlan({ season: 'december', realm, cloth: 2 })); assert.ok(campLamps(realm).bulbs.length > 3); }
    const [x, y] = Object.values(campSpot(0, 0, 0)); assert.ok(x > 0 && x < CAMP_SIZE.width && y > 0 && y < CAMP_SIZE.height);
});

test('the page beside the fire tells the month, and counts nothing for the youngest league', () => {
    const model = { id: 'a', name: 'Junior <B>', logo: '📚', pct: 42, percent: 42, starsDisplay: '42', goal: 100, weeklyStars: 5, notes: [], displayLevel: 2, rank: { title: 'Scouts' }, raceLine: '3 stars behind Junior A', portal: { runes: [{ id: 'goal', name: 'Rune of the Goal', met: true }] }, seals: [], arrived: {}, placeId: 'silver' };
    const page = campPageHtml(model, { many: true }); assert.match(page, /42%/); assert.match(page, /3 stars behind/); assert.match(page, /data-book-turn/);
    const gentle = campPageHtml(model, { quiet: true }).replace(/src="[^"]*"/g, ''); assert.doesNotMatch(gentle, /42%|behind Junior A|data-book-turn/);
});

test('in the view of the whole race nobody is hidden: not the start by the buttons, not the Portal by the board', () => {
    const view = { width: 1366, height: 535, top: 94, foot: 93 }; const l = lens(wholeView(view), view);
    [0, 5, 10, 60, 70, 100].forEach((at) => { const p = pointAtProgress(at); const s = onScreen(l, p.x, p.y, LAND_PLACE.depth(p.y)); assert.ok(s.y > view.top + 10 && s.y < view.height - view.foot - 30, `${at}%: ${s.y}`); });
    assert.equal(DISTANCES.whole, 1);
});

test('a milestone has one card and one page: no second window for the realms, no counts for the youngest', () => {
    const cards = read('features/questWorld/travel/travelCards.js');
    assert.doesNotMatch(cards, /zone-trigger|portal-trigger/); assert.match(cards, /ownSound/);
    const parties = [{ id: 'a', name: 'Bees', at: 10, stars: 10, goal: 100, mine: true }, { id: 'b', name: 'Ants', at: 5, stars: 5, goal: 100 }]; const silver = milestoneInfo('silver', parties);
    assert.equal(milestoneLine(silver), 'Bees: 20 stars to go'); assert.equal(milestoneLine(silver, true), 'Bees and others are on the way');
    assert.equal(milestoneWhere(silver), '30% of the month’s goal'); assert.doesNotMatch(milestoneWhere(silver, true), /\d/);
});
});
