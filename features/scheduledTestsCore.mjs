// features/scheduledTestsCore.mjs
// Pure rules for keeping scheduled/pending test history intact across homework updates,
// resolving tests on any calendar day (past, today, or future), and selecting pending tests
// before opening the Log New Trial marking board.
// No app state, no DOM globals — fully unit-testable.

import { normalizePaperTitle, titlesResemble } from './testDeskCore.mjs';

const MAX_TEST_HISTORY = 60;

/**
 * Parse YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, or Date into a local midnight Date.
 * Avoids UTC-midnight shift bugs from `new Date('YYYY-MM-DD')`.
 */
export function parseLocalCalendarDate(dateInput) {
    if (!dateInput) return null;
    if (dateInput instanceof Date) {
        if (Number.isNaN(dateInput.getTime())) return null;
        return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
    }
    const str = String(dateInput).trim();
    if (!str) return null;
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(str);
    if (iso) {
        return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }
    const parts = str.split(/[^0-9]/).filter(Boolean);
    if (parts.length === 3) {
        const p1 = Number(parts[0]);
        const p2 = Number(parts[1]);
        const p3 = Number(parts[2]);
        if (p2 >= 1 && p2 <= 12) {
            if (p3 > 1000) return new Date(p3, p2 - 1, p1);
            if (p1 > 1000) return new Date(p1, p2 - 1, p3);
        }
    }
    const raw = new Date(str);
    if (Number.isNaN(raw.getTime())) return null;
    return new Date(raw.getFullYear(), raw.getMonth(), raw.getDate());
}

/** Canonical YYYY-MM-DD from any date input, or '' if invalid. */
export function toIsoDayKey(dateInput) {
    const d = parseLocalCalendarDate(dateInput);
    if (!d) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** True when two date inputs fall on the same local calendar day. */
export function sameCalendarDay(a, b) {
    const ka = toIsoDayKey(a);
    const kb = toIsoDayKey(b);
    return Boolean(ka && kb && ka === kb);
}

/** Normalize a single `{ date, title, curriculum }` testData entry, or return null if invalid. */
export function normalizeTestEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const iso = toIsoDayKey(raw.date);
    if (!iso) return null;
    return {
        date: iso,
        title: String(raw.title || '').trim(),
        curriculum: String(raw.curriculum || '').trim()
    };
}

function testEntryKey(entry) {
    return `${toIsoDayKey(entry?.date)}__${normalizePaperTitle(entry?.title)}`;
}

/**
 * Expand quest assignment docs into individual scheduled test records, reading BOTH
 * `assignment.testData` (current/active test) AND `assignment.testHistory` (all tests
 * announced for the class during the school year). Deduped by classId + day + title.
 */
export function extractScheduledTestsFromAssignments(assignments = []) {
    const seen = new Map();
    const list = Array.isArray(assignments) ? assignments : [];

    const add = (assignment, rawTest, fromHistory = false) => {
        const normalized = normalizeTestEntry(rawTest);
        if (!normalized || !assignment?.classId) return;
        const key = `${assignment.classId}__${testEntryKey(normalized)}`;
        if (seen.has(key)) return;
        seen.set(key, {
            ...assignment,
            testData: normalized,
            fromTestHistory: fromHistory
        });
    };

    list.forEach((assignment) => {
        if (!assignment) return;
        if (assignment.testData) add(assignment, assignment.testData, false);
        if (Array.isArray(assignment.testHistory)) {
            assignment.testHistory.forEach((entry) => add(assignment, entry, true));
        }
    });

    return [...seen.values()];
}

/**
 * Decide which `testData` stays active on a class's Quest Board assignment when saving homework.
 * Rules:
 * - If the class does not use tests -> null.
 * - If the teacher entered a new test in the form -> save that new test.
 * - If the teacher explicitly clicked Clear to remove the test -> null.
 * - Otherwise, if an existing test is still today/future OR still ungraded (not concluded),
 *   preserve it so writing new homework never silently wipes a pending test!
 */
