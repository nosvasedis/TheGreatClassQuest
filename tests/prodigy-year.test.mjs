import test from 'node:test';
import assert from 'node:assert/strict';
import { crownStory, joinNames, prodigyHonour, starReasons, yearMonths } from '../features/prodigyYearCore.mjs';

const hero = (id, stars, stats = {}) => ({ id, name: id, stars, stats });

test('the year runs from its first month to June and tells what each month is', () => {
    const months = yearMonths({
        start: new Date(2026, 8, 1), latest: new Date(2026, 10, 1),
        outcomes: new Map([['2026-09', { status: 'read', winners: [hero('a', 3)] }], ['2026-10', { status: 'read', winners: [] }], ['2026-11', { status: 'unread', winners: [] }]])
    });
    assert.equal(months.length, 10);
    assert.deepEqual(months.map((m) => m.state).slice(0, 5), ['crowned', 'empty', 'unread', 'live', 'ahead']);
    assert.equal(months.at(-1).key, '2027-06');
    assert.equal(months[0].short, 'Sep');
});

test('a brand-new year has its first month live, and summer months are added only when reached', () => {
    assert.equal(yearMonths({ start: new Date(2026, 8, 1) })[0].state, 'live');
    const late = yearMonths({ start: new Date(2026, 8, 1), latest: new Date(2027, 6, 1) });
    assert.equal(late.at(-1).key, '2027-08');
    assert.deepEqual(yearMonths({ start: null }), []);
});

test('reasons are added up, most Stars first', () => {
    const rows = starReasons([{ reason: 'respect', stars: 1 }, { reason: 'teamwork', stars: 2 }, { reason: 'respect', stars: 3 }, { reason: '', stars: 5 }]);
    assert.deepEqual(rows.map((r) => [r.key, r.stars]), [['respect', 4], ['teamwork', 2]]);
});

test('the story tells what decided the crown', () => {
    const say = (winners, ranked, extra) => crownStory({ winners, ranked, monthName: 'May', ...extra });
    const a = hero('Ann', 9, { count3: 2, count2: 1 });
    assert.match(say([a], [a, hero('Ben', 7)]), /9 Stars in May, the most in the class/);
    assert.match(say([a], [a, hero('Ben', 9, { count3: 1 })]), /very close.*more big awards/);
    assert.match(say([a], [a, hero('Ben', 9, { count3: 2, count2: 0 })]), /more awards of 2 Stars/);
    assert.match(say([a, hero('Ben', 9)], [a]), /^Both earned 9 Stars/);
    assert.doesNotMatch(say([a], [a], { growth: true }), /\d/);
    assert.equal(joinNames(['A', 'B', 'C']), 'A, B and C');
});

test('honours follow the written work, and say nothing about a month no longer kept', () => {
    assert.equal(prodigyHonour(90).title, 'Ancient Sage');
    assert.equal(prodigyHonour(71).title, 'Learned Hero');
    assert.equal(prodigyHonour(0).title, 'Heroic Spirit');
    assert.equal(prodigyHonour(0, false), null);
});
