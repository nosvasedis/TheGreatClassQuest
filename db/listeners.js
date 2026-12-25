// /db/listeners.js

import { isTrainingAwardLog } from '../features/trainingGroundsCore.mjs';
import { isBonusOnlyAwardLog, isStarManagerAwardLog } from '../features/awardLogReasonMeta.js';
import {
  db,
  collection,
  query,
  where,
  onSnapshot as firebaseOnSnapshot,
  orderBy,
  doc,
  getDoc,
  limit,
  updateDoc
} from "../firebase.js";
import { isLegacyHeroClass, normalizeHeroClass } from "../features/heroClassNames.mjs";
import { buildTodaysStarsMap, changedTodaysStarIds } from "../features/awardPending.mjs";
import { canUseFeature } from "../utils/subscription.js";
import * as state from "../state.js";
import { getTodayDateString } from "../utils.js";
import {
    renderClassLeaderboardTab,
    renderManageClassesTab,
    renderAwardStarsTab,
    renderIdeasTabSelects,
    renderAdventureLogTab,
    renderStudentLeaderboardTab,
    renderManageStudentsTab,
    renderAwardStarsStudentList,
    renderCalendarTab,
    renderStarManagerStudentSelect,
    renderAdventureLog,
    refreshAdventureLogClassTools,
    updateAwardCardState,
    updateAwardBoonButtons,
} from "../ui/tabs/index.js";

// Scholar's Scroll loads when its tab (or a trial window) is first opened.
const scholarScroll = () => import("../features/scholarScroll.js");
const renderScholarsScrollTab = (...args) =>
    scholarScroll().then((m) => m.renderScholarsScrollTab(...args));
const renderTrialHistoryContent = (...args) =>
    scholarScroll().then((m) => m.renderTrialHistoryContent(...args));
import {
    updateStudentCardAttendanceState,
    findAndSetCurrentClass,
} from "../ui/core/index.js";
import { renderStoryArchive } from "../features/storyWeaver.js";
import { updateCeremonyStatus } from "../features/ceremonyStatus.js";
import * as utils from "../utils.js";
import { DEFAULT_SCHOOL_NAME } from "../constants.js";
import * as modals from "../ui/modals/index.js";
import { familiarDrawKey, refreshFamiliarSprites, renderFamiliarOptionsUi, scheduleFamiliarGrowthSweep } from "../features/familiars.js";
import { renderHomeTab } from "../features/home.js";
import { refreshSetupClassesList } from "../features/schoolSetup.js";
import {
    isActiveStudent,
    isActiveYearDoc,
    filterDocsForActiveYear,
    normalizeSchoolYearState,
    yearScopeClauses,
} from "../utils/schoolYear.js";
import { getLiveYearGoldFromAppState } from "../utils/yearGold.js";
import { cancelScheduledRenders, scheduleRender } from "../utils/renderScheduler.js";
import { getDeviceCacheChoice } from "../utils/deviceCache.js";
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { goldAmountHtml } from '../utils/goldCoin.js';

const OPEN_YEAR_CACHE_KEY = "gcq_open_school_years_v1";
const OPEN_YEAR_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
let activeListenerUserId = null;
let activeListenerIsSecretary = false;
let listenerSessionId = 0;
const featureListenerStarters = new Map();
const activeDataFeatures = new Set();
let shopItemsReadyPromise = null;
let resolveShopItemsReady = null;

function settleShopItemsReady(ready) {
    if (!resolveShopItemsReady) return;
    resolveShopItemsReady(Boolean(ready));
    resolveShopItemsReady = null;
}

const featureListenerCleanups = new Map([
    ["assessments", () => {
        state.get("unsubscribeWrittenScores")();
        state.setUnsubscribeWrittenScores(() => {});
    }],
    ["attendance", () => {
        state.get("unsubscribeAttendance")();
        state.setUnsubscribeAttendance(() => {});
    }],
    ["guilds", () => {
        state.get("unsubscribeGuildScores")();
        state.get("unsubscribeGuildChampions")();
        state.setUnsubscribeGuildScores(() => {});
        state.setUnsubscribeGuildChampions(() => {});
    }],
    ["wheelLog", () => {
        state.get("unsubscribeFortuneWheelLog")();
        state.setUnsubscribeFortuneWheelLog(() => {});
    }],
]);

function registerFeatureListener(feature, starter) {
    featureListenerStarters.set(feature, starter);
}
export function activateDataFeature(feature) {
    const key = String(feature || "");
    if (!key || activeDataFeatures.has(key)) return false;
    const starter = featureListenerStarters.get(key);
    if (typeof starter !== "function") return false;
    activeDataFeatures.add(key);
    starter();
    return true;
}

export function deactivateDataFeature(feature) {
    const key = String(feature || "");
    if (!key || !activeDataFeatures.has(key)) return false;
    featureListenerCleanups.get(key)?.();
    activeDataFeatures.delete(key);
    return true;
}

function onSnapshot(target, onNext, onError) {
    const sessionId = listenerSessionId;
    return firebaseOnSnapshot(target, (snapshot) => {
        if (sessionId === listenerSessionId) onNext(snapshot);
    }, (error) => {
        if (sessionId === listenerSessionId && typeof onError === "function") onError(error);
    });
}

/**
 * Refresh the Guild Hall when it is open or opening. A tab fades in for a moment after it is
 * chosen, so "not hidden yet" must still count: data that lands then would otherwise be
 * dropped and the Hall would sit on its empty first paint.
 */
function requestGuildHallRefresh() {
    const tab = document.getElementById("guilds-tab");
    if (!tab) return;
    let opening = false;
    try { opening = localStorage.getItem("quest_last_active_tab") === "guilds-tab"; } catch { /* storage blocked */ }
    if (tab.classList.contains("hidden") && !opening) return;
    import("../ui/tabs/guilds.js").then((m) => m.requestGuildHallRender());
}

function wheelLogTime(entry) {
    if (typeof entry?.spunAt?.toMillis === "function") return entry.spunAt.toMillis();
    const value = entry?.spunAt;
    if (!value) return 0;
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
}

function scheduleHomeRender() {
    // The School Office never shows the teacher's Home; drawing it there costs a page turn its smoothness.
    if (activeListenerIsSecretary) return;
    const aboutTab = document.getElementById("about-tab");
    if (aboutTab?.classList.contains("hidden")) return;
    scheduleRender("home", renderHomeTab);
}

