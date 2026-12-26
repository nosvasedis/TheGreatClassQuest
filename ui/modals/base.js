// /ui/modals/base.js

// --- IMPORTS ---
import '../../styles/confirm_dialog.css';
import '../../styles/plan_window.css';
import { isSecretaryOfficeActive, openOfficeModal, closeOfficeModal, retireOfficeModal } from '../../features/secretary/officeModal.js';

// State and Constants
import * as state from '../../state.js';
import * as constants from '../../constants.js';
import { loadLeagueControlStyles } from '../leagueControlsStyles.js';

// Actions and Effects
import { playSound } from '../../audio.js';
import { isSpeaking, stopSpeech } from '../../features/tts.js';
import { popIn, popAway, endLeaving, isPoppingAway, pressOrigin, fadeVeil, noteClosing, justClosed } from '../windowMotion.js';
import { confirmLook } from '../confirmLook.mjs';

// Helper function to populate date dropdowns
export function populateDateDropdowns(monthSelectId, daySelectId, dateString) { // dateString is YYYY-MM-DD
    const monthSelect = document.getElementById(monthSelectId);
    const daySelect = document.getElementById(daySelectId);

    // Populate months
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    monthSelect.innerHTML = '<option value="">-- Month --</option>' + months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');

    // Populate days
    daySelect.innerHTML = '<option value="">-- Day --</option>' + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');

    // Set selected values if dateString exists
    if (dateString && dateString.includes('-')) {
        const parts = dateString.split('-');
        const month = parseInt(parts[1], 10);
        const day = parseInt(parts[2], 10);
        monthSelect.value = month;
        daySelect.value = day;
    }
}

// --- LOCAL STATE FOR MODALS ---
let currentlySelectedDayCell = null;
export function setCurrentlySelectedDayCell(cell) {
    currentlySelectedDayCell = cell;
}
export function getCurrentlySelectedDayCell() {
    return currentlySelectedDayCell;
}

// --- GENERIC MODAL FUNCTIONS ---

// Exit keyframes hideModal waits for (logo-picker-out = lighter exit for the emoji-heavy logo picker).
const MODAL_EXIT_ANIMATIONS = new Set(['modal-shell-pop-out', 'logo-picker-out']);

// A reopened window owns a fresh cycle. Retire the old frames, timers and
// listeners together, even if a child's animation finishes before the shell.
const motionCycles = new WeakMap();
function beginMotion(modal) {
    motionCycles.get(modal)?.abort();
    const cycle = new AbortController();
    motionCycles.set(modal, cycle);
    return cycle.signal;
}

function finishOnExit(panel, names, timeout, signal, finish) {
    const onEnd = (event) => {
        if (event.target === panel && names.has(event.animationName)) settle();
    };
    function settle() {
        clearTimeout(timer);
        panel?.removeEventListener('animationend', onEnd);
        signal.removeEventListener('abort', cancel);
        finish();
    }
    const timer = setTimeout(settle, timeout);
    const cancel = () => clearTimeout(timer);
    signal.addEventListener('abort', cancel, { once: true });
    panel?.addEventListener('animationend', onEnd, { signal });
}

// --- ESCAPE ---
// Esc presses the newest window's own X, so its clean-up runs and it folds away like any other close.
// A window that already answers Esc itself keeps doing so: this only steps in when nothing else did.
const openWindows = new Set();
const CLOSE_BUTTONS = '[data-close], .gcq-close, [aria-label^="Close"], [id$="close-btn"], [id$="close-x-btn"], [class*="__close"], [id$="cancel-btn"]';
const isUp = (modal) => modal.isConnected && !modal.classList.contains('hidden') && !isPoppingAway(modal) && !modal.querySelector('.is-modal-exiting');

export function newestWindow() {
    for (const modal of openWindows) if (!modal.isConnected || modal.classList.contains('hidden')) openWindows.delete(modal);
    return [...openWindows].at(-1) || null;
}

