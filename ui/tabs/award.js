// /ui/tabs/award.js
import '../../styles/award_charms.css';
import '../../styles/award_stars.css';
import '../../styles/award_board.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { getGuildById, getGuildEmblemUrl } from '../../features/guilds.js';
import { renderFamiliarSprite } from '../../features/familiars.js';
import { resolveDailyModifier, MODIFIER_TYPES } from '../../features/specialQuestEngine.js';
import { classLogoHtml } from '../classLogoRender.js';
import {
    AWARD_CLOUD_KEYS,
    AWARD_CLOUD_HUES,
    buildAwardAttendanceHtml,
    buildAwardBoonButtonHtml,
    buildAwardCloudSvg,
    buildAwardCloudCardHtml,
    buildAwardFinaleHtml,
    buildAwardHonoursHtml,
    buildAwardSkySummaryHtml,
    buildAwardVirtuesHtml,
    formatAwardStars,
    resolveAwardAttendanceMode,
    resolveAwardRollStatus
} from '../../features/awardCloudCard.mjs';
import { getHeroTitle, HERO_SKILL_TREE } from '../../features/heroSkillTree.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { getClassDataById, getTeacherBoonForMonth } from '../../features/boons.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import {
    getAwardLogMonthlyStarCredit,
    isBonusOnlyAwardLog,
    mergeMonthlyStarsFromArchivedHistoryAndAwardLogs,
    shouldShowInStarAwardLog,
    sumMonthlyStarCreditsByStudentFromAwardLogs
} from '../../features/awardLogReasonMeta.js';
import { buildHeroTieStats, pickProdigyWinners, rankHeroes } from '../../features/heroRanking.js';
import { withPendingAwards } from '../../features/awardPending.mjs';
import { withLiveMonthlyStars } from '../../features/monthlyStarsCore.mjs';
import { withPendingAttendance } from '../../features/attendancePending.mjs';
import { describeLessonChange } from '../../features/lessonChangesCore.mjs';
import { lessonChipHtml } from '../lessonChangeMarks.js';
import { isMonthFinaleLesson, monthFinaleContextFrom } from '../../features/monthFinale.js';
import { justBecameWhole } from '../../features/awardFxPlan.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { morphChildNodes } from '../../utils/domMorph.mjs';
import { playClassShines, prepareAwardFx } from '../awardFx.js';
import { playAttendanceTurn, readCloudPalette } from '../awardAttendanceFx.js';
import { bindAwardPresses } from '../awardPress.js';
import { charmHtml } from '../awardCharms.mjs';
import { bindAwardCloudPass } from '../awardCloudPass.js';
import { blowAwardCloudsAway, blowAwardCloudsIn } from '../awardWind.js';
import { whenCloudOpens } from '../tabCloud.js';
import { renderAwardPhoneStage, syncAwardPhoneStage } from '../awardPhoneStage.js';
import { buildAwardMonthTipHtml, buildAwardTodayTipHtml, buildAwardTotalTipHtml } from '../../features/awardStarTips.mjs';
import { bindAwardRollTips, hideAwardRollTip, refreshAwardRollTip, registerAwardTipBuilder } from '../awardRollTip.js';
import { classHeroBoonEligibility } from '../../features/heroMonthStandings.js';
import { ceremonyCrownedClass, getRisingStar, peekRisingStar } from '../../features/risingStars.js';

// --- REIGNING PRODIGY CACHE (previous month, with tie-breaker) ---
let _awardProdigyCacheKey = null;
let _awardProdigyCache = {}; // classId -> Set<studentId>
let awardVisualSessionId = 0;
let awardVisualClassId = null;
const awardVisualCache = new Map();
const awardStudentOrderCache = new Map();
// What each cloud was last drawn from (studentId -> card HTML without the live numbers),
// so a redraw only touches the clouds whose content actually changed.
const awardCardSignatures = new Map();
let awardSkySummaryHtml = null;
let awardSkySummaryClassId = null;

