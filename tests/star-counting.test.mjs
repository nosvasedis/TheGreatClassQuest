import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTodaysStarsMap, changedTodaysStarIds, clearAllPendingAwards, confirmAwardPending, getPendingAward, isRetryableWriteError, markAwardPending, runAwardWriteInOrder, settleAwardPending, withPendingAwards, withWriteRetries } from '../features/awardPending.mjs';
import { createMonthRowsReader, historySignature, isSettledMonth, staleHistoryIds } from '../features/finishedMonthsCore.mjs';
import { closingMonthKey, isMonthlyCounterStale, monthIsInCounter, monthStartOf, planMonthlyRollover } from '../features/monthlyStarsCore.mjs';
import { applyLinkedChange, monthLogStarsFor, parseCounter, parseIsoDate, parseStarsToAdd, planMonthTarget, recentLessonDays, starsByStudentOnDay, validateAwardDate, validateCounters } from '../features/starManagerCore.mjs';
import { getClassMonthlyQuestStars } from '../utils.js';
import { readdirSync } from 'node:fs';
import { readFileSync } from './helpers/source.mjs';

describe('Finished months', () => {
function world(rowCount = 560) {
    const w = {
        server: Array.from({ length: rowCount }, (_, i) => ({ id: `r${i}`, stars: 1 })),
        device: [], store: new Map(), reads: 0, online: true
    };
    w.marks = { get: (k) => w.store.get(k), set: (k, n) => w.store.set(k, n) };
    w.visit = () => createMonthRowsReader({ marks: w.marks });
    w.request = (extra = {}) => ({
        key: '2026-11', settled: true,
        readServer: async () => {
            if (!w.online) return { rows: structuredClone(w.device), fromServer: false };
            w.reads += w.server.length;
            w.device = structuredClone(w.server);
            return { rows: structuredClone(w.server), fromServer: true };
        },
        readDevice: async () => structuredClone(w.device),
        countServer: async () => {
            if (!w.online) throw new Error('offline');
            w.reads += Math.max(1, Math.ceil(w.server.length / 1000));
            return w.server.length;
        },
        ...extra
    });
    return w;
}

test('a finished month is read once, then checked with a single read', async () => {
    const w = world();
    const read = w.visit();
    await Promise.all([read(w.request()), read(w.request())]);
    assert.equal(w.reads, 560, 'two screens asking together share one read');
    assert.equal((await read(w.request())).length, 560);
    assert.equal(w.reads, 561);
    assert.equal((await w.visit()(w.request())).length, 560);
    assert.equal(w.reads, 562, 'the next visit uses the device copy');
});

test('a row deleted on another device is noticed', async () => {
    const w = world();
    const read = w.visit();
    await read(w.request());
    w.server.pop();
    assert.equal((await read(w.request())).length, 559);
    w.server.pop();
    assert.equal((await w.visit()(w.request())).length, 558);
});

test('a device copy from before the month settled is never trusted', async () => {
    const w = world(3);
    w.device = structuredClone(w.server);
    w.server[0].stars = 2; // raised by a colleague after this device was closed
    assert.equal((await w.visit()(w.request()))[0].stars, 2);
});

test('fresh screens and unsettled months always read in full', async () => {
    const w = world(10);
    const read = w.visit();
    await read(w.request());
    w.server[0].note = 'edited';
    assert.equal((await read(w.request({ fresh: true })))[0].note, 'edited');
    await read(w.request({ key: 'now', settled: false }));
    await read(w.request({ key: 'now', settled: false }));
    assert.equal(w.reads, 40);
    assert.equal(isSettledMonth(2026, 11, new Date(2026, 11, 1, 12).getTime()), false);
    assert.equal(isSettledMonth(2026, 11, new Date(2026, 11, 2, 1).getTime()), true);
});

test('offline answers are used but not remembered, and callers cannot spoil the copy', async () => {
    const w = world(4);
    w.online = false;
    const read = w.visit();
    assert.equal((await read(w.request())).length, 0);
    w.online = true;
    const rows = await read(w.request());
    rows[0].stars = 99;
    rows.pop();
    const again = await read(w.request());
    assert.equal(again.length, 4);
    assert.equal(again[0].stars, 1);
});

test('only a change to earlier months asks for a child\'s totals again', () => {
    const score = { totalStars: 40, monthlyStars: 10, lastMonthlyResetDate: '2026-12-01' };
    const kept = { a: [historySignature(score), 30] };
    const stale = (next) => staleHistoryIds(['a'], new Map([['a', next]]), kept).length === 1;
    assert.equal(stale({ ...score, totalStars: 41.5, monthlyStars: 11.5 }), false, 'a new star');
    assert.equal(stale({ ...score, totalStars: 39 }), true, 'an old star deleted');
    assert.equal(stale({ ...score, historyChangedAt: { toMillis: () => 5 } }), true, 'a star moved between two old months');
    assert.equal(stale({ totalStars: 41, monthlyStars: 1, lastMonthlyResetDate: '2027-01-01' }), true, 'a new month began');
    assert.deepEqual(staleHistoryIds(['a', 'b'], new Map([['a', score]]), kept), ['b']);
});
});

