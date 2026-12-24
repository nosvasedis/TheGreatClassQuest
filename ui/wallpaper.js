import '../styles/wallpaper_tower.css';
import '../styles/wallpaper_cards.css';
import '../styles/wallpaper_deck.css';
import '../styles/wallpaper_card_art.css';
import { quietly } from '../utils/runtimeMetrics.js';
import { onSecond } from '../utils/clock.mjs';
import { db, collection, query, where, getDocs, writeBatch, serverTimestamp, limit, doc } from '../firebase.js';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { callGeminiApi } from '../api.js';
import { parseDailyWallpaperAiItems } from '../utils/aiJson.js';
import { canUseFeature } from '../utils/subscription.js';
import * as constants from '../constants.js';
import { getNextAssessmentOccurrenceForToday, getUpcomingScheduledAssessment } from '../features/assessmentConfig.js';
import { fetchDailySpice } from '../features/home.js';
import { WALLPAPER_WEATHER_CLASSES, wallpaperClassesForCode } from '../features/weatherTheme.js';
import { fetchLiveWeather, applyLiveSky, LIVE_WEATHER_TTL_MS } from '../features/liveWeather.js';
import { paintSkySurface } from '../features/skyWeatherStage.js';
import { chooseCardPlacement } from '../utils/wallpaperLayout.mjs';
import { bountyAudienceTagHtml } from './bountyAudienceTag.js';
import { LANGUAGE_CARD_TYPES, LANGUAGE_CARD_FEATURES, hydrateLanguageCard, getLanguageCardDeck } from './wallpaperLanguageCards.js';
import { SKY_CARD_TYPES, getSkyCardDeck, hydrateSkyCard, getLiveWeatherCard, rememberSkyWeather } from './wallpaperSkyCards.js';
import { ATLAS_CARD_TYPES, getAtlasCardDeck, hydrateAtlasCard } from './wallpaperAtlasCards.js';
import { QUEST_CARD_TYPES, QUEST_CARD_FEATURES, getQuestCardDeck, hydrateQuestCard } from './wallpaperQuestCards.js';
import { CALENDAR_CARD_TYPES, celebrationSoon, hydrateCalendarCard, isBackFromBreak, nextClosure } from './wallpaperCalendarCards.js';
import { takeProjectorCard } from './wallpaperQueue.mjs';
import {
    CARD_FAMILIES,
    CARD_DURATION_CHOICES,
    buildSkyCardInner,
    describeArc,
    escapeCardText,
    filterDeckByFamilies,
    getCardFamilyKey,
    getLessonDialArc,
    getSunProgress,
    normalizeWallpaperPrefs
} from './wallpaperDeck.mjs';
import { playPortalOpen, playPortalClose, enterFullscreen, leaveFullscreen } from './wallpaperPortal.js';
import { HOURGLASS } from './wallpaperScene.mjs';
import { CARD_BOARD, FAMILY_ART } from './wallpaperArt.mjs';
import { formatWallTimer, hourglassTone, HOURGLASS_MINUTES } from './wallpaperTimer.mjs';
import { lookOf, monthLookFor } from '../features/questWorld/monthLook.mjs';
import { openQuietDragonFrom } from './quietDragonButton.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import {
    getAbsentHeroesCard,
    getActiveSpecialQuestCard,
    getAiCard,
    getAttendanceStreakCard,
    getBirthdayCard,
    getClassAttendanceCard,
    getClassBountyCard,
    getClassFamiliarHatchWatchCard,
    getClassFamiliarParadeCard,
    getClassGoldRankingCard,
    getClassGoldTopTrioCard,
    getClassMoodCheckCard,
    getClassQuestCard,
    getClassRankVsSchoolCard,
    getClassSeasonSnapshotCard,
    getContextCard,
    getDailyChallengeCard,
    getGiantClockCard,
    getGreekNamedayCard,
    getGuildLeaderboardCard,
    getLessonMilestoneCard,
    getMathChallengeCard,
    getMathMagicCard,
    getMindfulnessCard,
    getMotivationCard,
    getNamedayCard,
    getOrthodoxCalendarCard,
    getPuzzleOfTheDayCard,
    getQuestMapPositionCard,
    getRandomLeagueRaceCard,
    getRecentAwardCard,
    getReigningHeroCard,
    getSchoolActiveBountiesCard,
    getSchoolAdventureCountCard,
    getSchoolAttendanceCard,
    getSchoolGoldLeaderCard,
    getSchoolLeaderboardCard,
    getSchoolPulseCard,
    getSchoolTopStudentCard,
    getSchoolUpcomingEventCard,
    getSeasonalCard,
    getSpecificLogCard,
    getStoryCard,
    getStudentFunFactCard,
    getStudentSpotlightCard,
    getTeacherShoutoutCard,
    getTestLuckCard,
    getTimekeeperCard,
    getTopDailyStudentCard,
    getTopMonthlyStudentCard,
    getTreasuryCard,
    getUpcomingTestCountdownCard,
    getWeatherCard,
    refreshLiveClockCard
} from './wallpaperClassicCards.js';
import { WONDER_CARD_TYPES, WONDER_FOR_AI_CARD, hydrateWonderCard } from './wallpaperWonderCards.js';

// Proper Fisher-Yates shuffle for true variety
function shuffleDeck(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// Returns a human-readable age/level description for AI prompts
function getLevelLabel(questLevel) {
    return utils.getLeagueAiAudience(questLevel);
}

const CARD_FEATURE_REQUIREMENTS = {
    // The AI cards work on every plan: without Elite AI they draw from the Wonder Library.
    school_upcoming_event: 'calendar',
    class_test_luck: 'scholarScroll',
    upcoming_test_countdown: 'scholarScroll',
    guild_leaderboard: 'guilds',
    story_sentence: 'storyWeavers',
    class_familiar_parade: 'familiars',
    class_familiar_hatch_watch: 'familiars',
    school_adventure_count: 'adventureLog',
    reigning_hero_spotlight: 'adventureLog',
    log: 'adventureLog',
    ...LANGUAGE_CARD_FEATURES,
    ...QUEST_CARD_FEATURES
};

function getCardBaseType(cardType) {
    return String(cardType || '').split(':')[0];
}

function getWallpaperCapabilities() {
    return {
        guilds: canUseFeature('guilds'),
        calendar: canUseFeature('calendar'),
        scholarScroll: canUseFeature('scholarScroll'),
        storyWeavers: canUseFeature('storyWeavers'),
        familiars: canUseFeature('familiars'),
        adventureLog: canUseFeature('adventureLog'),
        eliteAI: canUseFeature('eliteAI'),
        quizOfTheWeek: canUseFeature('quizOfTheWeek'),
        heroCampfire: canUseFeature('heroCampfire'),
        heroProgression: canUseFeature('heroProgression')
    };
}

function canRenderCardForTier(cardType, capabilities = getWallpaperCapabilities()) {
    const requiredFeature = CARD_FEATURE_REQUIREMENTS[getCardBaseType(cardType)];
    if (!requiredFeature) return true;
    return capabilities[requiredFeature] === true;
}

function filterDeckForTier(cards, capabilities = getWallpaperCapabilities()) {
    return cards.filter((cardType) => canRenderCardForTier(cardType, capabilities));
}

let directorTimeout = null;
let wallpaperTimerInterval = null;
let wallpaperTimerHideTimeout = null;
let clockInterval = null;
let escListener = null;
let isRunning = false;
let lastWeatherRefresh = 0;
const WEATHER_REFRESH_MS = 30 * 60 * 1000; // 30 minutes

const HISTORY_KEY = 'gcq_wall_history';
const SESSION_KEY = 'gcq_wall_session';
const PREFS_KEY = 'gcq_wall_prefs';
const MEMORY_LIMIT = 100;
// Timed blur: the answer clears gradually and is fully visible for the card's last 10 seconds.
const BLUR_FULLY_VISIBLE_LAST_MS = 10000;
const BLUR_MAX_PX = 12;
const CARD_GAP_MS = 4000;
const BACK_STACK_LIMIT = 12;

// Teacher's deck settings for this projector PC (card length, families, wisdom ribbon).
let wallPrefs = loadWallPrefs();

function loadWallPrefs() {
    try { return normalizeWallpaperPrefs(JSON.parse(localStorage.getItem(PREFS_KEY) || 'null')); } catch { return normalizeWallpaperPrefs(null); }
}

function saveWallPrefs(next) {
    wallPrefs = normalizeWallpaperPrefs(next);
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(wallPrefs)); } catch { /* per-device convenience only */ }
}

function getCardDurationMs() {
    return wallPrefs.durationS * 1000;
}

function getBlurRevealMs() {
    const duration = getCardDurationMs();
    return Math.max(duration * 0.6, duration - BLUR_FULLY_VISIBLE_LAST_MS);
}

// Director remote state: pinned card, the card shown before (for "previous"), pending gap timer.
let isPaused = false;
let portalBusy = false;
let pausedRemainingMs = 0;
let cardGapTimeout = null;
let wallIdleTimeout = null;
let wallControlsBound = false;
const backStack = [];
// Timer bounties this screen already announced (the synced status can lag a moment behind).
const finishedTimerIds = new Set();

const clockHandAngles = {
    hour: null,
    minute: null,
    second: null
};

function resetWallpaperClockHandAngles() {
    clockHandAngles.hour = null;
    clockHandAngles.minute = null;
    clockHandAngles.second = null;
}

function setContinuousClockRotation(hand, key, angle) {
    if (!hand) return;
    let nextAngle = angle;
    const previous = clockHandAngles[key];
    if (previous !== null) {
        while (nextAngle < previous) nextAngle += 360;
    }
    clockHandAngles[key] = nextAngle;
    hand.style.transform = `rotate(${nextAngle}deg)`;
}

// ─── The hourglass ──────────────────────────────────────────────────────────

// The class hourglass: started here on the projector (T), kept on this screen only.
let wallHourglass = null;
// How long each countdown on the wall ran in total, so its sand falls true.
const timerTotals = new Map();

function getWallTimerTotal(timer) {
    if (!timerTotals.has(timer.id)) {
        const end = new Date(timer.deadline).getTime();
        const created = timer.createdAt?.toMillis?.() ?? (Number(timer.createdAt?.seconds) * 1000 || NaN);
        timerTotals.set(timer.id, timer.totalMs || Math.max(1000, end - (Number.isFinite(created) && created < end ? created : Date.now())));
    }
    return timerTotals.get(timer.id);
}

function getWallTimerState(timer) {
    const leftMs = Math.max(0, new Date(timer.deadline).getTime() - Date.now());
    const totalMs = getWallTimerTotal(timer);
    const shared = utils.getCountdownTone(timer.deadline);
    const tone = timer.isHourglass ? hourglassTone(leftMs, totalMs) : (shared === 'urgent' ? 'warning' : shared);
    return { leftMs, left: Math.min(1, leftMs / totalMs).toFixed(3), tone: tone === 'warning' || tone === 'critical' ? tone : 'calm', clock: formatWallTimer(leftMs) };
}

