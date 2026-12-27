import { HEADER_ICON_UPDATE } from './headerIcons.mjs';
import { playUpdateSound } from './updateSounds.js';

// Update ready badge: a gift a falling star brings to the header (styles/update_badge.css).
// One badge in every shell's header (teacher, School Office, and their phone
// headers): each [data-gcq-update-mount] gets its own copy. A shell injected after
// the badge appeared asks for it with the gcq:update-mounts event.
//
// Save-safe: if star or attendance saves are still in flight when the teacher taps
// Update, the badge shows "Saving…" and waits before the gift opens. What happens
// then (the valley, the new worker, the one reload) is ui/appUpdate.js; if a save or account change
// interrupts it, the gift becomes available again without a forced reload.
const UPDATE_PRESS_MS = 620; // the star has shot out of the gift: the valley opens from there
const PEEK_EVERY_MS = 14000;
const PEEK_MS = 1300;
const SAVE_WAIT_POLL_MS = 120;
const SAVE_WAIT_MAX_MS = 15000;
const SPARK_COLOURS = ['#fcd34d', '#f472b6', '#a78bfa', '#2dd4bf', '#fbbf24', '#fb7185', '#60a5fa', '#fde047'];
const COVERED_CHECK_MS = 400;
let updateBadge = null;

function savesInFlight() {
    return Number(typeof window !== 'undefined' ? window.__GCQ_SAVES_IN_FLIGHT__ : 0) || 0;
}

const isStill = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function updateBadgeHTML() {
    const sparks = SPARK_COLOURS.map((colour, i) =>
        `<span class="gcq-ur-spark" style="--a:${45 * i + 22}deg;--d:${i % 2 ? 2 : 2.7};--c:${colour}"></span>`).join('');
    return '<span class="gcq-ur-glass" aria-hidden="true"></span><span class="gcq-ur-glow" aria-hidden="true"></span>'
        + `<span class="gcq-ur-burst" aria-hidden="true"><span class="gcq-ur-ring"></span>${sparks}</span>`
        + `<span class="gcq-ur-gem" aria-hidden="true">${HEADER_ICON_UPDATE}</span>`
        + '<span class="gcq-ur-comet" aria-hidden="true"></span>'
        + '<span class="gcq-update-ready-label">'
            + '<span class="gcq-ur-word gcq-ur-word--idle">Update ready</span>'
            + '<span class="gcq-ur-word gcq-ur-word--saving">Saving…</span>'
            + '<span class="gcq-ur-word gcq-ur-word--going">Updating…</span>'
        + '</span>';
}

/** True while nobody could see the gift arrive: another tab, the loading screen, or a full-window view. */
function isHeaderAway() {
    const loading = document.getElementById('loading-screen');
    return document.hidden
        || document.body.classList.contains('projector-mode')
        || document.body.classList.contains('is-map-full')
        || Boolean(loading && !loading.classList.contains('hidden') && !loading.classList.contains('loading-revealing'));
}

/** The star inside looks out now and then; nothing moves in between. */
function peek() {
    if (!updateBadge || updateBadge.pressed) return;
    if (!isStill() && !isHeaderAway()) {
        const buttons = [...document.querySelectorAll('.gcq-update-ready-button:not(.is-arriving)')].filter((b) => b.getClientRects().length);
        buttons.forEach((b) => b.classList.add('is-peeking'));
        window.setTimeout(() => buttons.forEach((b) => b.classList.remove('is-peeking')), PEEK_MS);
    }
    window.setTimeout(peek, PEEK_EVERY_MS);
}

function setAllState(stateClass, ariaLabel) {
    document.querySelectorAll('.gcq-update-ready-button').forEach((button) => {
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.classList.remove('is-arriving', 'is-peeking', 'is-saving', 'is-pressed');
        if (stateClass) button.classList.add(stateClass);
        button.setAttribute('aria-label', ariaLabel);
    });
}

/** The middle of the gift on screen: the valley opens from it. */
function giftPlace() {
    const gem = [...document.querySelectorAll('.gcq-update-ready-button .gcq-ur-gem')].find((el) => el.getClientRects().length);
    const box = gem?.getBoundingClientRect();
    return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: window.innerWidth - 40, y: 40 };
}

