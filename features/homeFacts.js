// What Home knows at this moment, gathered once from the app's state for the computer
// (features/home.js) and the phone (mobile/home.js), so the two never disagree.
// The counting itself is pure: features/homeSchoolFacts.mjs. Nothing here touches the page.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { liveMonthlyStars } from './monthlyStarsCore.mjs';
import { schoolNumbers, raceBoard, upcomingFeasts, comingSoon, storyOfTheWeek, nextSchoolStep, nextClassStep, whenLabel, heroesAtSchool, dayOnTheGreen, isFeastDay } from './homeSchoolFacts.mjs';
import { describeLessonTimeline } from '../mobile/homeTimeline.mjs';
import { classPortalStatus } from './questPortal.js';
import { realmParty } from './homeRealm.mjs';
import { diaryEvidence } from './diaryWords.mjs';
import { classNames, diaryTextHtml } from './diaryPageText.mjs';
import { canUseFeature } from '../utils/subscription.js';
import { getHomeGlobalTools, getHomeClassActions, getClassToolCounts } from './homeGlobalTools.mjs';
import { getUpcomingScheduledAssessment } from './assessmentConfig.js';
import { getAwardLogMonthlyStarCredit } from './awardLogReasonMeta.js';
import { normalizeQuestType, QUEST_TYPE_LABELS } from './specialQuestEngine.js';
import { resolveScheduleEmptyState } from '../utils/scheduleEmptyState.js';
import { formatNextLessonLabel } from '../utils/scheduleEmptyScene.js';
import { storyParagraphs } from './homeVillageView.mjs';
import { upcomingSchoolDays, toIsoDay, describeSchoolDay } from '../utils/schoolCalendar.mjs';
import { isSchoolYearAwaitingOpen } from '../utils/schoolYear.js';
import { getLiveYearGoldFromAppState } from '../utils/yearGold.js';

const list = (key) => state.get(key) || [];

