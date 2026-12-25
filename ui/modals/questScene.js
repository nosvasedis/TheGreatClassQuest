// ui/modals/questScene.js
// The full-screen scene a class's big moment is told in: the Portal story (portalStory.js) and the
// Road story (realmStory.js). This is their one life: a scene grows out of the arrival card that
// opened it, keeps the stage to itself while it is on, can be skipped, watched again or closed, and
// its buttons lead on through a passage (features/questWays.js), so there is never a cut.
// The scene itself is a "telling": what play(host, { grown }) returns.
//   { frame, ready, begin(), skip(), stop(), ended(), measure(), anchor }
// `ready` resolves when its pictures hang; `anchor` is the selector of the thing that the card's
// picture and the scene both show. Styles: styles/portal_story.css (.ps-*), shared by both.
import '../../styles/portal_story.css';
import { MOMENT_ICONS } from '../../features/questArt/momentIcons.mjs';
import { growInto, passThrough } from '../../features/questPassage.js';
import { takeStage } from '../awardStage.mjs';

const LEAVE_MS = 520;
let active = null;

const still = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// ── Pieces both stories use ──
export const wayButton = (act, icon, label, main = false) => `<button type="button" class="ps-btn${main ? ' ps-btn--main' : ''}" data-ps="${act}">${MOMENT_ICONS[icon]}<span>${label}</span></button>`;
export const storyCard = (cls, icon, small, big, text = '') => `<li class="ps-card${cls ? ` ${cls}` : ''}">${icon}<span class="ps-card__copy"><small>${small}</small><b>${big}</b>${text ? `<em>${text}</em>` : ''}</span></li>`;
export const signBadge = (name) => `<span class="ps-card__icon">${MOMENT_ICONS[name]}</span>`;
export const endHtml = ({ left, right, ways }) => `
        <div class="ps-end" data-ps-end inert>
            <ul class="ps-cards ps-cards--l">${left.join('')}</ul>
            <ul class="ps-cards ps-cards--r">${right.join('')}</ul>
            <div class="ps-ways">${ways}</div>
        </div>`;
export const chromeHtml = () => `
            <button type="button" class="ps-skip" data-ps="skip">Skip${MOMENT_ICONS.skip}</button>
            <button type="button" class="ps-close" data-ps="close" aria-label="Close">${MOMENT_ICONS.close}</button>
            <span class="ps-curtain" aria-hidden="true"></span>`;

/** The line of story: the old one leaves before the new one comes, so two never share the strip. */
export function storyTeller(line, later) {
    return (text) => {
        if (!text) return;
        const pause = line.textContent ? 260 : 0;
        line.classList.remove('is-in');
        later(() => { line.textContent = text; line.classList.add('is-in'); }, pause);
    };
}

// ── The life of a scene ──
/** Lets go of the keys, the stage and the music. The picture is still there. */
function release(own) {
    if (active === own) active = null;
    own.gone = true;
    own.telling.stop();
    document.removeEventListener('keydown', own.onKey, true);
    window.removeEventListener('resize', own.onResize);
    own.host.inert = true;
    own.leaveStage();
}

function close(own = active) {
    if (!own || own.gone) return;
    release(own);
    own.host.classList.add('is-leaving');
    setTimeout(() => own.host.remove(), still() ? 0 : LEAVE_MS);
    try { own.lastFocus?.focus?.({ preventScroll: true }); } catch (_) { /* gone */ }
}

/**
 * A button that leads on. `way(leave)` closes the scene itself: `leave()` once it is out of sight,
 * or `leave({ soft: true })` to let it melt away over what has risen beneath it. A way that
 * resolves to false went nowhere, and the scene stays.
 */
function goOn(own, way) {
    if (own.leaving) return;
    own.leaving = true;
    const leave = ({ soft = false } = {}) => {
        if (!own.gone) release(own);
        if (!soft) { own.host.remove(); return; }
        own.host.classList.add('is-leaving');
        setTimeout(() => own.host.remove(), still() ? 0 : LEAVE_MS);
    };
    Promise.resolve().then(() => way(leave)).then((went) => {
        if (went === false) own.leaving = false;
        else if (!own.gone) leave();
    }, (error) => {
        console.warn('The next place did not open:', error);
        close(own);
    });
}

/**
 * Opens a scene.
 * @param {object} o
 * @param {(host: HTMLElement, opts: {grown: boolean}) => object} o.play
 * @param {Record<string, (leave: () => void) => any>} [o.ways] - what each data-ps button leads to
 * @param {HTMLElement|null} [o.card] - the arrival card whose picture grows into the scene
 * @returns {Promise<void>} once the scene covers everything (the card can be taken away)
 */
export async function openQuestScene({ play, ways = {}, card = null }) {
    if (active) close();
    const lastFocus = card ? null : document.activeElement;
    const grown = Boolean(card) && !still();
    const host = document.createElement('div');
    host.className = `ps-host${grown ? ' is-grown' : ''}`;
    if (grown) host.style.opacity = '0';
    document.body.appendChild(host);
    const own = { host, lastFocus, telling: play(host, { grown }), leaveStage: takeStage(180000), gone: false, leaving: false };
    active = own;
    own.onKey = (event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (!own.leaving) close(own); return; }
        if (event.key !== 'Tab') return;
        // Tab stays inside the scene.
        const stops = [...host.querySelectorAll('button')].filter((el) => !el.closest('[inert]') && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
        if (!stops.length) return;
        const at = stops.indexOf(document.activeElement);
        event.preventDefault();
        stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length].focus({ preventScroll: true });
    };
    let resizeFrame = 0;
    own.onResize = () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => { if (!own.gone) own.telling.measure(); });
    };
    document.addEventListener('keydown', own.onKey, true);
    window.addEventListener('resize', own.onResize);
    host.addEventListener('click', (event) => {
        if (own.gone || own.leaving) return;
        const action = event.target.closest('[data-ps]')?.dataset.ps;
        if (!action) return;
        if (action === 'close') close(own);
        else if (action === 'skip') own.telling.skip();
        else if (action === 'replay') again(own, play);
        else if (ways[action]) goOn(own, ways[action]);
    });
    host.querySelector('.ps-skip')?.focus({ preventScroll: true });

    const { telling } = own;
    await telling.ready;
    if (own.gone) return;
    if (grown) {
        const find = (root) => root.querySelector(telling.anchor);
        await growInto({ view: card.querySelector('.mo-view'), from: find(card), host, to: find(telling.frame) });
    }
    if (!own.gone && own.telling === telling) telling.begin();
}

/** Watch again: the scene goes behind the clouds for a moment and starts from its first picture. */
function again(own, play) {
    own.leaving = true;
    const start = async () => {
        if (own.gone) return;
        own.telling.stop();
        own.host.classList.remove('is-grown');
        own.telling = play(own.host, { grown: true });
        own.host.querySelector('.ps-skip')?.focus({ preventScroll: true });
        await own.telling.ready;
    };
    passThrough({ arrive: start }).finally(() => { own.leaving = false; if (!own.gone) own.telling.begin(); });
}

export const closeQuestScene = () => close();
