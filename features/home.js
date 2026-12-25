import { quietly } from '../utils/runtimeMetrics.js';
import { onSecond } from '../utils/clock.mjs';
import { db, doc, getDoc } from '../firebase.js';
import { resolvePendingCeremonyMonth, ceremonyWatchedOnDay } from './ceremonyDomain.js';
import { getCeremonyStarVerdict, ensureCeremonyStarVerdict } from './ceremonyStarCheck.js';
import * as state from '../state.js';
import { normalizeQuestType, QUEST_TYPE_LABELS } from './specialQuestEngine.js';
import { isSpecialQuestType } from './specialQuestEngine.js';
import * as utils from '../utils.js';
import { bountyAudienceLabel } from '../ui/bountyAudienceTag.js';
import * as tabs from '../ui/tabs/index.js';
import * as modals from '../ui/modals/index.js';
import { buildVillageHeroesHtml, buildClassVirtueHtml } from './homePartyCard.mjs';
import { buildRoadPlaqueHtml } from './homeQuestRoadCard.mjs';
import { planHome, foldHtml, clearViewHtml, moreNotesHtml, sceneAttrs, weighNote, hangNotes, wakeFolds } from './homeFolds.js';
import { NOTE_WEIGHT } from './homeDirector.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';
import { HEADER_ICON_GENERAL } from '../ui/headerIcons.mjs';
import { turnStoryPage } from './homeStoryPage.js';
import { villageLessonsHtml, buntingHtml, VILLAGE_ROOM } from './homeVillage.mjs';
import { nextStepHtml, schoolMedalsHtml, toolEdgesHtml, soonCardHtml, homeworkPageHtml, awardStarsTool, allLessonsHtml } from './homeVillageView.mjs';
import { dayTaleHtml } from './homeTale.mjs';
import { schoolCardsHtml, classCardsHtml, wakeCards } from './homeCards.js';
import { noteHtml } from './homeNotes.mjs';
import { charmHtml } from './homeCharms.mjs';
import { canTurnHome, glide, glideCamera, homeOpening, turnHome, TURN_SCRIPT_CLASSES } from './homeTurn.js';
import { currentLandHtml, currentCardLandHtml, syncVillage, wakeVillage } from './homeScene.js';
import { wakeDiaryText } from '../ui/diaryPageLive.js';
import { writeQuoteWithQuill } from '../ui/quoteWriter.js';
import { getChronicleExtraPages } from './homeChronicleContext.js';
import { callGeminiApi } from '../api.js';
import { canUseFeature } from '../utils/subscription.js';
import {
    DAILY_QUOTE_SYSTEM_PROMPT,
    buildDailyQuoteUserPrompt,
    cleanGeneratedQuote,
    decideDailyQuoteClaim,
    getCuratedDailyQuote,
    isCuratedDailyQuote,
    isTooSimilarQuote,
    isUsableQuote
} from '../utils/dailyQuote.mjs';
import * as grandGuildCeremony from '../features/grandGuildCeremony.js';
import { loadTeacherJourneyState, markTeacherGuideSeen } from './teacherJourney.js';
import { getNextAssessmentOccurrenceForToday } from './assessmentConfig.js';
import { shouldShowQuizButton } from './quizOfTheWeek.js';
import { quizLaunchButtonHtml } from '../ui/modals/quizStageMarkup.js';
import { escapeHtml } from './roles/shared.js';
import { getRaidView, raidPill, subscribeRaid, openRealmRaid, hasNewRaidStory, canCloseRaidChip, isRaidChipClosed, closeRaidChip } from './realmRaid.js';
import { upcomingSchoolDays, toIsoDay, describeSchoolDay } from '../utils/schoolCalendar.mjs';
import { activeClassTreasure, treasureForSpecial, eventWindow } from './dayTreasureDays.js';
import { getDayRingEmblemHtml, startDayRingClock, syncDayRing } from './homeSundial.js';
import { homePageHtml } from './homePage.js';
import { currentRealmHtml, currentFarRealmHtml, syncFarRealm, wakeRealm, REALM_SCRIPT_CLASSES } from './homeRealmLife.js';
import {
    currentHomeGreeting, greetingRibbonHtml,
    playGreetingIntro, followSkyWithGreeting, keepGreetingPart, GREETING_SCRIPT_CLASSES
} from './homeGreeting.js';
import { weatherThemeForReading } from './weatherTheme.js';
import { formatPillDate, gatherSchoolHome, gatherClassHome } from './homeFacts.js';
import { fetchLiveWeather, applyLiveSky, isWeatherForActiveLocation } from './liveWeather.js';
import { getSkyScene, getLastSkyReading } from './skyWeatherStage.js';
import { getWeatherCardHtml, refreshWeatherCardInPlace } from './weatherCard.js';
import { morphChildNodes } from '../utils/domMorph.mjs';
import { PUBLIC_DATA_PATH, dataPath } from '../utils/tenant.mjs';
import { GOLD_COIN_HTML } from '../utils/goldCoin.js';

export { initializeHeaderQuote, fetchDailySpice };

let homeInterval = null;
let homeQuestTimerInterval = null;
let renderDebounce = null;
let currentRenderedViewId = null;
let hasPlayedInitialHomeEntrance = false;
let homeEntrancePending = false;

// v2: day-seeded prompts + recent-quote memory. The new doc id also retires the
// old per-day cache entries that were generated from one fixed prompt.
const DAILY_QUOTE_TYPE = 'quote_daily_v2';
const DAILY_QUOTE_HISTORY_KEY = 'gcq_daily_quote_history_v2';
const DAILY_QUOTE_HISTORY_LIMIT = 21;
const DAILY_QUOTE_LOOKBACK_DAYS = 5;
// School-wide guard: one laptop claims the day's generation, the rest wait for it.
const DAILY_QUOTE_CLAIM_MS = 90 * 1000;
const DAILY_QUOTE_MAX_ATTEMPTS = 3; // AI calls per day for the whole school, even if the AI keeps failing
const DAILY_QUOTE_WAIT_POLLS = [8000, 12000, 20000];

let dailySpiceState = {
    day: null,
    value: null,
    fetchedAt: 0,
    promise: null
};
const DAILY_SPICE_FALLBACK_RETRY_MS = 5 * 60 * 1000;

const dailyContentInFlight = new Map();

// --- 1. DAILY SPICE (Cached AI) ---
async function fetchDailySpice() {
    const todayKey = utils.getLocalIsoDateString();

    // A static fallback (AI/cache unavailable, e.g. before sign-in) is only
    // reused for a short cooldown so a later attempt can fetch the real quote.
    const cachedIsFallback = isCuratedDailyQuote(dailySpiceState.value?.headerQuote);
    if (
        dailySpiceState.day === todayKey &&
        dailySpiceState.value &&
        (!cachedIsFallback || Date.now() - (dailySpiceState.fetchedAt || 0) < DAILY_SPICE_FALLBACK_RETRY_MS)
    ) {
        updateHeaderQuote(dailySpiceState.value.headerQuote);
        return dailySpiceState.value;
    }

    if (dailySpiceState.promise) {
        return dailySpiceState.promise;
    }

    dailySpiceState.promise = (async () => {
        const headerQuote = await getDailyQuote();

        const value = { headerQuote };

        dailySpiceState.day = todayKey;
        dailySpiceState.value = value;
        dailySpiceState.fetchedAt = Date.now();
        updateHeaderQuote(headerQuote);
        return value;
    })().finally(() => {
        dailySpiceState.promise = null;
    });

    return dailySpiceState.promise;
}

function initializeHeaderQuote() {
    fetchDailySpice();
}

function getHomeQuestTimerMeta(deadline) {
    const tone = utils.getCountdownTone(deadline);
    if (tone === 'critical') {
        return {
            tone,
            modifier: 'date-pill--quest-timer-critical',
            icon: 'fa-fire',
            meta: 'Final sprint'
        };
    }
    if (tone === 'warning') {
        return {
            tone,
            modifier: 'date-pill--quest-timer-warning',
            icon: 'fa-hourglass-half',
            meta: 'Pressure building'
        };
    }
    return {
        tone,
        modifier: 'date-pill--quest-timer-calm',
        icon: 'fa-clock',
        meta: 'Clock is ticking'
    };
}

function startHomeQuestTimerTicker() {
    homeQuestTimerInterval?.();

    const tick = () => {
        const timerCard = document.querySelector('[data-home-quest-timer]');
        if (!timerCard) {
            homeQuestTimerInterval?.();
            homeQuestTimerInterval = null;
            return;
        }

        const deadline = timerCard.dataset.deadline;
        const valueEl = timerCard.querySelector('[data-home-quest-value]');
        const subvalueEl = timerCard.querySelector('[data-home-quest-subvalue]');
        const iconEl = timerCard.querySelector('[data-home-quest-icon]');
        const metaEl = timerCard.querySelector('[data-home-quest-meta]');
        const parts = utils.getCountdownParts(deadline);
        const toneMeta = getHomeQuestTimerMeta(deadline);

        if (valueEl) {
            valueEl.textContent = utils.formatCountdownClock(deadline, { expiredLabel: '00:00:00' });
        }
        if (subvalueEl) {
            subvalueEl.textContent = utils.formatCountdownCompact(deadline, 'Expired');
        }

        if (timerCard.dataset.homeQuestTone !== toneMeta.tone) {
            timerCard.classList.remove('date-pill--quest-timer-calm', 'date-pill--quest-timer-warning', 'date-pill--quest-timer-critical');
            timerCard.classList.add(toneMeta.modifier, 'date-pill--quest-tone-shift');
            timerCard.dataset.homeQuestTone = toneMeta.tone;
            if (iconEl) {
                iconEl.innerHTML = `<i class="fas ${toneMeta.icon}"></i>`;
            }
            if (metaEl) {
                metaEl.textContent = toneMeta.meta;
            }
            window.setTimeout(() => timerCard.classList.remove('date-pill--quest-tone-shift'), 380);
        }

        if (parts.expired && !timerCard.classList.contains('date-pill--quest-exit')) {
            timerCard.classList.add('date-pill--quest-exit');
        }
    };

    tick();
    homeQuestTimerInterval = onSecond(tick);
}

