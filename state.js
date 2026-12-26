import { getTodayDateString, getClassesOnDay, findLessonClassWithGrace, setSchoolLessonRhythm } from "./utils.js";
import {
    getDefaultSchoolYearState,
    getDefaultSchoolYears,
    isSchoolYearAwaitingOpen,
    normalizeSchoolYearState
} from "./utils/schoolYear.js";
import { setSchoolYearOpeningDay } from "./utils/schoolYearOpening.mjs";
import { setSchoolCalendarSource, setSchoolCalendarMilestones, toIsoDay } from "./utils/schoolCalendar.mjs";
import { applyMovableNamedays } from "./features/namedayCalendar.mjs";
import { historySignature, staleHistoryIds } from "./features/finishedMonthsCore.mjs";
import { trustedStore } from "./utils/deviceCache.js";

// --- Internal State Store ---
let state = {};
let sessionRevision = 0;
export const getSessionRevision = () => sessionRevision;

function getCalendarDefaultDate() {
    return new Date();
}

// --- Default State Function ---
function getDefaultState() {
    return {
        currentUserId: null,
        currentTeacherName: null,
        teacherHero: null, // the teacher's own Quest Master: { v, look, portrait } (features/teacherHero)
        currentUserRole: "teacher",
        currentUserProfile: null,
        teacherSettings: {},
        schoolYearState: getDefaultSchoolYearState(),
        allSchoolYears: getDefaultSchoolYears(),
        currentRolloverJob: null,
        schoolName: null,
        schoolSettingsLoaded: false,
        schoolWeatherLocation: null,
        schoolAssessmentDefaults: null,
        schoolAssessmentNoneMigrated: false,
        currentParentSnapshot: null,
        currentParentHomework: [],
        currentCommunicationThreads: [],
        currentCommunicationMessages: [],
        currentCommunicationThreadId: null,
        secretaryView: {
            classFilter: "",
            studentFilter: "",
            communicationStatus: "open",
            activeTab: "home",
            schoolSubTab: "classes",
            adminSubTab: "registry",
            messageView: "inbox",
            gradesPage: 0,
            gradesSearch: "",
            gradesBoardSubTab: "scroll",
            selectedClassId: "",
            classPulseSubTab: "overview",
            selectedGradingClassId: "",
        },
        parentView: {
            activeTab: "home",
            homeworkView: "list",
            selectedHomeworkId: null,
            messageView: "inbox",
            messageType: "general",
        },
        allTeachersClasses: [],
        allSchoolClasses: [],
        allStudents: [],
        allStudentScores: [],
        allAwardLogs: [],
        allAdventureLogs: [],
        allQuestEvents: [],
        allQuestAssignments: [],
        allWrittenScores: [],
        allAttendanceRecords: [], // Keeps recent/real-time records
        allScheduleOverrides: [],
        allHeroChronicleNotes: [],
        allEmberOaths: [],
        unsubscribeEmberOaths: () => {},
        hasLoadedEmberOaths: false,
        schoolHolidayRanges: [], // Closures: built-in school calendar merged with the School Office's breaks
        schoolHolidayRangesRaw: [], // The stored school_settings ranges (breaks + calendar choices)
        hasLoadedCalendarHistory: false, // NEW: Track if we have history
        hasLoadedCompletedStories: false,
        hasLoadedHeroChronicleNotes: false,
        hasLoadedShopItems: false,

        // UI Selection States
        globalSelectedClassId: null, // Don't persist - always use smart selector on load
        reigningHero: null, // Stores the student object of the last crowned hero
        // Never hydrate from localStorage: leaderboards stay “no league” until a class is
        // chosen (header) or set by schedule sync (setGlobalSelectedClass).
        globalSelectedLeague: null,
        isProgrammaticSelection: false,
        /** When true, Home may switch class by schedule. Always on at session start; a manual class pick turns it off until Follow today's schedule is tapped again. */
        classFollowSchedule: true,
        /** Leaderboard tabs only: peek another league without changing global class. */
        leaderboardLeagueOverride: null,

        // Feature Specific States
        ceremonyState: {
            isActive: false,
            type: null,
            league: null,
            monthKey: null,
            data: [],
            step: -1,
            isFinalShowdown: false,
        },
        todaysAwardLogs: {},
        todaysStars: {},
        todaysStarsDate: getTodayDateString(),
        currentManagingClassId: null,
        studentLeaderboardView: "class",
        studentStarMetric: "monthly",
        studentLeaderboardDisplay: "individual", // 'individual' | 'guild'
        allGuildScores: {},
        allGuildScoresLoaded: false,
        guildChampions: {}, // keyed by guildId → { studentId, studentName, avatar, monthlyStars }
        fortuneWheelLog: [], // Recent wheel results for current viewed class
        unsubscribeFortuneWheelLog: () => {},
        currentlySelectedDayCell: null,
        currentLogFilter: { classId: null, month: "" },
        currentStoryData: {},
        unsubscribeStoryData: {},
        storyWeaverLockedWord: null,
        allCompletedStories: [],
        currentStorybookAudio: null,
        avatarMakerData: {
            studentId: null,
            creature: null,
            color: null,
            accessory: null,
            generatedImage: null,
        },

        // Calendar & Attendance Views
        calendarCurrentDate: getCalendarDefaultDate(),
        attendanceViewDate: new Date(), // NEW: Tracks the month being viewed in the chronicle
        // Wallpaper Mode State
        wallpaperQuoteCache: null,
        wallpaperQuoteLastFetch: 0,

        // Unsubscribe functions
        unsubscribeClasses: () => {},
        unsubscribeStudents: () => {},
        unsubscribeStudentScores: () => {},
        unsubscribeTodaysStars: () => {},
        unsubscribeAwardLogs: () => {},
        unsubscribeQuestEvents: () => {},
        unsubscribeAdventureLogs: () => {},
        unsubscribeQuestAssignments: () => {},
        unsubscribeCompletedStories: () => {},
        unsubscribeWrittenScores: () => {},
        unsubscribeAttendance: () => {},
        unsubscribeScheduleOverrides: () => {},
        unsubscribeHeroChronicleNotes: () => {},
        allQuestBounties: [], // Store bounties
        currentShopItems: [], // Store this month's shop items
        unsubscribeQuestBounties: () => {}, // Listener unsubscribe
        unsubscribeSchoolSettings: () => {}, // Listener for settings
        unsubscribeSchoolYearState: () => {},
        unsubscribeSchoolYears: () => {},
        unsubscribeRolloverJob: () => {},
        unsubscribeTeacherSettings: () => {}, // Listener for the current teacher's profile doc (schoolYearSettings, etc.)
        unsubscribeGuildScores: () => {},
        unsubscribeGuildChampions: () => {},
        unsubscribeParentSnapshot: () => {},
        unsubscribeParentHomework: () => {},
        unsubscribeCommunicationThreads: () => {},
        unsubscribeCommunicationMessages: () => {},
        unsubscribeShopItems: () => {},
    };
}