let escapeFor = null;
window.addEventListener('keydown', (event) => { if (event.key === 'Escape') escapeFor = newestWindow(); }, true);
window.addEventListener('keydown', (event) => {
    const modal = escapeFor;
    if (event.key !== 'Escape') return;
    escapeFor = null;
    if (!modal || event.defaultPrevented || event.repeat || justClosed() || !isUp(modal) || newestWindow() !== modal) return;
    // Something else lies over it (a scene, a menu, a page of its own): not this window's turn.
    const seen = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    if (!seen || !modal.contains(seen)) return;
    // Words typed but not saved: the first Esc only leaves the field.
    const field = event.target;
    if (field.matches?.('input:not([type="checkbox"], [type="radio"]), textarea') && field.value.trim() && field.value !== field.defaultValue) { field.blur(); return; }
    [...modal.querySelectorAll(CLOSE_BUTTONS)].find((button) => button.matches('button') && !button.disabled && button.getClientRects().length)?.click();
});

export function showAnimatedModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    openWindows.delete(modal);
    openWindows.add(modal);

    const signal = beginMotion(modal);
    endLeaving(modal);
    // Inside the Secretary Office every modal shares the office's own open/close motion.
    if (isSecretaryOfficeActive() && modalId !== 'fortunes-wheel-modal') {
        openOfficeModal(modal);
        return;
    }
    if (modal.classList.contains('office-modal')) retireOfficeModal(modal);

    const innerContent = modal.querySelector('.pop-in');
    innerContent?.classList.remove('is-modal-exiting', 'modal-origin-start', 'pop-out');
    modal.style.backgroundColor = '';
    modal.style.transition = '';
    modal.style.opacity = '';

    if (modalId === 'fortunes-wheel-modal' && innerContent) {
        innerContent.classList.remove('fw-card--exit', 'modal-origin-start', 'pop-out');
        innerContent.classList.remove('fw-card--enter');
        modal.querySelector('.fw-backdrop')?.classList.remove('fw-backdrop--exit');
        modal.classList.remove('hidden');
        innerContent.classList.add('fw-card--enter');
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            innerContent.classList.remove('fw-card--enter');
            return;
        }
        const onEnterEnd = (e) => {
            if (e.target !== innerContent || e.animationName !== 'fw-relic-open') return;
            innerContent.classList.remove('fw-card--enter');
            innerContent.removeEventListener('animationend', onEnterEnd);
        };
        innerContent.addEventListener('animationend', onEnterEnd, { signal });
        return;
    }

    const entering = modal.classList.contains('hidden');
    modal.classList.remove('hidden');
    if (!entering || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (innerContent) {
        fadeVeil(modal);
        const from = pressOrigin();
        innerContent.style.setProperty('--modal-from-x', `${from.x}px`);
        innerContent.style.setProperty('--modal-from-y', `${from.y}px`);
        innerContent.classList.add('modal-origin-start');
        // Give the start pose a paint, without a synchronous layout read.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!signal.aborted) innerContent.classList.remove('modal-origin-start');
        }));
    } else {
        popIn(modal);
    }
}