// --- NEW HELPER FUNCTION ---
function updateHeaderQuote(quote) {
    const container = document.getElementById('header-quote-container');
    const textEl = document.getElementById('header-quote-text');
    if (!container || !textEl) return;
    const clean = String(quote || '').trim();
    const wasShown = !container.classList.contains('hidden');
    const prev = container.dataset.quote ?? (wasShown ? textEl.textContent.trim() : '');
    const changed = prev !== clean;
    if (!changed && wasShown) return;
    writeQuoteWithQuill(container, textEl, clean, { animate: changed || !wasShown });
}

// --- 2. MAIN RENDER ---
function announceHomeRendered(detail) {
    document.documentElement?.setAttribute('data-gcq-home-ready', 'true');
    document.dispatchEvent(new CustomEvent('home:rendered', { detail }));
}

/** The weather card's words and colours for a reading, by day or by night. */
// While Home is open, its weather card follows the sky in place: new weather or
// nightfall changes the words and glyph, and the stage melts the card's sky.
if (typeof window !== 'undefined') {
    window.addEventListener('gcq:sky-scene', (event) => {
        const cards = document.querySelectorAll('.hv [data-home-weather]'); // the computer's and the phone's
        const scene = event.detail?.scene;
        if (!cards.length || !scene) return;
        const reading = event.detail.reading || null;
        const theme = weatherThemeForReading(reading, utils.getCurrentDayPart().isNight);
        cards.forEach((card) => refreshWeatherCardInPlace(card, theme, scene, { reading, sun: utils.getSolarTimes() }));
    });
}

/**
 * Draws Home. Live data (a colleague's stars, attendance, the school's settings) calls this
 * often, so a refresh of the same view only patches what changed (see patchHomeDashboard).
 * `entrance: true` (opening the Home tab) redraws it whole so the cards play their entrance.
 */
export function renderHomeTab({ entrance = false } = {}) {
    if (entrance) homeEntrancePending = true;
    const container = document.getElementById('home-dashboard-container');
    if (!container) return;

    // Skeleton check
    if (!state.get('allSchoolClasses')) {
        container.innerHTML = getSkeleton();
        return;
    }

    if (!container.hasChildNodes()) container.innerHTML = getSkeleton();
    if (renderDebounce) clearTimeout(renderDebounce);
    renderDebounce = setTimeout(() => {
        void executeRenderHome().catch((error) => {
            console.error('Home render failed; keeping the usable dashboard shell:', error);
            announceHomeRendered({ degraded: true });
        });
    }, 100);
}

let weatherAsked = false;
function askWeatherQuietly() {
    if (weatherAsked) return;
    weatherAsked = true;
    fetchLiveWeather().then((reading) => { if (reading) applyLiveSky(reading); })
        .catch(quietly('features/home.js')).finally(() => { weatherAsked = false; });
}

/** The way to the projector is unpacked while Home is at rest, so the flight never meets an empty land. */
let portalWarmed = false;
function warmPortalAtRest() {
    if (portalWarmed) return;
    portalWarmed = true;
    const warm = () => import('../ui/wallpaperPortal.js').then((m) => m.warmPortal()).catch(quietly('features/home.js'));
    setTimeout(() => ('requestIdleCallback' in window ? window.requestIdleCallback(warm, { timeout: 8000 }) : warm()), 4000);
}

/** While one view changes into another, live refreshes wait their turn. */
let homeTurning = false;
let homeRefreshWaiting = false;

/** And while Lumi's light opens Home after loading, they wait until it has passed. */
let waitsForLight = false;
function refreshWhenOpen() {
    if (waitsForLight) return;
    waitsForLight = true;
    window.addEventListener('gcq:home-open', () => { waitsForLight = false; renderHomeTab(); }, { once: true });
}

async function executeRenderHome() {
    const container = document.getElementById('home-dashboard-container');
    if (!container) return;
    if (homeTurning) { homeRefreshWaiting = true; return; }
    if (homeOpening() === 'light') { refreshWhenOpen(); return; }

    // --- CONTEXT ---
    const activeClassId = state.get('globalSelectedClassId');

    // Dynamic Weather/Theme. The sky already on screen is the source: opening Home
    // never repaints it (new weather arrives on the live timer and melts in, see
    // features/liveWeather.js). Only the very first visit, before any reading, fetches.
    const lastReading = getSkyScene() ? getLastSkyReading() : null;
    const skyReading = isWeatherForActiveLocation(lastReading) ? lastReading : null;
    // Once Home is drawn nothing waits for the weather service: a late reading melts in by itself.
    const drawn = !!container.querySelector('.horizons-grid [data-home-weather]');
    if (!skyReading && drawn) askWeatherQuietly();
    const weatherData = skyReading || (drawn ? null : await fetchLiveWeather());

    // One shared day/night source, so the greeting and the weather card never disagree.
    const dayPartInfo = utils.getCurrentDayPart();
    let theme = weatherThemeForReading(weatherData, dayPartInfo.isNight);

    // --- STEP 2: PAINT THE SKY (header band, Award sky, phone header, Projector) ---
    theme.reading = weatherData;
    theme.sky = skyReading || drawn ? getSkyScene() : applyLiveSky(weatherData);
    theme.sun = utils.getSolarTimes();

    // --- STEP 3: GREETING (same day/night source as the weather card; words in features/homeGreeting.js) ---
    theme.dayPart = dayPartInfo.part; // morning | afternoon | evening | night

    // --- STEP 4: FETCH SPICE & RENDER (non-blocking) ---
    fetchDailySpice().then(s => {
        updateHeaderQuote(s.headerQuote);
    }).catch(quietly('features/home.js'));

    const allClasses = state.get('allSchoolClasses') || [];
    let viewId = 'general';
    let contentHtml = '';
    if (currentRenderedViewId !== (activeClassId ? `class_${activeClassId}` : 'general')) moreToolsOpen = false;

    if (activeClassId) {
        const classData = allClasses.find(c => c.id === activeClassId);
        if (classData) {
            viewId = `class_${activeClassId}`;
            contentHtml = getActiveDashboard(classData, theme);
        } else contentHtml = getGeneralDashboard(theme);
    } else {
        contentHtml = getGeneralDashboard(theme);
    }

    // DOM Update. Opening the tab draws the whole dashboard; another view (a class, General)
    // turns into place (features/homeTurn.js); a live refresh of the same view only patches the cards that changed, so a
    // colleague's stars never make every card replay its entrance (the Home "flashing").
    const isViewChange = currentRenderedViewId !== viewId;
    currentRenderedViewId = viewId;
    const entrance = homeEntrancePending;
    homeEntrancePending = false;
    const fragment = homeDashboardFragment(contentHtml);
    const wrapper = container.firstElementChild;
    // Behind the loading screen, and until Lumi has settled, whatever comes in is put in place: a new drawing would blink in the open valley.
    const unseen = homeOpening() === 'dark' && canTurnHome(wrapper?.querySelector('.hv-page'));
    if (unseen || (!isViewChange && !entrance && wrapper?.querySelector('.horizons-grid'))) {
        if (unseen && isViewChange) glideCamera(wrapper.querySelector('.greeting-panel'));
        patchHomeDashboard(wrapper, fragment, theme);
    } else if (!entrance && canTurnHome(wrapper?.querySelector('.hv-page'))) {
        homeTurning = true;
        try {
            await turnHome({
                page: wrapper.querySelector('.hv-page'), next: fragment.querySelector('.hv-page'),
                apply: () => patchHomeDashboard(wrapper, fragment, theme)
            });
        } finally {
            homeTurning = false;
            if (homeRefreshWaiting) { homeRefreshWaiting = false; renderHomeTab(); }
        }
    } else {
        const fresh = document.createElement('div');
        fresh.className = isViewChange ? 'home-fade w-full h-full' : 'w-full h-full';
        fresh.appendChild(fragment);
        container.replaceChildren(fresh);
        hangNotes();
        playGreetingIntro(fresh.querySelector('.greeting-panel'));
    }
    followSkyWithGreeting();
    wakeVillage();
    wakeRealm(container);
    void syncVillage();

    // The coherent dashboard is now visible. Everything below enhances it and
    // must not hold the authenticated loading screen open.
    announceHomeRendered({ isInitialHomeRender: !hasPlayedInitialHomeEntrance, viewId });

    // Async: hang the quiz ticket beside the next step if this class has one
    injectQuizButton();

    const isInitialHomeRender = !hasPlayedInitialHomeEntrance;
    if (isInitialHomeRender) {
        hasPlayedInitialHomeEntrance = true;
        container.classList.add('home-intro-root');
        requestAnimationFrame(() => {
            container.classList.add('home-intro-visible');
        });
        setTimeout(() => {
            container.classList.remove('home-intro-root', 'home-intro-visible');
        }, 950);
    }

    attachListeners(container);
    startHomeSmartLogic();
    startHomeQuestTimerTicker();
    startDayRingClock(container);
    warmPortalAtRest();
}

