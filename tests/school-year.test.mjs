import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from '../scripts/backfill-school-year-data.cjs';
import { configFrom, createStore } from '../scripts/school-year-repair-target.cjs';
import { doesClassMeetOnDate, getClassDayChronicleInsight } from '../utils.js';
import { getScheduledActiveClasses, getSchoolYearStartMonthDate, getViewableCompletedMonthStart, hasSchoolYearBegun, isGameplaySeasonLive, isGameplaySeasonLiveFromAppState } from '../utils/schoolYear.js';
import { getSchoolYearOpeningDay, isBeforeSchoolYearOpening, resetSchoolYearOpeningDay, setSchoolYearOpeningDay } from '../utils/schoolYearOpening.mjs';
import { getLiveYearGold, isCarriedPriorYearGold, sumLiveYearGold } from '../utils/yearGold.js';
import { getYearScopedHeroOfDayWins, nextHeroOfDayWinWrite } from '../utils/yearLegend.js';
import { readFileSync } from './helpers/source.mjs';

describe('School year opening day', () => {
// A Friday class — the reported case (lessons began Friday 18 September 2026).
const FRIDAY_CLASS = [{ id: 'c1', name: 'Junior B', scheduleDays: ['5'], status: 'active' }];

test('with no opening day set, nothing is before term', () => {
    resetSchoolYearOpeningDay();
    assert.equal(getSchoolYearOpeningDay(), null);
    assert.equal(isBeforeSchoolYearOpening('2026-09-17'), false);
    assert.equal(isBeforeSchoolYearOpening(new Date(2020, 0, 1)), false);
});

test('opening day accepts ISO, DD-MM-YYYY, slashes and Date objects', () => {
    setSchoolYearOpeningDay('2026-09-18');
    assert.ok(getSchoolYearOpeningDay() instanceof Date);
    assert.equal(isBeforeSchoolYearOpening('2026-09-17'), true);
    assert.equal(isBeforeSchoolYearOpening('2026-09-18'), false);
    assert.equal(isBeforeSchoolYearOpening('2026-09-25'), false);
    assert.equal(isBeforeSchoolYearOpening('2026-09-18T14:00:00'), false);
    assert.equal(isBeforeSchoolYearOpening('17-09-2026'), true);
    assert.equal(isBeforeSchoolYearOpening('17/09/2026'), true);
    assert.equal(isBeforeSchoolYearOpening(new Date(2026, 8, 10)), true);
    assert.equal(isBeforeSchoolYearOpening(new Date(2026, 8, 30)), false);
});

test('invalid values clear the bound instead of throwing', () => {
    setSchoolYearOpeningDay('2026-09-18');
    setSchoolYearOpeningDay('not a date');
    assert.equal(getSchoolYearOpeningDay(), null);
    setSchoolYearOpeningDay('2026-02-30');
    assert.equal(getSchoolYearOpeningDay(), null);
    setSchoolYearOpeningDay(null);
    assert.equal(getSchoolYearOpeningDay(), null);
});

test('class-day predicates ignore dates before the opening day', () => {
    setSchoolYearOpeningDay('2026-09-18');

    // Monday 7 September is not a class day at all…
    assert.equal(doesClassMeetOnDate('c1', '07-09-2026', FRIDAY_CLASS, [], [], {}), false);
    // …Friday 11 September is on the schedule but still before the opening day…
    assert.equal(doesClassMeetOnDate('c1', '11-09-2026', FRIDAY_CLASS, [], [], {}), false);
    // …and Friday 18 September itself is the first real lesson.
    assert.equal(doesClassMeetOnDate('c1', '18-09-2026', FRIDAY_CLASS, [], [], {}), true);

    assert.equal(getClassDayChronicleInsight('c1', '11-09-2026', FRIDAY_CLASS, [], [], {}).kind, 'before_term');
    assert.equal(getClassDayChronicleInsight('c1', '18-09-2026', FRIDAY_CLASS, [], [], {}).kind, 'lesson');
    assert.equal(getClassDayChronicleInsight('c1', '21-09-2026', FRIDAY_CLASS, [], [], {}).kind, 'off_schedule');

    resetSchoolYearOpeningDay();
});

test('a one-off lesson before the opening day still wins, like an after-term one', () => {
    setSchoolYearOpeningDay('2026-09-18');
    const oneOff = [{ date: '11-09-2026', classId: 'c1', type: 'one-time' }];
    assert.equal(doesClassMeetOnDate('c1', '11-09-2026', FRIDAY_CLASS, oneOff, [], {}), true);
    resetSchoolYearOpeningDay();
});

test('the bound follows the active year, and stays off while the year is sealed', async () => {
    const appState = await import('../state.js');

    appState.setSchoolYearState({ rolloverStatus: 'active', activeYearKey: '2026-2027' });
    appState.setAllSchoolYears([{ id: '2026-2027', startsAt: '2026-09-18' }]);
    assert.equal(getSchoolYearOpeningDay()?.getDate(), 18);

    // Between years the active key already points at NEXT year, whose start is in the
    // future — applying it then would blank out the just-finished year, so it is skipped.
    appState.setSchoolYearState({
        rolloverStatus: 'september_setup',
        activeYearKey: '2027-2028',
        nextYearKey: '2028-2029'
    });
    assert.equal(getSchoolYearOpeningDay(), null);

    resetSchoolYearOpeningDay();
});
});

