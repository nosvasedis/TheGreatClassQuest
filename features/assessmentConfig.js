import * as state from '../state.js';
import * as utils from '../utils.js';
import { EARLY_LEAGUES, JUNIOR_LEAGUES, questLeagues } from '../constants.js';
import { normalizePaperTitle, paperTitlesForScheduledTest } from './testDeskCore.mjs';
import { extractScheduledTestsFromAssignments } from './scheduledTestsCore.mjs';

export const ASSESSMENT_NONE_MIGRATION_KEY = 'assessmentNoneMigrationV1';

/** What the teacher writes when a trial could not be marked at all (e.g. an illegible dictation). */
export const UNMARKABLE_MARK = '?';

/**
 * An unmarkable result is its own recorded state: the student sat the trial, but it could not be graded.
 * It has no score and no percent, so it never counts in averages, ranks, stars or readings.
 */
export function isUnmarkableScore(scoreRecord) {
    return scoreRecord?.unmarkable === true;
}

export const QUALITATIVE_SCALE_FALLBACK = [
    { id: 'great_3', label: 'Great!!!', normalizedPercent: 100 },
    { id: 'great_2', label: 'Great!!', normalizedPercent: 75 },
    { id: 'great_1', label: 'Great!', normalizedPercent: 50 },
    { id: 'nice_try', label: 'Nice Try!', normalizedPercent: 25 }
];

function slugifyAssessmentLabel(label, index = 0) {
    const base = String(label || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return base || `grade_${index + 1}`;
}

function clampNormalizedPercent(value, fallback = 0) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.max(0, Math.min(100, Math.round(numeric)));
}

export function isJuniorLeague(questLevel) {
    return JUNIOR_LEAGUES.includes(questLevel);
}

export function isEarlyQuestLeague(questLevel) {
    return EARLY_LEAGUES.includes(questLevel);
}

export function isAssessmentSchemeEnabled(scheme) {
    return !!scheme && scheme.mode !== 'none';
}

export function isEarlyLeagueNoneMigrationComplete() {
    return state.get('schoolAssessmentNoneMigrated') === true;
}

export function createLegacyAssessmentDefaultsForLeague(questLevel) {
    if (isEarlyQuestLeague(questLevel)) {
        return {
            tests: { mode: 'none', maxScore: 40, scale: QUALITATIVE_SCALE_FALLBACK },
            dictations: { mode: 'none', maxScore: 100, scale: QUALITATIVE_SCALE_FALLBACK }
        };
    }

    if (isJuniorLeague(questLevel)) {
        return {
            tests: { mode: 'numeric', maxScore: 40 },
            dictations: { mode: 'qualitative', scale: QUALITATIVE_SCALE_FALLBACK }
        };
    }

    return {
        tests: { mode: 'numeric', maxScore: 100 },
        dictations: { mode: 'numeric', maxScore: 100 }
    };
}

function normalizeQualitativeScale(scale, fallbackScale = QUALITATIVE_SCALE_FALLBACK) {
    const candidates = Array.isArray(scale) && scale.length > 0 ? scale : fallbackScale;
    return candidates
        .map((entry, index) => {
            const label = String(entry?.label || '').trim();
            if (!label) return null;
            return {
                id: String(entry?.id || slugifyAssessmentLabel(label, index)).trim(),
                label,
                normalizedPercent: clampNormalizedPercent(entry?.normalizedPercent, fallbackScale[index]?.normalizedPercent || 0)
            };
        })
        .filter(Boolean);
}

export function withNoneMode(scheme) {
    const maxScore = Number(scheme?.maxScore);
    return {
        mode: 'none',
        maxScore: maxScore > 0 ? maxScore : 100,
        scale: normalizeQualitativeScale(scheme?.scale, QUALITATIVE_SCALE_FALLBACK)
    };
}

export function normalizeAssessmentScheme(rawScheme, fallbackScheme) {
    const fallback = fallbackScheme || { mode: 'numeric', maxScore: 100 };
    const requestedMode = rawScheme?.mode === 'qualitative' || rawScheme?.mode === 'numeric' || rawScheme?.mode === 'none'
        ? rawScheme.mode
        : null;
    const mode = requestedMode || fallback.mode || 'numeric';

    if (mode === 'none') {
        return withNoneMode({
            maxScore: rawScheme?.maxScore ?? fallback.maxScore,
            scale: rawScheme?.scale || fallback.scale
        });
    }

    if (mode === 'qualitative') {
        const scale = normalizeQualitativeScale(rawScheme?.scale, fallback.scale || QUALITATIVE_SCALE_FALLBACK);
        return {
            mode: 'qualitative',
            scale: scale.length > 0 ? scale : normalizeQualitativeScale(fallback.scale || QUALITATIVE_SCALE_FALLBACK)
        };
    }

    const fallbackMaxScore = Number(fallback.maxScore) > 0 ? Number(fallback.maxScore) : 100;
    const maxScore = Number(rawScheme?.maxScore);
    return {
        mode: 'numeric',
        maxScore: maxScore > 0 ? maxScore : fallbackMaxScore
    };
}

