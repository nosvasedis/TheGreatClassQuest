import test from 'node:test';
import assert from 'node:assert/strict';
import {
    buildKeepers,
    completedThisMonth,
    orderThroughPortal
} from '../features/crystalPortalCore.mjs';

const at = (day) => new Date(2026, 9, day, 12).getTime();
const party = (id, progress, extra = {}) => ({ id, name: id, logo: '🦊', level: 2, stars: progress, goal: 100, progress, ...extra });

test('the Portal order follows the recorded time, then progress', () => {
    const order = orderThroughPortal([
        party('late', 104, { completedAt: at(9) }),
        party('early', 101, { completedAt: at(3) }),
        party('untimed', 120),
        party('short', 99)
    ], '2026-10');
    assert.deepEqual(order.map((p) => p.id), ['early', 'late', 'untimed']);
    assert.equal(order[0].first, true);
    assert.equal(order[1].first, false);
    assert.deepEqual(order.map((p) => p.order), [1, 2, 3]);
});

test('a completion from another month is not this month\'s', () => {
    assert.equal(completedThisMonth(new Date(2026, 8, 28), '2026-10'), null);
    assert.equal(completedThisMonth({ toMillis: () => at(5) }, '2026-10'), at(5));
    const order = orderThroughPortal([party('a', 100, { completedAt: new Date(2026, 8, 28) })], '2026-10');
    assert.equal(order[0].throughAt, null);
    assert.equal(order[0].first, false);
});

test('keepers count each month once and include this month live', () => {
    const keepers = buildKeepers(
        [party('a', 100), party('b', 50)],
        [{ classId: 'a', monthKey: '2026-09' }, { classId: 'a', monthKey: '2026-10' }, { classId: 'b', monthKey: '2026-09' }],
        ['2026-09', '2026-10'],
        '2026-10'
    );
    assert.equal(keepers[0].id, 'a');
    assert.equal(keepers[0].count, 2);
    assert.equal(keepers[1].count, 1);
    assert.equal(keepers[1].months[1].done, false);
});