describe('School year gold archive', () => {

const lastClosed = { lastClosedYearKey: '2025-2026', activeYearKey: '2026-2027' };

test('carried gold from a closed year is not live this year', () => {
    assert.equal(isCarriedPriorYearGold({ gold: 11033, totalStars: 0, monthlyStars: 0 }, lastClosed), true);
    assert.equal(getLiveYearGold({ gold: 11033, totalStars: 0, monthlyStars: 0 }, lastClosed), 0);
    assert.equal(sumLiveYearGold([
        { gold: 8000, totalStars: 0, monthlyStars: 0 },
        { gold: 3033, totalStars: 0, monthlyStars: 0 }
    ], lastClosed), 0);
});

test('gold earned this year stays live after a previous year was closed', () => {
    assert.equal(isCarriedPriorYearGold({ gold: 40, totalStars: 12, monthlyStars: 4 }, lastClosed), false);
    assert.equal(getLiveYearGold({ gold: 40, totalStars: 12, monthlyStars: 4 }, lastClosed), 40);
    assert.equal(sumLiveYearGold([
        { gold: 40, totalStars: 12, monthlyStars: 4 },
        { gold: 7, totalStars: 3, monthlyStars: 3 }
    ], lastClosed), 47);
});

test('gold is live when no school year has been closed yet', () => {
    const firstYear = { lastClosedYearKey: null, activeYearKey: '2026-2027' };
    assert.equal(isCarriedPriorYearGold({ gold: 18, totalStars: 0, monthlyStars: 0 }, firstYear), false);
    assert.equal(getLiveYearGold({ gold: 18, totalStars: 0, monthlyStars: 0 }, firstYear), 18);
});
});