export function decidePreservedTestData({
    usesTests = true,
    formTestDate = '',
    formTestTitle = '',
    formCurriculum = '',
    existingTest = null,
    existingIsConcluded = false,
    testExplicitlyCleared = false,
    today = new Date()
} = {}) {
    if (!usesTests) return null;
    const cleanDate = String(formTestDate || '').trim();
    const cleanTitle = String(formTestTitle || '').trim();
    if (cleanDate && cleanTitle) {
        return {
            date: toIsoDayKey(cleanDate) || cleanDate,
            title: cleanTitle,
            curriculum: String(formCurriculum || '').trim()
        };
    }
    if (testExplicitlyCleared) return null;
    const prev = normalizeTestEntry(existingTest);
    if (!prev) return null;
    const todayLocal = parseLocalCalendarDate(today) || parseLocalCalendarDate(new Date());
    const prevDate = parseLocalCalendarDate(prev.date);
    if (!prevDate) return null;
    if (prevDate >= todayLocal || !existingIsConcluded) {
        return prev;
    }
    return null;
}

/**
 * Build the updated `testHistory` array stored on a class's Quest Board assignment so that
 * every scheduled test remains visible on past calendar months even after new homework or
 * newer tests are posted later in the year.
 */
export function mergeTestHistory({
    existingDocs = [],
    existingTest = null,
    nextTest = null,
    clearedTest = null
} = {}) {
    const byKey = new Map();
    const clearedKey = clearedTest ? testEntryKey(clearedTest) : '';

    const put = (raw) => {
        const entry = normalizeTestEntry(raw);
        if (!entry) return;
        const key = testEntryKey(entry);
        if (clearedKey && key === clearedKey) return;
        const prev = byKey.get(key);
        if (!prev) {
            byKey.set(key, entry);
        } else {
            byKey.set(key, {
                date: entry.date,
                title: entry.title || prev.title,
                curriculum: entry.curriculum || prev.curriculum
            });
        }
    };

    (Array.isArray(existingDocs) ? existingDocs : []).forEach((doc) => {
        if (Array.isArray(doc?.testHistory)) {
            doc.testHistory.forEach(put);
        }
        if (doc?.testData) put(doc.testData);
    });
    if (existingTest) put(existingTest);
    if (nextTest) {
        // Explicit newly saved test always wins even if clearedKey matched an earlier draft.
        const entry = normalizeTestEntry(nextTest);
        if (entry) byKey.set(testEntryKey(entry), entry);
    }

    return [...byKey.values()]
        .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
        .slice(-MAX_TEST_HISTORY);
}

/**
 * Update a moved test's date inside `testHistory` when Lesson Change shifts a lesson to a make-up day.
 */
export function moveTestInHistory(history = [], fromDate, title, toDate) {
    const fromIso = toIsoDayKey(fromDate);
    const toIso = toIsoDayKey(toDate);
    const titleKey = normalizePaperTitle(title);
    if (!toIso) return Array.isArray(history) ? history : [];
    const list = (Array.isArray(history) ? history : []).map((raw) => {
        const entry = normalizeTestEntry(raw);
        if (!entry) return null;
        if (entry.date === fromIso && (!titleKey || normalizePaperTitle(entry.title) === titleKey)) {
            return { ...entry, date: toIso };
        }
        return entry;
    }).filter(Boolean);
    return mergeTestHistory({
        existingDocs: [{ testHistory: list }],
        nextTest: { date: toIso, title: String(title || '').trim() }
    });
}

/**
 * Check whether any logged test score in `writtenScores` fulfills a scheduled test for `classId`
 * on `testDateIso` with `testTitle`.
 */
function hasMatchingLoggedTestScore({ classId, testDateIso, testTitle, allWrittenScores = [], otherTitlesOnDay = [] }) {
    const announced = normalizePaperTitle(testTitle);
    const others = otherTitlesOnDay.map(normalizePaperTitle).filter((t) => t && t !== announced);
    const testDate = parseLocalCalendarDate(testDateIso);
    if (!testDate) return false;

    return (allWrittenScores || []).some((score) => {
        if (!score || score.classId !== classId || score.type !== 'test') return false;
        const scoreIso = toIsoDayKey(score.date);
        if (!scoreIso) return false;
        const scoreTitle = normalizePaperTitle(score.title);
        if (scoreIso === testDateIso) {
            if (!announced) return true;
            if (scoreTitle === announced || titlesResemble(scoreTitle, announced)) return true;
            if (others.length === 0) return true;
            return false;
        }
        // Logged on a later day under the same/resembling title (e.g. teacher logged on a later date)
        if (announced && scoreIso >= testDateIso && (scoreTitle === announced || titlesResemble(scoreTitle, announced))) {
            return true;
        }
        return false;
    });
}

