/**
 * "Fill the screen": the Team Quest map takes the whole window. The app's header, the wooden
 * board and the cloud bar step out of the way (styles/team_quest_cards.css, body.is-map-full);
 * the map itself only sees its own size change. The choice is kept on this device, and it only
 * ever holds while a map is open on the Team Quest tab.
 */

const KEY = 'gcq-team-quest-map-full';
let wanted = false;
try { wanted = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
let tookScreen = false;

export const isMapFull = () => document.body.classList.contains('is-map-full');

/** Fits the window to the choice; `open` = a map is on show. */
export function syncMapStage(open) {
    const full = Boolean(open && wanted);
    if (full === isMapFull()) return;
    document.body.classList.toggle('is-map-full', full);
    if (!full && tookScreen) {
        tookScreen = false;
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    }
}

/** The button, Esc and F. */
export function setMapFull(next) {
    wanted = Boolean(next);
    try { localStorage.setItem(KEY, wanted ? '1' : '0'); } catch { /* private mode */ }
    // The browser's own bars go too, where it allows it.
    if (wanted && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().then(() => { tookScreen = isMapFull(); }).catch(() => {});
    }
    syncMapStage(true);
}

// Esc in the browser's full screen never reaches the page as a key: it shows up here.
document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement || !tookScreen) return;
    tookScreen = false;
    if (isMapFull()) setMapFull(false);
});
