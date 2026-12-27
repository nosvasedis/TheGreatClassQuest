// The phone's Home: the same village as on the computer, seen from closer by, with the same
// facts (features/homeFacts.js) and the same pieces (features/homeVillageView.mjs), laid out
// for one thumb. Styles: styles/home_village.css, "The phone".
import { quietly } from '../utils/runtimeMetrics.js';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { escapeHtml } from '../utils/html.mjs';
import { wakeDiaryText } from '../ui/diaryPageLive.js';
import { getChronicleExtraPages } from '../features/homeChronicleContext.js';
import { phoneCardsHtml, wakeCards } from '../features/homeCards.js';
import { gatherSchoolHome, gatherClassHome, todaysLessons } from '../features/homeFacts.js';
import { playClick } from '../utils/sound/taps.js';
import { popAway, endLeaving } from '../ui/windowMotion.js';
import { getGreetingSkyHtml } from '../features/homeGreetingScene.js';
import { getDayRingEmblemHtml, startDayRingClock, syncDayRing } from '../features/homeSundial.js';
import { morphChildNodes, morphInto } from '../utils/domMorph.mjs';
import {
    currentHomeGreeting, greetingTitleInnerHtml, greetingLineInnerHtml, greetingGlintHtml, greetingRibbonHtml,
    playGreetingIntro, followSkyWithGreeting, keepGreetingPart, GREETING_SCRIPT_CLASSES
} from '../features/homeGreeting.js';
import { buntingHtml } from '../features/homeVillage.mjs';
import { turnStoryPage } from '../features/homeStoryPage.js';
import { charmHtml } from '../features/homeCharms.mjs';
import { canTurnHome, glideCamera, homeOpening, turnHome, TURN_SCRIPT_CLASSES } from '../features/homeTurn.js';
import { currentLandHtml, currentCardLandHtml, syncVillage, wakeVillage } from '../features/homeScene.js';
import { rescueNoteHtml, keepsakesHtml, wireRescueHome } from '../features/rescue/rescueHome.js';
import { currentRealmHtml, currentFarRealmHtml, syncFarRealm, wakeRealm, REALM_SCRIPT_CLASSES } from '../features/homeRealmLife.js';
import { getSkyScene, getLastSkyReading } from '../features/skyWeatherStage.js';
import { weatherThemeForReading } from '../features/weatherTheme.js';
import { getWeatherCardHtml } from '../features/weatherCard.js';
import { noteHtml } from '../features/homeNotes.mjs';
import { nextStepHtml, schoolMedalsHtml, toolGridHtml, raceCardHtml, storyCardHtml, soonCardHtml, phoneLessonsHtml, homeworkPageHtml, awardStarsTool } from '../features/homeVillageView.mjs';
import { dayTaleHtml } from '../features/homeTale.mjs';
import { getCuratedDailyQuote, isCuratedDailyQuote } from '../utils/dailyQuote.mjs';
import { buildRoadPlaqueHtml } from '../features/homeQuestRoadCard.mjs';
import { homeOf, houseGroundHtml, housePlaceHtml, keepHouse, HOUSE_SCRIPT_CLASSES } from '../features/homeHouse/houseMark.mjs';
import { wakeHouse } from '../features/homeHouse/houseDoor.js';
import { buildVillageHeroesHtml, buildClassVirtueHtml } from '../features/homePartyCard.mjs';

let subscribed = false;
let renderDebounce = null;
let minuteTicker = null;
let lastHtml = '';
let lastViewKey = null;
let toolsOpen = false;
let storyOpen = false;

/**
 * A live refresh of the same view (a colleague's stars, new attendance) patches the cards in
 * place instead of redrawing them, so they don't replay their entrance each time. The sky, the
 * land and the weather follow the live sky themselves and the day ring runs its own clock.
 */
