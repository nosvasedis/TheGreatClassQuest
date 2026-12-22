import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    closingMonthKey,
    isMonthlyCounterStale,
    monthStartOf,
    monthIsInCounter, planMonthlyRollover,
} from '../features/monthlyStarsCore.mjs';
import { getClassMonthlyQuestStars } from '../utils.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('monthStartOf uses the local calendar month', () => {
    assert.equal(monthStartOf(new Date(2026, 9, 13)), '2026-10-01');
    assert.equal(monthStartOf(new Date(2026, 0, 31, 23, 59)), '2026-01-01');
});

test('a counter stamped this month is added to as it is', () => {
    const plan = planMonthlyRollover({ monthlyStars: 7, lastMonthlyResetDate: '2026-10-01' }, '2026-10-01');
    assert.deepEqual(plan, { stale: false, base: 7, stamp: {}, archive: null });
});

test("a counter still holding last month's stars is filed and starts again from 0", () => {
    const plan = planMonthlyRollover({ monthlyStars: 21, lastMonthlyResetDate: '2026-09-01' }, '2026-10-01');
    assert.equal(plan.stale, true);
    assert.equal(plan.base, 0);
    assert.deepEqual(plan.stamp, { lastMonthlyResetDate: '2026-10-01' });
    assert.deepEqual(plan.archive, { month: '2026-09', stars: 21 });
});

test('a stale counter from months ago is filed under its own month; an empty one is not filed', () => {
    assert.deepEqual(
        planMonthlyRollover({ monthlyStars: 4, lastMonthlyResetDate: '2026-06-01' }, '2026-10-01').archive,
        { month: '2026-06', stars: 4 },
    );
    const empty = planMonthlyRollover({ monthlyStars: 0, lastMonthlyResetDate: '2026-06-01' }, '2026-10-01');
    assert.equal(empty.stale, true);
    assert.equal(empty.archive, null);
});

test('an unstamped counter already counts as this month: stamped, never wiped (same as the readers)', () => {
    const plan = planMonthlyRollover({ monthlyStars: 9 }, '2026-10-01');
    assert.deepEqual(plan, { stale: false, base: 9, stamp: { lastMonthlyResetDate: '2026-10-01' }, archive: null });
    assert.equal(isMonthlyCounterStale({ monthlyStars: 9 }, '2026-10-01'), false);
    // The board reads it the same way.
    const board = getClassMonthlyQuestStars({}, [{ id: 'a' }], [{ id: 'a', monthlyStars: 9 }], new Date(2026, 9, 5));
    assert.equal(board.studentStars, 9);
});

test('a missing score doc has nothing to roll over', () => {
    assert.deepEqual(planMonthlyRollover(null, '2026-10-01'), { stale: false, base: 0, stamp: {}, archive: null });
});

test('closingMonthKey falls back to the month before when there is no stamp', () => {
    assert.equal(closingMonthKey('2026-09-01', '2026-10-01'), '2026-09');
    assert.equal(closingMonthKey(undefined, '2026-01-01'), '2025-12');
});

test('Star Manager scenario: stars added after the rollover are counted by Team Quest', () => {
    // The Jay-Bees bug (Oct 2026): stars were added to a counter stamped June, so the board
    // counted 0 and the next ordinary award filed them as June. Rolled over first, they count.
    const score = { monthlyStars: 0, lastMonthlyResetDate: '2026-06-01' };
    const plan = planMonthlyRollover(score, '2026-10-01');
    const after = { ...score, ...plan.stamp, monthlyStars: plan.base + 5 };
    const board = getClassMonthlyQuestStars({}, [{ id: 'a' }], [{ id: 'a', ...after }], new Date(2026, 9, 8));
    assert.equal(board.studentStars, 5);
});

test('every write that adds this month\'s stars goes through the monthly rollover', () => {
    const writers = [
        'db/actions/stars.js',
        'db/actions/starManagerWrites.js',
        'db/actions/economy.js',
        'db/actions/showdownStars.js',
        'db/actions/quizOfTheWeek.js',
        'db/actions/quietDragon.js',
        'db/actions/log.js',
        'features/boons.js',
        'features/specialQuestService.js',
    ];
    for (const path of writers) {
        const source = read(path);
        // Only the Special Quest undo may still subtract with a bare increment (it takes back
        // the stars from the month they were given in).
        const bare = source.match(/monthlyStars:\s*increment\((?!-amount\))/g) || [];
        assert.equal(bare.length, 0, `${path} adds to monthlyStars without rolling the month over`);
    }
    assert.match(read('db/actions/fortuneWheelEffects.js'), /rollMonthlyStars\(transaction, studentId, scoreData\)/);
    assert.match(read('db/actions/stars.js'), /const \{ base: currentMonthlyStars, fields: monthStamp \} = scoreData\s*\n\s*\? rollMonthlyStars/);
});

test('stars are taken back from the counter only while it still holds their month', () => {
    assert.equal(monthIsInCounter({ lastMonthlyResetDate: '2026-12-01' }, '2026-12'), true);
    assert.equal(monthIsInCounter({ lastMonthlyResetDate: '2027-01-01' }, '2026-12'), false);
    assert.equal(monthIsInCounter({}, '2026-12'), true, 'no stamp: never filed');
});

test('Star Manager rows are tagged and never adopted as the day\'s Award Stars row', () => {
    const stars = read('db/actions/stars.js');
    const writes = read('db/actions/starManagerWrites.js');
    const add = writes.slice(writes.indexOf('async function addMissedStarsForStudent'), writes.indexOf('export async function addMissedStars'));
    assert.match(add, /source: STAR_MANAGER_SOURCE/);
    assert.match(add, /monthlyStarsChange\(transaction, studentId, scoreData, stars\)/);
    assert.doesNotMatch(add, /today_stars/, 'a Star Manager row never makes a today_stars record');
    assert.match(read('features/starManager.js'), /validateAwardDate\(/);
    assert.match(stars, /!isBonusOnlyAwardLog\(l\) &&\n\s*!isStarManagerAwardLog\(l\) &&/);
    const override = writes.slice(writes.indexOf('export async function setStudentStarCounts'));
    assert.match(override, /rollMonthlyStars\(transaction, studentId, scoreData\)/);
    assert.match(override, /\.\.\.monthStamp,\n\s*monthlyStars: values\.monthly/);
    assert.match(override, /throw new StarCountsChangedError\(\)/, 'a stale form never overwrites fresh stars');
});

test('a new month shows 0 stars until the first award, without touching the saved counter', async () => {
    const { liveMonthlyStars, withLiveMonthlyStars } = await import('../features/monthlyStarsCore.mjs');
    const november = { id: 'a', monthlyStars: 23, totalStars: 90, lastMonthlyResetDate: '2026-11-01' };
    assert.equal(liveMonthlyStars(november, '2026-12-01'), 0);
    assert.equal(liveMonthlyStars(november, '2026-11-01'), 23);
    assert.equal(liveMonthlyStars({ monthlyStars: 4 }, '2026-12-01'), 4, 'no stamp counts as this month');
    assert.equal(liveMonthlyStars(null, '2026-12-01'), 0);
    const view = withLiveMonthlyStars(november, '2026-12-01');
    assert.equal(view.monthlyStars, 0);
    assert.equal(view.totalStars, 90);
    assert.equal(november.monthlyStars, 23, 'the Ceremony still reads November from the real doc');
    assert.equal(withLiveMonthlyStars(november, '2026-11-01'), november);
});
