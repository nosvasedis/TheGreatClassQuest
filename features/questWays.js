// features/questWays.js
// Where the buttons of a class's big moments lead: the Team Quest map, the Crystal Portal, the Map
// Journal, the Portal Guardian. Each one arrives at the right class's own place, whatever class the
// header showed before, and the road there is one passage (questPassage.js) with no cut.
// Used by the arrival cards, their ribbons, the Road story and the Portal story.
import * as state from '../state.js';
import { quietly } from '../utils/runtimeMetrics.js';
import { passThrough } from './questPassage.js';

const MAP_TAB = 'class-leaderboard-tab';
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const mine = (classData) => (state.get('allTeachersClasses') || []).some((c) => c.id === classData?.id)
    || (Boolean(classData?.createdBy?.uid) && classData.createdBy.uid === state.get('currentUserId'));

/**
 * Puts the class in the header, so that the place we are going to is its own. A class of another
 * teacher is never chosen for them: its league is on the board already when its story is played.
 */
async function lookAt(classData) {
    if (!classData?.id) return;
    const there = state.get('globalSelectedClassId') === classData.id && (!classData.questLevel || state.getLeaderboardEffectiveLeague() === classData.questLevel);
    if (!there && mine(classData)) {
        state.setGlobalSelectedClass(classData.id, true);
        import('../ui/headerClassSelector.js').then((m) => m.syncHeaderClassSelector?.()).catch(quietly('features/questWays.js'));
    } else if (!state.getLeaderboardEffectiveLeague() && classData.questLevel) state.set('globalSelectedLeague', classData.questLevel);
}

/** Projector Mode steps aside, or it would hide the place we are going to. */
async function stepAsideProjector() {
    const wall = document.getElementById('dynamic-wallpaper-screen');
    if (!wall || wall.classList.contains('hidden') || wall.classList.contains('wallpaper-exit')) return;
    const { toggleWallpaperMode } = await import('../ui/wallpaper.js');
    toggleWallpaperMode();
}

/** Windows left open would lie over the page. They close the way their own cross closes them. */
async function closeWindows() {
    const open = [...document.querySelectorAll('.fixed[id$="-modal"]:not(.hidden)')];
    if (!open.length) return;
    const { hideModal } = await import('../ui/modals/base.js');
    open.forEach((modal) => hideModal(modal.id));
}

let search = 0;
/**
 * Once the map lies open and its race (if there is one) is over, it shows the class: its card opens
 * and the camera goes to it. Any press on the way means the teacher has something else in mind.
 */
async function findOnMap(classId) {
    const own = ++search;
    const stop = new AbortController();
    const giveUp = (event) => { if (event.isTrusted) stop.abort(); };
    ['pointerdown', 'keydown', 'wheel'].forEach((type) => window.addEventListener(type, giveUp, { capture: true, passive: true, signal: stop.signal }));
    const { getActiveLivingQuestMap, getQuestRaceShowing } = await import('./worldMap.js');
    for (let i = 0; i < 300 && own === search && !stop.signal.aborted; i += 1) {
        await wait(300);
        const tab = document.getElementById(MAP_TAB);
        if (!tab || tab.classList.contains('hidden')) break;
        const map = getActiveLivingQuestMap();
        const open = map?.root.dataset.scroll === 'open' && ['is-settled', 'is-underway'].every((name) => map.root.classList.contains(name)) && !map.root.classList.contains('is-race-ahead');
        if (!open || getQuestRaceShowing()) continue;
        // One more breath, so that a race just about to begin is seen first.
        await wait(700);
        if (own !== search || stop.signal.aborted || getQuestRaceShowing()) continue;
        getActiveLivingQuestMap()?.focusClass(classId);
        break;
    }
    stop.abort();
}

/** What happens behind the cover on the way to each place. */
const PLACES = {
    async map(classData) {
        await closeWindows();
        await stepAsideProjector();
        await lookAt(classData);
        const { showTab } = await import('../ui/tabs/navigation.js');
        await showTab(MAP_TAB, { quiet: true });
        if (classData?.id) findOnMap(classData.id).catch(quietly('features/questWays.js'));
    },
    async portal(classData) {
        await stepAsideProjector();
        await lookAt(classData);
        const { openCrystalPortalModal } = await import('../ui/modals/crystalPortal.js');
        await openCrystalPortalModal();
    },
    async journal(classData) {
        await stepAsideProjector();
        await lookAt(classData);
        const { openLeagueArchive } = await import('../ui/modals/leagueArchive.js');
        await openLeagueArchive({ league: classData?.questLevel || null, journal: true, classId: classData?.id || '' });
    }
};

/**
 * Leads to a place of `classData`: 'map', 'portal' or 'journal'. `leave` closes what is on
 * show now; it runs first, once the cover is whole.
 */
export function leadTo(place, classData, { leave = null } = {}) {
    return passThrough({
        look: place === 'portal' ? 'light' : 'clouds',
        arrive: async () => { leave?.(); await PLACES[place](classData); }
    });
}

/**
 * The Guardian speaks at the same gate, so there is nothing to cross: its scene rises under the
 * one on show, which then melts away. Resolves to false when the Guardian will not speak now
 * (portalGuardian.js says why).
 */
export async function meetGuardian(classId, leave = null) {
    const { openPortalGuardian } = await import('./portalGuardian.js');
    const opened = openPortalGuardian(classId);
    const scene = document.querySelector('.pg-host');
    if (!scene) { await opened; return false; }
    for (let i = 0; i < 25 && !scene.classList.contains('is-live'); i += 1) await wait(100);
    leave?.({ soft: true });
    return true;
}