const MOBILE_HOME_MORPH = {
    keep(from, to) {
        if (from.classList.contains('greeting-sky') && to.classList.contains('greeting-sky')) { syncFarRealm(from, to); return true; }
        if (from.hasAttribute('data-home-weather') && to.hasAttribute('data-home-weather')) return true;
        if (from.hasAttribute('data-hv-land') && to.hasAttribute('data-hv-land')) return true;
        if (keepHouse(from, to) || keepGreetingPart(from, to)) return true;
        if (from.hasAttribute('data-day-ring') && to.hasAttribute('data-day-ring')) return syncDayRing(from, to);
        return false;
    },
    keepClasses: ['is-open', ...GREETING_SCRIPT_CLASSES, ...REALM_SCRIPT_CLASSES, ...TURN_SCRIPT_CLASSES, ...HOUSE_SCRIPT_CLASSES],
};
let cachedQuote = '';
let cachedQuoteDay = null;

/** Daily Wisdom closes the page. (On the computer it lives in the header.) */
function dailyQuoteHtml() {
    const todayKey = utils.getLocalIsoDateString();
    if (cachedQuoteDay && cachedQuoteDay !== todayKey) {
        cachedQuote = '';
        cachedQuoteDay = null;
    }
    const desktopQuote = document.getElementById('header-quote-text')?.textContent?.trim().replace(/^["“]|["”]$/g, '');
    const quote = cachedQuote
        || (desktopQuote && desktopQuote !== 'Loading wisdom...' ? desktopQuote : getCuratedDailyQuote(todayKey));
    return `<figure class="hv-wisdom" id="m-daily-quote-card"><blockquote id="m-daily-quote-text">${escapeHtml(quote)}</blockquote><figcaption>Daily Wisdom</figcaption></figure>`;
}

function ensureDailyQuoteFetched() {
    const todayKey = utils.getLocalIsoDateString();
    if (cachedQuoteDay && cachedQuoteDay !== todayKey) {
        cachedQuote = '';
        cachedQuoteDay = null;
    }
    // Keep refetching while we only have the day's curated line so a later AI
    // success can replace it within the same session.
    if (cachedQuote && !isCuratedDailyQuote(cachedQuote)) return;
    import('../features/home.js').then((homeModule) => {
        homeModule.fetchDailySpice?.().then((s) => {
            if (s?.headerQuote) {
                cachedQuote = String(s.headerQuote).replace(/^["“]|["”]$/g, '');
                cachedQuoteDay = todayKey;
                const el = document.getElementById('m-daily-quote-text');
                if (el) el.textContent = cachedQuote;
            }
        }).catch(quietly('mobile/home.js'));
    });
}

/** The village under the header's sky, with the greeting, the weather and what hangs on the green. */
function sceneHtml(kind, logo, stage, home, houseHtml = housePlaceHtml()) {
    const words = currentHomeGreeting();
    const reading = getLastSkyReading();
    const { part, isNight } = utils.getCurrentDayPart();
    return `
        <section class="greeting-panel greeting-panel--${part || 'afternoon'} hv hv--${kind}" data-greeting-key="${escapeHtml(words.key)}">
            ${getGreetingSkyHtml({ landHtml: currentFarRealmHtml(home.realm, 'tall') + currentLandHtml('tall').land })}
            ${greetingGlintHtml()}
            <div class="hv-words">
                <div class="hv-hello">
                    ${getDayRingEmblemHtml(escapeHtml(logo), { lessons: home.lessons, mineIds: kind === 'class' ? null : home.mineIds, intro: false })}
                    <h1 class="greeting-title font-title" data-greeting-title data-text="${escapeHtml(`${words.hello}|${words.name}`)}">${greetingTitleInnerHtml(words)}</h1>
                </div>
                <p class="greeting-line" data-greeting-line data-text="${escapeHtml(words.line)}">${greetingLineInnerHtml(words)}</p>
                ${getWeatherCardHtml(weatherThemeForReading(reading, isNight), getSkyScene(), { reading, sun: utils.getSolarTimes() })}
            </div>
            ${stage}
            ${houseHtml}
        </section>`;
}