export function showModal(title, message, onConfirm, confirmText = 'Confirm', cancelText = 'Cancel', onCancel = null) {
    const modal = document.getElementById('confirmation-modal');
    const question = {};
    currentQuestion = question;
    // Keep the original opener when another question replaces this one.
    if (!modal.contains(document.activeElement)) confirmOpener = document.activeElement;
    document.getElementById('modal-title').innerText = title;
    document.getElementById('modal-message').innerHTML = message;
    const confirmBtn = document.getElementById('modal-confirm-btn');
    const cancelBtn = document.getElementById('modal-cancel-btn');
    const iconContainer = document.getElementById('modal-icon-container');
    confirmBtn.innerText = confirmText;
    cancelBtn.innerText = cancelText;

    // --- Tone: a story milestone glows gold, a delete / purge / reset warns in rose ---
    // Every call starts clean, so one dialog's look (or a typed confirmation's disabled
    // button) never carries over into the next.
    const { tone, icon } = confirmLook(title);
    const card = confirmBtn.closest('.gcq-confirm');
    if (card) {
        card.dataset.tone = tone;
        // Settings and the student album have their own wood and paper (styles/desk.css).
        const onDesk = /^(default|danger)$/.test(tone) && document.querySelector('#options-tab:not(.hidden), #manage-students-tab:not(.hidden), #hero-chronicle-modal:not(.hidden)');
        if (onDesk) card.dataset.look = 'desk'; else delete card.dataset.look;
    }
    if (iconContainer) {
        iconContainer.innerHTML = `<i class="fas ${icon}"></i>`;
        iconContainer.classList.toggle('hidden', !icon);
    }
    confirmBtn.className = 'gcq-confirm__btn gcq-confirm__btn--ok bubbly-button';
    confirmBtn.disabled = false;

    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    const newCancelBtn = cancelBtn.cloneNode(true);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
    
    // Retire this question before acting: a double press during the exit must
    // not apply an award twice, and a synchronous follow-up owns its own exit.
    const answer = (action) => {
        if (currentQuestion !== question) return;
        hideModal('confirmation-modal');
        playSound('click');
        action?.();
    };
    newConfirmBtn.addEventListener('click', () => answer(onConfirm));
    newCancelBtn.addEventListener('click', () => answer(onCancel));
    showAnimatedModal('confirmation-modal');
    // The card itself takes the keyboard, so a held Enter can never answer for the teacher.
    requestAnimationFrame(() => {
        if (currentQuestion === question && card && !card.contains(document.activeElement)) card.focus({ preventScroll: true });
    });
}

let confirmOpener = null;
let currentQuestion = null;

/** While the question is open: Escape is the safe answer, and Tab stays on the card. */
document.addEventListener('keydown', (event) => {
    const modal = document.getElementById('confirmation-modal');
    if (!modal || modal.classList.contains('hidden') || (event.key !== 'Escape' && event.key !== 'Tab')) return;
    const card = modal.querySelector('.gcq-confirm');
    if (!card || card.classList.contains('is-modal-exiting') || modal.classList.contains('office-modal-closing')) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        document.getElementById('modal-cancel-btn')?.click();
        return;
    }
    const stops = [...card.querySelectorAll('button, input, select, textarea, a[href]')].filter((el) => !el.disabled);
    if (!stops.length) return;
    const at = stops.indexOf(document.activeElement);
    const next = event.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length;
    event.preventDefault();
    stops[next].focus();
}, true);

/**
 * The same question as a promise, instead of the browser's own confirm box:
 *   if (!await askConfirm({ title: 'Delete this quiz?', message: '...', confirmText: 'Delete' })) return;
 * message is HTML: escape anything a person typed.
 */
export function askConfirm({ title, message, confirmText = 'Yes', cancelText = 'Cancel' }) {
    return new Promise((resolve) => {
        showModal(title, message, () => resolve(true), confirmText, cancelText, () => resolve(false));
    });
}

export function showTypedConfirmationModal({ title, message, expectedText, onConfirm, confirmText = 'Delete permanently' }) {
    const expected = String(expectedText || '');
    const escapeHtml = (value) => String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    const inputId = `typed-confirm-${Date.now()}`;
    showModal(
        title,
        `${message}
        <label for="${inputId}" class="gcq-confirm__ask">
            Type <code>${escapeHtml(expected)}</code> to continue
        </label>
        <input id="${inputId}" type="text" autocomplete="off" spellcheck="false"
            class="gcq-field gcq-confirm__typed">`,
        onConfirm,
        confirmText,
        'Cancel'
    );
    const input = document.getElementById(inputId);
    const confirmButton = document.getElementById('modal-confirm-btn');
    if (!input || !confirmButton) return;
    confirmButton.disabled = true;
    input.addEventListener('input', () => {
        const matches = input.value === expected;
        confirmButton.disabled = !matches;
    });
    const question = currentQuestion;
    requestAnimationFrame(() => {
        if (currentQuestion === question && input.isConnected) input.focus({ preventScroll: true });
    });
}