export function normalizeAssessmentConfig(rawConfig, questLevel = '') {
    const legacy = createLegacyAssessmentDefaultsForLeague(questLevel);
    const schoolDefaults = rawConfig || {};

    return {
        tests: normalizeAssessmentScheme(schoolDefaults.tests, legacy.tests),
        dictations: normalizeAssessmentScheme(schoolDefaults.dictations, legacy.dictations)
    };
}

export function normalizeAssessmentDefaultsByLeague(rawDefaults = {}, options = {}) {
    const normalized = questLeagues.reduce((acc, league) => {
        acc[league] = normalizeAssessmentConfig(rawDefaults?.[league], league);
        return acc;
    }, {});

    if (options.forceEarlyLeagueNone) {
        EARLY_LEAGUES.forEach((league) => {
            normalized[league] = {
                tests: withNoneMode(normalized[league].tests),
                dictations: withNoneMode(normalized[league].dictations)
            };
        });
    }

    return normalized;
}

export function getSchoolAssessmentDefaults() {
    return normalizeAssessmentDefaultsByLeague(state.get('schoolAssessmentDefaults') || {}, {
        forceEarlyLeagueNone: !isEarlyLeagueNoneMigrationComplete()
    });
}

export function normalizeClassAssessmentConfig(rawConfig, questLevel = '') {
    const normalized = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
    const defaults = createLegacyAssessmentDefaultsForLeague(questLevel);
    return {
        inheritSchoolDefaults: normalized.inheritSchoolDefaults !== false,
        tests: normalizeAssessmentScheme(normalized.tests, defaults.tests),
        dictations: normalizeAssessmentScheme(normalized.dictations, defaults.dictations)
    };
}

export function resolveAssessmentConfig(classData, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    const questLevel = classData?.questLevel || '';
    const schoolConfig = normalizeAssessmentConfig(schoolDefaults?.[questLevel], questLevel);
    const classConfig = normalizeClassAssessmentConfig(classData?.assessmentConfig, questLevel);
    const migrationComplete = options.earlyLeagueNoneMigrationComplete ?? isEarlyLeagueNoneMigrationComplete();

    if (isEarlyQuestLeague(questLevel) && !migrationComplete) {
        return {
            inheritSchoolDefaults: classConfig.inheritSchoolDefaults,
            tests: withNoneMode(classConfig.inheritSchoolDefaults ? schoolConfig.tests : classConfig.tests),
            dictations: withNoneMode(classConfig.inheritSchoolDefaults ? schoolConfig.dictations : classConfig.dictations)
        };
    }

    if (classConfig.inheritSchoolDefaults) {
        return {
            inheritSchoolDefaults: true,
            tests: schoolConfig.tests,
            dictations: schoolConfig.dictations
        };
    }

    return {
        inheritSchoolDefaults: false,
        tests: normalizeAssessmentScheme(classConfig.tests, schoolConfig.tests),
        dictations: normalizeAssessmentScheme(classConfig.dictations, schoolConfig.dictations)
    };
}

export function getAssessmentSchemeForClass(classData, type, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    const resolved = resolveAssessmentConfig(classData, schoolDefaults, options);
    return type === 'dictation' ? resolved.dictations : resolved.tests;
}

export function getAssessmentSchemeByClassId(classId, type, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    const classData = (state.get('allSchoolClasses') || []).find((item) => item.id === classId)
        || (state.get('allTeachersClasses') || []).find((item) => item.id === classId);
    return getAssessmentSchemeForClass(classData, type, schoolDefaults, options);
}

export function classUsesTests(classData, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    if (!classData) return true;
    return isAssessmentSchemeEnabled(getAssessmentSchemeForClass(classData, 'test', schoolDefaults, options));
}

export function classUsesDictations(classData, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    if (!classData) return true;
    return isAssessmentSchemeEnabled(getAssessmentSchemeForClass(classData, 'dictation', schoolDefaults, options));
}

export function classUsesAnyAssessments(classData, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    return classUsesTests(classData, schoolDefaults, options) || classUsesDictations(classData, schoolDefaults, options);
}

export function getClassAssessmentUsage(classData, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    const tests = classUsesTests(classData, schoolDefaults, options);
    const dictations = classUsesDictations(classData, schoolDefaults, options);
    return { tests, dictations, any: tests || dictations };
}