/**
 * Resolve any test for `classId` on `dateString` for Calendar and Past-Day Logbook views.
 * Checks scheduled tests (`testData` + `testHistory`) first, then falls back to logged test
 * scores in `allWrittenScores` (so past tests are always visible even if never pinned on Quest Board
 * or overwritten before `testHistory` existed).
 *
 * @returns {{
 *   testAssignment: object,
 *   testTitle: string,
 *   testDate: string,
 *   testState: 'pending' | 'logged' | 'upcoming',
 *   loggedOnly: boolean
 * } | null}
 */
export function resolveCalendarTestForClass({
    classId,
    dateString,
    allQuestAssignments = [],
    allWrittenScores = [],
    today = new Date()
} = {}) {
    const dayIso = toIsoDayKey(dateString);
    if (!classId || !dayIso) return null;
    const todayIso = toIsoDayKey(today);

    const scheduledForClass = extractScheduledTestsFromAssignments(allQuestAssignments)
        .filter((a) => a.classId === classId && toIsoDayKey(a.testData?.date) === dayIso);

    if (scheduledForClass.length > 0) {
        const primary = scheduledForClass[0];
        const otherTitlesOnDay = scheduledForClass.slice(1).map((a) => a.testData?.title || '');
        const logged = hasMatchingLoggedTestScore({
            classId,
            testDateIso: dayIso,
            testTitle: primary.testData?.title || '',
            allWrittenScores,
            otherTitlesOnDay
        });
        const testState = logged
            ? 'logged'
            : (todayIso && dayIso > todayIso ? 'upcoming' : 'pending');
        return {
            testAssignment: primary,
            testTitle: String(primary.testData?.title || '').trim() || 'Test',
            testDate: dayIso,
            testState,
            loggedOnly: false
        };
    }

    const loggedScore = (allWrittenScores || []).find((score) =>
        score
        && score.classId === classId
        && score.type === 'test'
        && toIsoDayKey(score.date) === dayIso
    );

    if (loggedScore) {
        const title = String(loggedScore.title || '').trim() || 'Test';
        return {
            testAssignment: {
                id: `logged-${loggedScore.id || dayIso}`,
                classId,
                testData: { date: dayIso, title, curriculum: '' },
                loggedOnly: true
            },
            testTitle: title,
            testDate: dayIso,
            testState: 'logged',
            loggedOnly: true
        };
    }

    return null;
}

const PENDING_LOG_PHASES = new Set(['missed', 'window_passed', 'in_progress', 'today', 'later_today']);

/**
 * Filter a class's incomplete scheduled assessments down to those that are actually
 * pending to be logged (past-due or today — never future upcoming tests), ordered oldest first.
 */
export function selectPendingTestsToLog(incompleteStatuses = []) {
    return (Array.isArray(incompleteStatuses) ? incompleteStatuses : [])
        .filter((s) => s && !s.isConcluded && s.testData?.date && PENDING_LOG_PHASES.has(s.phase))
        .map((s) => ({
            status: s,
            title: String(s.testData.title || '').trim() || 'Scheduled Test',
            presetDate: toIsoDayKey(s.testData.date),
            dateLabel: s.dateLabel || toIsoDayKey(s.testData.date),
            chipLabel: s.chipLabel || '',
            statusLabel: s.statusLabel || 'Pending',
            curriculum: String(s.testData.curriculum || '').trim(),
            scheduledDate: s.scheduledDate || parseLocalCalendarDate(s.testData.date),
            phase: s.phase,
            dayDiff: typeof s.dayDiff === 'number' ? s.dayDiff : 0,
            tone: s.tone || 'orange'
        }))
        .sort((a, b) => {
            if (a.presetDate !== b.presetDate) return a.presetDate.localeCompare(b.presetDate);
            return a.title.localeCompare(b.title);
        });
}