/** Classes Home's scripts add for a while (an unfolded Chronicle page, its ink bloom): a patch keeps them. */
const HOME_SCRIPT_CLASSES = ['is-open', 'has-open', 'is-inking', 'date-pill--quest-tone-shift', 'date-pill--quest-exit', ...GREETING_SCRIPT_CLASSES, ...REALM_SCRIPT_CLASSES, ...TURN_SCRIPT_CLASSES];

function hashMarkup(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}

/**
 * The dashboard markup as nodes, each card stamped with a signature of its markup. A card whose
 * signature has not changed since the last draw is left exactly as it is on the next refresh.
 * The greeting hills get fresh gradient ids on every draw, so those are left out of the signature.
 */
function homeDashboardFragment(contentHtml) {
    const tpl = document.createElement('template');
    tpl.innerHTML = contentHtml;
    tpl.content.querySelectorAll('.horizons-grid > *').forEach((card) => {
        card.setAttribute('data-home-sig', hashMarkup(card.outerHTML.replace(/\bgh-\d+-/g, 'gh-')));
    });
    return tpl.content;
}

/**
 * Brings the dashboard on screen up to date in place. Unchanged cards stay untouched; changed
 * ones are morphed (only the differing text and attributes move). Parts that look after
 * themselves stay put: the weather card (refreshed in place, like the live sky does), the
 * greeting's sky and hills (painted by the sky stage) and the day ring (its own clock).
 */
function patchHomeDashboard(wrapper, fragment, theme) {
    morphChildNodes(wrapper, fragment, {
        keep(from, to) {
            const sig = to.getAttribute('data-home-sig');
            if (sig && from.getAttribute('data-home-sig') === sig) return true;
            if (from.hasAttribute('data-home-weather') && to.hasAttribute('data-home-weather')) {
                refreshWeatherCardInPlace(from, theme, theme.sky, { reading: theme.reading, sun: theme.sun });
                return true;
            }
            // The quiz ticket hangs itself up after each draw (setQuizFooter).
            if (from.id === 'weather-card-footer' && to.id === from.id && from.dataset.quizClass === to.dataset.quizClass) return true;
            if (from.classList.contains('greeting-sky') && to.classList.contains('greeting-sky')) { syncFarRealm(from, to); return true; }
            if (from.id === 'home-notes-more' && to.id === from.id) return true;
            // The land melts from one picture to the next by itself (features/homeScene.js).
            if (from.hasAttribute('data-hv-land') && to.hasAttribute('data-hv-land')) return true;
            if (keepGreetingPart(from, to)) return true;
            if (from.hasAttribute('data-day-ring') && to.hasAttribute('data-day-ring')) return syncDayRing(from, to);
            return false;
        },
        // Badges other code mounts into the greeting (the Campfire) are theirs to keep.
        isForeign: (node) => node.classList.contains('campfire-entry'),
        keepClasses: HOME_SCRIPT_CLASSES,
    });
    hangNotes();
}

// --- 3. TEMPLATES (VIBRANT HORIZONS) ---

function getSkeleton() {
    return '<div class="hv-page hv-page--waiting" aria-hidden="true"><div class="horizons-grid"><div class="hv"></div></div></div>';
}

/** One Chronicle page (Home, class view). Tap unfolds it over the deck; the footer opens its tab. */
function getChroniclePageHtml({ kind, index, icon, kicker, kickerAttr = '', body, bodyAttr = '', openTarget = '', openAction = '', openLabel, rich = false, detail = '', empty = false }) {
    const openAttr = openAction ? `data-ch-action="${openAction}"` : `data-ch-open="${openTarget}"`;
    return `
                <article class="ch-page ch-page--${kind}${rich ? ' ch-page--rich' : ''}${empty ? ' is-empty' : ''}" style="--ch-i:${index}" role="button" tabindex="0" aria-expanded="false">
                    <span class="ch-page__ribbon" aria-hidden="true"></span>
                    <i class="fas ${icon} ch-page__watermark" aria-hidden="true"></i>
                    <span class="ch-page__ink" aria-hidden="true"></span>
                    <header class="ch-page__head">
                        <span class="ch-page__badge">${charmHtml(kind, { fallback: `<i class="fas ${icon}"></i>` })}</span>
                        <span class="ch-page__kicker" ${kickerAttr}>${kicker}</span>
                    </header>
                    <div class="ch-page__body" ${bodyAttr}>${body}${detail ? `<div class="chx-more">${detail}</div>` : ''}</div>
                    <footer class="ch-page__foot">
                        <span class="ch-page__hint"><span class="ch-page__hint-more">Read</span><span class="ch-page__hint-less">Fold away</span><i class="fas fa-chevron-down"></i></span>
                        <button type="button" class="ch-page__open" ${openAttr} tabindex="-1">${openLabel} <i class="fas fa-arrow-right"></i></button>
                    </footer>
                </article>`;
}

/** A Chronicle page from features/homeChroniclePages.mjs (Training Grounds and the bottom row). */
function getChronicleExtraPageHtml(page, index) {
    return getChroniclePageHtml({
        kind: page.kind, index, icon: page.icon, kicker: escapeHtml(page.kicker),
        body: page.summary, detail: page.detail, rich: true, empty: page.empty,
        openTarget: page.open.tab || '', openAction: page.open.action || '', openLabel: escapeHtml(page.open.label)
    });
}

/** "More" stays open or shut through live refreshes; a new view starts shut. */
let moreToolsOpen = false;
/** This week's story, folded or told whole. */
let storyOpen = false;
function getGeneralDashboard(theme) {
    const now = new Date();
    const home = gatherSchoolHome(now);
    const { lessons, mineIds } = home;
    const plan = planHome({ view: 'school', stepKind: home.step?.kind, facts: { noWeather: Boolean(theme.offline), tale: Boolean(home.day?.words || home.day?.next) } });
    const edges = toolEdgesHtml(home.tools, { ...plan.tools, league: resolveActiveHomeLeague() || '', open: moreToolsOpen });
    const village = villageLessonsHtml(lessons, mineIds);

    return getLayout(theme, {
        kind: lessons.length ? 'school' : 'rest', lessons, mineIds, realm: home.realm,
        life: village.life,
        stage: `${currentRealmHtml(home.realm)}<div class="hv-box hv-signs" role="group" aria-label="Today's lessons">${village.signs}</div>${buntingHtml(home.day)}`,
        dayName: home.day?.name || '',
        words: `${foldHtml('medals', schoolMedalsHtml(home.numbers))}<div class="hv-do">${nextStepHtml(home.step)}${foldHtml('tale', dayTaleHtml(home.day))}</div>`,
        ...edges,
        cards: `
            <div id="grand-guild-ceremony-btn-home" class="hidden hv-wide">
                <button type="button" class="hv-crown" onclick="startGrandGuildCeremony()"><i class="fas fa-crown" aria-hidden="true"></i><span><b>Grand Guild Ceremony</b><small>The whole school is ready. Press to begin!</small></span></button>
            </div>
            ${lessons.length > VILLAGE_ROOM ? allLessonsHtml(lessons, mineIds) : ''}
            ${schoolCardsHtml(home, { now, landHtml: currentCardLandHtml(), storyOpen, whenReady: renderHomeTab })}`
    });
}

function getActiveDashboard(classData, theme) {
    const classId = classData.id;
    const now = new Date();

    // Fetch story when missing; the Chronicle's words are patched in place when it arrives.
    if (!state.get('currentStoryData')[classId]) {
        const storyRef = doc(db, `${PUBLIC_DATA_PATH}/story_data`, classId);
        getDoc(storyRef).then((docSnap) => {
            if (docSnap.exists()) {
                const currentData = state.get('currentStoryData');
                currentData[classId] = docSnap.data();
                state.setCurrentStoryData(currentData);
                if (state.get('globalSelectedClassId') === classId) renderHomeTab();
            }
        }).catch(quietly('features/home.js'));
    }

    const home = gatherClassHome(classData, { now });
    const { log, homework, test } = home;
    const chronicle = getChronicleExtraPages(classId, now);
    const tools = [...home.tools, awardStarsTool(classId),
        { id: 'bounty', icon: 'fa-crosshairs', label: 'Bounty', hint: 'Post a bounty for this class', tone: 'orange', buttonId: 'open-bounty-modal-btn' }];
    const boonTool = tools.find((t) => t.id === 'teacher-boon');
    if (boonTool) boonTool.shine = !home.boonGiven;
    const plan = planHome({ view: 'class', stepKind: home.step?.kind, facts: { noWeather: Boolean(theme.offline), heroes: home.heroes.length, quiz: Boolean(document.querySelector(`#weather-card-footer[data-quiz-class="${classId}"] > *`)) } });
    const edges = toolEdgesHtml(tools, { ...plan.tools, open: moreToolsOpen });
    const pageOf = getChroniclePageHtml;

    return getLayout(theme, {
        kind: 'class', lessons: home.lessons, mineIds: new Set([classId]), realm: home.realm,
        words: `${foldHtml('road', buildRoadPlaqueHtml(home.road))}<div class="hv-do">${nextStepHtml(home.step, classId)}<div id="weather-card-footer" class="hv-quiz" data-quiz-class="${escapeHtml(classId)}"></div></div>`,
        ...edges,
        stage: currentRealmHtml(home.realm) + buildVillageHeroesHtml({ students: home.heroes, absentIds: home.absentIds }),
        cards: `
            <div id="grand-guild-ceremony-btn-class" class="hidden hv-wide">
                <button type="button" class="hv-crown" onclick="startGrandGuildCeremony(['${escapeHtml(classId)}'])"><i class="fas fa-crown" aria-hidden="true"></i><span><b>Your Class Ceremony</b><small>Everything is ready. Press to begin!</small></span></button>
            </div>
            <div class="hv-main"><section class="hv-chronicle" aria-label="The Chronicle"><div class="ch-deck" data-chronicle-deck>
                ${pageOf({ kind: 'homework', index: 0, icon: 'fa-book', kicker: 'Homework', body: homeworkPageHtml(homework, test), openTarget: 'adventure-log-tab', openLabel: 'Adventure Log', empty: !homework && !test })}
                ${pageOf({ kind: 'log', index: 1, icon: 'fa-compass', kicker: log ? `Last time · ${home.logDay}` : 'Last time', body: home.logHtml || 'No adventures chronicled yet.', bodyAttr: log ? `data-dt="home:${escapeHtml(log.id)}"` : '', openTarget: 'adventure-log-tab', openLabel: 'Adventure Log', empty: !log })}
                ${chronicle.training ? getChronicleExtraPageHtml(chronicle.training, 2) : ''}
                ${chronicle.lower.map((page, i) => getChronicleExtraPageHtml(page, 3 + i)).join('')}
            </div></section>${classCardsHtml(classData, home.step?.kind, { now, whenReady: renderHomeTab })}</div>
            <div class="hv-aside">${soonCardHtml(home.soon)}${buildClassVirtueHtml(home.virtueStars)}</div>`
    });
}