export function hideModal(modalId) {
    if (modalId === 'league-picker-modal') {
        leagueSheet?.closeLeagueSheet();
        return;
    }
    if (modalId === 'storybook-viewer-modal') {
        const btn = document.getElementById('storybook-viewer-play-btn');
        if (isSpeaking()) {
            stopSpeech();
        }
        if (btn) btn.innerHTML = `<i class="fas fa-play-circle mr-2"></i> Narrate Story`;
        state.set('currentStorybookAudio', null);
    }

    const modal = document.getElementById(modalId);
    if (!modal || modal.classList.contains('hidden')) return;
    noteClosing();
    if (modalId === 'confirmation-modal') {
        currentQuestion = null;
        if (modal.contains(document.activeElement) && confirmOpener?.isConnected) confirmOpener.focus?.({ preventScroll: true });
        confirmOpener = null;
    }

    if (modalId === 'logo-picker-modal') clearTimeout(logoPickerRevealTimer);
    const innerContent = modal.querySelector('.pop-in');
    // Already on its way out (Esc and X together): let that one finish.
    if (isPoppingAway(modal) || innerContent?.classList.contains('is-modal-exiting')) return;

    const signal = beginMotion(modal);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (modalId === 'fortunes-wheel-modal') {
        const backdrop = modal.querySelector('.fw-backdrop');
        backdrop?.classList.add('fw-backdrop--exit');
        if (innerContent) {
            innerContent.classList.remove('fw-card--enter', 'modal-origin-start');
            innerContent.classList.add('fw-card--exit');
        }

        const finishFwClose = () => {
            modal.classList.add('hidden');
            modal.style.backgroundColor = '';
            modal.style.transition = '';
            modal.style.opacity = '';
            innerContent?.classList.remove('fw-card--exit', 'modal-origin-start');
            backdrop?.classList.remove('fw-backdrop--exit');
        };

        if (reducedMotion || !innerContent) finishFwClose();
        else finishOnExit(innerContent, new Set(['fw-relic-close']), 520, signal, finishFwClose);

        if (currentlySelectedDayCell) {
            currentlySelectedDayCell.classList.remove('day-selected');
            currentlySelectedDayCell = null;
        }
        return;
    }

    const releaseBackdrop = () => {
        if (modalId === 'logo-picker-modal') resumeLogoPickerBackdrop();
    };

    if (modal.classList.contains('office-modal')) {
        closeOfficeModal(modal, { onClosed: releaseBackdrop });
        if (currentlySelectedDayCell) {
            currentlySelectedDayCell.classList.remove('day-selected');
            currentlySelectedDayCell = null;
        }
        return;
    }

    const finishClose = () => {
        modal.classList.add('hidden');
        releaseBackdrop();
        modal.style.backgroundColor = '';
        modal.style.transition = '';
        modal.style.opacity = '';
        innerContent?.classList.remove('is-modal-exiting', 'modal-origin-start');
    };
    if (reducedMotion || innerContent?.classList.contains('modal-origin-start')) {
        finishClose();
    } else if (innerContent) {
        innerContent.classList.add('is-modal-exiting');
        // The veil goes with the card. An animation, because a sheet's own `animation: … both` beats inline styles.
        const veil = modal.animate({ opacity: 0 }, { duration: 260, easing: 'ease-in', fill: 'forwards' });
        signal.addEventListener('abort', () => veil.cancel(), { once: true });
        finishOnExit(innerContent, MODAL_EXIT_ANIMATIONS, 380, signal, () => { finishClose(); veil.cancel(); });
    } else {
        popAway(modal, { then: () => { if (!signal.aborted) finishClose(); } });
    }

    if (currentlySelectedDayCell) {
        currentlySelectedDayCell.classList.remove('day-selected');
        currentlySelectedDayCell = null;
    }
}


// --- PICKER MODALS ---

// The Quest League picker comes out of the race header and goes back into it (leagueSheet.js).
let leagueSheet = null;
export async function showLeaguePicker() {
    const [sheet] = await Promise.all([import('./leagueSheet.js'), loadLeagueControlStyles()]);
    leagueSheet = sheet;
    sheet.openLeagueSheet();
}

