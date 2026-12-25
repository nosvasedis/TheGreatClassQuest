// Home's race to the Portal: the order, the words and the landmark each class climbs towards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { raceBoard, raceWords, raceRowsHtml, skyLandmark } from '../features/homeRace.mjs';
import { BEYOND_MARKS } from '../features/questWorld/starwardWay.mjs';

const THROUGH = { open: true, completed: true, runes: [] };
const LOCKED = { open: false, completed: false, state: 'sealed', runes: [{ id: 'focus', met: false }] };
const OPEN = { open: true, completed: false, runes: [] };
const cls = (id, stars, portal = null, extra = {}) => ({ id, name: id, heroes: 8, goal: 200, stars, portal, ...extra });

test('a class through the Portal is ahead of a locked one, however many stars wait at the gate', () => {
    const rows = raceBoard([cls('locked', 260, LOCKED), cls('through', 204, THROUGH), cls('open', 201, OPEN), cls('road', 199)]);
    assert.deepEqual(rows.map((r) => [r.id, r.place, r.rank]), [['through', 'sky', 1], ['locked', 'sealed', 2], ['open', 'gate', 3], ['road', 'road', 4]]);
    assert.equal(rows[1].percent, 130, 'the real share is never hidden');
    assert.equal(rows[3].percent, 99, 'never 100 before the goal is reached');
});

test('the best class of the teacher is always there, with its real place', () => {
    const rows = raceBoard([...Array.from({ length: 6 }, (_, i) => cls(`c${i}`, 190 - i)), cls('mine', 10, null, { mine: true })]);
    assert.equal(rows.length, 5);
    assert.deepEqual([rows[4].id, rows[4].rank], ['mine', 7]);
    assert.match(raceRowsHtml(rows), /<small>YOURS<\/small>/);
});

test('the words are plain: locked, open, past it, and no word about runes', () => {
    const [through, locked, open, unknown, road] = raceBoard([cls('a', 296, THROUGH, {}), cls('b', 210, LOCKED), cls('c', 209, OPEN), cls('d', 208), cls('e', 100, null, { mine: true })]);
    assert.equal(raceWords(through), 'Past the Portal! 4 more stars to the Star Crown');
    assert.match(raceWords(locked), /still locked/);
    assert.match(raceWords(open), /open/);
    assert.equal(raceWords(unknown), 'Goal reached!');
    assert.match(raceWords(road), /^\d+ more stars to the Golden Citadel$/);
    const html = raceRowsHtml([through, locked, open, unknown, road]);
    assert.doesNotMatch(html, /rune|the the/i);
});

test('the next landmark of the sky stands on the road ahead and grows brighter', () => {
    const at = (percent) => skyLandmark(raceBoard([cls('x', percent * 2, THROUGH)])[0]);
    assert.deepEqual(BEYOND_MARKS.map((m) => at(m.at - 1).id), BEYOND_MARKS.map((m) => m.id));
    assert.ok(at(148).near > at(130).near && at(130).near > at(126).near);
    assert.deepEqual([at(240).id, at(240).near], ['palace', 1]);
    assert.equal(skyLandmark(raceBoard([cls('x', 260, LOCKED)])[0]), null);
    BEYOND_MARKS.forEach((m) => assert.match(raceRowsHtml(raceBoard([cls('x', m.at * 2 - 2, THROUGH)])), new RegExp(`data-mark="${m.id}"[^>]*><img`), `${m.id} has its own drawing`));
});

test('the sky past the Portal is drawn only once a class is up there; names are escaped', () => {
    assert.doesNotMatch(raceRowsHtml(raceBoard([cls('a', 210, LOCKED)])), /has-sky/);
    const html = raceRowsHtml(raceBoard([cls('a', 210, THROUGH, { name: '<b>x</b>' }), cls('b', 20)]));
    assert.match(html, /has-sky/);
    assert.doesNotMatch(html, /<b>x/);
});
