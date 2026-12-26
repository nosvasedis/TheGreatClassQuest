import test from 'node:test';
import assert from 'node:assert/strict';
import { directHome, directNotes, homeMoment, HOME_PIECES, NOTE_WEIGHT } from '../features/homeDirector.mjs';

const laptop = { width: 1366, height: 498 };
const wall = { width: 1920, height: 790 };
const N = NOTE_WEIGHT;

test('the next step says which moment it is', () => {
    ['now', 'roll', 'stars'].forEach((k) => assert.equal(homeMoment(k), 'lesson'));
    ['before', 'next'].forEach((k) => assert.equal(homeMoment(k), 'before'));
    ['tell', 'done'].forEach((k) => assert.equal(homeMoment(k), 'after'));
    assert.equal(homeMoment(undefined), 'free');
});

test('a lesson keeps the page quiet even on a big screen; before it there is time to read', () => {
    const during = directHome({ view: 'class', stepKind: 'stars', room: wall });
    assert.deepEqual(during.pieces, { road: 'small', weather: 'small' });
    assert.equal(during.notes.most, 2);
    const before = directHome({ view: 'class', stepKind: 'before', room: wall });
    assert.deepEqual(before.pieces, { road: 'open', weather: 'open' });
});

test('less room never opens more', () => {
    for (const view of ['class', 'school']) for (const stepKind of ['', 'before', 'stars', 'tell']) {
        const count = (height) => Object.values(directHome({ view, stepKind, room: { width: 1366, height }, facts: { tale: true } }).pieces).filter((p) => p === 'open').length;
        assert.equal(count(360) <= count(498), true, `${view} ${stepKind}`);
        assert.equal(count(660) <= count(900), true, `${view} ${stepKind}`);
    }
});

test('what the teacher opened or folded wins over the moment', () => {
    const own = directHome({ view: 'class', stepKind: 'stars', room: laptop, choices: { road: 'open' } });
    assert.equal(own.pieces.road, 'open');
    assert.equal(own.ownChoices, true);
    assert.equal(directHome({ view: 'class', stepKind: 'before', room: wall, choices: { road: 'small' } }).pieces.road, 'small');
});

test('every piece is always on the page, open or small, and a missing one is not invented', () => {
    for (const view of ['class', 'school']) {
        const { pieces } = directHome({ view, room: { width: 1024, height: 300 }, facts: { tale: true } });
        assert.deepEqual(Object.keys(pieces).sort(), [...HOME_PIECES[view]].sort());
        assert.ok(Object.values(pieces).every((p) => p === 'open' || p === 'small'));
    }
    assert.equal('tale' in directHome({ view: 'school' }).pieces, false);
});

test('weather that has not arrived is not worth the room', () => {
    assert.equal(directHome({ view: 'school', room: wall, facts: { noWeather: true } }).pieces.weather, 'small');
});

test('Roll Call and Award Stars never leave the edge', () => {
    ['', 'before', 'now', 'done'].forEach((stepKind) => assert.deepEqual(directHome({ view: 'class', stepKind }).tools.left.slice(0, 2), ['roll-call', 'award-stars']));
});

test('notes: the weightiest that fit, in page order', () => {
    const { shown, hidden } = directNotes([N.rescue, N.hero, N.bounty, N.soon, N.today], { room: 3, most: 3 });
    assert.deepEqual(shown, [true, false, true, false, true]);
    assert.equal(hidden, 2);
});

test('notes that wait for a press are never tucked away', () => {
    const weights = [N.ready, N.start, 90, N.mustSee, N.hero];
    for (const plan of [{ room: 1, most: 1 }, { room: 1, most: 1, choice: 'small' }, { room: 0, most: 0, least: 200 }]) assert.deepEqual(directNotes(weights, plan).shown, [true, true, true, true, false]);
});

test('during a lesson what is only for later waits behind "more"; opening shows all', () => {
    const plan = directHome({ view: 'class', stepKind: 'stars', room: wall }).notes;
    assert.deepEqual(directNotes([N.today, N.soon, N.hero], plan), { shown: [true, false, false], hidden: 2 });
    assert.deepEqual(directNotes([N.today, N.soon, N.hero], { ...plan, choice: 'open' }), { shown: [true, true, true], hidden: 0 });
});

test('"1 more" never takes the place of the note itself', () => {
    assert.equal(directNotes([80, 70, 60, 50], { room: 4, most: 3 }).hidden, 0);
    assert.deepEqual(directNotes([], { room: 3, most: 3 }), { shown: [], hidden: 0 });
});