describe('Award pending', () => {

test('a pending award shows on top of the saved rows until it settles', () => {
    clearAllPendingAwards();
    const saved = { a: { stars: 1, reason: 'focus' } };
    const token = markAwardPending('b', 2, 'teamwork');
    assert.deepEqual(withPendingAwards(saved).b, { stars: 2, reason: 'teamwork' });
    assert.equal(withPendingAwards(saved).a.stars, 1);
    assert.equal(settleAwardPending('b', token), true);
    assert.equal(withPendingAwards(saved).b, undefined);
});

test('a pending undo hides the saved stars at once', () => {
    clearAllPendingAwards();
    markAwardPending('a', 0, null);
    assert.equal(withPendingAwards({ a: { stars: 2, reason: 'focus' } }).a, undefined);
});

test('an older save settling never clears a newer tap', () => {
    clearAllPendingAwards();
    const award = markAwardPending('a', 1, 'focus');
    const undo = markAwardPending('a', 0, null);
    assert.equal(settleAwardPending('a', award), false);
    assert.equal(confirmAwardPending('a', award, { stars: 1, reason: 'focus' }), false);
    assert.equal(getPendingAward('a').token, undo);
});

test('a saved award stays shown until the listener brings the same row, then lets go', () => {
    clearAllPendingAwards();
    const token = markAwardPending('a', 1, 'focus');
    // A 2x day: the saved row holds 2 stars although the teacher tapped 1.
    confirmAwardPending('a', token, { stars: 2, reason: 'focus' }, 1000);
    assert.equal(withPendingAwards({}, 1500).a.stars, 2, 'no blink open before the snapshot');
    assert.equal(withPendingAwards({ a: { stars: 2, reason: 'focus' } }, 1600).a.stars, 2);
    assert.equal(getPendingAward('a'), null, 'dropped once the row arrived');
});

test('a saved award gives up waiting for the listener after the grace period', () => {
    clearAllPendingAwards();
    const token = markAwardPending('a', 1, 'focus');
    confirmAwardPending('a', token, { stars: 1, reason: 'focus' }, 0);
    assert.equal(withPendingAwards({}, 20000).a, undefined);
    assert.equal(getPendingAward('a'), null);
});

test('two rows for one student keep the one with stars, in any order', () => {
    const marker = { id: 'w', studentId: 's1', stars: 0, reason: 'welcome_back' };
    const award = { id: 'd', studentId: 's1', stars: 2, reason: 'focus' };
    assert.equal(buildTodaysStarsMap([marker, award]).s1.stars, 2);
    assert.equal(buildTodaysStarsMap([award, marker]).s1.stars, 2);
    assert.equal(buildTodaysStarsMap([award, marker]).s1.docId, 'd');
    assert.equal(buildTodaysStarsMap([marker]).s1.reason, 'welcome_back');
});

test('only students whose stars or reason changed are reported', () => {
    const before = { a: { stars: 1, reason: 'focus' }, b: { stars: 2, reason: 'respect' }, c: { stars: 1, reason: 'focus' } };
    const after = { a: { stars: 1, reason: 'focus', docId: 'x' }, b: { stars: 2, reason: 'teamwork' }, d: { stars: 1, reason: 'focus' } };
    assert.deepEqual(changedTodaysStarIds(before, after).sort(), ['b', 'c', 'd']);
});

test("one student's writes run in order: an undo tapped mid-save waits for the award", async () => {
    const db = { stars: 0 };
    const order = [];
    let releaseAward;
    const award = runAwardWriteInOrder('s1', () => new Promise((resolve) => {
        releaseAward = () => { db.stars = 2; order.push('award'); resolve('award'); };
    }));
    // The undo reads "what is saved" only when it actually runs.
    const undo = runAwardWriteInOrder('s1', async () => { order.push(`undo saw ${db.stars}`); db.stars = 0; return 'undo'; });
    const other = runAwardWriteInOrder('s2', async () => { order.push('other student'); return 'other'; });
    await other;
    assert.deepEqual(order, ['other student'], 'other students are not held up');
    releaseAward();
    assert.equal(await award, 'award');
    assert.equal(await undo, 'undo');
    assert.deepEqual(order, ['other student', 'award', 'undo saw 2']);
    assert.equal(db.stars, 0);
});

test('a failed write does not block the next one for that student', async () => {
    const failed = runAwardWriteInOrder('s3', async () => { throw new Error('offline'); });
    const next = runAwardWriteInOrder('s3', async () => 'ok');
    await assert.rejects(failed, /offline/);
    assert.equal(await next, 'ok');
});

test('contention and dropped connections are retried, real errors are not', async () => {
    assert.equal(isRetryableWriteError({ code: 'aborted' }), true);
    assert.equal(isRetryableWriteError({ code: 'firestore/unavailable' }), true);
    assert.equal(isRetryableWriteError({ code: 'permission-denied' }), false);
    assert.equal(isRetryableWriteError(new Error('Student not found!')), false);

    let calls = 0;
    const result = await withWriteRetries(async () => {
        calls += 1;
        if (calls < 3) throw Object.assign(new Error('busy'), { code: 'aborted' });
        return 'saved';
    }, { sleep: async () => {} });
    assert.equal(result, 'saved');
    assert.equal(calls, 3);

    let denied = 0;
    await assert.rejects(withWriteRetries(async () => {
        denied += 1;
        throw Object.assign(new Error('no'), { code: 'permission-denied' });
    }, { sleep: async () => {} }), /no/);
    assert.equal(denied, 1);
});

test('saves in flight are counted so a stale-build reload can wait for them', async () => {
    globalThis.__GCQ_SAVES_IN_FLIGHT__ = 0;
    let release;
    const run = runAwardWriteInOrder('inflight-1', () => new Promise((resolve) => { release = resolve; }));
    assert.equal(globalThis.__GCQ_SAVES_IN_FLIGHT__, 1);
    const failing = runAwardWriteInOrder('inflight-2', () => Promise.reject(new Error('nope')));
    assert.equal(globalThis.__GCQ_SAVES_IN_FLIGHT__, 2);
    await failing.catch(() => {});
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(globalThis.__GCQ_SAVES_IN_FLIGHT__, 1);
    release({ stars: 1 });
    await run;
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(globalThis.__GCQ_SAVES_IN_FLIGHT__, 0);
});
});

