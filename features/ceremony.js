// /features/ceremony.js — Ceremony of the Month.
// Classic Arena (torchlit arena, Team Quest then Hero's Challenge) and the
// Growth Festival (storybook garden for Pre-Junior). Results are
// prepared and locked once (ceremonySnapshots); markup lives in
// ceremonyArenaView.js / ceremonyGardenView.js; effects in ui/ceremonyFx.js;
// sound in ceremonyAudio.js.

import { quietly } from '../utils/runtimeMetrics.js';
import { updateCeremonyStatus, getCeremonyMonthBounds, normalizeCreatedAt, existedByMonthEnd } from './ceremonyStatus.js';
import '../styles/ceremony_arena.css';
import '../styles/ceremony_garden.css';
import '../styles/ceremony_months.css';
import '../styles/ceremony_art.css';
import '../styles/ceremony_cards.css';
import { db, updateDoc, setDoc, getDoc, doc, collection, getDocs, query, where } from '../firebase.js';
import * as state from '../state.js';
import {
    prepareCeremonyAudio,
    playCeremonyTrack,
    playCeremonySfx,
    stopCeremonyMusic,
    stopCeremonyOneShots,
    duckCeremonyMusic,
    playCeremonyTally,
    stopCeremonyAudio,
    startCeremonyDrumroll,
    stopCeremonyDrumroll,
    toggleCeremonyAudioMute,
    isCeremonyAudioMuted
} from '../ceremonyAudio.js';
import { fetchLogsForMonth } from '../db/queries.js';
import { callGeminiApi } from '../api.js';
import { canUseFeature } from '../utils/subscription.js';
import * as utils from '../utils.js';
import { showToast } from '../ui/effects.js';
import { lightArena, preloadCeremonyArt } from '../ui/ceremonyArt.js';
import { createCeremonyFx, detectCeremonyFxTier } from '../ui/ceremonyFx.js';
import { portalAvailable, pointOf as gatePoint, openGate, closeGate } from '../ui/ceremonyPortal.js';
import { getNormalizedPercentForScore } from './assessmentConfig.js';
import { buildHeroTieStats, rankHeroes } from './heroRanking.js';
import { formatTeacherBoonReason, getTeacherBoonForMonth } from './boons.js';
import {
    getAwardLogMonthlyStarCredit,
} from './awardLogReasonMeta.js';
import { getQuestMapZoneForProgressPercent } from './worldMap.js';
import { isGrowthStarfallNote } from './growthStarfallCore.mjs';
import { resolveCeremonyMode, buildGrowthSpotlights, chooseCanonicalWinners, chooseRisingStar, seededShuffle, seededHash, resolvePendingCeremonyMonth } from './ceremonyDomain.js';
import { getCeremonyStarVerdict, ensureCeremonyStarVerdict } from './ceremonyStarCheck.js';
import { rankForLevel } from './questRanksCore.mjs';
import { buildQuestAscent, crossedPortalInMonth, hasNextQuestMonth, nextMonthKeyOf } from './ceremonyAscentCore.mjs';
import { noteRisingStarCrowned } from './risingStars.js';
import { prepareCeremonySnapshot, lockCeremonySnapshot, saveCeremonyPlayback, ceremonySnapshotId, stripUndefinedDeep } from './ceremonySnapshots.js';
import { buildMonthMoments, buildMonthHonours } from './ceremonyMomentsCore.mjs';
import { buildHeroMarks, earlierSchoolMonths } from './ceremonyMarksCore.mjs';
import {
    arenaBackdropHtml,
    arenaIntroHtml,
    arenaSummonHtml,
    arenaRevealHtml,
    arenaTiedRevealHtml,
    arenaDuelHtml,
    arenaCardFaceHtml,
    arenaTransitionHtml,
    arenaLadderTokenHtml,
    arenaStandingsHtml,
    arenaCollectiveHtml,
    arenaOutroHtml,
    arenaMedalHtml,
    arenaRaysHtml,
    arenaLadderNextHtml,
    arenaPillarHtml
} from './ceremonyArenaView.js';
import { ceremonyMonthTheme, ceremonyMonthThemeStyle, ceremonyDriftHtml } from './ceremonyMonthTheme.js';
import {
    gardenBackdropHtml,
    gardenIntroHtml,
    gardenLeagueHtml,
    gardenTransitionHtml,
    gardenParadeHtml,
    gardenFinaleHtml,
    gardenEndHtml,
    gardenSprigHtml
} from './ceremonyGardenView.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import {
    awardLogMonthKey,
    sumArchiveLogStarsByStudent,
    resolveArchiveHeroStars,
    collectArchiveCrossings,
    buildArchiveMonthEntry,
    describeArchiveSky
} from './leagueArchiveCore.mjs';

let ceremonyData = {
    active: false,
    phase: 'intro',
    monthKey: null,
    monthName: '',
    classId: null,
    league: null,
    classQueue: [],
    studentQueue: [],
    growthGardenClasses: [],
    growthPathfinderId: null,
    growthCanonicalStudentResults: [],
    growthStudents: [],
    growthSpotlights: [],
    growthWinners: [],
    classPointer: 0,
    studentPointer: 0
};

function formatPercent(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric.toFixed(0) : '0';
}

// --- 1. STATUS & INITIALIZATION ---
// updateCeremonyStatus and the month helpers live in ceremonyStatus.js (eager); re-exported here.
export { updateCeremonyStatus };

export async function checkAndInitCeremony(classId, { replay = false } = {}) {
    const classData = state.get('allSchoolClasses').find(c => c.id === classId);
    if (!classData) return null;

    const pending = resolvePendingCeremonyMonth(new Date());
    if (!pending) return null;
    const { monthKey, monthName } = pending;

    const history = classData.ceremonyHistory || {};
    const snapshotSnap = await getDoc(doc(db, `${PUBLIC_DATA_PATH}/ceremony_snapshots`, ceremonySnapshotId(classId, monthKey))).catch(() => null);
    const snapshot = snapshotSnap?.exists?.() ? { id: snapshotSnap.id, ...snapshotSnap.data() } : null;
    if (history[monthKey] && history[monthKey].complete && !replay) return null;

    if (!existedByMonthEnd(classData, monthKey)) return null;
    if (!replay && !['locked', 'completed'].includes(snapshot?.status) && !(await ensureCeremonyStarVerdict(classId, monthKey))) return null;

    const modeResult = resolveCeremonyMode(classData.questLevel);
    if (!modeResult.ok) return { blocked: true, reason: modeResult.reason, classId: classData.id, monthKey, monthName };
    return {
        monthKey,
        monthName,
        classId: classData.id,
        league: classData.questLevel,
        mode: modeResult.mode,
        snapshot,
        replay
    };
}

export async function replayCeremony(classId, { origin = null } = {}) {
    const params = await checkAndInitCeremony(classId, { replay: true });
    if (params) startCeremony(params, { origin });
    return params;
}
// --- 2. DATA LOADING ---

/**
 * Every hero's stars for a closed month, read the way the League Archive reads it:
 * the archived monthly_history counter, else the live counter while it still holds that
 * month, else that month's award rows matched by their OWN date, so a star written in
 * the first days of the next month for a lesson of this month (Star Manager repairs) counts
 * here, and a repair written now for an older month does not. Raw month reads are cached in
 * `cache` (monthKey -> rows) so the Rising Star's comparison does not read a month twice.
 */
async function readMonthHeroStars(monthKey, { throwOnError = false, cache = new Map() } = {}) {
    const readRaw = (key, options = {}) => {
        if (!cache.has(key)) {
            const [y, m] = key.split('-').map(Number);
            cache.set(key, fetchLogsForMonth(y, m, { ...options, fresh: true }));
        }
        return cache.get(key);
    };
    const nextKey = nextMonthKeyOf(monthKey);
    const nextStarted = nextKey && getCeremonyMonthBounds(nextKey).monthStart.getTime() <= Date.now();
    const { fetchMonthlyHistory } = await import('../state.js');
    const [own, after, archived] = await Promise.all([
        readRaw(monthKey, { throwOnError }),
        nextStarted ? withinTime(readRaw(nextKey), 8000, []) : [],
        fetchMonthlyHistory(monthKey).catch(() => ({}))
    ]);
    const seen = new Set();
    const logs = [...(own || []), ...(after || [])].filter((log) => {
        if (!log) return false;
        if (log.id) {
            if (seen.has(log.id)) return false;
            seen.add(log.id);
        }
        return awardLogMonthKey(log) === monthKey;
    });
    const logTotals = sumArchiveLogStarsByStudent(logs, monthKey, getAwardLogMonthlyStarCredit);
    const scoresById = new Map((state.get('allStudentScores') || []).map((sc) => [sc.id, sc]));
    const history = archived || {};
    const starsOf = (studentId) => resolveArchiveHeroStars({ studentId, monthKey, history, score: scoresById.get(studentId) || null, logTotals }).stars;
    return { logs, archived: history, starsOf, readAny: Boolean((own || []).length || logs.length) };
}

async function loadCeremonyResults() {
    if (ceremonyData.loaded) return true;
    try {
        if (ceremonyData.snapshot && ['locked', 'completed'].includes(ceremonyData.snapshot.status)) {
            hydrateCeremonyFromSnapshot(ceremonyData.snapshot, ceremonyData.replay);
            await Promise.all([loadQuestAscent(), loadMonthMoments()]);
            ceremonyData.loaded = true;
            return true;
        }
        if (ceremonyData.mode === 'growth_festival') {
            await loadGrowthCeremonyData();
            await persistPreparedCeremonySnapshot();
            await Promise.all([loadQuestAscent(), loadMonthMoments()]);
            ceremonyData.loaded = true;
            return true;
        }
        const [year, month] = ceremonyData.monthKey.split('-').map(Number);
        const { monthStart } = getCeremonyMonthBounds(ceremonyData.monthKey);
        const allStudents = state.get('allStudents') || [];
        
        // 1. The month's stars (a failed read must stop here: the results are locked once prepared)
        const monthCache = new Map();
        ceremonyData.monthReadCache = monthCache;
        const monthRead = await readMonthHeroStars(ceremonyData.monthKey, { throwOnError: true, cache: monthCache });
        const logs = monthRead.logs;
        const archived = monthRead.archived;
        ceremonyData.monthLogs = logs;
        const activeYearKey = state.getActiveSchoolYearKey();
        const questHistorySnap = await getDocs(query(
            collection(db, `${PUBLIC_DATA_PATH}/quest_history`),
            where('schoolYearKey', '==', activeYearKey)
        ));
        const questHistoryRecords = questHistorySnap.docs.map(docSnap => docSnap.data());
        ceremonyData.questHistoryRecords = questHistoryRecords;
        const starsOf = monthRead.starsOf;
        const crossings = collectArchiveCrossings(state.get('allSchoolClasses') || [], questHistoryRecords);

        // 2. PREPARE CLASSES
        const allClasses = state.get('allSchoolClasses')
            .filter(c => c.questLevel === ceremonyData.league && existedByMonthEnd(c, ceremonyData.monthKey));
        const ranges = state.get('schoolHolidayRanges') || [];
        const overrides = state.get('allScheduleOverrides') || [];

        let classScores = allClasses.map(c => {
            const students = allStudents.filter(s => s.classId === c.id && existedByMonthEnd(s, ceremonyData.monthKey));
            const scoreFromStudents = students.reduce((sum, s) => sum + (starsOf(s.id)), 0);
            const classTeamBonus = Number(c.teamQuestBonuses?.[ceremonyData.monthKey]) || 0;
            const computedGoal = utils.calculateMonthlyClassGoalForDate(
                c,
                students.length,
                ranges,
                overrides,
                monthStart,
                questHistoryRecords
            );
            const historicalDifficulty = utils.getHistoricalDifficultyForMonth(c, monthStart, questHistoryRecords);
            // The same month the League Archive shows: a party that stepped through the Portal is
            // measured against the goal it filled, keeps every star it had then, and is never
            // clamped at 100%: past the goal it climbs the Starward Way into the Crystal Sky.
            const crossing = crossings.find((row) => row.classId === c.id && row.monthKey === ceremonyData.monthKey) || null;
            const month = buildArchiveMonthEntry({ heroStars: scoreFromStudents, classBonus: classTeamBonus, goal: computedGoal, crossing });
            const score = month.totalStars;
            const goal = month.diamondGoal;
            const progress = month.progress;
            const sky = describeArchiveSky(progress, Boolean(crossing), score, goal);
            const crossedAt = crossing ? (normalizeCreatedAt(crossing.completedAt || crossing.createdAt || c.portalCrossings?.[ceremonyData.monthKey]?.at)?.getTime() || null) : null;
            const studentIds = new Set(students.map(s => s.id));
            const classLogs = logs.filter(l => studentIds.has(l.studentId) && l.reason !== 'pathfinder_bonus');
            const reasonCounts = {};
            classLogs.forEach(l => {
                if (!l.reason) return;
                reasonCounts[l.reason] = (reasonCounts[l.reason] || 0) + getAwardLogMonthlyStarCredit(l);
            });
            const topSkill = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

            return { 
                ...c, score, goal, progress, 
                level: historicalDifficulty + 1,
                studentCount: students.length,
                teamBonus: classTeamBonus,
                studentStars: scoreFromStudents,
                avgPerHero: students.length > 0 ? scoreFromStudents / students.length : 0,
                zone: getQuestMapZoneForProgressPercent(progress),
                crossed: Boolean(crossing),
                crossedAt,
                sky: sky.inSky ? { mark: sky.mark, next: sky.next, palace: Boolean(sky.palace), over: Math.round(sky.overGoal) } : null,
                topSkill
            };
        });

        // The first party through the Portal that month gets its own mark on the card.
        const firstThrough = classScores.filter((c) => c.crossedAt).sort((a, b) => a.crossedAt - b.crossedAt)[0];
        if (firstThrough) firstThrough.firstThrough = true;
        classScores = utils.assignUniqueTeamQuestRanks(classScores);

        ceremonyData.classQueue = classScores.reverse(); 

        // 3. PREPARE STUDENTS
        const studentsInClass = allStudents.filter(s => s.classId === ceremonyData.classId && existedByMonthEnd(s, ceremonyData.monthKey));
        const ceremonyClass = state.get('allSchoolClasses').find((item) => item.id === ceremonyData.classId);
        const monthlyTeacherBoon = getTeacherBoonForMonth(ceremonyClass, ceremonyData.monthKey);
        const allWrittenScores = state.get('allWrittenScores') || []; 

        // Ranked by the shared hero rules (features/heroRanking.js), so the
        // Hero's Challenge, the Hall of Prodigies and this ceremony agree.
        const studentStats = rankHeroes(studentsInClass.map(s => {
            const sLogs = logs.filter(l => l.studentId === s.id);
            const score = starsOf(s.id);
            const reasonCounts = {};
            sLogs.forEach(l => {
                if (l.reason === 'special_quest' || !l.reason) return;
                reasonCounts[l.reason] = (reasonCounts[l.reason] || 0) + getAwardLogMonthlyStarCredit(l);
            });
            const topSkill = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

            const sScores = allWrittenScores.filter(sc => {
                if(sc.studentId !== s.id || !sc.date) return false;
                const d = utils.parseFlexibleDate(sc.date);
                return d && d.getMonth() === (month - 1) && d.getFullYear() === year;
            });

            return {
                id: s.id,
                name: s.name,
                avatar: s.avatar,
                score,
                stars: score,
                className: ceremonyClass?.name || '',
                classLogo: ceremonyClass?.logo || '📚',
                stats: { ...buildHeroTieStats(sLogs, sScores, getNormalizedPercentForScore), topSkill },
                teacherBoon: monthlyTeacherBoon?.studentId === s.id
                    ? { ...monthlyTeacherBoon, reasonText: formatTeacherBoonReason(monthlyTeacherBoon) }
                    : null
            };
        })).map(({ stars, ...rest }) => rest);

        // The class had stars that month (that is why the ceremony is offered), so a month that
        // reads as completely empty is a read that went wrong (offline cache): never lock it.
        if (!ceremonyData.replay && !monthRead.readAny && !Object.keys(archived || {}).length) {
            throw new Error('The month read as empty; not locking the ceremony.');
        }
        ceremonyData.studentQueue = studentStats.reverse();
        ceremonyData.risingStar = await findRisingStar(studentsInClass, logs, starsOf, studentStats);
        ceremonyData.phase = 'class_reveal';
        await persistPreparedCeremonySnapshot();
        await Promise.all([loadQuestAscent(), loadMonthMoments()]);
        ceremonyData.loaded = true;
        return true;
    } catch (e) {
        console.error('Ceremony Load Error:', e);
        return false;
    }
}