export function applyNoneToMatchingClassAssessment(classConfig, schoolConfig, questLevel) {
    const normalized = normalizeClassAssessmentConfig(classConfig, questLevel);
    if (normalized.inheritSchoolDefaults) return normalized;
    return {
        inheritSchoolDefaults: false,
        tests: schoolConfig?.tests?.mode === 'none' ? withNoneMode(normalized.tests) : normalized.tests,
        dictations: schoolConfig?.dictations?.mode === 'none' ? withNoneMode(normalized.dictations) : normalized.dictations
    };
}

function normalizeScaleForSnapshot(scale = []) {
    return normalizeQualitativeScale(scale, QUALITATIVE_SCALE_FALLBACK).map((entry) => ({
        id: entry.id,
        label: entry.label,
        normalizedPercent: entry.normalizedPercent
    }));
}

export function buildAssessmentSnapshot(scheme) {
    if (!scheme || scheme.mode === 'none') return null;
    if (scheme.mode === 'qualitative') {
        return {
            mode: 'qualitative',
            scale: normalizeScaleForSnapshot(scheme.scale)
        };
    }
    return {
        mode: 'numeric',
        maxScore: Number(scheme.maxScore) > 0 ? Number(scheme.maxScore) : 100
    };
}

export function getSchemeForScore(scoreRecord, classData = null, schoolDefaults = getSchoolAssessmentDefaults()) {
    if (scoreRecord?.gradingSnapshot?.mode) {
        return normalizeAssessmentScheme(scoreRecord.gradingSnapshot, scoreRecord.gradingSnapshot);
    }

    const fallbackClass = classData
        || ((scoreRecord?.classId
            ? (state.get('allSchoolClasses') || []).find((item) => item.id === scoreRecord.classId)
            : null)
        || (scoreRecord?.classId
            ? (state.get('allTeachersClasses') || []).find((item) => item.id === scoreRecord.classId)
            : null));

    return getAssessmentSchemeForClass(fallbackClass, scoreRecord?.type || 'test', schoolDefaults);
}

export function getNormalizedPercentForScore(scoreRecord, classData = null, schoolDefaults = getSchoolAssessmentDefaults()) {
    if (!scoreRecord || isUnmarkableScore(scoreRecord)) return null;
    if (scoreRecord.normalizedPercent !== null && scoreRecord.normalizedPercent !== undefined && scoreRecord.normalizedPercent !== ''
        && Number.isFinite(Number(scoreRecord.normalizedPercent))) {
        return clampNormalizedPercent(scoreRecord.normalizedPercent, 0);
    }

    const scheme = getSchemeForScore(scoreRecord, classData, schoolDefaults);
    if (scheme.mode === 'qualitative') {
        const match = (scheme.scale || []).find((entry) => entry.label === scoreRecord.scoreQualitative);
        return match ? clampNormalizedPercent(match.normalizedPercent, 0) : null;
    }

    const maxScore = Number(scoreRecord.maxScore || scheme.maxScore);
    const scoreNumeric = Number(scoreRecord.scoreNumeric);
    if (!(maxScore > 0) || !Number.isFinite(scoreNumeric)) return null;
    return clampNormalizedPercent((scoreNumeric / maxScore) * 100, 0);
}

export function getAssessmentValueLabel(scoreRecord, classData = null, schoolDefaults = getSchoolAssessmentDefaults()) {
    if (!scoreRecord) return '';
    if (isUnmarkableScore(scoreRecord)) return UNMARKABLE_MARK;
    const scheme = getSchemeForScore(scoreRecord, classData, schoolDefaults);

    if (scheme.mode === 'qualitative' || scoreRecord.scoreQualitative) {
        return String(scoreRecord.scoreQualitative || '').trim();
    }

    const maxScore = Number(scoreRecord.maxScore || scheme.maxScore);
    if (Number.isFinite(Number(scoreRecord.scoreNumeric)) && maxScore > 0) {
        return `${scoreRecord.scoreNumeric}/${maxScore}`;
    }

    return '';
}

export function describeAssessmentScheme(scheme) {
    if (!scheme) return 'Not configured';
    if (scheme.mode === 'none') return 'Not used';
    if (scheme.mode === 'qualitative') {
        return (scheme.scale || []).map((entry) => `${entry.label} (${entry.normalizedPercent}%)`).join(' • ');
    }
    return `Numeric / ${scheme.maxScore || 100}`;
}

export function getNearestQualitativeLabel(scheme, normalizedPercent) {
    if (!scheme || scheme.mode !== 'qualitative' || !Number.isFinite(Number(normalizedPercent))) return '';
    const scale = scheme.scale || [];
    if (scale.length === 0) return '';
    return scale.reduce((closest, entry) => {
        if (!closest) return entry;
        return Math.abs(entry.normalizedPercent - normalizedPercent) < Math.abs(closest.normalizedPercent - normalizedPercent)
            ? entry
            : closest;
    }, null)?.label || '';
}