function getLayout(theme, parts) {
    const classId = state.get('globalSelectedClassId');
    const logo = classId ? classLogoHtml(state.get('allSchoolClasses').find(c => c.id === classId)?.logo || '✨') : HEADER_ICON_GENERAL;
    const { land, earth } = currentLandHtml();
    return homePageHtml({
        ...parts,
        part: theme.dayPart, greeting: currentHomeGreeting(), landHtml: currentFarRealmHtml(parts.realm) + land, earthHtml: earth,
        ringHtml: getDayRingEmblemHtml(logo, { lessons: parts.lessons, mineIds: parts.mineIds }), ribbonHtml: greetingRibbonHtml(),
        sceneAttrs: sceneAttrs(), sideExtra: moreNotesHtml,
        weatherHtml: `<div class="hv-side__top" data-morph-key="side-top">${clearViewHtml()}${foldHtml('weather', getWeatherCardHtml(theme, theme.sky, { reading: theme.reading, sun: theme.sun }))}</div>`,
        notesHtml: getReminderPills(classId, { dayName: parts.dayName })
    });
}

// --- HELPERS ---

function resolveActiveHomeLeague() {
    const activeClassId = state.get('globalSelectedClassId');
    const activeClass = activeClassId
        ? (state.get('allSchoolClasses') || []).find(c => c.id === activeClassId)
        : null;
    if (activeClass?.questLevel) return activeClass.questLevel;

    const selectedLeague = state.get('globalSelectedLeague');
    if (selectedLeague) return selectedLeague;

    const todaysClasses = utils.getClassesOnDay(
        utils.getTodayDateString(),
        state.get('allSchoolClasses') || [],
        state.get('allScheduleOverrides') || [],
        state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}
    );
    const myClassIds = new Set((state.get('allTeachersClasses') || []).map(c => c.id));
    const activeNow = todaysClasses.find(c =>
        myClassIds.has(c.id) && utils.isNowInClassWindow(c.timeStart, c.timeEnd)
    ) || todaysClasses.find(c => myClassIds.has(c.id));
    if (activeNow?.questLevel) return activeNow.questLevel;

    return null;
}

// --- Chronicle deck: press ink, FLIP unfold/fold, Esc / outside click to close ---

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Toggle a page between its grid slot and the unfolded sheet, animating from the old box to the new one. */
function setChroniclePageOpen(deck, page, open) {
    if (!page || page.classList.contains('is-open') === open) return;
    const before = page.getBoundingClientRect();
    page.classList.toggle('is-open', open);
    if (open) wakeDiaryText(page);
    page.setAttribute('aria-expanded', String(open));
    deck.classList.toggle('has-open', open);
    page.querySelector('.ch-page__open')?.setAttribute('tabindex', open ? '0' : '-1');
    if (!open) page.scrollTop = 0;
    if (prefersReducedMotion() || typeof page.animate !== 'function') return;
    const after = page.getBoundingClientRect();
    if (!after.width || !after.height) return;
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    const sx = before.width / after.width;
    const sy = before.height / after.height;
    page.animate([
        { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
        { transformOrigin: 'top left', transform: 'none' }
    ], { duration: open ? 420 : 320, easing: open ? 'cubic-bezier(0.2, 0.9, 0.25, 1.08)' : 'cubic-bezier(0.4, 0, 0.2, 1)' });
    // Hide the words while the sheet stretches, then let them settle in.
    page.querySelectorAll('.ch-page__head, .ch-page__body, .ch-page__foot').forEach(child => {
        child.animate([
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 0, transform: 'translateY(6px)', offset: 0.45 },
            { opacity: 1, transform: 'none' }
        ], { duration: open ? 520 : 380, easing: 'ease-out' });
    });
}

function closeOpenChroniclePages(except = null) {
    document.querySelectorAll('[data-chronicle-deck] .ch-page.is-open').forEach(page => {
        if (page !== except) setChroniclePageOpen(page.closest('[data-chronicle-deck]'), page, false);
    });
}

/** The footer buttons of Chronicle pages that open a board instead of a tab. */
function openChronicleAction(action) {
    const classId = state.get('globalSelectedClassId');
    if (action === 'oaths' && classId) import('../ui/modals/emberOaths.js').then(m => m.openOathBoard(classId)).catch(quietly('features/home.js'));
    else if (action === 'quiet-dragon') import('../ui/modals/quietDragon.js').then(m => m.openQuietDragon({ from: 'home' })).catch(quietly('features/home.js'));
    else if (action === 'roster' && classId) openScheduleClassRoster(classId);
}

let chronicleDocumentListenersBound = false;

function wireChronicleDeck(deck) {
    if (!chronicleDocumentListenersBound) {
        chronicleDocumentListenersBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            const open = document.querySelector('[data-chronicle-deck] .ch-page.is-open');
            if (!open) return;
            closeOpenChroniclePages();
            open.focus({ preventScroll: true });
        });
        document.addEventListener('pointerdown', (e) => {
            if (e.target.closest?.('[data-chronicle-deck] .ch-page.is-open')) return;
            closeOpenChroniclePages();
        });
    }

    deck.querySelectorAll('.ch-page').forEach(page => {
        if (!firstWiring(page)) return;
        page.addEventListener('pointerdown', (e) => {
            const rect = page.getBoundingClientRect();
            page.style.setProperty('--ch-ink-x', `${e.clientX - rect.left}px`);
            page.style.setProperty('--ch-ink-y', `${e.clientY - rect.top}px`);
            page.classList.remove('is-inking');
            void page.offsetWidth; // restart the ink bloom
            page.classList.add('is-inking');
        });
        page.addEventListener('animationend', (e) => {
            if (e.animationName === 'ch-ink-bloom') page.classList.remove('is-inking');
        });
        const toggle = () => {
            const willOpen = !page.classList.contains('is-open');
            closeOpenChroniclePages(page);
            setChroniclePageOpen(deck, page, willOpen);
        };
        page.addEventListener('click', (e) => {
            const openBtn = e.target.closest('.ch-page__open');
            if (openBtn) {
                e.stopPropagation();
                closeOpenChroniclePages();
                if (openBtn.dataset.chAction) openChronicleAction(openBtn.dataset.chAction);
                else tabs.showTab(openBtn.dataset.chOpen);
                return;
            }
            toggle();
        });
        page.addEventListener('keydown', (e) => {
            if (e.target !== page || (e.key !== 'Enter' && e.key !== ' ')) return;
            e.preventDefault();
            toggle();
        });
    });
}

// A live refresh keeps most of Home's nodes, so each one is wired once, never twice.
const wiredHomeNodes = new WeakSet();
const firstWiring = (node) => {
    if (wiredHomeNodes.has(node)) return false;
    wiredHomeNodes.add(node);
    return true;
};

/** The tray of further tools: opens from "More", closes with it, with Esc, or after a choice. */
function setMoreTools(open, { focus = false } = {}) {
    const btn = document.querySelector('#home-dashboard-container [data-home-more]');
    const tray = document.getElementById('home-more-tools');
    if (!btn || !tray) return;
    moreToolsOpen = open;
    btn.setAttribute('aria-expanded', String(open));
    tray.hidden = !open;
    if (focus) (open ? tray.querySelector('button') : btn)?.focus();
}

