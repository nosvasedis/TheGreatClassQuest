import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPdfBlocks, buildTrialHistoryPdfModel, initialOf, pdfFileName, resolvePeriod, schoolYearStart } from '../features/trialHistoryPdfCore.mjs';
import { createTrialMonths, EARLIER, liveSince, monthBounds, monthRoad, monthsText } from '../features/trialMonthsCore.mjs';
import { getTrialTypeMeta, normalizeTrialType, TRIAL_TYPE_GUIDE, TRIAL_TYPES } from '../features/trialTypesCore.mjs';

describe('Assessment none', () => {
global.localStorage = global.localStorage || {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

test('Pre-Junior is the only early league', async () => {
  const constants = await import('../constants.js');
  assert.deepEqual(constants.EARLY_LEAGUES, ['Pre-Junior']);
});

test('unsaved assessment defaults turn tests and dictations off for Pre-Junior', async () => {
  const { normalizeAssessmentDefaultsByLeague } = await import('../features/assessmentConfig.js');
  const defaults = normalizeAssessmentDefaultsByLeague({});
  assert.equal(defaults.Nursery, undefined);
  assert.equal(defaults['Pre-Junior'].tests.mode, 'none');
  assert.equal(defaults['Pre-Junior'].dictations.mode, 'none');
  assert.equal(defaults['Junior A'].tests.mode, 'numeric');
  assert.equal(defaults['Junior A'].tests.maxScore, 40);
  assert.equal(defaults['Junior A'].dictations.mode, 'qualitative');
  assert.equal(defaults.D.tests.mode, 'numeric');
  assert.equal(defaults.D.tests.maxScore, 100);
});

test('none mode is preserved and keeps the previous scale for later restore', async () => {
  const { normalizeAssessmentScheme } = await import('../features/assessmentConfig.js');
  const scheme = normalizeAssessmentScheme(
    { mode: 'none', maxScore: 20, scale: [{ id: 'great', label: 'Great', normalizedPercent: 100 }] },
    { mode: 'numeric', maxScore: 40 }
  );
  assert.equal(scheme.mode, 'none');
  assert.equal(scheme.maxScore, 20);
  assert.equal(scheme.scale[0].label, 'Great');
});

test('forceEarlyLeagueNone overlays saved Pre-Junior tests until migration is complete', async () => {
  const { normalizeAssessmentDefaultsByLeague } = await import('../features/assessmentConfig.js');
  const saved = {
    'Pre-Junior': {
      tests: { mode: 'numeric', maxScore: 40 },
      dictations: { mode: 'qualitative', scale: [{ label: 'Great', normalizedPercent: 100 }] }
    }
  };
  const forced = normalizeAssessmentDefaultsByLeague(saved, { forceEarlyLeagueNone: true });
  assert.equal(forced['Pre-Junior'].tests.mode, 'none');
  assert.equal(forced['Pre-Junior'].tests.maxScore, 40);
  assert.equal(forced['Pre-Junior'].dictations.mode, 'none');

  const afterMigration = normalizeAssessmentDefaultsByLeague(saved, { forceEarlyLeagueNone: false });
  assert.equal(afterMigration['Pre-Junior'].tests.mode, 'numeric');
  assert.equal(afterMigration['Pre-Junior'].tests.maxScore, 40);
});

test('class overrides for early leagues are forced off until the none-migration flag is set', async () => {
  const { resolveAssessmentConfig, classUsesTests, classUsesDictations } = await import('../features/assessmentConfig.js');
  const schoolDefaults = {
    'Pre-Junior': {
      tests: { mode: 'numeric', maxScore: 40 },
      dictations: { mode: 'numeric', maxScore: 20 }
    }
  };
  const classData = {
    questLevel: 'Pre-Junior',
    assessmentConfig: {
      inheritSchoolDefaults: false,
      tests: { mode: 'numeric', maxScore: 20 },
      dictations: { mode: 'numeric', maxScore: 10 }
    }
  };

  const overlay = resolveAssessmentConfig(classData, schoolDefaults, { earlyLeagueNoneMigrationComplete: false });
  assert.equal(overlay.tests.mode, 'none');
  assert.equal(overlay.dictations.mode, 'none');
  assert.equal(classUsesTests(classData, schoolDefaults, { earlyLeagueNoneMigrationComplete: false }), false);
  assert.equal(classUsesDictations(classData, schoolDefaults, { earlyLeagueNoneMigrationComplete: false }), false);

  const after = resolveAssessmentConfig(classData, schoolDefaults, { earlyLeagueNoneMigrationComplete: true });
  assert.equal(after.tests.mode, 'numeric');
  assert.equal(after.tests.maxScore, 20);
  assert.equal(classUsesTests(classData, schoolDefaults, { earlyLeagueNoneMigrationComplete: true }), true);
});

test('describeAssessmentScheme labels none as Not used', async () => {
  const { describeAssessmentScheme } = await import('../features/assessmentConfig.js');
  assert.equal(describeAssessmentScheme({ mode: 'none' }), 'Not used');
});

test('createAssessmentScorePayload refuses a disabled assessment type', async () => {
  const { createAssessmentScorePayload } = await import('../features/assessmentConfig.js');
  const classData = {
    id: 'class-1',
    questLevel: 'Pre-Junior',
    assessmentConfig: {
      inheritSchoolDefaults: false,
      tests: { mode: 'none' },
      dictations: { mode: 'none' }
    }
  };
  assert.throws(() => createAssessmentScorePayload({
    studentId: 's1',
    classId: 'class-1',
    type: 'test',
    title: 'Unit 1',
    teacherId: 't1',
    date: '2026-08-30',
    value: 10,
    classData,
    schoolDefaults: { 'Pre-Junior': { tests: { mode: 'none' }, dictations: { mode: 'none' } } },
    earlyLeagueNoneMigrationComplete: true
  }), /does not use/i);
});

test('scheduled test status is omitted when the class does not use tests', async () => {
  const { getScheduledAssessmentStatus } = await import('../features/assessmentConfig.js');
  const assignment = {
    classId: 'class-1',
    testData: { date: '2099-01-15', title: 'Unit 1' }
  };
  const classData = {
    id: 'class-1',
    questLevel: 'Pre-Junior',
    timeStart: '10:00',
    timeEnd: '11:00',
    assessmentConfig: {
      inheritSchoolDefaults: false,
      tests: { mode: 'none' },
      dictations: { mode: 'none' }
    }
  };
  const status = getScheduledAssessmentStatus(assignment, {
    classData,
    schoolDefaults: { 'Pre-Junior': { tests: { mode: 'none' }, dictations: { mode: 'none' } } },
    earlyLeagueNoneMigrationComplete: true
  });
  assert.equal(status, null);
});

test('assessment editor offers Not used for tests and dictations', async () => {
  const { getAssessmentConfigCardHtml } = await import('../ui/assessmentEditor.js');
  const html = getAssessmentConfigCardHtml(
    { tests: { mode: 'none' }, dictations: { mode: 'none' } },
    'league-Pre-Junior',
    { questLevel: 'Pre-Junior', title: 'Pre-Junior defaults' }
  );
  assert.match(html, /value="none"/);
  assert.match(html, /Not used/);
  assert.match(html, /assessment-none-panel/);
});
});

describe('Trial log', () => {
const load = () => import('../features/trialLogCore.mjs');

const DICTATION = {
    mode: 'qualitative',
    scale: [
        { label: 'Great!!!', normalizedPercent: 100 },
        { label: 'Great!', normalizedPercent: 50 },
        { label: 'Nice Try!', normalizedPercent: 25 }
    ]
};

test('date label names today and yesterday, and adds the year only when it differs', async () => {
    const m = await load();
    assert.match(m.trialDateLabel('2026-09-29', '2026-09-29'), /^Today · /);
    assert.match(m.trialDateLabel('2026-09-28', '2026-09-29'), /^Yesterday · /);
    assert.match(m.trialDateLabel('2025-12-01', '2026-09-29'), /2025$/);
    assert.equal(m.trialDateLabel('', '2026-09-29'), '--/--/----');
});

test('grade tones and score bands follow the old pill and numeric colours', async () => {
    const m = await load();
    assert.equal(m.gradeToneForPercent(100), 'emerald');
    assert.equal(m.gradeToneForPercent(75), 'teal');
    assert.equal(m.gradeToneForPercent(50), 'amber');
    assert.equal(m.gradeToneForPercent(25), 'rose');
    assert.equal(m.numericBandFor('18', 20), 'high');
    assert.equal(m.numericBandFor('3', 20), 'fail');
    assert.equal(m.numericBandFor('', 20), '');
});

test('a row keeps the save contract and marks the chosen stamp', async () => {
    const m = await load();
    const html = m.trialRowHtml({ student: { id: 's1', name: 'Alex' }, scheme: DICTATION, value: 'Great!' });
    assert.match(html, /class="tl-row bulk-log-item is-graded" data-student-id="s1"/);
    assert.match(html, /toggle-absent-btn" data-was-absent="false"/);
    assert.match(html, /class="bulk-grade-input" value="Great!"/);
    assert.match(html, /tl-ink--amber active"[\s\S]*?data-value="Great!" aria-pressed="true"/);
});

test('an absent row disables grading but remembers whether the register said absent', async () => {
    const m = await load();
    const html = m.trialRowHtml({ student: { id: 's2', name: 'Nikos' }, scheme: { mode: 'numeric', maxScore: 20 }, isAbsent: true, wasAbsent: false });
    assert.match(html, /bulk-log-item absent"/);
    assert.match(html, /is-absent" data-was-absent="false"/);
    assert.match(html, /max="20"[^>]*disabled/);
});

test('names are escaped', async () => {
    const m = await load();
    const html = m.trialRowHtml({ student: { id: 'x', name: '<img onerror=1>' }, scheme: DICTATION });
    assert.ok(!html.includes('<img onerror'));
});

test('tally counts marked, present and absent students', async () => {
    const m = await load();
    const tally = m.trialTally([{ absent: false, value: '5' }, { absent: true, value: '' }, { absent: false, value: '' }]);
    assert.deepEqual(tally, { graded: 1, unmarkable: 0, absent: 1, present: 2, total: 3 });
    assert.equal(m.trialTallyText(tally), '1 of 2 marked · 1 absent');
});
});

describe('Trial types', () => {
test('a dictation is a written vocabulary check, never listening or oral', () => {
    assert.equal(TRIAL_TYPES.dictation.label, 'Dictation');
    assert.equal(TRIAL_TYPES.dictation.plural, 'Dictations');
    assert.match(TRIAL_TYPES.dictation.about, /written vocabulary check/i);
    assert.doesNotMatch(TRIAL_TYPES.dictation.icon, /microphone/);
    assert.match(TRIAL_TYPE_GUIDE, /dictation is a written vocabulary check/i);
    assert.match(TRIAL_TYPE_GUIDE, /never a listening, speaking or oral task/i);
});

test('stored trial ids and labels normalise to the two canonical types', () => {
    assert.equal(normalizeTrialType('dictation'), 'dictation');
    assert.equal(normalizeTrialType('Dictation'), 'dictation');
    assert.equal(normalizeTrialType('test'), 'test');
    assert.equal(normalizeTrialType(undefined), 'test');
    assert.equal(getTrialTypeMeta('dictation').id, 'dictation');
    assert.equal(getTrialTypeMeta('test').plural, 'Tests');
});
});

describe('Trial months', () => {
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
});

describe('Unmarkable trial', () => {
global.localStorage = global.localStorage || {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const config = () => import('../features/assessmentConfig.js');
const sheet = () => import('../features/trialLogCore.mjs');

const SCHOOL = {
  A: {
    tests: { mode: 'numeric', maxScore: 40 },
    dictations: { mode: 'qualitative', scale: [{ id: 'g', label: 'Great!', normalizedPercent: 100 }, { id: 'n', label: 'Nice Try!', normalizedPercent: 25 }] }
  }
};
const CLASS = { id: 'c1', questLevel: 'A', assessmentConfig: { inheritSchoolDefaults: true } };
const base = { studentId: 's1', classId: 'c1', teacherId: 't1', date: '2026-10-09', classData: CLASS, schoolDefaults: SCHOOL, earlyLeagueNoneMigrationComplete: true };

test('"?" is saved as its own state with no score, for dictations and tests alike', async () => {
  const { createAssessmentScorePayload } = await config();
  for (const type of ['dictation', 'test']) {
    const p = createAssessmentScorePayload({ ...base, type, title: 'Unit 1', value: '?' });
    assert.equal(p.unmarkable, true);
    assert.equal(p.scoreNumeric, null);
    assert.equal(p.scoreQualitative, null);
    assert.equal(p.normalizedPercent, null);
    assert.ok(p.gradingSnapshot, 'keeps the grading snapshot');
  }
});

test('a real mark clears the unmarkable flag, so editing a "?" into a grade sticks', async () => {
  const { createAssessmentScorePayload } = await config();
  const t = createAssessmentScorePayload({ ...base, type: 'test', title: 'Unit 1', value: '30' });
  assert.equal(t.unmarkable, false);
  assert.equal(t.normalizedPercent, 75);
  const d = createAssessmentScorePayload({ ...base, type: 'dictation', value: 'Nice Try!' });
  assert.equal(d.unmarkable, false);
  assert.equal(d.scoreQualitative, 'Nice Try!');
});

test('a numeric score that is not a number is refused instead of being saved as NaN', async () => {
  const { createAssessmentScorePayload } = await config();
  assert.throws(() => createAssessmentScorePayload({ ...base, type: 'test', title: 'x', value: 'abc' }));
});

test('"?" reads back as "?" and never as a percent, so averages and high scores skip it', async () => {
  const { getNormalizedPercentForScore, getAssessmentValueLabel, getAssessmentAverage, qualifiesForHighScore } = await config();
  const unmarked = { type: 'dictation', unmarkable: true, scoreNumeric: null, scoreQualitative: null, normalizedPercent: null, gradingSnapshot: { mode: 'qualitative', scale: SCHOOL.A.dictations.scale } };
  const graded = { type: 'dictation', unmarkable: false, scoreQualitative: 'Great!', normalizedPercent: 100, gradingSnapshot: unmarked.gradingSnapshot };
  assert.equal(getNormalizedPercentForScore(unmarked), null);
  assert.equal(getAssessmentValueLabel(unmarked), '?');
  assert.equal(getAssessmentAverage([unmarked, graded]), 100);
  assert.equal(qualifiesForHighScore(unmarked, 'dictation'), false);
});

test('the hero tie-break academic average ignores "?" instead of counting it as zero', async () => {
  const { buildHeroTieStats } = await import('../features/heroRanking.js');
  const { getNormalizedPercentForScore } = await config();
  const stats = buildHeroTieStats([], [
    { unmarkable: true, normalizedPercent: null, gradingSnapshot: { mode: 'numeric', maxScore: 40 } },
    { unmarkable: false, normalizedPercent: 80, gradingSnapshot: { mode: 'numeric', maxScore: 40 } }
  ], getNormalizedPercentForScore);
  assert.equal(stats.academicAvg, 80);
});

test('the marking sheet draws "?" for both grading kinds and counts it as marked', async () => {
  const m = await sheet();
  const numeric = m.trialRowHtml({ student: { id: 's1', name: 'Alex' }, scheme: { mode: 'numeric', maxScore: 40 }, value: '?' });
  assert.match(numeric, /is-unmarkable/);
  assert.match(numeric, /class="tl-unmark active"/);
  assert.match(numeric, /placeholder="\?"/);
  assert.match(numeric, /value=""/);
  const qual = m.trialRowHtml({ student: { id: 's2', name: 'Eva' }, scheme: { mode: 'qualitative', scale: SCHOOL.A.dictations.scale }, value: '?' });
  assert.match(qual, /is-unmarkable/);
  assert.match(qual, /class="bulk-grade-input" value="\?"/);
  assert.doesNotMatch(qual, /tl-stamp[^"]*active/);
  const absent = m.trialRowHtml({ student: { id: 's3', name: 'Nikos' }, scheme: { mode: 'numeric', maxScore: 40 }, isAbsent: true, value: '?' });
  assert.doesNotMatch(absent, /is-unmarkable/);

  assert.equal(m.trialRowValue({ unmarkable: true, value: '' }), '?');
  assert.equal(m.trialRowValue({ unmarkable: false, value: '12' }), '12');
  const tally = m.trialTally([{ absent: false, value: '?' }, { absent: false, value: '12' }, { absent: true, value: '' }]);
  assert.deepEqual(tally, { graded: 2, unmarkable: 1, absent: 1, present: 2, total: 3 });
  assert.equal(m.trialTallyText(tally), '2 of 2 marked · 1 unmarkable · 1 absent');
});

test('the best paper of the roster is never a "?"', async () => {
  const roster = await import('../features/classRosterCore.mjs');
  assert.equal(roster.pickBestTest([{ type: 'test', unmarkable: true }], () => null), null);
});

test('score boxes keep only marks; "?" and "-" both mean unmarkable', async () => {
  const m = await sheet();
  assert.deepEqual(m.sanitizeScoreInput('-'), { unmarkable: true, value: '' });
  assert.deepEqual(m.sanitizeScoreInput('?'), { unmarkable: true, value: '' });
  assert.deepEqual(m.sanitizeScoreInput('1e2'), { unmarkable: false, value: '12' });
  assert.deepEqual(m.sanitizeScoreInput('12,5'), { unmarkable: false, value: '12.5' });
  assert.deepEqual(m.sanitizeScoreInput('3.2.1 abc'), { unmarkable: false, value: '3.21' });
  assert.deepEqual(m.parseTrialScore('38', 40), { ok: true, value: 38 });
  assert.equal(m.parseTrialScore('45', 40).reason, 'above-max');
  assert.equal(m.parseTrialScore('abc', 40).ok, false);
  assert.equal(m.parseTrialScore('', 40).ok, false);
  assert.equal(m.numericBandFor('45', 40), 'over');
  const row = m.trialRowHtml({ student: { id: 's', name: 'A' }, scheme: { mode: 'numeric', maxScore: 40 } });
  assert.match(row, /type="text" inputmode="decimal"/);
  assert.match(row, /data-max="40"/);
});

test('saving refuses anything that is not a mark, a stamp word or "?"', async () => {
  const { createAssessmentScorePayload } = await config();
  assert.throws(() => createAssessmentScorePayload({ ...base, type: 'test', title: 'x', value: '-5' }));
  assert.throws(() => createAssessmentScorePayload({ ...base, type: 'test', title: 'x', value: '41' }));
  assert.throws(() => createAssessmentScorePayload({ ...base, type: 'dictation', value: 'Brilliant' }));
  assert.equal(createAssessmentScorePayload({ ...base, type: 'test', title: 'x', value: '40' }).scoreNumeric, 40);
});
});

describe('Trial history pdf', () => {
const classData = { id: 'c1', name: 'The B Ghosts', logo: '👻' };
const students = [
    { id: 'a', name: 'Άννα Λαμπράκη', classId: 'c1' },
    { id: 'b', name: 'Βασίλης Νικολάου', classId: 'c1' },
    { id: 'x', name: 'Other Class', classId: 'c2' }
];
const timeOf = (s) => { const [d, m, y] = s.date.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const base = {
    classData, students, timeOf,
    pctOf: (s) => s.pct ?? null,
    labelOf: (s) => (s.unmarkable ? '?' : s.label),
    isUnmarkable: (s) => s.unmarkable === true,
    now: new Date(2026, 10, 26)
};
const scores = [
    { id: '1', classId: 'c1', studentId: 'a', type: 'test', title: 'Unit 1', date: '10-09-2026', label: '18/20', pct: 90 },
    { id: '2', classId: 'c1', studentId: 'b', type: 'test', title: 'Unit 1', date: '10-09-2026', label: '9/20', pct: 45 },
    { id: '3', classId: 'c1', studentId: 'a', type: 'dictation', title: '', date: '26-11-2026', label: 'Great!!', pct: 75 },
    { id: '4', classId: 'c1', studentId: 'b', type: 'dictation', title: '', date: '26-11-2026', unmarkable: true, pct: null },
    { id: '5', classId: 'c1', studentId: 'a', type: 'test', title: 'Old', date: '10-05-2026', label: '20/20', pct: 100 }
];

test('school year starts on 1 September', () => {
    assert.equal(schoolYearStart(new Date(2026, 10, 26)).getTime(), new Date(2026, 8, 1).getTime());
    assert.equal(schoolYearStart(new Date(2027, 2, 3)).getTime(), new Date(2026, 8, 1).getTime());
});

test('custom period swaps reversed dates and covers whole days', () => {
    const p = resolvePeriod('custom', { customFrom: '2026-11-30', customTo: '2026-11-01' });
    assert.equal(p.from.getDate(), 1);
    assert.equal(p.to.getDate(), 30);
    assert.equal(p.to.getHours(), 23);
    assert.equal(resolvePeriod('all').from, null);
});

test('model filters by kind, period and scholar', () => {
    const period = resolvePeriod('year', { now: new Date(2026, 10, 26) });
    const tests = buildTrialHistoryPdfModel({ ...base, scores, kinds: ['test'], period });
    assert.equal(tests.resultCount, 2, 'May result is before the school year');
    assert.equal(tests.sessionCount, 1);
    assert.equal(tests.average, 67.5);
    assert.deepEqual(tests.scholars.map((s) => s.student.id), ['a', 'b'], 'other classes stay out');

    const both = buildTrialHistoryPdfModel({ ...base, scores, kinds: ['test', 'dictation'], period, studentId: 'b' });
    assert.equal(both.resultCount, 2);
    assert.equal(both.unmarkableCount, 1);
    assert.equal(both.student.name, 'Βασίλης Νικολάου');
    assert.equal(both.average, 45, 'unmarkable papers do not drag the average');
});

test('every layout prints the cover first and keeps headings with what follows', () => {
    const model = buildTrialHistoryPdfModel({ ...base, scores, kinds: ['test', 'dictation'], period: resolvePeriod('all') });
    for (const layout of ['trial', 'grid', 'scholar']) {
        const blocks = buildPdfBlocks(model, layout);
        assert.equal(blocks[0].kind, 'cover');
        assert.ok(blocks.length > 2, layout);
        assert.notEqual(blocks[blocks.length - 1].keepWithNext, true, `${layout} must not end on a heading`);
        const html = blocks.map((b) => b.html).join('');
        assert.match(html, /Άννα Λαμπράκη/);
    }
    const grid = buildPdfBlocks(model, 'grid').map((b) => b.html).join('');
    assert.match(grid, /data-tier="unmarkable"><b>\?<\/b>/);
});

test('empty period prints a friendly page, names are escaped', () => {
    const model = buildTrialHistoryPdfModel({ ...base, scores, kinds: ['test'], period: resolvePeriod('custom', { customFrom: '2020-01-01', customTo: '2020-01-02' }) });
    const blocks = buildPdfBlocks(model, 'trial');
    assert.equal(blocks.at(-1).kind, 'empty');
    const evil = buildTrialHistoryPdfModel({ ...base, students: [{ id: 'a', name: '<b>x</b>', classId: 'c1' }], scores, kinds: ['test'], period: resolvePeriod('all') });
    assert.doesNotMatch(buildPdfBlocks(evil, 'scholar').map((b) => b.html).join(''), /<b>x<\/b>/);
});

test('grid splits many papers into balanced slices', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `t${i}`, classId: 'c1', studentId: 'a', type: 'test', title: `T${i}`, date: `${String(i + 1).padStart(2, '0')}-10-2026`, label: '10/20', pct: 50 }));
    const model = buildTrialHistoryPdfModel({ ...base, scores: many, kinds: ['test'], period: resolvePeriod('all') });
    const tables = buildPdfBlocks(model, 'grid').filter((b) => b.kind === 'grid');
    assert.equal(tables.length, 2);
    assert.match(tables[0].html, /Papers 1–5 of 9/);
    assert.match(tables[1].html, /Papers 6–9 of 9/);
});

test('initials drop Greek accents and file names are safe', () => {
    assert.equal(initialOf('Άννα'), 'Α');
    assert.equal(initialOf(''), '?');
    const model = buildTrialHistoryPdfModel({ ...base, classData: { id: 'c1', name: 'B/Ghosts:' }, scores, kinds: ['test', 'dictation'], period: resolvePeriod('all') });
    assert.equal(pdfFileName(model), 'Trial History - BGhosts - Tests and Dictations - Every record.pdf');
});
});

describe('Test desk', async () => {
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem: () => {}, removeItem: () => {} };

const core = await import('../features/testDeskCore.mjs');
const { testDeskHtml } = await import('../features/testDeskView.mjs');

const day = (key) => new Date(`${key}T12:00:00`).getTime();
const score = (studentId, title, key) => ({ studentId, title, dayKey: key, time: day(key) });

test('titles that name the same paper resemble each other', () => {
    const n = core.normalizePaperTitle;
    assert.equal(n('  Unit  7 '), 'unit 7');
    assert.ok(core.titlesResemble(n('Unit 7'), n('Unit 7 (CPP1)')));
    assert.ok(core.titlesResemble(n('Unit 7 - revision'), n('unit 7')));
    assert.ok(!core.titlesResemble(n('Unit 7'), n('Unit 70')));
    assert.ok(!core.titlesResemble(n('Unit 7'), n('Unit 8')));
});

test('marks logged on the test day under a fuller name belong to the announced test', () => {
    const titles = core.paperTitlesForScheduledTest(
        { title: 'Unit 7', dayKey: '2026-10-26' },
        [score('a', 'Unit 7 (CPP1)', '2026-10-26'), score('b', 'Unit 7 (CPP1)', '2026-10-26'), score('c', 'Unit 6', '2026-10-12')]
    );
    assert.deepEqual([...titles].sort(), ['unit 7', 'unit 7 (cpp1)']);
});

test('the only test that day takes its marks whatever they were called', () => {
    const titles = core.paperTitlesForScheduledTest({ title: 'Unit 7', dayKey: '2026-10-26' }, [score('a', 'Progress test 2', '2026-10-26')]);
    assert.ok(titles.has('progress test 2'));
});

test('with two tests announced that day only a resembling title is claimed', () => {
    const scores = [score('a', 'Grammar quiz', '2026-10-26'), score('a', 'Unit 7 (CPP1)', '2026-10-26')];
    const unit = core.paperTitlesForScheduledTest({ title: 'Unit 7', dayKey: '2026-10-26' }, scores, { otherTitlesThatDay: ['Grammar quiz'] });
    assert.deepEqual([...unit].sort(), ['unit 7', 'unit 7 (cpp1)']);
});

const students = [
    { id: 'a', name: 'Anna', joinedAt: null },
    { id: 'b', name: 'Billy', joinedAt: null },
    { id: 'c', name: 'Chris', joinedAt: null },
    { id: 'd', name: 'Dora', joinedAt: null },
    { id: 'z', name: 'Zoe (joined later)', joinedAt: day('2026-10-27') }
];

test('a marked test lists who still owes it, with the absence that day', () => {
    const testScores = ['a', 'b', 'c'].map((id) => score(id, 'Unit 7 (CPP1)', '2026-10-26'));
    const groups = core.buildMakeupGroups({
        students,
        testScores,
        absences: new Set(['d|2026-10-26']),
        announced: new Map([['unit 7 (cpp1)', 'Unit 7']])
    });
    assert.equal(groups.length, 1);
    const [g] = groups;
    assert.equal(g.title, 'Unit 7 (CPP1)');
    assert.equal(g.announcedAs, 'Unit 7');
    assert.equal(g.sat, 3);
    assert.equal(g.expected, 4);
    assert.deepEqual(g.missing.map((m) => [m.student.id, m.absent]), [['d', true]]);
});

test('dismissed makeups and lone makeup papers stay off the desk', () => {
    const testScores = ['a', 'b', 'c'].map((id) => score(id, 'Unit 7', '2026-10-26'));
    const dismissed = { [core.makeupDismissKey('Unit 7', 'd')]: true };
    assert.equal(core.buildMakeupGroups({ students, testScores, dismissed }).length, 0);
    // One mark under a new name is most likely a makeup itself, unless it is an announced test.
    const lone = [score('a', 'Retake', '2026-10-26')];
    assert.equal(core.buildMakeupGroups({ students, testScores: lone }).length, 0);
    assert.equal(core.buildMakeupGroups({ students, testScores: lone, announced: new Map([['retake', 'Retake']]) }).length, 1);
});

test('the summary and progress read like a sentence', () => {
    assert.equal(core.testDeskSummary({ makeups: 1 }), '1 makeup to log');
    assert.equal(core.testDeskSummary({ toMark: true, makeups: 2 }), '1 test to mark · 2 makeups to log');
    assert.deepEqual(core.paperProgress(6, 7), { label: '6 of 7 marked', percent: 86 });
});

test('the desk is one card: the marked test and its makeup together', () => {
    const groups = core.buildMakeupGroups({
        students,
        testScores: ['a', 'b', 'c'].map((id) => score(id, 'Unit 7 (CPP1)', '2026-10-26')),
        absences: new Set(['d|2026-10-26'])
    });
    const { html, label } = testDeskHtml({ scheduled: null, groups, avatar: () => '<i></i>' });
    assert.equal(label, '1 makeup to log');
    assert.match(html, /3 of 4 marked/);
    assert.match(html, /Absent Mon 26 Oct/);
    assert.match(html, /class="makeup-trigger/);
    assert.doesNotMatch(html, /ss-testdesk-more/); // everything fits, nothing to unfold
    assert.doesNotMatch(html, /No results logged/);
});

test('everyone who still owes a paper is named on it, and a long list unfolds on request', () => {
    const groups = core.buildMakeupGroups({
        students,
        testScores: ['a', 'b'].map((id) => score(id, 'Unit 7', '2026-10-26'))
    });
    assert.equal(groups[0].missing.length, 2);
    const both = testDeskHtml({ groups }).html;
    assert.equal((both.match(/scroll-makeup-item/g) || []).length, 2);
    assert.doesNotMatch(both, /ss-testdesk-more/);
    const long = [{ ...groups[0], missing: Array.from({ length: 6 }, () => groups[0].missing[0]) }];
    const short = testDeskHtml({ groups: long }).html;
    assert.equal((short.match(/scroll-makeup-item/g) || []).length, 3);
    assert.match(short, /3 more makeups/);
    const open = testDeskHtml({ groups: long, open: true }).html;
    assert.equal((open.match(/scroll-makeup-item/g) || []).length, 6);
    assert.match(open, /Show fewer/);
});

test('scheduled status: a test with marks is marked, the rest are makeups', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 9, 27, 10) });
    const state = await import('../state.js');
    const { getScheduledAssessmentStatus, getUpcomingScheduledAssessment } = await import('../features/assessmentConfig.js');
    const classData = { id: 'c1', questLevel: 'B', timeStart: '18:00', timeEnd: '20:00', assessmentConfig: { inheritSchoolDefaults: false, tests: { mode: 'numeric', maxScore: 100 }, dictations: { mode: 'none' } } };
    const assignment = { id: 'q1', classId: 'c1', testData: { date: '2026-10-26', title: 'Unit 7' } };
    state.setAllSchoolClasses([classData]);
    state.setAllTeachersClasses([classData]);
    state.setAllStudents(['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, classId: 'c1' })));
    state.setAllQuestAssignments([assignment]);
    state.setAllWrittenScores(['a', 'b', 'c'].map((id) => ({ id: `s${id}`, studentId: id, classId: 'c1', type: 'test', title: 'Unit 7 (CPP1)', date: '2026-10-26', scoreNumeric: 80 })));

    const opts = { now: new Date(2026, 9, 27, 10), classData, schoolDefaults: {} };
    const status = getScheduledAssessmentStatus(assignment, opts);
    assert.equal(status.scoreCount, 3);
    assert.equal(status.isConcluded, true);
    assert.equal(status.phase, 'completed');
    assert.equal(status.makeupCount, 1);
    assert.equal(status.chipLabel, '3/4 marked · 1 makeup');
    assert.equal(getUpcomingScheduledAssessment('c1'), null);

    state.setAllWrittenScores([]);
    const unmarked = getScheduledAssessmentStatus(assignment, opts);
    assert.equal(unmarked.phase, 'missed');
    assert.equal(unmarked.statusLabel, 'Ready to mark');
    assert.equal(unmarked.chipLabel, 'Yesterday');
});
});

describe('Scheduled tests calendar and prompt', async () => {
globalThis.localStorage = globalThis.localStorage || {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
};

const core = await import('../features/scheduledTestsCore.mjs');
const { pendingTestPromptHtml } = await import('../features/trialLogCore.mjs');
const { getDayAgenda } = await import('../utils/calendarDay.js');
const state = await import('../state.js');
const assessment = await import('../features/assessmentConfig.js');

const DEC_6 = new Date(2026, 11, 6, 12, 0, 0); // 6 Dec 2026

test('decidePreservedTestData keeps an ungraded past test when saving new homework later', () => {
    const existing = { date: '2026-11-24', title: 'Grammar Test', curriculum: 'Units 1-3' };

    const keptPending = core.decidePreservedTestData({
        usesTests: true,
        existingTest: existing,
        existingIsConcluded: false,
        today: DEC_6,
    });
    assert.deepEqual(keptPending, existing);

    const droppedConcluded = core.decidePreservedTestData({
        usesTests: true,
        existingTest: existing,
        existingIsConcluded: true,
        today: DEC_6,
    });
    assert.equal(droppedConcluded, null);

    const explicitlyCleared = core.decidePreservedTestData({
        usesTests: true,
        existingTest: existing,
        existingIsConcluded: false,
        testExplicitlyCleared: true,
        today: DEC_6,
    });
    assert.equal(explicitlyCleared, null);

    const futureKept = core.decidePreservedTestData({
        usesTests: true,
        existingTest: { date: '2026-12-15', title: 'Unit 4 Test', curriculum: '' },
        existingIsConcluded: true,
        today: DEC_6,
    });
    assert.equal(futureKept?.title, 'Unit 4 Test');
});

test('mergeTestHistory keeps past tests visible even after new homework or newer tests are posted', () => {
    const novTest = { date: '2026-11-24', title: 'Grammar Test', curriculum: 'Units 1-3' };
    const decTest = { date: '2026-12-15', title: 'Progress Test', curriculum: 'Unit 4' };

    const afterNewHomework = core.mergeTestHistory({
        existingDocs: [{ testData: novTest }],
        existingTest: novTest,
        nextTest: null,
    });
    assert.equal(afterNewHomework.length, 1);
    assert.equal(afterNewHomework[0].date, '2026-11-24');
    assert.equal(afterNewHomework[0].title, 'Grammar Test');

    const afterNewerTest = core.mergeTestHistory({
        existingDocs: [{ testData: novTest, testHistory: afterNewHomework }],
        existingTest: novTest,
        nextTest: decTest,
    });
    assert.deepEqual(afterNewerTest.map((t) => `${t.date}:${t.title}`), [
        '2026-11-24:Grammar Test',
        '2026-12-15:Progress Test',
    ]);

    const moved = core.moveTestInHistory(afterNewerTest, '2026-11-24', 'Grammar Test', '2026-11-26');
    assert.deepEqual(moved.map((t) => `${t.date}:${t.title}`), [
        '2026-11-26:Grammar Test',
        '2026-12-15:Progress Test',
    ]);
});

test('resolveCalendarTestForClass finds pending, history, and logged-only tests on past November dates', () => {
    const assignments = [
        {
            id: 'qa1',
            classId: 'b-explorers',
            testData: { date: '2026-12-15', title: 'Christmas Quiz', curriculum: '' },
            testHistory: [
                { date: '2026-11-24', title: 'Grammar Test', curriculum: 'Present Simple' },
                { date: '2026-12-15', title: 'Christmas Quiz', curriculum: '' },
            ],
        },
    ];

    const pendingNov = core.resolveCalendarTestForClass({
        classId: 'b-explorers',
        dateString: '24-11-2026',
        allQuestAssignments: assignments,
        allWrittenScores: [],
        today: DEC_6,
    });
    assert.ok(pendingNov);
    assert.equal(pendingNov.testTitle, 'Grammar Test');
    assert.equal(pendingNov.testState, 'pending');
    assert.equal(pendingNov.testDate, '2026-11-24');

    const upcomingDec = core.resolveCalendarTestForClass({
        classId: 'b-explorers',
        dateString: '15-12-2026',
        allQuestAssignments: assignments,
        allWrittenScores: [],
        today: DEC_6,
    });
    assert.equal(upcomingDec?.testState, 'upcoming');

    // Once marks are logged for Grammar Test, calendar flips to logged
    const loggedNov = core.resolveCalendarTestForClass({
        classId: 'b-explorers',
        dateString: '24-11-2026',
        allQuestAssignments: assignments,
        allWrittenScores: [
            { id: 'w1', classId: 'b-explorers', type: 'test', title: 'Grammar Test', date: '2026-11-24', scoreNumeric: 90 },
        ],
        today: DEC_6,
    });
    assert.equal(loggedNov?.testState, 'logged');

    // Fallback: a test logged in written_scores with NO quest_assignment record still appears on calendar
    const loggedOnly = core.resolveCalendarTestForClass({
        classId: 'b-ghosts',
        dateString: '25-11-2026',
        allQuestAssignments: [],
        allWrittenScores: [
            { id: 'w2', classId: 'b-ghosts', type: 'test', title: 'Grammar Test', date: '2026-11-25', scoreNumeric: 84 },
        ],
        today: DEC_6,
    });
    assert.ok(loggedOnly);
    assert.equal(loggedOnly.testTitle, 'Grammar Test');
    assert.equal(loggedOnly.testState, 'logged');
    assert.equal(loggedOnly.loggedOnly, true);
});

test('getDayAgenda exposes past November pending tests on the class chip (even if timetable changed)', () => {
    const classExplorers = {
        id: 'b-explorers',
        name: 'B Explorers',
        logo: '🧭',
        questLevel: 'Junior B',
        scheduleDays: ['2', '4'], // Tue, Thu (Nov 24, 2026 is Tuesday)
        timeStart: '17:00',
        timeEnd: '18:00',
    };
    const classGhosts = {
        id: 'b-ghosts',
        name: 'B Ghosts',
        logo: '👻',
        questLevel: 'Junior B',
        scheduleDays: ['1', '3'], // Mon, Wed (not Tuesday, simulates schedule change)
        timeStart: '18:00',
        timeEnd: '19:00',
    };
    const assignments = [
        {
            id: 'qa-e',
            classId: 'b-explorers',
            testData: null,
            testHistory: [{ date: '2026-11-24', title: 'Grammar Test', curriculum: '' }],
        },
        {
            id: 'qa-g',
            classId: 'b-ghosts',
            testData: { date: '2026-11-24', title: 'Grammar Test', curriculum: '' },
        },
    ];

    const agenda = getDayAgenda({
        dateString: '24-11-2026',
        allSchoolClasses: [classExplorers, classGhosts],
        allTeachersClasses: [classExplorers, classGhosts],
        allQuestAssignments: assignments,
        allWrittenScores: [],
        today: DEC_6,
    });

    assert.equal(agenda.isPast, true);
    const exp = agenda.classes.find((c) => c.id === 'b-explorers');
    const gho = agenda.classes.find((c) => c.id === 'b-ghosts');
    assert.ok(exp?.testAssignment, 'B Explorers should show its November Grammar Test from testHistory');
    assert.equal(exp.testTitle, 'Grammar Test');
    assert.equal(exp.testState, 'pending');
    assert.ok(gho?.testAssignment, 'B Ghosts should still show its November test even if scheduleDays changed');
    assert.equal(gho.testTitle, 'Grammar Test');
    assert.equal(gho.testState, 'pending');
});

test('assessmentConfig finds pending November test from testHistory and selectPendingTestsToLog filters out future tests', (t) => {
    // The fixture's "future" test is on 20 December 2026: keep today before it.
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 10, 10).getTime() });
    const classData = {
        id: 'b-explorers',
        name: 'B Explorers',
        questLevel: 'Junior B',
        timeStart: '17:00',
        timeEnd: '18:00',
        assessmentConfig: {
            inheritSchoolDefaults: false,
            tests: { mode: 'numeric', maxScore: 100 },
            dictations: { mode: 'qualitative' },
        },
    };
    state.setAllSchoolClasses([classData]);
    state.setAllTeachersClasses([classData]);
    state.setAllStudents([{ id: 's1', name: 'Alex', classId: 'b-explorers' }]);
    state.setAllWrittenScores([]);
    state.setAllQuestAssignments([
        {
            id: 'qa-e',
            classId: 'b-explorers',
            testData: { date: '2026-12-20', title: 'Future Review Test', curriculum: '' },
            testHistory: [
                { date: '2026-11-24', title: 'Grammar Test', curriculum: 'Units 1-3' },
                { date: '2026-12-20', title: 'Future Review Test', curriculum: '' },
            ],
        },
    ]);

    const onNov24 = assessment.getScheduledAssignmentForClassOnDate('b-explorers', '2026-11-24');
    assert.equal(onNov24?.testData?.title, 'Grammar Test');

    const needing = assessment.listScheduledAssessmentsNeedingGrades('b-explorers');
    const pendingOnly = core.selectPendingTestsToLog(needing);
    assert.equal(pendingOnly.length, 1);
    assert.equal(pendingOnly[0].title, 'Grammar Test');
    assert.equal(pendingOnly[0].presetDate, '2026-11-24');
});

test('pendingTestPromptHtml renders single and multi pending-test cards with torn leaves and safe escaping', () => {
    const singleHtml = pendingTestPromptHtml({
        classData: { name: 'B Explorers', logo: '🧭' },
        hasDictations: true,
        pendingTests: [
            {
                title: 'Grammar Test',
                presetDate: '2026-11-24',
                dateLabel: 'Tuesday, 24 November',
                chipLabel: 'Sat 12 days ago',
                statusLabel: 'Ready to mark',
                curriculum: 'Units 1-3',
                scheduledDate: new Date(2026, 10, 24),
            },
        ],
    });
    assert.match(singleHtml, /This test is waiting for its marks/);
    assert.match(singleHtml, /Grammar Test/);
    assert.match(singleHtml, /B Explorers/);
    assert.match(singleHtml, /<b>24<\/b>/);
    assert.match(singleHtml, /Nov/i);
    assert.match(singleHtml, /data-ptp-action="log"[\s\S]*Mark this test/);
    assert.match(singleHtml, /data-ptp-action="other"/);

    const multiHtml = pendingTestPromptHtml({
        classData: { name: 'B <Ghosts>', logo: '👻' },
        hasDictations: false,
        pendingTests: [
            { title: 'Grammar Test', presetDate: '2026-11-20', dateLabel: 'Friday, 20 November', scheduledDate: new Date(2026, 10, 20) },
            { title: 'Vocab Quiz', presetDate: '2026-11-27', dateLabel: 'Friday, 27 November', scheduledDate: new Date(2026, 10, 27) },
        ],
    });
    assert.match(multiHtml, /2 tests are waiting for marks/i);
    assert.match(multiHtml, /data-ptp-action="other"/);
    assert.match(multiHtml, /data-ptp-index="0"[^>]*aria-pressed="true"/);
    assert.match(multiHtml, /data-ptp-index="1"[^>]*aria-pressed="false"/);
    assert.ok(!multiHtml.includes('<Ghosts>'));
});
});
