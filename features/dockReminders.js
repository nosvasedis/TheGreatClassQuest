// features/dockReminders.js
// Knows when one of the quieter things waits, and says so to the bottom clouds (ui/cloudSigns.js):
// a Day Treasure, Fortune's Wheel, a blank diary page, a sat test without marks, the Festival
// Stall's last lesson, the Team Quest race. (The ceremony and Starfall speak for themselves:
// ceremonyStatus.js, pendingStarfall.js.) Loaded once the teacher app is ready; follows the class in
// the header, the data and the clock. It reads Firestore only for the two questions the app cannot
// answer by itself, and only at the moment they matter.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { canUseFeature } from '../utils/subscription.js';
import { isGameplaySeasonLiveFromAppState } from '../utils/schoolYear.js';
import { evaluateWheelAvailability } from '../utils/fortuneWheelEligibility.mjs';
import { getActiveFestival } from '../utils/shopCalendar.js';
import { isVisibleFestivalShopItem } from '../utils/shopRestock.js';
import { quietly } from '../utils/runtimeMetrics.js';
import { setCloudSign } from '../ui/cloudSigns.js';
import { isAwaitingAdventurePage } from './adventurePageCore.mjs';
import { listScheduledAssessmentsNeedingGrades } from './assessmentConfig.js';
import { normalizePaperTitle, paperTitlesForScheduledTest } from './testDeskCore.mjs';
import { toIsoDayKey } from './scheduledTestsCore.mjs';
import { activeClassTreasure } from './dayTreasureDays.js';
import { completedThisMonth } from './questPortal.js';
import { getClassQuestProgressData } from './worldMap.js';
import { isLastLessonBy } from './dockRemindersCore.mjs';
import { lastSeen } from './questWorld/raceMemory.mjs';
import { raceCallsTheClass } from './questWorld/raceNews.mjs';
import { BEYOND_FROM, BEYOND_MAX } from './questWorld/starwardWay.mjs';

const list = (key) => state.get(key) || [];
const TICK_MS = 30000;
/** A test older than this is no longer a gentle matter for a cloud; the Scroll still lists it. */
const PAPER_DAYS = 14;
const SPUN_MS = 10 * 60 * 1000;

const schedule = () => ({
    classes: list('allSchoolClasses'), overrides: list('allScheduleOverrides'), holidays: list('schoolHolidayRanges'),
    endDates: state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}
});

/** The class in the header when it is the teacher's own; `inLesson` with its real times today. */
function classInView(now) {
    const id = state.get('globalSelectedClassId');
    const cls = id && list('allTeachersClasses').find((c) => c.id === id);
    if (!cls) return null;
    const s = schedule();
    const meets = utils.doesClassMeetOnDate(id, now, s.classes, s.overrides, s.holidays, s.endDates);
    const today = meets ? utils.getClassesOnDay(utils.getTodayDateString(), s.classes, s.overrides, s.endDates).find((c) => c.id === id) : null;
    return { cls, inLesson: Boolean(today) && utils.isClassWindowActiveAt(today.timeStart, today.timeEnd, now) };
}

/** The classes a teacher's own paperwork is about: the one in the header, or all of theirs. */
const mineInView = () => {
    const mine = list('allTeachersClasses');
    const id = state.get('globalSelectedClassId');
    return id ? mine.filter((c) => c.id === id) : mine;
};
const namesOf = (classes) => [...new Set(classes.map((c) => c?.name).filter(Boolean))];

// ── Today's page is still blank ──
function blankPage() {
    if (!canUseFeature('adventureLog')) return null;
    const today = utils.getTodayDateString();
    const blank = new Set(list('allAdventureLogs').filter((l) => l.date === today && isAwaitingAdventurePage(l)).map((l) => l.classId));
    const classes = mineInView().filter((c) => blank.has(c.id));
    return classes.length ? { classNames: namesOf(classes) } : null;
}

// ── A treasure this class can open now ──
function treasure(now) {
    const found = activeClassTreasure(now);
    return found && !found.opened ? { name: found.name } : null;
}

