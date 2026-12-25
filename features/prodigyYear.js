// features/prodigyYear.js: reads the finished months of this school year and finds each one's Prodigy.
// Shared by the Hall of Prodigies, the certificates and the Grand Guild Ceremony.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { getNormalizedPercentForScore } from './assessmentConfig.js';
import { getAwardLogMonthlyStarCredit } from './awardLogReasonMeta.js';
import { buildHeroTieStats, pickProdigyWinners, rankHeroes } from './heroRanking.js';
import { isSettledMonth } from './finishedMonthsCore.mjs';
import { getSchoolYearStartMonthDate, getViewableCompletedMonthStart } from '../utils/schoolYear.js';

/** Same rules as the Ceremony and the Hero's Challenge (features/heroRanking.js). */
export function buildProdigyMonthOutcome(students, monthlyLogs, allScores, viewYear, viewMonthIndex, archivedByStudentId = {}) {
    const logsOf = new Map();
    monthlyLogs.forEach((log) => { if (logsOf.has(log.studentId)) logsOf.get(log.studentId).push(log); else logsOf.set(log.studentId, [log]); });
    const scoresOf = new Map();
    allScores.forEach((score) => {
        const date = utils.parseFlexibleDate(score.date);
        if (!date || date.getMonth() !== viewMonthIndex || date.getFullYear() !== viewYear) return;
        if (scoresOf.has(score.studentId)) scoresOf.get(score.studentId).push(score); else scoresOf.set(score.studentId, [score]);
    });
    const ranked = rankHeroes(students.map((student) => {
        const studentLogs = logsOf.get(student.id) || [];
        const totalStars = Object.prototype.hasOwnProperty.call(archivedByStudentId, student.id)
            ? (Number(archivedByStudentId[student.id]) || 0)
            : studentLogs.reduce((sum, log) => sum + getAwardLogMonthlyStarCredit(log), 0);
        return {
            ...student,
            stars: totalStars,
            monthlyStars: totalStars,
            stats: buildHeroTieStats(studentLogs, scoresOf.get(student.id) || [], getNormalizedPercentForScore)
        };
    }));
    const winners = pickProdigyWinners(ranked);
    return { studentStats: ranked, winners, topStudent: winners.length ? ranked[0] : null };
}

/** The first month of this school year and its newest finished month (null while the first is still running). */
export function prodigyYearSpan(now = today()) {
    const startsAt = state.getActiveSchoolYearStartDate();
    const yearKey = state.getActiveSchoolYearKey();
    return {
        start: getSchoolYearStartMonthDate(startsAt, yearKey) || new Date(now.getFullYear(), now.getMonth(), 1),
        latest: getViewableCompletedMonthStart({ startsAt, yearKey, now }),
        end: state.getActiveSchoolYearEndDate?.() || null
    };
}

// A closed month's awards of one class, kept while the app is open. Its star totals are asked for each time
// (that costs nothing while they are unchanged), so a corrected month is right the next time the hall opens.
const monthAwards = new Map();

async function readFromSchool(classId, at) {
    const year = at.getFullYear();
    const monthIndex = at.getMonth();
    const key = `${state.getActiveSchoolYearKey() || 'legacy'}|${classId}|${utils.getMonthKey(at)}`;
    const awards = async () => {
        if (monthAwards.has(key)) return monthAwards.get(key);
        const { fetchLogsForMonth } = await import('../db/queries.js');
        const logs = (await fetchLogsForMonth(year, monthIndex + 1, { throwOnError: true })).filter((log) => log.classId === classId);
        if (isSettledMonth(year, monthIndex + 1)) monthAwards.set(key, logs);
        return logs;
    };
    const [logs, archived] = await Promise.all([awards(), state.fetchMonthlyHistory(utils.getMonthKey(at), { throwOnError: true })]);
    return { logs, archived };
}

let readMonth = readFromSchool;
let today = () => new Date();
/** The preview page reads made-up months, on a day of its own, and never the school's. */
export function setProdigyMonthReader(read, now = today) { readMonth = read; today = now; }

/**
 * Every finished month of the year for one class:
 * Map(monthKey -> { status: 'read' | 'unread', winners, ranked, logs, quiet }). A month that could not be read says so;
 * it is never taken for a month without a Prodigy.
 */
export async function readProdigyYear(classId, now = today()) {
    const { start, latest } = prodigyYearSpan(now);
    const months = [];
    if (latest) for (const at = new Date(start); at <= latest; at.setMonth(at.getMonth() + 1)) months.push(new Date(at));
    const read = await Promise.all(months.map((at) => readMonth(classId, at).catch((error) => {
        console.error('Hall of Prodigies: a month could not be read:', utils.getMonthKey(at), error);
        return null;
    })));
    // Taken after the reading, so children who arrived meanwhile are counted.
    const students = (state.get('allStudents') || []).filter((student) => student.classId === classId);
    const scores = (state.get('allWrittenScores') || []).filter((score) => score.classId === classId);
    const outcomes = new Map();
    months.forEach((at, index) => {
        const key = utils.getMonthKey(at);
        if (!read[index]) { outcomes.set(key, { status: 'unread', winners: [], ranked: [], logs: [], quiet: false }); return; }
        const { logs, archived } = read[index];
        const { winners, studentStats } = buildProdigyMonthOutcome(students, logs, scores, at.getFullYear(), at.getMonth(), archived || {});
        outcomes.set(key, {
            status: 'read', winners, ranked: studentStats, logs,
            quiet: !logs.length && !students.some((student) => Number(archived?.[student.id]) > 0)
        });
    });
    return outcomes;
}

/** How often each hero was Prodigy or Co-Prodigy this school year. */
export async function getProdigyCountsForClass(classId) {
    const winCounts = new Map();
    const winnersByMonth = new Map();
    (await readProdigyYear(classId)).forEach(({ winners }, key) => {
        winnersByMonth.set(key, winners.map((winner) => winner.id));
        winners.forEach((winner) => winCounts.set(winner.id, (winCounts.get(winner.id) || 0) + 1));
    });
    return { winCounts, winnersByMonth };
}