describe('School year repair target', () => {
const project = 'demo-repair';
const school = 'school-b';
const closingYear = '2030-2031';
const env = { GCQ_FIREBASE_PROJECT: project, GCQ_SCHOOL_ID: school, GCQ_CLOSING_YEAR: closingYear };
const fullEnv = { ...env, GCQ_NEXT_YEAR: '2031-2032', GCQ_CLOSING_START_DATE: '2030-09-01', GCQ_CLOSING_END_DATE: '2031-06-30', GCQ_NEXT_START_DATE: '2031-09-01', GCQ_NEXT_END_DATE: '2032-06-30' };
const base = 'projects/' + project + '/databases/(default)/documents/';
const confirm = '--apply=' + project + '/' + school + '/' + closingYear + '/';
const sv = (stringValue) => ({ stringValue });
function mock(target = env, { registry = 200, registryName, status = 'active', legacyClass = true, injected, activeYear = closingYear, stateStatus = 200, studentYear = closingYear } = {}) {
  const calls = [];
  const root = 'artifacts/' + target.GCQ_SCHOOL_ID + '/public/data/';
  const reg = 'schools/' + target.GCQ_SCHOOL_ID;
  const response = (body, code = 200) => ({ ok: code === 200, status: code, json: async () => body });
  const doc = (suffix, fields = {}) => ({ name: base + root + suffix, fields });
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    assert.equal(url.origin, 'https://firestore.googleapis.com');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer synthetic');
    assert.ok(url.pathname.startsWith('/v1/' + base));
    const path = decodeURIComponent(url.pathname.slice(('/v1/' + base).length));
    calls.push({ path, params: url.searchParams, ...options });
    if (path === reg && !options.method) return response({ name: registryName || base + reg, fields: { status: sv(status) } }, registry);
    assert.ok(path.startsWith(root), 'no other school is read or changed');
    if (options.method === 'PATCH') return response({});
    const collection = path.slice(root.length);
    if (collection === 'school_year_state/current') return response(doc(collection, { activeYearKey: sv(activeYear) }), stateStatus);
    if (collection === 'students') return response({ documents: injected ? [injected] : [doc('students/new kid', { createdBy: sv('fixture'), activeSchoolYearKey: sv(studentYear) }), doc('students/existing')] });
    if (collection === 'student_scores') return response({ documents: [doc('student_scores/existing', { gold: { integerValue: '123' } })] });
    if (collection === 'classes') return response({ documents: legacyClass ? [doc('classes/fixture')] : [] });
    return response({});
  };
  return { calls, root, fetchImpl, run: (args = []) => main({ env: target, args, fetchImpl, token: async () => 'synthetic', log() {} }) };
}

test('bad target, invalid dates and ambiguous apply fail before authentication or I/O', async () => {
  for (const [changes, args] of [
    [{ GCQ_SCHOOL_ID: '' }, []], [{ GCQ_SCHOOL_ID: '../other' }, []], [{ GCQ_SCHOOL_ID: ' School-b' }, []],
    [{ GCQ_FIREBASE_PROJECT: '' }, []], [{ GCQ_FIREBASE_PROJECT: 'demo-repair/other' }, []], [{ GCQ_CLOSING_YEAR: '2030-2090' }, []],
    [{}, ['--apply']], [{}, ['--unknown']], [{}, [confirm.replace(school, 'school-a') + 'scores']],
    [{}, [confirm.replace(project, 'another-project') + 'scores']], [{}, [confirm + 'scores', '--dry-run']],
    [{}, [confirm + 'full']], [{}, [confirm + 'scores', '--full-backfill']], [{ GCQ_NEXT_END_DATE: '2032-02-31' }, ['--full-backfill']]
  ]) {
    let calls = 0;
    await assert.rejects(main({ env: { ...fullEnv, ...changes }, args, token() { calls++; }, fetchImpl() { calls++; }, log() {} }));
    assert.equal(calls, 0);
  }
});

test('missing/inactive/mismatched registry or permission does not read or write any school data', async () => {
  for (const options of [{ registry: 404 }, { registry: 403 }, { status: 'suspended' }, { registryName: base + 'schools/school-a' }]) {
    const m = mock(env, options);
    await assert.rejects(m.run([confirm + 'scores']));
    assert.deepEqual(m.calls.map((c) => c.path), ['schools/school-b']);
  }
});

test('founding fallback is explicit, only on registry 404, and needs evidence in that exact root', async () => {
  const legacy = { ...env, GCQ_SCHOOL_ID: 'great-class-quest' };
  const yes = mock(legacy, { registry: 404 });
  assert.equal((await yes.run()).dryRun, true);
  assert.deepEqual(yes.calls.slice(0, 2).map((c) => c.path), ['schools/great-class-quest', yes.root + 'classes']);
  const empty = mock(legacy, { registry: 404, legacyClass: false });
  await assert.rejects(empty.run(), /cannot verify/);
  const denied = mock(legacy, { registry: 403 });
  await assert.rejects(denied.run(), /403/);
  assert.equal(denied.calls.length, 1);
});

test('default preview has no PATCH, even with ambient full-backfill values present', async () => {
  const m = mock(fullEnv);
  const result = await m.run();
  assert.equal(result.dryRun, true);
  assert.equal(result.missingScores, 1);
  assert.equal(result.schoolYearDocs, 0);
  assert.deepEqual(m.calls.map((c) => c.path), ['schools/school-b', m.root + 'school_year_state/current', m.root + 'students', m.root + 'student_scores']);
});

test('support apply only creates missing score with create-only precondition, not year state, students or existing scores', async () => {
  const m = mock();
  await m.run([confirm + 'scores']);
  const writes = m.calls.filter((c) => c.method === 'PATCH');
  assert.deepEqual(writes.map((c) => c.path), [m.root + 'student_scores/new kid']);
  assert.equal(writes[0].params.get('currentDocument.exists'), 'false');
  assert.deepEqual(JSON.parse(writes[0].body).fields.createdBy, sv('fixture'));
});

test('all full-mode paths are scoped; preview does not write and full apply still supports historical backfill', async () => {
  const m = mock(fullEnv);
  const summary = await m.run(['--full-backfill']);
  assert.equal(summary.classesTagged, 1);
  assert.ok(m.calls.every((c) => !c.method));
  const result = await m.run(['--full-backfill', confirm + 'full']);
  assert.equal(result.schoolYearDocs, 3);
  assert.ok(m.calls.some((c) => c.method === 'PATCH' && c.path === m.root + 'school_year_state/current'));
  assert.ok(m.calls.some((c) => c.method === 'PATCH' && c.path === m.root + 'classes/fixture'));
});

test('list rejects crossed collection/project/school before a name becomes a write; patch checks independently', async () => {
  const m = mock();
  const cfg = configFrom(env, [confirm + 'scores']);
  const store = createStore(cfg, m.fetchImpl, async () => 'synthetic');
  const valid = base + m.root + 'students/fixture';
  await assert.rejects(store.patch('students', valid, { x: sv('x') }), /Unverified/);
  await store.verify();
  for (const bad of [valid.replace(school, 'school-a'), valid.replace(project, 'other-project'), valid.replace('/students/', '/classes/'), valid + '/deep/path', valid.replace('fixture', '..'), 'https://wrong.invalid']) {
    await assert.rejects(store.patch('students', bad, { x: sv('x') }));
    const wrong = mock(env, { injected: { name: bad, fields: {} } });
    await assert.rejects(wrong.run([confirm + 'scores']));
    assert.ok(wrong.calls.every((c) => !c.method));
  }
  assert.equal(m.calls.length, 2);
});

test('pagination keeps one scope and nontrivial document IDs are encoded once', async () => {
  const calls = [];
  const root = 'artifacts/' + school + '/public/data/';
  const name = base + root + 'students/fixture #?%α';
  const cfg = configFrom(env, [confirm + 'scores']);
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    calls.push({ url, options });
    let body;
    if (calls.length === 1) body = { name: base + 'schools/' + school, fields: { status: sv('active') } };
    else if (calls.length === 2) body = { name: base + root + 'school_year_state/current', fields: { activeYearKey: sv(closingYear) } };
    else if (calls.length === 3) body = { documents: [], nextPageToken: 'two & more' };
    else if (calls.length === 4) body = { documents: [{ name }] };
    else body = {};
    return { ok: true, json: async () => body };
  };
  const store = createStore(cfg, fetchImpl, async () => 'synthetic');
  await store.verify();
  const [doc] = await store.list('students');
  await store.patch('students', doc.name, { status: sv('active') });
  assert.equal(calls[2].url.pathname, calls[3].url.pathname);
  assert.equal(calls[3].url.searchParams.get('pageToken'), 'two & more');
  assert.equal(decodeURIComponent(calls[4].url.pathname), '/v1/' + name);
  assert.equal(calls[4].url.hash, '');
});