// ── Fortune's Wheel, in the week's last lesson ──
const spun = new Map();
/** true / false, or null while it is being asked (one read, and only inside the wheel's own lesson). */
function hasSpun(classId, now) {
    const key = `${classId}|${utils.getTodayDateString()}`;
    const known = spun.get(key);
    if (known && (known.value === true || known.asking || now - known.at < SPUN_MS)) return known.value;
    spun.set(key, { value: known?.value ?? null, asking: true, at: +now });
    import('../db/actions/guilds.js').then((m) => m.hasSpunThisWeek(classId)).then((value) => {
        if (spun.get(key)?.value !== true) spun.set(key, { value, at: Date.now() });
        refreshSoon();
    }, (err) => { spun.set(key, { value: null, at: Date.now() }); quietly('dockReminders: wheel')(err); });
    return spun.get(key).value;
}
function wheel(view, now) {
    if (!view?.inLesson || !canUseFeature('guilds') || !isGameplaySeasonLiveFromAppState(state)) return null;
    if (!list('allStudents').some((s) => s.classId === view.cls.id && s.guildId)) return null;
    const s = schedule();
    const open = evaluateWheelAvailability(view.cls.id, { now, allSchoolClasses: s.classes, allScheduleOverrides: s.overrides, schoolHolidayRanges: s.holidays, classEndDates: s.endDates });
    return open.allowed && hasSpun(view.cls.id, now) === false ? { className: view.cls.name } : null;
}

// ── A test was sat and has no marks ──
const papers = new Map();
/**
 * The marks already given since a test. The app holds marks only on some screens, so a class that
 * seems to owe marks is asked about once before anything is said.
 */
function marksSince(classId, dayKey) {
    const key = `${classId}|${dayKey}`;
    if (!papers.has(key)) {
        papers.set(key, null);
        const to = new Date(); to.setDate(to.getDate() + 1);
        import('../db/queries.js').then((m) => m.fetchClassTrialsBetween(classId, { from: dayKey, to: toIsoDayKey(to) })).then((rows) => {
            papers.set(key, rows);
            refreshSoon();
        }, (err) => { setTimeout(() => papers.delete(key), SPUN_MS); quietly('dockReminders: marks')(err); });
    }
    return papers.get(key);
}
function unmarkedPaper() {
    if (!canUseFeature('scholarScroll')) return null;
    const ids = new Set(mineInView().map((c) => c.id));
    const waiting = listScheduledAssessmentsNeedingGrades().filter((t) => {
        if (!ids.has(t.classId) || t.hasResults || !t.expectedScoreCount || t.dayDiff < -PAPER_DAYS) return false;
        if (t.phase !== 'window_passed' && t.phase !== 'missed') return false;
        const dayKey = toIsoDayKey(t.testData.date);
        const rows = marksSince(t.classId, dayKey);
        if (!rows) return false;
        const tests = rows.filter((r) => r.type === 'test').map((r) => ({ title: r.title, dayKey: toIsoDayKey(r.date) }));
        const names = paperTitlesForScheduledTest({ title: t.testData.title, dayKey }, tests);
        return !tests.some((r) => names.has(normalizePaperTitle(r.title)));
    });
    return waiting.length ? { title: waiting.length === 1 ? waiting[0].testData.title || '' : '', classNames: namesOf(waiting.map((t) => t.classData)) } : null;
}