function buildWallpaperTimerPill(timer, view) {
    return `
        <div class="wall-timer-pill wall-timer-pill--${view.tone}" data-wall-timer-card style="--left:${view.left}">
            <span class="wall-timer-pill__icon">${HOURGLASS}</span>
            <span class="wall-timer-pill__title">${escapeCardText(timer.title || 'Bounty')}</span>
            ${timer.isHourglass ? '' : bountyAudienceTagHtml(timer, { tone: 'dark' })}
            <span class="wall-timer-pill__clock" data-wall-timer-countdown>${view.clock}</span>
        </div>`;
}

function startHourglass(minutes) {
    closeTimerTray();
    const totalMs = minutes * 60000;
    wallHourglass = { id: `hourglass-${Date.now()}`, isHourglass: true, title: `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`, totalMs, deadline: new Date(Date.now() + totalMs).toISOString() };
    if (wallpaperTimerHideTimeout) { clearTimeout(wallpaperTimerHideTimeout); wallpaperTimerHideTimeout = null; }
    directorGameLoop();
    refitFloatingCard({ glide: true });
    syncRemoteState();
}

function stopHourglass() {
    closeTimerTray();
    if (!wallHourglass) return;
    wallHourglass = null;
    directorGameLoop();
    syncRemoteState();
}

function toggleTimerTray() {
    const tray = document.getElementById('wall-timer-tray');
    if (!tray) return;
    if (!tray.hidden) { closeTimerTray(); return; }
    tray.innerHTML = `${HOURGLASS}
        <p class="wall-tray__words">Class hourglass<small>How many minutes?</small></p>
        <div class="wall-tray__times">
            ${HOURGLASS_MINUTES.map((m) => `<button type="button" data-hourglass="${m}" aria-label="${m} ${m === 1 ? 'minute' : 'minutes'}">${m}<small>min</small></button>`).join('')}
            ${wallHourglass ? '<button type="button" class="wall-tray__stop" data-hourglass="stop">Stop</button>' : ''}
        </div>`;
    tray.hidden = false;
    document.querySelector('[data-wall-action="timer"]')?.setAttribute('aria-expanded', 'true');
    wakeWallControls(15000);
}

function closeTimerTray() {
    const tray = document.getElementById('wall-timer-tray');
    if (!tray || tray.hidden) return false;
    tray.hidden = true;
    document.querySelector('[data-wall-action="timer"]')?.setAttribute('aria-expanded', 'false');
    return true;
}

/** The remote's shield button shows only while a Realm Raid is near (herald, raid week, aftermath). */
function syncRaidButton() {
    const btn = document.querySelector('[data-wall-action="raid"]');
    if (!btn) return;
    import('../features/realmRaid.js')
        .then(({ currentRaid }) => btn.classList.toggle('hidden', !currentRaid()))
        .catch(() => btn.classList.add('hidden'));
}

export function toggleWallpaperMode() {
    const wallpaperEl = document.getElementById('dynamic-wallpaper-screen');
    // A second press while the window is still opening or folding away waits its turn.
    if (portalBusy) return;
    const isHidden = wallpaperEl.classList.contains('hidden') || wallpaperEl.classList.contains('wallpaper-exit');

    if (isHidden) {
        isRunning = true;
        isPaused = false;
        portalBusy = true;
        wallpaperEl.classList.remove('hidden');
        wallpaperEl.classList.remove('wallpaper-exit');
        wallpaperEl.classList.add('wallpaper-enter');

        // The opening enters full screen first (this press is the user's go-ahead), then the camera
        // travels from the meadow to the castle. Cards start only once everything is at rest, so
        // they are placed against the final layout and never shift afterwards. Projector mode's
        // page styles (they hide the app header and reflow the tabs) switch on only once the
        // journey covers the screen, so Home never jumps while it is still in view.
        const enterProjectorMode = () => document.body.classList.add('projector-mode', 'projector-resting');
        syncRaidButton();
        playPortalOpen(wallpaperEl, { onCovered: enterProjectorMode }).finally(() => {
            portalBusy = false;
            if (!isRunning) return;
            enterProjectorMode();
            handleWallpaperResize();
            directorGameLoop();
        });

        if (escListener) document.removeEventListener('keydown', escListener);
        escListener = handleWallpaperKeydown;
        document.addEventListener('keydown', escListener);
        // Entering full screen (or resizing the projector window) changes the free space around the clock.
        window.removeEventListener('resize', handleWallpaperResize);
        window.addEventListener('resize', handleWallpaperResize);
        document.removeEventListener('fullscreenchange', handleWallFullscreenChange);
        document.addEventListener('fullscreenchange', handleWallFullscreenChange);

        bindWallControls();
        applyQuotePref();
        syncRemoteState();
        wakeWallControls(6000);

        utils.fetchSolarCycle();
        dressRealm();
        startWallpaperClock();

        lastWeatherRefresh = Date.now();
        initSeasonalAtmosphere();
        initializeDailyAIContent();
        initializeWallpaperQuote();

    } else {
        isRunning = false;
        isPaused = false;
        document.body.classList.remove('projector-mode');
        wallpaperEl.classList.remove('wallpaper-enter');
        wallpaperEl.classList.add('wallpaper-exit');
        closeDeckPanel();

        if (escListener) {
            document.removeEventListener('keydown', escListener);
            escListener = null;
        }
        window.removeEventListener('resize', handleWallpaperResize);
        document.removeEventListener('fullscreenchange', handleWallFullscreenChange);
        clearTimeout(wallpaperResizeTimeout);
        clearTimeout(wallIdleTimeout);

        portalBusy = true;
        // The app sleeps behind the wall (styles/projector.css) until the way back needs to see it.
        const wakeApp = () => document.body.classList.remove('projector-resting');
        playPortalClose(wallpaperEl, { onWake: wakeApp }).then((cleanupPortal) => {
            portalBusy = false;
            wallpaperEl.classList.add('hidden');
            cleanupPortal();
            clearTimeout(directorTimeout);
            clearTimeout(cardGapTimeout);
            wallpaperTimerInterval?.();
            if (wallpaperTimerHideTimeout) clearTimeout(wallpaperTimerHideTimeout);
            clockInterval?.();
            resetWallpaperClockHandAngles();
            lastWeatherRefresh = 0;
            clearFloatingArea();
            document.getElementById('wall-quote-container').style.opacity = '0';
        }).catch(() => {
            portalBusy = false;
            wakeApp();
            wallpaperEl.classList.add('hidden');
        });
    }
}

// ─── Projector remote: controls, keyboard, deck settings ────────────────────

function handleWallpaperKeydown(e) {
    if (!isRunning) return;
    // The Realm Raid hall (or its victory moment) is open over the projector: its own keys win.
    if (document.querySelector('.rr-host')) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const panelOpen = !document.getElementById('wall-deck-panel')?.classList.contains('hidden');
    switch (e.key) {
        case 'Escape':
            if (closeTimerTray()) break;
            if (panelOpen) closeDeckPanel();
            else if (closerOn) toggleCloser(false);
            else toggleWallpaperMode();
            break;
        case 'ArrowRight': e.preventDefault(); nextWallCard(); break;
        case 'ArrowLeft': e.preventDefault(); previousWallCard(); break;
        case ' ':
            e.preventDefault();
            // A focused remote button must not also "click" on key-up.
            if (e.target?.closest?.('button')) e.target.blur();
            togglePinWallCard();
            break;
        case 'r': case 'R': revealWallAnswer(); break;
        case 'd': case 'D': panelOpen ? closeDeckPanel() : openDeckPanel(); break;
        case 'e': case 'E': toggleCloser(); break;
        case 't': case 'T': toggleTimerTray(); break;
        case 'f': case 'F': toggleWallFullscreen(); break;
        case 'q': case 'Q': openQuietDragonFrom('wallpaper'); break;
        case 'w': case 'W': openQuestRemoteFromWall(); break;
        default: return;
    }
    wakeWallControls();
}

// Quest Remote: the teacher's phone becomes a Wand for this screen (Pro). Loads only when pressed.
function openQuestRemoteFromWall() {
    import('./questRemoteButton.js').then((m) => m.openQuestRemoteHost());
}

function bindWallControls() {
    if (wallControlsBound) return;
    const screen = document.getElementById('dynamic-wallpaper-screen');
    if (!screen) return;
    wallControlsBound = true;

    screen.addEventListener('mousemove', () => wakeWallControls());
    screen.addEventListener('pointerdown', () => wakeWallControls());

    screen.querySelectorAll('[data-wall-action]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const action = btn.dataset.wallAction;
            if (action === 'prev') previousWallCard();
            else if (action === 'pause') togglePinWallCard();
            else if (action === 'next') nextWallCard();
            else if (action === 'closer') toggleCloser();
            else if (action === 'timer') toggleTimerTray();
            else if (action === 'deck') openDeckPanel();
            else if (action === 'fullscreen') toggleWallFullscreen();
            else if (action === 'dragon') openQuietDragonFrom('wallpaper');
            else if (action === 'raid') import('../features/realmRaid.js').then(({ openRealmRaid }) => openRealmRaid());
            else if (action === 'wand') openQuestRemoteFromWall();
        });
    });

    // Tapping a card with a hidden answer reveals it (handy with a presenter mouse).
    document.getElementById('wall-floating-area')?.addEventListener('click', (e) => {
        if (e.target.closest('.sky-card')) revealWallAnswer();
    });
    document.getElementById('wall-veil')?.addEventListener('click', () => toggleCloser(false));

    document.getElementById('wall-timer-tray')?.addEventListener('click', (e) => {
        const choice = e.target.closest('[data-hourglass]')?.dataset.hourglass;
        if (choice === 'stop') stopHourglass();
        else if (choice) startHourglass(Number(choice));
    });
    // A press anywhere else puts the hourglass tray away.
    screen.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('#wall-timer-tray, [data-wall-action="timer"]')) closeTimerTray();
    });

    const panel = document.getElementById('wall-deck-panel');
    panel?.addEventListener('click', (e) => {
        if (e.target === panel || e.target.closest('[data-deck-close]')) { closeDeckPanel(); return; }
        const show = e.target.closest('[data-deck-show]');
        if (show) { showCardFrom(show.dataset.deckShow); return; }
        const family = e.target.closest('[data-deck-family]');
        if (family) {
            const key = family.dataset.deckFamily;
            saveWallPrefs({ ...wallPrefs, families: { ...wallPrefs.families, [key]: !wallPrefs.families[key] } });
            renderDeckPanel();
            return;
        }
        const duration = e.target.closest('[data-deck-duration]');
        if (duration) {
            saveWallPrefs({ ...wallPrefs, durationS: Number(duration.dataset.deckDuration) });
            renderDeckPanel();
            resyncCurrentCardClock();
            return;
        }
        if (e.target.closest('[data-deck-quote]')) {
            saveWallPrefs({ ...wallPrefs, quote: !wallPrefs.quote });
            applyQuotePref();
            renderDeckPanel();
            return;
        }
        if (e.target.closest('[data-deck-all]')) {
            const allOn = CARD_FAMILIES.every((f) => wallPrefs.families[f.key]);
            saveWallPrefs({ ...wallPrefs, families: Object.fromEntries(CARD_FAMILIES.map((f) => [f.key, !allOn])) });
            renderDeckPanel();
        }
    });
}

