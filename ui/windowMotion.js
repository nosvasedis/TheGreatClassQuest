// ui/windowMotion.js — how every window, card and small menu in the app opens and closes.
// It grows out of the button that was pressed and folds back into it. Two ways to use it:
//   windows from the templates   showAnimatedModal / hideModal (ui/modals/base.js) do it by themselves
//   anything built on the spot   popIn(el) after it is on the page, popAway(el) instead of el.remove()
// The Web Animations here win over a sheet's own `animation: … both`, which would hold a window fully
// visible until it blinks out. Only transform and opacity move, so a slow laptop keeps up.
import { modalOrigin } from './motionCore.mjs';

const OPEN_EASE = 'cubic-bezier(0.2, 1.08, 0.32, 1)';
const CLOSE_EASE = 'cubic-bezier(0.5, 0, 0.75, 0.4)';
export const OPEN_MS = 440;
export const CLOSE_MS = 250;

let lastPress = null;
if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
        lastPress = { x: e.clientX, y: e.clientY, at: performance.now() };
    }, { capture: true, passive: true });
    // Enter or Space on a button: the window comes out of that button too.
    document.addEventListener('click', (e) => {
        if (e.detail !== 0 || !e.isTrusted) return;
        const box = e.target.closest?.('button, a, [role="button"], summary')?.getBoundingClientRect();
        if (box?.width) lastPress = { x: box.left + box.width / 2, y: box.top + box.height / 2, at: performance.now() };
    }, { capture: true, passive: true });
}

/** From the middle of the screen to the last press, in px (a short lift when nothing was pressed). */
export function pressOrigin() {
    return modalOrigin(lastPress, { width: window.innerWidth, height: window.innerHeight }, performance.now());
}

export function stillWindows() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

let closedAt = -Infinity;
/** Every way of closing says so here, so one Esc never closes two windows (ui/modals/base.js). */
export function noteClosing() { closedAt = performance.now(); }
export const justClosed = () => performance.now() - closedAt < 60;

/** A veil's own fade: it always comes and goes softly, whatever its sheet does. */
export function fadeVeil(veil) {
    if (!stillWindows()) veil.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
}

const origins = new WeakMap();
const leaving = new WeakMap();
const farPose = ({ x, y }, scale, rest) => `${rest === 'none' ? '' : rest} translate(${x}px, ${y}px) scale(${scale})`;

/** Where the card rests: some are held in the middle by a transform of their own. Its sheet's opening gives way. */
function restingPlace(sheet) {
    (sheet.getAnimations?.() || []).forEach((move) => {
        if (move.animationName && Number.isFinite(move.effect?.getComputedTiming().endTime)) move.finish();
    });
    return getComputedStyle(sheet).transform || 'none';
}

/** The card inside a veil. A small menu or a card without a veil is its own card. */
function cardOf(el) {
    if (/dialog/.test(el.getAttribute('role') || '') && getComputedStyle(el).position !== 'fixed') return el;
    return el.querySelector('.pop-in, [role="dialog"], [role="alertdialog"]') || el;
}

/**
 * Opens something that was just put on the page (or lost its `hidden`).
 * @param {HTMLElement} el  The veil with its card, or a card / menu by itself.
 * @param {{card?: HTMLElement, near?: boolean}} [options]  near: a small menu beside its button, which only
 *   needs a short step instead of the whole way from the press.
 */
export function popIn(el, { card = null, near = false } = {}) {
    if (!el?.animate) return;
    endLeaving(el);
    if (stillWindows()) return;
    const sheet = card || cardOf(el);
    const from = near ? { x: 0, y: -10 } : pressOrigin();
    const rest = restingPlace(sheet);
    origins.set(el, { from, sheet, near, rest });
    if (sheet !== el) fadeVeil(el);
    sheet.animate([{ transform: farPose(from, near ? 0.9 : 0.3, rest) }, { transform: rest }], { duration: near ? 260 : OPEN_MS, easing: OPEN_EASE });
    sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
}

/** Takes back a fold that is still running, so the window can be used again. */
export function endLeaving(el) {
    const run = leaving.get(el);
    if (!run) return;
    leaving.delete(el);
    clearTimeout(run.timer);
    run.moves.forEach((move) => move.cancel());
    el.style.pointerEvents = run.pointerEvents;
}

/** True while popAway is still folding this window. */
export const isPoppingAway = (el) => leaving.has(el);

/**
 * Closes it: folds back to where it came from, then takes it off the page (or runs `then`, for one that stays).
 * A second call while it folds does nothing. Opening it again with popIn stops the fold.
 * @param {HTMLElement} el
 * @param {{then?: () => void, card?: HTMLElement}} [options]
 */
export function popAway(el, { then = () => el.remove(), card = null } = {}) {
    if (!el || leaving.has(el)) return;
    noteClosing();
    if (!el.isConnected || !el.animate || stillWindows()) { then(); return; }
    const known = origins.get(el);
    const sheet = card || (known?.sheet?.isConnected ? known.sheet : cardOf(el));
    const to = known?.from || { x: 0, y: 18 };
    const rest = known?.rest || getComputedStyle(sheet).transform || 'none';
    const options = { duration: known?.near ? 170 : CLOSE_MS, easing: CLOSE_EASE, fill: 'forwards' };
    const moves = [sheet.animate({ transform: farPose(to, known?.near || !known ? 0.92 : 0.35, rest), opacity: 0 }, options)];
    if (sheet !== el) moves.push(el.animate({ opacity: 0 }, options));
    const run = { moves, pointerEvents: el.style.pointerEvents, timer: 0 };
    el.style.pointerEvents = 'none';
    leaving.set(el, run);
    // A timer, not the animation's own end: a hidden tab or a removed parent must never leave it on the page.
    run.timer = setTimeout(() => {
        if (leaving.get(el) !== run) return;
        then();
        endLeaving(el);
    }, options.duration);
}
