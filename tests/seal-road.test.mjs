import test from 'node:test';
import assert from 'node:assert/strict';
import { sealStones, sealsOnRoad, starsByDay } from '../features/sealRoadCore.mjs';
import { sealStonesHtml, standClear, stoneSpot } from '../features/questWorld/sealStones.mjs';
import { pointAtProgress } from '../features/questWorld/worldGeometry.mjs';
import { partySealsHtml } from '../features/questWorld/partyBook.mjs';

const press = (date, found, extra = {}) => ({ date, found, ...extra });
const students = [{ id: 'a', name: 'Anna <b>' }, { id: 'n', name: 'Nikos Georgiou' }];
const scores = {
    a: { heroSeals: { earned: { virtue_focus: press('2026-10-02', 1), quill_bright: press('2026-10-02', 2), hearth_return: press('2026-10-05', 3), open_hand: press('2026-10-09', 4) } } },
    n: { heroSeals: { earned: { steadfast: press('2026-10-05', 5), four_winds: press('2026-10-05', 6, { late: true }), oathkeeper: press('2026-09-30', 7) } } }
};
const days = starsByDay([{ date: '02-10-2026', stars: 10, reason: 'focus' }, { date: '05-10-2026', stars: 10, reason: 'focus' }, { date: '09-10-2026', stars: 20, reason: 'respect' }]);
const road = () => sealsOnRoad({ students, scoreOf: (id) => scores[id], days, reach: 60, monthKey: '2026-10' });

test('a seal stands where the party stood that day; quiet, late and older ones stay out', () => {
    assert.deepEqual(road().map((s) => [s.sealId, s.at]), [['virtue_focus', 15], ['steadfast', 30], ['open_hand', 60]]);
    assert.deepEqual(sealsOnRoad({ students, scoreOf: () => null, days, reach: 60, monthKey: '2026-10' }), []);
});

test('older and newer award logs cannot move this month’s seal markers', () => {
    const mixed = new Map([...days, ['2026-09-30', 100], ['2026-11-01', 10]]);
    assert.deepEqual(sealsOnRoad({ students, scoreOf: (id) => scores[id], days: mixed, reach: 60, monthKey: '2026-10' }), road());
});

test('neighbours share a marker, the newest seal on top', () => {
    const stones = sealStones([{ at: 10, date: '2026-10-02', found: 1, sealId: 'x' }, { at: 13, date: '2026-10-03', found: 2, sealId: 'y' }, { at: 40, date: '2026-10-09', found: 3, sealId: 'z' }]);
    assert.deepEqual(stones.map((s) => [s.at, s.top.sealId, s.seals.length]), [[11.5, 'y', 2], [40, 'z', 1]]);
});

test('a marker steps aside for a party, and stays put when the road is free', () => {
    const stones = [{ at: 40 }];
    assert.deepEqual(standClear(stones)[0], stoneSpot(40));
    const party = pointAtProgress(40);
    const [spot] = standClear(stones, [40]);
    assert.ok(Math.hypot(spot.x - party.x, spot.y - 38 - party.y) > 90);
});

test('the map presses only news, and names are escaped', () => {
    const stones = sealStones(road());
    assert.doesNotMatch(sealStonesHtml(stones, { classId: 'c1' }), /is-new/);
    const html = sealStonesHtml(stones, { classId: 'c1', before: new Set(['a.virtue_focus', 'n.steadfast']) });
    assert.equal(html.match(/is-new/g).length, 1);
    assert.equal(html.match(/data-class-seals="c1"/g).length, 3);
    assert.doesNotMatch(html, /<b>\s*<b>/);
    assert.match(partySealsHtml(stones, 'c1'), /<b>3<\/b> Hero Seals this month/);
    assert.equal(partySealsHtml([], 'c1'), '');
});