/**
 * Rising Star: the hero (not the Prodigy) who grew most against their own previous month.
 * September has no previous month in the school year, so only Growth Starfalls count then.
 */
async function findRisingStar(studentsInClass, logs, starsOf, rankedStudents) {
    try {
        if (studentsInClass.length < 3) return null;
        const [year, month] = ceremonyData.monthKey.split('-').map(Number);
        const prevDate = new Date(year, month - 2, 1);
        const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
        const comparable = prevDate.getMonth() + 1 !== 8 && month !== 9;
        let previousOf = () => 0;
        if (comparable) {
            const prev = await readMonthHeroStars(prevKey, { cache: ceremonyData.monthReadCache || new Map() }).catch(() => null);
            if (prev) previousOf = prev.starsOf;
        }
        const candidates = studentsInClass.map((s) => ({
            id: s.id,
            name: s.name,
            avatar: s.avatar,
            current: starsOf(s.id),
            previous: previousOf(s.id),
            hasPrevious: comparable && existedByMonthEnd(s, prevKey),
            growthStarfalls: logs.filter((l) => l.studentId === s.id && l.reason === 'scholar_s_bonus' && isGrowthStarfallNote(l.note)).length
        }));
        const excludeIds = rankedStudents.filter((s) => s.rank === 1 && Number(s.score) > 0).map((s) => s.id);
        const pick = chooseRisingStar(candidates, { excludeIds, seed: `${ceremonyData.classId}:${ceremonyData.monthKey}` });
        if (pick) {
            pick.previousMonthName = comparable ? prevDate.toLocaleString('en-GB', { month: 'long' }) : '';
            import('./ceremonyRisingStar.js').catch(quietly('features/ceremony.js'));
        }
        return pick;
    } catch (error) {
        console.warn('Rising Star skipped:', error);
        return null;
    }
}

/**
 * The Portal Ascent (features/ceremonyAscentCore.mjs): did the watching class step through the
 * Crystal Portal in the ceremony month, and what does next month's quest ask? Read live (not
 * from the locked snapshot), so a ceremony prepared before a late crossing still tells it.
 * Also marks every league class that rose a rank that month for its reveal card.
 */
async function loadQuestAscent() {
    ceremonyData.ascent = null;
    try {
        const monthKey = ceremonyData.monthKey;
        let records = ceremonyData.questHistoryRecords;
        if (!records) {
            const snap = await getDocs(query(
                collection(db, `${PUBLIC_DATA_PATH}/quest_history`),
                where('schoolYearKey', '==', state.getActiveSchoolYearKey())
            ));
            records = snap.docs.map((d) => d.data());
            ceremonyData.questHistoryRecords = records;
        }
        const classes = state.get('allSchoolClasses') || [];
        const classData = classes.find((c) => c.id === ceremonyData.classId);
        if (!classData) return;
        const { monthStart } = getCeremonyMonthBounds(monthKey);
        const nextKey = nextMonthKeyOf(monthKey);
        const nextStart = getCeremonyMonthBounds(nextKey).monthStart;
        const ranges = state.get('schoolHolidayRanges') || [];
        const overrides = state.get('allScheduleOverrides') || [];
        const allStudents = state.get('allStudents') || [];
        const garden = ceremonyData.mode === 'growth_festival';

        // Every class of the league that rose a rank that month gets a mark on its card.
        (ceremonyData.classQueue || []).forEach((entry) => {
            const c = classes.find((item) => item.id === entry.id);
            if (!c) return;
            const level = Math.max(1, Number(entry.level) || (utils.getHistoricalDifficultyForMonth(c, monthStart, records) + 1));
            if (crossedPortalInMonth(c, monthKey, records)) entry.rankUp = level + 1;
            else delete entry.rankUp;
        });

        const monthHeroes = allStudents.filter((s) => s.classId === classData.id && existedByMonthEnd(s, monthKey));
        const level = utils.getHistoricalDifficultyForMonth(classData, monthStart, records) + 1;
        const nextLevel = utils.getHistoricalDifficultyForMonth(classData, nextStart, records) + 1;
        const fromQueue = (ceremonyData.classQueue || []).find((entry) => entry.id === classData.id)
            || (ceremonyData.growthGardenClasses || []).find((entry) => entry.id === classData.id);
        const goal = Number(fromQueue?.goal) || utils.calculateMonthlyClassGoalForDate(classData, monthHeroes.length, ranges, overrides, monthStart, records);
        const score = Number(fromQueue?.score) || 0;
        let nextGoal = 0;
        if (hasNextQuestMonth(monthKey)) {
            const heroesNow = allStudents.filter((s) => s.classId === classData.id && s.enrollmentStatus !== 'inactive');
            if (heroesNow.length) nextGoal = utils.calculateMonthlyClassGoalForDate(classData, heroesNow.length, ranges, overrides, nextStart, records);
        }
        ceremonyData.ascent = buildQuestAscent({
            monthName: ceremonyData.monthName,
            nextMonthName: nextStart.toLocaleString('en-GB', { month: 'long' }),
            level,
            nextLevel,
            crossed: crossedPortalInMonth(classData, monthKey, records),
            score,
            goal,
            nextGoal,
            spoilsGold: Number(classData.portalCrossings?.[monthKey]?.gold) || 0,
            young: garden || utils.isYoungLearnerLeague(ceremonyData.league)
        });
        // Fetch the scene (and its stylesheet, which also styles the rank-up chips) early.
        import('./ceremonyAscent.js').catch(quietly('features/ceremony.js'));
    } catch (error) {
        console.warn('Portal Ascent skipped:', error);
        ceremonyData.ascent = null;
    }
}

/** Resolves `promise`, or `fallback` after `ms` (a slow read never holds the ceremony up). */
function withinTime(promise, ms, fallback) {
    return Promise.race([
        Promise.resolve(promise).catch(() => fallback),
        new Promise((resolve) => setTimeout(() => resolve(fallback), ms))
    ]);
}

/**
 * The Chronicle of the Month (the class's moments across the newer quests) and, in the
 * Classic Arena, the Honours of the Month (Quiz Champions, Seal Bearers, new Legends).
 * Read live like the Portal Ascent; anything that cannot be read in time is simply left out.
 */
async function loadMonthMoments() {
    ceremonyData.moments = [];
    ceremonyData.honours = null;
    try {
        const classId = ceremonyData.classId;
        const monthKey = ceremonyData.monthKey;
        const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
        if (!classData) return;
        const [year, month] = monthKey.split('-').map(Number);
        const students = (state.get('allStudents') || []).filter((s) => s.classId === classId && existedByMonthEnd(s, monthKey));
        const scores = state.get('allStudentScores') || [];
        const [logs, oaths, quizzes, storyPages] = await Promise.all([
            ceremonyData.monthLogs || withinTime(fetchLogsForMonth(year, month, { fresh: true }), 4000, []),
            (state.get('allEmberOaths') || []).length
                ? state.get('allEmberOaths')
                : withinTime(import('../db/actions/emberOaths.js').then((m) => m.loadEmberOaths(classId)), 3500, []),
            withinTime(import('../db/actions/quizOfTheWeek.js').then((m) => m.getQuizHistory(classId, 12)), 3500, []),
            withinTime(import('./trainingGrounds/storyPages.js').then((m) => m.readStoryPages(classId, new Date(year, month - 1, 1))), 3500, [])
        ]);
        if (!ceremonyData.active || ceremonyData.classId !== classId) return;
        const young = ceremonyData.mode === 'growth_festival' || utils.isYoungLearnerLeague(ceremonyData.league);
        ceremonyData.moments = buildMonthMoments({
            monthKey,
            classData,
            studentIds: students.map((s) => s.id),
            logs: logs || [],
            oaths: oaths || [],
            bounties: state.get('allQuestBounties') || [],
            quizzes: quizzes || [],
            scores,
            storyPages: storyPages || [],
            young
        });
        if (ceremonyData.mode !== 'growth_festival') {
            const honours = buildMonthHonours({ monthKey, students, scores, quizzes: quizzes || [], classId });
            ceremonyData.honours = honours.sections.length ? honours : null;
            await applyHeroMarks(honours, logs || []);
        }
        if (ceremonyData.moments.length || ceremonyData.honours) import('./ceremonyMoments.js').catch(quietly('features/ceremony.js'));
    } catch (error) {
        console.warn('Month moments skipped:', error);
        ceremonyData.moments = [];
        ceremonyData.honours = null;
    }
}

/**
 * Each hero's milestones of the month (ceremonyMarksCore.mjs) onto the hero queue, so the
 * reveal cards and the final standings show them: Quiz Champion, Seal Bearer, new Legend,
 * Rising Star, Growth Starfall and Best month yet (against the archived earlier months).
 */
async function applyHeroMarks(honours, logs) {
    try {
        const queue = ceremonyData.studentQueue || [];
        if (!queue.length) return;
        const { fetchMonthlyHistory } = await import('../state.js');
        const months = earlierSchoolMonths(ceremonyData.monthKey);
        const histories = await withinTime(Promise.all(months.map((key) => fetchMonthlyHistory(key).catch(() => null))), 4000, []);
        const earlierMonths = {};
        (histories || []).forEach((history) => {
            if (!history || typeof history !== 'object') return;
            queue.forEach((hero) => {
                if (!Object.prototype.hasOwnProperty.call(history, hero.id)) return;
                (earlierMonths[hero.id] = earlierMonths[hero.id] || []).push(Number(history[hero.id]) || 0);
            });
        });
        const starfalls = {};
        (logs || []).forEach((l) => {
            if (l?.reason === 'scholar_s_bonus' && isGrowthStarfallNote(l.note)) starfalls[l.studentId] = (starfalls[l.studentId] || 0) + 1;
        });
        const marks = buildHeroMarks({ honours, heroes: queue, earlierMonths, risingStarId: ceremonyData.risingStar?.id || null, starfalls });
        queue.forEach((hero) => { hero.marks = marks.get(hero.id) || []; });
    } catch (error) {
        console.warn('Hero milestones skipped:', error);
    }
}

async function loadDataAndAdvance() {
    const stage = $('ceremony-stage-area');
    if (ceremonyData.mode !== 'growth_festival') {
        setScene('summon');
        stage.innerHTML = arenaSummonHtml();
        setHeading('', '');
        playCeremonySfx('whoosh');
    }
    setHerald('');
    setAction(ceremonyData.mode === 'growth_festival' ? 'Gathering the garden…' : 'Unrolling the scrolls…', null, { disabled: true });
    const started = performance.now();
    const ok = await loadCeremonyResults();
    if (!ceremonyData.active) return;
    if (!ok) {
        showLoadError();
        return;
    }
    const wait = Math.max(0, 1300 - (performance.now() - started));
    setTimeout(() => {
        if (ceremonyData.active) advanceCeremony();
    }, wait);
}

function hydrateCeremonyFromSnapshot(snapshot, replay = false) {
    ceremonyData.classQueue = snapshot.classResults || snapshot.publicSequence?.classes || [];
    ceremonyData.studentQueue = snapshot.studentResultsPrivate || snapshot.publicSequence?.students || [];
    ceremonyData.growthSpotlights = snapshot.spotlights || snapshot.publicSequence?.parade || [];
    ceremonyData.growthGardenClasses = snapshot.publicSequence?.garden || [];
    ceremonyData.growthPathfinderId = ceremonyData.growthGardenClasses.find((item) => item.isPathfinder)?.id || snapshot.classWinner?.id || null;
    ceremonyData.growthStudents = (snapshot.publicSequence?.parade || snapshot.spotlights || []).map((card) => ({ id: card.studentId, name: card.studentName }));
    ceremonyData.growthWinners = snapshot.prodigyWinners || [];
    ceremonyData.risingStar = ceremonyData.mode === 'growth_festival' ? null : (snapshot.publicSequence?.risingStar || null);
    if (ceremonyData.risingStar) import('./ceremonyRisingStar.js').catch(quietly('features/ceremony.js'));
    ceremonyData.classPointer = 0;
    ceremonyData.studentPointer = 0;
    ceremonyData.growthPointer = 0;
    ceremonyData.phase = replay ? (ceremonyData.mode === 'growth_festival' ? 'growth_garden' : 'class_reveal') : (snapshot.playback?.phase || (ceremonyData.mode === 'growth_festival' ? 'growth_garden' : 'class_reveal'));
    if (!replay) {
        const index = Math.max(0, Number(snapshot.playback?.index) || 0);
        if (ceremonyData.phase === 'growth_parade') ceremonyData.growthPointer = index;
        if (ceremonyData.phase === 'student_reveal') ceremonyData.studentPointer = index;
        if (ceremonyData.phase === 'class_reveal') ceremonyData.classPointer = index;
    }
    if (ceremonyData.mode !== 'growth_festival') ceremonyData.studentQueue = ceremonyData.studentQueue.map((item) => ({ ...item, stats: item.stats || {} }));
}

async function persistPreparedCeremonySnapshot() {
    try {
        const classData = state.get('allSchoolClasses').find((item) => item.id === ceremonyData.classId) || {};
        const snapshot = await prepareCeremonySnapshot({
            classId: ceremonyData.classId,
            className: ceremonyData.className,
            classLogo: classData.logo || '📚',
            questLeague: ceremonyData.league,
            monthKey: ceremonyData.monthKey,
            schoolYearKey: state.getActiveSchoolYearKey(),
            classResults: ceremonyData.mode === 'growth_festival' ? (ceremonyData.growthGardenClasses || []) : (ceremonyData.classQueue || []),
            studentResults: ceremonyData.mode === 'growth_festival'
                ? (ceremonyData.growthCanonicalStudentResults || [])
                : (ceremonyData.studentQueue || []).map((item) => ({ ...item, count3: item.stats?.count3 ?? 0, count2: item.stats?.count2 ?? 0, uniqueReasons: item.stats?.uniqueReasons ?? 0, academicAvg: item.stats?.academicAvg ?? 0 })),
            students: ceremonyData.growthStudents || [],
            // The bloom stories already worked out from the month (a resumed ceremony shows the same).
            spotlights: ceremonyData.mode === 'growth_festival' ? (ceremonyData.growthSpotlights || []) : undefined,
            risingStar: ceremonyData.mode === 'growth_festival' ? null : (ceremonyData.risingStar || null),
            spotlightOptions: {},
            snapshotVersion: 1
        });
        ceremonyData.snapshot = await lockCeremonySnapshot(ceremonyData.classId, ceremonyData.monthKey);
        return snapshot;
    } catch (error) {
        console.warn('Ceremony snapshot persistence unavailable; continuing with in-memory ceremony.', error);
        return null;
    }
}

function persistCeremonyPlayback() {
    if (!ceremonyData.snapshot || !['locked', 'completed'].includes(ceremonyData.snapshot.status)) return;
    const phase = ceremonyData.phase;
    const index = phase === 'growth_parade' ? ceremonyData.growthPointer
        : phase === 'student_reveal' ? ceremonyData.studentPointer
            : phase === 'class_reveal' ? ceremonyData.classPointer : 0;
    void saveCeremonyPlayback(ceremonyData.classId, ceremonyData.monthKey, { phase, index: Number(index) || 0 }).catch(quietly('features/ceremony.js'));
}

