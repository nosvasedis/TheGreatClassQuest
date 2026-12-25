// templates/loadingLand.js — what both loading screens (templates/loading.js on computers,
// templates/loadingPhone.js on phones) stand in: Home's own painted valley, drawn exactly where
// Home draws it, and the garland of lanterns that lights up as the app gets ready.
//
// The view opens a little nearer to the castle and draws back slowly. At the hand-over it comes to
// rest on Home's frame, so the loading screen fades and the very same valley is still there.
import { homeLandFrame } from '../ui/homeArrival.js';
import { VALLEY_NEAR, dressStoryScene, storyGladeHtml, storyLandHtml, storySkyHtml, storyView } from '../ui/storyScene.js';

const DRIFT_MS = 11000;
let view = null; // the running camera move

const still = () => {
    try { return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
};

/** Sky, valley and the paper it sleeps in until Lumi wakes. `sky` goes between the sky and the land. */
export function loadingLandHTML(sky = '') {
    return `
        <div class="loading-land story-full" aria-hidden="true">
            ${storySkyHtml()}${sky}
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
    if (still() || typeof el.animate !== 'function') return;
    const near = VALLEY_NEAR[storyView()];
    view = el.animate(
        [{ transform: `scale(${near})` }, { transform: `scale(${1 + (near - 1) * 0.45})` }],
        { duration: DRIFT_MS, easing: 'cubic-bezier(.3, .3, .4, 1)', fill: 'both' }
    );
}

/** Brings the view to rest within `ms` on the very place where Home shows the village (nearer when a class is open). */
export function settleLoadingLand(screen, ms) {
    const el = screen?.querySelector('.loading-land__view');
    if (!el || !view) return;
    const now = getComputedStyle(el).transform;
    const last = view;
    view = el.animate([{ transform: now }, { transform: homeLandFrame(el, el.querySelector('.story-land')) || 'matrix(1, 0, 0, 1, 0, 0)' }], { duration: Math.max(1, ms), easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'both' });
    last.cancel();
}

// ── The garland ─────────────────────────────────────────────────────

const LANTERN = `
    <svg class="loading-path__dim" viewBox="0 0 44 62" focusable="false"><use href="#lgl-lamp"/><path d="M12 22H32L29.500 46H14.500Z" fill="url(#lgl-glass)"/><path d="M14.500 23H19L18.500 45H16.600Z" fill="#fff" opacity=".5"/></svg>
    <svg class="loading-path__lit" viewBox="0 0 44 62" focusable="false"><circle cx="22" cy="34" r="30" fill="url(#lgl-glow)"/><use href="#lgl-lamp"/><path d="M12 22H32L29.500 46H14.500Z" fill="url(#lgl-fire)"/><path d="M22 27Q28.500 35 22 43Q15.500 35 22 27Z" fill="#fff7d8"/><path d="M22 32Q25.500 37 22 42Q18.500 37 22 32Z" fill="#ff9d2e"/></svg>`;

const DEFS = `
    <svg class="loading-defs" width="0" height="0" focusable="false"><defs>
        <linearGradient id="lgl-gilt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e9b34c"/><stop offset="1" stop-color="#9a6420"/></linearGradient>
        <linearGradient id="lgl-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f8ff" stop-opacity=".92"/><stop offset="1" stop-color="#8fa6c4" stop-opacity=".88"/></linearGradient>
        <radialGradient id="lgl-fire" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#fff3b4"/><stop offset=".6" stop-color="#ffc94f"/><stop offset="1" stop-color="#f0962a"/></radialGradient>
        <radialGradient id="lgl-glow"><stop offset="0" stop-color="#ffe08a" stop-opacity=".95"/><stop offset=".5" stop-color="#ffc955" stop-opacity=".4"/><stop offset="1" stop-color="#ffc955" stop-opacity="0"/></radialGradient>
        <radialGradient id="lgl-bulb" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffef0"/><stop offset=".5" stop-color="#ffdc6e"/><stop offset="1" stop-color="#ef9d2c"/></radialGradient>
        <linearGradient id="lgl-cord" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b4"/><stop offset="1" stop-color="#b47a2a"/></linearGradient>
        <g id="lgl-lamp"><path d="M22 1V9" stroke="url(#lgl-gilt)" stroke-width="2.600"/><circle cx="22" cy="10" r="3.200" fill="none" stroke="url(#lgl-gilt)" stroke-width="1.800"/><path d="M8 22Q20 17 22 12Q24 17 36 22Z" fill="url(#lgl-gilt)"/><path d="M11 21.500H33L30 47H14Z" fill="none" stroke="url(#lgl-gilt)" stroke-width="2"/><path d="M12.500 46H31.500L29.500 51H14.500Z" fill="url(#lgl-gilt)"/><circle cx="22" cy="54" r="2.400" fill="url(#lgl-gilt)"/></g>
    </defs></svg>`.replace(/(\.\d*?)0+(?=\D)/g, '$1');

// Small lights along the cord: between the first and second lantern, then on to the third.
const BULBS = [[[82, 27], [118, 30], [156, 25]], [[264, 25], [302, 30], [338, 27]]];
const bulb = ([x, y], i) => `<g style="--n:${i}"><circle cx="${x}" cy="${y}" r="12" fill="url(#lgl-glow)"/><circle cx="${x}" cy="${y}" r="4.200" fill="url(#lgl-bulb)"/></g>`;
const dark = ([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#d9d2c2" stroke="#a88a5a" stroke-width=".8"/>`;

/** Three lanterns on a gilt cord. Real readiness lights them (.is-on), never a timer. */
export function loadingGarlandHTML(labels) {
    const lantern = (label) => `<span class="loading-path__star">${LANTERN}</span>`;
    return `
        <div class="loading-path" aria-hidden="true">${DEFS}
            <svg class="loading-path__cord" viewBox="0 0 420 44" focusable="false">
                <path d="M4 6Q24 18 44 16Q118 40 210 14Q302 40 376 16Q396 18 416 6" fill="none" stroke="#6f4614" stroke-opacity=".35" stroke-width="4" transform="translate(0 2)"/>
                <path d="M4 6Q24 18 44 16Q118 40 210 14Q302 40 376 16Q396 18 416 6" fill="none" stroke="url(#lgl-cord)" stroke-width="3"/>
                ${BULBS.flat().map(dark).join('')}
                ${BULBS.map((set) => `<g class="loading-path__line">${set.map(bulb).join('')}</g>`).join('')}
            </svg>
            ${labels.map(lantern).join('')}
            <div class="loading-path__labels">${labels.map((label) => `<span>${label}</span>`).join('')}</div>
        </div>`;
}

/** Lights lantern `i` (0–2) and the small lights that lead to it. */
export function lightLantern(screen, i, on = true) {
    screen?.querySelectorAll('.loading-path__star')[i]?.classList.toggle('is-on', on);
    screen?.querySelectorAll('.loading-path__labels span')[i]?.classList.toggle('is-on', on);
    if (i > 0) screen?.querySelectorAll('.loading-path__line')[i - 1]?.classList.toggle('is-on', on);
}