/** "Thu 7 Jan" */
export function formatPillDate(iso) {
    const d = new Date(`${iso}T12:00:00`);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

const isSoonDay = (iso, now) => Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${toIsoDay(now)}T12:00:00Z`)) / 86400000);

/** Everything on the calendar for the next weeks: for the whole school, or for one class. */
export function gatherComingSoon(classId = '', now = new Date()) {
    const items = [];
    const add = (icon, title, inDays, detail = '') => {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + inDays, 12);
        items.push({ icon, title, detail, inDays, when: whenLabel(inDays, at) });
    };
    const { holiday, celebration } = upcomingSchoolDays(now, { holidayDays: 28, celebrationDays: 21 });
    if (holiday) add((holiday.phase === 'today' && holiday.special?.icon) || holiday.range.icon || holiday.special?.icon || '🏖️', (holiday.phase === 'today' ? holiday.special?.name : '') || holiday.range.name || holiday.special?.name || 'Holiday', holiday.inDays, holiday.singleDay ? 'no lessons' : `until ${formatPillDate(holiday.range.end)}`);
    if (celebration) add(celebration.special.icon, celebration.special.name, celebration.inDays);

    const mine = state.get('allTeachersClasses') || [];
    if (canUseFeature('scholarScroll')) {
        (classId ? mine.filter((c) => c.id === classId) : mine).forEach((c) => {
            const test = getUpcomingScheduledAssessment(c.id);
            const day = test?.startAt || test?.scheduledDate;
            if (day) add('📜', test.testData?.title || 'Test', isSoonDay(toIsoDay(day), now), classId ? '' : c.name);
        });
    }
    (state.get('allQuestEvents') || []).forEach((event) => {
        const type = normalizeQuestType(event.type);
        const day = utils.parseFlexibleDate(event.dateKey || event.date);
        if (!day || type === 'day_treasure' || (classId && event.classId && event.classId !== classId)) return;
        const inDays = isSoonDay(toIsoDay(day), now);
        if (inDays <= 28) add('✨', event.details?.title || QUEST_TYPE_LABELS[type] || 'Quest event', inDays);
    });
    const classIds = new Set(classId ? [classId] : mine.map((c) => c.id));
    items.push(...upcomingFeasts((state.get('allStudents') || []).filter((s) => classIds.has(s.classId) && s.enrollmentStatus !== 'inactive'), now, 14));
    return comingSoon(items, 6);
}

/** Classes with a diary page for today. */
const writtenToday = (today) => new Set((state.get('allAdventureLogs') || []).filter((l) => l.date === today).map((l) => l.classId));

/** Today's lessons in the whole school, in order, each with its place in the day. */
export function todaysLessons(now = new Date()) {
    if (isSchoolYearAwaitingOpen(state.get('schoolYearState'))) return [];
    const endDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    return describeLessonTimeline(utils.getClassesOnDay(utils.getTodayDateString(), list('allSchoolClasses'), list('allScheduleOverrides'), endDates), now);
}

/** Why nobody has a lesson today, and when the next one is. */
function restDay(now) {
    return resolveScheduleEmptyState({
        date: utils.parseFlexibleDate(utils.getTodayDateString()) || now,
        schoolYearState: state.get('schoolYearState'),
        allSchoolClasses: list('allSchoolClasses'),
        allScheduleOverrides: list('allScheduleOverrides'),
        schoolHolidayRanges: list('schoolHolidayRanges'),
        classEndDates: state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}
    });
}

/** A class's stars this month and the goal of its road. */
export function classRoad(classData, heroes, now = new Date()) {
    const { totalStars, classBonus } = utils.getClassMonthlyQuestStars(classData, heroes, list('allStudentScores'), now);
    const goal = utils.calculateMonthlyClassGoal(classData, heroes.length, state.get('schoolHolidayRanges'), state.get('allScheduleOverrides'));
    return { stars: totalStars, bonus: classBonus, goal: Math.max(18, goal) };
}

/** A diary page's own words, ready to show. */
function pageHtml(log, classData) {
    return diaryTextHtml(log.text, { evidence: diaryEvidence(log, { early: classData?.questLevel === 'Pre-Junior' }), names: classNames(state.get('allStudents'), log.classId) });
}

/** Everything the whole-school Home shows. */
export function gatherSchoolHome(now = new Date()) {
    const today = utils.getTodayDateString();
    const classes = list('allSchoolClasses'); const myClasses = list('allTeachersClasses');
    const students = list('allStudents'); const scores = list('allStudentScores');
    const mineIds = new Set(myClasses.map((c) => c.id));
    const lessons = todaysLessons(now);
    const heroes = heroesAtSchool(students, classes);
    const story = canUseFeature('adventureLog') ? storyOfTheWeek(list('allAdventureLogs'), { classes, mineIds, parseDate: utils.parseDDMMYYYY, now }) : null;
    const rest = lessons.length ? null : restDay(now);
    const day = dayOnTheGreen({ rest, info: rest ? null : describeSchoolDay(utils.parseFlexibleDate(today) || now), nextLesson: rest ? formatNextLessonLabel(rest.nextLesson) : '' });
    const numbers = schoolNumbers({ students, classes, scores, awardLogs: list('allAwardLogs'), todayKey: today, goldOf: (score) => getLiveYearGoldFromAppState(score, state), now });
    const soon = gatherComingSoon('', now);
    const racers = classes.map((c) => {
        const own = heroes.filter((s) => s.classId === c.id);
        const { stars, goal } = classRoad(c, own, now);
        return { id: c.id, name: c.name, logo: c.logo, league: c.questLevel || '', mine: mineIds.has(c.id), heroes: own.length, stars, goal, portal: stars >= goal ? questPortalFor(c, own) : null };
    });
    return {
        lessons, mineIds, story,
        storyHtml: story ? storyParagraphs(pageHtml(story.log, story.cls)) : '',
        rest,
        day, numbers,
        step: nextSchoolStep(lessons, { mineIds, writtenIds: writtenToday(today), now, canWrite: canUseFeature('adventureLog') }),
        tools: getHomeGlobalTools({ canUseFeature, myLessonsToday: lessons.filter((r) => mineIds.has(r.cls.id)).length, myClassCount: myClasses.length }),
        race: raceBoard(racers),
        realm: { parties: racers.filter((r) => r.heroes > 0).map(realmParty), shining: numbers.todayHeroes, feast: isFeastDay({ day: rest ? null : day, soon }) },
        soon
    };
}

/** The class's Portal this month, for the road past 100% (never breaks Home). */
function questPortalFor(classData, students) {
    try {
        return classPortalStatus(classData, { students });
    } catch (error) {
        console.warn('Home quest road: Portal status unavailable', error);
        return null;
    }
}

/** This month's stars per award reason, for the class's strongest virtue. The Calendar can load a whole year of logs. */
function monthVirtues(classId, now) {
    const monthKey = utils.getMonthKey(now);
    const logMonthKey = (l) => {
        const at = l?.createdAt;
        const d = at ? (typeof at.toDate === 'function' ? at.toDate() : new Date(at?.seconds ? at.seconds * 1000 : at)) : null;
        if (d && !Number.isNaN(d.getTime())) return utils.getMonthKey(d);
        return typeof l?.date === 'string' && l.date ? utils.getMonthKey(utils.parseDDMMYYYY(l.date)) : null;
    };
    const virtueStars = {};
    list('allAwardLogs').forEach((l) => {
        if (l.classId !== classId || !l.reason || logMonthKey(l) !== monthKey) return;
        // Same credit the hero's monthly stars got (wheel rows carry it outside `stars`).
        virtueStars[l.reason] = (virtueStars[l.reason] || 0) + getAwardLogMonthlyStarCredit(l);
    });
    return virtueStars;
}

/** Everything one class's Home shows. `projector: false` leaves out the tools a phone cannot use. */
export function gatherClassHome(classData, { now = new Date(), projector = true } = {}) {
    const classId = classData.id; const today = utils.getTodayDateString();
    const students = list('allStudents').filter((s) => s.classId === classId && s.enrollmentStatus !== 'inactive');
    const scoreOf = new Map(list('allStudentScores').map((s) => [s.id, s]));
    const absentIds = new Set(list('allAttendanceRecords').filter((r) => r.classId === classId && r.date === today).map((r) => r.studentId));
    const boon = classData.teacherBoons?.[utils.getLocalMonthKey()] || null;
    const boonHero = boon ? students.find((s) => s.id === boon.studentId) : null;
    const newest = (rows, at) => rows.filter((r) => r.classId === classId).sort((a, b) => at(b) - at(a))[0] || null;
    const log = newest(list('allAdventureLogs'), (l) => utils.parseDDMMYYYY(l.date));
    const logsToday = list('allAwardLogs').filter((l) => l.classId === classId && l.date === today);
    const starsToday = logsToday.reduce((sum, l) => sum + getAwardLogMonthlyStarCredit(l), 0);
    const soon = gatherComingSoon(classId, now);
    const road = { ...classRoad(classData, students, now), logo: classData.logo || '📚', portal: questPortalFor(classData, students) };
    const lessons = todaysLessons(now).filter((r) => r.cls.id === classId);
    return {
        students, absentIds, log, lessons, boonGiven: Boolean(boon),
        logHtml: log ? pageHtml(log, classData) : '',
        logDay: log ? new Date(utils.parseDDMMYYYY(log.date)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }) : '',
        homework: newest(list('allQuestAssignments'), (a) => (a.createdAt?.toMillis ? a.createdAt.toMillis() : 0)),
        test: canUseFeature('scholarScroll') ? getUpcomingScheduledAssessment(classId) : null,
        road,
        realm: {
            parties: [realmParty({ ...road, id: classId, name: classData.name, league: classData.questLevel || '', mine: true })], single: true,
            shining: new Set(logsToday.filter((l) => getAwardLogMonthlyStarCredit(l) > 0).map((l) => l.studentId)).size,
            feast: isFeastDay({ soon })
        },
        heroes: students.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, monthlyStars: liveMonthlyStars(scoreOf.get(s.id)), pendingSkillChoice: !!scoreOf.get(s.id)?.pendingSkillChoice })),
        virtueStars: monthVirtues(classId, now),
        tools: getHomeClassActions({
            classId, projector, heroCount: students.length, absentToday: absentIds.size,
            boonWindow: utils.isTeacherBoonWindow(),
            boonGivenTo: boonHero ? String(boonHero.name || '').split(/\s+/)[0] : '',
            ...getClassToolCounts({ classData, studentIds: students.map((s) => s.id), absentIds, dateKey: today })
        }),
        step: nextClassStep({
            row: lessons[0] || null,
            away: absentIds.size, starsToday, written: writtenToday(today).has(classId), now, canWrite: canUseFeature('adventureLog')
        }),
        soon
    };
}