async function loadGrowthCeremonyData() {
    const [year, month] = ceremonyData.monthKey.split('-').map(Number);
    // As in the arena: an unreadable month must not be locked into the snapshot.
    const logs = await fetchLogsForMonth(year, month, { throwOnError: true, fresh: true });
    if (!logs.length && !ceremonyData.replay) throw new Error('The month read as empty; not locking the ceremony.');
    ceremonyData.monthLogs = logs;
    const previousDate = new Date(year, month - 2, 1);
    const previousLogs = await fetchLogsForMonth(previousDate.getFullYear(), previousDate.getMonth() + 1).catch(() => []);
    const students = (state.get('allStudents') || []).filter((student) => student.classId === ceremonyData.classId && student.enrollmentStatus !== 'inactive');
    const attendance = state.get('allAttendanceRecords') || [];
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const lessonDates = [];
    const daysInMonth = new Date(year, month, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
        const dateKey = `${ceremonyData.monthKey}-${String(day).padStart(2, '0')}`;
        if (utils.doesClassMeetOnDate(ceremonyData.classId, dateKey, state.get('allSchoolClasses') || [], state.get('allScheduleOverrides') || [], state.get('schoolHolidayRanges') || [], classEndDates)) lessonDates.push(dateKey);
    }
    const allLearners = state.get('allStudents') || [];
    const currentLogsByStudent = Object.fromEntries(students.map((student) => [student.id, logs.filter((log) => log.studentId === student.id)]));
    const currentLogsByLearner = Object.fromEntries(allLearners.map((student) => [student.id, logs.filter((log) => log.studentId === student.id)]));
    const options = Object.fromEntries(students.map((student) => {
        const absentDates = new Set(attendance.filter((record) => record.studentId === student.id && record.classId === ceremonyData.classId && record.status === 'absent').map((record) => record.date));
        return [student.id, { currentLogs: currentLogsByStudent[student.id], previousLogs: previousLogs.filter((log) => log.studentId === student.id), attendedLessons: lessonDates.filter((dateKey) => !absentDates.has(dateKey)) }];
    }));
    const monthCredits = Object.fromEntries(allLearners.map((student) => [student.id, (currentLogsByLearner[student.id] || []).reduce((sum, log) => sum + getAwardLogMonthlyStarCredit(log), 0)]));
    const allClasses = (state.get('allSchoolClasses') || []).filter((item) => item.questLevel === ceremonyData.league && existedByMonthEnd(item, ceremonyData.monthKey));
    const ranges = state.get('schoolHolidayRanges') || [];
    const overrides = state.get('allScheduleOverrides') || [];
    const classSummaries = allClasses.map((item) => {
        const classStudents = (state.get('allStudents') || []).filter((student) => student.classId === item.id && existedByMonthEnd(student, ceremonyData.monthKey));
        const score = classStudents.reduce((sum, student) => sum + (monthCredits[student.id] || 0), 0);
        const goal = utils.calculateMonthlyClassGoalForDate(item, classStudents.length, ranges, overrides, new Date(year, month - 1, 1), []);
        const progress = goal > 0 ? Math.round((score / goal) * 100) : 0;
        const reasonTotals = {};
        classStudents.forEach((student) => (currentLogsByLearner[student.id] || []).forEach((log) => {
            if (!['teamwork', 'creativity', 'respect', 'focus'].includes(log.reason)) return;
            reasonTotals[log.reason] = (reasonTotals[log.reason] || 0) + getAwardLogMonthlyStarCredit(log);
        }));
        const topSkill = Object.entries(reasonTotals).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null;
        return {
            id: item.id,
            name: item.name || 'Our class',
            className: item.name || 'Our class',
            logo: item.logo || '📚',
            topSkill,
            progressLabel: progress >= 100 ? 'Blooming brightly' : progress >= 60 ? 'Growing steadily' : 'Finding its way',
            mapZone: getQuestMapZoneForProgressPercent(progress),
            score
        };
    });
    const canonicalClass = [...classSummaries].sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)))[0] || null;
    ceremonyData.growthGardenClasses = seededShuffle(classSummaries, `${ceremonyData.classId}:${ceremonyData.monthKey}:garden`);
    ceremonyData.growthPathfinderId = canonicalClass?.id || null;
    ceremonyData.growthStudents = students;
    ceremonyData.growthSpotlights = buildGrowthSpotlights(students, options, { classId: ceremonyData.classId, monthKey: ceremonyData.monthKey, snapshotVersion: 1 });
    ceremonyData.growthPointer = 0;
    ceremonyData.growthCanonicalStudentResults = students.map((student) => {
        const logsForStudent = currentLogsByStudent[student.id] || [];
        const positiveCore = logsForStudent.filter((log) => !['special_quest', 'welcome_back', 'absence'].includes(log.reason) && getAwardLogMonthlyStarCredit(log) > 0);
        const reasons = new Set(positiveCore.map((log) => log.reason).filter(Boolean));
        return {
            id: student.id,
            name: student.name,
            avatar: student.avatar,
            score: monthCredits[student.id] || 0,
            count3: positiveCore.filter((log) => getAwardLogMonthlyStarCredit(log) >= 3).length,
            count2: positiveCore.filter((log) => getAwardLogMonthlyStarCredit(log) >= 2 && getAwardLogMonthlyStarCredit(log) < 3).length,
            uniqueReasons: reasons.size,
            academicAvg: 0
        };
    });
    const canonicalStudents = chooseCanonicalWinners({ studentResults: ceremonyData.growthCanonicalStudentResults });
    ceremonyData.growthWinners = canonicalStudents.prodigyWinners.map((winner) => students.find((student) => student.id === winner.id)).filter(Boolean);
    ceremonyData.phase = 'growth_garden';
}

// ============================================================== SHELL

const $ = (id) => document.getElementById(id);
let ceremonyFx = null;
let timeline = null;
let frozenAnimations = [];

function screenEl() {
    return $('ceremony-screen');
}

function freezeAppBackdrop(screen) {
    if (frozenAnimations.length || typeof document.getAnimations !== 'function') return;
    frozenAnimations = document.getAnimations().filter((animation) => {
        if (animation.playState !== 'running') return false;
        if (animation.effect?.getTiming?.().iterations !== Infinity) return false;
        const target = animation.effect?.target;
        return Boolean(target) && !screen.contains(target);
    });
    frozenAnimations.forEach((animation) => animation.pause());
}

function resumeAppBackdrop() {
    const frozen = frozenAnimations;
    frozenAnimations = [];
    frozen.forEach((animation) => {
        if (animation.playState === 'paused') animation.play();
    });
}

function mountShell(mode) {
    const screen = screenEl();
    const backdrop = $('ceremony-backdrop');
    screen.dataset.mode = mode;
    // Every month has its own stage: colours on the screen, weather and horizon in the backdrop.
    const monthKey = ceremonyData.monthKey || '';
    const theme = ceremonyMonthTheme(monthKey);
    screen.dataset.month = theme.id;
    screen.setAttribute('style', ceremonyMonthThemeStyle(theme));
    const backdropKey = `${mode}:${theme.id}`;
    if (backdrop && backdrop.dataset.mode !== backdropKey) {
        backdrop.innerHTML = mode === 'garden' ? `${gardenBackdropHtml()}${ceremonyDriftHtml({ ...theme, drift: 'blossom', driftColors: ['#ffffff', '#fce7f3', '#fbcfe8'] })}` : arenaBackdropHtml({ monthKey });
        backdrop.dataset.mode = backdropKey;
    }
    const bedRow = document.getElementById('gdn-bed-row');
    if (bedRow) bedRow.innerHTML = '';
    const ladder = $('ceremony-ladder');
    if (ladder) ladder.innerHTML = '';
    screen.dataset.ladder = 'off';
    const host = $('ceremony-fx-host');
    if (host && !ceremonyFx) ceremonyFx = createCeremonyFx(host);
    else ceremonyFx?.resize();
    // Lite machines keep the scenery still; only the reveals move.
    screen.dataset.tier = ceremonyFx?.tier || 'lite';
    if (mode !== 'garden' && !backdrop?.querySelector('.cer-stands')?.childElementCount) {
        lightArena(backdrop, theme, { lite: screen.dataset.tier === 'lite' }).catch(quietly('features/ceremony.js'));
    }
}

function setScene(scene, { realm } = {}) {
    const screen = screenEl();
    if (!screen) return;
    screen.dataset.scene = scene;
    if (realm) screen.dataset.realm = realm;
    screen.classList.remove('is-drumroll', 'is-revealed', 'is-cheering', 'is-flashing');
    delete screen.dataset.spot;
    // Confetti and sounds of the scene before belong to it: they never spill into this one.
    momentTimers.forEach(clearTimeout);
    momentTimers.clear();
    ceremonyFx?.settle();
}

const momentTimers = new Set();
/** A beat that follows a reveal; dropped when the scene changes, the teacher skips on or the ceremony closes. */
function soon(fn, ms) {
    const id = setTimeout(() => {
        momentTimers.delete(id);
        if (ceremonyData.active) fn();
    }, ms);
    momentTimers.add(id);
}

// Everything a press replays (heading, button, herald, flash) is restarted together after one
// measurement: a measurement each made weak PCs lay the whole stage out four times over.
let replays = [];
function replay(el, className) {
    if (!el) return;
    el.classList.remove(className);
    if (!replays.length) {
        queueMicrotask(() => {
            const all = replays;
            replays = [];
            void document.body.offsetWidth;
            all.forEach(([item, name]) => item.classList.add(name));
        });
    }
    replays.push([el, className]);
}

function setHeading(kicker = '', title = '') {
    const kickerEl = $('ceremony-subtitle');
    const titleEl = $('ceremony-title');
    if (kickerEl) kickerEl.textContent = kicker;
    if (titleEl) titleEl.textContent = title;
    const header = $('ceremony-header');
    if (header) {
        header.classList.toggle('is-empty', !kicker && !title);
        replay(header, 'is-fresh');
    }
}

function setHerald(text = '') {
    const box = $('ceremony-ai-box');
    const p = $('ceremony-ai-text');
    if (!box || !p) return;
    p.textContent = text;
    box.classList.toggle('is-on', Boolean(text));
    if (text) replay(box, 'is-fresh');
}

function setAction(label, handler, { disabled = false } = {}) {
    const btn = $('ceremony-action-btn');
    if (!btn) return;
    const labelEl = btn.querySelector('.cer-action__label');
    if (labelEl) labelEl.textContent = label;
    btn.disabled = disabled;
    btn.onclick = () => {
        if (pressTooSoon()) return;
        if (finishTimeline()) return;
        handler?.();
    };
    replay(btn, 'is-fresh');
}

// A timeline is a set of steps at fixed offsets. Pressing Next (or Space)
// while one runs fast-forwards it: every remaining step runs at once with
// `fast = true`, so a teacher is never stuck waiting for an animation.
function runTimeline(steps, onDone) {
    cancelTimeline();
    const tl = { steps: steps.map((step) => ({ ...step, done: false })), timers: [], onDone, startedAt: Date.now() };
    timeline = tl;
    const settle = () => {
        if (tl.steps.every((step) => step.done)) {
            if (timeline === tl) timeline = null;
            tl.onDone?.();
        }
    };
    tl.steps.forEach((step) => {
        tl.timers.push(setTimeout(() => {
            if (timeline !== tl || step.done) return;
            step.done = true;
            step.run(false);
            settle();
        }, step.at));
    });
    if (!tl.steps.length) settle();
}

// A quick double press (or a held Space) must not skip the moment it just opened:
// presses that land right after the last one, or right as a timeline begins, are ignored.
let lastPressAt = 0;
function pressTooSoon() {
    const now = Date.now();
    const tooSoon = now - lastPressAt < 350 || (timeline && now - timeline.startedAt < 650);
    if (!tooSoon) lastPressAt = now;
    return tooSoon;
}

/** A fast-forwarded scene stands finished at once: every running transition jumps to its end. */
function settleTransitions(screen) {
    screen?.getAnimations?.({ subtree: true }).forEach((a) => { if (a.transitionProperty) a.finish(); });
}

function finishTimeline() {
    const tl = timeline;
    if (!tl) return false;
    timeline = null;
    tl.timers.forEach(clearTimeout);
    const screen = screenEl();
    screen?.classList.add('is-skipping');
    tl.steps.filter((step) => !step.done).forEach((step) => {
        step.done = true;
        step.run(true);
    });
    tl.onDone?.();
    settleTransitions(screen);
    requestAnimationFrame(() => requestAnimationFrame(() => {
        settleTransitions(screen);
        screen?.classList.remove('is-skipping');
    }));
    return true;
}

function cancelTimeline() {
    if (!timeline) return;
    timeline.timers.forEach(clearTimeout);
    timeline = null;
}