export function showLogoPicker(target) {
    logoPickerTarget = target || 'create';
    logoPickerCategory = 'all';
    logoPickerQuery = '';
    wireLogoPickerControls();
    ensureLogoPickerCatalog();

    const search = document.getElementById('logo-picker-search');
    if (search) search.value = '';

    syncLogoPickerSelection();
    applyLogoPickerFilter();
    freezeLogoPickerBackdrop();
    showAnimatedModal('logo-picker-modal');
    const picker = document.getElementById('logo-picker-modal');
    const cycle = motionCycles.get(picker);
    requestAnimationFrame(() => {
        if (cycle && !cycle.signal.aborted) search?.focus({ preventScroll: true });
    });
    // Scrolling to the current emblem forces a full layout; wait until the entrance has finished.
    clearTimeout(logoPickerRevealTimer);
    logoPickerRevealTimer = setTimeout(() => {
        const selected = logoPickerSelectedButton;
        if (selected && !selected.hidden && selected.closest('[data-group]') !== logoPickerGroupEntries[0]?.group) {
            selected.scrollIntoView({ block: 'center' });
        }
    }, 220);
}

/** Build the (hidden) emblem grid ahead of time so the first open only has to paint it. */
export function prewarmLogoPicker() {
    if (logoPickerCatalogMounted) return;
    const run = () => ensureLogoPickerCatalog();
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 0);
}

let logoPickerFrozenAnimations = [];

/**
 * Pause the app's looping animations (nav clouds, header stars, fairy flight...) while the
 * emblem case covers them. Left running, they repaint and re-blur the whole screen under
 * the case on every frame, which is what made opening and scrolling it stutter.
 * Uses the Web Animations API so nothing else has to restyle.
 */
function freezeLogoPickerBackdrop() {
    if (logoPickerFrozenAnimations.length || typeof document.getAnimations !== 'function') return;
    const modal = document.getElementById('logo-picker-modal');
    const toasts = document.getElementById('toast-container');
    logoPickerFrozenAnimations = document.getAnimations().filter((animation) => {
        if (animation.playState !== 'running') return false;
        if (animation.effect?.getTiming?.().iterations !== Infinity) return false;
        const target = animation.effect?.target;
        return !!target && !modal?.contains(target) && !toasts?.contains(target);
    });
    for (const animation of logoPickerFrozenAnimations) animation.pause();
}

function resumeLogoPickerBackdrop() {
    const frozen = logoPickerFrozenAnimations;
    logoPickerFrozenAnimations = [];
    for (const animation of frozen) {
        if (animation.playState === 'paused') animation.play();
    }
}

let logoPickerWired = false;
let logoPickerCatalogMounted = false;
let logoPickerTarget = 'create';
let logoPickerCategory = 'all';
let logoPickerQuery = '';
let logoPickerFilterRaf = 0;
let logoPickerRevealTimer = 0;
let logoPickerButtons = [];
let logoPickerButtonByLogo = new Map();
let logoPickerSelectedButton = null;
let logoPickerAppliedFilterKey = null;
let logoPickerGroupEntries = [];
let classIconMod = null;
let classIconLoad = null;

function renderClassIcon(icon) {
    return classIconMod ? classIconMod.classIconHtml(icon) : escapeLogoPickerText(icon);
}

function ensureClassIconsLoaded() {
    if (classIconMod) return Promise.resolve(classIconMod);
    if (!classIconLoad) {
        classIconLoad = import('../classIcons/index.mjs').then((mod) => {
            classIconMod = mod;
            if (logoPickerCatalogMounted) {
                for (const button of logoPickerButtons) {
                    button.innerHTML = mod.classIconHtml(button.dataset.logo);
                }
                const chips = document.getElementById('logo-picker-categories');
                if (chips) {
                    for (const chip of chips.querySelectorAll('[data-logo-icon]')) {
                        chip.innerHTML = mod.classIconHtml(chip.dataset.logoIcon);
                    }
                }
                const list = document.getElementById('logo-picker-list');
                if (list) {
                    for (const iconEl of list.querySelectorAll('.logo-picker-group__title > [data-logo-icon]')) {
                        iconEl.innerHTML = mod.classIconHtml(iconEl.dataset.logoIcon);
                    }
                }
                const preview = document.getElementById('logo-picker-preview');
                if (preview) preview.innerHTML = mod.classIconHtml(getLogoPickerCurrentLogo());
            }
            return mod;
        }).catch((error) => {
            console.warn('Class icons could not be loaded:', error);
            classIconLoad = null;
            return null;
        });
    }
    return classIconLoad;
}