describe('Award log credit', () => {
test('wheel star blessing contributes star credit', async () => {
  const { getAwardLogMonthlyStarCredit, shouldShowInStarAwardLog } = await import('../features/awardLogReasonMeta.js');
  const log = {
    reason: 'wheel_fortune',
    stars: 0,
    appliedStarCredit: 1,
    wheel: { deltaStars: 1, deltaGold: 0 }
  };

  assert.equal(getAwardLogMonthlyStarCredit(log), 1);
  assert.equal(shouldShowInStarAwardLog(log), true);
});

test('wheel gold blessing has no star credit and is hidden from star award logs', async () => {
  const { getAwardLogGoldCredit, getAwardLogMonthlyStarCredit, isWheelGoldOnlyAwardLog, shouldShowInStarAwardLog } = await import('../features/awardLogReasonMeta.js');
  const log = {
    reason: 'wheel_fortune',
    stars: 0,
    appliedStarCredit: 0,
    wheel: { deltaStars: 0, deltaGold: 15 }
  };

  assert.equal(getAwardLogMonthlyStarCredit(log), 0);
  assert.equal(getAwardLogGoldCredit(log), 15);
  assert.equal(isWheelGoldOnlyAwardLog(log), true);
  assert.equal(shouldShowInStarAwardLog(log), false);
});
});

