// features/secretary/officeModal.js — one open/close motion for every modal in the Secretary Office.
// A file slides up out of the cabinet as the room dims, and tucks back in on close.
// Keep the timings in sync with the office-modal keyframes in styles/secretary_office.css.

const OPENING = 'office-modal-opening';
const CLOSING = 'office-modal-closing';
const OPEN_MS = 420;
const CLOSE_MS = 240;

export function isSecretaryOfficeActive() {
    const screen = document.getElementById('secretary-screen');
    return Boolean(screen && !screen.classList.contains('hidden'));
}

function prefersReducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function findPanel(modal) {
    return modal.querySelector('[data-office-panel]')
        || modal.querySelector('.pop-in')
        || modal.firstElementChild;
}

function clearTimers(modal) {
    clearTimeout(modal.__officeOpenTimer);
    clearTimeout(modal.__officeCloseTimer);
}

// A shared dialog can reopen as a teacher dialog while its Office exit is
// still animating. The old timer must never hide or refocus its replacement.
export function retireOfficeModal(modal) {
    clearTimers(modal);
    modal.classList.remove('office-modal', OPENING, CLOSING);
    findPanel(modal)?.classList.remove('office-modal__panel');
    modal.__officeOpener = null;
    if (modal.dataset.officeFlex) {
        modal.classList.remove('flex');
        delete modal.dataset.officeFlex;
    }
}

// Tab goes round inside the window, and on closing the keyboard is back where it was.
function keepFocusInside(event) {
    if (event.key !== 'Tab') return;
    const modal = event.currentTarget;
    const stops = [...modal.querySelectorAll('button, input, textarea, select, a[href], summary')]
        .filter((el) => !el.disabled && el.type !== 'hidden' && el.getClientRects().length);
    if (!stops.length) return;
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement !== edge && modal.contains(document.activeElement)) return;
    event.preventDefault();
    (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
}

function returnFocus(modal) {
    const opener = modal.__officeOpener;
    modal.__officeOpener = null;
    const here = document.activeElement;
    if (opener?.isConnected && (!here || here === document.body || modal.contains(here))) opener.focus({ preventScroll: true });
}

export function isOfficeModalOpen(modal) {
    return Boolean(modal && !modal.classList.contains('hidden') && !modal.classList.contains(CLOSING));
}

export function openOfficeModal(modal, { flex = false } = {}) {
    if (!modal) return;
    clearTimers(modal);
    if (!modal.contains(document.activeElement)) modal.__officeOpener = document.activeElement;
    // The newest window lies on top of the others.
    if (modal.classList.contains('so-veil') && modal.classList.contains('hidden') && modal.nextElementSibling && modal.parentElement === document.body) document.body.append(modal);
    if (modal.classList.contains('so-veil') && !modal.__officeFocusKept) {
        modal.__officeFocusKept = true;
        modal.addEventListener('keydown', keepFocusInside);
    }
    const panel = findPanel(modal);
    panel?.classList.add('office-modal__panel');
    panel?.classList.remove('modal-origin-start', 'is-modal-exiting', 'pop-out');
    modal.style.backgroundColor = '';
    modal.style.transition = '';
    modal.style.opacity = '';
    modal.classList.add('office-modal');
    modal.classList.remove(CLOSING, 'hidden');
    if (flex) {
        modal.classList.add('flex');
        modal.dataset.officeFlex = '1';
    }
    // The keyboard belongs to the window from the start, so Esc reaches it. A window that picks its own field wins.
    requestAnimationFrame(() => {
        if (!panel || !isOfficeModalOpen(modal) || modal.contains(document.activeElement)) return;
        if (!panel.hasAttribute('tabindex')) { panel.tabIndex = -1; panel.style.outline = 'none'; }
        panel.focus({ preventScroll: true });
    });
    if (prefersReducedMotion()) return;
    // CSS keyframes supply the first pose. Reading layout here just blocks
    // the frame on a busy Office; no layout flush is needed to start them.
    modal.classList.add(OPENING);
    modal.__officeOpenTimer = setTimeout(() => modal.classList.remove(OPENING), OPEN_MS);
}

export function closeOfficeModal(modal, { onClosed } = {}) {
    if (!modal || modal.classList.contains('hidden')) {
        onClosed?.();
        return;
    }
    clearTimers(modal);
    const finish = () => {
        returnFocus(modal);
        modal.classList.add('hidden');
        modal.classList.remove(OPENING, CLOSING);
        if (modal.dataset.officeFlex) {
            modal.classList.remove('flex');
            delete modal.dataset.officeFlex;
        }
        onClosed?.();
    };
    if (prefersReducedMotion()) {
        finish();
        return;
    }
    modal.classList.remove(OPENING);
    modal.classList.add('office-modal', CLOSING);
    modal.__officeCloseTimer = setTimeout(finish, CLOSE_MS);
}

// Desks and dialogs lock page scroll while open; release it once none is left.
export function releaseOfficeScrollLock() {
    const stillOpen = document.querySelector(
        '.placement-wizard:not(.hidden):not(.office-modal-closing), .office-dialog:not(.hidden):not(.office-modal-closing)'
    );
    if (!stillOpen) document.body.classList.remove('placement-wizard-open');
}