function countUp(el, to, { fast = false, duration = 900, tally = false } = {}) {
    if (!el) return;
    const target = Number(to) || 0;
    if (fast || target <= 0 || typeof requestAnimationFrame !== 'function') {
        el.textContent = String(target);
        return;
    }
    if (tally) playCeremonyTally({ seconds: duration / 1000, steps: Math.min(12, Math.max(3, Math.round(target / 6))) });
    const start = performance.now();
    const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(t < 1 ? Math.round(target * eased) : target);
        if (t < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

function fxPoint(el) {
    return ceremonyFx?.pointOf(el) || { x: 0, y: 0 };
}

const METAL_SPARKS = {
    gold: ['#fde68a', '#fbbf24', '#ffffff'],
    silver: ['#e2e8f0', '#cbd5e1', '#ffffff'],
    bronze: ['#fdba74', '#f59e0b', '#ffffff'],
    steel: ['#c7d2fe', '#a5b4fc', '#ffffff']
};

/** Animate elements from their old box to their new box (transform only). */
function flipLayout(elements, mutate, { fast = false, duration = 950 } = {}) {
    const first = new Map(elements.map((el) => [el, el.getBoundingClientRect()]));
    mutate();
    if (fast || typeof Element.prototype.animate !== 'function') return;
    elements.forEach((el) => {
        const a = first.get(el);
        const b = el.getBoundingClientRect();
        if (!a || !b.width) return;
        const dx = a.left - b.left;
        const dy = a.top - b.top;
        const s = a.width / b.width;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.01) return;
        el.style.transformOrigin = '0 0';
        const anim = el.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(${s})` },
            { transform: 'translate(0, 0) scale(1)' }
        ], { duration, easing: 'cubic-bezier(.2,.85,.25,1)' });
        anim.onfinish = () => { el.style.transformOrigin = ''; };
    });
}

// ============================================================== START / CLOSE

let closingUntil = 0;

function handleCeremonyKeys(e) {
    if (!ceremonyData.active) return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (e.repeat) return;
        const btn = $('ceremony-action-btn');
        if (btn && !btn.disabled) btn.click();
        else if (!pressTooSoon()) finishTimeline();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        closeCeremony();
    }
}

/**
 * Opens the ceremony. `origin` is the button that called it (the Home badge): the ceremony then
 * opens through a golden gate that grows out of it, and closes back into it.
 */
export function startCeremony(params, { origin = null } = {}) {
    // A Space or a second tap while the last one is still closing never opens it again.
    if (performance.now() < closingUntil) return false;
    origin?.blur?.();
    const modeResult = resolveCeremonyMode(params.league);
    if (!modeResult.ok) {
        if (typeof document !== 'undefined') showToast(modeResult.reason, 'warning');
        return false;
    }
    const allClasses = state.get('allSchoolClasses') || [];
    const classData = allClasses.find((item) => item.id === params.classId) || {};
    ceremonyData = {
        active: true,
        phase: 'intro',
        monthKey: params.monthKey,
        currentAppClassId: state.get('globalSelectedClassId'),
        monthName: params.monthName,
        classId: params.classId,
        className: params.className || classData.name || 'Our Class',
        classLogo: classData.logo || '📚',
        league: params.league,
        mode: modeResult.mode,
        snapshot: params.snapshot || null,
        replay: Boolean(params.replay),
        classQueue: [],
        studentQueue: [],
        classPointer: 0,
        studentPointer: 0,
        growthPointer: 0,
        gardenPlanted: new Set()
    };

    const screen = screenEl();
    if (!screen) return false;
    const isGarden = modeResult.mode === 'growth_festival';
    preloadCeremonyArt(isGarden ? 'garden' : 'arena').catch(quietly('features/ceremony.js'));
    const gateFrom = origin && portalAvailable() ? gatePoint(origin) : null;
    ceremonyData.gateHome = origin || null;
    // Everything heavy (the stage, the scenery, the sound engine, the guild read) is built only
    // once the badge's light covers the screen, so the light never stutters while it grows.
    let built = false;
    const build = () => {
        if (built || !ceremonyData.active) return;
        built = true;
        prepareGuildCrown();
        mountShell(isGarden ? 'garden' : 'arena');
        freezeAppBackdrop(screen);
        buildCeremonyStart(params, isGarden);
    };
    ceremonyData.buildStart = build;
    screen.classList.remove('hidden', 'is-closing');
    // Through the light, the screen waits unseen until the light covers everything.
    screen.classList.toggle('is-gated', Boolean(gateFrom));
    // cer-open hides the app behind the ceremony: through the light only once the light covers it,
    // or the page would vanish (and its scrollbar jump) while the light is still growing.
    if (!gateFrom) {
        document.documentElement.classList.add('cer-open');
        build();
    }
    requestAnimationFrame(() => screen.classList.add('is-open'));
    if (gateFrom) {
        openGate(gateFrom, {
            lite: detectCeremonyFxTier() === 'lite',
            variant: isGarden ? 'garden' : 'arena',
            cover: () => {
                screen.style.transition = 'none';
                screen.classList.remove('is-gated');
                document.documentElement.classList.add('cer-open');
                build();
                void screen.offsetWidth;
                ceremonyFx?.resize();
                requestAnimationFrame(() => { screen.style.transition = ''; });
            }
        }).then((ok) => { if (!ok) revealUngated(screen); }).catch(() => revealUngated(screen));
    }
    return true;
}

/** The ceremony's first scene, sound and controls (run once the screen is covered or shown). */
function buildCeremonyStart(params, isGarden) {
    const closeBtn = $('ceremony-close-btn');
    const soundBtn = $('ceremony-sound-btn');
    const soundIcon = $('ceremony-sound-icon');
    const crumb = $('ceremony-crumb');
    if (crumb) crumb.textContent = `${ceremonyData.monthName} · ${ceremonyData.className}`;
    if (closeBtn) closeBtn.onclick = closeCeremony;
    const paintSound = () => {
        const off = isCeremonyAudioMuted();
        if (soundIcon) soundIcon.className = off ? 'fas fa-volume-xmark' : 'fas fa-volume-high';
        soundBtn?.setAttribute('aria-pressed', off ? 'true' : 'false');
    };
    if (soundBtn) {
        soundBtn.onclick = () => {
            toggleCeremonyAudioMute();
            paintSound();
            if (isCeremonyAudioMuted()) guildCrownView?.stopGuildAnthemExcerpt({ fade: 200 });
            else if (!ceremonyData.guildAnthemOn) playCeremonyTrack(ceremonyData.music || (isGarden ? 'garden_theme' : 'arena_theme'));
        };
    }
    paintSound();

    window.removeEventListener('keydown', handleCeremonyKeys);
    window.addEventListener('keydown', handleCeremonyKeys);

    ceremonyData.music = isGarden ? 'garden_theme' : 'arena_theme';
    prepareCeremonyAudio(isGarden ? 'garden' : 'arena').then(() => {
        if (!ceremonyData.active) return;
        playCeremonyTrack(ceremonyData.music);
        playCeremonySfx(isGarden ? 'chime' : 'boom');
    });

    const stage = $('ceremony-stage-area');
    if (isGarden) {
        setScene('gate', { realm: 'day' });
        stage.innerHTML = gardenIntroHtml({ monthName: ceremonyData.monthName, className: ceremonyData.className, classLogo: ceremonyData.classLogo });
        setHeading('', '');
        setHerald('Welcome to the garden! Every bloom has a story…');
        setAction('Enter the Garden', openGardenGate);
    } else {
        setScene('intro', { realm: 'ember' });
        stage.innerHTML = arenaIntroHtml({ monthName: ceremonyData.monthName, league: ceremonyData.league, className: ceremonyData.className, classLogo: ceremonyData.classLogo, monthKey: ceremonyData.monthKey });
        setHeading('', '');
        setHerald('The scrolls are sealed. The arena awaits…');
        setAction('Start Ceremony', () => loadDataAndAdvance());
        ceremonyFx?.embers({ count: 26, duration: 4000 });
    }
    triggerAICommentary('intro', { month: params.monthName });
    return true;
}

/** A gate that could not finish: show the ceremony plainly. */
function revealUngated(screen) {
    if (!ceremonyData.active || !screen?.classList.contains('is-gated')) return;
    screen.classList.remove('is-gated');
    document.documentElement.classList.add('cer-open');
    ceremonyData.buildStart?.();
}

/** Where the gate goes home on close: the button that opened it, else the Home badge or cloud. */
function gateHomePoint() {
    if (!portalAvailable()) return null;
    const candidates = [
        ceremonyData.gateHome,
        document.getElementById('trigger-ceremony-btn'),
        document.getElementById('ceremony-seen-pill'),
        ...document.querySelectorAll('.nav-button[data-tab="about-tab"]')
    ];
    for (const el of candidates) {
        if (!el?.isConnected) continue;
        const at = gatePoint(el);
        if (at) return { at, el };
    }
    return null;
}

function closeCeremony() {
    if (ceremonyData.closing) return;
    closingUntil = performance.now() + 3000;
    ceremonyData.closing = true;
    // Closing once the class has seen its results (final standings / Golden Bloom) counts as watched.
    if (ceremonyData.reachedFinale && !ceremonyData.replay) saveCeremonyComplete();
    ceremonyData.active = false;
    momentTimers.forEach(clearTimeout);
    momentTimers.clear();
    import('./familiarParade.js').then((m) => m.stopFamiliarParade()).catch(quietly('features/ceremony.js'));
    if (screenEl()) delete screenEl().dataset.parade;
    cancelTimeline();
    window.removeEventListener('keydown', handleCeremonyKeys);
    stopCeremonyAudio({ fade: 0.6, closing: true });
    guildCrownView?.stopGuildAnthemExcerpt({ fade: 500 });
    const screen = screenEl();
    const putAway = () => {
        closingUntil = 0;
        ceremonyFx?.clear();
        if (screen) {
            screen.classList.remove('is-open', 'is-gated');
            screen.classList.add('hidden');
        }
        document.documentElement.classList.remove('cer-open');
        resumeAppBackdrop();
        import('../features/home.js').then((m) => m.renderHomeTab());
    };
    const home = gateHomePoint();
    if (!home) { putAway(); return; }
    // The gate gathers over the stage, the ceremony is put away under it, and it winds home.
    if (screen) screen.style.pointerEvents = 'none';
    closeGate(home.at, {
        lite: (ceremonyFx?.tier || 'lite') === 'lite',
        variant: screen?.dataset.mode === 'garden' ? 'garden' : 'arena',
        instant: Boolean(screen?.classList.contains('is-gated')),
        button: home.el,
        covered: () => {
            if (screen) screen.style.pointerEvents = '';
            putAway();
        }
    }).catch(() => { if (screen) screen.style.pointerEvents = ''; putAway(); });
}

function showLoadError() {
    setHerald('The scrolls could not be read. Check the connection and try again.');
    setAction('Try again', () => loadDataAndAdvance());
}

// ============================================================== CLASSIC ARENA

function getLadder() {
    return $('ceremony-ladder');
}

function ordinalPlace(rank) {
    const n = Number(rank) || 0;
    const tail = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
    return `${n}${tail}`;
}

function joinNames(names) {
    const list = names.filter(Boolean);
    if (list.length <= 2) return list.join(' & ');
    return `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`;
}

/**
 * Where the Final Duel starts: the last two places. When a tie reaches across that line
 * (two heroes share 2nd, three share 1st…) there is no duel: the tied heroes are revealed
 * together, like every other shared place, and the champion comes last.
 */
function finalsStart(queue) {
    const n = queue?.length || 0;
    if (n < 2) return n;
    const start = n - 2;
    if (start > 0 && Number(queue[start - 1].rank) === Number(queue[start].rank)) return n;
    return start;
}

/** Everyone from `from` on who shares that place (never reaching into the duel). */
function tiedGroup(queue, from, end = queue.length) {
    const rank = Number(queue[from]?.rank);
    let to = from + 1;
    while (to < end && Number(queue[to]?.rank) === rank) to += 1;
    return queue.slice(from, to);
}

function ladderReset(type, upTo = 0) {
    const ladder = getLadder();
    const screen = screenEl();
    if (!ladder || !screen) return;
    ladder.innerHTML = '';
    ladder.dataset.type = type;
    screen.dataset.ladder = 'on';
    const queue = type === 'student' ? ceremonyData.studentQueue : ceremonyData.classQueue;
    // A big class: slimmer tokens, and the newest one always in view.
    ladder.dataset.dense = queue.length > 9 ? 'on' : 'off';
    queue.slice(0, upTo).forEach((entry) => ladder.insertAdjacentHTML('beforeend', arenaLadderTokenHtml(entry, type)));
    ladderNext(type, upTo, { fresh: false });
    ladder.scrollTop = ladder.scrollHeight;
}

/**
 * The place still to come waits under the revealed ones as a question mark:
 * the next rank, or the Final Duel once only the last two are left.
 */
function ladderNext(type, nextIndex, { fresh = true } = {}) {
    const ladder = getLadder();
    if (!ladder) return;
    ladder.querySelector('.cer-token--next')?.remove();
    const queue = type === 'student' ? ceremonyData.studentQueue : ceremonyData.classQueue;
    if (!queue?.length || queue.length === 1 || nextIndex >= queue.length) return;
    const final = nextIndex >= finalsStart(queue);
    ladder.insertAdjacentHTML('beforeend', arenaLadderNextHtml(final ? 1 : queue[nextIndex].rank, type, { final }));
    if (fresh) ladder.lastElementChild?.classList.add('is-new');
}

function ladderAdd(entry, type) {
    const ladder = getLadder();
    if (!ladder) return;
    ladder.querySelector('.cer-token--next')?.remove();
    ladder.insertAdjacentHTML('beforeend', arenaLadderTokenHtml(entry, type));
    const token = ladder.lastElementChild;
    token?.classList.add('is-new');
    const queue = type === 'student' ? ceremonyData.studentQueue : ceremonyData.classQueue;
    const index = (queue || []).indexOf(entry);
    if (index >= 0) ladderNext(type, index + 1);
    ladder.dataset.overflow = ladder.scrollHeight > ladder.clientHeight + 2 ? 'on' : 'off';
    if (typeof ladder.scrollTo === 'function') ladder.scrollTo({ top: ladder.scrollHeight, behavior: 'smooth' });
    else ladder.scrollTop = ladder.scrollHeight;
}

function ladderOff() {
    const screen = screenEl();
    if (screen) screen.dataset.ladder = 'off';
}

/**
 * Herald banner drops, the wax seal cracks, the card flips, stars count up.
 * Heroes (or classes) who share a place are revealed in the same breath: their cards drop
 * side by side, the seals crack together, both flip at once and a golden knot ties them.
 */
function revealRank(entry, type) {
    revealRanks([entry], type);
}

function revealRanks(entries, type) {
    const stage = $('ceremony-stage-area');
    const myClass = ceremonyData.currentAppClassId;
    const tied = entries.length > 1;
    stage.innerHTML = tied
        ? arenaTiedRevealHtml(entries, type, { myClassId: myClass })
        : arenaRevealHtml(entries[0], type, { isMyClass: type === 'class' && entries[0].id === myClass });
    const wrap = stage.querySelector(tied ? '.cer-tied' : '.cer-reveal');
    const reveals = [...stage.querySelectorAll('.cer-reveal')];
    const cards = reveals.map((r) => r.querySelector('.cer-card'));
    const top = entries[0];
    const metal = reveals[0]?.dataset.metal;
    const screen = screenEl();
    runTimeline([
        { at: 30, run: (fast) => {
            wrap?.classList.add('is-dropping');
            reveals.forEach((r) => r.classList.add('is-dropping'));
            if (!fast) playCeremonySfx('drop');
        } },
        { at: 720, run: (fast) => {
            reveals.forEach((r) => r.classList.add('is-breaking'));
            if (!fast) playCeremonySfx('crack');
        } },
        { at: 1080, run: (fast) => {
            reveals.forEach((r) => { r.classList.remove('is-sealed'); r.classList.add('is-open'); });
            wrap?.classList.add('is-open');
            if (!fast) {
                playCeremonySfx(top.rank <= 3 ? 'reveal' : 'chime');
                if (top.rank <= 3) playCeremonySfx('cheer');
                if (['gold', 'silver', 'bronze'].includes(metal)) soon(() => playCeremonySfx(`medal_${metal}`), 380);
                const share = tied ? Math.max(0.45, 1 / entries.length) : 1;
                cards.forEach((card) => {
                    const p = fxPoint(card);
                    ceremonyFx?.burst(p.x, p.y, { colors: METAL_SPARKS[metal] || METAL_SPARKS.steel, count: Math.round((top.rank <= 3 ? 90 : 50) * share), speed: 300 });
                });
                replay(screen, 'is-cheering');
                // Crowned without a duel (a lone class, or a tie that reached the top): the
                // champion's moment still gets its fanfare and fireworks.
                if (Number(top.rank) === 1) {
                    playCeremonyTrack('victory');
                    soon(() => playCeremonySfx('gold'), 200);
                    ceremonyFx?.fireworks({ count: 5, spread: 2200 });
                    ceremonyFx?.confetti({ count: 120, duration: 1300 });
                }
            }
            cards.forEach((card, i) => {
                const count = card?.querySelector('.cer-count');
                countUp(count, count?.dataset.count, { fast, tally: i === 0 });
            });
        } },
        { at: 1650, run: (fast) => {
            reveals.forEach((r) => r.classList.add('is-settled'));
            entries.forEach((entry) => ladderAdd(entry, type));
            if (tied) {
                wrap?.classList.add('is-knotted');
                if (!fast) {
                    playCeremonySfx('chime');
                    const knot = wrap?.querySelector('.cer-tied__knot');
                    if (knot) {
                        const p = fxPoint(knot);
                        ceremonyFx?.burst(p.x, p.y, { colors: ['#fef3c7', '#fde68a', '#f5c542'], count: 34, speed: 180, ring: true });
                    }
                }
            }
            // A class that stepped through the Portal this month: its rank-up mark lands.
            const marks = cards.map((card) => card?.querySelector('.cer-chip--rankup')).filter(Boolean);
            if (marks.length && !fast) {
                playCeremonySfx('stamp');
                marks.forEach((mark) => {
                    const p = fxPoint(mark);
                    ceremonyFx?.burst(p.x, p.y, { colors: ['#fef3c7', '#a5f3fc', '#c4b5fd'], count: 28, speed: 160 });
                });
            }
        } }
    ]);
}

function setupDuel(silver, gold, type) {
    const stage = $('ceremony-stage-area');
    const flip = seededHash(`${ceremonyData.monthKey}:${ceremonyData.classId}:${type}`) % 2 === 1;
    const left = flip ? gold : silver;
    const right = flip ? silver : gold;
    const queue = type === 'student' ? ceremonyData.studentQueue : ceremonyData.classQueue;
    // Bronze joins the podium: every hero who shares 3rd, side by side on the one step.
    const before = queue.slice(0, Math.max(0, queue.length - 2));
    const bronzes = [];
    for (let i = before.length - 1; i >= 0 && Number(before[i]?.rank) === 3; i -= 1) bronzes.unshift(before[i]);
    ceremonyData.duel = { type, bronze: bronzes[0] || null, bronzes };
    setScene('duel');
    stage.innerHTML = arenaDuelHtml(left, right, type, { myClassId: ceremonyData.currentAppClassId });
    setHeading(type === 'student' ? "Hero's Challenge" : 'Team Quest', 'The Final Duel');
    setHerald('');
    triggerAICommentary('showdown_build', { name1: left.name, name2: right.name });
    playCeremonyTrack('duel');
    playCeremonySfx('boom');
    const duel = stage.querySelector('.cer-duel');
    requestAnimationFrame(() => duel?.classList.add('is-in'));
}

function unveilDuelist(duelist, fast) {
    const rank = Number(duelist.dataset.rank);
    const metal = rank === 1 ? 'gold' : 'silver';
    const card = duelist.querySelector('.cer-card');
    card?.classList.remove('cer-metal--mystery');
    card?.classList.add(`cer-metal--${metal}`);
    card?.querySelector('.cer-shield')?.classList.replace('cer-shield--mystery', `cer-shield--${metal}`);
    const plate = card?.querySelector('.cer-card__plate');
    if (plate) plate.innerHTML = `<span>${rank === 1 ? 'Gold' : 'Silver'}</span><b>#${rank}</b>`;
    card?.querySelector('.cer-card__score')?.classList.remove('is-veiled');
    countUp(card?.querySelector('.cer-count'), card?.querySelector('.cer-count')?.dataset.count, { fast });
    // The medal drops onto the card, with slow rays behind it.
    const frame = card?.querySelector('.cer-card__frame');
    if (frame && !frame.querySelector('.cer-medal')) plate?.insertAdjacentHTML('afterend', arenaMedalHtml(metal, rank));
    if (!duelist.querySelector('.cer-rays')) duelist.insertAdjacentHTML('afterbegin', arenaRaysHtml(metal));
    duelist.classList.add(rank === 1 ? 'is-winner' : 'is-runnerup');
    if (rank === 1) card?.classList.add('is-crowned');
}

function handleDuelReveal() {
    const stage = $('ceremony-stage-area');
    const screen = screenEl();
    const duel = stage.querySelector('.cer-duel');
    if (!duel) return advanceCeremony();
    const left = duel.querySelector('.cer-duelist--left');
    const right = duel.querySelector('.cer-duelist--right');
    const rankL = Number(left?.dataset.rank);
    const rankR = Number(right?.dataset.rank);
    const isTie = rankL === 1 && rankR === 1;
    const winnerSide = isTie ? 'both' : (rankL === 1 ? 'l' : 'r');
    const type = ceremonyData.duel?.type || 'class';
    const countEl = duel.querySelector('.cer-vs__count');
    const labelEl = duel.querySelector('.cer-vs__label');
    const finishedClassShowdown = ceremonyData.phase === 'class_showdown';

    setAction('Revealing…', null);
    screen.classList.add('is-drumroll');
    duel.classList.add('is-tense');
    if (labelEl) labelEl.textContent = 'Get ready…';
    stopCeremonyMusic({ fade: 0.4 });
    startCeremonyDrumroll(2.9);

    const sweeps = [0, 470, 880, 1240, 1550, 1810, 2030, 2210, 2360, 2480, 2580, 2670, 2750];
    const steps = sweeps.map((at, i) => ({ at, run: (fast) => {
        if (fast) return;
        screen.dataset.spot = i % 2 ? 'r' : 'l';
        if (i % 2 === 0) playCeremonySfx('tick');
    } }));
    [3, 2, 1].forEach((n, i) => steps.push({ at: 650 + i * 760, run: (fast) => {
        if (fast) return;
        if (countEl) countEl.textContent = String(n);
        if (labelEl) labelEl.textContent = 'Revealing…';
        replay(duel.querySelector('.cer-vs'), 'is-tick');
        playCeremonySfx('heartbeat');
    } }));
    // Silver and gold are revealed in the same breath: the drumroll ends, the runner-up's
    // silver lands and the champion's crown comes down at once. Then the podium rises.
    const runnerUp = isTie ? null : [left, right].find((d) => Number(d?.dataset.rank) !== 1) || null;
    const REVEAL_AT = 2950;
    steps.push({ at: REVEAL_AT, run: (fast) => {
        stopCeremonyDrumroll({ crash: !fast });
        screen.dataset.spot = 'both';
        screen.classList.remove('is-drumroll');
        screen.classList.add('is-revealed');
        duel.classList.remove('is-tense');
        duel.classList.add('is-revealed');
        if (!fast) replay(screen, 'is-flashing');
        [left, right].forEach((d) => d && unveilDuelist(d, fast));
        const winners = [left, right].filter((d) => Number(d?.dataset.rank) === 1);
        const names = winners.map((d) => d.querySelector('.cer-card__name')?.textContent || '');
        if (isTie) {
            setHeading(type === 'student' ? 'Co-Prodigies' : "It's a draw", type === 'student' ? 'Two crowns tonight!' : 'Shared Champions!');
            triggerAICommentary('tie', { names: names.join(' & ') });
        } else {
            setHeading(type === 'student' ? `${ceremonyData.monthName} · ${ceremonyData.className}` : `League ${ceremonyData.league}`, type === 'student' ? 'Prodigy of the Month' : 'Champion of the League');
            const winner = winners[0];
            triggerAICommentary(finishedClassShowdown ? 'class_winner' : 'student_winner', { id: winner?.dataset.id, name: names[0] });
        }
        if (!fast) {
            playCeremonyTrack('victory');
            playCeremonySfx('gold');
            playCeremonySfx('cheer');
            if (runnerUp) {
                soon(() => playCeremonySfx('medal_silver'), 160);
                const p = fxPoint(runnerUp.querySelector('.cer-card'));
                ceremonyFx?.burst(p.x, p.y, { colors: METAL_SPARKS.silver, count: 70, speed: 260, ring: true });
            }
            soon(() => playCeremonySfx('medal_gold'), 560);
            winners.forEach((d) => {
                const p = fxPoint(d.querySelector('.cer-card'));
                ceremonyFx?.burst(p.x, p.y, { colors: METAL_SPARKS.gold, count: 150, speed: 400, ring: true });
            });
            ceremonyFx?.fireworks({ count: 7, spread: 2600 });
            ceremonyFx?.confetti({ count: 160, duration: 1400 });
            replay(screen, 'is-cheering');
        }
        ceremonyData.phase = finishedClassShowdown ? 'class_showdown_done' : 'student_showdown_done';
    } });
    steps.push({ at: REVEAL_AT + 1200, run: (fast) => {
        if (fast) return;
        screen.dataset.spot = winnerSide;
    } });
    // The podium: marble steps rise from the arena floor (bronze, silver, then gold),
    // the finalists step onto them, bronze takes its place, a fanfare and a pillar of light.
    const PODIUM_AT = REVEAL_AT + 3000;
    steps.push({ at: PODIUM_AT, run: (fast) => {
        const bronzes = isTie ? [] : (ceremonyData.duel?.bronzes || (ceremonyData.duel?.bronze ? [ceremonyData.duel.bronze] : []));
        const bronze = bronzes[0] || null;
        const duelists = [left, right].filter(Boolean);
        if (!fast) playCeremonySfx('podium_rise');
        flipLayout(duelists, () => {
            duel.classList.add('is-podium');
            if (isTie) duel.classList.add('is-tie');
            duelists.forEach((d) => { d.dataset.place = String(Number(d.dataset.rank) === 1 ? (isTie && d === right ? '1b' : '1') : '2'); });
        }, { fast });
        if (bronze) {
            const shared = bronzes.length > 1;
            const faces = bronzes.map((b3) => arenaCardFaceHtml(b3, type, { metal: 'bronze', compact: shared, isMyClass: type === 'class' && b3.id === ceremonyData.currentAppClassId })).join('');
            duel.insertAdjacentHTML('beforeend', `<div class="cer-duelist cer-duelist--bronze is-runnerup${shared ? ' is-shared' : ''}" data-place="3" data-rank="3" style="--n:${bronzes.length}">
                <div class="cer-pedestal" aria-hidden="true"><span></span></div>
                ${arenaRaysHtml('bronze')}
                ${shared ? `<div class="cer-bronze-row">${faces}</div>` : faces}
            </div>`);
            const bronzeCards = [...duel.querySelectorAll('.cer-duelist--bronze .cer-card')];
            if (!fast) {
                soon(() => {
                    playCeremonySfx('medal_bronze');
                    bronzeCards.forEach((card) => {
                        if (!card.isConnected) return;
                        const p = fxPoint(card);
                        ceremonyFx?.burst(p.x, p.y, { colors: METAL_SPARKS.bronze, count: shared ? 36 : 60, speed: 240 });
                    });
                }, 620);
            }
            bronzeCards.forEach((card) => countUp(card.querySelector('.cer-count'), card.querySelector('.cer-count')?.dataset.count, { fast }));
        } else {
            duel.classList.add('is-duo');
        }
        delete screen.dataset.spot;
    } });
    steps.push({ at: PODIUM_AT + 1350, run: (fast) => {
        duel.classList.add('is-crowned');
        duel.querySelectorAll('.cer-duelist[data-place="1"], .cer-duelist[data-place="1b"]').forEach((d) => {
            if (!d.querySelector('.cer-pillar')) d.insertAdjacentHTML('afterbegin', arenaPillarHtml());
        });
        if (fast) return;
        playCeremonySfx('podium_fanfare');
        replay(screen, 'is-cheering');
        const base = duel.querySelector('.cer-podium-base');
        const box = base?.getBoundingClientRect();
        const host = $('ceremony-fx-host')?.getBoundingClientRect();
        if (box && host) {
            const y = box.top - host.top;
            ceremonyFx?.confetti({ count: 70, duration: 500, origin: { x: box.left - host.left + 10, y } });
            ceremonyFx?.confetti({ count: 70, duration: 500, origin: { x: box.right - host.left - 10, y } });
        }
        ceremonyFx?.stars({ count: 26, colors: METAL_SPARKS.gold, duration: 1600 });
        duel.querySelectorAll('.cer-duelist[data-place="1"] .cer-card, .cer-duelist[data-place="1b"] .cer-card').forEach((card) => {
            const p = fxPoint(card);
            ceremonyFx?.burst(p.x, p.y, { colors: METAL_SPARKS.gold, count: 60, speed: 200 });
        });
    } });
    runTimeline(steps, () => {
        setAction(finishedClassShowdown ? afterTeamQuestLabel() : afterHeroesLabel(), advanceCeremony);
    });
}

function renderTransition() {
    const stage = $('ceremony-stage-area');
    ladderOff();
    setScene('transition', { realm: 'violet' });
    stage.innerHTML = arenaTransitionHtml();
    setHeading('Individual Honours', 'Who went above and beyond?');
    setHerald('');
    triggerAICommentary('transition', {});
    stopCeremonyOneShots({ fade: 1.2 });
    ceremonyData.music = 'heroes_theme';
    playCeremonyTrack('heroes_theme', { fade: 1.6 });
    playCeremonySfx('whoosh');
    ceremonyFx?.stars({ count: 40, colors: ['#ddd6fe', '#c4b5fd', '#fef3c7'], duration: 2400 });
}

async function renderRisingStar() {
    const star = ceremonyData.risingStar;
    const stage = $('ceremony-stage-area');
    if (!star || !stage) return;
    let view;
    try { view = await import('./ceremonyRisingStar.js'); } catch (error) { console.warn('Rising Star view unavailable:', error); return; }
    if (!ceremonyData.active) return;
    ladderOff();
    setScene('rising', { realm: 'violet' });
    const heroEntry = (ceremonyData.studentQueue || []).find((h) => h.id === star.id);
    stage.innerHTML = view.risingStarHtml({ ...star, marks: star.marks || heroEntry?.marks || [] }, { monthName: ceremonyData.monthName });
    setHeading(`${ceremonyData.monthName} · ${ceremonyData.className}`, 'Rising Star');
    setHerald('');
    triggerAICommentary('rising_star', { name: star.name, gain: star.gain, starfalls: star.starfalls });
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    playCeremonySfx('whoosh');
    await new Promise((resolve) => {
        runTimeline([
            { at: 900, run: (fast) => {
                const card = stage.querySelector('.cer-rise__card');
                stage.querySelector('.cer-rise')?.classList.add('is-landed');
                if (fast || reduced) return;
                playCeremonySfx('reveal');
                const p = fxPoint(card);
                ceremonyFx?.burst(p.x, p.y, { colors: ['#fef3c7', '#fde68a', '#c4b5fd', '#a5f3fc'], count: 110, speed: 320, ring: true });
            } },
            { at: 1500, run: (fast) => {
                stage.querySelector('.cer-rise')?.classList.add('is-climb');
                if (!fast && stage.querySelector('.cer-rise.has-climb')) playCeremonySfx('charge');
            } },
            { at: 2700, run: (fast) => {
                const rise = stage.querySelector('.cer-rise');
                rise?.classList.add('is-crowned');
                countUp(stage.querySelector('.cer-rise__gain .cer-count'), star.gain, { fast, tally: !fast });
                if (!fast && !reduced) {
                    playCeremonySfx('gold');
                    const p = fxPoint(stage.querySelector('.cer-rise__emblem'));
                    ceremonyFx?.burst(p.x, p.y, { colors: ['#fef3c7', '#fde68a', '#c4b5fd', '#a5f3fc'], count: 90, speed: 300, ring: true });
                    ceremonyFx?.stars({ count: 36, colors: ['#fef3c7', '#c4b5fd', '#a5f3fc'], duration: 2200 });
                }
            } }
        ], resolve);
    });
}

// ---------------------------------------------------------------- THE PORTAL ASCENT

let ascentView = null;

function hasMoments() {
    return Boolean(ceremonyData.moments?.length);
}

function hasHonours() {
    return Boolean(ceremonyData.honours?.sections?.length);
}

function afterTeamQuestPhase() {
    if (ceremonyData.ascent) return 'class_ascent';
    return hasMoments() ? 'class_moments' : 'transition';
}

function afterTeamQuestLabel() {
    if (ceremonyData.ascent) return ceremonyData.ascent.crossed ? 'Our New Quest Rank' : 'Our Next Quest';
    if (hasMoments()) return `The Chronicle of ${ceremonyData.monthName}`;
    return "On to the Hero's Challenge";
}

/** After the hero duel (or a lone hero): the Rising Star, the Honours, then the standings. */
function afterHeroesPhase() {
    if (ceremonyData.risingStar) return 'rising_star';
    return hasHonours() ? 'honours' : 'final_leaderboard';
}

function afterHeroesLabel() {
    if (ceremonyData.risingStar) return 'One more star rises…';
    return hasHonours() ? 'Honours of the Month' : 'Show Final Standings';
}

/**
 * The watching class's quest rank: the old crest bursts into the new one when it stepped
 * through the Portal (or the road it walked when it did not), then next month's quest.
 * `nextLabel` is the button that follows (the phase is already set by the caller).
 */
async function renderAscent(nextLabel) {
    const ascent = ceremonyData.ascent;
    const stage = $('ceremony-stage-area');
    const garden = ceremonyData.mode === 'growth_festival';
    if (!ascent || !stage) { advanceCeremony(); return; }
    setAction('Opening the Portal…', null, { disabled: true });
    try { ascentView = ascentView || await import('./ceremonyAscent.js'); } catch (error) { console.warn('Portal Ascent view unavailable:', error); advanceCeremony(); return; }
    if (!ceremonyData.active) return;
    ladderOff();
    silenceAICommentary();
    // The torches turn violet only at the Hero's Challenge, so the two scenes before it keep the month's fire.
    setScene('ascent', { realm: garden ? 'dusk' : 'ember' });
    stage.innerHTML = ascentView.questAscentHtml(ascent, { className: ceremonyData.className, classLogo: ceremonyData.classLogo, garden });
    setHeading('', '');
    setHerald('');
    setAction(nextLabel, advanceCeremony);
    const box = stage.querySelector('.cer-asc');
    const screen = screenEl();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const [light, mid] = ascent.rank.colors;
    const crestPoint = () => fxPoint(box.querySelector('.cer-asc__emblem'));
    stopCeremonyOneShots({ fade: 0.8 });
    const questStep = (at) => ({ at, run: (fast) => {
        box.classList.add('is-quest');
        const count = box.querySelector('.cer-asc__goal .cer-count');
        if (count) count.textContent = '0';
        countUp(count, ascent.nextGoal, { fast, duration: 1100, tally: true });
        if (fast) return;
        duckCeremonyMusic(false);
        playCeremonySfx('quest_horn');
    } });
    if (ascent.crossed) {
        runTimeline([
            { at: 120, run: (fast) => {
                box.classList.add('is-open');
                if (fast) return;
                playCeremonySfx('portal_open');
                if (!reduced) ceremonyFx?.stars({ count: 30, colors: [light, '#a5f3fc', '#ffffff'], duration: 1800 });
            } },
            { at: 1050, run: (fast) => {
                if (fast) return;
                box.classList.add('is-charging');
                duckCeremonyMusic(true);
                playCeremonySfx('charge');
            } },
            { at: 2200, run: (fast) => {
                box.classList.remove('is-charging');
                box.classList.add('is-ascended');
                setHerald(ascent.line);
                if (fast) return;
                playCeremonySfx('rankup');
                playCeremonyTrack(garden ? 'garden_theme' : 'victory', { fade: 1.2 });
                const p = crestPoint();
                ceremonyFx?.burst(p.x, p.y, { colors: [light, mid, '#ffffff', '#fde68a'], count: reduced ? 40 : 150, speed: 380, ring: true });
                if (garden) ceremonyFx?.petals({ count: 40, duration: 2400 });
                else if (!reduced) ceremonyFx?.fireworks({ count: 5, spread: 2200 });
                replay(screen, 'is-flashing');
                replay(screen, 'is-cheering');
            } },
            { at: 2750, run: (fast) => {
                box.classList.add('is-stamped');
                if (!fast) playCeremonySfx('stamp');
            } },
            questStep(4000)
        ]);
    } else {
        if (!garden) playCeremonyTrack('arena_theme', { fade: 1.2 });
        runTimeline([
            { at: 120, run: (fast) => {
                box.classList.add('is-open');
                if (!fast) playCeremonySfx('road');
            } },
            { at: 600, run: (fast) => {
                box.classList.add('is-filled');
                if (!fast && ascent.progress > 0) playCeremonyTally({ seconds: 1.3, steps: Math.max(3, Math.round(ascent.progress / 9)) });
            } },
            { at: 2100, run: (fast) => {
                setHerald(ascent.line);
                if (!fast && !reduced) {
                    const p = crestPoint();
                    ceremonyFx?.burst(p.x, p.y, { colors: [light, mid, '#ffffff'], count: 50, speed: 220 });
                }
            } },
            questStep(2300)
        ]);
    }
}

// ---------------------------------------------------------------- THE CHRONICLE AND THE HONOURS

let momentsView = null;

async function loadMomentsView() {
    momentsView = momentsView || await import('./ceremonyMoments.js');
    return momentsView;
}

/** The class's month across the newer quests: a scroll unrolls, then each moment is stamped in. */
async function renderMoments(nextLabel) {
    const stage = $('ceremony-stage-area');
    const garden = ceremonyData.mode === 'growth_festival';
    const tiles = ceremonyData.moments || [];
    setAction('Unrolling the chronicle…', null, { disabled: true });
    let view;
    try { view = await loadMomentsView(); } catch (error) { console.warn('Chronicle view unavailable:', error); advanceCeremony(); return; }
    if (!ceremonyData.active || !stage) return;
    ladderOff();
    silenceAICommentary();
    setScene('moments', { realm: garden ? 'dusk' : 'ember' });
    stage.innerHTML = view.monthMomentsHtml(tiles, { monthName: ceremonyData.monthName, className: ceremonyData.className, garden });
    setHeading('', '');
    setHerald('');
    setAction(nextLabel, advanceCeremony);
    stopCeremonyOneShots({ fade: 0.8 });
    const theme = garden ? 'garden_theme' : 'arena_theme';
    ceremonyData.music = theme;
    playCeremonyTrack(theme, { fade: 1.2 });
    duckCeremonyMusic(false);
    const box = stage.querySelector('.cer-mom');
    const items = [...stage.querySelectorAll('.cer-mom__tile')];
    const gap = items.length > 5 ? 430 : 560;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const steps = [{ at: 60, run: (fast) => { box?.classList.add('is-open'); if (!fast) playCeremonySfx('scroll'); } }];
    items.forEach((tile, i) => steps.push({ at: 900 + i * gap, run: (fast) => {
        tile.classList.remove('is-pending');
        tile.classList.add('is-in');
        countUp(tile.querySelector('.cer-count'), tile.querySelector('.cer-count')?.dataset.count, { fast, duration: 700 });
        if (fast) return;
        playCeremonySfx('stamp');
        if (!reduced) {
            const p = fxPoint(tile.querySelector('.cer-mom__seal'));
            ceremonyFx?.burst(p.x, p.y, { colors: garden ? ['#fde68a', '#f9a8d4', '#ffffff'] : ['#fde68a', '#fca5a5', '#ffffff'], count: 22, speed: 150, gravity: 60 });
        }
    } }));
    steps.push({ at: 900 + items.length * gap + 200, run: (fast) => {
        const cheer = garden
            ? `What a wonderful ${ceremonyData.monthName} we had together!`
            : `${ceremonyData.monthName}, written in deeds. Well done, ${ceremonyData.className}!`;
        setHerald(cheer);
        // The Quest Master signs the letter and presses its seal.
        box?.classList.add('is-signed');
        if (!fast) playCeremonySfx(garden ? 'chime' : 'stamp');
    } });
    runTimeline(steps);
}

/** Named heroes of the month: Quiz Champions, Seal Bearers and new Legends. */
async function renderHonours(nextLabel) {
    const stage = $('ceremony-stage-area');
    setAction('Calling the heroes…', null, { disabled: true });
    let view;
    try { view = await loadMomentsView(); } catch (error) { console.warn('Honours view unavailable:', error); advanceCeremony(); return; }
    if (!ceremonyData.active || !stage) return;
    ladderOff();
    silenceAICommentary();
    setScene('honours', { realm: 'violet' });
    stage.innerHTML = view.monthHonoursHtml(ceremonyData.honours, { monthName: `${ceremonyData.monthName} · ${ceremonyData.className}` });
    setHeading('', '');
    setHerald('');
    setAction(nextLabel, advanceCeremony);
    stopCeremonyOneShots({ fade: 0.8 });
    ceremonyData.music = 'heroes_theme';
    playCeremonyTrack('heroes_theme', { fade: 1.2 });
    const box = stage.querySelector('.cer-hon');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const steps = [{ at: 40, run: (fast) => { box?.classList.add('is-open'); if (!fast) playCeremonySfx('whoosh'); } }];
    let t = 500;
    [...stage.querySelectorAll('.cer-hon__col')].forEach((col) => {
        steps.push({ at: t, run: (fast) => {
            col.classList.remove('is-pending');
            col.classList.add('is-in');
            if (!fast) playCeremonySfx('drop');
        } });
        t += 380;
        const heroes = [...col.querySelectorAll('.cer-hon__hero')];
        const each = heroes.length > 10 ? 110 : (heroes.length > 5 ? 170 : 260);
        heroes.forEach((hero, i) => {
            steps.push({ at: t + i * each, run: (fast) => {
                hero.classList.remove('is-pending');
                hero.classList.add('is-in');
                if (fast) return;
                // A long list keeps the newest name in view on a short screen.
                const below = hero.getBoundingClientRect().bottom - stage.getBoundingClientRect().bottom;
                if (below > 0) stage.scrollBy({ top: below + 12, behavior: reduced ? 'auto' : 'smooth' });
                if (i < 6) playCeremonySfx('pling');
                if (!reduced && i < 4) {
                    const p = fxPoint(hero.querySelector('.cer-hon__face-wrap'));
                    ceremonyFx?.burst(p.x, p.y, { colors: METAL_SPARKS.gold, count: 14, speed: 120, gravity: 50 });
                }
            } });
        });
        t += heroes.length * each + 260;
    });
    steps.push({ at: t + 150, run: (fast) => {
        setHerald(`Every one of them earned it. Bravo, heroes of ${ceremonyData.monthName}!`);
        if (!fast) {
            playCeremonySfx('fanfare');
            if (!reduced) ceremonyFx?.stars({ count: 30, colors: ['#fef3c7', '#fde68a', '#c4b5fd'], duration: 2000 });
        }
    } });
    runTimeline(steps);
}

function addAscentRibbon(host) {
    const ascent = ceremonyData.ascent;
    if (!host || !ascent || !(ascent.nextGoal > 0)) return;
    const add = (view) => { if (host.isConnected) host.insertAdjacentHTML('beforeend', view.questAscentRibbonHtml(ascent)); };
    if (ascentView) add(ascentView);
    else import('./ceremonyAscent.js').then((view) => { ascentView = view; add(view); }).catch(quietly('features/ceremony.js'));
}

function renderStandings() {
    const stage = $('ceremony-stage-area');
    ladderOff();
    setScene('standings', { realm: 'violet' });
    const queue = ceremonyData.studentQueue || [];
    if (queue.length && queue.every((student) => Number(student.score) <= 0)) {
        stage.innerHTML = arenaCollectiveHtml();
        setHeading(ceremonyData.monthName, 'Our Whole Class Quest');
    } else {
        stage.innerHTML = arenaStandingsHtml(queue.slice().reverse(), { monthName: ceremonyData.monthName, risingStarId: ceremonyData.risingStar?.id || null });
        setHeading('', '');
        glideStandings(stage.querySelector('.cer-roll__list'));
    }
    setHerald('');
    ceremonyFx?.confetti({ count: 70, duration: 1800 });
    playCeremonySfx('fanfare');
}

/**
 * A long roll of honour glides down slowly once the rows are in, so the whole class is read
 * out on the projector without anyone touching the scroll bar; it stops if the teacher scrolls.
 */
function glideStandings(list) {
    if (!list || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let stopped = false;
    const stop = () => { stopped = true; };
    list.addEventListener('wheel', stop, { once: true, passive: true });
    list.addEventListener('pointerdown', stop, { once: true, passive: true });
    const rows = list.children.length;
    setTimeout(() => {
        const distance = list.scrollHeight - list.clientHeight;
        if (stopped || distance < 8 || !list.isConnected) return;
        const speed = 34; // px per second: easy to read aloud
        const start = performance.now();
        const from = list.scrollTop;
        const step = (now) => {
            if (stopped || !list.isConnected || !ceremonyData.active) return;
            const y = Math.min(distance, from + ((now - start) / 1000) * speed);
            list.scrollTop = y;
            if (y < distance) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }, 1400 + Math.min(rows, 14) * 70);
}

// ---------------------------------------------------------------- THE GUILD OF THE MONTH

let guildCrownView = null;
const GUILD_CROWN_LABEL = 'The Guild of the Month';

/**
 * Read which guild won the month's Crown Race Chapter while the ceremony plays. Never blocks
 * the ceremony: when the read is late or fails (or the class has no guild members), the scene
 * is simply left out.
 */
function prepareGuildCrown() {
    ceremonyData.guildCrown = null;
    if (!canUseFeature('guilds')) return;
    const forMonth = ceremonyData.monthKey;
    import('./ceremonyGuildCrown.js')
        .then((view) => {
            guildCrownView = view;
            return view.loadGuildCrown({ monthKey: forMonth, classId: ceremonyData.classId });
        })
        .then((crown) => {
            if (!crown || ceremonyData.monthKey !== forMonth || !ceremonyData.active) return;
            ceremonyData.guildCrown = crown;
            guildCrownView?.preloadGuildAnthemExcerpt(crown.winners);
        })
        .catch((error) => console.warn('Guild of the Month skipped:', error));
}

function hasGuildCrown() {
    return Boolean(ceremonyData.guildCrown && guildCrownView);
}

function gardenFinishLabel() {
    return hasGuildCrown() && !ceremonyData.guildCrownShown ? GUILD_CROWN_LABEL : 'Finish Ceremony';
}

/**
 * The month's Crown Race Chapter: guild banners told last place first, then the teacher crowns
 * the winner (drumroll, crown, champion crest, the guild's anthem without voices).
 * `finishLabel` is the button that follows; the phase is already set by the caller.
 */
function renderGuildCrown(finishLabel) {
    const crown = ceremonyData.guildCrown;
    const stage = $('ceremony-stage-area');
    if (!crown || !guildCrownView || !stage) { advanceCeremony(); return; }
    const garden = ceremonyData.mode === 'growth_festival';
    ceremonyData.guildCrownShown = true;
    ladderOff();
    silenceAICommentary();
    stopCeremonyOneShots({ fade: 0.8 });
    setScene('guild', { realm: garden ? 'dusk' : 'violet' });
    stage.innerHTML = guildCrownView.guildCrownHtml(crown, { className: ceremonyData.className, variant: garden ? 'day' : 'night' });
    stage.scrollTop = 0;
    setHeading('', '');
    setHerald('');
    const box = stage.querySelector('.gcr');
    const resumeMusic = () => {
        ceremonyData.guildAnthemOn = false;
        if (ceremonyData.active && !isCeremonyAudioMuted()) playCeremonyTrack(ceremonyData.music || (garden ? 'garden_theme' : 'arena_theme'), { fade: 1.6 });
    };
    const hooks = {
        fx: ceremonyFx,
        sfx: (name) => playCeremonySfx(name),
        drumroll: (on, { crash = true } = {}) => (on ? startCeremonyDrumroll(2.4) : stopCeremonyDrumroll({ crash })),
        herald: (text) => setHerald(text),
        pointOf: (el) => fxPoint(el),
        muted: () => isCeremonyAudioMuted(),
        musicOff: () => { ceremonyData.guildAnthemOn = true; stopCeremonyMusic({ fade: 1.2 }); },
        musicBack: resumeMusic,
    };
    // The crowning in steps; each press starts the next stage (or fast-forwards the running one).
    const stages = guildCrownView.guildCrownStages(box, crown, hooks);
    let at = 0;
    const next = () => {
        if (!ceremonyData.active || !box.isConnected) return;
        const stage = stages[at++];
        const after = stages[at];
        runTimeline(stage.steps);
        setAction(after ? after.label : finishLabel, after ? next : advanceCeremony);
    };
    next();
}

function renderArenaOutro() {
    const stage = $('ceremony-stage-area');
    ladderOff();
    setScene('outro', { realm: 'violet' });
    const champions = (ceremonyData.studentQueue || []).filter((s) => s.rank === 1 && Number(s.score) > 0).map((s) => s.name);
    // Every medal of the night, gold first; ties share a medal and all of them are named.
    const medallists = (ceremonyData.studentQueue || [])
        .filter((s) => s.rank >= 1 && s.rank <= 3 && Number(s.score) > 0)
        .sort((a, b) => a.rank - b.rank)
        .map((s) => ({ name: s.name, rank: s.rank, metal: s.rank === 1 ? 'gold' : (s.rank === 2 ? 'silver' : 'bronze') }));
    stage.innerHTML = arenaOutroHtml({ className: ceremonyData.className, classLogo: ceremonyData.classLogo, monthName: ceremonyData.monthName, champions, medallists });
    addAscentRibbon(stage.querySelector('.cer-outro'));
    setHeading('Ceremony Complete', 'Until the next moon');
    triggerAICommentary('outro', {});
    ceremonyFx?.fireworks({ count: 6, spread: 3000 });
    ceremonyFx?.confetti({ count: 120, duration: 1600 });
    playCeremonySfx('gold');
    queueFamiliarParade();
}

function advanceCeremony() {
    const screen = screenEl();
    if (!screen || !ceremonyData.active) return;
    persistCeremonyPlayback();

    if (ceremonyData.mode === 'growth_festival') {
        advanceGrowthCeremony();
        return;
    }

    if (ceremonyData.phase === 'class_reveal') {
        const queue = ceremonyData.classQueue || [];
        if (!queue.length) {
            ceremonyData.phase = afterTeamQuestPhase();
            advanceCeremony();
            return;
        }
        if (screen.dataset.scene !== 'classes') {
            setScene('classes', { realm: 'ember' });
            ladderReset('class', ceremonyData.classPointer);
        }
        if (queue.length === 1) {
            revealRank(queue[0], 'class');
            setHeading(`League ${ceremonyData.league}`, 'Champion of the League');
            ceremonyData.phase = afterTeamQuestPhase();
            setAction(afterTeamQuestLabel(), advanceCeremony);
            return;
        }
        const pointer = ceremonyData.classPointer;
        const finals = finalsStart(queue);
        if (pointer >= finals) {
            ceremonyData.phase = 'class_showdown';
            ladderOff();
            setupDuel(queue[queue.length - 2], queue[queue.length - 1], 'class');
            setAction('Drumroll…', handleDuelReveal);
            return;
        }
        // Classes sharing a place step out together.
        const group = tiedGroup(queue, pointer, finals);
        const entry = group[0];
        revealRanks(group, 'class');
        ceremonyData.classPointer += group.length;
        const last = ceremonyData.classPointer >= queue.length;
        if (group.length > 1) {
            setHeading(`Team Quest · League ${ceremonyData.league}`, Number(entry.rank) === 1 ? 'Shared Champions!' : `Shared ${ordinalPlace(entry.rank)} Place`);
            triggerAICommentary('shared_rank', { names: joinNames(group.map((g) => g.name)), rank: entry.rank });
        } else {
            setHeading(`Team Quest · League ${ceremonyData.league}`, last && Number(entry.rank) === 1 ? 'Champion of the League' : 'The League Rises');
            triggerAICommentary('class_rank', { id: entry.id, name: entry.name, rank: entry.rank, score: entry.score, progress: formatPercent(entry.progress), rankUp: entry.rankUp ? rankForLevel(entry.rankUp).title : '' });
        }
        if (last) {
            ceremonyData.phase = afterTeamQuestPhase();
            setAction(afterTeamQuestLabel(), advanceCeremony);
        } else {
            setAction('Next', advanceCeremony);
        }
        return;
    }

    if (ceremonyData.phase === 'class_showdown_done') {
        ceremonyData.phase = afterTeamQuestPhase();
        advanceCeremony();
        return;
    }

    if (ceremonyData.phase === 'class_ascent') {
        ceremonyData.phase = hasMoments() ? 'class_moments' : 'transition';
        renderAscent(hasMoments() ? `The Chronicle of ${ceremonyData.monthName}` : "On to the Hero's Challenge");
        return;
    }

    if (ceremonyData.phase === 'class_moments') {
        ceremonyData.phase = 'transition';
        if (!hasMoments()) { advanceCeremony(); return; }
        renderMoments("On to the Hero's Challenge");
        return;
    }

    if (ceremonyData.phase === 'transition') {
        renderTransition();
        ceremonyData.phase = 'student_reveal';
        setAction("Begin Hero's Challenge", advanceCeremony);
        return;
    }

    if (ceremonyData.phase === 'student_reveal') {
        const queue = ceremonyData.studentQueue || [];
        if (!queue.length) {
            ceremonyData.phase = 'final_leaderboard';
            advanceCeremony();
            return;
        }
        if (screen.dataset.scene !== 'heroes') {
            setScene('heroes', { realm: 'violet' });
            ladderReset('student', ceremonyData.studentPointer);
            if (ceremonyData.music !== 'heroes_theme') {
                ceremonyData.music = 'heroes_theme';
                playCeremonyTrack('heroes_theme');
            }
        }
        if (queue.length === 1) {
            revealRank(queue[0], 'student');
            setHeading(ceremonyData.className, 'Class Hero');
            ceremonyData.phase = afterHeroesPhase();
            setAction(ceremonyData.phase === 'final_leaderboard' ? 'See Full Results' : afterHeroesLabel(), advanceCeremony);
            return;
        }
        const pointer = ceremonyData.studentPointer;
        const finals = finalsStart(queue);
        if (pointer >= finals) {
            ceremonyData.phase = 'student_showdown';
            ladderOff();
            setupDuel(queue[queue.length - 2], queue[queue.length - 1], 'student');
            setAction('Crown the Champion', handleDuelReveal);
            return;
        }
        // Heroes sharing a place are revealed at the same moment, never one after the other.
        const group = tiedGroup(queue, pointer, finals);
        const entry = group[0];
        revealRanks(group, 'student');
        ceremonyData.studentPointer += group.length;
        const last = ceremonyData.studentPointer >= queue.length;
        const nextAction = () => {
            if (last) {
                ceremonyData.phase = afterHeroesPhase();
                setAction(ceremonyData.phase === 'final_leaderboard' ? 'See Full Results' : afterHeroesLabel(), advanceCeremony);
            } else {
                setAction('Next', advanceCeremony);
            }
        };
        if (group.length > 1) {
            const rank = Number(entry.rank);
            setHeading(`Hero's Challenge · ${ceremonyData.className}`, rank === 1 ? 'Co-Prodigies of the Month' : (rank === 3 ? 'The Bronze Heroes' : `Sharing ${ordinalPlace(rank)} Place`));
            triggerAICommentary(rank === 1 ? 'tie' : 'shared_rank', { names: joinNames(group.map((g) => g.name)), rank });
            nextAction();
            return;
        }
        setHeading(`Hero's Challenge · ${ceremonyData.className}`, last && Number(entry.rank) === 1 ? 'Prodigy of the Month' : (entry.rank === 3 ? 'The Bronze Hero' : 'Heroes of the Month'));
        let tieReason = '';
        if (pointer > 0) {
            const prev = queue[pointer - 1];
            if (entry.score === prev.score && entry.rank < prev.rank) {
                if (entry.stats.count3 > prev.stats.count3) tieReason = 'tie_3star';
                else if (entry.stats.count2 > prev.stats.count2) tieReason = 'tie_2star';
                else if (entry.stats.academicAvg > prev.stats.academicAvg) tieReason = 'tie_academic';
                else if (entry.stats.uniqueReasons > prev.stats.uniqueReasons) tieReason = 'tie_variety';
            }
        }
        triggerAICommentary(last && Number(entry.rank) === 1 ? 'student_winner' : 'student_rank', { name: entry.name, rank: entry.rank, score: entry.score, tieReason });
        nextAction();
        return;
    }

    if (ceremonyData.phase === 'student_showdown_done') {
        ceremonyData.phase = afterHeroesPhase();
        advanceCeremony();
        return;
    }

    if (ceremonyData.phase === 'rising_star') {
        const next = hasHonours() ? 'honours' : 'final_leaderboard';
        ceremonyData.phase = next;
        if (!ceremonyData.risingStar) { advanceCeremony(); return; }
        setAction('Showing the Rising Star…', null, { disabled: true });
        renderRisingStar().finally(() => {
            if (ceremonyData.active && ceremonyData.phase === next) setAction(next === 'honours' ? 'Honours of the Month' : 'Show Final Standings', advanceCeremony);
        });
        return;
    }

    if (ceremonyData.phase === 'honours') {
        ceremonyData.phase = 'final_leaderboard';
        if (!hasHonours()) { advanceCeremony(); return; }
        renderHonours('Show Final Standings');
        return;
    }

    if (ceremonyData.phase === 'final_leaderboard') {
        renderStandings();
        ceremonyData.reachedFinale = true;
        if (hasGuildCrown()) {
            ceremonyData.phase = 'guild_crown';
            setAction(GUILD_CROWN_LABEL, advanceCeremony);
        } else {
            ceremonyData.phase = 'end';
            setAction('Finish Ceremony', advanceCeremony);
        }
        return;
    }

    if (ceremonyData.phase === 'guild_crown') {
        ceremonyData.phase = 'end';
        renderGuildCrown('Finish Ceremony');
        return;
    }

    if (ceremonyData.phase === 'end') {
        if (!ceremonyData.replay) saveCeremonyComplete();
        renderArenaOutro();
        setAction('Close', closeCeremony);
        ceremonyData.phase = 'closed';
    }
}

// ============================================================== GROWTH FESTIVAL

function gardenPerson(id, fallbackName = '') {
    const all = state.get('allStudents') || [];
    const found = all.find((s) => s.id === id) || (ceremonyData.growthStudents || []).find((s) => s.id === id);
    return { id, name: found?.name || fallbackName || 'Learner', avatar: found?.avatar || null };
}

function gardenLearners() {
    const cards = ceremonyData.growthSpotlights || [];
    const fromCards = cards.map((card) => gardenPerson(card.studentId, card.studentName));
    const seen = new Set(fromCards.map((p) => p.id));
    (ceremonyData.growthStudents || []).forEach((s) => {
        if (!seen.has(s.id)) {
            seen.add(s.id);
            fromCards.push(gardenPerson(s.id, s.name));
        }
    });
    return fromCards;
}

function plantSprig(person, { fast = false, from = null } = {}) {
    const row = document.getElementById('gdn-bed-row');
    if (!row || ceremonyData.gardenPlanted.has(person.id)) return;
    ceremonyData.gardenPlanted.add(person.id);
    row.insertAdjacentHTML('beforeend', gardenSprigHtml(person, row.children.length));
    row.style.setProperty('--n', String(row.children.length));
    const sprig = row.lastElementChild;
    if (fast || !from) {
        sprig.classList.add('is-planted');
        return;
    }
    sprig.classList.add('is-arriving');
    const a = from.getBoundingClientRect();
    const b = sprig.querySelector('.gdn-bloom')?.getBoundingClientRect();
    if (!b || typeof from.animate !== 'function') {
        sprig.classList.add('is-planted');
        return;
    }
    const flyer = from.cloneNode(true);
    flyer.classList.add('gdn-flyer');
    Object.assign(flyer.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', transformOrigin: '0 0', zIndex: '40', pointerEvents: 'none' });
    (screenEl() || document.body).appendChild(flyer);
    const s = b.width / a.width;
    const anim = flyer.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${(b.left - a.left) * 0.5}px, ${(b.top - a.top) * 0.35 - 80}px) scale(${(1 + s) / 2})`, opacity: 1, offset: 0.5 },
        { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${s})`, opacity: 0.9 }
    ], { duration: 900, easing: 'cubic-bezier(.3,.7,.3,1)' });
    anim.onfinish = () => {
        flyer.remove();
        sprig.classList.remove('is-arriving');
        sprig.classList.add('is-planted');
        const p = fxPoint(sprig.querySelector('.gdn-bloom'));
        ceremonyFx?.burst(p.x, p.y, { colors: ['#fde68a', '#f9a8d4', '#ffffff'], count: 22, speed: 120, size: 8, gravity: 40 });
    };
}

function openGardenGate() {
    const stage = $('ceremony-stage-area');
    const gate = stage.querySelector('.gdn-gate');
    setAction('Opening the gate…', null);
    const loading = loadCeremonyResults();
    playCeremonySfx('whoosh');
    gate?.classList.add('is-opening');
    ceremonyFx?.petals({ count: 36, duration: 1600 });
    let ready = false;
    let opened = false;
    const go = () => {
        if (ready && opened && ceremonyData.active) advanceCeremony();
    };
    loading.then((ok) => {
        if (!ok) {
            showLoadError();
            return;
        }
        ready = true;
        go();
    });
    runTimeline([{ at: 1500, run: () => { opened = true; } }], go);
}

function renderGardenLeague() {
    const stage = $('ceremony-stage-area');
    setScene('league', { realm: 'day' });
    const garden = ceremonyData.growthGardenClasses || [];
    const pathfinder = garden.find((item) => item.id === ceremonyData.growthPathfinderId);
    const ordered = [...garden.filter((item) => item.id !== ceremonyData.growthPathfinderId), ...(pathfinder ? [pathfinder] : [])];
    stage.innerHTML = gardenLeagueHtml(ordered, { pathfinderId: ceremonyData.growthPathfinderId, myClassId: ceremonyData.classId, soloClassName: ceremonyData.className });
    setHeading('Our League Garden', 'Every class grows in its own way');
    setHerald('Look how our league garden is blossoming together!');
    const planters = [...stage.querySelectorAll('.gdn-planter')];
    const steps = planters.map((planter, i) => ({
        at: 250 + i * 520 + (planter.classList.contains('gdn-planter--pathfinder') ? 500 : 0),
        run: (fast) => {
            planter.classList.add('is-grown');
            if (fast) return;
            playCeremonySfx(planter.classList.contains('gdn-planter--pathfinder') ? 'pop' : 'sprout');
            const p = fxPoint(planter.querySelector('.gdn-bloom'));
            ceremonyFx?.burst(p.x, p.y, { colors: planter.classList.contains('gdn-planter--pathfinder') ? ['#fde68a', '#fbbf24', '#fff'] : ['#f9a8d4', '#bbf7d0', '#fff'], count: 30, speed: 160, gravity: 60 });
        }
    }));
    runTimeline(steps);
}

function renderGardenRain() {
    const stage = $('ceremony-stage-area');
    setScene('rain', { realm: 'day' });
    stage.innerHTML = gardenTransitionHtml();
    setHeading('', '');
    setHerald('Every little step, warm smile and kind helping hand made our classroom blossom!');
    playCeremonySfx('chime');
    ceremonyFx?.petals({ count: 50, duration: 3000 });
}

function renderGardenParade(index) {
    const stage = $('ceremony-stage-area');
    const queue = ceremonyData.growthSpotlights || [];
    const card = queue[index];
    setScene('parade', { realm: 'day' });
    // Children shown before this card are already in the bed (resume or back-navigation).
    queue.slice(0, index).forEach((c) => plantSprig(gardenPerson(c.studentId, c.studentName), { fast: true }));
    const person = gardenPerson(card.studentId, card.studentName);
    stage.innerHTML = gardenParadeHtml(card, { index, total: queue.length, person });
    setHeading('Parade of Blooms', 'A special part of our garden');
    setHerald(`Let's celebrate ${person.name}!`);
    const parade = stage.querySelector('.gdn-parade');
    const head = parade.querySelector('.gdn-grow__head .gdn-bloom');
    const already = ceremonyData.gardenPlanted.has(person.id);
    stage.querySelector('[data-growth-nav="prev"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        cancelTimeline();
        if (index > 0) {
            renderGardenParade(index - 1);
            ceremonyData.growthPointer = index;
            setParadeAction(index - 1);
        }
    });
    stage.querySelector('[data-growth-nav="next"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (index + 1 >= queue.length) return;
        finishTimeline();
        cancelTimeline();
        ceremonyData.growthPointer = index + 1;
        advanceGrowthCeremony();
    });
    runTimeline([
        { at: 60, run: (fast) => { parade.classList.add('is-seeded'); if (!fast) playCeremonySfx('seed'); } },
        { at: 650, run: (fast) => { parade.classList.add('is-sprouting'); if (!fast) playCeremonySfx('sprout'); } },
        { at: 1350, run: () => { parade.classList.add('is-budding'); } },
        { at: 2350, run: (fast) => {
            parade.classList.add('is-bloomed');
            head?.classList.add('is-open');
            if (!fast) {
                playCeremonySfx('pop');
                const p = fxPoint(head);
                ceremonyFx?.burst(p.x, p.y, { colors: ['#fde68a', '#f9a8d4', '#c4b5fd', '#ffffff'], count: 60, speed: 240, gravity: 70 });
                ceremonyFx?.petals({ count: 16, duration: 800 });
            }
        } },
        { at: 2700, run: () => { parade.classList.add('is-told'); } },
        { at: 3500, run: (fast) => { if (!already) plantSprig(person, { fast, from: head }); } }
    ]);
}