const WAX = { '🎂': 'rose', '🎈': 'sky', '📜': 'berry', '✨': 'gold' };
/** What makes today special, on the same sealed notes as the computer's. */
function todayNotesHtml(soon, dayName = '') {
    const notes = soon.filter((x) => x.inDays <= 0 && !(dayName && dayName.startsWith(x.title))).slice(0, 4)
        .map((x) => noteHtml({ tone: WAX[x.icon] || 'honey', emoji: x.icon, title: x.title, line: ['Today', x.detail].filter(Boolean).join(' · '), today: true }));
    wireRescueHome(renderMobileHome);
    const rescue = rescueNoteHtml();
    if (rescue) notes.unshift(rescue);
    return notes.length ? `<div class="hv-notes">${notes.join('')}</div>` : '';
}

/** The Chronicle: homework, the last diary page, Training Grounds and the live pages, to swipe. */
function chronicleHtml(classId, { homework, test, log, logHtml, logDay }) {
    const page = ({ kind, icon, kicker, body, attr = '', extra = '', tab = '', action = '', label }) => `
        <article class="hv-leaf hv-leaf--${escapeHtml(kind)}">
            <button type="button" class="hv-leaf__main" data-m-expand-target aria-expanded="false">
                <span class="hv-leaf__title">${charmHtml(kind, { fallback: `<i class="fas ${escapeHtml(icon)}" aria-hidden="true"></i>` })}<span>${escapeHtml(kicker)}</span></span>
                <span class="hv-leaf__text"${attr}>${body}</span>${extra ? `<span class="chx-more">${extra}</span>` : ''}
            </button>
            <button type="button" class="hv-leaf__open" ${action ? `data-m-chronicle-action="${escapeHtml(action)}"` : `data-m-quick-tab="${escapeHtml(tab)}"`}>${escapeHtml(label)}</button>
        </article>`;
    const rich = (p) => p && page({ kind: p.kind, icon: p.icon, kicker: p.kicker, body: p.summary, extra: p.detail, tab: p.open.tab || '', action: p.open.action || '', label: p.open.label });
    const { training, lower } = getChronicleExtraPages(classId);
    return `<section aria-label="The Chronicle"><h2 class="hv-heading">The Chronicle</h2><div class="hv-leaves">${[
        page({ kind: 'homework', icon: 'fa-book', kicker: 'Homework', body: homeworkPageHtml(homework, test), tab: 'adventure-log-tab', label: 'Adventure Log' }),
        page({ kind: 'log', icon: 'fa-compass', kicker: log ? `Last time · ${logDay}` : 'Last time', attr: log ? ` data-dt="phone:${escapeHtml(log.id)}"` : '', body: logHtml || 'No adventures written yet.', tab: 'adventure-log-tab', label: 'Open the diary' }),
        rich(training), ...lower.map(rich)
    ].filter(Boolean).join('')}</div></section>`;
}

const mineIds = () => new Set((state.get('allTeachersClasses') || []).map((c) => c.id));

function renderClassView(classData) {
    const home = gatherClassHome(classData, { projector: false });
    const tools = [awardStarsTool(classData.id), ...home.tools];
    const boon = tools.find((t) => t.id === 'teacher-boon');
    if (boon) boon.shine = !home.boonGiven;
    return `
        ${sceneHtml('class', classData.logo || '✨', currentRealmHtml(home.realm, 'tall'), home, housePlaceHtml(homeOf(classData, state.get('allSchoolClasses') || [], todaysLessons())))}
        <div class="hv-flow">
            ${nextStepHtml(home.step, classData.id)}
            ${buildRoadPlaqueHtml(home.road)}
            ${todayNotesHtml(home.soon)}
            ${toolGridHtml(tools, { front: ['roll-call', 'award-stars', 'team-maker'], open: toolsOpen })}
            ${buildVillageHeroesHtml({ students: home.heroes, absentIds: home.absentIds })}
            ${chronicleHtml(classData.id, home)}
            ${phoneCardsHtml({ classData, stepKind: home.step?.kind, whenReady: renderMobileHome })}
            ${soonCardHtml(home.soon)}
            ${buildClassVirtueHtml(home.virtueStars)}
            ${phoneLessonsHtml(todaysLessons(), mineIds(), classData.id)}
            ${dailyQuoteHtml()}
        </div>`;
}

