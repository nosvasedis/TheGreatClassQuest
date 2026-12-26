import test from 'node:test';
import assert from 'node:assert/strict';

import * as state from '../state.js';
import { createArchiveReader, readCeremonyTables } from '../features/leagueArchiveReader.js';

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

test('the first ceremony held in a league gives its standings, and only real ones count', () => {
    const rows = (rank) => [{ id: 'c1', goal: 40, rank, score: 30 }];
    const at = (seconds) => ({ seconds });
    const base = { status: 'completed', schoolYearKey: YEAR, questLeague: 'Junior B', mode: 'classic_arena' };
    const tables = readCeremonyTables([
        { ...base, status: 'draft', lockedAt: at(1), classResults: rows(5) },
        { ...base, schoolYearKey: '2025-2026', lockedAt: at(2), classResults: rows(4) },
        { ...base, lockedAt: at(9), classResults: rows(3) },
        { ...base, classResults: rows(6) },
        { ...base, status: 'locked', lockedAt: at(5), classResults: rows(2) },
        { ...base, lockedAt: at(3), classResults: [{ id: 'c1', score: 30 }] },
        { ...base, questLeague: 'Pre-Junior', mode: 'growth_festival', lockedAt: at(3), classResults: rows(1) }
    ], YEAR);
    assert.deepEqual([...tables].map(([league, [row]]) => [league, row.rank]), [['Junior B', 2]]);
});

test('an old month keeps what its ceremony announced', async (t) => {
    const told = [{ status: 'completed', schoolYearKey: YEAR, questLeague: 'Junior B', mode: 'classic_arena', classResults: [{ id: 'c1', name: 'Owls', goal: 40, score: 28, rank: 1, crossed: false, studentStars: 18, teamBonus: 10, studentCount: 3 }] }];
    const [entry] = (await createArchiveReader({ reads: reads({ ceremonies: async () => told }) }).month('2026-10')).byLeague.get('Junior B');
    assert.deepEqual([entry.totalStars, entry.diamondGoal, entry.progress, entry.heroes], [28, 40, 70, 3]);
    assert.equal(entry.recount.stars, 34);
    quiet(t);
    const unread = await createArchiveReader({ reads: reads({ ceremonies: async () => { throw new Error('offline'); } }) }).month('2026-10');
    assert.deepEqual(unread.missing, ['ceremony']);
});

test('a later transfer does not move an earlier class’s stars, even after the hero left the live roster', async () => {
    const classes = state.get('allSchoolClasses'), heroes = state.get('allStudents');
    try {
        state.setAllSchoolClasses([cls, { ...cls, id: 'c2', teamQuestBonuses: {} }]);
        state.setAllStudents([{ id: 'moved', classId: 'c2' }]);
        const logs = [
            { id: 'l', studentId: 'moved', classId: 'c1', stars: 4, date: '08-10-2026' },
            { id: 'gone', studentId: 'gone', classId: 'c1', stars: 2, date: '09-10-2026' }
        ];
        const source = reads({ monthLogs: async () => logs, managerLogs: async () => [logs[0]], monthTotals: async () => ({ moved: 20 }) });
        const month = () => createArchiveReader({ reads: source }).month('2026-10');
        const entries = (await month()).byLeague.get('Junior B');
        assert.equal(entries.find((c) => c.id === 'c1').totalStars, 32);
        assert.equal(entries.find((c) => c.id === 'c2').totalStars, 0);
        logs.push({ id: 'x', studentId: 'moved', classId: 'c2', stars: 7, date: '27-10-2026' });
        const split = (await month()).byLeague.get('Junior B');
        assert.equal(split.find((c) => c.id === 'c1').totalStars, 16);
        assert.equal(split.find((c) => c.id === 'c2').totalStars, 7);
        assert.ok(split.every((c) => c.partialStarAllocation));
    } finally { state.setAllSchoolClasses(classes); state.setAllStudents(heroes); }
});