function setParadeAction(index) {
    const total = (ceremonyData.growthSpotlights || []).length;
    setAction(index + 1 >= total ? 'Reveal Our Golden Bloom' : 'Next Bloom', advanceCeremony);
}

function renderGardenFinale() {
    const stage = $('ceremony-stage-area');
    setScene('finale', { realm: 'dusk' });
    gardenLearners().forEach((person) => plantSprig(person, { fast: true }));
    const allStudents = state.get('allStudents') || [];
    const winners = (ceremonyData.growthWinners || []).map((w) => {
        const s = allStudents.find((x) => x.id === w.id) || w;
        return { id: s.id, name: s.name || w.name, avatar: s.avatar || null };
    });
    stage.innerHTML = gardenFinaleHtml(winners, { classLogo: ceremonyData.classLogo, className: ceremonyData.className });
    setHeading('The Golden Bloom', 'Who is shining brightest?');
    setHerald('Shh… the biggest bud in the garden is waking up!');
    const finale = stage.querySelector('.gdn-finale');
    stopCeremonyMusic({ fade: 1 });
    playCeremonyTrack('golden_bloom');
    const bed = document.querySelector('.gdn-bed');
    runTimeline([
        { at: 80, run: () => finale.classList.add('is-growing') },
        { at: 900, run: (fast) => { if (!fast) playCeremonySfx('chime'); } },
        { at: 1700, run: (fast) => { finale.classList.add('is-glowing'); if (!fast) playCeremonySfx('chime'); } },
        { at: 2600, run: (fast) => { if (!fast) playCeremonySfx('sprout'); } },
        { at: 3300, run: (fast) => {
            finale.classList.add('is-open');
            finale.querySelectorAll('.gdn-bloom').forEach((b) => b.classList.add('is-open'));
            if (winners.length) {
                setHeading(winners.length > 1 ? 'Co-Prodigies' : 'Prodigy of the Month', winners.length > 1 ? 'Our Golden Blooms' : 'Our Golden Bloom');
                setHerald(winners.length > 1 ? 'Two golden blooms are shining in our garden!' : `${winners[0].name} is our Golden Bloom!`);
            } else {
                setHeading('Whole Class Garden', 'Everyone helped our garden grow');
                setHerald('Everyone helped our class garden grow and blossom together!');
            }
            if (!fast) {
                playCeremonySfx('pop');
                playCeremonySfx('gold');
                finale.querySelectorAll('.gdn-golden .gdn-bloom').forEach((b) => {
                    const p = fxPoint(b);
                    ceremonyFx?.burst(p.x, p.y, { colors: ['#fde047', '#facc15', '#ffffff', '#f9a8d4'], count: 120, speed: 320, ring: true, gravity: 60 });
                });
                ceremonyFx?.confetti({ count: 120, colors: ['#fde68a', '#f9a8d4', '#bbf7d0', '#c4b5fd', '#a5f3fc'], duration: 1500 });
                ceremonyFx?.petals({ count: 40, duration: 2500 });
            }
            replay(bed, 'is-cheering');
        } }
    ]);
}