/** Show the remote and the cursor for a few seconds; on a projector they fade away when idle. */
function wakeWallControls(ms = 3500) {
    const screen = document.getElementById('dynamic-wallpaper-screen');
    if (!screen) return;
    screen.classList.add('wall-awake');
    clearTimeout(wallIdleTimeout);
    wallIdleTimeout = setTimeout(() => {
        const panelOpen = !document.getElementById('wall-deck-panel')?.classList.contains('hidden');
        const trayOpen = document.getElementById('wall-timer-tray')?.hidden === false;
        if (!panelOpen && !trayOpen) screen.classList.remove('wall-awake');
    }, ms);
}

// The remote's full-screen switch (and F) is in progress: the size change is ours, not a way out.
let fullscreenSwitching = false;

/**
 * Switches full screen from the remote or F. The clock, cards and ribbon step out for the moment
 * the screen changes size and come back already in their new places, so nothing visibly jumps.
 */
async function toggleWallFullscreen() {
    if (fullscreenSwitching || portalBusy || !isRunning) return;
    fullscreenSwitching = true;
    const parts = ['wall-center-hub', 'wall-floating-area', 'wall-quote-container', 'wall-timer-overlay']
        .map((id) => document.getElementById(id))
        .filter(Boolean);
    const fades = [];
    const fade = (from, to, ms) => Promise.all(parts.map((el) => {
        const anim = el.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
        fades.push(anim);
        return anim.finished.catch(quietly('ui/wallpaper.js'));
    }));
    try {
        await fade(1, 0, 220);
        if (document.fullscreenElement) await leaveFullscreen();
        else await enterFullscreen();
        clearTimeout(wallpaperResizeTimeout);
        refitFloatingCard({ glide: false });
        await fade(0, 1, 380);
    } finally {
        fades.forEach((anim) => anim.cancel());
        fullscreenSwitching = false;
    }
}

/**
 * Full screen ended without the projector asking (the browser's own Esc, or its exit button):
 * the teacher is on the way out, so play the closing journey rather than leave a half-open,
 * suddenly resized projector behind.
 */
function handleWallFullscreenChange() {
    if (document.fullscreenElement || !isRunning || portalBusy || fullscreenSwitching) return;
    toggleWallpaperMode();
}

function applyQuotePref() {
    const quote = document.getElementById('wall-quote-container');
    if (quote) quote.classList.toggle('is-muted', !wallPrefs.quote);
}

function syncRemoteState() {
    const pin = document.querySelector('[data-wall-action="pause"]');
    if (pin) {
        pin.classList.toggle('is-on', isPaused);
        pin.setAttribute('aria-pressed', String(isPaused));
        pin.title = isPaused ? 'Let the cards flow again (Space)' : 'Pin this card (Space)';
    }
    const prev = document.querySelector('[data-wall-action="prev"]');
    if (prev) prev.disabled = backStack.length === 0;
    const card = document.getElementById('wall-floating-area')?.firstElementChild;
    if (card) card.classList.toggle('is-pinned', isPaused);
    const closer = document.querySelector('[data-wall-action="closer"]');
    if (closer) {
        closer.classList.toggle('is-on', closerOn);
        closer.setAttribute('aria-pressed', String(closerOn));
        closer.disabled = !getCurrentWallCardEl();
        closer.title = closerOn ? 'Send the card back (E)' : 'Bring the card closer (E)';
    }
    document.querySelector('[data-wall-action="timer"]')?.classList.toggle('is-on', !!wallHourglass);
    const deckBtn = document.querySelector('[data-wall-action="deck"]');
    if (deckBtn) deckBtn.classList.toggle('is-on', CARD_FAMILIES.some((f) => !wallPrefs.families[f.key]));
}

function openDeckPanel() {
    const panel = document.getElementById('wall-deck-panel');
    if (!panel) return;
    closeTimerTray();
    clearTimeout(deckShutTimeout);
    panel.classList.remove('is-shutting');
    renderDeckPanel(true);
    panel.classList.remove('hidden');
    wakeWallControls(60000);
}

let deckShutTimeout = null;

function closeDeckPanel() {
    const panel = document.getElementById('wall-deck-panel');
    if (!panel || panel.classList.contains('hidden') || panel.classList.contains('is-shutting')) return;
    panel.classList.add('is-shutting');
    deckShutTimeout = setTimeout(() => panel.classList.add('hidden'), 230);
    wakeWallControls();
}

function formatDurationChoice(seconds) {
    return seconds < 60 ? `${seconds}s` : `${seconds / 60} min`;
}

function buildDeckPanel() {
    return `
        <div class="wall-deck" role="dialog" aria-modal="true" aria-labelledby="wall-deck-title">
            <header class="wall-deck__sign">
                ${CARD_BOARD}
                <span class="sky-card__crest" aria-hidden="true">${FAMILY_ART.sky.emblem}</span>
                <h3 id="wall-deck-title">The Card Cabinet</h3>
                <p>Open the drawers you want on the wall</p>
            </header>
            <button type="button" class="wall-deck__close gcq-close" data-deck-close aria-label="Close"><i class="fas fa-xmark"></i></button>
            <div class="wall-deck__case">
                <div class="wall-deck__families">
                    ${CARD_FAMILIES.map((f) => `
                        <div class="wall-deck__drawer sky-fam--${f.key}">
                            <button type="button" class="wall-deck__family" data-deck-family="${f.key}">
                                <span class="wall-deck__stack" aria-hidden="true"><i></i><i></i><b>${FAMILY_ART[f.key].emblem}</b></span>
                                <span class="wall-deck__name">${f.label}<small>${f.blurb}</small></span>
                                <span class="wall-deck__state" data-deck-state></span>
                            </button>
                            <button type="button" class="wall-deck__show" data-deck-show="${f.key}" aria-label="Show one ${f.label} card now"><i class="fas fa-play" aria-hidden="true"></i><span>Show one now</span></button>
                        </div>`).join('')}
                </div>
                <div class="wall-deck__counter">
                    <div class="wall-deck__row">
                        <span class="wall-deck__label">Each card stays</span>
                        <div class="wall-deck__seg">
                            ${CARD_DURATION_CHOICES.map((s) => `<button type="button" data-deck-duration="${s}">${formatDurationChoice(s)}</button>`).join('')}
                        </div>
                    </div>
                    <div class="wall-deck__row">
                        <span class="wall-deck__label">Words of wisdom</span>
                        <button type="button" class="wall-deck__switch" data-deck-quote aria-label="Words of wisdom"><i></i></button>
                    </div>
                    <button type="button" class="wall-deck__all" data-deck-all></button>
                </div>
                <p class="wall-deck__keys"><span><kbd>←</kbd> <kbd>→</kbd> browse</span><span><kbd>Space</kbd> pin</span><span><kbd>E</kbd> closer</span><span><kbd>R</kbd> reveal</span><span><kbd>T</kbd> hourglass</span><span><kbd>D</kbd> cabinet</span><span><kbd>F</kbd> full screen</span></p>
            </div>
        </div>`;
}

/** Draws the cabinet once; every later press only moves the drawer or switch it belongs to. */
function renderDeckPanel(fresh = false) {
    const panel = document.getElementById('wall-deck-panel');
    if (!panel) return;
    if (fresh || !panel.firstElementChild) panel.innerHTML = buildDeckPanel();
    panel.querySelectorAll('[data-deck-family]').forEach((btn) => {
        const on = !!wallPrefs.families[btn.dataset.deckFamily];
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.querySelector('[data-deck-state]').textContent = on ? 'On' : 'Off';
    });
    panel.querySelectorAll('[data-deck-duration]').forEach((btn) => {
        const on = Number(btn.dataset.deckDuration) === wallPrefs.durationS;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
    });
    const quote = panel.querySelector('[data-deck-quote]');
    quote.classList.toggle('is-on', wallPrefs.quote);
    quote.setAttribute('aria-pressed', String(wallPrefs.quote));
    panel.querySelector('[data-deck-all]').textContent = CARD_FAMILIES.every((f) => wallPrefs.families[f.key]) ? 'Shut them all' : 'Open them all';
    syncRemoteState();
}

/** "Show one now": the next card comes from this family, even while its drawer is shut. */
async function showCardFrom(family) {
    const classId = state.get('globalSelectedClassId');
    const capabilities = getWallpaperCapabilities();
    const showing = getCurrentWallCardEl()?.dataset.cardId;
    const types = [...new Set(buildDeckList(classId, capabilities, { ignoreFamilies: true, fullGlobal: true }))]
        .filter((type) => getCardFamilyKey(type) === family && type !== showing);
    // Cards the room has not seen lately come first.
    types.sort((a, b) => Number(hasBeenShownRecently(a)) - Number(hasBeenShownRecently(b)));
    for (const type of types) {
        const card = await safeHydrate(type, classId, capabilities);
        if (!card) continue;
        closeDeckPanel();
        await nextWallCard(card);
        return;
    }
    const btn = document.querySelector(`[data-deck-show="${family}"]`);
    if (btn) { btn.querySelector('span').textContent = 'Nothing new yet'; btn.disabled = true; }
}

function getCurrentWallCardEl() {
    const el = document.getElementById('wall-floating-area')?.firstElementChild;
    return el && el.dataset.cardId !== 'timer_end' ? el : null;
}

function clearFloatingArea() {
    const area = document.getElementById('wall-floating-area');
    if (!area) return;
    [...area.children].forEach((child) => { if (child._blurIntervalId) clearInterval(child._blurIntervalId); });
    area.innerHTML = '';
    setCloser(false);
}

async function leaveCurrentCard(fast = false) {
    const el = getCurrentWallCardEl();
    if (!el) return;
    if (el._blurIntervalId) clearInterval(el._blurIntervalId);
    el.classList.remove('is-entering');
    el.classList.add('is-leaving');
    el.classList.toggle('is-leaving-fast', fast);
    setCloser(false);
    await new Promise((r) => setTimeout(r, fast ? 480 : 880));
    if (el.parentElement) el.remove();
}

// ─── Closer: the card comes to the middle, big enough for the whole room ────

let closerOn = false;

function setCloser(on) {
    closerOn = on;
    document.getElementById('dynamic-wallpaper-screen')?.classList.toggle('wall-has-closer', on);
}

/** Brings the showing card to the middle of the wall, or sends it back to its place by the tower. */
function toggleCloser(on = !closerOn) {
    const el = getCurrentWallCardEl();
    if (!isRunning || !el || el.classList.contains('is-leaving') || on === closerOn) return;
    setCloser(on);
    el.classList.remove('is-entering');
    el.classList.toggle('is-closer', on);
    glideCard(el, () => (on ? placeCloserCard(el) : placeFloatingCard(el, { refit: true })));
    syncRemoteState();
}

