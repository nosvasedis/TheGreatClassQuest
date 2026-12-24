import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

test('Log New Trial and Past-Day Logbook wire pending test prompt and prefill date + title', () => {
    const root = path.resolve(import.meta.dirname, '..');
    const scrollSrc = fs.readFileSync(path.join(root, 'features/scholarScroll.js'), 'utf8');
    const logSrc = fs.readFileSync(path.join(root, 'ui/modals/log.js'), 'utf8');

    assert.match(scrollSrc, /openPendingTestPrompt\(/);
    assert.match(scrollSrc, /presetDate:\s*chosen\.presetDate/);
    assert.match(scrollSrc, /presetTitle:\s*chosen\.title/);
    assert.match(scrollSrc, /skipPendingPrefill:\s*true/);
    assert.match(logSrc, /data-log-test-class=/);
    assert.match(logSrc, /resolveCalendarTestForClass/);
});