export function createAssessmentScorePayload({ studentId, classId, type, title, teacherId, date, value, notes = null, classData = null, schoolDefaults = getSchoolAssessmentDefaults(), earlyLeagueNoneMigrationComplete }) {
    const resolveOptions = { earlyLeagueNoneMigrationComplete };
    const scheme = classData
        ? getAssessmentSchemeForClass(classData, type, schoolDefaults, resolveOptions)
        : getAssessmentSchemeByClassId(classId, type, schoolDefaults, resolveOptions);
    if (!isAssessmentSchemeEnabled(scheme)) {
        throw new Error('This class does not use this assessment type.');
    }
    const snapshot = buildAssessmentSnapshot(scheme);
    const payload = {
        studentId,
        classId,
        date,
        type,
        title: type === 'test' ? title : null,
        teacherId,
        notes,
        scoreNumeric: null,
        scoreQualitative: null,
        maxScore: scheme.mode === 'numeric' ? scheme.maxScore : null,
        gradingMode: scheme.mode,
        gradingSnapshot: snapshot,
        normalizedPercent: null,
        unmarkable: false
    };

    if (String(value ?? '').trim() === UNMARKABLE_MARK) {
        // Recorded on purpose with no score: scoreNumeric, scoreQualitative and normalizedPercent stay null.
        payload.unmarkable = true;
        return payload;
    }

    if (scheme.mode === 'qualitative') {
        // Only one of the class's own grade words may be saved (never a silent fallback to the top grade).
        const selected = (scheme.scale || []).find((entry) => entry.label === value);
        if (!selected) {
            throw new Error('Please choose one of the grade stamps, or ? if it could not be marked.');
        }
        payload.scoreQualitative = selected.label;
        payload.normalizedPercent = selected.normalizedPercent;
    } else {
        const numericValue = Number(value);
        const text = String(value ?? '').trim();
        if (!/^\d+(\.\d+)?$/.test(text) || !Number.isFinite(numericValue)) {
            throw new Error('Please write a number or ? for each score.');
        }
        if (numericValue > scheme.maxScore) {
            throw new Error(`Scores for this paper go up to ${scheme.maxScore}.`);
        }
        payload.scoreNumeric = numericValue;
        payload.maxScore = scheme.maxScore;
        payload.normalizedPercent = clampNormalizedPercent((numericValue / scheme.maxScore) * 100, 0);
    }

    return payload;
}

export function getAssessmentAverage(scores = [], classData = null, schoolDefaults = getSchoolAssessmentDefaults()) {
    const normalized = scores
        .map((score) => getNormalizedPercentForScore(score, classData, schoolDefaults))
        .filter((value) => Number.isFinite(value));
    if (normalized.length === 0) return null;
    return normalized.reduce((sum, value) => sum + value, 0) / normalized.length;
}

export function getQualitativeDistribution(scores = [], classData = null, schoolDefaults = getSchoolAssessmentDefaults()) {
    const distribution = {};
    scores.forEach((score) => {
        const scheme = getSchemeForScore(score, classData, schoolDefaults);
        if (scheme.mode !== 'qualitative' || !score.scoreQualitative) return;
        distribution[score.scoreQualitative] = (distribution[score.scoreQualitative] || 0) + 1;
    });
    return distribution;
}

export function getWeightedAcademicAverage(testScores = [], dictationScores = [], classData = null, schoolDefaults = getSchoolAssessmentDefaults(), options = {}) {
    const usesTests = classUsesTests(classData, schoolDefaults, options);
    const usesDictations = classUsesDictations(classData, schoolDefaults, options);
    if (!usesTests && !usesDictations) return null;

    const testAvg = usesTests ? getAssessmentAverage(testScores, classData, schoolDefaults) : null;
    const dictationAvg = usesDictations ? getAssessmentAverage(dictationScores, classData, schoolDefaults) : null;

    if (testAvg !== null && dictationAvg !== null) {
        return (testAvg * 0.6) + (dictationAvg * 0.4);
    }
    if (testAvg !== null) return testAvg;
    if (dictationAvg !== null) return dictationAvg;
    return 0;
}

export function qualifiesForHighScore(scoreRecord, type = scoreRecord?.type || 'test', classData = null, schoolDefaults = getSchoolAssessmentDefaults()) {
    const normalized = getNormalizedPercentForScore(scoreRecord, classData, schoolDefaults);
    if (!Number.isFinite(normalized)) return false;
    if (type === 'dictation') return normalized > 84;
    return normalized >= 95;
}

function buildDateTimeForLesson(dateString, timeString, fallbackHour = 12, fallbackMinute = 0) {
    const parsed = utils.parseFlexibleDate(dateString);
    if (!parsed) return null;
    const output = new Date(parsed);
    if (typeof timeString === 'string' && /^\d{2}:\d{2}$/.test(timeString)) {
        const [hours, minutes] = timeString.split(':').map(Number);
        output.setHours(hours, minutes, 0, 0);
        return output;
    }
    output.setHours(fallbackHour, fallbackMinute, 0, 0);
    return output;
}