test('score-only repair refuses stale/missing school year before scanning or writing', async () => {
  for (const options of [{ activeYear: '2031-2032' }, { stateStatus: 404 }, { activeYear: '' }]) {
    const m = mock(env, options);
    await assert.rejects(m.run([confirm + 'scores']));
    assert.deepEqual(m.calls.map((c) => c.path), ['schools/school-b', m.root + 'school_year_state/current']);
    assert.ok(m.calls.every((c) => !c.method));
  }
});

test('missing scores with a different or malformed enrollment year require review, not a guessed year', async () => {
  for (const studentYear of ['2029-2030', 'old', '']) {
    const m = mock(env, { studentYear });
    await assert.rejects(m.run([confirm + 'scores']), /enrollment/);
    assert.ok(m.calls.every((c) => !c.method));
  }
});

test('legacy enrollment with no year uses the verified school year, never an ambient fallback', async () => {
  const legacy = { name: base + 'artifacts/' + school + '/public/data/students/legacy', fields: {} };
  const m = mock(env, { injected: legacy });
  await m.run([confirm + 'scores']);
  const writes = m.calls.filter((c) => c.method === 'PATCH');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].path, m.root + 'student_scores/legacy');
  assert.deepEqual(JSON.parse(writes[0].body).fields.activeSchoolYearKey, sv(closingYear));
});
});

