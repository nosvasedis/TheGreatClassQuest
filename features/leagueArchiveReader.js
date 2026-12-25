// features/leagueArchiveReader.js
// Rebuilds a closed month of the Team Quest from that month's own facts, for the League Archive
// (ui/modals/leagueArchive.js): its heroes and their stars, the class's own Team Quest gifts, the
// quest level it raced at, its lessons and holidays, and the goal it had to fill. The reads are passed in,
// so the tests and the preview page run it on made-up classes. A month with a read missing says
// which (`missing`) and is never remembered: asking for it again tries again.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { questLeagues } from '../constants.js';
import { getAwardLogMonthlyStarCredit, STAR_MANAGER_SOURCE } from './awardLogReasonMeta.js';
import {
    buildArchiveMonthEntry,
    collectArchiveCrossings,
    keepCeremonyResults,
    listArchiveLostLessons,
    resolveArchiveHeroStars,
    sumArchiveLogStarsByStudent
} from './leagueArchiveCore.mjs';

const PATIENCE_MS = 8000;

/** The school's own records. Each throws when it could not be read. */
export const schoolReads = Object.freeze({
    /** Every star row written during the month. */
    async monthLogs(monthKey) {
        const { fetchLogsForMonth } = await import('../db/queries.js');
        const [year, month] = monthKey.split('-').map(Number);
        return fetchLogsForMonth(year, month, { throwOnError: true });
    },
    /**
     * Star Manager rows of the year (Settings › Add Historical Award). They are written later than
     * the lesson they are for, so a read by write time files them in the wrong month: they
     * are matched to their month by their own date instead.
     */
    async managerLogs() {
        return yearRows('award_log', ['source', '==', STAR_MANAGER_SOURCE]);
    },
    /** The heroes' month totals, archived when the next month began. */
    monthTotals: (monthKey) => state.fetchMonthlyHistory(monthKey, { throwOnError: true }),
    /** The year's Portal crossings. */
    async questHistory() {
        return yearRows('quest_history');
    },
    /** What the Ceremonies of the Month announced for that month. */
    async ceremonies(monthKey) {
        const { db, query, collection, where, getDocs } = await import('../firebase.js');
        const { PUBLIC_DATA_PATH } = await import('../utils/tenant.mjs');
        const snap = await getDocs(query(collection(db, `${PUBLIC_DATA_PATH}/ceremony_snapshots`), where('monthKey', '==', monthKey)));
        return snap.docs.map((d) => d.data());
    }
});