function placeCloserCard(el) {
    const screen = document.getElementById('dynamic-wallpaper-screen');
    const w = screen.clientWidth;
    const h = screen.clientHeight;
    const scale = Math.min(2.4, (w * 0.86) / el.offsetWidth, (h * 0.92) / el.offsetHeight);
    el.style.left = `${Math.round((w - el.offsetWidth * scale) / 2)}px`;
    el.style.top = `${Math.round((h - el.offsetHeight * scale) / 2)}px`;
    el.style.scale = String(Math.round(scale * 1000) / 1000);
    setCardDoor(el);
}

/** Moves a card to wherever `place` puts it, as one smooth glide (transform only). */
function glideCard(el, place) {
    const from = { left: parseFloat(el.style.left), top: parseFloat(el.style.top), scale: Number(el.style.scale) || 1 };
    place();
    const to = { left: parseFloat(el.style.left), top: parseFloat(el.style.top), scale: Number(el.style.scale) || 1 };
    if (!el.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (![from.left, from.top, to.left, to.top].every(Number.isFinite)) return;
    el.animate(
        [{ transform: `translate(${(from.left - to.left) / to.scale}px, ${(from.top - to.top) / to.scale}px) scale(${from.scale / to.scale})` }, { transform: 'none' }],
        { duration: 850, easing: 'cubic-bezier(.3, .75, .25, 1)' }
    );
}

/** The side of the screen a card comes in from and leaves by: the one it hangs on. */
function setCardDoor(el) {
    const scale = Number(el.style.scale) || 1;
    const left = parseFloat(el.style.left) || 0;
    const top = parseFloat(el.style.top) || 0;
    const region = el.dataset.region;
    const width = el.offsetWidth * scale;
    const screenWidth = document.getElementById('dynamic-wallpaper-screen')?.clientWidth || window.innerWidth;
    let x = 0;
    let y = 0;
    if (region === 'left') x = -(left + width + 80);
    else if (region === 'right') x = screenWidth - left + 80;
    else y = -(top + el.offsetHeight * scale + 80);
    el.style.setProperty('--from-x', `${Math.round(x / scale)}px`);
    el.style.setProperty('--from-y', `${Math.round(y / scale)}px`);
}

/** Skip to a fresh card now, or to `chosen` (from the cabinet). */
async function nextWallCard(chosen = null) {
    if (!isRunning) return;
    clearTimeout(directorTimeout);
    clearTimeout(cardGapTimeout);
    isPaused = false;
    const session = getSession();
    if (session?.card && session.card.id !== 'timer_end') pushBackStack(session.card);
    localStorage.removeItem(SESSION_KEY);
    if (chosen) {
        setSession(chosen, Date.now());
        addToHistory(chosen.id);
    }
    await leaveCurrentCard(true);
    directorGameLoop({ skipGap: true });
}

/** Bring back the card shown before this one. */
async function previousWallCard() {
    if (!isRunning || backStack.length === 0) return;
    clearTimeout(directorTimeout);
    clearTimeout(cardGapTimeout);
    isPaused = false;
    const previous = backStack.pop();
    setSession(previous, Date.now());
    await leaveCurrentCard(true);
    clearFloatingArea();
    directorGameLoop();
}

function pushBackStack(card) {
    if (!card || backStack[backStack.length - 1]?.id === card.id) return;
    backStack.push(card);
    if (backStack.length > BACK_STACK_LIMIT) backStack.shift();
}

/** Pin keeps the current card on the sky until pressed again. */
function togglePinWallCard() {
    if (!isRunning) return;
    const session = getSession();
    const duration = getCardDurationMs();
    if (!isPaused) {
        if (!session || !getCurrentWallCardEl()) return;
        isPaused = true;
        pausedRemainingMs = Math.max(4000, duration - (Date.now() - session.start));
        clearTimeout(directorTimeout);
        clearTimeout(cardGapTimeout);
        const el = getCurrentWallCardEl();
        el?.classList.add('is-pinned');
        const hint = el?.querySelector('[data-sky-hint]');
        if (hint && !hint.dataset.answerHint) hint.textContent = 'Pinned';
    } else {
        isPaused = false;
        if (session) setSession(session.card, Date.now() - (duration - pausedRemainingMs));
        const el = getCurrentWallCardEl();
        el?.classList.remove('is-pinned');
        const hint = el?.querySelector('[data-sky-hint]');
        if (hint && !hint.dataset.answerHint) hint.textContent = '';
        resyncCurrentCardClock();
        directorGameLoop();
    }
    syncRemoteState();
}

function revealWallAnswer() {
    const el = getCurrentWallCardEl();
    const answer = el?.querySelector('.wallpaper-card-answer-blur');
    if (!answer || answer.classList.contains('is-revealed')) return;
    if (el._blurIntervalId) clearInterval(el._blurIntervalId);
    answer.style.filter = '';
    answer.classList.add('is-revealed');
    const hint = el.querySelector('[data-sky-hint]');
    if (hint) hint.textContent = 'Here is the answer!';
}

/** Re-time the life bar after a pin, a resume or a new card length. */
function resyncCurrentCardClock() {
    const el = getCurrentWallCardEl();
    const session = getSession();
    if (!el || !session) return;
    const duration = getCardDurationMs();
    const elapsed = Math.max(0, Math.min(duration, Date.now() - session.start));
    const life = el.querySelector('[data-sky-life]');
    if (life) {
        life.style.animation = 'none';
        void life.offsetWidth;
        life.style.animation = '';
        life.style.animationDuration = `${duration}ms`;
        life.style.animationDelay = `-${elapsed}ms`;
    }
    if (!isPaused && session.card?.id === el.dataset.cardId) {
        clearTimeout(directorTimeout);
        directorGameLoop();
    }
}

// ─── Clock hub: digital time, day arc, analogue dial with the lesson ring ──

/**
 * Put the Sky Window's sun (and the sky's glow, which follows it) where the real
 * sun is: low in the east at sunrise, high at noon, low in the west by evening.
 * At night the inline position is cleared and styles/sky_weather.css takes over.
 */
function placeSkySun(progress) {
    const wall = document.getElementById('dynamic-wallpaper-screen');
    if (!wall) return;
    if (progress == null) {
        wall.style.removeProperty('--sun-x');
        wall.style.removeProperty('--sun-y');
        return;
    }
    const x = 10 + 80 * progress;
    // Around midday the sun climbs over the clock hub instead of sitting behind it.
    const y = 64 - 50 * Math.sin(Math.PI * progress) - 14 * Math.exp(-(((x - 50) / 14) ** 2));
    // In half steps: every move sets off a slow glide, and a glide a second would never let the wall rest.
    const step = (value) => Math.round(value * 2) / 2;
    wall.style.setProperty('--sun-x', `${step(x)}vw`);
    wall.style.setProperty('--sun-y', `${step(y)}vh`);
}

function updateDayArc(nowMs) {
    const marker = document.getElementById('wall-day-marker');
    const done = document.getElementById('wall-day-done');
    const riseEl = document.getElementById('wall-sunrise');
    const setEl = document.getElementById('wall-sunset');
    if (!marker || !done) return;
    const sunrise = Number(utils.solarData?.sunrise);
    const sunset = Number(utils.solarData?.sunset);
    if (!Number.isFinite(sunrise) || !Number.isFinite(sunset) || sunset <= sunrise) return;
    let progress = getSunProgress(nowMs, sunrise, sunset);
    const night = progress < 0 || progress > 1;
    placeSkySun(night ? null : progress);
    if (night) {
        // Across the night the moon travels the same arc, sunset to the next sunrise.
        const nightLen = 86400000 - (sunset - sunrise);
        const sinceSunset = ((nowMs - sunset) % 86400000 + 86400000) % 86400000;
        progress = Math.min(1, sinceSunset / nightLen);
    }
    const angle = Math.PI * (1 - progress);
    const x = 150 + 130 * Math.cos(angle);
    const y = 58 - 46 * Math.sin(angle);
    marker.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    marker.classList.toggle('is-moon', night);
    done.setAttribute('d', `M 20 58 A 130 46 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`);
    const fmt = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    if (riseEl) riseEl.textContent = fmt(night ? sunset : sunrise);
    if (setEl) setEl.textContent = fmt(night ? sunrise : sunset);
}

function updateLessonRing(now, currentClass) {
    const track = document.getElementById('wall-lesson-track');
    const done = document.getElementById('wall-lesson-done');
    const caption = document.getElementById('wall-lesson-caption');
    const clock = document.getElementById('wall-analogue-clock');
    const arc = currentClass ? getLessonDialArc(currentClass.timeStart, currentClass.timeEnd, now) : null;
    clock?.classList.toggle('has-lesson', !!arc);
    clock?.classList.toggle('is-closing', !!arc && arc.started && arc.minutesLeft <= 10);
    if (!track || !done || !caption) return;
    if (!arc) {
        track.setAttribute('d', '');
        done.setAttribute('d', '');
        caption.textContent = '';
        caption.classList.remove('is-visible', 'is-closing');
        return;
    }
    track.setAttribute('d', describeArc(100, 100, 93, arc.startDeg, arc.sweepDeg));
    done.setAttribute('d', arc.elapsedDeg > 0.2 ? describeArc(100, 100, 93, arc.startDeg, arc.elapsedDeg) : '');
    caption.classList.add('is-visible');
    caption.classList.toggle('is-closing', arc.started && arc.minutesLeft <= 10);
    caption.textContent = arc.started
        ? `Lesson ends in ${arc.minutesLeft} min`
        : `Lesson starts at ${currentClass.timeStart}`;
}

/** The realm wears its month: the Quest World's own grass, leaves, flowers and snow. */
function dressRealm(now = new Date()) {
    const horizon = document.getElementById('wall-horizon');
    if (!horizon) return;
    const look = lookOf(monthLookFor(now));
    look.grass.forEach((colour, i) => horizon.style.setProperty(`--grass-${i}`, colour));
    horizon.style.setProperty('--tree-0', look.leafy[0]);
    horizon.style.setProperty('--tree-1', look.leafy[1]);
    horizon.style.setProperty('--tree-2', look.fir[0]);
    [0, 1, 2].forEach((i) => horizon.style.setProperty(`--bloom-${i}`, look.flowers[i % look.flowers.length]));
    horizon.toggleAttribute('data-snow', look.snow > 0.3);
}

function startWallpaperClock() {
    const hub = document.getElementById('wall-center-hub');
    const hubName = document.getElementById('wall-class-name');
    const hubLevel = document.getElementById('wall-class-level');
    const timeEl = document.getElementById('wall-time');
    const dateEl = document.getElementById('wall-date');
    // Analogue clock elements
    const clockHour = document.getElementById('wall-clock-hour');
    const clockMinute = document.getElementById('wall-clock-minute');
    const clockSecond = document.getElementById('wall-clock-second');

    // Inject 60 minute-tick marks into the SVG once on start-up
    const minTicksGroup = document.getElementById('clock-minor-ticks');
    if (minTicksGroup && minTicksGroup.children.length === 0) {
        for (let i = 0; i < 60; i++) {
            if (i % 5 === 0) continue; // major ticks already drawn
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            const angle = i * 6; // 360 / 60
            const rad = (angle - 90) * (Math.PI / 180);
            const outerR = 83, innerR = 78;
            line.setAttribute('x1', 100 + outerR * Math.cos(rad));
            line.setAttribute('y1', 100 + outerR * Math.sin(rad));
            line.setAttribute('x2', 100 + innerR * Math.cos(rad));
            line.setAttribute('y2', 100 + innerR * Math.sin(rad));
            minTicksGroup.appendChild(line);
        }
    }

    const update = () => {
        if (!isRunning) return;
        const now = new Date();
        const h = now.getHours() % 12;
        const m = now.getMinutes();
        const s = now.getSeconds();

        // 1. Digital time and date
        timeEl.innerText = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        dateEl.innerText = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

        // 2. Drive the analogue clock hands
        if (clockHour && clockMinute && clockSecond) {
            const hourDeg = (h * 30) + (m * 0.5) + (s * (0.5 / 60)); // 30° per hour + minute/second offset
            const minuteDeg = (m * 6) + (s * 0.1);                       // 6° per minute + second offset
            const secondDeg = s * 6;                                       // 6° per second
            setContinuousClockRotation(clockHour, 'hour', hourDeg);
            setContinuousClockRotation(clockMinute, 'minute', minuteDeg);
            setContinuousClockRotation(clockSecond, 'second', secondDeg);
        }

        // The clock card keeps the real time too, in numbers and in words.
        refreshLiveClockCard(document.getElementById('wall-floating-area'), now);

        // 3. On the hour the tower strikes: the time swells three times, without a sound.
        hub?.classList.toggle('is-striking', m === 0 && s < 5);

        // 4. Sun (or moon) travelling across today's arc
        updateDayArc(now.getTime());

        // Periodic weather refresh every 30 minutes
        const nowMs = Date.now();
        if (nowMs - lastWeatherRefresh > WEATHER_REFRESH_MS) {
            lastWeatherRefresh = nowMs;
            initSeasonalAtmosphere();
        }

        const currentClass = identifyCurrentClass();
        updateLessonRing(now, currentClass);

        if (currentClass) {
            if (hubName.dataset.currentId !== currentClass.id) {
                state.setGlobalSelectedClass(currentClass.id);
                hubName.classList.toggle('is-long', String(currentClass.name || '').length > 15);
                hubName.innerHTML = `<span class="sky-hub__logo" aria-hidden="true">${currentClass.logo || '🛡️'}</span><span class="sky-hub__name">${escapeCardText(currentClass.name)}</span>`;
                hubLevel.innerText = `Quest League · ${currentClass.questLevel}`;
                hubName.dataset.currentId = currentClass.id;
            }
        } else {
            if (hubName.dataset.currentId !== 'global') {
                state.setGlobalSelectedClass(null);
                const schoolName = state.get('schoolName') || constants.DEFAULT_SCHOOL_NAME;
                hubName.classList.toggle('is-long', String(schoolName).length > 15);
                hubName.innerHTML = `<span class="sky-hub__logo" aria-hidden="true">🏫</span><span class="sky-hub__name">${escapeCardText(schoolName)}</span>`;
                hubLevel.innerText = 'The whole realm';
                hubName.dataset.currentId = 'global';
            }
        }
    };
    update();
    clockInterval?.();
    clockInterval = onSecond(update);
}

function identifyCurrentClass() {
    const manualId = state.get('globalSelectedClassId');
    if (manualId && !state.get('isProgrammaticSelection')) return state.get('allSchoolClasses').find(c => c.id === manualId);

    const todayStr = utils.getTodayDateString();
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const todaysClasses = utils.getClassesOnDay(todayStr, state.get('allSchoolClasses'), state.get('allScheduleOverrides'), classEndDates);
    return utils.findCurrentLessonClass(todaysClasses);
}

function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
}