function attachListeners(container) {
    const more = container.querySelector('[data-home-more]');
    if (more && firstWiring(more)) more.addEventListener('click', () => setMoreTools(!moreToolsOpen));
    const tray = container.querySelector('#home-more-tools');
    if (tray && firstWiring(tray)) tray.addEventListener('click', (e) => { if (e.target.closest('button')) setMoreTools(false); });
    if (firstWiring(container)) {
        container.addEventListener('keydown', (e) => { if (e.key === 'Escape' && moreToolsOpen) { e.stopPropagation(); setMoreTools(false, { focus: true }); } });
        document.addEventListener('pointerdown', (e) => { if (moreToolsOpen && !e.target.closest?.('#home-more-tools, [data-home-more]')) setMoreTools(false); });
    }
    const story = container.querySelector('[data-home-story]');
    if (story && firstWiring(story)) story.addEventListener('click', () => {
        storyOpen = !storyOpen;
        turnStoryPage(story, storyOpen);
    });
    const bounty = container.querySelector('[data-home-bounty]');
    if (bounty && firstWiring(bounty)) bounty.addEventListener('click', () => document.getElementById('bounty-board-container')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' }));
    const lessons = container.querySelector('[data-home-more-lessons]');
    if (lessons && firstWiring(lessons)) lessons.addEventListener('click', () => {
        const list = document.getElementById('home-all-lessons');
        list?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        list?.focus({ preventScroll: true });
    });
    container.querySelectorAll('[data-chronicle-deck]').forEach(wireChronicleDeck);
    wakeFolds(container);
    wakeCards(container);

    container.querySelectorAll('.schedule-class-peek-btn').forEach(btn => {
        if (!firstWiring(btn)) return;
        const open = (e) => {
            e.preventDefault();
            e.stopPropagation();
            openScheduleClassRoster(btn.dataset.id);
        };
        btn.addEventListener('click', open);
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') open(e);
        });
    });
    container.querySelectorAll('.shortcut-tab-btn').forEach(btn => {
        if (firstWiring(btn)) btn.addEventListener('click', () => tabs.showTab(btn.dataset.target));
    });
    container.querySelectorAll('.shortcut-action-btn').forEach(btn => {
        if (firstWiring(btn)) btn.addEventListener('click', () => handleAction(btn.dataset.action, btn.dataset));
    });
}

/** School Schedule card → roster peek (lazy). Own classes get shortcuts; colleagues' are view-only. */
async function openScheduleClassRoster(classId) {
    try {
        const { openClassRosterModal } = await import('../ui/modals/classRoster.js');
        openClassRosterModal(classId, {
            onEnterClass: (id) => {
                state.setGlobalSelectedClass(id, true);
                renderHomeTab();
            },
            onAwardStars: (id) => {
                state.setGlobalSelectedClass(id, true);
                tabs.showTab('award-stars-tab');
            },
            onEditClass: (id) => modals.openEditClassModal(id)
        });
    } catch (error) {
        console.error('Class roster unavailable:', error);
    }
}

async function activateOptionsSubtab(key) {
    await tabs.showOptionsSubtab(key);
}

async function openCreateClassForm(scopedLeague) {
    modals.openCreateClassModal({ league: scopedLeague });
}

/** Every button of Home that opens something, on the computer and on the phone. */
export async function handleAction(action, data) {
    const scopedLeague = (data?.league || '').trim();
    if (scopedLeague) {
        state.setGlobalSelectedLeague(scopedLeague, false);
    }

    if (action === 'open-day-planner') modals.openDayPlannerModal(utils.getTodayDateString(), document.body);
    else if (action === 'open-attendance') {
        const id = state.get('globalSelectedClassId');
        if (id) modals.openAttendanceChronicle(id); else tabs.showTab('adventure-log-tab');
    }
    else if (action === 'open-enter') { state.setGlobalSelectedClass(data.id, true); renderHomeTab(); }
    else if (action === 'open-diary') { state.setGlobalSelectedClass(data.id, true); tabs.showTab('adventure-log-tab'); }
    else if (action === 'open-stars') tabs.showTab('award-stars-tab');
    else if (action === 'open-plan') { if (canUseFeature('calendar')) modals.openDayPlannerModal(utils.getTodayDateString(), document.body); else openScheduleClassRoster(data.id); }
    else if (action === 'open-roster') openScheduleClassRoster(data.id);
    else if (action === 'open-team-history') modals.openHistoryModal('team', { league: scopedLeague || null });
    else if (action === 'open-holidays') await activateOptionsSubtab('planning');
    else if (action === 'open-options') await activateOptionsSubtab(data?.subtab || 'classes');
    else if (action === 'open-student-ranks') modals.openStudentRankingsModal();
    else if (action === 'create-class') await openCreateClassForm(scopedLeague);
    else if (action === 'edit-class') modals.openEditClassModal(data.id);
    else if (action === 'open-report') modals.handleGenerateReport(data.id);
    else if (action === 'open-class-roster') openScheduleClassRoster(data.id);
    else if (action === 'open-prodigies') modals.openProdigyModal();
    else if (action === 'open-teacher-boon') modals.openTeacherBoonModal();
    else if (action === 'open-team-maker') import('../ui/modals/teamMaker.js').then(m => m.openTeamMaker(data?.id || null));
    else if (action === 'open-fair-picker') import('../ui/modals/fairPicker.js').then(m => m.openFairPicker(data?.id || null));
    else if (action === 'open-hero-duels') import('../ui/modals/heroDuels.js').then(m => m.openHeroDuels(data?.id || null));
}

function applyScheduleBasedClassSync() {
    const todayStr = utils.getTodayDateString();
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const todaysClasses = utils.getClassesOnDay(todayStr, state.get('allSchoolClasses'), state.get('allScheduleOverrides'), classEndDates);
    const myClasses = state.get('allTeachersClasses') || [];
    const myTodaysClasses = todaysClasses.filter(c => myClasses.some(mc => mc.id === c.id));
    const currentActiveLesson = utils.findLessonClassWithGrace(myTodaysClasses);
    const currentSelectedId = state.get('globalSelectedClassId');
    const nextId = utils.resolveFollowScheduleClassId(
        state.get('classFollowSchedule'),
        currentActiveLesson,
        currentSelectedId
    );
    if (currentSelectedId !== nextId) {
        // setGlobalSelectedClass handles re-rendering the active tab internally
        state.setGlobalSelectedClass(nextId, false);
    }
}

function startHomeSmartLogic() {
    if (homeInterval) clearInterval(homeInterval);

    const checkLogic = () => {
        applyScheduleBasedClassSync();
        if (!document.hidden && canUseFeature('heroCampfire')) {
            const run = () => import('./campfire/campfireService.js').then(m => m.maybeKindleCampfire()).catch(e => console.warn('Campfire preparation unavailable:', e.code || e.message));
            if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 5000 }); else setTimeout(run, 0);
        }

        // Update Grand Guild Ceremony buttons
        grandGuildCeremony.updateCeremonyButtons();
    };

    // Run immediately on load, then every 60 seconds
    checkLogic();
    homeInterval = setInterval(checkLogic, 60000);
}

/** One-shot: apply schedule-based class (in-session class, or General when none). */
export function runScheduleBasedClassSyncOnce() {
    applyScheduleBasedClassSync();
}

/** Puts the quiz ticket in the weather card's footer; a live refresh with the same ticket leaves it be. */
function setQuizFooter(footer, html, classId) {
    if (!footer.isConnected) return;
    const key = `${classId}:${hashMarkup(html)}`;
    if (footer.dataset.quizKey === key && (footer.firstElementChild || !html)) return;
    glide([...(footer.parentElement?.children || [])].filter((el) => el !== footer), () => { footer.innerHTML = html; });
    footer.dataset.quizKey = key;
    if (!html) return;
    const btn = footer.querySelector('#quiz-week-trigger-btn');
    // Fetch the stage while the teacher is still reading the card, so the press opens it at once.
    const loadStage = () => import('../ui/modals/quizOfTheWeek.js');
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => loadStage().catch(quietly('features/home.js')), { timeout: 4000 });
    btn?.addEventListener('pointerenter', () => loadStage().catch(quietly('features/home.js')), { once: true });
    btn?.addEventListener('click', () => {
        if (btn.classList.contains('is-opening')) return;
        btn.classList.add('is-opening');
        btn.setAttribute('aria-busy', 'true');
        loadStage()
            .then((m) => m.openQuizModal(classId))
            .catch((error) => {
                console.error('Quiz stage could not load:', error);
                import('../ui/effects.js').then((fx) => fx.showToast('The Quiz of the Week could not open. Please try again.', 'error')).catch(quietly('features/home.js'));
            })
            .finally(() => {
                btn.classList.remove('is-opening');
                btn.removeAttribute('aria-busy');
            });
    });
}

async function injectQuizButton() {
    const footer = document.getElementById('weather-card-footer');
    if (!footer) return;

    const classId = footer.dataset.quizClass || '';

    if (!classId) {
        // No class selected — no quiz button
        return;
    }

    try {
        const quizState = await shouldShowQuizButton(classId);

        if (quizState === 'show') {
            // Show Quiz button
            const quiz = await import('../db/actions/quizOfTheWeek.js').then(m =>
                m.getQuizForClass(classId)
            );
            const questionCount = (quiz?.questions || []).filter(q => q.type === 'mcq').length;

            setQuizFooter(footer, quizLaunchButtonHtml({ questionCount }), classId);
        } else if (quizState === 'completed') {
            // Show completed state with results button
            setQuizFooter(footer, quizLaunchButtonHtml({ completed: true }), classId);
        } else {
            // All other states (not_first_lesson, outside_time, etc.): no ticket. A live
            // refresh keeps the card, so a ticket from earlier is taken down here.
            setQuizFooter(footer, '', classId);
        }
    } catch (e) {
        console.warn('Quiz button injection failed:', e);
    }
}

export function setupHomeListeners() {
    document.querySelectorAll('[data-special-quest-id]').forEach((button) => {
        button.addEventListener('click', async () => {
            const event = (state.get('allQuestEvents') || []).find((item) => item.id === button.dataset.specialQuestId);
            if (!event) return;
            const { openSpecialQuestRunner } = await import('../ui/modals/specialQuest.js');
            openSpecialQuestRunner(event);
        });
    });
    const infoBtn = document.getElementById('app-info-btn');
    if (infoBtn) {
        const newBtn = infoBtn.cloneNode(true);
        infoBtn.parentNode.replaceChild(newBtn, infoBtn);
        newBtn.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();
            modals.openAppInfoModal();
        });
    }
    // The guide wires its own close, chapter and search controls (ui/modals/adventurersGuide.js).
}

