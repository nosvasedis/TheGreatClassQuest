// ui/modals/milestoneShell.js
// The window that the Realm Overview and the Crystal Portal share (#milestone-details-modal):
// which of the two is showing, Escape, where the keyboard focus goes and comes back to,
// and a clean-up for each when it leaves. One place, so neither can leave anything behind.

import '../../styles/milestone_window.css';
import { showAnimatedModal, hideModal } from './base.js';

const MODAL_ID = 'milestone-details-modal';
let opener = null;
let leave = null;
let watcher = null;

const modalEl = () => document.getElementById(MODAL_ID);

function runLeave() {
    const fn = leave;
    leave = null;
    fn?.();
}

/** Nothing else lies over the window (the Portal Guardian or a dialog keeps its own Escape). */
function isTopmost(modal) {
    const panel = modal.querySelector('.milestone-details-panel')?.getBoundingClientRect();
    if (!panel?.width) return false;
    const hit = document.elementFromPoint(panel.left + panel.width / 2, panel.top + Math.min(panel.height / 2, window.innerHeight / 2));
    return Boolean(hit && modal.contains(hit));
}

function onKeydown(event) {
    const modal = modalEl();
    if (!modal || modal.classList.contains('hidden') || !isTopmost(modal)) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        hideModal(MODAL_ID);
        return;
    }
    if (event.key !== 'Tab') return;
    const stops = [...modal.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), a[href], [tabindex="0"]')].filter((el) => el.offsetParent !== null);
    if (!stops.length) return;
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement === edge || !modal.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
    }
}

function onClosed(modal) {
    document.removeEventListener('keydown', onKeydown, true);
    watcher?.disconnect();
    watcher = null;
    runLeave();
    modal.removeAttribute('aria-labelledby');
    const back = opener;
    opener = null;
    if (back?.isConnected) back.focus({ preventScroll: true });
}

/**
 * Turns the shared window to `mode` ('zone-overview' | 'portal') and returns its parts, or null.
 * Call `reveal()` once the content is drawn. `onLeave` runs when it closes or turns to the other.
 */
export function openMilestoneShell(mode, { onLeave = null } = {}) {
    const modal = modalEl();
    const content = document.getElementById('milestone-modal-content');
    if (!modal || !content) return null;
    const title = document.getElementById('milestone-modal-title');
    const alreadyOpen = !modal.classList.contains('hidden');

    runLeave();
    leave = onLeave;
    modal.dataset.modalMode = mode;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    if (title) {
        title.innerHTML = '';
        title.className = 'hidden';
    }
    const closeBtn = document.getElementById('milestone-modal-close-btn');
    closeBtn?.setAttribute('aria-label', 'Close');
    content.className = '';
    content.scrollTop = 0;

    return {
        modal,
        content,
        alreadyOpen,
        reveal() {
            if (alreadyOpen) {
                // Realm ↔ Portal in the same window: the new page settles in, the window stays.
                content.classList.add('is-turning');
            } else {
                opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
                showAnimatedModal(MODAL_ID);
                document.addEventListener('keydown', onKeydown, true);
                watcher = new MutationObserver(() => { if (modal.classList.contains('hidden')) onClosed(modal); });
                watcher.observe(modal, { attributes: true, attributeFilter: ['class'] });
            }
            closeBtn?.focus({ preventScroll: true });
        }
    };
}
