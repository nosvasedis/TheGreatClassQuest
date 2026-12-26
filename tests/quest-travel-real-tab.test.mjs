import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DISTANCES, LAND_PLACE, PAINTED, SKY_PLACE, farZoom, keepInside, lens, onScreen, wholeZoom } from '../features/questWorld/travel/travelCamera.mjs';
import { MILESTONES, gentleStory, raceWords } from '../features/questWorld/travel/travelMilestones.mjs';
import { canTravel } from '../features/questWorld/travel/travelGate.mjs';
import { TRAVEL_SOUNDS, isTravelSound, travelScore } from '../features/questWorld/travel/sound/scores.mjs';
import { INSTRUMENTS, renderScore } from '../utils/awardSound/synth.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('in a low window the whole road still lies between the hanging board and the dock', () => {
    const view = { width: 1366, height: 535, top: 94, foot: 93 };
    for (const place of [LAND_PLACE, SKY_PLACE]) {
        const zoom = farZoom(view, place);
        assert.ok(zoom < wholeZoom(view, place) && zoom >= wholeZoom(view, place) * 0.6);
        const camera = keepInside({ x: 800, y: 450 + (view.foot * 0.75 - view.top) / 2 / zoom, zoom }, view, place);
        const spots = MILESTONES.filter((m) => m.place === place.id).map((m) => onScreen(lens(camera, view, { place, flat: true }), m.x, m.y, 150));
        spots.forEach((s) => assert.ok(s.x > 0 && s.x < view.width && s.y > view.top - 30 && s.y < view.height - view.foot * 0.5, `${s.x} ${s.y}`));
    }
});

test('a tall window needs no clouds at the sides, and the three distances come closer in turn', () => {
    const view = { width: 1366, height: 1500, top: 0, foot: 0 };
    assert.equal(farZoom(view), wholeZoom(view));
    assert.ok(DISTANCES.whole < DISTANCES.travel && DISTANCES.travel < DISTANCES.near);
    assert.ok(PAINTED[2] > 1600 && PAINTED[3] > 900);
});

test('the youngest league hears no share of the road, no place and no winner', () => {
    for (const words of Object.values(raceWords(true))) assert.doesNotMatch(words.line, /%/);
    assert.match(raceWords().gold.line, /60%/);
    const told = { hero: 'a', style: 'first', top: 'First place!', ending: 'A leads the way!', sub: 'B needs 3★', own: { style: 'second' } };
    const gentle = gentleStory(told, [{ key: 'a', name: 'A' }, { key: 'b', name: 'B', mine: true }]);
    assert.deepEqual([gentle.hero, gentle.style, gentle.ending, gentle.sub, gentle.own], ['b', 'onward', 'Well done, B!', '', null]);
    assert.equal(gentleStory(told, [{ key: 'a', name: 'A' }]).ending, 'Well done, everyone!');
});

test('every sound of the journey can be played, is short and never loud', () => {
    for (const name of TRAVEL_SOUNDS) {
        assert.ok(isTravelSound(name), name); const score = travelScore(name);
        assert.ok(score.seconds <= 5 && score.peak <= 0.2, name);
        score.notes.forEach(({ i }) => assert.ok(INSTRUMENTS.has(i), `${name}: ${i}`));
    }
    const { left, right } = renderScore(travelScore('hop'), 22050); let most = 0;
    for (const side of [left, right]) for (const v of side) { assert.ok(Number.isFinite(v)); most = Math.max(most, Math.abs(v)); }
    assert.ok(most > 0.02 && most <= 0.2, String(most));
});

test('the travelling map stays away where there is no page, and the scroll map is its fallback', () => {
    assert.equal(canTravel(), false);
    const map = read('features/worldMap.js');
    assert.match(map, /canTravel\(\)/); assert.match(map, /function backToScroll/);
    const race = read('features/questWorld/travel/travelRace.js');
    // The first press goes to the starting line, the next ends the race; Escape does the same.
    assert.match(race, /if \(whole && clock < startsAt\) toTheStart\(\); else end\('skipped'\)/); assert.match(race, /event\.key === 'Escape'/);
    // The map's root carries data-step too, so its buttons are asked for as buttons.
    assert.doesNotMatch(read('features/questWorld/travel/travelMap.js'), /steps\.querySelector\('\[data-step/);
});

test('only real living heroes sit at a camp in the tab', () => {
    const tab = read('ui/tabs/leaderboard.js');
    assert.match(tab, /living: hasLivingHero\(s\)/);
    assert.match(read('features/questWorld/travel/travelMap.js'), /!h\.living \? h : \{ \.\.\.h, hero: heroNow\(h\.id\) \}/);
});