// --- Initialize State ---
state = getDefaultState();

// --- Subscriptions (lightweight pub/sub) ---
// Used by UI surfaces (e.g., modals) that need to live-update while open.
const _subscribers = new Map(); // key -> Set<Function>

function _notify(key) {
    const set = _subscribers.get(key);
    if (!set || set.size === 0) return;
    // Copy to avoid mutation during iteration
    [...set].forEach((cb) => {
        try {
            cb(state[key]);
        } catch (err) {
            console.warn("state subscriber error:", err);
        }
    });
}

/**
 * Subscribe to changes for one or more state keys.
 * @param {string|string[]} keys
 * @param {(value:any)=>void} callback
 * @returns {()=>void} unsubscribe
 */
export function subscribe(keys, callback) {
    const list = Array.isArray(keys) ? keys : [keys];
    for (const key of list) {
        if (!_subscribers.has(key)) _subscribers.set(key, new Set());
        _subscribers.get(key).add(callback);
    }
    return () => {
        for (const key of list) {
            const set = _subscribers.get(key);
            if (!set) continue;
            set.delete(callback);
            if (set.size === 0) _subscribers.delete(key);
        }
    };
}

// --- Core Functions ---

export function get(key) {
    return state[key];
}

export function set(key, value) {
    if (key in state) {
        state[key] = value;
        _notify(key);
    } else {
        console.warn(`Attempted to set unknown state key: ${key}`);
    }
}