describe('Star manager', () => {
test('stars each: half steps between 0.5 and 10', () => {
    assert.equal(parseStarsToAdd('1'), 1);
    assert.equal(parseStarsToAdd('1.3'), 1.5);
    assert.equal(parseStarsToAdd('0'), null);
    assert.equal(parseStarsToAdd('11'), null);
    assert.equal(parseStarsToAdd('abc'), null);
    assert.equal(parseCounter('-1'), null);
    assert.equal(parseCounter(''), null);
    assert.equal(parseCounter('2.24'), 2);
});

test('impossible dates are refused instead of rolling over', () => {
    assert.equal(parseIsoDate('2026-04-31'), null);
    assert.equal(parseIsoDate('2026-11-03').getDate(), 3);
});

test('award day: not in the future, not last school year, today flagged', () => {
    const now = new Date(2026, 10, 5, 21, 0);
    const yearStart = new Date(2026, 8, 1);
    assert.equal(validateAwardDate('2026-11-06', { now, yearStart }).ok, false);
    assert.equal(validateAwardDate('2026-08-30', { now, yearStart }).ok, false);
    assert.equal(validateAwardDate('2026-11-05', { now, yearStart }).isToday, true);
    const tue = validateAwardDate('2026-11-03', { now, yearStart });
    assert.equal(tue.ok, true);
    assert.equal(tue.isToday, false);
});

test('a dated row credits the month it belongs to', () => {
    const now = new Date(2026, 10, 5);
    assert.equal(planMonthTarget(new Date(2026, 10, 3), {}, now).kind, 'current');
    assert.equal(planMonthTarget(new Date(2026, 9, 27), { lastMonthlyResetDate: '2026-10-01' }, now).kind, 'counter');
    const old = planMonthTarget(new Date(2026, 9, 27), { lastMonthlyResetDate: '2026-11-01' }, now);
    assert.deepEqual(old, { kind: 'history', monthKey: '2026-10' });
});

test('counters stay nested: today ≤ month ≤ year', () => {
    assert.equal(validateCounters({ today: 2, monthly: 1, total: 5 }).ok, false);
    assert.equal(validateCounters({ today: 0, monthly: 6, total: 5 }).ok, false);
    assert.deepEqual(validateCounters({ today: '1', monthly: '4.5', total: '20' }).values, { today: 1, monthly: 4.5, total: 20 });
});

test('a star added to today also lands in the month and the year when linked', () => {
    const c = { today: 1, monthly: 4, total: 20 };
    assert.deepEqual(applyLinkedChange(c, 'today', 2), { today: 2, monthly: 5, total: 21 });
    assert.deepEqual(applyLinkedChange(c, 'monthly', 3), { today: 1, monthly: 3, total: 19 });
    assert.deepEqual(applyLinkedChange(c, 'today', 2, false), { today: 2, monthly: 4, total: 20 });
    assert.deepEqual(applyLinkedChange(c, 'total', 25), { today: 1, monthly: 4, total: 25 });
});

test('day and month sums from the star log', () => {
    const rows = [
        { studentId: 'a', date: '03-11-2026', stars: 2 },
        { studentId: 'a', date: '03-11-2026', stars: 1 },
        { studentId: 'b', date: '04-11-2026', stars: 1 },
        { studentId: 'a', date: '30-10-2026', stars: 5 },
    ];
    const day = starsByStudentOnDay(rows, '03-11-2026');
    assert.equal(day.a.stars, 3);
    assert.equal(day.b, undefined);
    assert.deepEqual(monthLogStarsFor(rows, 'a', new Date(2026, 10, 5)), { stars: 3, count: 2 });
});

test('recent lesson days skip today and stop at the school year start', () => {
    const now = new Date(2026, 8, 10); // Thu 10 Sep 2026
    const tuesdays = (d) => d.getDay() === 2;
    const days = recentLessonDays(tuesdays, { now, yearStart: new Date(2026, 8, 1) });
    assert.deepEqual(days.map((d) => d.getDate()), [8, 1]);
});
});

describe('Monthly stars', () => {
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
    // A bare increment on a counter still holding last month files the new stars under last month. The only places
    // allowed one have just checked which month the counter holds (or are the rollover itself).
    const allowed = { 'db/actions/monthlyStars.js': 1, 'db/actions/stars.js': 1, 'db/actions/starManagerWrites.js': 1, 'features/specialQuestService.js': 1 };
    const found = {};
    for (const folder of ['db', 'features', 'ui', 'utils']) {
        for (const file of readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true })) {
            if (!/\.m?js$/.test(file)) continue;
            const path = `${folder}/${file.replaceAll('\\', '/')}`;
            const bare = read(path).match(/monthlyStars\s*[:=]\s*increment\(/g);
            if (bare) found[path] = bare.length;
        }
    }
    assert.deepEqual(found, allowed);
});

test('stars are taken back from the counter only while it still holds their month', () => {
    assert.equal(monthIsInCounter({ lastMonthlyResetDate: '2026-12-01' }, '2026-12'), true);
    assert.equal(monthIsInCounter({ lastMonthlyResetDate: '2027-01-01' }, '2026-12'), false);
    assert.equal(monthIsInCounter({}, '2026-12'), true, 'no stamp: never filed');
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
});

describe('Hero skill bonus', () => {
test('star bonus skills add once per positive qualifying award event', async () => {
  const { calculateSkillBonus } = await import('../features/heroSkillTree.js');

  const result = calculateSkillBonus('Sage', ['sage_3b'], 'creativity', 3);

  assert.equal(result.extraStars, 1);
  assert.equal(3 + result.extraStars, 4);
});

test('star bonus skills subtract once when a qualifying award event is reverted', async () => {
  const { calculateSkillBonus } = await import('../features/heroSkillTree.js');

  const result = calculateSkillBonus('Sage', ['sage_3b'], 'creativity', -3);

  assert.equal(result.extraStars, -1);
  assert.equal(-3 + result.extraStars, -4);
});

test('star bonus skills do not apply to non-matching reasons', async () => {
  const { calculateSkillBonus } = await import('../features/heroSkillTree.js');

  const result = calculateSkillBonus('Sage', ['sage_3b'], 'teamwork', 3);

  assert.equal(result.extraStars, 0);
});
});