function renderGardenEnd() {
    const stage = $('ceremony-stage-area');
    setScene('end', { realm: 'dusk' });
    stage.innerHTML = gardenEndHtml({ className: ceremonyData.className });
    addAscentRibbon(stage.querySelector('.gdn-end'));
    setHeading('Ceremony Complete', 'Sleep well, little garden');
    setHerald('Our classroom garden will keep blooming bright all year long!');
    ceremonyFx?.stars({ count: 36, colors: ['#fef9c3', '#fde68a', '#fbcfe8'], duration: 4000 });
    playCeremonySfx('chime');
    queueFamiliarParade();
}

/** After the final scene, every hatched familiar of the class walks across the screen once. */
function queueFamiliarParade() {
    if (ceremonyData.paradeQueued) return;
    ceremonyData.paradeQueued = true;
    const own = ceremonyData;
    const classId = ceremonyData.classId;
    setTimeout(() => {
        if (ceremonyData !== own || !ceremonyData.active || ceremonyData.classId !== classId) return;
        import('./familiarParade.js')
            .then((m) => {
                if (ceremonyData !== own || !own.active) return;
                const screen = screenEl();
                if (!m.startFamiliarParade(classId, { host: screen || document.body, muted: isCeremonyAudioMuted() }) || !screen) return;
                // The companions walk along the bottom: the outro steps up and the herald rests.
                screen.dataset.parade = 'on';
                const watch = setInterval(() => {
                    if (!screen.querySelector('.fam-parade') || !ceremonyData.active) {
                        clearInterval(watch);
                        delete screen.dataset.parade;
                    }
                }, 800);
            })
            .catch((e) => console.warn('Familiar Parade could not start:', e));
    }, 2600);
}