async function getReigningProdigyForClass(classId) {
    const now = new Date();
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const cacheKey = `${prevMonth.getFullYear()}-${prevMonth.getMonth()}`;

    // Re-use cached data if already fetched this session/month
    if (_awardProdigyCacheKey !== cacheKey) {
        try {
            const { fetchLogsForMonth } = await import('../../db/queries.js');
            const { fetchMonthlyHistory } = await import('../../state.js');
            const monthKey = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}`;
            const logs = await fetchLogsForMonth(prevMonth.getFullYear(), prevMonth.getMonth() + 1);
            const archived = await fetchMonthlyHistory(monthKey).catch(() => ({}));
            const allScores = state.get('allWrittenScores') || [];
            const vm = prevMonth.getMonth();
            const vy = prevMonth.getFullYear();

            const logsByClass = {};
            logs.forEach(l => {
                if (!l.classId) return;
                if (!logsByClass[l.classId]) logsByClass[l.classId] = [];
                logsByClass[l.classId].push(l);
            });

            const result = {};
            Object.entries(logsByClass).forEach(([cId, classLogs]) => {
                const students = state.get('allStudents').filter(s => s.classId === cId);
                const fromLogsTotals = sumMonthlyStarCreditsByStudentFromAwardLogs(classLogs);
                const mergedTotals = mergeMonthlyStarsFromArchivedHistoryAndAwardLogs(fromLogsTotals, archived || {});

                // Same rules as the Ceremony and the Hall of Prodigies (features/heroRanking.js).
                const ranked = rankHeroes(students.map(s => {
                    const sScores = allScores.filter(sc => {
                        const d = utils.parseFlexibleDate(sc.date);
                        return sc.studentId === s.id && d && d.getMonth() === vm && d.getFullYear() === vy;
                    });
                    return {
                        id: s.id,
                        name: s.name,
                        stars: Number(mergedTotals[s.id]) || 0,
                        stats: buildHeroTieStats(classLogs.filter(l => l.studentId === s.id), sScores, getNormalizedPercentForScore)
                    };
                }));
                const winners = pickProdigyWinners(ranked);
                if (!winners.length) return;
                result[cId] = new Set(winners.map(s => s.id));
            });

            _awardProdigyCacheKey = cacheKey;
            _awardProdigyCache = result;
        } catch (e) {
            console.warn('Award tab: could not load reigning prodigies:', e);
        }
    }

    // Hidden until this class has watched last month's Ceremony (no spoilers).
    if (!ceremonyCrownedClass(classId)) return new Set();
    return _awardProdigyCache[classId] || new Set();
}

/** The month the reigning Prodigy of the Month won ("August"). */
function getProdigyMonthName() {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return prev.toLocaleString('en-US', { month: 'long' });
}

/** The prodigies we already know this session, without waiting on the network. */
function getCachedProdigySet(classId) {
    const now = new Date();
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const cacheKey = `${prevMonth.getFullYear()}-${prevMonth.getMonth()}`;
    if (!ceremonyCrownedClass(classId)) return new Set();
    return _awardProdigyCacheKey === cacheKey ? (_awardProdigyCache[classId] || new Set()) : null;
}

export function resetAwardCardVisualSession() {
    awardVisualSessionId += 1;
    awardVisualClassId = null;
    awardVisualCache.clear();
}

function ensureAwardVisualSession(classId) {
    if (awardVisualClassId === classId) return;
    awardVisualSessionId += 1;
    awardVisualClassId = classId || null;
    awardVisualCache.clear();
}

/** Each hero keeps one cloud shape and float phase for the whole visit. */
function getAwardCardVisualState(classId, studentId) {
    ensureAwardVisualSession(classId);
    const cacheKey = `${classId}:${studentId}`;
    if (awardVisualCache.has(cacheKey)) return awardVisualCache.get(cacheKey);

    const hash = utils.simpleHashCode(`${awardVisualSessionId}:${cacheKey}`);
    // Heroes are first seen in seating order, so stepping through the families by 3
    // keeps every neighbour (beside and below) a different kind of cloud.
    const n = awardVisualCache.size + awardVisualSessionId;
    const visualState = {
        cloud: AWARD_CLOUD_KEYS[(n * 3) % AWARD_CLOUD_KEYS.length],
        hue: AWARD_CLOUD_HUES[(n * 2) % AWARD_CLOUD_HUES.length],
        floatDelay: hash % 6000
    };
    awardVisualCache.set(cacheKey, visualState);
    return visualState;
}

function cacheAwardStudentOrder(classId, students) {
    if (!classId) return;
    awardStudentOrderCache.set(classId, students.map((student) => student.id));
}

function sortStudentsByAwardOrder(classId, students) {
    const cachedOrder = awardStudentOrderCache.get(classId);
    if (!cachedOrder?.length) {
        cacheAwardStudentOrder(classId, students);
        return students;
    }

    const orderIndex = new Map(cachedOrder.map((studentId, index) => [studentId, index]));
    return [...students].sort((a, b) => {
        const aIndex = orderIndex.has(a.id) ? orderIndex.get(a.id) : Number.MAX_SAFE_INTEGER;
        const bIndex = orderIndex.has(b.id) ? orderIndex.get(b.id) : Number.MAX_SAFE_INTEGER;
        if (aIndex !== bIndex) return aIndex - bIndex;
        return a.name.localeCompare(b.name);
    });
}

function renderTeacherBoonLaunchState(selectedClassId) {
    const launchBtn = document.getElementById('open-teacher-boon-btn');
    if (!launchBtn) return;

    const classData = selectedClassId ? getClassDataById(selectedClassId) : null;
    const inWindow = Boolean(selectedClassId) && utils.isTeacherBoonWindow();
    if (!inWindow) {
        launchBtn.classList.add('hidden');
        return;
    }

    const existingBoon = classData ? getTeacherBoonForMonth(classData, utils.getLocalMonthKey()) : null;

    // Hide completely once the boon has been bestowed this month
    if (existingBoon) {
        launchBtn.classList.add('hidden');
        return;
    }

    launchBtn.classList.remove('hidden');
}

/** Today's Special Quest modifier for a class (2x Star Day or a virtue Bonus Day), if any. */
function getAwardDayModifier(classId) {
    const today = utils.getTodayDateString();
    const events = (state.get('allQuestEvents') || []).filter((event) =>
        utils.datesMatch(event.dateKey || event.date, today) &&
        (!event.classId || event.classId === classId)
    );
    const modifier = resolveDailyModifier(events);
    if (!modifier) return null;
    if (modifier.type === MODIFIER_TYPES.DOUBLE_STAR_DAY) return { type: 'double' };
    const reason = modifier.event?.details?.reason;
    return reason ? { type: 'reason', reason } : null;
}

/**
 * Class-wide facts every cloud needs, gathered once per render: scores, attendance,
 * boon eligibility, today's stars, the day's modifier.
 */
function buildAwardClassContext(classId, studentsInClass) {
    const allSchoolClasses = state.get('allSchoolClasses');
    const allScheduleOverrides = state.get('allScheduleOverrides');
    const schoolHolidayRanges = state.get('schoolHolidayRanges');
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const previousLessonDate = utils.getPreviousLessonDate(classId, allSchoolClasses, allScheduleOverrides, schoolHolidayRanges, classEndDates);
    const today = utils.getTodayDateString();
    const classHasLessonToday = utils.doesClassMeetOnDate(classId, today, allSchoolClasses, allScheduleOverrides, schoolHolidayRanges, classEndDates);
    const schoolClass = (allSchoolClasses || []).find((c) => c.id === classId);
    // The class's last lesson of the month: month stars stay sealed, like the
    // Hero's Challenge standings, so the Ceremony next lesson keeps its surprise.
    const monthSealed = isMonthFinaleLesson(classId, monthFinaleContextFrom((key) => state.get(key)));

    // A new month's counter still holds last month's stars until its first award rolls it
    // over (and files them in monthly_history), so the tab reads a stale counter as 0 for
    // this month. Display copies only: nothing here writes these back.
    const monthStart = utils.getStartOfMonthString();
    const scoreMap = new Map();
    for (const sc of state.get('allStudentScores') || []) scoreMap.set(sc.id, withLiveMonthlyStars(sc, monthStart));
    // When a hero's year total is just this month's stars (the first month of
    // stars, or a newcomer), the Total chip would give the month away, so the
    // whole class's Total chips are sealed too.
    const totalSealed = monthSealed && studentsInClass.some((s) => {
        const sc = scoreMap.get(s.id) || {};
        const month = Number(sc.monthlyStars) || 0;
        return month > 0 && (Number(sc.totalStars) || 0) - month < 0.5;
    });

    const classBoonsToday = (state.get('allAwardLogs') || []).filter((l) =>
        l.classId === classId && l.date === today && l.reason === 'peer_boon'
    ).length;
    const dailyLimitReached = classBoonsToday >= 4;

    const absentTodaySet = new Set();
    const absentPrevSet = new Set();
    // Marks still saving count already, so a tap turns the cloud at once.
    for (const r of withPendingAttendance(state.get('allAttendanceRecords') || [])) {
        if (r.date === today) absentTodaySet.add(r.studentId);
        if (previousLessonDate && r.date === previousLessonDate) absentPrevSet.add(r.studentId);
    }

    return {
        classId,
        today,
        classHasLessonToday,
        monthSealed,
        totalSealed,
        scheduleDays: schoolClass?.scheduleDays || [],
        scoreMap,
        // Hero's Boon: the bottom three places on the Hero's Challenge board, or
        // level on stars with a classmate. Worked out only when a cloud asks.
        get boonEligibleIds() {
            const ids = classHeroBoonEligibility(classId).eligibleIds;
            Object.defineProperty(this, 'boonEligibleIds', { value: ids });
            return ids;
        },
        dailyLimitReached,
        absentTodaySet,
        absentPrevSet,
        previousLessonDate,
        todaysStars: getEffectiveTodaysStars(),
        reigningHero: state.get('reigningHero'),
        prodigySet: getCachedProdigySet(classId) || new Set(),
        prodigyMonth: getProdigyMonthName(),
        risingStar: peekRisingStar(classId) || null,
        heroProgressionEnabled: canUseFeature('heroProgression'),
        familiarsEnabled: canUseFeature('familiars'),
        modifier: getAwardDayModifier(classId)
    };
}

function isBoonEligible(ctx, studentId) {
    if (ctx.dailyLimitReached) return false;
    return ctx.boonEligibleIds.has(studentId);
}

function getHeroClassView(student, scoreData, ctx) {
    if (!ctx.heroProgressionEnabled || !student.heroClass) return null;
    const heroLevel = scoreData.heroLevel || 0;
    const tree = HERO_SKILL_TREE[student.heroClass];
    return {
        title: heroLevel > 0 ? getHeroTitle(student.heroClass, heroLevel) : student.heroClass,
        icon: HERO_CLASSES[student.heroClass]?.icon || '',
        aura: tree?.auraColor || '#7c3aed'
    };
}

function getGuildView(student) {
    if (!student.guildId) return null;
    const guild = getGuildById(student.guildId);
    if (!guild) return null;
    return { name: guild.name, emblemUrl: getGuildEmblemUrl(student.guildId), color: guild.primary };
}

function getOccasion(student, ctx) {
    if (utils.isSpecialOccasion(student.birthday, ctx.scheduleDays)) return 'birthday';
    if (utils.isSpecialOccasion(student.nameday, ctx.scheduleDays)) return 'nameday';
    return null;
}

/** Today's stars and attendance for one hero: the clouds and the star roll read the same answer. */
function getStudentDayState(student, ctx) {
    const todayEntry = ctx.todaysStars[student.id];
    const starsToday = Number(todayEntry?.stars) || 0;
    const reasonToday = todayEntry?.reason || null;
    const isMarkedAbsentToday = ctx.absentTodaySet.has(student.id);
    const wasAbsentLastTime = ctx.absentPrevSet.has(student.id);
    const isPresentToday = starsToday > 0 || reasonToday === 'marked_present' || reasonToday === 'welcome_back';
    const isVisuallyAbsent = isMarkedAbsentToday || (wasAbsentLastTime && !isPresentToday);
    const locked = starsToday > 0 && reasonToday !== 'welcome_back';
    const attendanceMode = resolveAwardAttendanceMode({
        isVisuallyAbsent,
        isMarkedAbsentToday,
        classHasLessonToday: ctx.classHasLessonToday,
        isCardLocked: locked
    });
    return { starsToday, reasonToday, isMarkedAbsentToday, isVisuallyAbsent, locked, attendanceMode };
}

/** Everything one cloud shows, as plain data for features/awardCloudCard.mjs. */
function buildStudentCloudView(student, ctx) {
    const scoreData = ctx.scoreMap.get(student.id) || {};
    const { starsToday, reasonToday, locked, isVisuallyAbsent, attendanceMode } = getStudentDayState(student, ctx);
    const isHeroOfDay = Boolean(ctx.reigningHero && ctx.reigningHero.id === student.id);
    const visual = getAwardCardVisualState(ctx.classId, student.id);

    return {
        id: student.id,
        name: student.name,
        firstName: String(student.name || '').split(' ')[0],
        avatar: student.avatar || null,
        guild: getGuildView(student),
        heroClass: getHeroClassView(student, scoreData, ctx),
        levelUp: ctx.heroProgressionEnabled && Boolean(scoreData.pendingSkillChoice),
        gold: getLiveYearGoldFromAppState(scoreData, state),
        today: starsToday,
        month: scoreData.monthlyStars || 0,
        monthSealed: ctx.monthSealed,
        totalSealed: ctx.totalSealed,
        total: scoreData.totalStars || 0,
        todayReason: reasonToday,
        locked,
        isAbsent: isVisuallyAbsent,
        attendanceMode,
        boon: { eligible: isBoonEligible(ctx, student.id), dailyLimitReached: ctx.dailyLimitReached },
        honours: {
            heroOfDay: isHeroOfDay,
            heroBonusReady: isHeroOfDay && starsToday <= 0,
            prodigy: ctx.prodigySet.has(student.id),
            coProdigy: ctx.prodigySet.has(student.id) && ctx.prodigySet.size > 1,
            prodigyMonth: ctx.prodigyMonth,
            risingStar: Boolean(ctx.risingStar && ctx.risingStar.id === student.id),
            risingStarMonth: ctx.risingStar?.monthName || '',
            occasion: getOccasion(student, ctx),
            welcomedBack: reasonToday === 'welcome_back'
        },
        bonusReason: ctx.modifier?.type === 'reason' ? ctx.modifier.reason : null,
        familiarHtml: ctx.familiarsEnabled && scoreData.familiar ? renderFamiliarSprite(scoreData.familiar, 'small', student.id) : '',
        cloud: visual.cloud,
        hue: visual.hue,
        floatDelay: visual.floatDelay
    };
}

/** Today's stars as this teacher sees them, awards still saving included. */
function getEffectiveTodaysStars() {
    return withPendingAwards(state.get('todaysStars') || {});
}

/** The stars a hero shows today (awards still saving included). */
export function getEffectiveTodayStarsFor(studentId) {
    return getEffectiveTodaysStars()[studentId] || null;
}

function getClassStudents(classId) {
    return (state.get('allStudents') || []).filter((s) => s.classId === classId);
}

/**
 * When today isn't an ordinary lesson for the class, a small window stands beside the Teacher Boon
 * (and in the phone dock): a teal "Make-up · for Mon 23", a rose "No lesson", or, on a day
 * with nothing on the timetable, "Make-up?" to say "I'm teaching a make-up today".
 */
function awardLessonChipHtml(classId) {
    const mine = (state.get('allTeachersClasses') || []).some((c) => c.id === classId);
    if (!classId || !mine) return '';
    const today = utils.getTodayDateString();
    const overrides = state.get('allScheduleOverrides') || [];
    const change = describeLessonChange(classId, today, overrides);
    if (change?.kind === 'makeup') return lessonChipHtml('makeup', change.makeupFor);
    if (change?.kind === 'cancelled') return lessonChipHtml('off');
    const meets = utils.doesClassMeetOnDate(classId, today, state.get('allSchoolClasses') || [], overrides, state.get('schoolHolidayRanges') || [], state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {});
    return meets ? '' : lessonChipHtml('ask');
}

/** Puts today's lesson window on the board, redrawn only when it changes. */
function renderAwardLessonSlot(html) {
    const slot = document.getElementById('award-lesson-slot');
    if (!slot || slot.dataset.html === html) return;
    slot.dataset.html = html;
    slot.innerHTML = html;
    slot.classList.toggle('hidden', !html);
    if (slot.dataset.tipsBound) return;
    slot.dataset.tipsBound = '1';
    bindAwardRollTips(slot);
}

/** The lesson window's taps, on the board and in the dock. */
function bindAwardLessonTaps() {
    if (awardLessonChipBound) return;
    awardLessonChipBound = true;
    document.addEventListener('click', (e) => {
        const btn = e.target.closest?.('[data-award-lesson]');
        const id = state.get('globalSelectedClassId');
        if (!btn || !id) return;
        hideAwardRollTip();
        const today = utils.getTodayDateString();
        const options = btn.dataset.awardLesson === 'cancelled'
            ? { classId: id, missedDate: today }
            : { classId: id, makeupDate: today, mode: 'makeup' };
        import('../modals/lessonChange.js').then((m) => m.openLessonChange(options));
    });
}
let awardLessonChipBound = false;

/**
 * Brings the constellation up to date piece by piece, so a hero's star catches light in place and
 * nothing else on the board is redrawn (or read out again).
 */
function patchAwardRoll(el, html) {
    const roll = el.querySelector('.aw-roll');
    const fresh = mountFromHtml(html);
    const [facts, beads] = [roll?.querySelector('.aw-roll__facts'), roll?.querySelector('.aw-roll__beads')];
    const [newFacts, newBeads] = [fresh.querySelector('.aw-roll__facts'), fresh.querySelector('.aw-roll__beads')];
    if (!facts || !beads || beads.children.length !== newBeads.children.length || facts.children.length !== newFacts.children.length) {
        el.replaceChildren(fresh);
        return;
    }
    if (roll.className !== fresh.className) roll.className = fresh.className;
    if (roll.getAttribute('style') !== fresh.getAttribute('style')) roll.setAttribute('style', fresh.getAttribute('style'));
    const swap = (from, to) => [...to.children].forEach((next, i) => {
        const old = from.children[i];
        if (old.outerHTML === next.outerHTML) return;
        // The count is a live region: only its words change, so it is read out once.
        if (next.classList.contains('aw-roll__count')) old.innerHTML = next.innerHTML;
        else old.replaceWith(next.cloneNode(true));
    });
    swap(facts, newFacts);
    swap(beads, newBeads);
}

/** Many parts of one award ask for a fresh board; it is drawn once, on the next frame. */
let awardSummaryFrame = 0;
let awardSummaryTimer = 0;
function scheduleAwardSkySummary() {
    if (awardSummaryFrame) return;
    const draw = () => {
        cancelAnimationFrame(awardSummaryFrame);
        clearTimeout(awardSummaryTimer);
        awardSummaryFrame = 0;
        const tab = document.getElementById('award-stars-tab');
        if (tab && !tab.classList.contains('hidden')) renderAwardSkySummary(state.get('globalSelectedClassId'));
    };
    awardSummaryFrame = requestAnimationFrame(draw);
    awardSummaryTimer = setTimeout(draw, 250); // a window in the background draws no frames
}

/** The class's constellation on the star board: who shines today, who still waits, who is away. */
let awardWhole = null;
function renderAwardSkySummary(classId) {
    const el = document.getElementById('award-sky-summary');
    if (!el) return;
    const students = classId ? getClassStudents(classId) : [];
    if (!students.length) {
        el.classList.add('hidden');
        el.innerHTML = '';
        el.closest('.aw-board')?.classList.remove('is-whole');
        awardSkySummaryHtml = null;
        awardWhole = null;
        renderAwardLessonSlot('');
        renderAwardPhoneStage({ classId: null });
        return;
    }
    bindAwardSkySummary(el);
    // The same attendance reading the clouds use, so the board and the clouds always agree.
    const ctx = buildAwardClassContext(classId, students);
    const lessonHtml = awardLessonChipHtml(classId);
    renderAwardLessonSlot(lessonHtml);
    let starsToday = 0;
    const heroes = students.map((s) => {
        const day = getStudentDayState(s, ctx);
        starsToday += day.starsToday;
        return {
            id: s.id,
            name: s.name,
            avatar: s.avatar || null,
            stars: day.starsToday,
            status: resolveAwardRollStatus(day)
        };
    });
    // Phones: the sticky dock over the one-cloud stage, heroes in the clouds' order.
    const byId = new Map(heroes.map((h) => [h.id, h]));
    renderAwardPhoneStage({
        classId,
        heroes: sortStudentsByAwardOrder(classId, students).map((s) => byId.get(s.id)).filter(Boolean),
        starsToday,
        modifier: ctx.modifier,
        lessonHtml
    });
    const html = buildAwardSkySummaryHtml({ heroes, starsToday, modifier: ctx.modifier });
    if (html !== awardSkySummaryHtml || !el.firstChild) {
        // A new class (or the first visit) strings the stars up one by one.
        const entering = awardSkySummaryClassId !== classId || !el.querySelector('.aw-roll');
        hideAwardRollTip();
        if (entering) el.innerHTML = html;
        else patchAwardRoll(el, html);
        awardSkySummaryHtml = html;
        awardSkySummaryClassId = classId;
        const roll = el.querySelector('.aw-roll');
        if (entering && roll) {
            roll.classList.add('is-entering');
            setTimeout(() => roll.classList.remove('is-entering'), 1400);
        }
    }
    el.classList.remove('hidden');

    const here = heroes.filter((h) => h.status !== 'away').length;
    const now = { classId, here, whole: here > 0 && heroes.every((h) => h.status === 'away' || h.status === 'shining') };
    el.closest('.aw-board')?.classList.toggle('is-whole', now.whole);
    // The last star is still flying: the class's own moment comes just after it lands.
    if (justBecameWhole(awardWhole, now)) {
        setTimeout(() => {
            if (awardWhole?.whole && state.get('globalSelectedClassId') === classId) playClassShines();
        }, 1150);
    }
    awardWhole = now;
}

/** Tapping a waiting hero on the roll brings their cloud into view and makes it glow. */
function bindAwardSkySummary(el) {
    if (el.dataset.rollBound) return;
    el.dataset.rollBound = '1';
    bindAwardRollTips(el);
    el.addEventListener('click', (event) => {
        const hero = event.target.closest('[data-roll-student]');
        if (!hero) return;
        const card = document.querySelector(`.student-cloud-card[data-studentid="${CSS.escape(hero.dataset.rollStudent)}"]`);
        if (!card) return;
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        card.classList.remove('aw-beckon');
        void card.offsetWidth;
        card.classList.add('aw-beckon');
        setTimeout(() => card.classList.remove('aw-beckon'), 2200);
    });
}

const LEDGER_VIRTUE_KEYS = new Set(['teamwork', 'creativity', 'respect', 'focus']);

/** A hero's star rows in a set of award logs, game bonuses (never today's stars) apart. */
function summariseStarLogs(logs, studentId, date = null) {
    const byReason = new Map();
    const games = new Map();
    let stars = 0;
    for (const log of logs || []) {
        if (log.studentId !== studentId || !shouldShowInStarAwardLog(log)) continue;
        if (date && !utils.datesMatch(log.date, date)) continue;
        const credit = getAwardLogMonthlyStarCredit(log);
        if (!credit) continue;
        const reason = String(log.reason || '');
        if (isBonusOnlyAwardLog(log)) {
            games.set(reason, (games.get(reason) || 0) + credit);
            continue;
        }
        if (reason === 'marked_present') continue;
        byReason.set(reason, (byReason.get(reason) || 0) + credit);
        stars += credit;
    }
    const asList = (map) => [...map].map(([reason, n]) => ({ reason, stars: n })).sort((x, y) => y.stars - x.stars);
    return { stars, reasons: asList(byReason), games: asList(games), byReason };
}

// Last month's log, fetched once and only when a Today card needs a lesson from last month.
const olderMonthLogs = new Map();
const olderMonthLoads = new Map();
function monthKeyOf(date) {
    return `${date.getFullYear()}-${date.getMonth() + 1}`;
}
function loadMonthLogs(date) {
    const key = monthKeyOf(date);
    if (!olderMonthLoads.has(key)) {
        olderMonthLoads.set(key, import('../../db/queries.js')
            .then(({ fetchLogsForMonth }) => fetchLogsForMonth(date.getFullYear(), date.getMonth() + 1))
            .catch(() => [])
            .then((logs) => { olderMonthLogs.set(key, logs || []); }));
    }
    return olderMonthLoads.get(key);
}

function shortDay(dateString) {
    const when = utils.parseFlexibleDate(dateString);
    return when ? when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : String(dateString || '');
}

function rankInClass(ctx, studentId, field) {
    const values = [...ctx.scoreMap.values()];
    const classIds = new Set(getClassStudents(ctx.classId).map((s) => s.id));
    const mine = Number(ctx.scoreMap.get(studentId)?.[field]) || 0;
    const peers = values.filter((sc) => classIds.has(sc.id));
    const above = peers.filter((sc) => (Number(sc[field]) || 0) > mine).length;
    return { place: above + 1, of: classIds.size };
}

function ledgerBase(studentId) {
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    if (!student) return null;
    const ctx = buildAwardClassContext(student.classId, getClassStudents(student.classId));
    const day = getStudentDayState(student, ctx);
    return { student, ctx, day, scores: ctx.scoreMap.get(studentId) || {}, status: resolveAwardRollStatus(day) };
}

function buildTodayTip(target) {
    const base = ledgerBase(target.dataset.ledgerStudent);
    if (!base) return null;
    const { student, ctx, day, status } = base;
    const logs = state.get('allAwardLogs') || [];
    const todayRows = summariseStarLogs(logs, student.id, ctx.today);
    // An award still saving has no log row yet: the cloud's own reading fills in.
    const reasons = todayRows.reasons.length ? todayRows.reasons : (day.starsToday > 0 ? [{ reason: day.reasonToday, stars: day.starsToday }] : []);

    let lastLesson = null;
    const prev = ctx.previousLessonDate;
    if (prev) {
        const when = utils.parseFlexibleDate(prev);
        const now = new Date();
        const sameMonth = when && when.getMonth() === now.getMonth() && when.getFullYear() === now.getFullYear();
        const away = ctx.absentPrevSet.has(student.id);
        if (away) lastLesson = { date: shortDay(prev), away: true };
        else if (sameMonth || !when) lastLesson = { date: shortDay(prev), ...summariseStarLogs(logs, student.id, prev) };
        else if (olderMonthLogs.has(monthKeyOf(when))) {
            lastLesson = { date: shortDay(prev), ...summariseStarLogs(olderMonthLogs.get(monthKeyOf(when)), student.id, prev) };
        } else {
            lastLesson = { date: shortDay(prev), loading: true };
            void loadMonthLogs(when).then(() => refreshAwardRollTip(target));
        }
    }
    const html = buildAwardTodayTipHtml({
        name: student.name, avatar: student.avatar || null, status,
        today: { stars: day.starsToday, reasons }, lastLesson
    });
    return { html, tone: status === 'away' ? 'away' : (day.starsToday > 0 ? 'shining' : 'ledger') };
}

function buildMonthTip(target) {
    const base = ledgerBase(target.dataset.ledgerStudent);
    if (!base) return null;
    const { student, ctx, scores } = base;
    const month = summariseStarLogs(state.get('allAwardLogs') || [], student.id);
    const virtues = { teamwork: 0, creativity: 0, respect: 0, focus: 0 };
    const other = [];
    for (const r of month.reasons) {
        if (LEDGER_VIRTUE_KEYS.has(r.reason)) virtues[r.reason] += r.stars;
        else other.push(r);
    }
    return {
        html: buildAwardMonthTipHtml({
            name: student.name, avatar: student.avatar || null,
            ...(ctx.monthSealed
                ? { sealed: true, monthName: new Date().toLocaleString('en-US', { month: 'long' }) }
                : { month: Number(scores.monthlyStars) || 0, rank: rankInClass(ctx, student.id, 'monthlyStars'), virtues, other, games: month.games })
        }),
        tone: 'month'
    };
}

function buildTotalTip(target) {
    const base = ledgerBase(target.dataset.ledgerStudent);
    if (!base) return null;
    const { student, ctx, scores } = base;
    const hero = getHeroClassView(student, scores, ctx);
    return {
        html: buildAwardTotalTipHtml({
            name: student.name, avatar: student.avatar || null,
            total: ctx.totalSealed ? null : Number(scores.totalStars) || 0,
            month: ctx.monthSealed ? null : Number(scores.monthlyStars) || 0,
            rank: ctx.totalSealed ? null : rankInClass(ctx, student.id, 'totalStars'),
            gold: getLiveYearGoldFromAppState(scores, state),
            heroTitle: hero?.title || null
        }),
        tone: 'total'
    };
}

registerAwardTipBuilder('star-today', buildTodayTip);
registerAwardTipBuilder('star-month', buildMonthTip);
registerAwardTipBuilder('star-total', buildTotalTip);

/** The clouds' star ledgers use the same tooltip as the roll. */
function bindAwardCloudTips(listContainer) {
    if (!listContainer || listContainer.dataset.tipsBound) return;
    listContainer.dataset.tipsBound = '1';
    bindAwardRollTips(listContainer);
    listContainer.addEventListener('click', (event) => {
        const id = event.target.closest?.('[data-award-class]')?.dataset.awardClass;
        if (!id) return;
        state.setGlobalSelectedClass(id, true);
        import('../headerClassSelector.js').then((m) => m.syncHeaderClassSelector?.()).catch(quietly('ui/tabs/award.js'));
    });
}

// Attendance can change without any cloud redrawing (another computer, a register
// filled elsewhere), so the roll follows the register itself.
state.subscribe('allAttendanceRecords', () => scheduleAwardSkySummary());

// Clouds drift only while on screen, so a long class never keeps dozens of layers busy.
let awardFloatObserver = null;
function observeAwardFloat(listContainer) {
    if (typeof IntersectionObserver === 'undefined') {
        listContainer.querySelectorAll('.aw-card').forEach((card) => card.classList.add('is-afloat'));
        return;
    }
    if (!awardFloatObserver) {
        awardFloatObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => entry.target.classList.toggle('is-afloat', entry.isIntersecting));
        }, { rootMargin: '80px 0px' });
    }
    watchAwardSkyCover();
    bindAwardCloudPass(listContainer);
    awardFloatObserver.disconnect();
    listContainer.querySelectorAll('.aw-card').forEach((card) => awardFloatObserver.observe(card));
}

/** The clouds hold still while a window covers them (checked after a tap or a key, never on a timer). */
let awardCoverWatched = false;
function watchAwardSkyCover() {
    if (awardCoverWatched) return;
    awardCoverWatched = true;
    let timer = 0;
    const check = () => {
        const tab = document.getElementById('award-stars-tab');
        if (!tab || tab.classList.contains('hidden')) return;
        const top = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        tab.classList.toggle('aw-sky-still', Boolean(top) && !document.getElementById('app-screen')?.contains(top));
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(check, 700); };
    document.addEventListener('click', later, { passive: true });
    document.addEventListener('keyup', later, { passive: true });
}

/** No class yet: the teacher's own classes float in the sky, one tap away. */
function renderAwardClassPicker(listContainer, classes) {
    awardCardSignatures.clear();
    const all = state.get('allStudents') || [];
    const clouds = classes.map((c, i) => {
        const heroes = all.filter((s) => s.classId === c.id).length;
        return `<button type="button" class="aw-class-cloud" data-award-class="${escapeHtml(c.id)}">`
            + `<span class="aw-card aw-class-cloud__art" data-hue="${AWARD_CLOUD_HUES[(i * 2 + 1) % AWARD_CLOUD_HUES.length]}" aria-hidden="true">${buildAwardCloudSvg(AWARD_CLOUD_KEYS[(i * 3 + 4) % AWARD_CLOUD_KEYS.length], `class-${c.id}`)}</span>`
            + `<span class="aw-class-cloud__logo" aria-hidden="true">${classLogoHtml(c.logo || '📚')}</span>`
            + `<span class="aw-class-cloud__name font-title">${escapeHtml(c.name)}</span>`
            + `<span class="aw-class-cloud__note">${heroes} ${heroes === 1 ? 'hero' : 'heroes'}</span></button>`;
    }).join('');
    const html = `<div class="aw-choose"><p class="aw-choose__title font-title">Which class is here?</p>`
        + `<p class="aw-choose__line">Tap a cloud, or pick a class in the header.</p><div class="aw-choose__sky">${clouds}</div></div>`;
    // Live data refreshes this often: the same clouds stay as they are.
    if (listContainer.__chooseHtml === html && listContainer.querySelector('.aw-choose__sky')) return;
    listContainer.innerHTML = html;
    listContainer.__chooseHtml = html;
}

function renderAwardEmptyState(listContainer, { icon, title, line }) {
    awardCardSignatures.clear();
    listContainer.innerHTML = `<div class="aw-choose aw-empty" role="status"><span class="aw-class-cloud aw-empty__cloud" aria-hidden="true">`
        + `<span class="aw-card aw-class-cloud__art" data-hue="aqua">${buildAwardCloudSvg('a', 'empty')}</span>${charmHtml(icon, 'aw-empty__charm')}</span>`
        + `<p class="aw-choose__title font-title">${title}</p><p class="aw-choose__line">${line}</p></div>`;
}

/**
 * A cloud's content without the numbers the score listener updates in place (Gold,
 * month and year stars), so those never force a redraw.
 */
function awardCardSignature(view) {
    return buildAwardCloudCardHtml({ ...view, gold: 0, month: 0, total: 0, boon: null });
}

/** Which virtue each open (not yet sealed) cloud has picked, by student. */
function captureAwardOpenClouds(root) {
    const open = new Map();
    root.querySelectorAll('.student-cloud-card').forEach((card) => {
        const active = card.querySelector('.reason-btn.active');
        if (active && !card.classList.contains('is-locked')) open.set(card.dataset.studentid, active.dataset.reason);
    });
    return open;
}

/** Reopens a redrawn cloud on the virtue the teacher had picked, quietly (no sound, no burst). */
function restoreAwardOpenCloud(card, reason) {
    if (!card || !reason || card.classList.contains('is-locked')) return;
    const reasonBtn = [...card.querySelectorAll('.reason-btn')].find((btn) => btn.dataset.reason === reason);
    const starSelector = card.querySelector('.star-selector-container');
    if (!reasonBtn || !starSelector) return;
    reasonBtn.classList.add('active');
    reasonBtn.setAttribute('aria-pressed', 'true');
    starSelector.classList.add('visible');
    starSelector.setAttribute('data-aura', reason);
    card.dataset.aura = reason;
}

function mountFromHtml(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content.firstElementChild;
}

/** The buttons are matched by what they do, so a button under a finger stays the same button. */
const AWARD_MORPH = {
    keepClasses: ['is-afloat', 'animate-reason-select'],
    keyOf: (n) => {
        if (n.nodeType !== 1) return null;
        const act = n.dataset.reason && n.classList.contains('reason-btn') ? `virtue-${n.dataset.reason}`
            : n.dataset.stars ? `stars-${n.dataset.stars}`
                : n.dataset.action ? `act-${n.dataset.action}` : null;
        return act || n.id || null;
    }
};

/**
 * Brings one cloud up to date in place. Never swaps the cloud or its buttons for new ones: a refresh that
 * lands between a press and its release (or while the Quest Remote is reaching for a button) would
 * otherwise leave the tap on a cloud that is no longer there, and the award would be lost.
 */
function morphAwardMount(mount, view, openReason = null) {
    const fresh = mountFromHtml(`<div>${buildAwardCloudCardHtml(view)}</div>`);
    const holder = mount.querySelector('.student-cloud-card')?.parentElement;
    const next = fresh.querySelector('.student-cloud-card');
    if (!holder || !next) return null;
    morphChildNodes(holder, next.parentElement, AWARD_MORPH);
    const card = holder.querySelector('.student-cloud-card');
    if (!card.classList.contains('is-absent')) restoreAwardOpenCloud(card, openReason);
    return card;
}

/**
 * Brings the cloud list up to date without wiping it: clouds whose content is unchanged
 * stay exactly as they are (open virtue, float, effects), changed ones are updated in place
 * and keep an open virtue, and the order follows `views`. `entrance` (the tab was just
 * opened, or the class changed): every cloud takes its new place, ready for the breeze.
 */
function patchAwardCloudList(listContainer, views, { entrance = false } = {}) {
    const existing = new Map();
    listContainer.querySelectorAll('.award-card-mount').forEach((mount) => {
        const id = mount.querySelector('.student-cloud-card')?.dataset.studentid;
        if (id) existing.set(id, mount);
    });
    const openClouds = captureAwardOpenClouds(listContainer);
    const mounts = [];

    for (const view of views) {
        const id = String(view.id);
        const signature = awardCardSignature(view);
        let mount = existing.get(id);
        if (!mount) {
            mount = mountFromHtml(buildAwardCloudCardHtml(view));
            if (!mount) continue;
            const card = mount.querySelector('.student-cloud-card');
            if (card) awardFloatObserver?.observe(card);
        } else {
            if (entrance || awardCardSignatures.get(id) !== signature) morphAwardMount(mount, view, openClouds.get(id));
        }
        awardCardSignatures.set(id, signature);
        mounts.push(mount);
    }

    const keep = new Set(mounts);
    existing.forEach((mount, id) => { if (!keep.has(mount)) awardCardSignatures.delete(id); });
    if (entrance) {
        listContainer.replaceChildren(...mounts);
        return;
    }
    [...listContainer.children].forEach((child) => { if (!keep.has(child)) child.remove(); });
    mounts.forEach((mount, i) => {
        const expected = i ? mounts[i - 1].nextSibling : listContainer.firstChild;
        if (expected !== mount) listContainer.insertBefore(mount, expected);
    });
}

// What the sky shows now ('class:…', 'choose' or 'none'), and whether the breeze is changing it.
let awardSkyShows = null;
let awardSkyChanging = false;

function wantedAwardSky() {
    const classes = state.get('allTeachersClasses') || [];
    if (!classes.length) return 'none';
    const id = state.get('globalSelectedClassId');
    return id && classes.some((c) => c.id === id) ? `class:${id}` : 'choose';
}

/**
 * Draws Award Stars. One decision for every caller:
 *  - live data (`preserveStudentOrder`) or the same class picked again: only what differs changes;
 *  - another class, or none: the breeze carries the old clouds off and blows the new ones in;
 *  - a fresh visit to the tab: the clouds blow in as the tab opens.
 */
export function renderAwardStarsTab(options = {}) {
    const { preserveStudentOrder = false, classChange = false } = typeof options === 'boolean'
        ? { preserveStudentOrder: options }
        : options;
    const listContainer = document.getElementById('award-stars-student-list');
    // While the old clouds leave, the coming draw reads whatever is true by then.
    if (!listContainer || awardSkyChanging) return;
    bindAwardCloudTips(listContainer);
    bindAwardPresses(document.getElementById('award-stars-tab'));

    const drawn = listContainer.childElementCount > 0;
    const visit = !preserveStudentOrder && !classChange;
    if (drawn && !visit && awardSkyShows === wantedAwardSky()) {
        drawAwardSky(listContainer, false);
        return;
    }
    if (!drawn || visit) {
        arriveAwardSky(listContainer);
        return;
    }
    awardSkyChanging = true;
    hideAwardRollTip();
    blowAwardCloudsAway(listContainer).catch(quietly('ui/tabs/award.js')).then(() => {
        awardSkyChanging = false;
        // A new class starts at the top of its sky.
        const scroller = listContainer.closest('main');
        if (scroller?.scrollTop && listContainer.getClientRects().length) scroller.scrollTo({ top: 0, behavior: 'instant' });
        arriveAwardSky(listContainer);
    });
}

function arriveAwardSky(listContainer) {
    drawAwardSky(listContainer, true);
    blowAwardCloudsIn(listContainer, whenCloudOpens());
}

function drawAwardSky(listContainer, fullRender) {
    awardSkyShows = wantedAwardSky();
    try {
        if (awardSkyShows.startsWith('class:')) {
            const classId = awardSkyShows.slice(6);
            renderTeacherBoonLaunchState(classId);
            drawAwardClass(listContainer, classId, fullRender);
            return;
        }
        if (awardSkyShows === 'choose') renderAwardClassPicker(listContainer, state.get('allTeachersClasses'));
        else renderAwardEmptyState(listContainer, { icon: 'total', title: 'Your sky is ready', line: 'Create your first class in Settings, under My Classes, and its heroes will float here.' });
        renderTeacherBoonLaunchState(null);
        bindAwardLessonTaps(null);
        renderAwardSkySummary(null);
    } catch (e) {
        console.warn('Award tab: failed to draw the sky', e);
    }
}

/** For callers that name the class: the header's class is the one that counts, and no class shows the class clouds. */
export function renderAwardStarsStudentList(_classId, fullRender = true) {
    renderAwardStarsTab({ preserveStudentOrder: !fullRender });
}

function drawAwardClass(listContainer, selectedClassId, fullRender) {
    ensureAwardVisualSession(selectedClassId);

    let studentsInClass = getClassStudents(selectedClassId);

    if (fullRender) {
        for (let i = studentsInClass.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [studentsInClass[i], studentsInClass[j]] = [studentsInClass[j], studentsInClass[i]];
        }
        cacheAwardStudentOrder(selectedClassId, studentsInClass);
    } else {
        studentsInClass = sortStudentsByAwardOrder(selectedClassId, studentsInClass);
    }

    renderAwardSkySummary(selectedClassId);
    bindAwardLessonTaps(selectedClassId);

    if (studentsInClass.length === 0) {
        renderAwardEmptyState(listContainer, { icon: 'star', title: 'No heroes here yet', line: 'Add your students in Settings, under My Classes.' });
        return;
    }

    const ctx = buildAwardClassContext(selectedClassId, studentsInClass);
    const views = studentsInClass.map((s) => buildStudentCloudView(s, ctx));
    if (fullRender) {
        patchAwardCloudList(listContainer, views, { entrance: true });
        observeAwardFloat(listContainer);
        syncAwardPhoneStage({ reset: true });
        prepareAwardFx();
    } else {
        // Live updates (often another teacher's change) patch only the clouds that
        // changed, so an open cloud never snaps shut or flashes under the teacher.
        const hadCards = Boolean(listContainer.querySelector('.award-card-mount'));
        patchAwardCloudList(listContainer, views);
        syncAwardBoonButtons(ctx);
        if (!hadCards) observeAwardFloat(listContainer);
        syncAwardPhoneStage();
    }

    // Last month's Prodigy comes from the network on the first visit of a month:
    // paint the clouds now, crown the prodigy when the answer lands.
    const known = ctx.prodigySet;
    void getReigningProdigyForClass(selectedClassId).then((prodigies) => {
        if (state.get('globalSelectedClassId') !== selectedClassId) return;
        const changed = [...prodigies].filter((id) => !known.has(id)).concat([...known].filter((id) => !prodigies.has(id)));
        // A tie turns every winner into a Co-Prodigy, so a size change repaints them all.
        if (prodigies.size !== known.size) changed.push(...prodigies);
        new Set(changed).forEach((id) => refreshAwardCloud(id));
    }).catch(quietly('ui/tabs/award.js'));

    // Last month's Rising Star (crowned at the Ceremony): read once, then the comet lands.
    const knownRising = ctx.risingStar?.id || null;
    void getRisingStar(selectedClassId).then((star) => {
        if (state.get('globalSelectedClassId') !== selectedClassId) return;
        const id = star?.id || null;
        if (id === knownRising) return;
        [knownRising, id].filter(Boolean).forEach((sid) => refreshAwardCloud(sid));
    }).catch(quietly('ui/tabs/award.js'));
}

/** Redraws one hero's cloud in place (attendance changes, the prodigy crown arriving). */
export function refreshAwardCloud(studentId) {
    const card = document.querySelector(`.student-cloud-card[data-studentid="${studentId}"]`);
    const classId = state.get('globalSelectedClassId');
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    if (!card || !student || student.classId !== classId) return;

    const ctx = buildAwardClassContext(classId, getClassStudents(classId));
    const view = buildStudentCloudView(student, ctx);
    const signature = awardCardSignature(view);
    if (awardCardSignatures.get(String(studentId)) === signature) return;
    const mount = card.closest('.award-card-mount');
    if (!mount) return;
    const openReason = card.classList.contains('is-locked') ? null : card.querySelector('.reason-btn.active')?.dataset.reason;
    // Away <-> here: the old cloud's colours melt into the new one (read before they change).
    const turning = card.classList.contains('is-absent') !== view.isAbsent;
    const wasPalette = turning ? readCloudPalette(card) : null;
    const now = morphAwardMount(mount, view, openReason);
    if (!now) return;
    if (turning) playAttendanceTurn(now, { toAbsent: view.isAbsent, wasPalette, cloud: view.cloud });
    awardCardSignatures.set(String(studentId), signature);
    scheduleAwardSkySummary();
}

export function updateStudentCardAttendanceState(studentId) {
    const selectedClassId = state.get('globalSelectedClassId');
    const student = state.get('allStudents').find(s => s.id === studentId);
    if (!student || student.classId !== selectedClassId) return;
    const activeTab = document.querySelector('.app-tab:not(.hidden)');
    if (activeTab && activeTab.id === 'award-stars-tab') refreshAwardCloud(studentId);
}

/**
 * After an award or an undo: seal or reopen the cloud without redrawing it (effects are
 * still flying). The cloud always shows today's stars as this teacher sees them, an award
 * still saving included, so a late or stale snapshot can't flip it back for a moment.
 */
export function updateAwardCardState(studentId) {
    const studentCard = document.querySelector(`.student-cloud-card[data-studentid="${studentId}"]`);
    if (!studentCard) return;

    const shownToday = getEffectiveTodaysStars()[studentId];
    const starsToday = shownToday?.stars ?? 0;
    const reason = shownToday?.reason ?? null;
    const stars = Number(starsToday) || 0;
    const locked = stars > 0 && reason !== 'welcome_back';
    const wasLocked = studentCard.classList.contains('is-locked');
    const wasAbsent = studentCard.classList.contains('is-absent');

    const todayStarsEl = studentCard.querySelector(`#today-stars-${studentId}`);
    const shown = formatAwardStars(stars);
    if (todayStarsEl && todayStarsEl.textContent !== shown) {
        todayStarsEl.textContent = shown;
        const item = todayStarsEl.closest('.aw-tally__item');
        item?.querySelectorAll('.aw-tally__pip').forEach((pip, i) => pip.classList.toggle('is-lit', stars >= i + 1));
        if (item) {
            // Only a pop that is still playing needs the restart: it makes the page measure itself.
            if (item.classList.contains('counter-animate')) {
                item.classList.remove('counter-animate');
                void item.offsetWidth;
            }
            item.classList.add('counter-animate');
            setTimeout(() => item.classList.remove('counter-animate'), 700);
        }
    }

    const classId = state.get('globalSelectedClassId');
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    const ctx = student && student.classId === classId
        ? buildAwardClassContext(classId, getClassStudents(classId))
        : null;
    const view = ctx ? buildStudentCloudView(student, ctx) : null;

    // Attendance moved (a welcome back, a present mark): the whole cloud changes shape.
    if (view && view.isAbsent !== wasAbsent) {
        refreshAwardCloud(studentId);
        return;
    }

    if (locked !== wasLocked || (locked && studentCard.dataset.awarded !== reason)) {
        const sealView = { ...(view || {}), id: studentId, today: stars, todayReason: reason, locked };
        studentCard.classList.toggle('is-locked', locked);
        if (locked) studentCard.dataset.awarded = reason || '';
        else delete studentCard.dataset.awarded;
        const virtues = studentCard.querySelector('.aw-virtues');
        if (virtues) virtues.outerHTML = buildAwardVirtuesHtml(sealView);
        const finale = studentCard.querySelector('.aw-card__finale');
        if (finale) finale.innerHTML = buildAwardFinaleHtml(sealView);
        if (finale && locked) {
            // A star just given: the power on the seal plays its little scene, once.
            finale.classList.add('is-power-live');
            setTimeout(() => finale.classList.remove('is-power-live'), 1000);
        }
        studentCard.querySelector('.post-award-undo-btn')?.classList.toggle('hidden', !locked);
        studentCard.removeAttribute('data-aura');
        if (!locked) {
            studentCard.classList.add('aw-reopen');
            setTimeout(() => studentCard.classList.remove('aw-reopen'), 460);
        }
    } else if (locked) {
        // The saved award can be bigger than the tap (a 2x day, the Hero's Boon): keep the seal honest.
        const sealStars = studentCard.querySelector('.aw-seal__stars');
        if (sealStars && sealStars.textContent.trim() !== `+${shown}`) {
            const finale = studentCard.querySelector('.aw-card__finale');
            if (finale) finale.innerHTML = buildAwardFinaleHtml({ ...(view || {}), id: studentId, today: stars, todayReason: reason, locked });
        }
    }

    if (view) {
        const corner = studentCard.querySelector('.absence-controls');
        const cornerHtml = view.attendanceMode === 'absent-offer' ? buildAwardAttendanceHtml('absent-offer', view.firstName) : '';
        if (corner && corner.innerHTML !== cornerHtml) corner.innerHTML = cornerHtml;
        const honours = studentCard.querySelector('.aw-card__honours');
        const honoursHtml = buildAwardHonoursHtml(view.honours);
        if (honours && honours.innerHTML !== honoursHtml) honours.innerHTML = honoursHtml;
        // The cloud now matches this view, so the next live redraw leaves it (and its effects) alone.
        awardCardSignatures.set(String(studentId), awardCardSignature(view));
    }

    scheduleAwardSkySummary();
}

/**
 * Re-calculates boon eligibility from current state and updates all .boon-btn elements
 * in the award tab in-place. Also refreshes the teacher boon launch button.
 * Safe to call whenever scores or award-logs change.
 */
export function updateAwardBoonButtons(selectedClassId) {
    if (!selectedClassId) return;

    const awardStarsTab = document.getElementById('award-stars-tab');
    if (!awardStarsTab || awardStarsTab.classList.contains('hidden')) return;

    const studentsInClass = getClassStudents(selectedClassId);
    if (!studentsInClass.length) return;

    const ctx = buildAwardClassContext(selectedClassId, studentsInClass);
    syncAwardBoonButtons(ctx);

    // Refresh teacher boon launch button
    renderTeacherBoonLaunchState(selectedClassId);
    scheduleAwardSkySummary();
}

/** Hero's Boon buttons follow the class standings in place (they are not part of a cloud's redraw signature). */
function syncAwardBoonButtons(ctx) {
    document.querySelectorAll('#award-stars-student-list .boon-btn[data-receiver-id]').forEach((btn) => {
        const receiverId = btn.dataset.receiverId;
        const eligible = isBoonEligible(ctx, receiverId);
        if (btn.classList.contains('aw-boon--ready') === eligible && btn.dataset.limit === String(ctx.dailyLimitReached)) return;
        const template = document.createElement('template');
        template.innerHTML = buildAwardBoonButtonHtml(receiverId, { eligible, dailyLimitReached: ctx.dailyLimitReached });
        const fresh = template.content.firstElementChild;
        fresh.dataset.limit = String(ctx.dailyLimitReached);
        btn.replaceWith(fresh);
    });
}