describe('Year legend', () => {
const lastClosed = { lastClosedYearKey: '2025-2026', activeYearKey: '2026-2027' };
const firstYear = { lastClosedYearKey: null, activeYearKey: '2026-2027' };

test('carried Golden Legend wins from a closed year do not count this year', () => {
    assert.equal(getYearScopedHeroOfDayWins({ heroOfDayWins: 8 }, lastClosed), 0);
    assert.equal(getYearScopedHeroOfDayWins({
        heroOfDayWins: 8,
        heroOfDayWinsYearKey: '2025-2026'
    }, lastClosed), 0);
});

test('Hero of the Day wins stamped for this year still count after a previous year closed', () => {
    assert.equal(getYearScopedHeroOfDayWins({
        heroOfDayWins: 2,
        heroOfDayWinsYearKey: '2026-2027'
    }, lastClosed), 2);
});

test('unstamped Hero of the Day wins still count before any year has been closed', () => {
    assert.equal(getYearScopedHeroOfDayWins({ heroOfDayWins: 5 }, firstYear), 5);
});

test('first Hero of the Day after rollover starts this year at 1 instead of adding to last year', () => {
    const leftover = nextHeroOfDayWinWrite({ heroOfDayWins: 8 }, lastClosed);
    assert.equal(leftover.increment, false);
    assert.equal(leftover.heroOfDayWins, 1);
    assert.equal(leftover.heroOfDayWinsYearKey, '2026-2027');

    const thisYear = nextHeroOfDayWinWrite({
        heroOfDayWins: 1,
        heroOfDayWinsYearKey: '2026-2027'
    }, lastClosed);
    assert.equal(thisYear.increment, true);
    assert.equal(thisYear.heroOfDayWinsYearKey, '2026-2027');
});

test('Hall of Prodigies does not open on a completed month from the previous school year', () => {
    const yearStart = getSchoolYearStartMonthDate('2026-09-01', '2026-2027');
    assert.equal(yearStart.getFullYear(), 2026);
    assert.equal(yearStart.getMonth(), 8);

    const inSeptember = getViewableCompletedMonthStart({
        startsAt: '2026-09-01',
        yearKey: '2026-2027',
        now: new Date('2026-09-20T12:00:00')
    });
    assert.equal(inSeptember, null);

    const inOctober = getViewableCompletedMonthStart({
        startsAt: '2026-09-01',
        yearKey: '2026-2027',
        now: new Date('2026-10-05T12:00:00')
    });
    assert.equal(inOctober.getFullYear(), 2026);
    assert.equal(inOctober.getMonth(), 8);
});
});