function formatClockTime(dateValue) {
    if (!(dateValue instanceof Date) || Number.isNaN(dateValue.getTime())) return '';
    return dateValue.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function getRelativeTimeLabel(targetDate, now = new Date()) {
    if (!(targetDate instanceof Date) || Number.isNaN(targetDate.getTime())) return '';
    const diffMs = targetDate.getTime() - now.getTime();
    const diffMinutes = Math.round(diffMs / 60000);
    const absMinutes = Math.abs(diffMinutes);
    if (absMinutes < 1) return 'right now';
    if (absMinutes < 60) return diffMinutes > 0 ? `in ${absMinutes} min` : `${absMinutes} min ago`;
    const hours = Math.floor(absMinutes / 60);
    const minutes = absMinutes % 60;
    const hourText = `${hours}h${minutes ? ` ${minutes}m` : ''}`;
    return diffMinutes > 0 ? `in ${hourText}` : `${hourText} ago`;
}

function getCreatedAtTime(value) {
    if (!value) return 0;
    if (typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value.seconds === 'number') return value.seconds * 1000;
    if (typeof value._seconds === 'number') return value._seconds * 1000;
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
}

function toDayKey(dateValue) {
    const d = utils.parseFlexibleDate(dateValue);
    if (!d) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getAllScheduledTestAssignments() {
    return extractScheduledTestsFromAssignments(state.get('allQuestAssignments') || []);
}

/**
 * Every (normalised) name an announced test was logged under: the announced title, plus
 * marks logged on the test day under a matching name ("Unit 7" → "Unit 7 (CPP1)").
 */
export function getScheduledPaperTitles(assignment) {
    const dayKey = toDayKey(assignment?.testData?.date);
    if (!dayKey) return new Set();
    const ownTitle = normalizePaperTitle(assignment.testData.title);
    const otherTitlesThatDay = getAllScheduledTestAssignments()
        .filter((item) => item.classId === assignment.classId && item.testData && toDayKey(item.testData.date) === dayKey)
        .map((item) => item.testData.title)
        .filter((t) => normalizePaperTitle(t) !== ownTitle);
    const testScores = (state.get('allWrittenScores') || [])
        .filter((score) => score.classId === assignment.classId && score.type === 'test')
        .map((score) => ({ title: score.title, dayKey: toDayKey(score.date) }));
    return paperTitlesForScheduledTest({ title: assignment.testData.title, dayKey }, testScores, { otherTitlesThatDay });
}

/** Normalised logged title → the title it was announced with, for this class's announced tests. */
export function getAnnouncedPaperLinks(classId) {
    const links = new Map();
    dedupeScheduledAssignments(getAllScheduledTestAssignments()
        .filter((item) => item.classId === classId && item.testData?.date))
        .forEach((assignment) => {
            const announced = String(assignment.testData.title || '').trim();
            getScheduledPaperTitles(assignment).forEach((title) => {
                if (!links.has(title)) links.set(title, announced);
            });
        });
    return links;
}

function getAssessmentScoreMatches(assignment, type = 'test') {
    const scheduledDate = assignment?.testData?.date;
    const paperTitles = type === 'test' ? getScheduledPaperTitles(assignment) : null;
    return (state.get('allWrittenScores') || []).filter((score) => {
        if (score.classId !== assignment.classId || score.type !== type) return false;
        if (!utils.datesMatch(score.date, scheduledDate)) return false;
        if (type !== 'test') return true;
        return paperTitles.has(normalizePaperTitle(score.title));
    });
}

function getStudentsExpectedForScheduledAssessment(assignment) {
    if (!assignment?.testData?.date) return [];

    const classStudents = (state.get('allStudents') || []).filter((student) => student.classId === assignment.classId);
    const scheduledEnd = utils.parseFlexibleDate(assignment.testData.date);
    if (scheduledEnd) scheduledEnd.setHours(23, 59, 59, 999);

    return classStudents.filter((student) => {
        if (student.createdAt) {
            const joinDate = student.createdAt.toDate ? student.createdAt.toDate() : new Date(student.createdAt);
            if (scheduledEnd && joinDate > scheduledEnd) return false;
        }
        return true;
    });
}

function getScoresFulfillingScheduledAssessment(assignment, type = 'test', eligibleStudentIds = null) {
    if (!assignment?.testData?.date) return [];
    if (type !== 'test') return getAssessmentScoreMatches(assignment, type);

    const scheduledTitle = String(assignment.testData.title || '').trim();
    const scheduledKey = normalizePaperTitle(scheduledTitle);
    const scheduledDate = utils.parseFlexibleDate(assignment.testData.date);
    if (!scheduledDate) return [];
    const paperTitles = getScheduledPaperTitles(assignment);

    const scheduledAssignments = dedupeScheduledAssignments(
        getAllScheduledTestAssignments()
            .filter((item) => item.classId === assignment.classId && item.testData)
            .filter((item) => normalizePaperTitle(item.testData?.title) === scheduledKey)
    ).sort((a, b) => {
        const timeA = utils.parseFlexibleDate(a.testData?.date)?.getTime() || 0;
        const timeB = utils.parseFlexibleDate(b.testData?.date)?.getTime() || 0;
        if (timeA !== timeB) return timeA - timeB;
        const createdDiff = getCreatedAtTime(a.createdAt) - getCreatedAtTime(b.createdAt);
        if (createdDiff !== 0) return createdDiff;
        return String(a.id || '').localeCompare(String(b.id || ''));
    });

    const assignmentKey = `${assignment.classId}__${assignment.testData.date || ''}__${scheduledKey}`;
    const occurrenceIndex = Math.max(0, scheduledAssignments.findIndex((item) => (
        `${item.classId}__${item.testData?.date || ''}__${normalizePaperTitle(item.testData?.title)}` === assignmentKey
    )));
    const firstOccurrenceDate = utils.parseFlexibleDate(scheduledAssignments[0]?.testData?.date) || scheduledDate;
    const allowedStudents = eligibleStudentIds ? new Set(eligibleStudentIds) : null;
    const scoresByStudent = new Map();

    (state.get('allWrittenScores') || [])
        .filter((score) => {
            if (score.classId !== assignment.classId || score.type !== type) return false;
            if (!paperTitles.has(normalizePaperTitle(score.title))) return false;
            if (allowedStudents && !allowedStudents.has(score.studentId)) return false;
            const scoreDate = utils.parseFlexibleDate(score.date);
            return !!scoreDate && scoreDate >= firstOccurrenceDate;
        })
        .sort((a, b) => {
            const timeA = utils.parseFlexibleDate(a.date)?.getTime() || 0;
            const timeB = utils.parseFlexibleDate(b.date)?.getTime() || 0;
            if (timeA !== timeB) return timeA - timeB;
            const createdDiff = getCreatedAtTime(a.createdAt) - getCreatedAtTime(b.createdAt);
            if (createdDiff !== 0) return createdDiff;
            return String(a.id || '').localeCompare(String(b.id || ''));
        })
        .forEach((score) => {
            const existing = scoresByStudent.get(score.studentId) || [];
            existing.push(score);
            scoresByStudent.set(score.studentId, existing);
        });

    const matchedScores = [];
    scoresByStudent.forEach((studentScores) => {
        const matchedScore = studentScores[occurrenceIndex];
        if (matchedScore) matchedScores.push(matchedScore);
    });

    return matchedScores;
}

export function dedupeScheduledAssignments(assignments = []) {
    const seen = new Map();
    assignments.forEach((assignment) => {
        const key = `${assignment.classId}__${assignment.testData?.date || ''}__${assignment.testData?.title || ''}`;
        if (!seen.has(key)) {
            seen.set(key, assignment);
        }
    });
    return [...seen.values()];
}

/** Most recent assignment for this class on the given calendar day (quest board can have revisits). */
export function getScheduledAssignmentForClassOnDate(classId, dateStr) {
    const list = getAllScheduledTestAssignments()
        .filter((assignment) =>
            assignment.classId === classId &&
            assignment.testData &&
            utils.datesMatch(assignment.testData.date, dateStr)
        )
        .sort((a, b) => {
            const toSec = (x) =>
                Number(x.createdAt?.seconds)
                || (typeof x.createdAt?.toMillis === 'function' ? x.createdAt.toMillis() / 1000 : 0)
                || Number(x.createdAt?._seconds)
                || 0;
            return toSec(b) - toSec(a);
        });
    const deduped = dedupeScheduledAssignments(list);
    return deduped[0] || null;
}

/**
 * Students who still need a score row for this scheduled test (respects roster + attendance on that date + join-after-test).
 */
export function getStudentsAwaitingGradeForScheduledStatus(status) {
    if (!status || status.isConcluded || !status.testData?.date) return [];

    const expectedStudents = getStudentsExpectedForScheduledAssessment(status);
    const scoredStudentIds = new Set((status.matchingScores || []).map((score) => score.studentId));

    return expectedStudents.filter((student) => !scoredStudentIds.has(student.id));
}

export function listScheduledAssessmentsNeedingGrades(classId = null) {
    const myClassIds = new Set((state.get('allTeachersClasses') || []).map((item) => item.id));
    const assignments = dedupeScheduledAssignments(
        getAllScheduledTestAssignments()
            .filter((assignment) => assignment.testData)
            .filter((assignment) => myClassIds.has(assignment.classId))
            .filter((assignment) => !classId || assignment.classId === classId)
    );

    return assignments
        .map((assignment) => getScheduledAssessmentStatus(assignment))
        .filter(Boolean)
        .filter((s) => !s.isConcluded)
        .sort((a, b) => {
            const timeA = a.scheduledDate?.getTime() || 0;
            const timeB = b.scheduledDate?.getTime() || 0;
            if (timeA !== timeB) return timeA - timeB;
            return (a.testData?.title || '').localeCompare(b.testData?.title || '');
        });
}

export function getScheduledAssessmentStatus(assignment, options = {}) {
    if (!assignment?.testData?.date) return null;
    const now = options.now instanceof Date ? options.now : new Date();
    const type = options.type || 'test';
    const schoolClasses = state.get('allSchoolClasses') || [];
    const classData = options.classData
        || schoolClasses.find((item) => item.id === assignment.classId)
        || (state.get('allTeachersClasses') || []).find((item) => item.id === assignment.classId)
        || null;
    const schoolDefaults = options.schoolDefaults || getSchoolAssessmentDefaults();
    const resolveOptions = { earlyLeagueNoneMigrationComplete: options.earlyLeagueNoneMigrationComplete };
    if (classData) {
        const usesType = type === 'dictation'
            ? classUsesDictations(classData, schoolDefaults, resolveOptions)
            : classUsesTests(classData, schoolDefaults, resolveOptions);
        if (!usesType) return null;
    }
    const scheduledDate = utils.parseFlexibleDate(assignment.testData.date);
    if (!scheduledDate) return null;

    const todayKey = utils.getTodayDateString();
    const isToday = utils.datesMatch(assignment.testData.date, todayKey);
    const startAt = buildDateTimeForLesson(assignment.testData.date, classData?.timeStart, 12, 0);
    const endAt = buildDateTimeForLesson(
        assignment.testData.date,
        classData?.timeEnd,
        startAt ? startAt.getHours() + 1 : 13,
        startAt ? startAt.getMinutes() : 0
    );
    const studentsAtTestTime = getStudentsExpectedForScheduledAssessment(assignment);
    const matchingScores = getScoresFulfillingScheduledAssessment(
        assignment,
        type,
        studentsAtTestTime.map((student) => student.id)
    );
    const scoredStudentIds = new Set(matchingScores.map(s => s.studentId));
    const expectedScoreCount = studentsAtTestTime.length;
    const hasResults = matchingScores.length > 0;
    const allScored = expectedScoreCount > 0
        ? studentsAtTestTime.every(s => scoredStudentIds.has(s.id))
        : hasResults;

    const dateOnly = new Date(scheduledDate);
    dateOnly.setHours(0, 0, 0, 0);
    const todayOnly = new Date(now);
    todayOnly.setHours(0, 0, 0, 0);
    const dayDiff = Math.round((dateOnly.getTime() - todayOnly.getTime()) / 86400000);
    // Once a sat test has marks it is marked; anyone left out is a makeup (Pending Makeups).
    const isConcluded = allScored || (hasResults && dayDiff <= 0);
    const makeupCount = isConcluded ? Math.max(0, expectedScoreCount - matchingScores.length) : 0;
    const markedChip = makeupCount > 0
        ? `${matchingScores.length}/${expectedScoreCount} marked · ${makeupCount} makeup${makeupCount === 1 ? '' : 's'}`
        : `${matchingScores.length}/${expectedScoreCount || matchingScores.length} logged`;

    let phase = 'scheduled';
    if (isConcluded) {
        phase = isToday ? 'completed_today' : 'completed';
    } else if (dayDiff < 0) {
        phase = 'missed';
    } else if (isToday) {
        if (startAt && endAt) {
            if (now < startAt) phase = 'later_today';
            else if (now > endAt) phase = 'window_passed';
            else phase = 'in_progress';
        } else {
            phase = 'today';
        }
    } else if (dayDiff === 1) {
        phase = 'tomorrow';
    }

    const dateLabel = scheduledDate.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const timeRangeLabel = startAt && endAt ? `${formatClockTime(startAt)}-${formatClockTime(endAt)}` : '';

    let statusLabel = 'Upcoming';
    let detailLabel = dateLabel;
    let chipLabel = dayDiff > 1 ? `In ${dayDiff} days` : 'Scheduled';
    let tone = 'amber';
    let icon = 'clock';

    if (phase === 'later_today') {
        statusLabel = 'Later Today';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = startAt ? `Starts ${getRelativeTimeLabel(startAt, now)}` : 'Today';
        tone = 'rose';
        icon = 'hourglass-start';
    } else if (phase === 'in_progress') {
        statusLabel = 'Live Now';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : `${dateLabel} • Class in progress`;
        chipLabel = endAt ? `Ends ${formatClockTime(endAt)}` : 'Happening now';
        tone = 'red';
        icon = 'bolt';
    } else if (phase === 'window_passed') {
        statusLabel = 'Lesson Finished';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = 'Log results';
        tone = 'orange';
        icon = 'clipboard-check';
    } else if (phase === 'completed_today') {
        statusLabel = 'Completed Today';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = markedChip;
        tone = 'emerald';
        icon = 'check-circle';
    } else if (phase === 'completed') {
        statusLabel = 'Completed';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = markedChip;
        tone = 'emerald';
        icon = 'check-circle';
    } else if (phase === 'missed') {
        // The test was sat but no marks are in yet (with marks it would be marked, above).
        statusLabel = 'Ready to mark';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = dayDiff === -1 ? 'Sat yesterday' : `Sat ${Math.abs(dayDiff)} days ago`;
        tone = 'orange';
        icon = 'clipboard-check';
    } else if (phase === 'today') {
        statusLabel = 'Today';
        detailLabel = dateLabel;
        chipLabel = matchingScores.length > 0
            ? `${matchingScores.length}/${expectedScoreCount || matchingScores.length} logged`
            : 'Scheduled today';
        tone = 'rose';
        icon = 'calendar-day';
    } else if (phase === 'tomorrow') {
        statusLabel = 'Tomorrow';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = 'Tomorrow';
        tone = 'amber';
        icon = 'calendar-day';
    } else {
        statusLabel = 'Upcoming';
        detailLabel = timeRangeLabel ? `${dateLabel} • ${timeRangeLabel}` : dateLabel;
        chipLabel = dayDiff > 1 ? `In ${dayDiff} days` : 'Scheduled';
        tone = 'amber';
        icon = 'clock';
    }

    if ((phase === 'later_today' || phase === 'in_progress' || phase === 'window_passed') && matchingScores.length > 0) {
        chipLabel = `${matchingScores.length}/${expectedScoreCount || matchingScores.length} logged`;
    }

    return {
        ...assignment,
        classData,
        scheduledDate,
        startAt,
        endAt,
        isToday,
        dayDiff,
        phase,
        hasResults,
        isConcluded,
        makeupCount,
        matchingScores,
        scoreCount: matchingScores.length,
        expectedScoreCount,
        dateLabel,
        timeRangeLabel,
        statusLabel,
        detailLabel,
        chipLabel,
        tone,
        icon
    };
}

export function getUpcomingScheduledAssessment(classId = null) {
    const myClassIds = new Set((state.get('allTeachersClasses') || []).map((item) => item.id));
    const assignments = dedupeScheduledAssignments(
        getAllScheduledTestAssignments()
            .filter((assignment) => assignment.testData)
            .filter((assignment) => myClassIds.has(assignment.classId))
            .filter((assignment) => !classId || assignment.classId === classId)
    );

    return assignments
        .map((assignment) => getScheduledAssessmentStatus(assignment))
        .filter(Boolean)
        .filter((status) => status.phase !== 'completed' && status.phase !== 'completed_today')
        .sort((a, b) => {
            // Past-due and "log now" states beat far-future tests so grading is never buried.
            const priority = {
                in_progress: 0,
                window_passed: 1,
                missed: 2,
                later_today: 3,
                today: 4,
                tomorrow: 5,
                scheduled: 6
            };
            const phaseDiff = (priority[a.phase] ?? 99) - (priority[b.phase] ?? 99);
            if (phaseDiff !== 0) return phaseDiff;
            const timeA = a.startAt?.getTime() || a.scheduledDate?.getTime() || Number.MAX_SAFE_INTEGER;
            const timeB = b.startAt?.getTime() || b.scheduledDate?.getTime() || Number.MAX_SAFE_INTEGER;
            if (timeA !== timeB) return timeA - timeB;
            return (a.classData?.name || '').localeCompare(b.classData?.name || '');
        })[0] || null;
}

export function getNextAssessmentOccurrenceForToday(classId = null) {
    const today = utils.getTodayDateString();
    const myClassIds = new Set((state.get('allTeachersClasses') || []).map((item) => item.id));
    const assignments = dedupeScheduledAssignments(getAllScheduledTestAssignments()
        .filter((assignment) => assignment.testData && utils.datesMatch(assignment.testData.date, today))
        .filter((assignment) => myClassIds.has(assignment.classId))
        .filter((assignment) => !classId || assignment.classId === classId));

    return assignments
        .map((assignment) => getScheduledAssessmentStatus(assignment))
        .filter(Boolean)
        .filter((status) => status.phase !== 'completed_today')
        .sort((a, b) => {
        const timeA = a.classData?.timeStart || '99:99';
        const timeB = b.classData?.timeStart || '99:99';
        if (timeA !== timeB) return timeA.localeCompare(timeB);
        return (a.classData?.name || '').localeCompare(b.classData?.name || '');
    });
}
