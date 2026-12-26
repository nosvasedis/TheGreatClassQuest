/**
 * "Fill the screen": the Team Quest map takes the whole window. The app's header, the wooden
 * board and the cloud bar step out of the way (styles/team_quest_cards.css, body.is-map-full);
 * the map itself only sees its own size change. The choice is kept on this device, and it only
 * ever holds while a map is open on the Team Quest tab. The way there and back is a small show
 * of its own (mapFlight.js); opening the tab with the choice remembered goes straight there.
 */

import { flyMap } from './mapFlight.js';

const KEY = 'gcq-team-quest-map-full';
const SCREEN_WAIT_MS = 800;
let wanted = false;
try { wanted = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
let tookScreen = false;
let flight = null;

export const isMapFull = () => document.body.classList.contains('is-map-full');
/** The map is on its way to or from the full screen. */
export const isMapFlying = () => Boolean(flight);

const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/** The browser's own full screen, on or off; resolves once the window has its new size. */
async function takeScreen(on, owner = null) {
    const page = document.documentElement;
    if (on === Boolean(document.fullscreenElement) || (on && !page.requestFullscreen)) return;
    if (!on && (!tookScreen || document.fullscreenElement !== page)) return;
    let timer, done;
    const changed = new Promise((resolve) => {
        done = resolve;
        document.addEventListener('fullscreenchange', done, { once: true });
        timer = setTimeout(done, SCREEN_WAIT_MS);
    });
    const clean = () => {
        clearTimeout(timer);
        document.removeEventListener('fullscreenchange', done);
    };
    if (on) {
        try {
            await page.requestFullscreen();
            if (document.fullscreenElement !== page) { clean(); return; }
            if (owner?.stopped || (owner && flight !== owner)) {
                // A late grant belongs to the abandoned map request, not the next view.
                // Do not exit another element's fullscreen or any newer map ownership.
                if (flight === owner && document.fullscreenElement === page) {
                    await document.exitFullscreen?.().catch(() => {});
                }
                clean();
                return;
            }
            tookScreen = true;
            // One press of Esc flies the map back, instead of the browser dropping out under it.
            navigator.keyboard?.lock?.(['Escape']).catch(() => {});
        } catch { clean(); return; }
    } else {
        tookScreen = false;
        navigator.keyboard?.unlock?.();
        document.exitFullscreen?.().catch(() => {});
    }
    await changed;
    clean();
    await nextFrames();
}

/** Fits the window to the choice; `open` = a map is on show. */
export function syncMapStage(open) {
    // On its way: the flight turns the page itself. A closed map ends it on the spot.
    if (flight && open) return;
    flight?.stop();
    const full = Boolean(open && wanted);
    if (!full) takeScreen(false);
    if (full === isMapFull()) return;
    document.body.classList.toggle('is-map-full', full);
}

/** The button, Esc and F; `fit` puts everything on the map in its new place. Resolves once it has landed. */
export async function setMapFull(next, { root = null, lite = false, calm = false, fit = () => {} } = {}) {
    if (flight) return;
    const full = Boolean(next);
    const turn = () => {
        wanted = full;
        try { localStorage.setItem(KEY, full ? '1' : '0'); } catch { /* private mode */ }
        document.body.classList.toggle('is-map-full', full);
        fit();
    };
    if (full === isMapFull()) return;
    flight = { stop() { this.stopped = true; this.end?.(); } };
    const mine = flight;
    try {
        // Settled before anything is measured, so the flight never lands in the wrong place.
        await takeScreen(full, mine);
        if (mine.stopped) return;
        if (root?.isConnected) await flyMap({ root, full, lite, calm, turn, flight: mine });
        else turn();
    } finally {
        if (flight === mine) flight = null;
    }
}

// Holding Esc leaves the browser's full screen without a key the page can see: it shows up here.
document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement || !tookScreen) return;
    tookScreen = false;
    navigator.keyboard?.unlock?.();
    if (isMapFull() && !flight) document.dispatchEvent(new CustomEvent('gcq:map-screen-left'));
});
