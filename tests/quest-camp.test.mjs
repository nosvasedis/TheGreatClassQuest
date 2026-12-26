import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAMP_REALMS, CAMP_SIZE, buildCampPlan, campLamps, campRealm, campSpot } from '../features/questWorld/land/campPlan.mjs';
import { CLASS_WAYS, createCampPlay, seatsFor } from '../features/questWorld/travel/campPlay.mjs';
import { ACTS, poseCamp } from '../features/questWorld/travel/campPose.mjs';
import { poseHero } from '../features/questWorld/travel/heroPose.mjs';
import { campPageHtml } from '../features/questWorld/travel/campPage.mjs';
import { DISTANCES, LAND_PLACE, lens, onScreen, wholeView } from '../features/questWorld/travel/travelCamera.mjs';
import { milestoneInfo, milestoneLine, milestoneWhere } from '../features/questWorld/travel/travelMilestones.mjs';
import { pointAtProgress } from '../features/questWorld/worldGeometry.mjs';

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
    assert.doesNotMatch(cards, /zone-trigger/); assert.equal(cards.match(/portal-trigger/g).length, 1); assert.match(cards, /ownSound/);
    const parties = [{ id: 'a', name: 'Bees', at: 10, stars: 10, goal: 100, mine: true }, { id: 'b', name: 'Ants', at: 5, stars: 5, goal: 100 }]; const silver = milestoneInfo('silver', parties);
    assert.equal(milestoneLine(silver), 'Bees: 20 stars to go'); assert.equal(milestoneLine(silver, true), 'Bees and others are on the way');
    assert.equal(milestoneWhere(silver), '30% of the month’s goal'); assert.doesNotMatch(milestoneWhere(silver, true), /\d/);
});

test('the land is made ready on idle, and one failed download never puts the map away for the day', () => {
    assert.match(read('app.js'), /whenPageIsQuiet\(\(\) => \{ if \(isCurrentSession\(\)\) import\('\.\/features\/questWorld\/travel\/travelAhead\.js'\)/);
    const world = read('features/worldMap.js'); assert.match(world, /missTravel\(\)/); assert.doesNotMatch(world, /restTravel\(\)/);
});

test('words in the map, the book and the campfire are all in Fredoka', () => {
    for (const sheet of ['quest_travel', 'quest_travel_race', 'quest_camp', 'party_book']) for (const [, font] of read(`styles/${sheet}.css`).matchAll(/font(?:-family)?:([^;}]*)/g)) if (/['"]|serif/.test(font)) assert.match(font, /Fredoka/, `${sheet}: ${font}`);
});