function setSession(cardData, startTime) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ card: cardData, start: startTime }));
}

function getHistory() {
    try {
        const h = JSON.parse(localStorage.getItem(HISTORY_KEY));
        return Array.isArray(h) ? h : [];
    } catch { return []; }
}

function addToHistory(cardId) {
    let history = getHistory();
    history.push({ id: cardId, time: Date.now() });
    if (history.length > MEMORY_LIMIT) history = history.slice(history.length - MEMORY_LIMIT);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function getCooldownForType(type) {
    if (type.startsWith('ai_') || type === 'motivation_poster') {
        return 10 * 60 * 1000;
    }
    if (type === 'story_sentence' || type === 'story_image' || type.startsWith('recent_award') || type.startsWith('log') || type.includes('bounty')) {
        return 20 * 60 * 1000;
    }
    return 15 * 60 * 1000;
}

function hasBeenShownRecently(cardId) {
    const history = getHistory();
    const now = Date.now();
    const duration = getCooldownForType(cardId);
    const recent = history.find(h => h.id === cardId && (now - h.time) < duration);
    return !!recent;
}

async function initializeWallpaperQuote() {
    try {
        const spice = await fetchDailySpice();
        const quote = spice?.quote || spice?.headerQuote;
        if (!quote) return;
        const textEl = document.getElementById('wall-quote-text');
        const container = document.getElementById('wall-quote-container');
        if (textEl && container) {
            textEl.innerText = `“${String(quote).trim().replace(/^["“”]+|["“”]+$/g, '').replace(/["“”]([^"“”]+)["“”]?/g, '‘$1’')}”`;
            container.style.opacity = '1';
        }
    } catch (e) {
        console.warn('Wallpaper quote failed to load:', e);
    }
}

async function initializeDailyAIContent() {
    const today = utils.getTodayDateString();
    const storageKey = `gcq_daily_ai_${today}`;
    if (localStorage.getItem(storageKey)) return;

    // Non-Elite schools should not spend reads on AI content collections.
    if (!canUseFeature('eliteAI')) {
        localStorage.setItem(storageKey, "loaded");
        return;
    }

    try {
        const contentCollection = collection(db, `${PUBLIC_DATA_PATH}/daily_ai_content`);
        const q = query(contentCollection, where("date", "==", today));
        const snapshot = await getDocs(q);

        // Determine the audience level from the currently viewed class
        const cls = state.get('allSchoolClasses').find(c => c.id === state.get('globalSelectedClassId'));
        const levelLabel = getLevelLabel(cls?.questLevel);

        if (!snapshot.empty) {
            localStorage.setItem(storageKey, "loaded");
            return;
        }

        // Keep this well under the AI proxy's 1200-token cap so the JSON can finish.
        const itemCount = 12;
        const systemPrompt = `You are a creative content engine for an English language school in Greece.
        Target audience: ${levelLabel}.
        Generate a JSON array of EXACTLY ${itemCount} objects, one of each type:
        - 'fact_science' (curious science facts)
        - 'fact_history' (a history fact about ancient Greece, the UK, the USA, or world history)
        - 'fact_nature' (animals, plants, environment)
        - 'fact_geography' (UK, USA, Greece, or world – cities, landmarks, records)
        - 'fact_math' (fun numbers, patterns, records)
        - 'did_you_know' (surprising general knowledge)
        - 'joke' (clean, funny, age-appropriate)
        - 'riddle' (simple logic riddle with answer)
        - 'brain_teaser' (short logic puzzle with answer)
        - 'word' (interesting English word with its meaning as answer)
        - 'idiom' (English idiom with its meaning as answer)
        - 'tongue_twister' (fun English tongue twister)
        Structure: { "type": "string", "content": "string", "answer": "string (only for riddles, brain_teasers, words, idioms)" }.
        Keep each content under 140 characters. Compact JSON, no extra whitespace.
        IMPORTANT: Calibrate all language complexity and content to be appropriate for ${levelLabel}.
        Content must be kid-friendly, educational, and fun. No markdown. Return ONLY the JSON array.`;

        const jsonStr = await callGeminiApi(systemPrompt, `Generate ${itemCount} items now.`);
        const items = parseDailyWallpaperAiItems(jsonStr);
        if (!items.length) {
            console.warn('AI Content Gen: no usable items in response');
            return;
        }

        const batch = writeBatch(db);
        const teacherId = state.get('currentUserId');
        const teacherName = state.get('currentTeacherName');

        items.forEach(item => {
            const docRef = doc(contentCollection);
            batch.set(docRef, {
                ...item,
                date: today,
                levelLabel: levelLabel,
                createdBy: { uid: teacherId, name: teacherName },
                createdAt: serverTimestamp()
            });
        });

        await batch.commit();
        localStorage.setItem(storageKey, "loaded");
        cleanupOldAIContent();
    } catch (e) {
        console.error("AI Content Gen Error:", e);
    }
}

async function cleanupOldAIContent() {
    const today = utils.getTodayDateString();
    const contentCollection = collection(db, `${PUBLIC_DATA_PATH}/daily_ai_content`);
    const q = query(contentCollection, where("date", "!=", today), limit(50));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
        const batch = writeBatch(db);
        snapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
    }
}

async function fetchRandomDailyAI(typeFilter = null) {
    const today = utils.getTodayDateString();
    const contentCollection = collection(db, `${PUBLIC_DATA_PATH}/daily_ai_content`);
    const q = query(contentCollection, where("date", "==", today));
    const snapshot = await getDocs(q);

    if (snapshot.empty) return null;

    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    const filtered = typeFilter ? items.filter(i => i.type.startsWith(typeFilter)) : items;

    if (filtered.length === 0) return null;

    const history = getHistory();
    const freshItems = filtered.filter(item => !history.some(h => h.id === item.id));

    const pool = freshItems.length > 0 ? freshItems : filtered;

    return pool[Math.floor(Math.random() * pool.length)];
}

