// templates/loadingLand.js — what both loading screens (templates/loading.js on computers,
// templates/loadingPhone.js on phones) stand in: Home's own painted valley, drawn exactly where
// Home draws it.
//
// The view opens a little nearer to the castle and draws back slowly. At the hand-over it comes to
// rest on Home's frame, so the loading screen fades and the very same valley is still there.
//
// While an update is taken it never moves at all: it opens on Home's frame, is left there for the new version
// (index.html#gcq-held-scene) and stands there until Home is back.
import { heavensHtml } from '../ui/heavens.js';
import { homeLandFrame } from '../ui/homeArrival.js';
import { VALLEY_NEAR, dressStoryScene, storyGladeHtml, storyLandHtml, storySkyHtml, storyView } from '../ui/storyScene.js';

const DRIFT_MS = 11000;
let view = null; // the running camera move
let resting = false; // an update: the view already stands where Home shows the village

const still = () => {
    try { return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
};

/** Sky, valley and the paper it sleeps in until Lumi wakes. `sky` goes between the sky and the land. */
export function loadingLandHTML(sky = '') {
    return `
        <div class="loading-land story-full" aria-hidden="true">
            ${storySkyHtml(heavensHtml())}${sky}
            <div class="loading-land__view">${storyLandHtml()}${storyGladeHtml()}</div>
        </div>
        <div class="loading-paper" aria-hidden="true"></div>`;
}

/** Gives the valley its pictures and sets the view near the castle, drawing back. */
export function startLoadingLand(screen) {
    const el = screen?.querySelector('.loading-land__view');
    if (!el) return;
    dressStoryScene(screen);
    el.querySelectorAll('img').forEach((img) => {
        const show = () => img.classList.add('is-in');
        if (img.complete && img.naturalWidth) show();
        else img.addEventListener('load', show, { once: true });
    });
    view?.cancel();
    view = null;
    // The place the old version left it in, when this page was opened by an update.
    const held = document.querySelector('#gcq-held-scene .loading-land__view');
    resting = Boolean(held);
    el.style.transform = held?.style.transform || '';
    if (resting || still() || typeof el.animate !== 'function') return;
    const near = VALLEY_NEAR[storyView()];
    view = el.animate(
        [{ transform: `scale(${near})` }, { transform: `scale(${1 + (near - 1) * 0.45})` }],
        { duration: DRIFT_MS, easing: 'cubic-bezier(.3, .3, .4, 1)', fill: 'both' }
    );
}

/** An update: the view stands exactly over Home's village, and its place is written on it for the next page. */
export function restLoadingLand(screen) {
    const el = screen?.querySelector('.loading-land__view');
    if (!el) return;
    view?.cancel();
    view = null;
    resting = true;
    el.style.transform = homeLandFrame(el, el.querySelector('.story-land')) || '';
}

/** Brings the view to rest within `ms` on the very place where Home shows the village (ui/homeArrival.js). */
export function settleLoadingLand(screen, ms) {
    const el = screen?.querySelector('.loading-land__view');
    if (!el || !(view || resting) || still()) return;
    const now = getComputedStyle(el).transform;
    const last = view;
    const home = homeLandFrame(el, el.querySelector('.story-land'));
    if (resting && !home) return; // back to another page: there is no village to meet
    view = el.animate([{ transform: now }, { transform: home || 'matrix(1, 0, 0, 1, 0, 0)' }], { duration: Math.max(1, ms), easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'both' });
    last?.cancel();
}
