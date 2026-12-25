import test from 'node:test';
import assert from 'node:assert/strict';

import * as state from '../state.js';
import { createArchiveReader, readCeremonyResults } from '../features/leagueArchiveReader.js';

const YEAR = '2026-2027';
const cls = { id: 'c1', name: 'Owls', questLevel: 'Junior B', scheduleDays: ['1', '3'], difficultyLevel: 0, teamQuestBonuses: { '2026-10': 10 } };
state.setAllSchoolYears([{ id: YEAR, startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
state.setSchoolYearState({ activeYearKey: YEAR });
state.setAllSchoolClasses([cls, { ...cls, id: 'late', name: 'New class', createdAt: new Date(2026, 10, 5) }]);
state.setAllStudents([
    { id: 'a', classId: 'c1' }, { id: 'b', classId: 'c1' }, { id: 'joined', classId: 'c1', createdAt: new Date(2026, 10, 2) }
]);
state.setAllStudentScores([]);

const reads = (over = {}) => ({
    monthLogs: async () => [{ id: 'l1', studentId: 'b', date: '08-10-2026', stars: 4, reason: 'focus' }],
    managerLogs: async () => [],
    monthTotals: async () => ({ a: 20 }),
    questHistory: async () => [],
    ceremonies: async () => [],
    ...over
});
const quiet = (t) => t.mock.method(console, 'warn', () => {});

test('a month is put together from its own heroes, stars and gifts', async () => {
    const month = await createArchiveReader({ reads: reads() }).month('2026-10');
    const [entry, ...others] = month.byLeague.get('Junior B');
    assert.equal(others.length, 0, 'a class made in November did not race in October');
    assert.equal(entry.heroes, 2, 'a hero who joined in November is not counted in October');
    assert.equal(entry.totalStars, 34);
    assert.equal(entry.diamondGoal, 36);
    assert.equal(entry.rank, 1);
    assert.deepEqual(month.missing, []);
});

test('a month is read once, but one with a failed read says so and is tried again', async (t) => {
    quiet(t);
    let asked = 0;
    let down = true;
    const reader = createArchiveReader({ reads: reads({ monthTotals: async () => { asked += 1; if (down) throw new Error('offline'); return { a: 20 }; } }) });
    const poor = await reader.month('2026-10');
    assert.deepEqual(poor.missing, ['stars']);
    down = false;
    const good = await reader.month('2026-10');
    assert.deepEqual(good.missing, []);
    assert.equal(good.byLeague.get('Junior B')[0].totalStars, 34);
    await reader.month('2026-10');
    assert.equal(asked, 2);
});

test('a read that never answers does not hold the page, and a failed yearly read is not kept', async (t) => {
    quiet(t);
    let asked = 0;
    const reader = createArchiveReader({ patience: 20, reads: reads({ questHistory: () => { asked += 1; return asked === 1 ? new Promise(() => {}) : Promise.resolve([]); } }) });
    assert.deepEqual((await reader.month('2026-10')).missing, ['goals']);
    assert.deepEqual((await reader.month('2026-09')).missing, []);
    await reader.month('2026-10');
    assert.equal(asked, 2, 'the year is read once it could be read');
});

test('only locked or finished ceremonies of this school year count, the first one told', () => {
    const row = (goal, rank) => [{ id: 'c1', goal, rank, score: 30 }];
    const results = readCeremonyResults([
        { status: 'draft', classResults: row(10, 5) },
        { status: 'completed', schoolYearKey: '2025-2026', classResults: row(20, 4) },
        { status: 'locked', schoolYearKey: YEAR, classResults: row(40, 2) },
        { status: 'completed', schoolYearKey: YEAR, classResults: row(50, 3) }
    ], YEAR);
    assert.deepEqual(results.get('c1'), { goal: 40, score: 30, rank: 2 });
});