async function directorGameLoop({ skipGap = false } = {}) {
    clearTimeout(directorTimeout);
    if (!isRunning) return;

    const container = document.getElementById('wall-floating-area');
    const classId = state.get('globalSelectedClassId');
    const now = Date.now();

    // --- PRIORITY 1: ACTIVE TIMER (Real-Time Logic) ---
    // A bounty's clock comes first; the class hourglass started on this screen is next.
    if (wallHourglass && finishedTimerIds.has(wallHourglass.id)) wallHourglass = null;
    const activeTimer = state.get('allQuestBounties').find(b => b.classId === classId && b.status === 'active' && b.type === 'timer' && !finishedTimerIds.has(b.id)) || wallHourglass;
    let timerOverlay = document.getElementById('wall-timer-overlay');

    if (!timerOverlay) {
        timerOverlay = document.createElement('div');
        timerOverlay.id = 'wall-timer-overlay';
        timerOverlay.className = 'pointer-events-none';
        document.getElementById('dynamic-wallpaper-screen').appendChild(timerOverlay);
    }

    // Clear any existing timer interval to prevent stacking
    wallpaperTimerInterval?.();

    if (activeTimer) {
        const updateTimerVisuals = async () => {
            const currentNow = Date.now();
            const deadline = new Date(activeTimer.deadline).getTime();
            const timeLeftMs = deadline - currentNow;

            if (timeLeftMs > 0) {
                if (wallpaperTimerHideTimeout) {
                    clearTimeout(wallpaperTimerHideTimeout);
                    wallpaperTimerHideTimeout = null;
                }
                const view = getWallTimerState(activeTimer);
                const mountedPill = timerOverlay.querySelector('[data-wall-timer-card]');
                if (timerOverlay.dataset.timerId !== activeTimer.id || !mountedPill || mountedPill.classList.contains('wall-timer-pill--exiting')) {
                    timerOverlay.dataset.timerId = activeTimer.id;
                    timerOverlay.innerHTML = buildWallpaperTimerPill(activeTimer, view);
                } else {
                    ['calm', 'warning', 'critical'].forEach((tone) => mountedPill.classList.toggle(`wall-timer-pill--${tone}`, tone === view.tone));
                    mountedPill.style.setProperty('--left', view.left);
                    mountedPill.querySelector('[data-wall-timer-countdown]').textContent = view.clock;
                }
            } else {
                // --- TIMER FINISHED ---
                wallpaperTimerInterval?.();
                if (finishedTimerIds.has(activeTimer.id)) return;
                finishedTimerIds.add(activeTimer.id);
                const pill = timerOverlay.querySelector('[data-wall-timer-card]');
                if (pill && !pill.classList.contains('wall-timer-pill--exiting')) {
                    pill.classList.add('wall-timer-pill--exiting');
                    await new Promise(resolve => window.setTimeout(resolve, 400));
                }
                timerOverlay.innerHTML = '';
                timerOverlay.dataset.timerId = '';

                // 1. Mark a bounty complete in DB (the hourglass lives on this screen only)
                if (activeTimer.isHourglass) {
                    wallHourglass = null;
                    syncRemoteState();
                } else {
                    const { updateDoc, doc } = await import('../firebase.js');
                    updateDoc(doc(db, `${PUBLIC_DATA_PATH}/quest_bounties`, activeTimer.id), { status: 'completed' })
                        .catch((e) => console.warn('Could not mark the timer bounty complete:', e));
                }

                // 2. Play Sound
                const { playSound } = await import('../audio.js');
                playSound('magic_chime');

                // 3. Show "Time's Up" Card briefly (it outranks a pinned card)
                isPaused = false;
                clearFloatingArea();
                const html = `
                    <div class="sc-bell" aria-hidden="true">${FAMILY_ART.time.emblem}</div>
                    <p class="sc-big">Pencils down, heroes!</p>
                    <p class="sc-sub">${escapeCardText(activeTimer.title || 'Bounty')}</p>
                    ${activeTimer.isHourglass ? '' : bountyAudienceTagHtml(activeTimer)}`;
                spawnCard(container, { html, id: 'timer_end', centered: true, family: 'time', title: 'Time’s up!' });

                // Let the room read it, then send it off and resume the cards.
                clearTimeout(directorTimeout);
                clearTimeout(cardGapTimeout);
                directorTimeout = setTimeout(async () => {
                    const shown = container.firstElementChild;
                    if (shown?.dataset.cardId === 'timer_end') {
                        shown.classList.remove('is-entering');
                        shown.classList.add('is-leaving');
                        await new Promise((r) => setTimeout(r, 780));
                        shown.remove();
                    }
                    localStorage.removeItem(SESSION_KEY);
                    directorGameLoop({ skipGap: true });
                }, 8000);
            }
        };

        // Run immediately then set interval
        updateTimerVisuals();
        wallpaperTimerInterval = onSecond(updateTimerVisuals);

    } else {
        const pill = timerOverlay.querySelector('[data-wall-timer-card]');
        timerOverlay.dataset.timerId = '';
        if (pill && !wallpaperTimerHideTimeout) {
            pill.classList.add('wall-timer-pill--exiting');
            wallpaperTimerHideTimeout = window.setTimeout(() => {
                timerOverlay.innerHTML = '';
                wallpaperTimerHideTimeout = null;
            }, 400);
        } else if (!pill) {
            timerOverlay.innerHTML = '';
        }
    }

    // --- STANDARD CARD LOGIC (Running in background) ---
    // A pinned card stays until the teacher lets the cards flow again.
    if (isPaused) return;

    const duration = getCardDurationMs();
    const session = getSession();
    let currentCardData = null;
    let remainingTime = 0;

    if (session && (now - session.start < duration)) {
        currentCardData = session.card;
        remainingTime = duration - (now - session.start);
    } else {
        // Clear previous card
        if (container.children.length > 0 && !session) {
            await leaveCurrentCard();
            if (!isRunning || isPaused) return;
        }

        if (!skipGap && session && (now - session.start < duration + CARD_GAP_MS)) {
            remainingTime = (duration + CARD_GAP_MS) - (now - session.start);
            directorTimeout = setTimeout(directorGameLoop, remainingTime);
            return;
        }
        if (session?.card && session.card.id !== 'timer_end') pushBackStack(session.card);
        currentCardData = await selectNextCard(classId);
        if (!isRunning || isPaused) return;
        if (currentCardData) {
            setSession(currentCardData, Date.now());
            addToHistory(currentCardData.id);
            remainingTime = duration;
        } else {
            remainingTime = CARD_GAP_MS;
        }
    }

    const existingCard = container.firstElementChild;
    if (currentCardData && (!existingCard || existingCard.dataset.cardId !== currentCardData.id)) {
        // Don't overwrite if showing Time's Up
        if (!existingCard || existingCard.dataset.cardId !== 'timer_end') {
            clearFloatingArea();
            spawnCard(container, currentCardData);
        }
    }
    syncRemoteState();

    // Loop logic
    clearTimeout(directorTimeout);
    directorTimeout = setTimeout(async () => {
        if (isPaused) return;
        const el = container.firstElementChild;
        // Don't fade out if it's the timer end card, let the timeout above handle it
        if (el && el.dataset.cardId !== 'timer_end') await leaveCurrentCard();
        if (isPaused) return;
        clearTimeout(cardGapTimeout);
        cardGapTimeout = setTimeout(() => {
            // Only clear if not timer end
            const current = container.firstElementChild;
            if (container && (!current || current.dataset.cardId !== 'timer_end')) clearFloatingArea();
            directorGameLoop();
        }, CARD_GAP_MS - 880);
    }, remainingTime);
}

async function selectNextCard(classId) {
    try {
        const capabilities = getWallpaperCapabilities();
        // A tool asked for a card (e.g. Team Maker just saved today's teams): show it next.
        const asked = takeProjectorCard(classId);
        if (asked) {
            const card = await safeHydrate(asked.type, classId, capabilities);
            if (card) return card;
        }
        let potentialCards = buildDeckList(classId, capabilities);
        potentialCards = shuffleDeck(potentialCards);

        for (const cardType of potentialCards) {
            if (!hasBeenShownRecently(cardType)) {
                const card = await safeHydrate(cardType, classId, capabilities);
                if (card) return card;
            }
        }

        for (const cardType of potentialCards) {
            const card = await safeHydrate(cardType, classId, capabilities);
            if (card) return card;
        }

        return getSchoolPulseCard();

    } catch (error) {
        console.error("Director Error:", error);
        return getSchoolPulseCard();
    }
}

async function safeHydrate(type, classId, capabilities) {
    try {
        return await hydrateCard(type, classId, capabilities);
    } catch (e) {
        console.warn(`Failed to hydrate card ${type}:`, e);
        return null;
    }
}