function advanceGrowthCeremony() {
    if (ceremonyData.phase === 'growth_garden') {
        renderGardenLeague();
        setAction('Explore Our Blooms', advanceCeremony);
        ceremonyData.phase = 'growth_transition';
        return;
    }
    if (ceremonyData.phase === 'growth_transition') {
        renderGardenRain();
        setAction('Begin the Bloom Parade', advanceCeremony);
        ceremonyData.phase = 'growth_parade';
        return;
    }
    if (ceremonyData.phase === 'growth_parade') {
        const queue = ceremonyData.growthSpotlights || [];
        const index = ceremonyData.growthPointer || 0;
        if (index >= queue.length) {
            ceremonyData.phase = 'growth_final';
            advanceGrowthCeremony();
            return;
        }
        renderGardenParade(index);
        ceremonyData.growthPointer = index + 1;
        setParadeAction(index);
        return;
    }
    if (ceremonyData.phase === 'growth_final') {
        renderGardenFinale();
        ceremonyData.reachedFinale = true;
        if (ceremonyData.ascent) {
            setAction(ceremonyData.ascent.crossed ? 'Our Garden Grows' : 'Our Next Adventure', advanceCeremony);
            ceremonyData.phase = 'growth_ascent';
        } else if (hasMoments()) {
            setAction(`Our ${ceremonyData.monthName} Story`, advanceCeremony);
            ceremonyData.phase = 'growth_moments';
        } else {
            setAction(gardenFinishLabel(), advanceCeremony);
            ceremonyData.phase = 'growth_end';
        }
        return;
    }
    if (ceremonyData.phase === 'growth_ascent') {
        ceremonyData.phase = hasMoments() ? 'growth_moments' : 'growth_end';
        renderAscent(hasMoments() ? `Our ${ceremonyData.monthName} Story` : gardenFinishLabel());
        return;
    }
    if (ceremonyData.phase === 'growth_moments') {
        ceremonyData.phase = 'growth_end';
        if (!hasMoments()) { advanceGrowthCeremony(); return; }
        renderMoments(gardenFinishLabel());
        return;
    }
    if (ceremonyData.phase === 'growth_end') {
        if (hasGuildCrown() && !ceremonyData.guildCrownShown) {
            renderGuildCrown('Finish Ceremony');
            return;
        }
        if (!ceremonyData.replay) saveCeremonyComplete();
        renderGardenEnd();
        setAction('Close', closeCeremony);
        ceremonyData.phase = 'end';
    }
}