function wireLogoPickerControls() {
    if (logoPickerWired) return;
    const modal = document.getElementById('logo-picker-modal');
    if (!modal) return;
    logoPickerWired = true;

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            hideModal('logo-picker-modal');
            return;
        }
        const chip = event.target.closest('[data-logo-category]');
        if (chip) {
            logoPickerCategory = chip.dataset.logoCategory || 'all';
            syncLogoPickerChips();
            applyLogoPickerFilter();
            return;
        }
        const button = event.target.closest('.logo-select-btn');
        if (!button) return;
        playSound('click');
        applyLogoPickerChoice(button.dataset.logo);
        hideModal('logo-picker-modal');
    });

    document.getElementById('logo-picker-search')?.addEventListener('input', (event) => {
        logoPickerQuery = event.target.value || '';
        if (logoPickerFilterRaf) cancelAnimationFrame(logoPickerFilterRaf);
        logoPickerFilterRaf = requestAnimationFrame(() => {
            logoPickerFilterRaf = 0;
            applyLogoPickerFilter();
        });
    });

    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') hideModal('logo-picker-modal');
    });
}

function applyLogoPickerChoice(logo) {
    if (!logo) return;
    const html = renderClassIcon(logo);
    if (logoPickerTarget === 'edit') {
        const input = document.getElementById('edit-class-logo');
        const button = document.getElementById('edit-logo-picker-btn');
        if (input) input.value = logo;
        if (button) button.innerHTML = html;
        return;
    }
    if (logoPickerTarget === 'setup') {
        const input = document.getElementById('setup-class-logo');
        const preview = document.getElementById('setup-class-logo-preview');
        if (input) input.value = logo;
        if (preview) preview.innerHTML = html;
        return;
    }
    if (logoPickerTarget === 'secretary') {
        const input = document.getElementById('class-desk-logo');
        const button = document.getElementById('class-desk-logo-btn');
        if (input) input.value = logo;
        if (button) button.innerHTML = html;
        document.dispatchEvent(new CustomEvent('class-desk-logo-picked', { detail: { logo } }));
        return;
    }
    const input = document.getElementById('class-logo');
    const button = document.getElementById('logo-picker-btn');
    if (input) input.value = logo;
    if (button) button.innerHTML = html;
}

function getLogoPickerCurrentLogo() {
    if (logoPickerTarget === 'edit') return document.getElementById('edit-class-logo')?.value || '📚';
    if (logoPickerTarget === 'setup') return document.getElementById('setup-class-logo')?.value || '📚';
    if (logoPickerTarget === 'secretary') return document.getElementById('class-desk-logo')?.value || '📚';
    return document.getElementById('class-logo')?.value || '📚';
}

