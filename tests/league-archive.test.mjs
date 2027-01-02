import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { QUEST_LEAGUE_DEFINITIONS } from '../constants.js';
import { getAwardLogMonthlyStarCredit } from '../features/awardLogReasonMeta.js';
import { awardLogMonthKey, buildArchiveMonthEntry, collectArchiveCrossings, compareArchiveMonths, describeArchiveGaps, describeArchiveGoal, describeArchiveSky, describeArchiveStretch, describeChampionLine, describeLaterCorrection, foldArchiveText, formatArchiveStars, getArchiveTrackMax, getArchiveTrackPosition, keepCeremonyResults, listArchiveClosures, listArchiveLostLessons, resolveArchiveHeroStars, sumArchiveLogStarsByStudent, summarizeArchiveLeague, summarizeArchiveMonth } from '../features/leagueArchiveCore.mjs';
import { createArchiveReader, readCeremonyTables } from '../features/leagueArchiveReader.js';
import { ARCHIVE_ICON_NAMES, archiveIcon, archiveIconSheet, leagueIconName } from '../features/questArt/archiveIcons.mjs';
import { WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';
import * as state from '../state.js';
import { ALL, foundHtml, mapParties, mapPartiesHtml, namedParties, notesHtml, ordinal, placeOnMap, sheetHtml, walkedPath } from '../ui/modals/leagueArchiveView.mjs';
import { calculateMonthlyDaysLostForDate, getHistoricalDifficultyForMonth } from '../utils.js';

describe('League archive', () => {
const league = [
    { id: 'owl', name: 'Owls', totalStars: 281, diamondGoal: 185, progress: 151.9, isQuestComplete: false },
    { id: 'dragon', name: 'Dragons', totalStars: 299, diamondGoal: 226, progress: 132.3, isQuestComplete: false },
    { id: 'star', name: 'Stars', totalStars: 162, diamondGoal: 164, progress: 98.8, isQuestComplete: false },
    { id: 'fox', name: 'Foxes', totalStars: 0, diamondGoal: 185, progress: 0, isQuestComplete: false }
];

test('the chart ends at the finish line unless a party ran past it', () => {
    assert.equal(getArchiveTrackMax([40, 99.9]), 100);
    assert.equal(getArchiveTrackMax([]), 100);
    // Past the goal the chart ends at the next stone of the Starward Way, up to the Palace.
    assert.equal(getArchiveTrackMax([151.9, 20]), 175);
    assert.equal(getArchiveTrackMax([103]), 110);
    assert.equal(getArchiveTrackMax([125]), 125);
    assert.equal(getArchiveTrackMax([900]), 200);
    assert.equal(getArchiveTrackPosition(80, 160), 0.5);
    assert.equal(getArchiveTrackPosition(-5, 100), 0);
    assert.equal(getArchiveTrackPosition(900, 160), 1);
    assert.equal(getArchiveTrackPosition(Number.NaN, 100), 0);
});

test('each party gets its last realm and how far it fell short', () => {
    const star = describeArchiveStretch(98.8, 162, 164);
    assert.equal(star.zone.id, 'crystal');
    assert.equal(star.complete, false);
    assert.equal(star.starsShortOfGoal, 2);
    assert.equal(star.next.id, 'portal');

    const slow = describeArchiveStretch(20, 20, 100);
    assert.equal(slow.zone.id, 'bronze');
    assert.equal(slow.next.id, 'silver');
    assert.equal(slow.next.starsShort, 10);

    const done = describeArchiveStretch(152, 281, 185);
    assert.equal(done.complete, true);
    assert.equal(done.next, null);
    assert.equal(done.starsShortOfGoal, 0);
});

test('gaps are the stars needed to match the party ahead, past the goal too', () => {
    const gaps = describeArchiveGaps(league.slice(0, 3));
    assert.equal(gaps.get('owl'), null);
    // Dragons needed 151.9% of 226 = 343.3 stars, they had 299.
    assert.equal(gaps.get('dragon').starsToCatch, 45);
    assert.equal(gaps.get('dragon').name, 'Owls');
    assert.equal(gaps.get('star').starsToCatch, 55);
});

test('a league month in numbers, and how it was won', () => {
    const summary = summarizeArchiveLeague(league);
    assert.equal(summary.parties, 4);
    assert.equal(summary.raced, 3);
    assert.equal(summary.goalsReached, 2);
    assert.equal(summary.totalStars, 742);
    assert.equal(summary.champion.id, 'owl');
    assert.equal(summary.margin, 45);
    assert.equal(describeChampionLine(summary), 'Planted the flag 45★ ahead of Dragons');

    const close = summarizeArchiveLeague([
        { id: 'a', name: 'A', totalStars: 50, diamondGoal: 100, progress: 50 },
        { id: 'b', name: 'B', totalStars: 49, diamondGoal: 100, progress: 49 }
    ]);
    assert.equal(describeChampionLine(close), 'A photo finish: B was only 1★ behind');

    const alone = summarizeArchiveLeague([{ id: 'a', name: 'Solo', totalStars: 5, diamondGoal: 100, progress: 5 }]);
    assert.equal(describeChampionLine(alone), 'Solo raced the road alone');
    assert.equal(describeChampionLine(summarizeArchiveLeague([])), '');

    const completed = summarizeArchiveLeague([{ id: 'a', name: 'A', totalStars: 58, diamondGoal: 58, progress: 100, isQuestComplete: true }]);
    assert.equal(completed.goalsReached, 1);
});

test('stars keep quarters and group thousands', () => {
    assert.equal(formatArchiveStars(1073), '1,073');
    assert.equal(formatArchiveStars(12.25), '12.25');
    assert.equal(formatArchiveStars(undefined), '0');
});

test('award rows count for the month of their own date, once', () => {
    assert.equal(awardLogMonthKey({ date: '28-10-2026' }), '2026-10');
    assert.equal(awardLogMonthKey({ date: '2026-09-03' }), '2026-09');
    assert.equal(awardLogMonthKey({ createdAt: new Date(2026, 10, 2) }), '2026-11');
    const logs = [
        { id: 'a', studentId: 's1', date: '02-10-2026', stars: 2 },
        { id: 'a', studentId: 's1', date: '02-10-2026', stars: 2 }, // read twice
        { id: 'b', studentId: 's1', date: '30-09-2026', stars: 5 }, // Star Manager row for September
        { id: 'c', studentId: 's2', date: '10-10-2026', stars: 0.5 }, // half star
        { id: 'd', studentId: 's2', date: '11-10-2026', reason: 'showdown', stars: 3, appliedStarCredit: 3 },
        { id: 'e', studentId: 's2', date: '12-10-2026', reason: 'wheel_fortune', wheel: { deltaStars: 2 } }
    ];
    assert.deepEqual(sumArchiveLogStarsByStudent(logs, '2026-10', getAwardLogMonthlyStarCredit), { s1: 2, s2: 5.5 });
});

test('a hero\'s month comes from the archived counter, then the live one, then the rows', () => {
    const base = { monthKey: '2026-10', logTotals: { s1: 4 } };
    assert.deepEqual(resolveArchiveHeroStars({ ...base, studentId: 's1', history: { s1: 30 } }), { stars: 30, source: 'history' });
    assert.deepEqual(resolveArchiveHeroStars({ ...base, studentId: 's1', score: { monthlyStars: 27, lastMonthlyResetDate: '2026-10-01' } }), { stars: 27, source: 'counter' });
    assert.deepEqual(resolveArchiveHeroStars({ ...base, studentId: 's1', score: { monthlyStars: 3, lastMonthlyResetDate: '2026-11-01' } }), { stars: 4, source: 'logs' });
});

test('crossings come from quest_history and the class docs, once per month', () => {
    const classes = [{ id: 'c1', difficultyLevel: 2, portalCrossings: { '2026-09': { level: 1, goal: 180, stars: 181 }, '2026-10': { level: 2, goal: 205, stars: 206 } } }];
    const rows = [{ classId: 'c1', monthKey: '2026-10', levelReached: 2, goalTarget: 205, starsEarned: 206 }];
    const all = collectArchiveCrossings(classes, rows);
    assert.equal(all.length, 2);
    // Level 1 in September, Level 2 in October, Level 3 now.
    assert.equal(getHistoricalDifficultyForMonth(classes[0], new Date(2026, 8, 1), all), 0);
    assert.equal(getHistoricalDifficultyForMonth(classes[0], new Date(2026, 9, 1), all), 1);
    assert.equal(getHistoricalDifficultyForMonth(classes[0], new Date(2026, 10, 1), all), 2);
});

test('a party that crossed keeps every star after it, above 100%', () => {
    const crossed = buildArchiveMonthEntry({ heroStars: 250, classBonus: 10, goal: 240, crossing: { goalTarget: 200, starsEarned: 201 } });
    assert.equal(crossed.totalStars, 260);
    assert.equal(crossed.diamondGoal, 200);
    assert.equal(crossed.goalSource, 'crossing');
    assert.equal(crossed.progress, 130);
    assert.equal(crossed.isQuestComplete, true);
    // The stars it had when it stepped through are never lost.
    assert.equal(buildArchiveMonthEntry({ heroStars: 150, crossing: { goalTarget: 200, starsEarned: 201 } }).totalStars, 201);
    // Otherwise the ceremony's locked goal, then the computed one.
    assert.equal(buildArchiveMonthEntry({ heroStars: 90, goal: 120, lockedGoal: 100 }).progress, 90);
    assert.equal(buildArchiveMonthEntry({ heroStars: 90, goal: 120 }).diamondGoal, 120);
});

test('only a party through the Portal climbs into the Crystal Sky', () => {
    assert.equal(describeArchiveSky(130, false).inSky, false);
    assert.equal(describeArchiveSky(100, true).inSky, false);
    const sky = describeArchiveSky(130, true, 260, 200);
    assert.equal(sky.inSky, true);
    assert.equal(sky.mark.id, 'comet');
    assert.equal(sky.next.id, 'crown');
    assert.equal(sky.next.starsShort, 40);
    assert.equal(describeArchiveSky(230, true, 460, 200).palace, true);
});

test('lost lessons are named, and only on the class\'s own days', () => {
    const tueThu = { id: 'c1', scheduleDays: ['2', '4'] };
    const ranges = [{ name: 'Ohi Day', start: '2026-10-28', end: '2026-10-28' }];
    const overrides = [{ classId: 'c1', date: '01-10-2026', type: 'cancelled' }];
    const lost = listArchiveLostLessons(tueThu, '2026-10', ranges, overrides);
    assert.deepEqual(lost, [{ day: '2026-10-01', why: 'Lesson cancelled' }]);
    assert.equal(calculateMonthlyDaysLostForDate(tueThu, ranges, overrides, new Date(2026, 9, 1)), 1);
    const wed = { id: 'c2', scheduleDays: ['3'] };
    assert.deepEqual(listArchiveLostLessons(wed, '2026-10', ranges, []), [{ day: '2026-10-28', why: 'Ohi Day' }]);
});

test('parties that finished side by side are not told a star was missing', () => {
    const pair = [{ id: 'a', name: 'Owls', totalStars: 50, diamondGoal: 100, progress: 50 }, { id: 'b', name: 'Foxes', totalStars: 100, diamondGoal: 200, progress: 50 }];
    assert.equal(describeArchiveGaps(pair).get('b').level, true);
    assert.equal(describeChampionLine(summarizeArchiveLeague(pair)), 'Side by side at the line with Foxes');
    assert.equal(summarizeArchiveMonth(new Map([['A', pair]])).closest.stars, 0);
});

test('two breaks that share a name stay two; days that touch over a weekend are one', () => {
    const day = (start, end = start, name = 'School holiday') => ({ name, start, end });
    const closures = listArchiveClosures([day('2026-11-27'), day('2026-11-02'), day('2026-11-06'), day('2026-11-09'), day('2026-11-14', '2026-11-15', 'Weekend fair'), day('2026-10-28', '2026-11-01', 'Half term')], '2026-11');
    assert.deepEqual(closures.map((c) => [c.from, c.to]), [['2026-11-02', '2026-11-02'], ['2026-11-06', '2026-11-09'], ['2026-11-27', '2026-11-27']]);
    assert.deepEqual(listArchiveClosures([day('2026-12-24', '2027-01-07', 'Christmas')], '2027-01').map((c) => [c.from, c.to]), [['2027-01-01', '2027-01-07']]);
});

test('a goal blames lost lessons only when the class lost one', () => {
    const entry = { goalSource: 'computed', heroes: 10, historicalLevel: 1, goalModifier: 0.9, daysLost: 0, lessonsRan: 8 };
    assert.equal(describeArchiveGoal(entry), '10 heroes at Quest Level 2, set for 8 lessons that month.');
    assert.equal(describeArchiveGoal({ ...entry, daysLost: 1, lessonsRan: 7 }), '10 heroes at Quest Level 2, eased for 1 lost lesson.');
    assert.equal(describeArchiveGoal({ ...entry, goalModifier: 1 }), '10 heroes at Quest Level 2.');
    assert.match(describeArchiveGoal(entry, { june: true }), /June asks every class for half/);
    assert.match(describeArchiveGoal({ ...entry, goalSource: 'ceremony' }), /Ceremony of the Month/);
});

test('a class is compared with its own month before, when it raced both', () => {
    const now = { totalStars: 90, progress: 94.7, rank: 1 };
    assert.deepEqual(compareArchiveMonths(now, { totalStars: 70, progress: 76.2, rank: 3 }), { rankBefore: 3, progressBefore: 76, starsBefore: 70, places: 2, points: 18, trend: 'up' });
    assert.equal(compareArchiveMonths(now, { totalStars: 0, progress: 0, rank: 4 }), null);
    assert.equal(compareArchiveMonths(now, null), null);
});

test('what the ceremony announced stays the result, and later corrections are only told', () => {
    const now = (id, rank, totalStars, more = {}) => ({ id, rank, name: id, questLevel: 'A', totalStars, diamondGoal: 100, progress: totalStars, heroStars: totalStars, classBonus: 0, heroes: 9, historicalLevel: 0, isQuestComplete: false, ...more });
    const recounted = new Map([
        ['A', [now('owls', 1, 95), now('foxes', 2, 90), now('newcomers', 3, 20)]],
        ['B', [now('movers', 1, 50, { questLevel: 'B' }), now('bees', 2, 10, { questLevel: 'B' })]]
    ]);
    const row = (id, rank, score, more = {}) => ({ id, name: id, rank, score, goal: 100, crossed: false, studentStars: score, teamBonus: 0, studentCount: 10, level: 2, ...more });
    const tables = new Map([['A', [row('gone', 4, 5), row('movers', 3, 40), row('owls', 2, 80), row('foxes', 1, 90)]]]);
    const month = keepCeremonyResults(recounted, tables, { leagues: ['A', 'B'] });
    const a = month.get('A');
    assert.deepEqual(a.map((e) => [e.id, e.rank, e.totalStars]), [['foxes', 1, 90], ['owls', 2, 80], ['movers', 3, 40], ['gone', 4, 5], ['newcomers', 5, 20]]);
    assert.equal(a[1].heroes, 10);
    assert.equal(a[1].historicalLevel, 1);
    assert.deepEqual(describeLaterCorrection(a[1]), { stars: 95, rank: 1, starsDiffer: true, rankDiffers: true });
    assert.deepEqual(describeLaterCorrection(a[2]), { stars: 50, rank: null, starsDiffer: true, rankDiffers: false });
    assert.equal(describeLaterCorrection(a[3]), null, 'a class that is gone has nothing to compare');
    assert.equal(describeLaterCorrection(a[4]), null);
    assert.deepEqual(month.get('B').map((e) => [e.id, e.rank]), [['bees', 1]], 'a class is told in one league only');
    // The newcomers have more stars than the class above them: no star was missing.
    assert.equal(describeArchiveGaps(a).get('newcomers'), null);
    // Records that could not be read say nothing about corrections.
    assert.equal(describeLaterCorrection(keepCeremonyResults(recounted, tables, { compare: false }).get('A')[1]), null);
    assert.equal(keepCeremonyResults(recounted, new Map()), recounted);
});

test('the search does not mind accents or capitals', () => {
    assert.equal(foldArchiveText(' Άλφα Café '), 'αλφα cafe');
});
});

describe('League archive reader', () => {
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
});

describe('League archive view', () => {
const entry = (id, rank, progress, more = {}) => ({ id, rank, name: `Class ${id}`, logo: '🦉', questLevel: 'A', totalStars: progress, diamondGoal: 100, progress, heroStars: progress, classBonus: 0, heroes: 10, historicalLevel: 0, daysLost: 0, lessonsScheduled: 8, lessonsRan: 8, goalModifier: 1, isQuestComplete: false, ...more });
const field = [entry('a', 1, 132, { isQuestComplete: true }), entry('b', 2, 88), entry('c', 3, 0)];
const mine = new Set(['b']);

test('places read as people say them', () => {
    assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '103rd']);
});

test('every sign is drawn once, and every league has one of its own', () => {
    const sheet = archiveIconSheet();
    ARCHIVE_ICON_NAMES.forEach((name) => assert.equal(sheet.split(`id="lai-i-${name}"`).length, 2));
    [...sheet.matchAll(/url\(#(lai-\w+)\)/g)].forEach(([, id]) => assert.ok(sheet.includes(`id="${id}"`), id));
    assert.throws(() => archiveIcon('nothing'));
    assert.equal(new Set(QUEST_LEAGUE_DEFINITIONS.map((l) => leagueIconName(l.pickerIcon))).size, QUEST_LEAGUE_DEFINITIONS.length);
});

test('the map shows a whole league, or in all leagues the champions and your own classes', () => {
    const leagues = new Map([['A', field], ['B', [entry('d', 1, 50), entry('e', 2, 40)]]]);
    assert.deepEqual(mapParties(leagues, { league: 'A', mine }).map((e) => e.id), ['a', 'b']);
    assert.deepEqual(mapParties(leagues, { league: ALL, mine }).map((e) => e.id), ['a', 'b', 'd']);
});

test('parties stay inside the picture, apart from each other, and end their walk where they stand', () => {
    const crowd = Array.from({ length: 9 }, (_, i) => entry(`p${i}`, i + 1, 97 - i * 0.2));
    const spots = placeOnMap(crowd, 150);
    assert.equal(spots.size, 9);
    spots.forEach(({ x, y }) => assert.ok(x > 60 && x < WORLD_W - 60 && y > 60 && y < WORLD_H - 60));
    const path = walkedPath(crowd[0], spots.get('p0'));
    assert.deepEqual(path.at(-1), { x: 0, y: 0 });
    assert.ok(path[0].x < 0, 'it sets out from the village in the west');
    const named = namedParties(crowd.map((e) => ({ ...e, rank: 1 })), spots, { mine: new Set(), width: 640 });
    assert.ok(named.size >= 1 && named.size < 9, 'names that would lie on each other wait');
});

test('names typed by people are escaped everywhere', () => {
    const bad = '<img src=x onerror=alert(1)>';
    const rows = [entry('a', 1, 90, { name: bad, logo: bad }), entry('b', 2, 80, { name: bad }), entry('c', 3, 0, { name: bad })];
    const leagues = new Map([['A', rows]]);
    const spots = placeOnMap(rows.slice(0, 2), 86);
    const html = sheetHtml('A', rows, { mine, monthKey: '2026-10', open: 'b' }) + notesHtml({ leagueMap: leagues, league: 'A', mine, closures: [{ name: bad, icon: bad, from: '2026-10-28', to: '2026-10-28' }], monthKey: '2026-10' })
        + mapPartiesHtml(rows.slice(0, 2), spots, { mine, league: 'A', width: 640 }) + foundHtml(leagues, rows, { query: bad, league: 'A', mine, monthKey: '2026-10' }) + foundHtml(leagues, [], { query: bad, league: 'A', mine, monthKey: '2026-10' });
    assert.ok(!html.includes('<img src=x'));
});
});