describe('Returning students', () => {
const maria = { uid: 'teacher-maria', name: 'Maria' };
const eleni = { uid: 'teacher-eleni', name: 'Eleni' };
const nikos = { uid: 'teacher-nikos', name: 'Nikos' };

function pending(partial) {
    return { enrollmentStatus: 'pendingPlacement', ...partial };
}

test('groupPendingStudents buckets by previous class, league, and A–Z with unknowns last', async () => {
    const {
        groupPendingStudents,
        PLACEMENT_GROUP_MODES
    } = await import('../utils/returningStudents.js');

    const students = [
        pending({
            id: '1',
            name: 'Zoe',
            previousClassId: 'stars',
            previousClassName: 'Stars',
            previousQuestLevel: 'Junior A',
            previousTeacher: maria
        }),
        pending({
            id: '2',
            name: 'Alex',
            previousClassId: 'stars',
            previousClassName: 'Stars',
            previousQuestLevel: 'Junior A',
            previousTeacher: maria
        }),
        pending({
            id: '3',
            name: 'Ben',
            previousClassId: 'rockets',
            previousClassName: 'Rockets',
            previousQuestLevel: 'A',
            previousTeacher: nikos
        }),
        pending({ id: '4', name: 'No History' }),
        pending({ id: '5', name: '9 Odd' }),
        { id: 'placed', name: 'Already seated', enrollmentStatus: 'active', classId: 'new-b' }
    ];

    const byClass = groupPendingStudents(students, PLACEMENT_GROUP_MODES.CLASS);
    assert.deepEqual(byClass.map((group) => group.title), ['Rockets', 'Stars', 'Previous class unknown']);
    assert.equal(byClass.find((group) => group.key === 'classid:stars').students.length, 2);
    assert.equal(byClass.at(-1).unknown, true);
    assert.match(byClass.find((group) => group.title === 'Stars').subtitle, /natural next: Junior B/);

    const byLeague = groupPendingStudents(students, PLACEMENT_GROUP_MODES.LEAGUE);
    assert.deepEqual(byLeague.map((group) => group.title), ['Junior A', 'A', 'League not recorded']);
    assert.equal(byLeague[0].naturalNextLeague, 'Junior B');

    const byAlpha = groupPendingStudents(students, PLACEMENT_GROUP_MODES.ALPHA);
    assert.deepEqual(byAlpha.map((group) => group.title), ['A', 'B', 'N', 'Z', '#']);
    assert.equal(byAlpha.find((group) => group.title === 'A').students.map((s) => s.name).join(','), 'Alex');
    assert.equal(byAlpha.at(-1).title, '#');

    const searched = groupPendingStudents(students, PLACEMENT_GROUP_MODES.CLASS, 'maria');
    assert.equal(searched.length, 1);
    assert.equal(searched[0].title, 'Stars');
});

test('suggestDestinationClasses prefers next league, then same teacher, then smaller roster, then name', async () => {
    const { suggestDestinationClasses, suggestClassesForStudent } = await import('../utils/returningStudents.js');

    const juniorBMaria = {
        id: 'jb-maria',
        name: 'Dawn',
        questLevel: 'Junior B',
        createdBy: maria,
        status: 'active'
    };
    const juniorBEleni = {
        id: 'jb-eleni',
        name: 'Horizon',
        questLevel: 'Junior B',
        createdBy: eleni,
        status: 'active'
    };
    const juniorBNikosSmall = {
        id: 'jb-nikos',
        name: 'Comet',
        questLevel: 'Junior B',
        createdBy: nikos,
        status: 'active'
    };
    const juniorAStay = {
        id: 'ja-stay',
        name: 'Stay',
        questLevel: 'Junior A',
        createdBy: maria,
        status: 'active'
    };
    const archived = {
        id: 'archived',
        name: 'Old',
        questLevel: 'Junior B',
        createdBy: maria,
        status: 'archived'
    };

    const cohort = {
        previousLeague: 'Junior A',
        previousTeacher: maria,
        previousClassName: 'Stars',
        students: [
            pending({
                id: '1',
                name: 'Alex',
                previousQuestLevel: 'Junior A',
                previousTeacher: maria
            })
        ]
    };

    const nextLeague = suggestDestinationClasses(cohort, [
        juniorBEleni,
        juniorBMaria,
        juniorAStay,
        archived
    ], { perspective: 'secretary', rosterCounts: { 'jb-maria': 8, 'jb-eleni': 3, 'ja-stay': 1 } });

    assert.equal(nextLeague[0].classData.id, 'jb-maria');
    assert.equal(nextLeague[0].isBest, true);
    assert.equal(nextLeague[0].score, 115);
    assert.match(nextLeague[0].reason, /Natural step up from Junior A/);
    assert.match(nextLeague[0].reason, /same teacher as last year \(Maria\)/);
    assert.equal(nextLeague.some((entry) => entry.classData.id === 'archived'), false);

    const twoNextLeague = suggestDestinationClasses({
        previousLeague: 'Junior A',
        previousTeacher: { uid: 'someone-else', name: 'Other' },
        students: cohort.students
    }, [juniorBEleni, juniorBNikosSmall], {
        perspective: 'secretary',
        rosterCounts: { 'jb-eleni': 12, 'jb-nikos': 4 }
    });
    assert.equal(twoNextLeague[0].classData.id, 'jb-nikos');
    assert.equal(twoNextLeague[0].score, 100);

    const byName = suggestDestinationClasses({
        previousLeague: 'Junior A',
        students: cohort.students
    }, [juniorBEleni, juniorBNikosSmall], {
        perspective: 'secretary',
        rosterCounts: { 'jb-eleni': 4, 'jb-nikos': 4 }
    });
    assert.equal(byName[0].classData.id, 'jb-nikos');
    assert.equal(byName[0].classData.name, 'Comet');

    const sameLeagueFallback = suggestDestinationClasses({
        previousLeague: 'Junior A',
        students: [
            pending({
                id: 'repeat',
                name: 'Sam',
                previousQuestLevel: 'Junior A',
                previousTeacher: nikos
            })
        ]
    }, [juniorAStay], { perspective: 'secretary' });
    assert.equal(sameLeagueFallback[0].classData.id, 'ja-stay');
    assert.equal(sameLeagueFallback[0].score, 60);
    assert.match(sameLeagueFallback[0].reason, /Same league as last year/);

    const perStudent = suggestClassesForStudent(cohort.students[0], [juniorBEleni, juniorBMaria], {
        perspective: 'secretary',
        rosterCounts: { 'jb-maria': 2, 'jb-eleni': 2 }
    });
    assert.equal(perStudent[0].classData.id, 'jb-maria');
    assert.equal(perStudent[0].isBest, true);
});
});