function buildDeckList(classId, capabilities = getWallpaperCapabilities(), { ignoreFamilies = false, fullGlobal = false } = {}) {
    let list = [];
    const now = new Date();
    const dateMatch = `-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const hour = now.getHours();
    const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
    const todayStr = utils.getTodayDateString();

    // --- Determine lesson phase for time-aware card weighting ---
    // We detect how far into the current lesson we are
    let lessonPhase = 'main'; // 'opening', 'main', 'winddown'
    if (classId) {
        const cls = state.get('allSchoolClasses').find(c => c.id === classId);
        if (cls?.timeStart) {
            const [sh, sm] = cls.timeStart.split(':').map(Number);
            const lessonStartMs = sh * 60 + sm;
            const nowMs = now.getHours() * 60 + now.getMinutes();
            const minIntoLesson = nowMs - lessonStartMs;
            if (minIntoLesson < 20) lessonPhase = 'opening';
            else if (minIntoLesson >= 70) lessonPhase = 'winddown';
        }
    }

    // --- 1. THE "ALWAYS FRESH" GLOBAL POOL ---
    const globalPool = [
        'school_pulse', 'treasury_school', 'school_leader_top3',
        'school_active_bounties', 'school_adventure_count', 'school_upcoming_event',
        'season_visual', 'motivation_poster', 'school_top_student', 'school_gold_leader',
        'school_avg_attendance',
        // AI-generated variety
        'ai_fact_science', 'ai_fact_history', 'ai_fact_nature', 'ai_fact_geography',
        'ai_fact_math', 'ai_did_you_know',
        'ai_word', 'ai_joke', 'ai_riddle', 'ai_idiom', 'ai_brain_teaser', 'ai_tongue_twister',
        // Contextual trivia
        'weather', 'holiday', 'this_day_history', 'world_record',
        'study_tip', 'thought_experiment', 'emoji_riddle', 'math_challenge',
        'greek_nameday_today', 'orthodox_calendar',
        // New cards
        'guild_leaderboard', 'fun_english_phrase',
        'word_of_the_day', 'daily_challenge', 'mythology_moment', 'healthy_habit',
        'book_recommendation', 'language_origin', 'historical_figure_spotlight',
        'creative_prompt', 'math_magic', 'puzzle_of_the_day', 'eco_hero_tip',
        'class_mood_check', 'teacher_shoutout', 'science_demo', 'on_this_day_science'
    ];

    // --- 2. THE CLASS-SPECIFIC POOL ---
    const classPool = [
        'class_quest', 'treasury_class', 'streak', 'timekeeper',
        'story_sentence', 'class_bounty', 'next_lesson',
        'attendance_summary', 'absent_heroes', 'mindfulness',
        'quest_map_position', 'class_rank_vs_school', 'class_gold_ranking',
        'reigning_hero_spotlight', 'lesson_milestone',
        // New cards
        'class_familiar_parade', 'class_familiar_hatch_watch', 'class_gold_top_trio',
        'class_special_quest'
    ];

    if (!classId) {
        // Mode: School Overview
        list = [...globalPool, ...getLanguageCardDeck(null), ...getSkyCardDeck(null), ...getAtlasCardDeck(null), ...getQuestCardDeck(null)];
    } else {
        // Mode: Specific Class
        // Phase-aware mixing
        const globalSample = lessonPhase === 'opening' ? 6 :
            lessonPhase === 'winddown' ? 10 : 8;
        // English-learning cards from this class's own lesson (see wallpaperLanguageCards.js).
        // Sample the school-wide cards from the families the teacher has switched on.
        const globalChoices = ignoreFamilies ? globalPool : filterDeckByFamilies(globalPool, wallPrefs);
        list = [...classPool, ...getLanguageCardDeck(classId), ...getSkyCardDeck(classId), ...getAtlasCardDeck(classId), ...getQuestCardDeck(classId), ...(fullGlobal ? globalChoices : globalChoices.sort(() => 0.5 - Math.random()).slice(0, globalSample))];

        const students = state.get('allStudents').filter(s => s.classId === classId);

        // --- Test Today: big luck boost ---
        const hasTestToday = getNextAssessmentOccurrenceForToday(classId).some((item) =>
            item.phase === 'later_today' || item.phase === 'today' || item.phase === 'in_progress');
        if (hasTestToday) list.push('class_test_luck', 'class_test_luck', 'class_test_luck');

        // --- Upcoming Test Countdown (within 7 days but not today) ---
        const nextTest = getUpcomingScheduledAssessment(classId);
        if (nextTest && nextTest.dayDiff > 0 && nextTest.dayDiff <= 7) {
            list.push('upcoming_test_countdown', 'upcoming_test_countdown');
        }

        // STUDENT SPOTLIGHTS (Filter out absents)
        const absents = state.get('allAttendanceRecords')
            .filter(r => r.classId === classId && r.date === todayStr)
            .map(r => r.studentId);
        const presentStudents = students.filter(s => !absents.includes(s.id));

        // Spotlight cards (up to 6)
        presentStudents.sort(() => 0.5 - Math.random()).slice(0, 6)
            .forEach(s => list.push(`stu_spotlight:${s.id}`));

        // Student fun-fact cards (up to 5, distinct from spotlights)
        presentStudents.sort(() => 0.5 - Math.random()).slice(0, 5)
            .forEach(s => list.push(`stu_funfact:${s.id}`));

        // RECENT AWARDS (One per student to avoid clumping)
        const awardLogs = state.get('allAwardLogs')
            .filter(l => l.classId === classId)
            .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        const featuredStudents = new Set();
        awardLogs.forEach(l => {
            if (!featuredStudents.has(l.studentId) && featuredStudents.size < 8) {
                list.push(`recent_award:${l.id}`);
                featuredStudents.add(l.studentId);
            }
        });

        // RECENT ADVENTURES (Last 4)
        state.get('allAdventureLogs')
            .filter(l => l.classId === classId && l.imageUrl)
            .slice(0, 4)
            .forEach(l => list.push(`log:${l.id}`));

        // BIRTHDAYS/NAMEDAYS (doubled for celebration priority)
        students.forEach(s => {
            if (s.birthday?.endsWith(dateMatch)) list.push(`bday:${s.id}`, `bday:${s.id}`);
            if (s.nameday?.endsWith(dateMatch)) list.push(`name:${s.id}`, `name:${s.id}`);
        });

        if (lessonPhase === 'opening') {
            list.push('mindfulness', 'context_morning');
            // Check if it's been a while since the last lesson (Holiday Welcome)
            const attendance = state.get('allAttendanceRecords').filter(r => r.classId === classId);
            const sortedDates = [...new Set(attendance.map(r => r.date))].sort().reverse();
            if (sortedDates.length > 0) {
                const last = utils.parseFlexibleDate(sortedDates[0]);
                const diff = (now - last) / (1000 * 60 * 60 * 24);
                if (diff > 7) list.push('post_holiday_welcome', 'post_holiday_welcome');
            }
        }
        if (lessonPhase === 'winddown') {
            list.push('mindfulness', 'study_tip', 'thought_experiment', 'class_season_snapshot');
        }
    }

    // --- Global time-of-day context cards ---
    if (hour < 9) list.push('context_morning');
    if (hour >= 13 && hour < 15) list.push('context_afternoon');
    if (hour >= 19) list.push('context_night');

    // Day-of-week context
    if (dayOfWeek === 1) list.push('context_monday', 'context_monday'); // Monday gets double
    if (dayOfWeek === 5) list.push('context_friday', 'context_friday'); // Friday gets double

    // The school calendar (built-in Greek holidays + the School Office's breaks):
    // a countdown in the week before a break, a welcome on the first day back,
    // and the celebration day (lessons as usual) of today or this week.
    const closure = nextClosure(now, 7);
    if (closure && !closure.ongoing && closure.inDays > 0) list.push('pre_holiday_hype', 'pre_holiday_hype');
    if (isBackFromBreak(now)) list.push('post_holiday_welcome', 'post_holiday_welcome');
    const celebration = celebrationSoon(now);
    if (celebration) list.push(...(celebration.inDays === 0 ? ['special_day', 'special_day'] : ['special_day']));
    if (classId && (state.get('allQuestEvents') || []).some((e) => e.type === 'day_treasure' && e.classId === classId
        && e.status !== 'cancelled' && utils.parseFlexibleDate(e.dateKey || e.date)?.toDateString() === now.toDateString())) {
        list.push('special_day', 'special_day');
    }

    const allowed = filterDeckForTier(list, capabilities);
    return shuffleDeck(ignoreFamilies ? allowed : filterDeckByFamilies(allowed, wallPrefs));
}

/** Hydrate one deck entry into a card ({ id, family, html, ... }) or null. Also used by the guidebook capture. */
export async function hydrateWallpaperCard(type, classId = state.get('globalSelectedClassId')) {
    return safeHydrate(type, classId, getWallpaperCapabilities());
}

async function hydrateCard(type, classId, capabilities = getWallpaperCapabilities()) {
    if (!canRenderCardForTier(type, capabilities)) return null;

    const [baseType, dataId] = type.split(':');
    const baseObj = { id: type };
    let content = null;

    // Get current class info for level-aware cards
    const cls = classId ? state.get('allSchoolClasses').find(c => c.id === classId) : null;
    const questLevel = cls?.questLevel || null;

    if (LANGUAGE_CARD_TYPES.includes(baseType)) content = await hydrateLanguageCard(baseType, classId);
    else if (SKY_CARD_TYPES.includes(baseType)) content = hydrateSkyCard(baseType, classId, questLevel);
    else if (ATLAS_CARD_TYPES.includes(baseType)) content = hydrateAtlasCard(baseType, classId, questLevel);
    else if (QUEST_CARD_TYPES.includes(baseType)) content = await hydrateQuestCard(baseType, classId);
    else if (CALENDAR_CARD_TYPES.includes(baseType)) content = await hydrateCalendarCard(baseType, classId);
    else if (WONDER_CARD_TYPES.includes(baseType)) content = await hydrateWonderCard(baseType, questLevel);
    else if (WONDER_FOR_AI_CARD[baseType]) {
        // Elite: today's AI item first; otherwise (or when the AI has none) the Wonder Library.
        content = (canUseFeature('eliteAI') ? await getAIFromDB(baseType.slice(3)) : null)
            || await hydrateWonderCard(baseType, questLevel);
    }
    else if (baseType === 'bday') content = getBirthdayCard(dataId);
    else if (baseType === 'name') content = getNamedayCard(dataId);
    else if (baseType === 'stu_spotlight') content = getStudentSpotlightCard(dataId, questLevel);
    else if (baseType === 'stu_funfact') content = getStudentFunFactCard(dataId, classId, questLevel);
    else if (baseType === 'log') content = getSpecificLogCard(dataId);
    else if (baseType === 'top_student_monthly') content = getTopMonthlyStudentCard(classId, dataId);
    else if (baseType === 'top_student_daily') content = getTopDailyStudentCard(classId, dataId);
    else if (baseType === 'recent_award') content = getRecentAwardCard(classId, dataId);
    else {
        switch (type) {
            // --- School-wide cards ---
            case 'school_pulse': content = getSchoolPulseCard(); break;
            case 'treasury_school': content = getTreasuryCard(null); break;
            case 'league_race': content = getRandomLeagueRaceCard(); break;
            case 'school_leader_top3': content = getSchoolLeaderboardCard(); break;
            case 'school_active_bounties': content = getSchoolActiveBountiesCard(); break;
            case 'school_adventure_count': content = getSchoolAdventureCountCard(); break;
            case 'school_upcoming_event': content = getSchoolUpcomingEventCard(); break;
            case 'school_top_student': content = getSchoolTopStudentCard(); break;
            case 'school_avg_attendance': content = getSchoolAttendanceCard(); break;
            case 'school_gold_leader': content = getSchoolGoldLeaderCard(); break;

            // --- Static/generated visual cards ---
            case 'season_visual': content = getSeasonalCard(); break;
            case 'giant_clock': content = getGiantClockCard(); break;
            case 'motivation_poster': content = getMotivationCard(questLevel); break;
            case 'weather': content = getLiveWeatherCard() || getWeatherCard(); break;
            case 'class_special_quest': content = getActiveSpecialQuestCard(classId); break;
            case 'class_test_luck': content = getTestLuckCard(classId, questLevel); break;
            case 'upcoming_test_countdown': content = getUpcomingTestCountdownCard(classId, questLevel); break;

            // --- AI-generated knowledge cards ---

            // --- Hardcoded knowledge & trivia ---
            case 'math_challenge': content = getMathChallengeCard(questLevel); break;
            case 'greek_nameday_today': content = getGreekNamedayCard(); break;
            case 'orthodox_calendar': content = getOrthodoxCalendarCard(); break;

            // --- Class-specific cards ---
            case 'class_quest': content = getClassQuestCard(classId); break;
            case 'treasury_class': content = getTreasuryCard(classId); break;
            case 'streak': content = getAttendanceStreakCard(classId); break;
            case 'timekeeper': content = getTimekeeperCard(classId); break;
            case 'story_sentence': content = getStoryCard(classId); break;
            case 'class_bounty': content = getClassBountyCard(classId); break;
            case 'attendance_summary': content = getClassAttendanceCard(classId); break;
            case 'absent_heroes': content = getAbsentHeroesCard(classId); break;
            case 'mindfulness': content = getMindfulnessCard(questLevel); break;
            case 'quest_map_position': content = getQuestMapPositionCard(classId); break;
            case 'class_rank_vs_school': content = getClassRankVsSchoolCard(classId); break;
            case 'class_gold_ranking': content = getClassGoldRankingCard(classId); break;
            case 'reigning_hero_spotlight': content = getReigningHeroCard(classId); break;
            case 'lesson_milestone': content = getLessonMilestoneCard(classId); break;
            // New class cards
            case 'class_familiar_parade': content = getClassFamiliarParadeCard(classId); break;
            case 'class_familiar_hatch_watch': content = getClassFamiliarHatchWatchCard(classId); break;
            case 'class_gold_top_trio': content = getClassGoldTopTrioCard(classId); break;

            // --- Context cards ---
            case 'context_morning': content = getContextCard('morning', questLevel); break;
            case 'context_afternoon': content = getContextCard('afternoon', questLevel); break;
            case 'context_night': content = getContextCard('night', questLevel); break;
            case 'context_monday': content = getContextCard('monday', questLevel); break;
            case 'context_friday': content = getContextCard('friday', questLevel); break;
            case 'class_season_snapshot': content = getClassSeasonSnapshotCard(classId); break;
            // New global cards
            case 'guild_leaderboard': content = getGuildLeaderboardCard(); break;
            case 'daily_challenge': content = getDailyChallengeCard(questLevel); break;
            case 'math_magic': content = getMathMagicCard(); break;
            case 'puzzle_of_the_day': content = getPuzzleOfTheDayCard(questLevel); break;
            case 'class_mood_check': content = getClassMoodCheckCard(); break;
            case 'teacher_shoutout': content = getTeacherShoutoutCard(); break;

            default: content = getSchoolPulseCard();
        }
    }

    if (!content) return null;
    return { ...baseObj, family: getCardFamilyKey(type), ...content };
}

/** Today's Elite AI item of this kind as a card; null tells the Director to pick another card. */
async function getAIFromDB(typeFilter) {
    return getAiCard(await fetchRandomDailyAI(typeFilter));
}

function animateCounter(el, target, duration = 1200) {
    const start = performance.now();
    const from = 0;
    const tick = (t) => {
        const elapsed = t - start;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(from + (target - from) * ease);
        el.textContent = current.toLocaleString();
        if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

/** Rect of `el` relative to the projector screen, or null when it is not visible. */
function getRectInScreen(el, screenRect) {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
        left: rect.left - screenRect.left,
        top: rect.top - screenRect.top,
        right: rect.right - screenRect.left,
        bottom: rect.bottom - screenRect.top
    };
}

/**
 * Place a floating card in the free space around the clock hub, clear of the top controls and the
 * quote dock, scaling it down (never clipping) on small projector screens. A card already on
 * screen (`refit`, after a resize) keeps its region and its spot there.
 */
function placeFloatingCard(el, { refit = false } = {}) {
    const screen = document.getElementById('dynamic-wallpaper-screen');
    const hubEl = document.getElementById('wall-center-hub');
    if (!screen || !hubEl || !el) return false;
    const screenRect = screen.getBoundingClientRect();
    const hub = getRectInScreen(hubEl, screenRect);
    if (!hub || !screenRect.width || !screenRect.height) return false;

    const topObstacles = [
        getRectInScreen(document.getElementById('wall-remote') || document.getElementById('exit-wallpaper-btn'), screenRect),
        getRectInScreen(document.querySelector('#wall-timer-overlay [data-wall-timer-card]'), screenRect)
    ].filter(Boolean);
    const topReserve = topObstacles.reduce((max, rect) => Math.max(max, rect.bottom), 0);
    const quoteContainer = document.getElementById('wall-quote-container');
    const quoteRect = quoteContainer && getComputedStyle(quoteContainer).opacity !== '0'
        ? getRectInScreen(quoteContainer.firstElementChild || quoteContainer, screenRect)
        : null;

    const placement = chooseCardPlacement({
        viewport: { width: screenRect.width, height: screenRect.height },
        hub,
        cardSize: { width: el.offsetWidth, height: el.offsetHeight },
        topReserve,
        bottomLimit: quoteRect ? quoteRect.top : screenRect.height,
        avoidRegion: refit ? '' : lastCardRegion,
        keepRegion: refit ? el.dataset.region : '',
        spot: refit ? { x: Number(el.dataset.spotX), y: Number(el.dataset.spotY) } : null,
        // On a big wall the cards grow with it, so the last row can still read them.
        options: { margin: 16, maxScale: Math.max(1, Math.min(1.7, screenRect.height / 820)) }
    });
    if (!placement) return false;

    lastCardRegion = placement.region;
    el.classList.add('is-placed');
    el.dataset.region = placement.region;
    el.dataset.spotX = String(placement.spot.x);
    el.dataset.spotY = String(placement.spot.y);
    el.style.left = `${placement.left}px`;
    el.style.top = `${placement.top}px`;
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.scale = String(placement.scale);
    setCardDoor(el);
    return true;
}

let lastCardRegion = '';
let wallpaperResizeTimeout = null;

function refitFloatingCard({ glide }) {
    const card = document.getElementById('wall-floating-area')?.firstElementChild;
    if (card && card.dataset.cardId !== 'timer_end' && !card.classList.contains('is-centered')) {
        const place = () => (closerOn ? placeCloserCard(card) : placeFloatingCard(card, { refit: true }));
        if (glide) glideCard(card, place);
        else place();
    }
}

function handleWallpaperResize() {
    clearTimeout(wallpaperResizeTimeout);
    if (fullscreenSwitching) return;
    wallpaperResizeTimeout = setTimeout(() => refitFloatingCard({ glide: true }), 180);
}

const SEGMENTER = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;

function isSingleEmoji(text) {
    const value = String(text || '').trim();
    if (!value || value.length > 16 || /[A-Za-z0-9]/.test(value)) return false;
    const graphemes = SEGMENTER ? [...SEGMENTER.segment(value)].length : [...value].length;
    return graphemes === 1 && /\p{Extended_Pictographic}/u.test(value);
}

/**
 * Older card bodies carry their own badge and a big hero emoji. Lift them into the Sky Card's
 * title ribbon and crest so every card shares one anatomy; the rest of the body stays as it is.
 */
export function liftCardAnatomy(bodyEl) {
    let title = '';
    let sigil = '';
    const badge = bodyEl.querySelector('.badge-pill');
    if (badge) {
        title = badge.innerHTML.trim();
        badge.remove();
    }
    const heroes = bodyEl.querySelectorAll('[class*="text-6xl"], [class*="text-7xl"], [class*="text-8xl"], [class*="text-9xl"]');
    for (const el of heroes) {
        if (el.closest('.absolute') || el.children.length > 0) continue;
        if (!isSingleEmoji(el.textContent)) continue;
        sigil = el.textContent.trim();
        el.remove();
        break;
    }
    return { title, sigil };
}

/** Builds the positioned Sky Card element (not yet in the page) for a hydrated card. */
export function buildSkyCardElement(card) {
    const family = card.family || getCardFamilyKey(card.id);
    const el = document.createElement('div');
    el.className = `wallpaper-float-card sky-card sky-card--${family} absolute`;
    el.dataset.cardId = card.id;
    el.dataset.family = family;

    const scratch = document.createElement('div');
    scratch.innerHTML = card.html;
    const lifted = (card.sigil || card.title) ? { title: '', sigil: '' } : liftCardAnatomy(scratch);
    el.innerHTML = buildSkyCardInner({
        family,
        sigil: card.sigil || lifted.sigil,
        title: card.title ? escapeCardText(card.title) : lifted.title,
        bodyHtml: scratch.innerHTML,
        hint: card.timedBlurAnswer ? 'Think first…' : ''
    });
    if (card.timedBlurAnswer) el.classList.add('has-answer');
    return el;
}

function spawnCard(container, card) {
    const el = buildSkyCardElement(card);
    if (card.centered) el.classList.add('is-centered');

    container.appendChild(el);

    if (!card.centered && !placeFloatingCard(el)) {
        // Fallback when the hub cannot be measured (e.g. hidden screen): a safe corner.
        el.classList.add('is-placed');
        el.style.left = '3%';
        el.style.top = '12%';
    }

    el.style.setProperty('--card-rotate', (Math.random() * 1.6 - 0.8).toFixed(2) + 'deg');
    el.classList.add('is-entering');

    // Life bar: drains over what is left of this card's time on the sky.
    const session = getSession();
    const duration = card.id === 'timer_end' ? 8000 : getCardDurationMs();
    const elapsed = card.id !== 'timer_end' && session?.card?.id === card.id ? Math.max(0, Date.now() - session.start) : 0;
    const life = el.querySelector('[data-sky-life]');
    if (life) {
        life.style.animationDuration = `${duration}ms`;
        life.style.animationDelay = `-${Math.min(elapsed, duration)}ms`;
    }
    if (isPaused) el.classList.add('is-pinned');

    // Animate any count-up numbers
    const counters = el.querySelectorAll('.js-count-up');
    counters.forEach(counter => {
        const target = parseInt(counter.dataset.target, 10);
        if (!isNaN(target)) animateCounter(counter, target);
    });

    if (card.timedBlurAnswer) {
        const answerBlock = el.querySelector('.wallpaper-card-answer-blur');
        const hint = el.querySelector('[data-sky-hint]');
        if (hint) hint.dataset.answerHint = '1';
        if (answerBlock) {
            const tick = () => {
                const current = getSession();
                if (!current || isPaused) return;
                const revealMs = getBlurRevealMs();
                const spent = Date.now() - current.start;
                if (spent >= revealMs) {
                    answerBlock.style.filter = '';
                    answerBlock.classList.add('is-revealed');
                    if (hint) hint.textContent = 'Here is the answer!';
                    clearInterval(el._blurIntervalId);
                    return;
                }
                const blurPx = BLUR_MAX_PX * (1 - spent / revealMs);
                answerBlock.style.filter = `blur(${blurPx}px)`;
                const secs = Math.ceil((revealMs - spent) / 1000);
                if (hint) hint.textContent = `Answer in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
            };
            tick();
            el._blurIntervalId = setInterval(tick, 1000);
        }
    }

    return el;
}

