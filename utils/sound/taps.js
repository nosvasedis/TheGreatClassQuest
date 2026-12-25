// One listener that gives every press in the app its sound, the instant it happens.
//
// It hears the click before the app does, so the sound starts even when the press sets off heavy work.
// Screens with their own music (OWN_SOUND) are left alone: only what they ask for plays there. When the
// app also asks for a 'click' for a press that already sounded, playClick() lets it pass in silence.

import { TAP_STEPS, soundForPress, wordsOf } from './cues.mjs';
import { playEverydaySound, prepareEverydaySounds, wakeSound } from './engine.js';

/** Places whose sounds were made for them. */
export const OWN_SOUND = [
    '#award-stars-tab', '#teacher-boon-modal', '#bestow-boon-modal', '[data-own-sound]',
    '#bottom-nav-bar', '#header-class-selector-btn', '#header-class-selector-panel', '#starfall-modal', '#celebration-bonus-modal', '.qs-backdrop', '#sorting-quiz-modal',
    '#fortunes-wheel-modal', '#ceremony-screen', '#grand-guild-ceremony-screen', '#hero-campfire-scene', '#anthem-video',
    '.qdr-stage', '.rr-host', '.rc-host', '.hd', '.dt-stage', '.qr-sd', '.fam-hab-overlay', '.pt-stage', '.ps-frame', '.ssc', '.tq-stage', '.gcq-update-ready-button'
].join(',');

const CONTROL = 'button, a[href], summary, select, label, input, [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="option"], [role^="menuitem"]';
const SILENT_INPUT = /^(?!checkbox$|radio$|button$|submit$|reset$|file$|color$)/;
const TUNE_REST_MS = 4000;
const SAME_PRESS_MS = 700;

let installed = false;
let tuneStep = 0;
let lastPressAt = -Infinity;
let lastTapAt = -Infinity;

/** The next note of the tapping tune. After a pause it begins again. */
function nextTap() {
    const now = performance.now();
    if (now - lastTapAt > TUNE_REST_MS) tuneStep = 0;
    lastTapAt = now;
    const name = `tap_${tuneStep}`;
    tuneStep = (tuneStep + 1) % TAP_STEPS;
    return name;
}

const placeOf = (el) => {
    const row = el.closest('[role="tablist"]') || el.parentElement;
    const tabs = row ? [...row.querySelectorAll(el.matches('.m-dock-btn') ? '.m-dock-btn' : '[role="tab"]')] : [];
    return Math.max(0, tabs.indexOf(el));
};

/** What this press is, read from the element itself. Null: nothing here can be pressed. */
function describe(target) {
    let el = target.closest(CONTROL);
    if (!el) {
        // Cards and pictures that act as buttons show the pointing hand.
        return getComputedStyle(target).cursor === 'pointer' ? { words: [] } : null;
    }
    if (el.matches('label')) {
        if (!el.control || el.control.disabled) return null;
        el = el.control;
        // The label's press will switch it; the box itself has not moved yet.
        if (el.type === 'checkbox') return { on: !el.checked };
    }
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
    if (el.tagName === 'INPUT' && SILENT_INPUT.test(el.type)) return null;
    if (el.type === 'checkbox') return { on: el.checked };
    const role = el.matches('.m-dock-btn') ? 'tab' : el.getAttribute('role') || '';
    const flag = el.getAttribute('aria-pressed') ?? (role === 'switch' || role === 'checkbox' ? el.getAttribute('aria-checked') : null);
    return {
        role,
        type: el.getAttribute('type') || '',
        words: wordsOf(el.id, el.getAttribute('class'), (el.getAttribute('aria-label') || '').split(' ')[0]),
        on: flag === 'true' ? false : flag === 'false' ? true : undefined,
        expanded: el.tagName === 'SUMMARY' ? String(Boolean(el.parentElement?.open)) : el.getAttribute('aria-expanded') || '',
        popup: el.tagName === 'SELECT' || el.hasAttribute('aria-haspopup'),
        index: role === 'tab' ? placeOf(el) : 0
    };
}

function onClick(event) {
    // Presses made by code (event.isTrusted false) belong to a press that already sounded.
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    wakeSound();
    // A label passes its press on to its box: one press, one sound.
    if (performance.now() - lastPressAt < 30) return;
    if (event.target.closest(OWN_SOUND)) { lastPressAt = -Infinity; return; }
    const press = describe(event.target);
    if (!press) return;
    lastPressAt = performance.now();
    const name = soundForPress(press);
    playEverydaySound(name === 'tap' ? nextTap() : name);
}

function onChange(event) {
    if (!event.isTrusted || event.target?.tagName !== 'SELECT' || event.target.closest(OWN_SOUND)) return;
    lastPressAt = performance.now();
    playEverydaySound('pick');
}

/** The app's own playSound('click'): silent when the press it answers has already sounded. */
export function playClick() {
    if (performance.now() - lastPressAt < SAME_PRESS_MS) return;
    playEverydaySound(nextTap());
}

/** Start listening. Called once, as early as possible; the sounds themselves are made when the page rests. */
export function installTapSounds() {
    if (installed || typeof window === 'undefined') return;
    installed = true;
    const early = { capture: true, passive: true };
    window.addEventListener('click', onClick, early);
    window.addEventListener('change', onChange, early);
    window.addEventListener('pointerdown', wakeSound, early);
    window.addEventListener('keydown', wakeSound, early);
    // The mouse moves before it presses: enough warning to have sleeping speakers running again.
    let movedAt = 0;
    window.addEventListener('pointermove', (event) => {
        if (event.timeStamp - movedAt < 1000) return;
        movedAt = event.timeStamp;
        wakeSound();
    }, early);
    const prepare = () => prepareEverydaySounds();
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(prepare, { timeout: 2500 });
    else setTimeout(prepare, 1200);
}