export function readyToRetry() {
    if (!updateBadge) return;
    updateBadge.pressed = false;
    document.querySelectorAll('.gcq-update-ready-button').forEach((button) => {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.classList.remove('is-saving', 'is-pressed');
        button.setAttribute('aria-label', 'Update paused. Finish editing or saving, then try again.');
        button.title = 'Update paused. Finish editing or saving, then try again.';
    });
}

function runUpdateReload(session) {
    const from = giftPlace();
    setAllState('is-pressed', 'Updating the app…');
    playUpdateSound('open');
    window.setTimeout(async () => {
        try {
            if (await updateBadge.onPress(from, session) !== true) readyToRetry();
        } catch { readyToRetry(); }
    }, isStill() ? 0 : UPDATE_PRESS_MS);
}

function pressUpdateBadge() {
    if (!updateBadge || updateBadge.pressed) return;
    updateBadge.pressed = true;
    const session = updateBadge.session?.();
    const deadline = Date.now() + SAVE_WAIT_MAX_MS;
    const proceed = () => {
        if (session !== updateBadge.session?.()) { readyToRetry(); return; }
        if (savesInFlight() <= 0) { runUpdateReload(session); return; }
        if (Date.now() >= deadline) { readyToRetry(); return; }
        window.setTimeout(proceed, SAVE_WAIT_POLL_MS);
    };
    if (savesInFlight() > 0) setAllState('is-saving', 'Finishing saves before updating…');
    proceed();
}

function mountUpdateBadges() {
    if (!updateBadge?.arrived) return;
    const mounts = document.querySelectorAll('[data-gcq-update-mount]');
    const targets = mounts.length ? Array.from(mounts) : [document.body];
    targets.forEach((mount) => {
        if (mount.querySelector(':scope > .gcq-update-ready-button')) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'gcq-update-ready-button font-title is-arriving';
        button.setAttribute('aria-label', 'Update ready. Refreshes safely after saving.');
        button.title = updateBadge.title;
        button.innerHTML = updateBadgeHTML();
        button.addEventListener('click', pressUpdateBadge);
        button.addEventListener('animationend', (event) => {
            if (event.animationName === 'gcqUpdateArrive') button.classList.remove('is-arriving');
        });
        if (mount === document.body) {
            // Defensive fallback for a future shell without a header mount.
            button.classList.add('gcq-update-ready-button--fallback');
        } else {
            mount.classList.remove('hidden');
            mount.classList.add('has-update');
            if (!isStill()) {
                mount.classList.add('is-entering');
                // Lift overflow-clipping entrance class once the tray has parted, before the star falls.
                window.setTimeout(() => mount.classList.remove('is-entering'), 400);
            }
            // Phones: the badge takes the Game Guide's seat (the guide is still in More).
            mount.closest('.m-header__actions')?.classList.add('m-header__actions--update');
        }
        mount.appendChild(button);
    });
}

/** The gift waits until its header is in view, so its arrival is never missed (or heard for nothing). */
function arriveWhenSeen() {
    if (isHeaderAway()) {
        window.setTimeout(arriveWhenSeen, COVERED_CHECK_MS);
        return;
    }
    updateBadge.arrived = true;
    mountUpdateBadges();
    const seen = [...document.querySelectorAll('.gcq-update-ready-button')].some((b) => b.getClientRects().length);
    if (seen && !isStill()) playUpdateSound('arrive');
    window.setTimeout(peek, PEEK_EVERY_MS);
}

/** Something could not open because it belongs to the version before: the gift hops, to say that it is the way on. */
export function nudgeUpdateBadge() {
    if (!updateBadge?.arrived || updateBadge.pressed) return;
    document.querySelectorAll('.gcq-update-ready-button:not(.is-arriving)').forEach((button) => {
        button.classList.add('is-nudging');
        button.addEventListener('animationend', (event) => { if (event.animationName === 'gcqUpdatePress') button.classList.remove('is-nudging'); });
    });
}

export function showUpdateBadge({ title, onPress, session }) {
    if (updateBadge) return;
    updateBadge = {
        title: title || 'A new version is ready — refreshes safely after saving.',
        onPress, session,
        pressed: false,
        arrived: false,
    };
    arriveWhenSeen();
}

if (typeof window !== 'undefined') window.addEventListener('gcq:update-mounts', mountUpdateBadges);