export function resetState() {
    const defaults = getDefaultState();
    Object.keys(state).forEach((key) => {
        if (key.startsWith("unsubscribe") && typeof state[key] === "function") {
            state[key]();
        }
    });
    state = defaults;
    sessionRevision++;
}

// --- Individual Setters ---

export function setCurrentUserId(id) {
    state.currentUserId = id;
}
export function setCurrentTeacherName(name) {
    state.currentTeacherName = name;
}
export function setCurrentUserRole(role) {
    state.currentUserRole = role || "teacher";
}
export function setCurrentUserProfile(profile) {
    state.currentUserProfile = profile || null;
}
export function setTeacherSettings(settings) {
    state.teacherSettings = settings || {};
    _syncSchoolCalendarMilestones();
    _notify("teacherSettings");
}
export function setUnsubscribeTeacherSettings(func) {
    state.unsubscribeTeacherSettings = func;
}
export function setSchoolYearState(nextState) {
    state.schoolYearState = normalizeSchoolYearState(nextState);
    _notify("schoolYearState");
    _syncSchoolYearOpeningDay();
}
export function setAllSchoolYears(years) {
    state.allSchoolYears = Array.isArray(years) && years.length
        ? years
        : getDefaultSchoolYears();
    _notify("allSchoolYears");
    _syncSchoolYearOpeningDay();
}
export function setCurrentRolloverJob(job) {
    state.currentRolloverJob = job || null;
    _notify("currentRolloverJob");
}
export function getActiveSchoolYearKey() {
    return normalizeSchoolYearState(state.schoolYearState).activeYearKey;
}
export function getNextSchoolYearKey() {
    return normalizeSchoolYearState(state.schoolYearState).nextYearKey;
}
export function getActiveSchoolYearDefinition() {
    const activeYearKey = getActiveSchoolYearKey();
    return state.allSchoolYears.find((year) => year.id === activeYearKey) || null;
}
export function getActiveSchoolYearStartDate() {
    const value = getActiveSchoolYearDefinition()?.startsAt;
    const date = value ? new Date(`${value}T00:00:00`) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
}