async function hydrateOpenSchoolYears(schoolYearState) {
    const ids = [...new Set([
        schoolYearState.activeYearKey,
        schoolYearState.nextYearKey,
    ].filter(Boolean))];
    if (!ids.length) {
        state.setAllSchoolYears([]);
        return;
    }

    if (getDeviceCacheChoice() === "trusted") {
        try {
            const cached = JSON.parse(localStorage.getItem(OPEN_YEAR_CACHE_KEY) || "null");
            if (cached?.savedAt && Date.now() - cached.savedAt < OPEN_YEAR_CACHE_TTL_MS && Array.isArray(cached.years)) {
                const cachedIds = new Set(cached.years.map((year) => year.id));
                if (ids.every((id) => cachedIds.has(id))) {
                    state.setAllSchoolYears(cached.years);
                    return;
                }
            }
        } catch (_) {
            // Browser cache is an optimization only.
        }
    }

    const snapshots = await Promise.all(ids.map((id) =>
        getDoc(doc(db, `${PUBLIC_DATA_PATH}/school_years`, id)),
    ));
    const years = snapshots
        .filter((snapshot) => snapshot.exists())
        .map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }));
    state.setAllSchoolYears(years);
    if (getDeviceCacheChoice() === "trusted") {
        try {
            localStorage.setItem(OPEN_YEAR_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), years }));
        } catch (_) {
            // Quota/privacy mode should never block startup.
        }
    }
}

function resolveListenerYearContext() {
    const schoolYearState = normalizeSchoolYearState(state.get("schoolYearState"));
    const activeYearKey = schoolYearState.activeYearKey;
    const enforceActiveYearQueries = Boolean(activeYearKey);
    return {
        activeYearKey,
        enforceActiveYearQueries,
        includeUntagged: false,
    };
}

function buildCompletedStoriesQuery(yearContext) {
    const { activeYearKey, enforceActiveYearQueries } = yearContext;
    return query(
        collection(db, `${PUBLIC_DATA_PATH}/completed_stories`),
        ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
        orderBy("completedAt", "desc"),
        limit(100),
    );
}

const heroClassMigrated = new Set();

/** Renamed hero classes (the Weaver is now the Vanguard): rewrite this teacher's students once. */
function migrateLegacyHeroClasses(docs, userId) {
    for (const snap of docs) {
        const data = snap.data();
        if (!isLegacyHeroClass(data.heroClass) || heroClassMigrated.has(snap.id)) continue;
        if (!userId || data.createdBy?.uid !== userId) continue;
        heroClassMigrated.add(snap.id);
        updateDoc(snap.ref, { heroClass: normalizeHeroClass(data.heroClass) })
            .catch((error) => console.warn("Hero class rename failed:", error));
    }
}

function buildHeroChronicleNotesQuery(userId, isSecretary, yearContext) {
    const { activeYearKey, enforceActiveYearQueries } = yearContext;
    if (isSecretary) {
        return query(
            collection(db, `${PUBLIC_DATA_PATH}/hero_chronicle_notes`),
            ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
        );
    }
    return query(
        collection(db, `${PUBLIC_DATA_PATH}/hero_chronicle_notes`),
        ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
        where("teacherId", "==", userId),
    );
}

// The leagues a teacher's classes are in: each league's stall is shared by all its classes.
function teacherStallLeagues() {
    return [...new Set((state.get("allTeachersClasses") || [])
        .filter((c) => String(c?.status || "").toLowerCase() !== "archived")
        .map((c) => String(c?.questLevel || "").trim())
        .filter(Boolean))].sort();
}

let shopItemsLeagueKey = "";

function buildShopItemsQuery(userId, isSecretary, yearContext) {
    const { activeYearKey, enforceActiveYearQueries } = yearContext;
    if (isSecretary) {
        return query(
            collection(db, `${PUBLIC_DATA_PATH}/shop_items`),
            ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
        );
    }
    // Every stall of the teacher's leagues (other teachers' too); visibleStallItems then keeps
    // the shared stall, or the teacher's own where a league is not shared yet.
    const leagues = teacherStallLeagues();
    if (leagues.length > 0 && leagues.length <= 30) {
        return query(
            collection(db, `${PUBLIC_DATA_PATH}/shop_items`),
            ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
            where("league", "in", leagues),
        );
    }
    return query(
        collection(db, `${PUBLIC_DATA_PATH}/shop_items`),
        ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
        where("teacherId", "==", userId),
    );
}