describe('Move student modal', () => {

test('a student released mid-year is suggested back into the same league, not the next one', async () => {
    const { scoreStudentForClass } = await import('../utils/returningStudents.js');
    const teacher = { uid: 't1', name: 'Maria' };
    const released = {
        enrollmentStatus: 'pendingPlacement',
        previousQuestLevel: 'Junior A',
        previousClassName: 'Foxes',
        previousTeacher: teacher,
        releasedYearKey: '2026-2027'
    };
    const sameLeague = scoreStudentForClass(released, { questLevel: 'Junior A', createdBy: { uid: 't2' } });
    const nextLeague = scoreStudentForClass(released, { questLevel: 'Junior B', createdBy: { uid: 't2' } });
    assert.equal(sameLeague.score, 100);
    assert.match(sameLeague.reason, /Same league as Foxes/);
    assert.ok(nextLeague.score < sameLeague.score);
    const backWithTeacher = scoreStudentForClass(released, { questLevel: 'Junior A', createdBy: teacher });
    assert.match(backWithTeacher.reason, /earlier this year/);

    const september = { ...released, releasedYearKey: undefined };
    assert.equal(scoreStudentForClass(september, { questLevel: 'Junior B', createdBy: { uid: 't2' } }).score, 100);
});
});

describe('Fortune ledger year scope', () => {
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(rootDir, relativePath), 'utf8');

test('Fortune Ledger listener is scoped to the active school year', () => {
    const listeners = read('db/listeners.js');
    const wheelQuery = listeners.split('fortune_wheel_log`)')[1]?.split('state.setUnsubscribeFortuneWheelLog')[0] || '';
    assert.match(
        listeners,
        /fortune_wheel_log`\)[\s\S]{0,280}yearScopeClauses\(enforceActiveYearQueries,\s*activeYearKey\)/,
    );
    assert.doesNotMatch(wheelQuery, /orderBy\(/);
    assert.match(listeners, /isActiveYearDoc\(item,\s*activeYearKey/);
    assert.match(listeners, /setFortuneWheelLog\(log\)/);
});

test('Fortune Ledger active-year queries have composite indexes', () => {
    const indexes = JSON.parse(read('firestore.indexes.json'));
    const fortuneIndexes = (indexes.indexes || []).filter((index) => index.collectionGroup === 'fortune_wheel_log');
    const hasYearClassWeek = fortuneIndexes.some((index) => {
        const fields = index.fields || [];
        return fields.length === 3
            && fields[0].fieldPath === 'schoolYearKey'
            && fields[1].fieldPath === 'classId'
            && fields[2].fieldPath === 'weekKey';
    });
    assert.equal(hasYearClassWeek, true);
});
});

describe('Ritual write year and ui', () => {
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(rootDir, relativePath), 'utf8');

function welcomeBackBlock() {
  const listeners = read('ui/core/listeners.js');
  assert.ok(listeners.includes("dataset.action === 'welcome-back'"), 'welcome-back handler is missing');
  assert.match(listeners, /import\('\.\.\/\.\.\/features\/welcomeBackAward\.js'\)/);
  const src = read('features/welcomeBackAward.js');
  const block = src.split('export async function giveWelcomeBack')[1];
  assert.ok(block, 'giveWelcomeBack is missing');
  return block;
}

function teacherBoonAwardFn() {
  const src = read('features/boons.js');
  const fn = src.split('export async function awardTeacherBoon')[1];
  assert.ok(fn, 'awardTeacherBoon is missing');
  return fn.split('\nexport ')[0];
}

function lockInSentenceFn() {
  const src = read('features/storyWeaver.js');
  const fn = src.split('export async function handleLockInSentence')[1];
  assert.ok(fn, 'handleLockInSentence is missing');
  return fn.split('\nexport ')[0];
}

test('Welcome Back tags award_log and today_stars with the active school year', () => {
  const block = welcomeBackBlock();
  assert.match(block, /transaction\.set\(\s*logRef\s*,\s*withSchoolYear\(/);
  assert.match(block, /transaction\.set\(\s*todayStarsRef\s*,\s*withSchoolYear\(/);
  assert.match(read('features/welcomeBackAward.js'), /withSchoolYear/);
});

test('Teacher Boon tags its award_log with the active school year', () => {
  const fn = teacherBoonAwardFn();
  assert.match(fn, /transaction\.set\(\s*logRef\s*,\s*withSchoolYear\(/);
});

test('Story Weaver first commits an owned class parent, then the chapter and active-year bonus', async () => {
  const { commitStoryPage } = await import('../features/trainingGrounds/storyCommit.mjs');
  const fn = lockInSentenceFn();
  assert.match(fn, /storyRef: storyDocRef, pageRef: newHistoryDoc, classRef, classId, mayNeedParent: !storyDocExists/);
  assert.match(fn, /yearKey: state.getActiveSchoolYearKey\(\)/);
  const c = { id: 'class' }, story = { id: 'class' }, page = { id: 'page' };
  const teacher = { uid: 'teacher', name: 'Teacher' }, year = '2026-2027';
  const docs = new Map([[c, { trainingGrounds: { story: { rounds: 1, lastCountedDate: '01-10-2026' } } }]]);
  const commits = [];
  const run = async (fn) => {
    const changes = new Map();
    const out = await fn({
      get: async (ref) => ({ exists: () => docs.has(ref), data: () => docs.get(ref) }),
      set(ref, value) {
        if (ref === page) assert.deepEqual(docs.get(story), { createdBy: teacher }, 'the parent must already be committed');
        changes.set(ref, value);
      },
      update: (ref, fields) => changes.set(ref, { ...docs.get(ref), ...fields })
    });
    for (const [ref, value] of changes) docs.set(ref, value);
    commits.push([...changes.keys()]);
    return out;
  };
  await commitStoryPage({ run, storyRef: story, pageRef: page, classRef: c, classId: c.id, teacher, mayNeedParent: true,
    expectedPage: '', expectedSentence: '', sentence: 'Our new story', word: 'story', today: '02-10-2026', now: 1,
    students: [{ id: 'hero', classId: c.id }], attendance: [], yearKey: year });
  assert.deepEqual(commits[0], [story]);
  assert.deepEqual(new Set(commits[1]), new Set([story, page, c]));
  assert.equal(docs.get(c)['trainingPending.story.r2'].yearKey, year);
  assert.equal(docs.get(story).currentPageId, page.id);
});
});

describe('The game season', () => {
const leftoverSchedules = [{ status: 'active', scheduleDays: ['Wed'] }];
const afterStart = new Date('2026-09-15T12:00:00');
const sealedAppState = {
  get(key) {
    if (key === 'schoolYearState') {
      return { rolloverStatus: 'september_setup', activeYearKey: '2026-2027' };
    }
    if (key === 'allSchoolClasses') return leftoverSchedules;
    return null;
  },
  getActiveSchoolYearStartDate() { return new Date('2026-09-01T00:00:00'); }
};

test('the year has begun on its first day, or as soon as a class has lessons', () => {
  assert.equal(getScheduledActiveClasses([
    { status: 'active', scheduleDays: ['Mon'] },
    { status: 'archived', scheduleDays: ['Tue'] },
    { status: 'active', scheduleDays: [] }
  ]).length, 1);
  assert.equal(hasSchoolYearBegun({
    startsAt: '2026-09-01',
    activeClasses: [],
    now: new Date('2026-08-06T12:00:00')
  }), false);
  assert.equal(hasSchoolYearBegun({
    startsAt: '2026-09-01',
    activeClasses: [],
    now: new Date('2026-09-01T12:00:00')
  }), true);
  assert.equal(hasSchoolYearBegun({
    startsAt: '2026-09-01',
    activeClasses: [{ status: 'active', scheduleDays: ['Wed'] }],
    now: new Date('2026-08-06T12:00:00')
  }), true);
});

test('guilds and the Market wait for the Secretary to open the year, whatever old schedules say', () => {
  assert.equal(isGameplaySeasonLive({
    schoolYearState: { rolloverStatus: 'september_setup', activeYearKey: '2026-2027' },
    startsAt: '2026-09-01',
    activeClasses: leftoverSchedules,
    now: afterStart
  }), false);
  assert.equal(isGameplaySeasonLive({
    schoolYearState: { rolloverStatus: 'preparing', lastClosedYearKey: '2025-2026', activeYearKey: '2026-2027' },
    startsAt: '2026-09-01',
    activeClasses: leftoverSchedules,
    now: afterStart
  }), false);
  assert.equal(isGameplaySeasonLive({
    schoolYearState: { rolloverStatus: 'active', activeYearKey: '2026-2027' },
    startsAt: '2026-09-01',
    activeClasses: leftoverSchedules,
    now: afterStart
  }), true);
  assert.equal(isGameplaySeasonLive({
    schoolYearState: { rolloverStatus: 'active', activeYearKey: '2026-2027' },
    startsAt: '2026-09-16',
    activeClasses: [],
    now: afterStart
  }), false);
  assert.equal(isGameplaySeasonLive({
    schoolYearState: { rolloverStatus: 'unavailable' },
    startsAt: null,
    activeClasses: leftoverSchedules,
    now: afterStart
  }), true);
  assert.equal(isGameplaySeasonLiveFromAppState(sealedAppState, afterStart), false);
});
});