function escapeLogoPickerText(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function ensureLogoPickerCatalog() {
    const list = document.getElementById('logo-picker-list');
    const chips = document.getElementById('logo-picker-categories');
    if (!list || !chips) return;
    if (logoPickerCatalogMounted && logoPickerButtons.length) {
        ensureClassIconsLoaded();
        return;
    }

    chips.innerHTML = [
        { id: 'all', label: 'All', icon: '✨' },
        ...constants.classLogoCategories.map((category) => ({
            id: category.id,
            label: category.label,
            icon: category.icon
        }))
    ].map((chip) => (
        `<button type="button" class="logo-picker-chip dk-pick" data-logo-category="${chip.id}" aria-pressed="false"><span data-logo-icon="${escapeLogoPickerText(chip.icon)}" aria-hidden="true">${renderClassIcon(chip.icon)}</span><span>${escapeLogoPickerText(chip.label)}</span></button>`
    )).join('');

    list.innerHTML = constants.classLogoCategories.map((category) => {
        const buttons = category.items.map((item) => {
            const label = escapeLogoPickerText(item.name);
            const search = [item.emoji, item.name, category.id, category.label, ...item.keywords]
                .join(' ')
                .toLowerCase();
            return `<button type="button" class="logo-select-btn" data-logo="${item.emoji}" data-search="${escapeLogoPickerText(search)}" title="${label}" aria-label="${label}" aria-pressed="false">${renderClassIcon(item.emoji)}</button>`;
        }).join('');
        return `<section class="logo-picker-group" data-group="${category.id}">
            <h3 class="logo-picker-group__title"><span data-logo-icon="${escapeLogoPickerText(category.icon)}" aria-hidden="true">${renderClassIcon(category.icon)}</span>${escapeLogoPickerText(category.label)}</h3>
            <div class="logo-picker-grid">${buttons}</div>
        </section>`;
    }).join('');

    logoPickerButtons = list.querySelectorAll('.logo-select-btn');
    logoPickerButtonByLogo = new Map();
    for (const button of logoPickerButtons) {
        if (!logoPickerButtonByLogo.has(button.dataset.logo)) logoPickerButtonByLogo.set(button.dataset.logo, button);
    }
    logoPickerSelectedButton = null;
    logoPickerAppliedFilterKey = null;
    logoPickerGroupEntries = [];
    for (const group of list.querySelectorAll('.logo-picker-group')) {
        logoPickerGroupEntries.push({
            group,
            buttons: group.querySelectorAll('.logo-select-btn')
        });
    }
    logoPickerCatalogMounted = true;
    ensureClassIconsLoaded();
}

function syncLogoPickerChips() {
    const chips = document.getElementById('logo-picker-categories');
    if (!chips) return;
    for (const chip of chips.children) {
        const isActive = chip.dataset.logoCategory === logoPickerCategory;
        chip.classList.toggle('is-active', isActive);
        chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
}

function syncLogoPickerSelection() {
    const selectedLogo = getLogoPickerCurrentLogo();
    const preview = document.getElementById('logo-picker-preview');
    if (preview) preview.innerHTML = renderClassIcon(selectedLogo);

    // Only the previous and the new selection change; touching all ~400 tiles invalidates their style.
    const next = logoPickerButtonByLogo.get(selectedLogo) || null;
    if (next === logoPickerSelectedButton) return;
    if (logoPickerSelectedButton) {
        logoPickerSelectedButton.classList.remove('is-selected');
        logoPickerSelectedButton.setAttribute('aria-pressed', 'false');
    }
    if (next) {
        next.classList.add('is-selected');
        next.setAttribute('aria-pressed', 'true');
    }
    logoPickerSelectedButton = next;
}

function applyLogoPickerFilter() {
    const list = document.getElementById('logo-picker-list');
    const empty = document.getElementById('logo-picker-empty');
    if (!list) return;

    const query = String(logoPickerQuery || '').trim().toLowerCase();
    const filterKey = `${logoPickerCategory}\u0000${query}`;
    if (filterKey === logoPickerAppliedFilterKey) {
        // Nothing to re-filter (e.g. reopening on "All"): skip ~400 DOM writes.
        list.scrollTop = 0;
        syncLogoPickerChips();
        return;
    }
    logoPickerAppliedFilterKey = filterKey;
    let visibleCount = 0;

    for (const { group, buttons } of logoPickerGroupEntries) {
        const categoryMatch = logoPickerCategory === 'all' || group.dataset.group === logoPickerCategory;
        let groupVisible = 0;
        for (const button of buttons) {
            const matches = categoryMatch && (!query || (button.dataset.search || '').includes(query));
            if (button.hidden === matches) button.hidden = !matches;
            if (matches) groupVisible += 1;
        }
        const groupHidden = groupVisible === 0;
        if (group.hidden !== groupHidden) group.hidden = groupHidden;
        visibleCount += groupVisible;
    }

    const isEmpty = visibleCount === 0;
    list.classList.toggle('hidden', isEmpty);
    empty?.classList.toggle('hidden', !isEmpty);
    if (!isEmpty) list.scrollTop = 0;
    syncLogoPickerChips();
}