export function ensureCompletedStoriesListener() {
    if (state.get("hasLoadedCompletedStories")) return;
    const userId = activeListenerUserId || state.get("currentUserId");
    if (!userId) return;

    const yearContext = resolveListenerYearContext();
    const { activeYearKey, includeUntagged } = yearContext;

    state.setHasLoadedCompletedStories(true);
    state.setUnsubscribeCompletedStories(
        onSnapshot(
            buildCompletedStoriesQuery(yearContext),
            (snapshot) => {
                state.setAllCompletedStories(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                // The archive modal and the Story Weavers shelf both show these books.
                const isShown = (id) => {
                    const el = document.getElementById(id);
                    return Boolean(el && !el.classList.contains("hidden"));
                };
                if (isShown("story-archive-modal") || isShown("reward-ideas-tab")) {
                    renderStoryArchive();
                }
            },
            (error) =>
                console.error("Error listening to completed stories:", error),
        ),
    );
}

export function ensureHeroChronicleNotesListener() {
    if (state.get("hasLoadedHeroChronicleNotes")) return;
    const userId = activeListenerUserId || state.get("currentUserId");
    if (!userId) return;

    const isSecretary =
        activeListenerIsSecretary || state.get("currentUserRole") === "secretary";
    const yearContext = resolveListenerYearContext();
    const { activeYearKey, includeUntagged } = yearContext;

    state.setHasLoadedHeroChronicleNotes(true);
    state.setUnsubscribeHeroChronicleNotes(
        onSnapshot(
            buildHeroChronicleNotesQuery(userId, isSecretary, yearContext),
            (snapshot) => {
                state.setAllHeroChronicleNotes(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                const modal = document.getElementById("hero-chronicle-modal");
                if (modal && !modal.classList.contains("hidden")) {
                    const studentId = modal.dataset.studentId;
                    if (studentId) {
                        modals.renderHeroChronicleContent(studentId);
                    }
                }
            },
            (error) =>
                console.error(
                    "Error listening to hero chronicle notes:",
                    error,
                ),
        ),
    );
}

export function ensureShopItemsListener() {
    if (state.get("hasLoadedShopItems")) {
        const isSecretaryNow = activeListenerIsSecretary || state.get("currentUserRole") === "secretary";
        // A new class in another league: listen again so its stall comes in.
        if (isSecretaryNow || teacherStallLeagues().join("|") === shopItemsLeagueKey) {
            return shopItemsReadyPromise || Promise.resolve(true);
        }
        try { state.get("unsubscribeShopItems")?.(); } catch (_) { /* already closed */ }
        state.setHasLoadedShopItems(false);
    }
    const userId = activeListenerUserId || state.get("currentUserId");
    if (!userId) return Promise.resolve(false);

    const isSecretary =
        activeListenerIsSecretary || state.get("currentUserRole") === "secretary";
    const yearContext = resolveListenerYearContext();
    const { activeYearKey, includeUntagged } = yearContext;

    shopItemsReadyPromise = new Promise((resolve) => {
        resolveShopItemsReady = resolve;
    });
    const initialLoad = shopItemsReadyPromise;
    state.setHasLoadedShopItems(true);
    shopItemsLeagueKey = teacherStallLeagues().join("|");
    state.setUnsubscribeShopItems(
        onSnapshot(
            buildShopItemsQuery(userId, isSecretary, yearContext),
            async (snapshot) => {
                const { visibleStallItems } = await import("../utils/shopRestock.js");
                state.setCurrentShopItems(
                    visibleStallItems(
                        snapshot.docs
                            .map((d) => ({ id: d.id, ...d.data() }))
                            .filter((item) =>
                                isActiveYearDoc(item, activeYearKey, {
                                    includeUntagged,
                                }),
                            ),
                        isSecretary ? null : userId,
                    ),
                );
                // The first Market render must use the listener's real stock, even
                // when this snapshot lands while the tab transition is still hidden.
                settleShopItemsReady(true);
                const shopModal = document.getElementById("shop-modal");
                const shopTab = document.getElementById("shop-tab");
                const shopVisible =
                    (shopModal && !shopModal.classList.contains("hidden")) ||
                    (shopTab && !shopTab.classList.contains("hidden"));
                if (shopVisible) {
                    const { renderShopUI } = await import("../ui/core/shop.js");
                    renderShopUI();
                }
                const marketSection = document.querySelector('[data-options-section="market"]');
                if (marketSection && !marketSection.classList.contains('hidden')) {
                    const { renderMarketManagerUi } = await import("../ui/core/marketManager.js");
                    renderMarketManagerUi();
                }
            },
            (error) => {
                console.error("Error listening to shop items:", error);
                state.setHasLoadedShopItems(false);
                state.setUnsubscribeShopItems(() => {});
                settleShopItemsReady(false);
                shopItemsReadyPromise = null;
            },
        ),
    );
    return initialLoad;
}

function maybeRenderSecretaryPortal(tabKey) {
    const screen = document.getElementById("secretary-screen");
    if (!screen || screen.classList.contains("hidden")) return;
    import("../features/secretaryConsole.js").then((module) => {
        module.renderSecretaryConsole(tabKey);
    });
}

function maybeRenderParentPortal() {
    const screen = document.getElementById("parent-screen");
    if (!screen || screen.classList.contains("hidden")) return;
    import("../features/parentPortal.js").then((module) => {
        module.renderParentPortal();
    });
}

// Asks the server to rebuild the family summary (it skips the work if it is only minutes old).
// Older deployments without this function simply keep the last summary.
function requestFamilySnapshotRefresh() {
    return import("../utils/adminRuntime.js")
        .then((runtime) => runtime.refreshFamilySnapshot())
        .catch((error) => console.warn("Family summary refresh skipped:", error?.message || error));
}

export async function refreshParentPortalData() {
    const profile = state.get("currentUserProfile");
    const studentId = profile?.linkedStudentId;
    if (!studentId) return;
    await requestFamilySnapshotRefresh();
    const publicDataPath = PUBLIC_DATA_PATH;
    const snapshotRef = doc(db, `${publicDataPath}/parent_snapshots`, studentId);
    const snapshot = await getDoc(snapshotRef);
    state.setCurrentParentSnapshot(
        snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null,
    );
}

export function clearDataListeners() {
    window.dispatchEvent(new CustomEvent('gcq:campfire-reset'));
    state.get("unsubscribeEmberOaths")();
    state.set("unsubscribeEmberOaths", () => {});
    state.set("hasLoadedEmberOaths", false);
    state.set("allEmberOaths", []);
    listenerSessionId += 1;
    cancelScheduledRenders();
    if (window.genderCheckTimeout) {
        clearTimeout(window.genderCheckTimeout);
        window.genderCheckTimeout = null;
    }
    activeListenerUserId = null;
    activeListenerIsSecretary = false;
    featureListenerStarters.clear();
    activeDataFeatures.clear();
    state.get("unsubscribeClasses")();
    state.get("unsubscribeStudents")();
    state.get("unsubscribeStudentScores")();
    state.get("unsubscribeTodaysStars")();
    state.get("unsubscribeAwardLogs")();
    state.get("unsubscribeQuestEvents")();
    state.get("unsubscribeAdventureLogs")();
    state.get("unsubscribeQuestAssignments")();
    state.get("unsubscribeCompletedStories")();
    state.get("unsubscribeWrittenScores")();
    state.get("unsubscribeAttendance")();
    state.get("unsubscribeScheduleOverrides")();
    state.get("unsubscribeHeroChronicleNotes")();
    state.get("unsubscribeSchoolSettings")();
    state.get("unsubscribeSchoolYearState")();
    state.get("unsubscribeSchoolYears")();
    state.get("unsubscribeRolloverJob")();
    state.get("unsubscribeTeacherSettings")();
    state.get("unsubscribeQuestBounties")();
    state.get("unsubscribeGuildScores")();
    state.get("unsubscribeGuildChampions")();
    state.get("unsubscribeFortuneWheelLog")();
    state.get("unsubscribeParentSnapshot")();
    state.get("unsubscribeParentHomework")();
    state.get("unsubscribeCommunicationThreads")();
    state.get("unsubscribeCommunicationMessages")();
    state.get("unsubscribeShopItems")();
    state.setUnsubscribeShopItems(() => {});
    state.setHasLoadedShopItems(false);
    state.setCurrentShopItems([]);
    settleShopItemsReady(false);
    shopItemsReadyPromise = null;
}

if (typeof window !== "undefined" && !window.__GCQ_LISTENER_PAGE_LIFECYCLE__) {
    window.__GCQ_LISTENER_PAGE_LIFECYCLE__ = true;
    window.addEventListener("pagehide", clearDataListeners);
    window.addEventListener("pageshow", (event) => {
        // A page restored from the back-forward cache has intentionally detached
        // listeners. Reload once so it receives a fresh, single subscription set.
        if (event.persisted) window.location.reload();
    });
}

export function watchCommunicationThread(threadId) {
    state.get("unsubscribeCommunicationMessages")();
    state.setCurrentCommunicationThreadId(threadId || null);
    state.setCurrentCommunicationMessages([]);
    if (!threadId) return;

    const publicDataPath = PUBLIC_DATA_PATH;
    const messagesQuery = query(
        collection(db, `${publicDataPath}/communication_messages`),
        where("threadId", "==", threadId),
        orderBy("createdAt", "desc"),
    );
    state.setUnsubscribeCommunicationMessages(
        onSnapshot(
            messagesQuery,
            (snapshot) => {
                state.setCurrentCommunicationMessages(
                    snapshot.docs
                        .map((docSnap) => ({
                            id: docSnap.id,
                            ...docSnap.data(),
                        }))
                        .reverse(),
                );
                if (
                    !document
                        .getElementById("parent-screen")
                        ?.classList.contains("hidden")
                ) {
                    maybeRenderParentPortal();
                }
                if (
                    !document
                        .getElementById("secretary-screen")
                        ?.classList.contains("hidden")
                ) {
                    maybeRenderSecretaryPortal("messages");
                }
            },
            (error) =>
                console.error(
                    "Error listening to communication_messages:",
                    error,
                ),
        ),
    );
}

function subscribeCommunicationThreads({ userId, isSecretary = false }) {
    const publicDataPath = PUBLIC_DATA_PATH;
    const threadsQuery = isSecretary
        ? query(
              collection(db, `${publicDataPath}/communication_threads`),
              orderBy("lastMessageAt", "desc"),
          )
        : query(
              collection(db, `${publicDataPath}/communication_threads`),
              where("participantUids", "array-contains", userId),
              orderBy("lastMessageAt", "desc"),
          );

    state.setUnsubscribeCommunicationThreads(
        onSnapshot(
            threadsQuery,
            (snapshot) => {
                const threads = snapshot.docs.map((docSnap) => ({
                    id: docSnap.id,
                    ...docSnap.data(),
                }));
                state.setCurrentCommunicationThreads(threads);
                const activeThreadId = state.get(
                    "currentCommunicationThreadId",
                );
                if (!activeThreadId && threads[0]?.id) {
                    watchCommunicationThread(threads[0].id);
                } else if (
                    activeThreadId &&
                    !threads.find((item) => item.id === activeThreadId)
                ) {
                    watchCommunicationThread(threads[0]?.id || null);
                }
                if (
                    !document
                        .getElementById("parent-screen")
                        ?.classList.contains("hidden")
                ) {
                    maybeRenderParentPortal();
                }
                if (
                    !document
                        .getElementById("secretary-screen")
                        ?.classList.contains("hidden")
                ) {
                    maybeRenderSecretaryPortal("messages");
                }
            },
            (error) =>
                console.error(
                    "Error listening to communication_threads:",
                    error,
                ),
        ),
    );
}

export function setupParentSession(userId, profile, onInitialDataReady) {
    clearDataListeners();

    const publicDataPath = PUBLIC_DATA_PATH;
    const studentId = profile?.linkedStudentId;
    if (!studentId) {
        state.setCurrentParentSnapshot(null);
        state.setCurrentParentHomework([]);
        state.setCurrentCommunicationThreads([]);
        state.setCurrentCommunicationMessages([]);
        if (typeof onInitialDataReady === "function") onInitialDataReady();
        return;
    }

    let snapshotReady = false;
    let schoolSettingsReady = false;
    const maybeReady = () => {
        if (
            snapshotReady &&
            schoolSettingsReady &&
            typeof onInitialDataReady === "function"
        ) {
            onInitialDataReady();
        }
    };

    const parentSnapshotRef = doc(
        db,
        `${publicDataPath}/parent_snapshots`,
        studentId,
    );
    const homeworkQuery = query(
        collection(db, `${publicDataPath}/parent_homework`),
        where("studentId", "==", studentId),
        where("status", "==", "published"),
        orderBy("updatedAt", "desc"),
        limit(20),
    );
    const schoolSettingsQuery = doc(
        db,
        `${publicDataPath}/school_settings`,
        "holidays",
    );

    requestFamilySnapshotRefresh();

    state.setUnsubscribeParentSnapshot(
        onSnapshot(
            parentSnapshotRef,
            (snapshot) => {
                state.setCurrentParentSnapshot(
                    snapshot.exists()
                        ? { id: snapshot.id, ...snapshot.data() }
                        : null,
                );
                snapshotReady = true;
                maybeReady();
                maybeRenderParentPortal();
            },
            (error) =>
                console.error("Error listening to parent snapshot:", error),
        ),
    );

    state.setUnsubscribeParentHomework(
        onSnapshot(
            homeworkQuery,
            (snapshot) => {
                state.setCurrentParentHomework(
                    snapshot.docs.map((docSnap) => ({
                        id: docSnap.id,
                        ...docSnap.data(),
                    })),
                );
                maybeRenderParentPortal();
            },
            (error) =>
                console.error("Error listening to parent homework:", error),
        ),
    );

    state.setUnsubscribeSchoolSettings(
        onSnapshot(schoolSettingsQuery, (docSnapshot) => {
            state.setSchoolSettingsLoaded(true);
            if (docSnapshot.exists()) {
                const data = docSnapshot.data();
                state.setSchoolName(data.schoolName || null);
                state.setSchoolHolidayRanges(data.ranges || []);
                const weatherLocation = utils.normalizeWeatherLocation(
                    data.weatherLocation,
                );
                state.setSchoolWeatherLocation(weatherLocation);
                utils.setWeatherCoordinates(weatherLocation);
                document
                    .querySelectorAll("[data-school-name]")
                    .forEach((el) => {
                        el.textContent = data.schoolName || DEFAULT_SCHOOL_NAME;
                    });
            }
            schoolSettingsReady = true;
            maybeReady();
        }),
    );

    subscribeCommunicationThreads({ userId, isSecretary: false });
}

export async function setupDataListeners(
    userId,
    dateString,
    onInitialDataReady,
    options = {},
) {
    const isSecretary = options.role === "secretary";
    clearDataListeners();
    activeListenerUserId = userId;
    activeListenerIsSecretary = isSecretary;
    const setupSessionId = listenerSessionId;
    let initialReadyFired = false;
    let classesReady = false;
    let schoolSettingsReady = false;
    let schoolYearReady = false;
    let openYearRegistryReady = false;

    // --- Performance helpers ---
    // Returns true only if a tab element is currently visible (not hidden).
    // This lets listeners skip re-rendering tabs the user isn't looking at;
    // showTab() already re-renders on navigation so nothing is missed.
    function isTabVisible(tabId) {
        return !document.getElementById(tabId)?.classList.contains("hidden");
    }

    function maybeFireInitialReady() {
        if (
            typeof onInitialDataReady === "function" &&
            !initialReadyFired &&
            classesReady &&
            schoolSettingsReady &&
            schoolYearReady &&
            openYearRegistryReady
        ) {
            initialReadyFired = true;
            onInitialDataReady();
        }
    }
    const publicDataPath = PUBLIC_DATA_PATH;
    const schoolYearStateRef = doc(
        db,
        `${publicDataPath}/school_year_state`,
        "current",
    );
    const initialSchoolYearState = await new Promise((resolve) => {
        let initialSnapshotPending = true;
        state.setUnsubscribeSchoolYearState(
            onSnapshot(
                schoolYearStateRef,
                (snap) => {
                const prevState = normalizeSchoolYearState(
                    state.get("schoolYearState"),
                );
                const nextData = snap.exists() ? snap.data() : null;
                const nextState = normalizeSchoolYearState(nextData);
                state.setSchoolYearState(nextData);

                const yearScopeChanged =
                    prevState.activeYearKey !== nextState.activeYearKey ||
                    prevState.enforceActiveYearQueries !==
                        nextState.enforceActiveYearQueries;
                if (yearScopeChanged) {
                    state.setHasLoadedCalendarHistory(false);
                    state.setAllAwardLogs(
                        filterDocsForActiveYear(
                            state.get("allAwardLogs"),
                            nextState,
                        ),
                    );
                    if (isTabVisible("calendar-tab")) renderCalendarTab();
                }

                schoolYearReady = true;
                maybeFireInitialReady();
                scheduleHomeRender();
                requestGuildHallRefresh();
                if (isTabVisible("shop-tab")) {
                    import("../ui/core/shop.js").then((m) => m.initializeShopTab());
                }
                const secretaryScreen = document.getElementById("secretary-screen");
                if (secretaryScreen && !secretaryScreen.classList.contains("hidden")) {
                    maybeRenderSecretaryPortal("admin");
                }
                if (initialSnapshotPending) {
                    initialSnapshotPending = false;
                    resolve(nextState);
                }
                },
                (error) => {
                console.error("Error listening to school year state:", error);
                schoolYearReady = true;
                maybeFireInitialReady();
                if (initialSnapshotPending) {
                    initialSnapshotPending = false;
                    resolve(normalizeSchoolYearState(null));
                }
                },
            ),
        );
    });
    if (setupSessionId !== listenerSessionId) return;

    const activeYearKey = initialSchoolYearState.activeYearKey;
    if (!activeYearKey) {
        const error = new Error(
            "The active school-year configuration is unavailable. GCQ has kept local data read-only and did not start year-scoped queries.",
        );
        error.code = "gcq/school-year-unavailable";
        if (typeof options.onInitializationError === "function") {
            options.onInitializationError(error);
        } else {
            console.error(error);
        }
        return;
    }
    // A known active year is mandatory here. Never fall back to collection-wide
    // startup reads, because that would re-download archived school years.
    const enforceActiveYearQueries = true;
    const includeUntagged = false;

    void hydrateOpenSchoolYears(initialSchoolYearState)
        .catch((error) => console.warn("Could not load active/planned school-year definitions:", error))
        .finally(() => {
            if (setupSessionId !== listenerSessionId) return;
            openYearRegistryReady = true;
            maybeFireInitialReady();
        });

    // --- Teacher profile/settings doc (holds schoolYearSettings.classEndDates, grandCeremonyHistory, etc.) ---
    // The doc may not exist yet for first-time teachers; treat that as empty settings.
    // We don't gate maybeFireInitialReady() on this — it's a small, optional read.
    if (!isSecretary) {
        const teacherDocRef = doc(db, `${publicDataPath}/teachers`, userId);
        state.setUnsubscribeTeacherSettings(
            onSnapshot(
                teacherDocRef,
                (snap) => {
                    state.setTeacherSettings(snap.exists() ? snap.data() : {});
                    // Refresh Grand Guild Ceremony buttons since they depend on classEndDates.
                    import("../features/grandGuildCeremony.js")
                        .then((m) => m.updateCeremonyButtons?.())
                        .catch(() => {
                            /* feature may be lazy-loaded later */
                        });
                },
                (error) =>
                    console.error(
                        "Error listening to teacher settings:",
                        error,
                    ),
            ),
        );
    }

    // --- Time-bounded Definitions ---
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // --- Define Queries ---
    const classesQuery = enforceActiveYearQueries
        ? query(
              collection(db, `${publicDataPath}/classes`),
              where("schoolYearKey", "==", activeYearKey),
              where("status", "==", "active"),
          )
        : query(collection(db, `${publicDataPath}/classes`));
    const studentsQuery = enforceActiveYearQueries
        ? query(
              collection(db, `${publicDataPath}/students`),
              where("activeSchoolYearKey", "==", activeYearKey),
          )
        : query(collection(db, `${publicDataPath}/students`));
    const scoresQuery = enforceActiveYearQueries
        ? query(
              collection(db, `${publicDataPath}/student_scores`),
              where("activeSchoolYearKey", "==", activeYearKey),
          )
        : query(collection(db, `${publicDataPath}/student_scores`));
    const todaysStarsQuery = query(
        collection(db, `${publicDataPath}/today_stars`),
        where("teacherId", "==", userId),
        where("date", "==", dateString),
    );
    const questEventsQuery = enforceActiveYearQueries
        ? query(
              collection(db, `${publicDataPath}/quest_events`),
              where("schoolYearKey", "==", activeYearKey),
          )
        : query(collection(db, `${publicDataPath}/quest_events`));
    const questAssignmentsQuery = isSecretary
        ? query(
              collection(db, `${publicDataPath}/quest_assignments`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
          )
        : query(
              collection(db, `${publicDataPath}/quest_assignments`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
              where("createdBy.uid", "==", userId),
          );
    const overridesQuery = enforceActiveYearQueries
        ? query(
              collection(db, `${publicDataPath}/schedule_overrides`),
              where("schoolYearKey", "==", activeYearKey),
          )
        : query(collection(db, `${publicDataPath}/schedule_overrides`));
    const questBountiesQuery = isSecretary
        ? query(
              collection(db, `${publicDataPath}/quest_bounties`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
          )
        : query(
              collection(db, `${publicDataPath}/quest_bounties`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
              where("createdBy.uid", "==", userId),
          );
    const schoolSettingsQuery = doc(
        db,
        `${publicDataPath}/school_settings`,
        "holidays",
    );
    const guildScoresQuery = enforceActiveYearQueries
        ? query(
              collection(db, `${publicDataPath}/guild_scores`),
              ...yearScopeClauses(
                  enforceActiveYearQueries,
                  activeYearKey,
                  "activeSchoolYearKey",
              ),
          )
        : query(collection(db, `${publicDataPath}/guild_scores`));

    // --- Optimized Queries (Time-Bounded) ---

    // 1. Current Month Range for Award Logs (Real-time)
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const awardLogsQuery = query(
        collection(db, `${publicDataPath}/award_log`),
        ...(enforceActiveYearQueries
            ? [where("schoolYearKey", "==", activeYearKey)]
            : []),
        where("createdAt", ">=", startOfCurrentMonth),
        where("createdAt", "<", startOfNextMonth),
    );

    // 2. Adventure Logs (Last 30 days is fine, or match month)
    const adventureLogsQuery = query(
        collection(db, `${publicDataPath}/adventure_logs`),
        ...(enforceActiveYearQueries
            ? [where("schoolYearKey", "==", activeYearKey)]
            : []),
        where("createdAt", ">=", thirtyDaysAgo),
        orderBy("createdAt", "desc"),
    );

    // REVAMP: Attendance now only fetches the last 30 days real-time. Older data is fetched on demand.
    const attendanceQuery = isSecretary
        ? query(
              collection(db, `${publicDataPath}/attendance`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
              where("createdAt", ">=", thirtyDaysAgo),
          )
        : query(
              collection(db, `${publicDataPath}/attendance`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
              where("markedBy.uid", "==", userId),
              where("createdAt", ">=", thirtyDaysAgo),
          );

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    const threeMonthsAgoString = utils.getLocalIsoDateString(threeMonthsAgo);

    // orderBy("date","desc") is required so the secretary query uses the
    // schoolYearKey+date DESC composite index (range filters default to ASC).
    const writtenScoresQuery = isSecretary
        ? query(
              collection(db, `${publicDataPath}/written_scores`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
              where("date", ">=", threeMonthsAgoString),
              orderBy("date", "desc"),
          )
        : query(
              collection(db, `${publicDataPath}/written_scores`),
              ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
              where("teacherId", "==", userId),
              where("date", ">=", threeMonthsAgoString),
              orderBy("date", "desc"),
          );

    function applySchoolNameToDom(name) {
        const display = name || DEFAULT_SCHOOL_NAME;
        document.querySelectorAll("[data-school-name]").forEach((el) => {
            el.textContent = display;
        });
    }

    // --- Attach Listeners ---
    state.setUnsubscribeClasses(
        onSnapshot(
            classesQuery,
            (snapshot) => {
                const schoolClasses = snapshot.docs
                    .map((d) => ({
                        id: d.id,
                        ...d.data(),
                    }))
                    .filter((item) =>
                        isActiveYearDoc(item, activeYearKey, {
                            includeUntagged,
                        }),
                    );
                state.setAllSchoolClasses(schoolClasses);
                state.setAllTeachersClasses(
                    isSecretary
                        ? schoolClasses
                        : schoolClasses.filter(
                              (c) => c.createdBy?.uid === userId,
                          ),
                );
                classesReady = true;
                maybeFireInitialReady();
                refreshSetupClassesList();
                // Starfalls saved for a lesson: the nav star and the Scroll call follow the clock.
                if (schoolClasses.some((c) => Array.isArray(c.pendingStarfalls) && c.pendingStarfalls.length))
                    void import("../features/pendingStarfall.js")
                        .then((m) => m.refreshStarfallCues())
                        .catch((e) => console.warn("Starfall cues:", e));
                // Smart class selector — sets class + league only when classFollowSchedule
                // and a lesson is active (never “imply” a league from the clock alone).
                findAndSetCurrentClass();
                if (isTabVisible("class-leaderboard-tab"))
                    renderClassLeaderboardTab();
                if (isTabVisible("options-tab") || isTabVisible("my-classes-tab"))
                    renderManageClassesTab();
                if (isTabVisible("calendar-tab")) renderCalendarTab();
                if (isTabVisible("award-stars-tab"))
                    renderAwardStarsTab({ preserveStudentOrder: true });
                if (isTabVisible("reward-ideas-tab")) renderIdeasTabSelects();
                if (isTabVisible("adventure-log-tab")) renderAdventureLogTab();
                if (isTabVisible("scholars-scroll-tab"))
                    void renderScholarsScrollTab().catch((e) =>
                        console.warn("Scholar scroll render:", e),
                    );
                if (
                    document.getElementById("options-tab") &&
                    !document
                        .getElementById("options-tab")
                        .classList.contains("hidden")
                ) {
                    renderStarManagerStudentSelect();
                    renderFamiliarOptionsUi();
                }
                updateCeremonyStatus();
                scheduleHomeRender();
                if (isSecretary) {
                    maybeRenderSecretaryPortal("school");
                    maybeRenderSecretaryPortal("home");
                }
            },
            (error) => console.error("Error listening to classes:", error),
        ),
    );

    state.setUnsubscribeStudents(
        onSnapshot(
            studentsQuery,
            (snapshot) => {
                migrateLegacyHeroClasses(snapshot.docs, userId);
                const allStudents = snapshot.docs
                    .map((doc) => {
                        const data = doc.data();
                        return {
                            id: doc.id,
                            ...data,
                            ...(isLegacyHeroClass(data.heroClass) ? { heroClass: normalizeHeroClass(data.heroClass) } : {}),
                        };
                    })
                    .filter((item) =>
                        isActiveStudent(item, activeYearKey, {
                            includeUntagged,
                        }),
                    );
                state.setAllStudents(
                    allStudents.sort((a, b) => a.name.localeCompare(b.name)),
                );
                requestGuildHallRefresh();
                if (isTabVisible("student-leaderboard-tab"))
                    renderStudentLeaderboardTab();
                if (isTabVisible("class-leaderboard-tab"))
                    renderClassLeaderboardTab();
                if (isTabVisible("manage-students-tab"))
                    renderManageStudentsTab();
                // My Classes cards show each class's student count.
                if (isTabVisible("options-tab")) renderManageClassesTab();
                if (isTabVisible("award-stars-tab"))
                    renderAwardStarsStudentList(
                        state.get("globalSelectedClassId"),
                        false,
                    );
                if (isTabVisible("scholars-scroll-tab"))
                    void renderScholarsScrollTab(
                        state.get("globalSelectedClassId"),
                    ).catch((e) => console.warn("Scholar scroll render:", e));
                if (
                    document.getElementById("options-tab") &&
                    !document
                        .getElementById("options-tab")
                        .classList.contains("hidden")
                ) {
                    renderStarManagerStudentSelect();
                    renderFamiliarOptionsUi();
                }
                scheduleHomeRender();
                if (isSecretary) {
                    maybeRenderSecretaryPortal("school");
                    maybeRenderSecretaryPortal("home");
                }
            },
            (error) => console.error("Error listening to students:", error),
        ),
    );

    state.setUnsubscribeStudentScores(
        onSnapshot(
            scoresQuery,
            (snapshot) => {
                const allStudentScores = snapshot.docs
                    .map((doc) => ({
                        id: doc.id,
                        ...doc.data(),
                    }))
                    .filter((item) =>
                        isActiveYearDoc(item, activeYearKey, {
                            field: "activeSchoolYearKey",
                            includeUntagged,
                        }),
                    );
                const familiarKeysBefore = new Map(
                    (state.get("allStudentScores") || []).map((s) => [
                        s.id,
                        familiarDrawKey(s.familiar),
                    ]),
                );
                state.setAllStudentScores(allStudentScores);
                scheduleFamiliarGrowthSweep();
                // A hatch, an evolution or a new egg redraws that familiar everywhere at once
                // (Award Stars, projector, nests), on every device, without leaving the tab.
                allStudentScores.forEach((s) => {
                    if (!familiarKeysBefore.has(s.id)) return;
                    if (familiarKeysBefore.get(s.id) === familiarDrawKey(s.familiar)) return;
                    refreshFamiliarSprites(s.id, {
                        awardSlot: canUseFeature("familiars"),
                    });
                });
                snapshot.docChanges().forEach((change) => {
                    if (change.type === "added" || change.type === "modified") {
                        const scoreData = change.doc.data();
                        const studentId = change.doc.id;

                        const newMonthly = scoreData.monthlyStars || 0;
                        const newTotal = scoreData.totalStars || 0;

                        const monthlyEl = document.getElementById(
                            `monthly-stars-${studentId}`,
                        );
                        const totalEl = document.getElementById(
                            `total-stars-${studentId}`,
                        );
                        const newGold = getLiveYearGoldFromAppState(
                            { ...scoreData, totalStars: newTotal },
                            state,
                        );
                        const goldEl = document.getElementById(
                            `student-gold-display-${studentId}`,
                        );

                        if (goldEl && goldEl.innerText != newGold) {
                            goldEl.innerText = newGold;
                            // Trigger the CSS animation on the parent pill
                            const pill = goldEl.closest(".aw-purse");
                            if (pill) {
                                pill.classList.remove("coin-update-anim"); // Reset
                                void pill.offsetWidth; // Force reflow
                                pill.classList.add("coin-update-anim");
                            }
                        }

                        // Also update the shop gold display if this student is selected in the shop
                        const shopStudentSelect = document.getElementById(
                            "shop-student-select",
                        );
                        const shopGoldEl =
                            document.getElementById("shop-student-gold");
                        if (
                            shopGoldEl &&
                            shopStudentSelect &&
                            shopStudentSelect.value === studentId
                        ) {
                            shopGoldEl.innerHTML = goldAmountHtml(newGold);
                        }

                        if (monthlyEl && monthlyEl.textContent != newMonthly) {
                            monthlyEl.textContent = newMonthly;
                            const bubble = monthlyEl.closest(".aw-tally__item");
                            if (bubble) {
                                bubble.classList.add("counter-animate");
                                setTimeout(
                                    () =>
                                        bubble.classList.remove(
                                            "counter-animate",
                                        ),
                                    500,
                                );
                            }
                        }

                        if (totalEl && totalEl.textContent != newTotal) {
                            totalEl.textContent = newTotal;
                            const bubble = totalEl.closest(".aw-tally__item");
                            if (bubble) {
                                bubble.classList.add("counter-animate");
                                setTimeout(
                                    () =>
                                        bubble.classList.remove(
                                            "counter-animate",
                                        ),
                                    500,
                                );
                            }
                        }

                    }
                });

                const manageStudentsTab = document.getElementById(
                    "manage-students-tab",
                );
                if (
                    manageStudentsTab &&
                    !manageStudentsTab.classList.contains("hidden")
                ) {
                    renderManageStudentsTab();
                }

                requestGuildHallRefresh();
                if (isTabVisible("student-leaderboard-tab"))
                    renderStudentLeaderboardTab();
                if (isTabVisible("class-leaderboard-tab"))
                    renderClassLeaderboardTab();
                if (
                    document.getElementById("options-tab") &&
                    !document
                        .getElementById("options-tab")
                        .classList.contains("hidden")
                ) {
                    renderFamiliarOptionsUi();
                }

                // Update boon buttons in award tab when leaderboard changes
                updateAwardBoonButtons(state.get("globalSelectedClassId"));

                scheduleHomeRender();
            },
            (error) =>
                console.error("Error listening to student_scores:", error),
        ),
    );

    // School settings listener is set up below (line ~398) to avoid duplicate listeners
    // It handles holidays, school name, and weather location

    state.setUnsubscribeTodaysStars(
        onSnapshot(
            todaysStarsQuery,
            (snapshot) => {
                const awardStarsTab =
                    document.getElementById("award-stars-tab");
                const isTabVisible =
                    awardStarsTab &&
                    !awardStarsTab.classList.contains("hidden");
                const adventureLogTab =
                    document.getElementById("adventure-log-tab");
                const isAdventureLogVisible =
                    adventureLogTab &&
                    !adventureLogTab.classList.contains("hidden");
                // Rebuilt from every row (not patched per change), so a student with two
                // rows today (an old Welcome Back marker and the award) never loses the award
                // when one of them goes away.
                const previousTodaysStars = state.get("todaysStars") || {};
                const nextTodaysStars = buildTodaysStarsMap(
                    snapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
                );
                state.set("todaysStars", nextTodaysStars);
                if (isTabVisible) {
                    changedTodaysStarIds(previousTodaysStars, nextTodaysStars)
                        .forEach((studentId) => updateAwardCardState(studentId));
                }
                if (isAdventureLogVisible) renderAdventureLogTab();
                scheduleHomeRender();
            },
            (error) => console.error("Error listening to today_stars:", error),
        ),
    );

    state.setUnsubscribeAwardLogs(
        onSnapshot(
            awardLogsQuery,
            (snapshot) => {
                state.setAllAwardLogs(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                const newTodaysAwardLogs = {};
                const today = getTodayDateString();
                state
                    .get("allAwardLogs")
                    .filter((l) => l.teacherId === userId && l.date === today
                        // Only the day's own award: never a bonus or a repair row.
                        && !isTrainingAwardLog(l) && !isBonusOnlyAwardLog(l) && !isStarManagerAwardLog(l))
                    .forEach((log) => {
                        newTodaysAwardLogs[log.studentId] = log.id;
                    });
                state.setTodaysAwardLogs(newTodaysAwardLogs);
                if (isTabVisible("calendar-tab")) renderCalendarTab();
                // Refresh boon button states when a peer boon is given (daily limit changes)
                updateAwardBoonButtons(state.get("globalSelectedClassId"));
            },
            (error) => console.error("Error listening to award logs:", error),
        ),
    );

    state.setUnsubscribeQuestEvents(
        onSnapshot(
            questEventsQuery,
            (snapshot) => {
                state.setAllQuestEvents(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                if (isTabVisible("calendar-tab")) renderCalendarTab();
            },
            (error) => console.error("Error listening to quest events:", error),
        ),
    );

    state.setUnsubscribeAdventureLogs(
        onSnapshot(
            adventureLogsQuery,
            (snapshot) => {
                state.setAllAdventureLogs(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                renderAdventureLog();
            },
            (error) =>
                console.error("Error listening to adventure logs:", error),
        ),
    );

    state.setUnsubscribeQuestAssignments(
        onSnapshot(
            questAssignmentsQuery,
            (snapshot) => {
                state.setAllQuestAssignments(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                refreshAdventureLogClassTools();
                // Quiet catch-up: homework the server hasn't marked as delivered to families is handed back to it.
                if (!isSecretary) {
                    import("../features/homeworkFamilySync.js")
                        .then((m) => m.scheduleHomeworkFamilyCheck(30000))
                        .catch(() => {});
                }
                if (isTabVisible("calendar-tab")) renderCalendarTab();
                const scrollClassId = state.get("globalSelectedClassId");
                if (scrollClassId && isTabVisible("scholars-scroll-tab")) {
                    void renderScholarsScrollTab(scrollClassId).catch((e) =>
                        console.warn("Scholar scroll render:", e),
                    );
                }
                scheduleHomeRender();
            },
            (error) =>
                console.error("Error listening to quest assignments:", error),
        ),
    );

    registerFeatureListener("assessments", () => state.setUnsubscribeWrittenScores(
        onSnapshot(
            writtenScoresQuery,
            (snapshot) => {
                state.setAllWrittenScores(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                const scrollClassId = state.get("globalSelectedClassId");
                if (scrollClassId) {
                    void renderScholarsScrollTab(scrollClassId).catch((e) =>
                        console.warn("Scholar scroll render:", e),
                    );
                }
                const trialHistoryModal = document.getElementById(
                    "trial-history-modal",
                );
                if (
                    trialHistoryModal &&
                    !trialHistoryModal.classList.contains("hidden")
                ) {
                    const classId = trialHistoryModal.dataset.classId;
                    const activeView =
                        document.querySelector(
                            "#trial-history-view-toggle .active-toggle",
                        )?.dataset.view || "test";
                    void renderTrialHistoryContent(classId, activeView).catch((e) => console.warn("Trial history render:", e));
                }
                if (isTabVisible("calendar-tab")) renderCalendarTab();
                scheduleHomeRender();
                if (isSecretary) {
                    maybeRenderSecretaryPortal("grades");
                    maybeRenderSecretaryPortal("home");
                }
            },
            (error) => {
                console.error("Error listening to written scores:", error);
            },
        ),
    ));

    registerFeatureListener("attendance", () => state.setUnsubscribeAttendance(
        onSnapshot(
            attendanceQuery,
            (snapshot) => {
                // This state now only contains RECENT attendance (last 30 days)
                state.setAllAttendanceRecords(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                refreshAdventureLogClassTools();
                scheduleHomeRender();

                snapshot.docChanges().forEach((change) => {
                    const attendanceData = change.doc.data();
                    const student = state
                        .get("allStudents")
                        .find((s) => s.id === attendanceData.studentId);
                    if (student) {
                        const classEndDates =
                            state.get("teacherSettings")?.schoolYearSettings
                                ?.classEndDates || {};
                        const lastLessonDate = utils.getLastLessonDate(
                            student.classId,
                            state.get("allSchoolClasses"),
                            state.get("allScheduleOverrides"),
                            state.get("schoolHolidayRanges"),
                            classEndDates,
                        );
                        // If the change is relevant to the most recent lesson, update the UI immediately
                        if (attendanceData.date === lastLessonDate) {
                            updateStudentCardAttendanceState(
                                attendanceData.studentId,
                                change.type !== "removed",
                            );
                        }
                    }
                });

                modals.scheduleAttendanceChronicleRefresh?.();
            },
            (error) => console.error("Error listening to attendance:", error),
        ),
    ));

    state.setUnsubscribeScheduleOverrides(
        onSnapshot(
            overridesQuery,
            (snapshot) => {
                state.setAllScheduleOverrides(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                renderCalendarTab();
                updateCeremonyStatus();
                scheduleHomeRender();
                // A make-up today turns today into a lesson day: absences and Welcome Back follow.
                if (isTabVisible("award-stars-tab"))
                    renderAwardStarsStudentList(
                        state.get("globalSelectedClassId"),
                        false,
                    );
            },
            (error) =>
                console.error("Error listening to schedule overrides:", error),
        ),
    );

    state.setUnsubscribeQuestBounties(
        onSnapshot(
            questBountiesQuery,
            async (snapshot) => {
                state.setAllQuestBounties(
                    snapshot.docs
                        .map((d) => ({ id: d.id, ...d.data() }))
                        .filter((item) =>
                            isActiveYearDoc(item, activeYearKey, {
                                includeUntagged,
                            }),
                        ),
                );
                // Dynamically import to avoid circular dependency
                const { renderActiveBounties } = await import("../ui/core/index.js");
                renderActiveBounties();
                scheduleHomeRender();
            },
            (error) =>
                console.error("Error listening to quest bounties:", error),
        ),
    );

    state.setUnsubscribeSchoolSettings(
        onSnapshot(schoolSettingsQuery, async (docSnapshot) => {
            state.setSchoolSettingsLoaded(true);
            if (docSnapshot.exists()) {
                const data = docSnapshot.data();
                state.setSchoolHolidayRanges(data.ranges || []);
                state.setSchoolName(data.schoolName || null);
                const weatherLocation = utils.normalizeWeatherLocation(
                    data.weatherLocation,
                );
                state.setSchoolWeatherLocation(weatherLocation);
                state.setSchoolAssessmentDefaults(
                    data.assessmentDefaultsByLeague || null,
                );
                state.setSchoolAssessmentNoneMigrated(
                    data.assessmentNoneMigrationV1 === true,
                );
                utils.setWeatherCoordinates(weatherLocation);
                applySchoolNameToDom(data.schoolName);
            } else {
                state.setSchoolHolidayRanges([]);
                state.setSchoolName(null);
                state.setSchoolWeatherLocation(null);
                state.setSchoolAssessmentDefaults(null);
                state.setSchoolAssessmentNoneMigrated(false);
                utils.setWeatherCoordinates(null);
                applySchoolNameToDom(null);
            }
            schoolSettingsReady = true;
            maybeFireInitialReady();
            utils.fetchSolarCycle();

            // Refresh UI
            // We use dynamic imports here to avoid circular dependency issues
            const { renderCalendarTab } = await import("../ui/tabs/index.js");
            renderCalendarTab();

            const optionsTab = document.getElementById("options-tab");
            if (
                (optionsTab && !optionsTab.classList.contains("hidden")) ||
                document.getElementById("school-calendar-panel")
            ) {
                const { renderHolidayList } = await import("../ui/core/index.js");
                renderHolidayList();
            }
            scheduleHomeRender();
        }),
    );

    registerFeatureListener("guilds", () => {
    state.setUnsubscribeGuildScores(
        onSnapshot(
            guildScoresQuery,
            (snapshot) => {
                const allGuildScores = {};
                snapshot.docs.forEach((d) => {
                    allGuildScores[d.id] = { id: d.id, ...d.data() };
                });
                state.setAllGuildScores(allGuildScores);
                import("../features/guildScoring.js")
                    .then((m) => Promise.all([
                        m.backfillGuildMemberGloryIfNeeded()
                            .then(() => m.sealFinishedChapters())
                            .then(() => import("../features/guildChronicleCore.js"))
                            .then((c) => c.ensureChapterChronicles()),
                        m.correctOrphanMemberGlory(),
                    ]))
                    .catch((e) => console.warn("Guild Chapter upkeep skipped:", e));
                if (isTabVisible("student-leaderboard-tab"))
                    renderStudentLeaderboardTab();
                requestGuildHallRefresh();
            },
            (error) => console.error("Error listening to guild_scores:", error),
        ),
    );

    // Guild Champions are worked out from this month's live stars (features/guildScoring.js
    // getGuildChampionsForMonth), so the old guild_champions collection is no longer read.

    });

    // Its own feature, and once opened it stays open (ui/tabs/navigation.js): the log is the
    // whole year's spins and rarely changes, so re-reading it on every return is the costly part.
    // The four guild_scores documents are the opposite: they change with every star.
    registerFeatureListener("wheelLog", () => {
    // Fortune's Wheel Log — this school year only. Sort client-side so the
    // listener can use the automatic schoolYearKey index (no composite needed).
    const wheelLogQuery = query(
        collection(db, `${publicDataPath}/fortune_wheel_log`),
        ...yearScopeClauses(enforceActiveYearQueries, activeYearKey),
    );
    state.setUnsubscribeFortuneWheelLog(
        onSnapshot(
            wheelLogQuery,
            (snapshot) => {
                const log = snapshot.docs
                    .map((d) => ({
                        id: d.id,
                        ...d.data(),
                    }))
                    .filter((item) =>
                        isActiveYearDoc(item, activeYearKey, {
                            includeUntagged: false,
                        }),
                    )
                    .sort((a, b) => wheelLogTime(b) - wheelLogTime(a))
                    .slice(0, 20);
                state.setFortuneWheelLog(log);
                requestGuildHallRefresh();
            },
            (error) =>
                console.error("Error listening to fortune_wheel_log:", error),
        ),
    );
    });

    if (isSecretary) {
        subscribeCommunicationThreads({ userId, isSecretary: true });
    }
}