export async function maybeAutoShowGuideForTeacher(user) {
    if (!user?.uid) return;

    const teacherState = await loadTeacherJourneyState(user);
    if (teacherState.guideShownAt) return;

    setTimeout(() => {
        modals.openAppInfoModal({ audience: 'teacher', chapter: 'start' });
    }, 900);

    try {
        await markTeacherGuideSeen(user);
    } catch (error) {
        console.warn('Could not mark guide as seen for teacher:', error);
    }
}

// The wax on a holiday's note, by school-calendar theme.
const HOLIDAY_WAX = { winter: 'berry', spring: 'rose', national: 'sky', remembrance: 'slate', kites: 'teal', dove: 'sky', local: 'honey', summer: 'honey', flowers: 'rose', break: 'moss' };

/** The chest that rattles on a special day's note when the class can open its treasure. */
const TREASURE_CHEST = `<svg class="hv-note__chest" viewBox="0 0 40 36" width="28" height="25">
        <defs><linearGradient id="hv-chest-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a35c"/><stop offset="1" stop-color="#9c5f2a"/></linearGradient><linearGradient id="hv-chest-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset="1" stop-color="#e2a02c"/></linearGradient></defs>
        <rect x="4" y="15" width="32" height="17" rx="3.5" fill="url(#hv-chest-wood)"/><path d="M4 18.5h32" stroke="#7c481d" stroke-opacity=".35" stroke-width="1.5"/>
        <path class="hv-note__lid" d="M4.5 15.5C4.5 8 11 4 20 4s15.5 4 15.5 11.5z" fill="url(#hv-chest-wood)"/>
        <path d="M8 6.5v25M32 6.5v25" stroke="url(#hv-chest-gold)" stroke-width="2.6"/><rect x="16.5" y="12.5" width="7" height="8.5" rx="2" fill="url(#hv-chest-gold)"/><circle cx="20" cy="16.5" r="1.3" fill="#8a5316"/>
    </svg>`;

function ceremonyPillHtml(cls, pending, { seen = false } = {}) {
    const isGrowth = cls.questLevel === 'Pre-Junior';
    const name = isGrowth ? 'Growth Festival' : 'Ceremony of the Month';
    const label = seen ? `Watch the ${pending.monthName} ${name} again (watched today)` : `Start the ${pending.monthName} ${name}`;
    return noteHtml({
        tone: isGrowth ? 'moss' : 'gold', icon: seen ? 'fa-check' : (isGrowth ? 'fa-seedling' : 'fa-trophy'),
        title: `${pending.monthName} ${isGrowth ? name : 'Ceremony'}`, line: seen ? 'Watched today. Play it again' : 'Everything is ready. Begin!',
        extraClass: `hv-note--ceremony${seen ? ' is-seen' : ''}`, tagName: 'button',
        attrs: `id="${seen ? 'ceremony-seen-pill' : 'trigger-ceremony-btn'}" data-class-id="${escapeHtml(cls.id)}" aria-label="${escapeHtml(label)}"`
    });
}

function toast(message, kind) {
    import('../ui/effects.js').then((fx) => fx.showToast(message, kind)).catch(quietly('features/home.js'));
}

function wireCeremonyPill(classId) {
    const btn = document.getElementById('trigger-ceremony-btn');
    if (!btn) return;
    btn.onclick = (e) => {
        e.stopPropagation();
        if (btn.dataset.opening) return;
        btn.dataset.opening = '1';
        // The badge lights up at once (the ceremony may take a moment to load), then fills the screen.
        btn.classList.add('is-igniting');
        const unlight = () => setTimeout(() => btn.classList.remove('is-igniting'), 1600);
        import('./ceremony.js')
            .then(m => m.checkAndInitCeremony(classId).then(params => {
                if (params) m.startCeremony(params, { origin: btn });
                else toast('No ceremony is waiting for this class right now.', 'info');
            }))
            .catch(() => toast('The ceremony could not load. Check the connection and try again.', 'error'))
            .finally(() => { delete btn.dataset.opening; unlight(); });
    };
}

let ceremonySeenMidnight = null;

/** A watched ceremony's greyed badge: tap to watch it again today; it leaves at midnight. */
function wireCeremonySeenPill(classId) {
    const btn = document.getElementById('ceremony-seen-pill');
    if (!btn) return;
    btn.onclick = (e) => {
        e.stopPropagation();
        if (btn.dataset.opening) return;
        btn.dataset.opening = '1';
        // The badge lights up at once (the ceremony may take a moment to load), then fills the screen.
        btn.classList.add('is-igniting');
        const unlight = () => setTimeout(() => btn.classList.remove('is-igniting'), 1600);
        import('./ceremony.js')
            .then((m) => m.replayCeremony(classId, { origin: btn }).then((params) => {
                if (!params) toast('This ceremony cannot be replayed right now.', 'info');
            }))
            .catch(() => toast('The ceremony could not load. Check the connection and try again.', 'error'))
            .finally(() => { delete btn.dataset.opening; unlight(); });
    };
    if (ceremonySeenMidnight) clearTimeout(ceremonySeenMidnight);
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    ceremonySeenMidnight = setTimeout(() => {
        ceremonySeenMidnight = null;
        document.getElementById('ceremony-seen-pill')?.remove();
    }, midnight - now);
}

/** The Realm Raid pill: the whole school's raid, from its herald week to a few days after it. Once the raid is over it has a ✕. */
function raidPillHtml() {
    const pill = raidPill(getRaidView());
    if (!pill || isRaidChipClosed()) return '';
    const closable = canCloseRaidChip();
    const story = hasNewRaidStory();
    const chip = noteHtml({
        tone: 'night', icon: 'fa-shield-halved', title: pill.title, line: [pill.eyebrow, pill.tag].filter(Boolean).join(' · '), tagName: 'button',
        extraClass: `${pill.won ? 'is-won' : ''}${closable ? ' has-close' : ''}${story ? ' has-story' : ''}`,
        attrs: `data-home-raid aria-label="${escapeHtml(`Open the Realm Raid. ${pill.title}${story ? '. A new story is waiting' : ''}`)}"`
    });
    return `<span id="home-raid-pill" class="raid-chip" data-sig="${escapeHtml(raidPillSig(pill))}">${chip}${closable
        ? '<button type="button" class="raid-chip__close" data-home-raid-close aria-label="Hide the Realm Raid result" title="Hide"><i class="fas fa-xmark" aria-hidden="true"></i></button>' : ''}</span>`;
}

function raidPillSig(pill) {
    return pill ? [pill.eyebrow, pill.title, pill.won ? 1 : 0, hasNewRaidStory() ? 1 : 0, canCloseRaidChip() ? 1 : 0].join('|') : '';
}

let raidPillWatch = false;
function watchRaidPill() {
    if (raidPillWatch) return;
    raidPillWatch = true;
    document.addEventListener('click', (event) => {
        if (event.target.closest?.('[data-home-raid-close]')) {
            closeRaidChip();
            toast('The raid result is put away. You can still open the raid from the Quest Calendar.', 'info');
        } else if (event.target.closest?.('[data-home-raid]')) openRealmRaid();
    });
    subscribeRaid(() => {
        const html = raidPillHtml().trim();
        const current = document.getElementById('home-raid-pill');
        if (current) {
            if (!html) current.remove();
            else if (current.dataset.sig !== raidPillSig(raidPill(getRaidView()))) current.outerHTML = weighNote(NOTE_WEIGHT.raid, html);
            return;
        }
        if (html) document.getElementById('home-reminders-container')?.insertAdjacentHTML('afterbegin', weighNote(NOTE_WEIGHT.raid, html));
    });
}