async function yearRows(name, more = null) {
    const yearKey = state.getActiveSchoolYearKey();
    if (!yearKey) throw new Error('School year unavailable; past months cannot be read.');
    const { db, query, collection, where, getDocs } = await import('../firebase.js');
    const { PUBLIC_DATA_PATH } = await import('../utils/tenant.mjs');
    const snap = await getDocs(query(collection(db, `${PUBLIC_DATA_PATH}/${name}`), where('schoolYearKey', '==', yearKey), ...(more ? [where(...more)] : [])));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

const timeOf = (at) => (typeof at?.toMillis === 'function' ? at.toMillis() : at?.seconds ? at.seconds * 1000 : at ? new Date(at).getTime() : NaN);

/**
 * The standings the Ceremonies of the Month announced, by league. Every class of a league holds its own
 * ceremony; the first one held is the league's result, so its places always fit together. The
 * youngest leagues' Growth Festival announces no places or goals, so it has no standings here.
 */
export function readCeremonyTables(snapshots = [], yearKey = '') {
    const tables = new Map();
    const heldAt = (data) => { const at = timeOf(data.lockedAt); return Number.isFinite(at) ? at : Infinity; };
    snapshots
        .filter((data) => ['locked', 'completed'].includes(data?.status) && (!data.schoolYearKey || data.schoolYearKey === yearKey) && data.mode !== 'growth_festival' && data.questLeague)
        .sort((a, b) => (heldAt(a) === heldAt(b) ? 0 : heldAt(a) - heldAt(b)))
        .forEach((data) => {
            const rows = (Array.isArray(data.classResults) ? data.classResults : []).filter((row) => row?.id);
            const whole = rows.length > 0 && rows.every((row) => Number(row.rank) > 0) && rows.some((row) => Number(row.goal) > 0);
            if (whole && !tables.has(data.questLeague)) tables.set(data.questLeague, rows);
        });
    return tables;
}

/** Classes and heroes that did not exist yet by the end of that month are left out of it. */
function existedBy(record, monthEnd) {
    const at = record?.createdAt;
    if (!at) return true;
    const created = typeof at.toDate === 'function' ? at.toDate() : new Date(at?.seconds ? at.seconds * 1000 : at);
    return Number.isNaN(created.getTime()) || created <= monthEnd;
}

/** One reader per opening of the archive: `month(monthKey)` gives that month, computed once. */
export function createArchiveReader({ reads = schoolReads, patience = PATIENCE_MS } = {}) {
    const months = new Map();
    const year = {};

    /** The rows, or null when they could not be read in time. */
    const attempt = async (name, read) => {
        let timer = 0;
        try {
            return await Promise.race([
                Promise.resolve().then(read),
                new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('It took too long.')), patience); })
            ]);
        } catch (error) {
            console.warn(`League Archive: ${name} could not be read.`, error);
            return null;
        } finally { clearTimeout(timer); }
    };
    /** Rows that serve every month of the year are read once; a failed read is forgotten. */
    const once = (name) => {
        year[name] ||= attempt(name, reads[name]).then((rows) => { if (!rows) delete year[name]; return rows; });
        return year[name];
    };

    async function rebuild(monthKey) {
        const [monthLogs, managerLogs, totals, questHistory, ceremonies] = await Promise.all([
            attempt('monthLogs', () => reads.monthLogs(monthKey)),
            once('managerLogs'),
            attempt('monthTotals', () => reads.monthTotals(monthKey)),
            once('questHistory'),
            attempt('ceremonies', () => reads.ceremonies(monthKey))
        ]);
        const missing = [];
        if (!monthLogs || !managerLogs || !totals) missing.push('stars');
        if (!questHistory) missing.push('goals');
        if (!ceremonies) missing.push('ceremony');

        const [y, m] = monthKey.split('-').map(Number);
        const monthStart = new Date(y, m - 1, 1);
        const monthEnd = new Date(y, m, 0, 23, 59, 59, 999);
        const ranges = state.get('schoolHolidayRanges') || [];
        const overrides = state.get('allScheduleOverrides') || [];
        const allClasses = state.get('allSchoolClasses') || [];
        const scoresById = new Map((state.get('allStudentScores') || []).map((s) => [s.id, s]));
        const logTotals = sumArchiveLogStarsByStudent([...(monthLogs || []), ...(managerLogs || [])], monthKey, getAwardLogMonthlyStarCredit);
        const crossings = collectArchiveCrossings(allClasses, questHistory || []);
        const tables = readCeremonyTables(ceremonies || [], state.getActiveSchoolYearKey());
        const toldGoals = new Map([...tables.values()].flat().map((row) => [row.id, Number(row.goal) || 0]));
        const rosters = new Map();
        (state.get('allStudents') || []).forEach((student) => {
            if (!existedBy(student, monthEnd)) return;
            if (!rosters.has(student.classId)) rosters.set(student.classId, []);
            rosters.get(student.classId).push(student);
        });

        const byLeague = new Map();
        for (const league of questLeagues) {
            const entries = allClasses.filter((c) => c.questLevel === league && existedBy(c, monthEnd)).map((c) => {
                const roster = rosters.get(c.id) || [];
                const heroStars = roster.reduce((sum, s) => sum + resolveArchiveHeroStars({
                    studentId: s.id, monthKey, history: totals || {}, score: scoresById.get(s.id), logTotals
                }).stars, 0);
                const lessons = utils.getMonthlyLessonBalanceForDate(c, ranges, overrides, monthStart);
                return {
                    ...c,
                    ...buildArchiveMonthEntry({
                        heroStars,
                        classBonus: Number(c.teamQuestBonuses?.[monthKey]) || 0,
                        goal: utils.calculateMonthlyClassGoalForDate(c, roster.length, ranges, overrides, monthStart, crossings),
                        crossing: crossings.find((row) => row.classId === c.id && row.monthKey === monthKey) || null,
                        lockedGoal: toldGoals.get(c.id) || 0
                    }),
                    heroes: roster.length,
                    daysLost: lessons.lost,
                    lessonsScheduled: lessons.scheduled,
                    lessonsRan: lessons.ran,
                    lostLessons: listArchiveLostLessons(c, monthKey, ranges, overrides),
                    goalModifier: utils.getMonthlyGoalModifierForDate(c, ranges, overrides, monthStart),
                    historicalLevel: utils.getHistoricalDifficultyForMonth(c, monthStart, crossings)
                };
            });
            if (entries.length) byLeague.set(league, utils.assignUniqueTeamQuestRanks(entries));
        }
        // What the ceremony announced stays the class's result, whatever changed in the school since.
        return { monthKey, byLeague: keepCeremonyResults(byLeague, tables, { leagues: questLeagues, compare: !missing.length }), missing };
    }

    return {
        month(monthKey) {
            if (!months.has(monthKey)) {
                const reading = rebuild(monthKey);
                months.set(monthKey, reading);
                const forget = () => { if (months.get(monthKey) === reading) months.delete(monthKey); };
                reading.then((month) => { if (month.missing.length) forget(); }, forget);
            }
            return months.get(monthKey);
        }
    };
}
