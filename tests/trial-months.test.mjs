import test from 'node:test';
import assert from 'node:assert/strict';
import { EARLIER, createTrialMonths, liveSince, monthBounds, monthRoad, monthsText } from '../features/trialMonthsCore.mjs';

const now = new Date(2026, 11, 26, 10);
const start = new Date(2026, 8, 1);

test('only months wholly inside the last three months cost nothing; the cut month waits like an older one', () => {
    assert.equal(liveSince(now).getMonth(), 8);
    const road = monthRoad({ start, now });
    assert.deepEqual(road.map((m) => [m.key, m.live]), [['2026-12', true], ['2026-11', true], ['2026-10', true], ['2026-09', false]]);
    assert.equal(monthRoad({ start, now, withEarlier: true }).at(-1).key, EARLIER);
    assert.equal(monthRoad({ start, now, extra: ['2027-01'] })[0].key, '2027-01');
});

test('a month is read from its first day up to the next month', () => {
    assert.deepEqual(monthBounds('2026-12'), { from: '2026-12-01', to: '2027-01-01' });
    assert.deepEqual(monthBounds(EARLIER, start), { from: '', to: '2026-09-01' });
});

test('the months are named the way a person would say them', () => {
    assert.equal(monthsText(['2026-12']), 'December');
    assert.equal(monthsText(['2026-12', '2026-10', '2026-11']), 'October to December');
    assert.equal(monthsText(['2027-01', '2026-12']), 'December to January');
    assert.equal(monthsText(['2026-12', '2026-09', '2026-11']), 'September, November and December');
});

test('a month is read once, for its own class, even when asked twice at the same time', async () => {
    const asked = [];
    const months = createTrialMonths({ readMonth: async (q) => { asked.push(`${q.classId} ${q.key}`); return [{ id: 'a', date: '2026-09-10' }]; } });
    await Promise.all([months.open('c1', '2026-09'), months.open('c1', '2026-09')]);
    await months.open('c1', '2026-09');
    assert.deepEqual(asked, ['c1 2026-09']);
    assert.equal(months.has('c2', '2026-09'), false);
});

test('a month that failed is not kept, so it can be tried again', async () => {
    let calls = 0;
    const months = createTrialMonths({ readMonth: async () => { calls += 1; if (calls === 1) throw new Error('offline'); return []; } });
    await assert.rejects(months.open('c1', '2026-09'));
    assert.equal(months.has('c1', '2026-09'), false);
    assert.equal(months.isReading('c1', '2026-09'), false);
    await months.open('c1', '2026-09');
    assert.equal(months.has('c1', '2026-09'), true);
});

test('corrected, moved, added and deleted marks reach the kept months without another read', async () => {
    let calls = 0;
    const months = createTrialMonths({ readMonth: async ({ key }) => { calls += 1; return key === '2026-09' ? [{ id: 'a', date: '2026-09-10', scoreNumeric: 60, title: 'Unit 1' }, { id: 'b', date: '2026-09-10' }] : []; } });
    await months.open('c1', '2026-09');
    await months.open('c1', '2026-08');
    months.note({ classId: 'c1', saved: [{ id: 'a', date: '2026-09-10', scoreNumeric: 80 }], removed: ['b'] });
    assert.deepEqual(months.rows('c1', '2026-09'), [{ id: 'a', date: '2026-09-10', scoreNumeric: 80, title: 'Unit 1' }]);
    months.note({ classId: 'c1', saved: [{ id: 'a', date: '2026-08-30', scoreNumeric: 80 }, { id: 'n', date: '2026-07-01' }] });
    assert.equal(months.rows('c1', '2026-09').length, 0);
    assert.equal(months.find('a').title, 'Unit 1');
    assert.equal(months.has('c1', '2026-07'), false, 'a month nobody opened must not look complete');
    assert.equal(calls, 2);
});

test('a mark saved while its month is on the way is not lost', async () => {
    let send;
    const months = createTrialMonths({ readMonth: () => new Promise((resolve) => { send = resolve; }) });
    const job = months.open('c1', '2026-09');
    months.note({ classId: 'c1', saved: [{ id: 'a', date: '2026-09-10', scoreNumeric: 90 }], removed: ['b'] });
    send([{ id: 'a', date: '2026-09-10', scoreNumeric: 50 }, { id: 'b', date: '2026-09-11' }]);
    assert.deepEqual((await job).map((r) => [r.id, r.scoreNumeric]), [['a', 90]]);
});

test('earlier edits and both directions across a mid-month opening day keep one complete mark', async () => {
    const year = new Date(2026, 8, 12);
    const months = createTrialMonths({ getStart: () => year, readMonth: async ({ key, bounds }) => {
        if (key === EARLIER) return [{ id: 'm', date: '2026-08-20', scoreNumeric: 50, title: 'Paper' }];
        assert.equal(bounds.from, '2026-09-12');
        return [];
    } });
    await months.open('A', EARLIER); await months.open('A', '2026-09');
    months.note({ classId: 'A', saved: [{ id: 'm', date: '2026-08-20', scoreNumeric: 90 }] });
    assert.equal(months.rows('A', EARLIER)[0].scoreNumeric, 90);
    months.note({ classId: 'A', saved: [{ id: 'm', date: '2026-09-12' }] });
    assert.deepEqual(months.rows('A', EARLIER), []);
    assert.equal(months.rows('A', '2026-09')[0].title, 'Paper');
    months.note({ classId: 'A', saved: [{ id: 'm', date: '2026-09-11' }] });
    assert.equal(months.rows('A', EARLIER)[0].scoreNumeric, 90);
    assert.deepEqual(months.rows('A', '2026-09'), []);
});

test('a late read cannot restore marks after clear or remove the next session’s pending read', async () => {
    const fulfill = [];
    let scope = 0;
    const m = createTrialMonths({ getScope: () => scope, readMonth: () => new Promise(r => fulfill.push(r)) });
    const first = m.open('A', '2026-09'); m.clear();
    const next = m.open('A', '2026-09');
    fulfill[0]([{ id: 'old' }]); assert.deepEqual(await first, []);
    assert.equal(m.isReading('A', '2026-09'), true);
    fulfill[1]([{ id: 'fresh' }]); await next;
    assert.ok(m.find('fresh')); scope++; assert.equal(m.find('fresh'), null);
});
