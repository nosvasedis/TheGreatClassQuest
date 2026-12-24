import { HEADER_ICON_UPDATE } from './headerIcons.mjs';

// Update ready badge (styles/nav.css, phone orb in mobile/styles/chrome.css).
// One badge in every shell's header (teacher, School Office, and their phone
// headers): each [data-gcq-update-mount] gets its own copy. A shell injected after
// the badge appeared asks for it with the gcq:update-mounts event.
//
// Save-safe reload: if star or attendance saves are still in flight when the
// teacher taps Update, the badge shows "Saving…" and waits (up to 4s) before
// activating the new version. A 4s safety timer also reloads if controllerchange
// never fires so the button can never stall.
const UPDATE_PRESS_MS = 680;
const SAVE_WAIT_POLL_MS = 120;
const SAVE_WAIT_MAX_MS = 4000;
const RELOAD_FALLBACK_MS = 4000;
const UPDATE_SPARK_COUNT = 8;
let updateBadge = null;

function savesInFlight() {
    return Number(typeof window !== 'undefined' ? window.__GCQ_SAVES_IN_FLIGHT__ : 0) || 0;
}

function updateBadgeHTML() {
    const sparks = Array.from({ length: UPDATE_SPARK_COUNT }, (_, i) =>
        `<span class="gcq-ur-spark" style="--a:${Math.round((360 / UPDATE_SPARK_COUNT) * i + 22)}deg;--d:${i % 2 ? 1.7 : 2.25}"></span>`).join('');
    return '<span class="gcq-ur-halo" aria-hidden="true"></span>'
        + '<span class="gcq-ur-glass" aria-hidden="true"><span class="gcq-ur-glint"></span><span class="gcq-ur-flood"></span></span>'
        + '<span class="gcq-ur-ring" aria-hidden="true"></span>'
        + `<span class="gcq-ur-sparks" aria-hidden="true">${sparks}</span>`
        + `<span class="gcq-ur-gem" aria-hidden="true">${HEADER_ICON_UPDATE}</span>`
        + '<span class="gcq-update-ready-label">'
            + '<span class="gcq-ur-word gcq-ur-word--idle">Update ready</span>'
            + '<span class="gcq-ur-word gcq-ur-word--saving">Saving…</span>'
            + '<span class="gcq-ur-word gcq-ur-word--going">Updating…</span>'
        + '</span>'
        + '<span class="gcq-update-ready-sparkle" aria-hidden="true">✦</span>';
}

function setAllState(stateClass, ariaLabel) {
    document.querySelectorAll('.gcq-update-ready-button').forEach((button) => {
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.classList.remove('is-arriving', 'is-saving', 'is-pressed');
        if (stateClass) button.classList.add(stateClass);
        button.setAttribute('aria-label', ariaLabel);
    });
}

function runUpdateReload() {
    setAllState('is-pressed', 'Updating the app…');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Safety fallback: if the waiting worker doesn't trigger controllerchange, reload cleanly.
    window.setTimeout(() => {
        try { window.location.reload(); } catch (_) { /* ignore */ }
    }, (reduced ? 0 : UPDATE_PRESS_MS) + RELOAD_FALLBACK_MS);
    window.setTimeout(() => {
        try { updateBadge.onPress(); } catch (_) { window.location.reload(); }
    }, reduced ? 0 : UPDATE_PRESS_MS);
}

function waitForSavesThenUpdate(startedAt = Date.now()) {
    if (savesInFlight() <= 0 || Date.now() - startedAt >= SAVE_WAIT_MAX_MS) {
        runUpdateReload();
        return;
    }
    window.setTimeout(() => waitForSavesThenUpdate(startedAt), SAVE_WAIT_POLL_MS);
}

function pressUpdateBadge() {
    if (!updateBadge || updateBadge.pressed) return;
    updateBadge.pressed = true;
    if (savesInFlight() > 0) {
        setAllState('is-saving', 'Finishing saves before updating…');
        waitForSavesThenUpdate();
        return;
    }
    runUpdateReload();
}

function mountUpdateBadges() {
    if (!updateBadge) return;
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
            if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
                mount.classList.add('is-entering');
                // Lift overflow-clipping entrance class once the tray finishes parting so sparks & rings never clip.
                window.setTimeout(() => mount.classList.remove('is-entering'), 440);
            }
            // Phones: the badge takes the Game Guide's seat (the guide is still in More).
            mount.closest('.m-header__actions')?.classList.add('m-header__actions--update');
        }
        mount.appendChild(button);
    });
}

export function showUpdateBadge({ title, onPress }) {
    if (updateBadge) return;
    updateBadge = {
        title: title || 'A new version is ready — refreshes safely after saving.',
        onPress,
        pressed: false,
    };
    mountUpdateBadges();
}

if (typeof window !== 'undefined') window.addEventListener('gcq:update-mounts', mountUpdateBadges);