// The active school year's opening day bounds every class-day calculation
// (attendance register, Quest Calendar, ceremonies). See utils/schoolYearOpening.mjs.
// While the year is sealed/between years the active year key already points at NEXT
// year, whose start date lies in the future — applying it then would blank out the
// just-finished year, so the bound only applies once the year is open.
function _syncSchoolYearOpeningDay() {
    _syncSchoolCalendarMilestones();
    if (isSchoolYearAwaitingOpen(state.schoolYearState)) {
        setSchoolYearOpeningDay(null);
        return;
    }
    setSchoolYearOpeningDay(getActiveSchoolYearStartDate());
}
// The Quest Calendar marks the year's first lesson day and this teacher's last one.
function _syncSchoolCalendarMilestones() {
    const open = !isSchoolYearAwaitingOpen(state.schoolYearState);
    const ends = Object.values(state.teacherSettings?.schoolYearSettings?.classEndDates || {})
        .map((value) => toIsoDay(value))
        .filter(Boolean)
        .sort();
    setSchoolCalendarMilestones({
        first: open ? toIsoDay(getActiveSchoolYearStartDate()) : "",
        last: open ? ends[ends.length - 1] || "" : "",
    });
}
export function getActiveSchoolYearEndDate() {
    const definition = getActiveSchoolYearDefinition();
    const value = definition?.endsAt || definition?.closeAvailableAt;
    if (!value) return null;
    const isoValue = /^\d{2}-\d{2}-\d{4}$/.test(value)
        ? `${value.slice(6)}-${value.slice(3, 5)}-${value.slice(0, 2)}`
        : value;
    const date = new Date(`${isoValue}T23:59:59`);
    return !Number.isNaN(date.getTime()) ? date : null;
}
export function setSchoolName(name) {
    state.schoolName = name || null;
}
export function setSchoolSettingsLoaded(loaded) {
    state.schoolSettingsLoaded = loaded === true;
}
export function setSchoolWeatherLocation(location) {
    const previousName = state.schoolWeatherLocation?.name || "";
    state.schoolWeatherLocation = location || null;
    // The town decides its patron saint's day off, so the calendar follows the location.
    if ((location?.name || "") !== previousName) _syncSchoolCalendar();
}
export function setSchoolAssessmentDefaults(defaults) {
    state.schoolAssessmentDefaults = defaults || null;
}
export function setSchoolAssessmentNoneMigrated(migrated) {
    state.schoolAssessmentNoneMigrated = migrated === true;
}
export function setCurrentParentSnapshot(snapshot) {
    state.currentParentSnapshot = snapshot || null;
}
export function setCurrentParentHomework(items) {
    state.currentParentHomework = items || [];
}
export function setCurrentCommunicationThreads(threads) {
    state.currentCommunicationThreads = threads || [];
}
export function setCurrentCommunicationMessages(messages) {
    state.currentCommunicationMessages = messages || [];
}
export function setCurrentCommunicationThreadId(id) {
    state.currentCommunicationThreadId = id || null;
}
export function setSecretaryView(next) {
    state.secretaryView = { ...state.secretaryView, ...(next || {}) };
}
export function setParentView(next) {
    state.parentView = { ...state.parentView, ...(next || {}) };
}
// Names are interpolated into HTML templates across the app. Neutralising the
// characters that can open a tag or break out of a quoted attribute keeps a
// crafted class/student name from injecting markup anywhere it is rendered.
const UNSAFE_NAME_CHARS = /[<>"]/g;
const SAFE_NAME_REPLACEMENTS = { "<": "\u2039", ">": "\u203A", '"': "\u201D" };
export function toSafeDisplayName(value) {
    if (typeof value !== "string" || !/[<>"]/.test(value)) return value;
    return value.replace(UNSAFE_NAME_CHARS, (ch) => SAFE_NAME_REPLACEMENTS[ch]);
}
function withSafeNames(items) {
    if (!Array.isArray(items)) return items;
    let changed = false;
    const next = items.map((item) => {
        if (!item || typeof item.name !== "string" || !/[<>"]/.test(item.name)) return item;
        changed = true;
        return { ...item, name: toSafeDisplayName(item.name) };
    });
    return changed ? next : items;
}
export function setAllTeachersClasses(classes) {
    state.allTeachersClasses = withSafeNames(classes);
}
export function setAllSchoolClasses(classes) {
    state.allSchoolClasses = withSafeNames(classes);
    setSchoolLessonRhythm(state.allSchoolClasses);
    _notify("allSchoolClasses");
}
export function setAllStudents(students) {
    state.allStudents = applyMovableNamedays(withSafeNames(students));
    updateReigningHero();
    _notify("allStudents");
}
export function setAllStudentScores(scores) {
    state.allStudentScores = scores;
    _notify("allStudentScores");
}
export function setAllAwardLogs(logs) {
    if (state.allAwardLogs === logs) return;
    state.allAwardLogs = logs;
    // Hero Seals, The Great Rescue, the Campfire "ready" badges and the Scholar's Folio listen for this.
    _notify("allAwardLogs");
}
export function setAllAdventureLogs(logs) {
    state.allAdventureLogs = logs;
    updateReigningHero();
    _notify("allAdventureLogs");
}
export function setAllQuestEvents(events) {
    state.allQuestEvents = events;
}
export function setAllQuestAssignments(assignments) {
    state.allQuestAssignments = assignments;
}
export function setAllWrittenScores(scores) {
    state.allWrittenScores = scores;
}
export function setAllAttendanceRecords(records) {
    state.allAttendanceRecords = records;
    _notify("allAttendanceRecords");
}
export function setAllScheduleOverrides(overrides) {
    state.allScheduleOverrides = overrides;
}
export function setAllHeroChronicleNotes(notes) {
    state.allHeroChronicleNotes = notes;
    _notify("allHeroChronicleNotes");
}
// school_settings/holidays `ranges` holds the School Office's own breaks plus its calendar
// choices. Every screen reads the merged result (built-in Greek school calendar + those
// breaks, never overlapping) from state.schoolHolidayRanges. See utils/schoolCalendar.mjs.
export function setSchoolHolidayRanges(ranges) {
    state.schoolHolidayRangesRaw = Array.isArray(ranges) ? ranges : [];
    _syncSchoolCalendar();
}
function _syncSchoolCalendar() {
    const calendar = setSchoolCalendarSource(state.schoolHolidayRangesRaw || [], {
        locationName: state.schoolWeatherLocation?.name || "",
    });
    state.schoolHolidayRanges = calendar.ranges;
    _notify("schoolHolidayRanges");
}
export function setUnsubscribeSchoolSettings(func) {
    state.unsubscribeSchoolSettings = func;
}
export function setUnsubscribeSchoolYearState(func) {
    state.unsubscribeSchoolYearState = func;
}
export function setUnsubscribeSchoolYears(func) {
    state.unsubscribeSchoolYears = func;
}
export function setUnsubscribeRolloverJob(func) {
    state.unsubscribeRolloverJob = func;
}
export function setHasLoadedCalendarHistory(val) {
    state.hasLoadedCalendarHistory = val;
}
export function setHasLoadedCompletedStories(val) {
    state.hasLoadedCompletedStories = val;
}
export function setHasLoadedHeroChronicleNotes(val) {
    state.hasLoadedHeroChronicleNotes = val;
}
export function setHasLoadedShopItems(val) {
    state.hasLoadedShopItems = val;
}

function getSelectedClassLeague(classId = state.globalSelectedClassId) {
    if (!classId) return null;

    const selectedClass =
        state.allSchoolClasses.find((candidate) => candidate.id === classId) ||
        state.allTeachersClasses.find((candidate) => candidate.id === classId);

    return selectedClass?.questLevel || null;
}

export function getLeaderboardEffectiveLeague() {
    const override = state.leaderboardLeagueOverride;
    if (override) return override;

    // The header picker is populated from allTeachersClasses. During startup that
    // collection can be ready before allSchoolClasses, so derive the league from
    // the selected class itself instead of relying only on the mirrored value.
    return getSelectedClassLeague() || state.globalSelectedLeague;
}

export function setLeaderboardLeagueOverride(league) {
    // The header class's own league is no detour: the board simply follows the class again.
    state.leaderboardLeagueOverride = league && league !== getSelectedClassLeague() ? league : null;
    import("./ui/tabs/index.js").then((tabs) => {
        tabs.updateAllLeagueSelectors(true);
        const activeTabId =
            localStorage.getItem("quest_last_active_tab") || "about-tab";
        if (activeTabId === "class-leaderboard-tab")
            tabs.renderClassLeaderboardTab();
        else if (activeTabId === "student-leaderboard-tab")
            tabs.renderStudentLeaderboardTab();
    });
}

/** When enabled, Home may auto-switch class by time; manual picks disable until re-enabled from header. Session-only (always on at open). */
export function setClassFollowScheduleEnabled(enabled) {
    state.classFollowSchedule = !!enabled;
}

/** Tells listeners (e.g. the Today's Page notice) that the header class changed. */
function announceClassSelected(previousClassId) {
    const classId = state.globalSelectedClassId;
    if (previousClassId === classId || typeof window === "undefined") return;
    try {
        window.dispatchEvent(new CustomEvent("gcq:class-selected", { detail: { classId, previousClassId } }));
    } catch { /* no DOM events here */ }
}

export function setGlobalSelectedClass(classId, isManual = false) {
    if (classId === state.globalSelectedClassId && !isManual) {
        // When the same class is selected programmatically, still allow re-render
        // if there's already a class selected (non-null) to refresh UI state.
        if (state.globalSelectedClassId === null) return;
    }

    state.leaderboardLeagueOverride = null;

    if (isManual) {
        state.classFollowSchedule = false;
    }

    const previousClassId = state.globalSelectedClassId;
    state.globalSelectedClassId = classId;
    announceClassSelected(previousClassId);
    // Don't persist class selection to localStorage - use smart selector on each load
    // if (classId) {
    //     localStorage.setItem('quest_last_class_id', classId);
    // } else {
    //     localStorage.removeItem('quest_last_class_id');
    // }

    updateReigningHero();
    if (classId) {
        const selectedLeague = getSelectedClassLeague(classId);
        state.globalSelectedLeague = selectedLeague;
        if (selectedLeague) {
            localStorage.setItem("quest_last_league", selectedLeague);
        } else {
            localStorage.removeItem("quest_last_league");
        }
    } else {
        // General view: do not keep a stale league from localStorage (leaderboards + tools should not imply a class).
        state.globalSelectedLeague = null;
        localStorage.removeItem("quest_last_league");
    }

    // DYNAMIC IMPORTS: Solves the circular dependency crash
    import("./ui/tabs/index.js")
        .then(async (tabs) => {
            tabs.updateAllClassSelectors(isManual);
            tabs.updateAllLeagueSelectors(isManual);
            await tabs.refreshVisibleTabForGlobalClassChange();
        })
        .catch((err) =>
            console.warn("setGlobalSelectedClass refresh failed:", err),
        );

    // Update bounties separately
    import("./ui/core/index.js").then((m) => m.renderActiveBounties());
}

export function setGlobalSelectedLeague(league, isManual = false) {
    if (league === state.globalSelectedLeague && !isManual) return;

    state.globalSelectedLeague = league;
    if (league) {
        localStorage.setItem("quest_last_league", league);
    } else {
        localStorage.removeItem("quest_last_league");
    }

    // When the league is manually changed, sync the class selection to the best
    // matching class in that league so all tabs stay consistent.
    if (isManual && league) {
        const todayString = getTodayDateString();
        const classEndDates =
            state.teacherSettings?.schoolYearSettings?.classEndDates || {};
        const classesToday = getClassesOnDay(
            todayString,
            state.allSchoolClasses,
            state.allScheduleOverrides,
            classEndDates,
        );
        const myLeagueClasses = classesToday.filter(
            (c) =>
                c.questLevel === league &&
                state.allTeachersClasses.some((tc) => tc.id === c.id),
        );
        // Prefer the class that's currently in session; fall back to the first one in the league
        const activeClass = findLessonClassWithGrace(myLeagueClasses);
        const bestClass = activeClass || myLeagueClasses[0] || null;

        const previousClassId = state.globalSelectedClassId;
        if (bestClass) {
            state.globalSelectedClassId = bestClass.id;
            localStorage.setItem("quest_last_class_id", bestClass.id);
        } else {
            state.globalSelectedClassId = null;
            localStorage.removeItem("quest_last_class_id");
        }
        announceClassSelected(previousClassId);
        updateReigningHero();
    }

    // DYNAMIC IMPORT
    import("./ui/tabs/index.js").then(async (tabs) => {
        tabs.updateAllLeagueSelectors(isManual);
        // Only sync class selectors when isManual — the class only changes on manual league picks.
        // Calling updateAllClassSelectors during a programmatic (auto) league set interferes with
        // the tab fade-out animation because the function checks the DOM for the visible tab, which
        // is still not hidden during the CSS transition.
        if (isManual) tabs.updateAllClassSelectors(isManual);
        await tabs.refreshVisibleTabForGlobalClassChange();
    });
}

export function setIsProgrammaticSelection(value) {
    state.isProgrammaticSelection = value;
}
export function setCeremonyState(newState) {
    state.ceremonyState = newState;
}
export function setTodaysAwardLogs(logs) {
    state.todaysAwardLogs = logs;
}
export function setTodaysStars(stars) {
    state.todaysStars = stars;
}
export function setTodaysStarsDate(date) {
    state.todaysStarsDate = date;
}
export function setCurrentManagingClassId(id) {
    state.currentManagingClassId = id;
}
export function setStudentLeaderboardView(view) {
    state.studentLeaderboardView = view;
}
export function setStudentStarMetric(metric) {
    state.studentStarMetric = metric;
}
export function setStudentLeaderboardDisplay(display) {
    state.studentLeaderboardDisplay = display;
}
export function setAllGuildScores(scores) {
    state.allGuildScores = scores;
    state.allGuildScoresLoaded = true;
    _notify("allGuildScores");
}
export function setCurrentlySelectedDayCell(cell) {
    state.currentlySelectedDayCell = cell;
}
export function setCurrentLogFilter(filter) {
    state.currentLogFilter = filter;
}
export function setCurrentStoryData(data) {
    state.currentStoryData = data;
}
export function setUnsubscribeStoryData(data) {
    state.unsubscribeStoryData = data;
}
export function setStoryWeaverLockedWord(word) {
    state.storyWeaverLockedWord = word;
}
export function setAllCompletedStories(stories) {
    state.allCompletedStories = stories;
}
export function setCurrentStorybookAudio(audio) {
    state.currentStorybookAudio = audio;
}
export function setAvatarMakerData(data) {
    state.avatarMakerData = data;
}
export function setAttendanceViewDate(date) {
    state.attendanceViewDate = date;
}

// Unsubscribe setters
export function setUnsubscribeClasses(func) {
    state.unsubscribeClasses = func;
}
export function setUnsubscribeStudents(func) {
    state.unsubscribeStudents = func;
}
export function setUnsubscribeStudentScores(func) {
    state.unsubscribeStudentScores = func;
}
export function setUnsubscribeTodaysStars(func) {
    state.unsubscribeTodaysStars = func;
}
export function setUnsubscribeAwardLogs(func) {
    state.unsubscribeAwardLogs = func;
}
export function setUnsubscribeQuestEvents(func) {
    state.unsubscribeQuestEvents = func;
}
export function setUnsubscribeAdventureLogs(func) {
    state.unsubscribeAdventureLogs = func;
}
export function setUnsubscribeQuestAssignments(func) {
    state.unsubscribeQuestAssignments = func;
}
export function setUnsubscribeCompletedStories(func) {
    state.unsubscribeCompletedStories = func;
}
export function setUnsubscribeWrittenScores(func) {
    state.unsubscribeWrittenScores = func;
}
export function setUnsubscribeAttendance(func) {
    state.unsubscribeAttendance = func;
}
export function setUnsubscribeScheduleOverrides(func) {
    state.unsubscribeScheduleOverrides = func;
}
export function setUnsubscribeHeroChronicleNotes(func) {
    state.unsubscribeHeroChronicleNotes = func;
}
export function setAllQuestBounties(bounties) {
    state.allQuestBounties = bounties;
}
export function setUnsubscribeQuestBounties(func) {
    state.unsubscribeQuestBounties = func;
}
export function setUnsubscribeGuildScores(func) {
    state.unsubscribeGuildScores = func;
}
export function setGuildChampions(champions) {
    state.guildChampions = champions;
    _notify("guildChampions");
}
export function setUnsubscribeGuildChampions(func) {
    state.unsubscribeGuildChampions = func;
}
export function setFortuneWheelLog(log) {
    state.fortuneWheelLog = log || [];
    _notify("fortuneWheelLog");
}
export function setUnsubscribeFortuneWheelLog(func) {
    state.unsubscribeFortuneWheelLog = func;
}
export function setCurrentShopItems(items) {
    state.currentShopItems = items;
    _notify("currentShopItems");
}
export function setUnsubscribeParentSnapshot(func) {
    state.unsubscribeParentSnapshot = func;
}
export function setUnsubscribeParentHomework(func) {
    state.unsubscribeParentHomework = func;
}
export function setUnsubscribeCommunicationThreads(func) {
    state.unsubscribeCommunicationThreads = func;
}
export function setUnsubscribeCommunicationMessages(func) {
    state.unsubscribeCommunicationMessages = func;
}
export function setUnsubscribeShopItems(func) {
    state.unsubscribeShopItems = func;
}

// Archived month totals already read: "school|year|month" -> { studentId: [signature, stars | null] }.
const monthTotals = new Map();
const monthTotalReads = new Map();

/**
 * Every child's archived stars for one month. A child's total is read again only when their
 * live record says an earlier month changed (features/finishedMonthsCore.mjs).
 */
export async function fetchMonthlyHistory(monthKey, options = {}) {
    const activeYearKey = options.schoolYearKey || getActiveSchoolYearKey();

    const contentEl = document.getElementById("history-modal-content");
    if (
        contentEl &&
        (contentEl.innerHTML.includes("Select a month") ||
            contentEl.innerHTML.includes("Choose a month"))
    ) {
        contentEl.innerHTML = `<p class="text-center text-gray-500"><i class="fas fa-spinner fa-spin mr-2"></i>Loading historical data...</p>`;
    }

    if (!activeYearKey) {
        throw new Error("School year unavailable; historical reads are blocked.");
    }
    const { PUBLIC_DATA_PATH } = await import("./utils/tenant.mjs");
    const cacheKey = `${PUBLIC_DATA_PATH}|${activeYearKey}|${monthKey}`;

    // Screens that ask for the same month together share one read.
    if (!monthTotalReads.has(cacheKey)) {
        monthTotalReads.set(cacheKey, readMonthTotals(cacheKey, monthKey, activeYearKey, PUBLIC_DATA_PATH)
            .finally(() => monthTotalReads.delete(cacheKey)));
    }
    try {
        return { ...(await monthTotalReads.get(cacheKey)) };
    } catch (error) {
        // Most screens show what they have; one that must not mistake "unread" for "no stars" asks to know.
        if (options.throwOnError) throw error;
        return {};
    }
}

async function readMonthTotals(cacheKey, monthKey, activeYearKey, dataRoot) {
    const storeKey = `gcq_month_totals_v1:${cacheKey}`;
    const remembered = { ...(monthTotals.get(cacheKey) || trustedStore.get(storeKey)) };
    // One read per student of this school (each history doc is named by its month), instead
    // of a collection-group query that would span every school in the project.
    const studentIds = [...new Set((get("allStudents") || []).map((student) => student?.id).filter(Boolean))];
    const scoresById = new Map((get("allStudentScores") || []).map((score) => [score.id, score]));
    try {
        const stale = staleHistoryIds(studentIds, scoresById, remembered);
        if (stale.length) {
            const { doc: docRef, getDoc, db } = await import("./firebase.js");
            const snaps = await Promise.all(stale.map((studentId) => getDoc(
                docRef(db, `${dataRoot}/student_scores/${studentId}/monthly_history/${monthKey}`)
            )));
            snaps.forEach((snap, index) => {
                const data = snap.exists() ? snap.data() : null;
                const mismatch = !data || data.schoolYearKey !== activeYearKey || data.month !== monthKey;
                // The signature from before the read: a change made meanwhile is read next time.
                const signature = snap.metadata?.fromCache ? null : historySignature(scoresById.get(stale[index]));
                remembered[stale[index]] = [signature, mismatch ? null : data.stars || 0];
            });
            // Before the live scores arrive nothing can vouch for a total, so nothing is kept.
            if (scoresById.size) {
                monthTotals.set(cacheKey, remembered);
                trustedStore.set(storeKey, remembered);
            }
        }
        return Object.fromEntries(studentIds
            .filter((id) => remembered[id] && remembered[id][1] !== null)
            .map((id) => [id, remembered[id][1]]));
    } catch (error) {
        console.error("Error fetching monthly history:", error);
        throw error;
    }
}

export function setReigningHero(hero) {
    state.reigningHero = hero;
}

function updateReigningHero() {
    const classId = state.globalSelectedClassId;
    if (!classId || !state.allAdventureLogs.length) {
        state.reigningHero = null;
        return;
    }

    // Φιλτράρισμα και ταξινόμηση για να βρούμε το πιο πρόσφατο Log
    const logs = [...state.allAdventureLogs]
        .filter((l) => l.classId === classId)
        .sort(
            (a, b) =>
                (b.createdAt?.toMillis?.() || 0) -
                (a.createdAt?.toMillis?.() || 0),
        );

    if (logs.length > 0) {
        const latestLog = logs[0];
        if (latestLog.heroStudentId) {
            state.reigningHero =
                state.allStudents.find(
                    (s) =>
                        s.id === latestLog.heroStudentId &&
                        s.classId === classId,
                ) ||
                state.allStudents.find(
                    (s) => s.id === latestLog.heroStudentId,
                ) ||
                null;
            if (state.reigningHero) return;
        }

        const lastHeroName = latestLog.hero;
        state.reigningHero =
            state.allStudents.find(
                (s) => s.name === lastHeroName && s.classId === classId,
            ) || null;
    } else {
        state.reigningHero = null;
    }
}