// ============================================================== SAVE

/**
 * Marks the class's ceremony as watched, then closes its snapshot.
 * The class mark comes first and on its own: it is what the Home badge reads, and a
 * snapshot write that fails (an old rules file, a draft that never got its lock) must
 * never leave the badge lit. Safe to call more than once per ceremony.
 */
async function saveCeremonyComplete() {
    if (ceremonyData.savedComplete) return;
    ceremonyData.savedComplete = true;
    const classId = ceremonyData.classId;
    const monthKey = ceremonyData.monthKey;
    if (!classId || !monthKey) return;
    const snapshotId = `${classId}__${monthKey}`;
    const watchedAt = new Date();

    // 1. The class remembers it watched this month's ceremony (and when, for the greyed badge).
    const c = (state.get('allSchoolClasses') || []).find(x => x.id === classId);
    if (c) {
        if (!c.ceremonyHistory) c.ceremonyHistory = {};
        c.ceremonyHistory[monthKey] = { ...(c.ceremonyHistory[monthKey] || {}), complete: true, watchedAt };
    }
    // The crowned Rising Star wears the badge from now on (clouds, Hero's Challenge, Hero stats).
    if (ceremonyData.mode !== 'growth_festival') noteRisingStarCrowned(classId, monthKey, ceremonyData.risingStar || null);
    updateCeremonyStatus();
    try {
        await updateDoc(doc(db, `${PUBLIC_DATA_PATH}/classes`, classId), {
            [`ceremonyHistory.${monthKey}.complete`]: true,
            [`ceremonyHistory.${monthKey}.watchedAt`]: watchedAt,
            [`ceremonyHistory.${monthKey}.snapshotId`]: snapshotId,
            [`ceremonyHistory.${monthKey}.mode`]: ceremonyData.mode || 'classic_arena',
            [`ceremonyHistory.${monthKey}.snapshotVersion`]: 1
        });
    } catch (e) {
        ceremonyData.savedComplete = false;
        console.error('Ceremony watched mark failed', e);
        showToast('The ceremony could not be marked as watched. Check the connection, then close it again.', 'error');
        return;
    }

    // 2. The snapshot is closed: only its status changes once it exists, so the results stay as shown.
    try {
        const snapshotRef = doc(db, `${PUBLIC_DATA_PATH}/ceremony_snapshots`, snapshotId);
        const playback = { phase: ceremonyData.phase, index: 0, updatedAt: watchedAt };
        const existingSnapshot = await getDoc(snapshotRef);
        if (existingSnapshot.exists()) {
            await updateDoc(snapshotRef, { status: 'completed', playback, completedAt: watchedAt, completedBy: state.get('currentUserId') });
        } else {
            await setDoc(snapshotRef, stripUndefinedDeep({
                schemaVersion: 1,
                schoolYearKey: state.getActiveSchoolYearKey(),
                classId,
                className: c?.name || '',
                questLeague: ceremonyData.league,
                monthKey,
                mode: ceremonyData.mode || 'classic_arena',
                status: 'completed',
                classResults: ceremonyData.classQueue || [],
                studentResultsPrivate: ceremonyData.studentQueue || [],
                classWinner: ceremonyData.classQueue?.[ceremonyData.classQueue.length - 1] || null,
                prodigyWinners: ceremonyData.mode === 'growth_festival' ? (ceremonyData.growthWinners || []) : (ceremonyData.studentQueue?.filter((item) => item.rank === 1) || []),
                publicSequence: ceremonyData.mode === 'growth_festival' ? { parade: ceremonyData.growthSpotlights || [] } : { classes: ceremonyData.classQueue || [], students: ceremonyData.studentQueue || [], risingStar: ceremonyData.risingStar || null },
                spotlights: ceremonyData.growthSpotlights || [],
                sourceGeneratedAt: watchedAt,
                snapshotVersion: 1,
                playback,
                completedAt: watchedAt,
                completedBy: state.get('currentUserId')
            }));
        }
    } catch (e) { console.warn('Ceremony snapshot could not be closed (the class is still marked watched).', e); }
}

// --- AI COMMENTARY ---
let aiDebounce = null;

let heraldToken = 0;

/** A late herald line from the last scene must not cover this one's own words. */
function silenceAICommentary() {
    if (aiDebounce) clearTimeout(aiDebounce);
    aiDebounce = null;
    heraldToken += 1;
}

async function triggerAICommentary(phase, data) {
    if (aiDebounce) clearTimeout(aiDebounce);
    const token = ++heraldToken;

    aiDebounce = setTimeout(async () => {

        // 1. Determine Tone based on League (Age Group)
        const league = ceremonyData.league || 'A'; // Default to A if missing
        let toneInstruction = "";
        
        if (utils.isYoungLearnerLeague(league)) {
            // Young learners (5-9): simple, high energy, magical
            toneInstruction = "Speak like an exciting game show host for young kids. Use simple words. Be very enthusiastic and magical.";
        } else {
            // Older Kids/Teens (10+): Serious, professional, 'Esports' style
            toneInstruction = "Speak like a professional Esports commentator. Use sophisticated, punchy, dramatic language. Be serious but hype. Use words like 'dominance', 'precision', 'legendary status'.";
        }

        let systemPrompt = `You are the 'Grand Quest Master'. ${toneInstruction} Your commentary must be short (max 12 words). Do not use markdown.`;
        let userPrompt = "";

        if (phase === 'intro') userPrompt = `Hyping up the start of the ${data.month} Ceremony.`;
        else if (phase === 'class_rank') {
            const isMyClass = data.id === state.get('globalSelectedClassId');
            if (isMyClass) {
                userPrompt = `The class watching this is '${data.name}'. They just got Rank #${data.rank}. Talk directly to them ("You"). Congratulate or encourage them on their result!`;
            } else {
                userPrompt = `Class '${data.name}' got Rank #${data.rank}. Hype them up!`;
            }
            if (data.rankUp) userPrompt += ` They also stepped through the Crystal Portal this month and rose to the quest rank '${data.rankUp}'. Mention it.`;
        }
        else if (phase === 'class_winner') {
            const isMyClass = data.id === state.get('globalSelectedClassId');
            if (isMyClass) {
                userPrompt = `The class watching this ('${data.name}') WON! Tell them "YOU DID IT!" Go wild!`;
            } else {
                userPrompt = `Class '${data.name}' WON the whole thing! Go wild!`;
            }
        }
        else if (phase === 'transition') userPrompt = "Transitioning to the student hero reveal. Ask who is the best.";
        else if (phase === 'student_rank') {
            if (data.tieReason === 'tie_3star') userPrompt = `Hype ${data.name} for having tons of 3-Star badges!`;
            else if (data.tieReason === 'tie_2star') userPrompt = `Hype ${data.name} for consistent 2-Star plays!`;
            else if (data.tieReason === 'tie_academic') userPrompt = `Hype ${data.name} for their brain power on tests!`;
            else if (data.tieReason === 'tie_variety') userPrompt = `Hype ${data.name} for being a jack-of-all-trades!`;
            else userPrompt = `Shout out ${data.name} for hitting Rank #${data.rank}.`;
        }
        else if (phase === 'student_winner') userPrompt = `Announce ${data.name} is the Prodigy of the Month!`;
        else if (phase === 'rising_star') userPrompt = `Celebrate ${data.name} as this month's Rising Star: the hero who grew the most compared with their own last month. Warm and proud, not competitive.`;
        else if (phase === 'outro') userPrompt = "Sign off with energy. See you next month.";
        else if (phase === 'showdown_build') userPrompt = `It's down to ${data.name1} vs ${data.name2}. The tension is maximum! Build extreme suspense but DO NOT announce the winner yet.`;
        else if (phase === 'shared_rank') userPrompt = `${data.names} share Rank #${data.rank} with exactly equal results! Celebrate them together, as one team.`;
        else if (phase === 'tie') userPrompt = `UNBELIEVABLE! It's a tie between ${data.names}! Two Co-Prodigies!`;

        const genericByPhase = {
            intro: `Welcome to the ${data.month} Ceremony!`,
            class_rank: data.rankUp ? `Rank #${data.rank}: ${data.name}, now ${data.rankUp}!` : `Rank #${data.rank} — ${data.name}!`,
            class_winner: `${data.name} wins! You did it!`,
            transition: 'Who will be our Prodigy?',
            student_rank: `Shout out to ${data.name}!`,
            student_winner: `${data.name} is our Prodigy of the Month!`,
            rising_star: `${data.name} climbed higher than ever. Our Rising Star!`,
            outro: 'See you next month!',
            showdown_build: `${data.name1} vs ${data.name2} — the final showdown!`,
            tie: `Two crowns! ${data.names || 'Our Co-Prodigies'} share the glory!`,
            shared_rank: `Side by side at #${data.rank}: ${data.names}!`
        };
        const genericMessage = genericByPhase[phase] || 'Congratulations to our heroes!';

        try {
            if (canUseFeature('eliteAI')) {
                const commentary = await callGeminiApi(systemPrompt, userPrompt);
                if (ceremonyData.active && token === heraldToken) setHerald(String(commentary || genericMessage).trim());
            } else {
                setHerald(genericMessage);
            }
        } catch (e) {
            console.error('AI Error', e);
            if (ceremonyData.active && token === heraldToken) setHerald(genericMessage);
        }
    }, 250); 
}