/** `dayName` is the special day already hanging over the village: it gets no note of its own, unless its treasure waits there. */
export function getReminderPills(classId, { dayName = '' } = {}) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    let pills = [];

    watchRaidPill();
    const raid = raidPillHtml();
    if (raid) pills.push(weighNote(NOTE_WEIGHT.raid, raid));

    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const todaySuffix = `-${mm}-${dd}`;

    // 1. STUDENT BIRTHDAYS & NAMEDAYS
    let relevantStudents = state.get('allStudents');
    if (classId) {
        relevantStudents = relevantStudents.filter(s => s.classId === classId);
    } else {
        const myClassIds = state.get('allTeachersClasses').map(c => c.id);
        relevantStudents = relevantStudents.filter(s => myClassIds.includes(s.classId));
    }

    relevantStudents.forEach(s => {
        if (s.birthday && s.birthday.endsWith(todaySuffix)) {
            pills.push(weighNote(NOTE_WEIGHT.birthday, noteHtml({ tone: 'rose', emoji: '🎂', title: `Happy birthday, ${s.name.split(' ')[0]}!`, line: 'Today', today: true })));
        }
        if (s.nameday && s.nameday.endsWith(todaySuffix)) {
            pills.push(weighNote(NOTE_WEIGHT.birthday, noteHtml({ tone: 'sky', emoji: '🎈', title: `${s.name.split(' ')[0]}'s name day`, line: 'Today', today: true })));
        }
    });

    if (canUseFeature('scholarScroll')) {
        const todaysTests = getNextAssessmentOccurrenceForToday(classId);
        todaysTests.forEach((assignment) => {
            const classLine = assignment.classData ? `${assignment.classData.logo || '📚'} ${assignment.classData.name}` : 'Today';
            const wax = { red: 'berry', rose: 'rose', orange: 'honey', emerald: 'moss', slate: 'slate' };
            pills.push(weighNote(NOTE_WEIGHT.test, noteHtml({
                tone: wax[assignment.tone] || 'rose', icon: `fa-${assignment.icon}`, title: assignment.testData?.title || 'Test today',
                line: [classId ? assignment.statusLabel : classLine, assignment.chipLabel].filter(Boolean).join(' · '), today: true
            })));
        });
    }

    // 2. CEREMONY REMINDER — previous instructional month only (never August),
    // and only when the class really earned stars that month (undone test stars count as nothing).
    if (classId) {
        const cls = state.get('allSchoolClasses').find(c => c.id === classId);
        const pending = resolvePendingCeremonyMonth(now);
        const record = cls && pending ? cls.ceremonyHistory?.[pending.monthKey] : null;
        const isDone = !!record?.complete;
        if (cls && pending && isDone && ceremonyWatchedOnDay(record, new Date())) {
            // Watched today: the badge stays, greyed and quiet, until midnight.
            pills.push(weighNote(NOTE_WEIGHT.seen, ceremonyPillHtml(cls, pending, { seen: true })));
            setTimeout(() => wireCeremonySeenPill(classId), 100);
        } else if (cls && pending && !isDone) {
            const verdict = getCeremonyStarVerdict(classId, pending.monthKey);
            if (verdict === true) {
                pills.push(weighNote(NOTE_WEIGHT.ready, ceremonyPillHtml(cls, pending)));
                setTimeout(() => wireCeremonyPill(classId), 100);
            } else if (verdict === undefined) {
                ensureCeremonyStarVerdict(classId, pending.monthKey).then((hasStars) => {
                    if (!hasStars || state.get('globalSelectedClassId') !== classId) return;
                    const container = document.getElementById('home-reminders-container');
                    if (!container || document.getElementById('trigger-ceremony-btn')) return;
                    container.insertAdjacentHTML('afterbegin', weighNote(NOTE_WEIGHT.ready, ceremonyPillHtml(cls, pending)));
                    wireCeremonyPill(classId);
                });
            }
        }
    }

    // 3. HOLIDAYS AND CELEBRATIONS from the school calendar (utils/schoolCalendar.mjs):
    // the holiday going on today or coming within three weeks, and a celebration day
    // (lessons as normal) today or within the week.
    // How early a day's chip shows: a big break 10 days ahead, a single day off 5, a celebration 4.
    const calendarDays = upcomingSchoolDays(now, { holidayDays: 10, celebrationDays: 4 });
    if (calendarDays.holiday?.phase === 'upcoming' && calendarDays.holiday.singleDay && calendarDays.holiday.inDays > 5) calendarDays.holiday = null;
    // A special day's treasure (features/dayTreasureDays.js) lives on that day's chip. The active
    // class (selected in the header, in its lesson) opens it there; before that the chip says when.
    const todayIso = toIsoDay(now);
    const activeTreasure = activeClassTreasure();
    let activeShown = false;
    const weekday = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
    const treasureLook = (specialIso) => {
        if (activeTreasure?.specialIso === specialIso) {
            activeShown = true;
            const t = activeTreasure;
            return {
                tagName: 'button',
                extraClass: `hv-note--treasure${t.opened ? '' : ' is-ready'}`,
                sealHtml: t.opened ? GOLD_COIN_HTML : TREASURE_CHEST,
                title: t.opened ? `${t.name}` : `Open ${t.name}!`,
                line: t.opened ? 'Treasure opened. See it again' : 'The chest is waiting for you',
                attrs: `data-day-treasure="${escapeHtml(t.id)}" data-day-treasure-class="${escapeHtml(t.classId)}" aria-label="${escapeHtml(t.opened ? `See ${t.name} again` : `Open ${t.name} for ${t.classLabel}`)}"`,
            };
        }
        const planned = treasureForSpecial(specialIso);
        const days = planned ? eventWindow(planned).filter((iso) => iso >= todayIso) : [];
        if (!days.length) return null;
        return { line: days[0] === todayIso ? "A treasure waits in today's lessons" : `A treasure on ${days.map(weekday).join(' & ')}` };
    };
    if (calendarDays.holiday) {
        const { range, special, phase, inDays, singleDay } = calendarDays.holiday;
        const name = phase === 'today' ? ((special?.also ? `${special.name} & ${special.also.name}` : special?.name) || range.name || 'Holiday') : (range.name || special?.name || 'Holiday');
        const emoji = (phase === 'today' ? special?.icon : range.icon) || special?.icon || '🏖️';
        const endLabel = formatPillDate(range.end);
        const tag = phase === 'today'
            ? (singleDay ? 'Today' : `Until ${endLabel}`)
            : (inDays === 1 ? 'Tomorrow' : `in ${inDays} days`);
        const treasure = treasureLook(phase === 'today' ? todayIso : range.start);
        if (phase !== 'today' || !dayName || treasure) pills.push(weighNote(treasure?.tagName ? NOTE_WEIGHT.ready : phase === 'today' ? NOTE_WEIGHT.today : inDays <= 1 ? NOTE_WEIGHT.today : NOTE_WEIGHT.soon, noteHtml({
            tone: HOLIDAY_WAX[special?.theme] || 'moss', emoji, title: name, line: phase === 'today' ? `No lessons · ${tag}` : `Holiday ${tag}`, today: phase === 'today',
            ...treasure
        })));
    }
    const celebrationPill = (special, inDays, specialIso) => {
        const when = inDays === 0 ? 'Today, lessons as normal' : (inDays === 1 ? 'Tomorrow' : (inDays === -1 ? 'Yesterday' : (inDays < 0 ? `${-inDays} days ago` : `In ${inDays} days`)));
        const treasure = treasureLook(specialIso);
        return weighNote(treasure?.tagName ? NOTE_WEIGHT.ready : inDays === 0 ? NOTE_WEIGHT.today : NOTE_WEIGHT.soon, noteHtml({ tone: 'honey', emoji: special.icon, title: special.name, line: when, today: inDays === 0, ...treasure }));
    };
    if (calendarDays.celebration) {
        const { special, inDays, iso } = calendarDays.celebration;
        if (inDays !== 0 || special.name !== dayName || treasureLook(iso)) pills.push(celebrationPill(special, inDays, iso));
    }
    // The active class's treasure when its day has no chip of its own (it opens just after the day).
    if (activeTreasure && !activeShown) {
        const special = describeSchoolDay(activeTreasure.specialIso).headline;
        const inDays = Math.round((Date.parse(`${activeTreasure.specialIso}T12:00:00Z`) - Date.parse(`${todayIso}T12:00:00Z`)) / 86400000);
        if (special) pills.push(celebrationPill(special, inDays, activeTreasure.specialIso));
    }

    // 4. QUEST EVENTS (Test/Vocab/etc) — use smart date parser (any format)
    const events = state.get('allQuestEvents') || [];
    const sortedEvents = [...events].sort((a, b) => {
        const da = utils.parseFlexibleDate(a.date);
        const db = utils.parseFlexibleDate(b.date);
        return (da || 0) - (db || 0);
    });

    // When viewing a specific class, pre-compute which dates the class has lessons
    // so we only show events relevant to that class.
    const allSchoolClasses = state.get('allSchoolClasses') || [];
    const allScheduleOverrides = state.get('allScheduleOverrides') || [];
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};

    sortedEvents.forEach(e => {
        // Day Treasures live on their day's chip above.
        if (normalizeQuestType(e.type) === 'day_treasure') return;
        const eventDate = utils.parseFlexibleDate(e.dateKey || e.date);
        if (!eventDate) return;
        eventDate.setHours(0, 0, 0, 0);

        // Show only from today through end of month
        if (eventDate < now || eventDate > endOfMonth) return;

        // --- CLASS RELEVANCY FILTER ---
        // In a class view, only show the event if that class actually has a lesson on that day.
        // utils.getClassesOnDay uses parseDDMMYYYY which handles both DD-MM-YYYY and YYYY-MM-DD.
        if (classId) {
            const d = eventDate;
            const eventDateDDMMYYYY = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
            const classesOnThatDay = utils.getClassesOnDay(eventDateDDMMYYYY, allSchoolClasses, allScheduleOverrides, classEndDates);
            if (!classesOnThatDay.some(c => c.id === classId)) return; // Skip — not a lesson day for this class
        }

        const diffTime = eventDate - now;
        // Χρησιμοποιούμε round για να αποφύγουμε μικρολάθη στα milliseconds
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        const timeText = diffDays === 0 ? "Today!" : (diffDays === 1 ? "Tomorrow!" : `in ${diffDays} days`);

        const normalizedType = normalizeQuestType(e.type);
        const title = e.details?.title || QUEST_TYPE_LABELS[normalizedType] || (normalizedType === 'double_star_day' ? '2x Star Day' : normalizedType === 'reason_bonus_day' ? 'Reason Bonus Day' : e.type);
        const isDoubleStar = title.toLowerCase().includes('2x star');
        pills.push(weighNote(diffDays === 0 ? NOTE_WEIGHT.today : NOTE_WEIGHT.soon, noteHtml({ tone: isDoubleStar ? 'gold' : 'plum', icon: isDoubleStar ? 'fa-bolt-lightning' : 'fa-wand-magic-sparkles', title, line: `Quest event · ${timeText}`, today: diffDays === 0 })));
    });


    const todaysSpecial = sortedEvents.find((event) => {
        const eventDate = utils.parseFlexibleDate(event.dateKey || event.date);
        return eventDate && eventDate.toDateString() === now.toDateString() && isSpecialQuestType(normalizeQuestType(event.type)) && (!classId || !event.classId || event.classId === classId);
    });
    if (todaysSpecial) {
        pills.push(weighNote(NOTE_WEIGHT.start, noteHtml({
            tone: 'moss', icon: 'fa-play', title: "Start today's quest", line: 'Special Quest', today: true, tagName: 'button', attrs: `data-special-quest-id="${escapeHtml(todaysSpecial.id)}"`
        })));
    }

    // 5. ACTIVE BOUNTY: how far it is; the note leads to the bounty board under Home's cards.
    if (classId) {
        const bounty = state.get('allQuestBounties').find(b => b.classId === classId && b.status === 'active' && (b.type === 'standard' || b.type === 'timer'));
        if (bounty) {
            const timed = bounty.type === 'timer';
            const share = timed ? 0 : Math.min(1, (Number(bounty.currentProgress) || 0) / Math.max(1, Number(bounty.target) || 1));
            const audience = bountyAudienceLabel(bounty);
            pills.push(weighNote(NOTE_WEIGHT.bounty, noteHtml({
                tone: 'ember', icon: timed ? 'fa-stopwatch' : 'fa-bullseye', title: bounty.title || 'Bounty', tagName: 'button', today: true,
                line: `Bounty${audience ? ` for ${audience}` : ''} · ${timed ? 'the clock is running' : `${bounty.currentProgress || 0} of ${bounty.target} stars`}`,
                trailingHtml: timed ? '' : `<span class="hv-bar" aria-hidden="true"><i style="--share:${share.toFixed(3)}"></i></span>`,
                extraClass: 'hv-note--bounty', attrs: 'data-home-bounty'
            })));
        }
    }

    // 6. The hero of the day, with what the title brings.
    const reigningHero = state.get('reigningHero');
    if (reigningHero && classId) {
        const name = String(reigningHero.name || '');
        pills.push(weighNote(NOTE_WEIGHT.hero, noteHtml({
            tone: 'gold', title: name.split(' ')[0], line: 'Reigning Hero', extraClass: 'hv-note--hero',
            sealHtml: reigningHero.avatar ? `<img src="${escapeHtml(reigningHero.avatar)}" alt="">` : escapeHtml(name.charAt(0)),
            trailingHtml: '<span class="hv-note__perks"><i class="fas fa-shield-alt" title="Hero&#39;s Boon (+1 Star)"></i><i class="fas fa-tags" title="Merchant&#39;s Favorite (-2 Gold)"></i></span>'
        })));
    }

    if (pills.length === 0) return '';
    return pills.join('');
}