function renderGeneralView() {
    const home = gatherSchoolHome();
    return `
        ${sceneHtml(home.rest ? 'rest' : 'school', '🏫', `${currentRealmHtml(home.realm, 'tall')}${keepsakesHtml('tall')}${buntingHtml(home.day, { slots: 0 })}${greetingRibbonHtml()}`, home)}
        <div class="hv-flow">
            ${dayTaleHtml(home.day)}
            ${todayNotesHtml(home.soon, home.day?.name)}
            ${nextStepHtml(home.step)}
            ${phoneLessonsHtml(home.lessons, home.mineIds)}
            ${toolGridHtml(home.tools, { front: ['plan-today', 'new-class', 'quiz'], open: toolsOpen })}
            ${schoolMedalsHtml(home.numbers)}
            ${raceCardHtml(home.race, { landHtml: currentCardLandHtml() })}
            ${home.story ? storyCardHtml(home.story, home.storyHtml, { landHtml: currentCardLandHtml(), open: storyOpen }) : ''}
            ${phoneCardsHtml({ home, stepKind: home.step?.kind, whenReady: renderMobileHome })}
            ${soonCardHtml(home.soon)}
            ${dailyQuoteHtml()}
        </div>`;
}

/** While one view changes into another, live refreshes wait their turn. */
let turning = false;
/** And while Lumi's light opens Home after loading, they wait until it has passed. */
let waitsForLight = false;

async function render() {
    const container = document.getElementById('home-dashboard-mobile');
    if (!container || !document.body.classList.contains('gcq-mobile')) return;
    if (turning) { renderMobileHome(); return; }
    const opening = homeOpening();
    if (opening === 'light') {
        if (!waitsForLight) window.addEventListener('gcq:home-open', () => { waitsForLight = false; renderMobileHome(); }, { once: true });
        waitsForLight = true;
        return;
    }

    if (!state.get('allSchoolClasses')) {
        lastHtml = '';
        lastViewKey = null;
        container.innerHTML = '<div class="hv-page hv-page--phone hv-page--waiting" aria-hidden="true"><div class="hv"></div></div>';
        return;
    }

    const activeClassId = state.get('globalSelectedClassId');
    const classData = activeClassId ? (state.get('allSchoolClasses') || []).find((c) => c.id === activeClassId) : null;
    const viewKey = classData ? `class:${classData.id}` : 'general';
    if (viewKey !== lastViewKey) toolsOpen = false;

    const html = `<div class="hv-page hv-page--phone hv-page--${classData ? 'class' : 'school'}">${currentLandHtml('tall').earth}${houseGroundHtml()}${classData ? renderClassView(classData) : renderGeneralView()}</div>`;
    wakeVillage();
    if (html === lastHtml) return;
    lastHtml = html;

    const sameView = viewKey === lastViewKey;
    lastViewKey = viewKey;
    const page = container.querySelector(':scope > .hv-page');
    // Before Lumi has settled nothing of Home shows but the valley: what comes in is put in place, never drawn anew.
    const unseen = opening === 'dark' && canTurnHome(page);
    if (unseen || (sameView && container.firstElementChild?.classList.contains('hv-page'))) {
        if (unseen && !sameView) glideCamera(page.querySelector('.greeting-panel'));
        morphInto(container, html, MOBILE_HOME_MORPH);
    } else if (canTurnHome(page)) {
        const next = document.createElement('template');
        next.innerHTML = html;
        turning = true;
        try {
            await turnHome({ page, next: next.content.firstElementChild, apply: () => morphChildNodes(container, next.content, MOBILE_HOME_MORPH) });
        } finally { turning = false; }
    } else {
        container.innerHTML = html;
        playGreetingIntro(container.querySelector('.greeting-panel'));
    }
    followSkyWithGreeting();
    wakeRealm(container);
    wakeHouse(container);
    void syncVillage();
    startDayRingClock(container);
}