let seasonalRun = 0;

export async function initSeasonalAtmosphere() {
    const run = ++seasonalRun;
    const wall = document.getElementById('dynamic-wallpaper-screen');

    const existingEffects = document.getElementById('seasonal-effects-layer');
    if (existingEffects) existingEffects.remove();

    wall.classList.remove(...WALLPAPER_WEATHER_CLASSES);

    const layer = document.createElement('div');
    layer.id = 'seasonal-effects-layer';
    layer.className = 'absolute inset-0 pointer-events-none z-0 overflow-hidden';

    // The same live reading as the header and Home (features/liveWeather.js).
    const weather = await fetchLiveWeather({ maxAgeMs: LIVE_WEATHER_TTL_MS });
    // A newer call is already dressing the sky: two at once would let it snow twice.
    if (run !== seasonalRun) return;
    if (weather) rememberSkyWeather(weather);

    // Clouds, rain, snow, fog and lightning come from the shared sky scene,
    // with cloud count from the real cloud cover and drift from the real wind.
    applyLiveSky(weather);
    paintSkySurface('wall');

    let effectHTML = '';
    if (weather && weather.code !== undefined && weather.code !== null) {
        const weatherClasses = wallpaperClassesForCode(weather.code);
        wall.classList.add(...weatherClasses);
        if (Number(weather.code) === 0) layer.classList.add('summer-glow');
    } else {
        // Seasonal fallback when the weather is unavailable.
        const month = new Date().getMonth();
        const particles = (count, cls, base, spread) => {
            for (let i = 0; i < count; i++) {
                const left = Math.random() * 100;
                const duration = base + Math.random() * spread;
                // Spread over the whole fall, so they are already in the air and never start in a bunch.
                const delay = Math.random() * duration;
                const size = 0.7 + Math.random() * 0.7;
                effectHTML += `<div class="seasonal-particle ${cls}" style="left:${left}%; animation-delay:-${delay}s; animation-duration:${duration}s; --fall-size:${size.toFixed(2)}"></div>`;
            }
        };
        if (month === 11 || month <= 1) particles(30, 'snow', 10, 8);
        else if (month >= 8 && month <= 10) particles(15, 'leaf', 12, 5);
        else if (month >= 2 && month <= 4) particles(15, 'petal', 15, 5);
        else layer.classList.add('summer-glow');
        wall.classList.add('weather-clear');
    }

    layer.innerHTML = effectHTML;
    const hub = document.getElementById('wall-center-hub');
    wall.insertBefore(layer, hub);
}