// --- Daily Wisdom quote (shared Firestore cache, one generation per day) ---

function dailyQuoteDocId(dayKey) {
    return `daily_content_${dayKey}_${DAILY_QUOTE_TYPE}`;
}

function readQuoteHistory() {
    try {
        const parsed = JSON.parse(localStorage.getItem(DAILY_QUOTE_HISTORY_KEY) || '[]');
        return Array.isArray(parsed) ? parsed.filter((entry) => entry && entry.day && entry.text) : [];
    } catch (_) {
        return [];
    }
}

function rememberQuote(dayKey, text) {
    try {
        const history = readQuoteHistory().filter((entry) => entry.day !== dayKey);
        history.unshift({ day: dayKey, text });
        localStorage.setItem(DAILY_QUOTE_HISTORY_KEY, JSON.stringify(history.slice(0, DAILY_QUOTE_HISTORY_LIMIT)));
    } catch (_) { /* storage full or blocked: history is only a nicety */ }
}

function shiftDayKey(dayKey, deltaDays) {
    const [y, m, d] = dayKey.split('-').map(Number);
    return utils.getLocalIsoDateString(new Date(y, m - 1, d + deltaDays));
}

/** Quotes from the last few days: local history plus the shared cache (few reads, generator only). */
async function collectRecentQuotes(todayKey) {
    const recent = readQuoteHistory().filter((entry) => entry.day !== todayKey).map((entry) => entry.text);
    const dayKeys = Array.from({ length: DAILY_QUOTE_LOOKBACK_DAYS }, (_, i) => shiftDayKey(todayKey, -(i + 1)));
    const snaps = await Promise.all(dayKeys.map((key) =>
        getDoc(doc(db, dataPath('daily_cache'), dailyQuoteDocId(key))).catch(() => null)
    ));
    snaps.forEach((snap) => {
        const text = snap?.exists?.() ? String(snap.data()?.content || '').trim() : '';
        if (text && !recent.includes(text)) recent.push(text);
    });
    return recent;
}

async function generateFreshQuote(todayKey, recentQuotes) {
    const avoid = [...recentQuotes, getCuratedDailyQuote(todayKey)];
    // Two tries at most: the second one sees the rejected line too.
    for (let attempt = 0; attempt < 2; attempt += 1) {
        const raw = await callGeminiApi(
            DAILY_QUOTE_SYSTEM_PROMPT,
            buildDailyQuoteUserPrompt(todayKey, avoid),
            { retries: 1, baseDelay: 500, timeoutMs: 20000, maxTokens: 80 }
        );
        const quote = cleanGeneratedQuote(raw);
        if (isUsableQuote(quote) && !isTooSimilarQuote(quote, avoid)) return quote;
        if (quote) avoid.unshift(quote);
    }
    return '';
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readSharedQuote(docRef) {
    const snap = await getDoc(docRef);
    return snap.exists() ? String(snap.data()?.content || '').trim() : '';
}

/**
 * Atomically decides who generates today's quote. Returns
 * { content } when it already exists, { claimed: true } for the one laptop that
 * should call the AI, { wait: true } while another laptop is generating, and
 * { exhausted: true } once the day's attempt budget is spent.
 */
async function claimDailyQuote(docRef, todayKey) {
    const { runTransaction } = await import('../firebase.js');
    return runTransaction(db, async (tx) => {
        const snap = await tx.get(docRef);
        const data = snap.exists() ? snap.data() : {};
        const decision = decideDailyQuoteClaim(data, Date.now(), DAILY_QUOTE_MAX_ATTEMPTS);
        if (decision === 'use') return { content: String(data.content).trim() };
        if (decision === 'exhausted') return { exhausted: true };
        if (decision === 'wait') return { wait: true };
        tx.set(docRef, {
            date: todayKey,
            type: DAILY_QUOTE_TYPE,
            attempts: (Number(data?.attempts) || 0) + 1,
            claimedUntil: Date.now() + DAILY_QUOTE_CLAIM_MS
        }, { merge: true });
        return { claimed: true };
    });
}

async function getDailyQuote() {
    const todayKey = utils.getLocalIsoDateString();
    const docId = dailyQuoteDocId(todayKey);
    const localKey = `gcq_daily_content_${docId}`;
    const curated = getCuratedDailyQuote(todayKey);

    // 0. This laptop already has today's quote: no reads, no AI.
    try {
        const localCached = localStorage.getItem(localKey);
        if (localCached) return localCached;
    } catch (e) {
        console.warn("Local quote cache read failed.", e);
    }

    if (dailyContentInFlight.has(docId)) {
        return dailyContentInFlight.get(docId);
    }

    const requestPromise = (async () => {
        const docRef = doc(db, dataPath('daily_cache'), docId);
        const keep = (text) => {
            try { localStorage.setItem(localKey, text); } catch (_) { /* ignore */ }
            rememberQuote(todayKey, text);
            return text;
        };

        // 1. Shared cache: one read, and every laptop in the school gets the same quote.
        try {
            const content = await readSharedQuote(docRef);
            if (content) return keep(content);
        } catch (e) {
            console.warn("Daily quote cache read failed; showing today's curated line.");
            return curated;
        }

        // 2. Without Elite AI, the day's curated line (it still changes daily).
        if (!canUseFeature('eliteAI')) return curated;

        // 3. Claim the day's generation so only one laptop ever calls the AI.
        let claim;
        try {
            claim = await claimDailyQuote(docRef, todayKey);
        } catch (e) {
            // Offline or blocked: never generate without a claim.
            console.warn("Daily quote claim failed; showing today's curated line.", e);
            return curated;
        }
        if (claim.content) return keep(claim.content);
        if (claim.exhausted) return curated;
        if (claim.wait) {
            for (const delay of DAILY_QUOTE_WAIT_POLLS) {
                await pause(delay);
                const content = await readSharedQuote(docRef).catch(() => '');
                if (content) return keep(content);
            }
            return curated;
        }

        try {
            const recent = await collectRecentQuotes(todayKey);
            const content = await generateFreshQuote(todayKey, recent);
            if (!content) throw new Error('AI returned no usable fresh quote.');

            try {
                const { setDoc } = await import('../firebase.js');
                await setDoc(docRef, { content, claimedUntil: 0 }, { merge: true });
            } catch (e) {
                console.error("Failed to save to cache", e);
            }
            return keep(content);
        } catch (e) {
            console.error(e);
            // Release the claim so a later visit may retry, within the day's attempt budget.
            try {
                const { setDoc } = await import('../firebase.js');
                await setDoc(docRef, { claimedUntil: 0 }, { merge: true });
            } catch (_) { /* the claim simply expires */ }
            return curated;
        }
    })().finally(() => {
        dailyContentInFlight.delete(docId);
    });

    dailyContentInFlight.set(docId, requestPromise);
    return requestPromise;
}


/**
 * SOURCE OF TRUTH: This function implements the EXACT math from the Team Quest (tabs.js).
 * It uses a monthly modifier based on holidays rather than counting lessons.
 */
// The Chronicle's Ember Oaths page arrives with the oaths listener, after Home's first draw.
state.subscribe(['allEmberOaths'], () => {
    const tab = document.getElementById('about-tab');
    if (state.get('globalSelectedClassId') && tab && !tab.classList.contains('hidden') && !document.body.classList.contains('gcq-mobile')) renderHomeTab();
});