function attachHomeListeners() {
    const root = document.getElementById('home-dashboard-mobile');
    if (!root) return;

    wakeCards(root);
    root.addEventListener('click', (event) => {
        const on = (selector) => event.target.closest(selector);
        const button = on('button');
        if (!button) return;
        playClick();

        if (on('[data-home-more]')) {
            toolsOpen = !toolsOpen;
            button.setAttribute('aria-expanded', String(toolsOpen));
            const tray = root.querySelector('.hv-tray');
            if (tray && toolsOpen) { endLeaving(tray); tray.hidden = false; } else if (tray) popAway(tray, { then: () => { tray.hidden = true; } });
        } else if (on('[data-home-story]')) {
            storyOpen = !storyOpen;
            turnStoryPage(button, storyOpen);
        } else if (button.dataset.mQuickClass) {
            state.setGlobalSelectedClass(button.dataset.mQuickClass, true);
        } else if (button.dataset.mPeekClass) {
            import('../ui/modals/classRoster.js')
                .then((m) => m.openClassRosterModal(button.dataset.mPeekClass))
                .catch((error) => console.error('Class roster unavailable:', error));
        } else if (button.dataset.mQuickTab) {
            import('../ui/tabs/index.js').then((tabs) => tabs.showTab(button.dataset.mQuickTab));
        } else if (button.dataset.mChronicleAction) {
            openChronicleAction(button.dataset.mChronicleAction);
        } else if (button.hasAttribute('data-m-expand-target')) {
            const open = button.closest('.hv-leaf').classList.toggle('is-open');
            button.setAttribute('aria-expanded', String(open));
            if (open) wakeDiaryText(button);
        } else if (button.dataset.action) {
            const { action, id, league, subtab } = button.dataset;
            import('../features/home.js').then((home) => home.handleAction(action, { id, league, subtab })).catch(quietly('mobile/home.js'));
        }
    });
}

function openChronicleAction(action) {
    const classId = state.get('globalSelectedClassId');
    if (action === 'oaths' && classId) import('../ui/modals/emberOaths.js').then((m) => m.openOathBoard(classId)).catch(quietly('mobile/home.js'));
    else if (action === 'quiet-dragon') import('../ui/modals/quietDragon.js').then((m) => m.openQuietDragon({ from: 'home' })).catch(quietly('mobile/home.js'));
    else if (action === 'roster' && classId) import('../ui/modals/classRoster.js').then((m) => m.openClassRosterModal(classId)).catch(quietly('mobile/home.js'));
}

export function renderMobileHome() {
    // Only fetch once signed in and on the phone layout: before sign-in the
    // cache read is denied and the import pulls the whole teacher UI into the
    // login screen.
    if (state.get('currentUserId') && document.body.classList.contains('gcq-mobile')) {
        ensureDailyQuoteFetched();
    }
    if (renderDebounce) clearTimeout(renderDebounce);
    renderDebounce = setTimeout(() => {
        render().catch((error) => console.warn('Mobile home render failed:', error));
    }, 60);
}

export function initMobileHome() {
    if (subscribed) return;
    subscribed = true;
    state.subscribe(
        [
            'allSchoolClasses', 'allTeachersClasses', 'allStudents', 'allStudentScores',
            'allAwardLogs', 'allAdventureLogs', 'allQuestAssignments', 'currentStoryData',
            'allEmberOaths', 'allQuestEvents', 'allAttendanceRecords',
            'schoolName', 'schoolHolidayRanges', 'allScheduleOverrides', 'teacherSettings',
            'globalSelectedClassId', 'schoolYearState', 'currentTeacherName'
        ],
        () => renderMobileHome()
    );
    attachHomeListeners();
    renderMobileHome();
    // The timeline's "35 min left" and "in 1 h 15" move with the clock. Once a minute is
    // plenty, and only while Home is on screen; an unchanged view costs one string compare.
    if (!minuteTicker) {
        minuteTicker = window.setInterval(() => {
            if (document.hidden || !document.body.classList.contains('gcq-mobile')) return;
            const tab = document.getElementById('about-tab');
            if (!tab || tab.classList.contains('hidden')) return;
            renderMobileHome();
        }, 60000);
    }
}