// ── The Festival Stall packs up before this class meets again ──
const STALL_SEEN = 'gcq-stall-goodbye';
let stallAsked = '';
function festivalStall(view, now, openTab) {
    const festival = view?.inLesson && getActiveFestival(now);
    if (!festival) return null;
    const s = schedule();
    const { year, month, day } = festival.end;
    if (!isLastLessonBy(now, new Date(year, month - 1, day), (d) => utils.doesClassMeetOnDate(view.cls.id, d, s.classes, s.overrides, s.holidays, s.endDates))) return null;
    // One visit to the Market is enough: whether they buy is their own affair.
    const key = `${festival.festivalId}|${view.cls.id}`;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(STALL_SEEN) || '[]'); } catch { /* storage blocked */ }
    if (!Array.isArray(seen)) seen = [];
    if (openTab === 'shop-tab' && !seen.includes(key)) {
        seen = [...seen, key].slice(-40);
        try { localStorage.setItem(STALL_SEEN, JSON.stringify(seen)); } catch { /* storage blocked */ }
    }
    if (seen.includes(key)) return null;
    if (stallAsked !== key) {
        stallAsked = key;
        import('../db/listeners.js').then((m) => m.ensureShopItemsListener()).then(refreshSoon).catch(quietly('dockReminders: stall'));
    }
    const stocked = list('currentShopItems').some((i) => i.league === view.cls.questLevel && i.festivalId === festival.festivalId && isVisibleFestivalShopItem(i));
    return stocked ? { festivalName: festival.name } : null;
}

// ── The other classes have travelled on ──
function race(view, now, openTab) {
    // Only the map tells the race, so only where there is a map; and not while it is being watched.
    if (!view?.inLesson || openTab === 'class-leaderboard-tab' || document.body.classList.contains('gcq-mobile')) return null;
    if (!matchMedia('(min-width: 1024px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const league = view.cls.questLevel;
    const seen = lastSeen({ id: view.cls.id, lesson: true }, league, { now });
    const scores = list('allStudentScores');
    const roster = Map.groupBy ? Map.groupBy(list('allStudents'), (s) => s.classId) : null;
    const standings = list('allSchoolClasses').filter((c) => c.questLevel === league).map((c) => {
        const road = getClassQuestProgressData(c, roster ? roster.get(c.id) || [] : null, scores);
        const up = completedThisMonth(c, now);
        return {
            key: encodeURIComponent(String(c.id)), stars: road.liveMonthlyStars, mine: c.id === view.cls.id, up,
            reach: up ? Math.min(BEYOND_MAX, Math.max(BEYOND_FROM, road.reach)) : road.pct
        };
    });
    return raceCallsTheClass(standings, seen, { now }) ? { className: view.cls.name, first: !seen } : null;
}

// ── Keeping up ──
const openTabNow = () => document.querySelector('.app-tab:not(.hidden)')?.id || '';

/** Looks at everything again. `openTab` = the tab that is opening, when the caller knows better. */
export function refreshDockReminders(openTab = openTabNow()) {
    const now = new Date();
    const view = classInView(now);
    const say = (kind, look) => {
        let facts = null;
        try { facts = look(); } catch (err) { quietly(`dockReminders: ${kind}`)(err); }
        setCloudSign(kind, facts);
    };
    say('treasure', () => treasure(now));
    say('wheel', () => wheel(view, now));
    say('page', blankPage);
    say('paper', unmarkedPaper);
    say('stall', () => festivalStall(view, now, openTab));
    say('race', () => race(view, now, openTab));
}

let soon = 0;
function refreshSoon() {
    if (soon || document.hidden) return;
    soon = setTimeout(() => { soon = 0; refreshDockReminders(); }, 700);
}

let started = false;
export function startDockReminders() {
    // Another teacher may have signed in on this page: nothing learned before counts.
    spun.clear(); papers.clear(); stallAsked = '';
    if (!started) {
        started = true;
        state.subscribe(['allSchoolClasses', 'allStudents', 'allStudentScores', 'allAdventureLogs', 'allQuestEvents', 'allQuestAssignments', 'currentShopItems'], refreshSoon);
        window.addEventListener('gcq:class-selected', refreshSoon);
        window.addEventListener('gcq:tab-opened', (e) => refreshDockReminders(e.detail?.tabId));
        window.addEventListener('gcq:wheel-spun', (e) => {
            spun.set(`${e.detail?.classId}|${utils.getTodayDateString()}`, { value: true, at: Date.now() });
            refreshSoon();
        });
        document.addEventListener('visibilitychange', refreshSoon);
        setInterval(refreshSoon, TICK_MS);
    }
    refreshSoon();
}
