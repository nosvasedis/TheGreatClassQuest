// /ui/modals/base.js

// --- IMPORTS ---
import '../../styles/confirm_dialog.css';
import '../../styles/plan_window.css';
import { isSecretaryOfficeActive, openOfficeModal, closeOfficeModal } from '../../features/secretary/officeModal.js';

// State and Constants
import * as state from '../../state.js';
import * as constants from '../../constants.js';
import { leaguePickerFollowHtml, renderLeaguePickerHtml } from './leaguePickerView.mjs';
import { loadLeagueControlStyles } from '../leagueControlsStyles.js';

// Actions and Effects
import { playSound } from '../../audio.js';
import { isSpeaking, stopSpeech } from '../../features/tts.js';
import { modalOrigin } from '../motionCore.mjs';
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

// The last press anywhere, so the next window can lean in from that side.
let lastPress = null;
document.addEventListener('pointerdown', (e) => {
    lastPress = { x: e.clientX, y: e.clientY, at: performance.now() };
}, { capture: true, passive: true });

export function showAnimatedModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    // Inside the Secretary Office every modal shares the office's own open/close motion.
    if (isSecretaryOfficeActive() && modalId !== 'fortunes-wheel-modal') {
        openOfficeModal(modal);
        return;
    }
    modal.classList.remove('office-modal');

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
        void modal.offsetWidth;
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
        innerContent.addEventListener('animationend', onEnterEnd);
        return;
    }

    modal.classList.remove('hidden');
    if (innerContent) {
        const from = modalOrigin(lastPress, { width: window.innerWidth, height: window.innerHeight }, performance.now());
        innerContent.style.setProperty('--modal-from-x', `${from.x}px`);
        innerContent.style.setProperty('--modal-from-y', `${from.y}px`);
        innerContent.classList.add('modal-origin-start');
        innerContent.classList.remove('pop-out');
    }

    requestAnimationFrame(() => {
        if (innerContent) {
            innerContent.classList.remove('modal-origin-start');
        }
    });
}


export function showModal(title, message, onConfirm, confirmText = 'Confirm', cancelText = 'Cancel', onCancel = null) {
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
        const onDesk = /^(default|danger)$/.test(tone) && document.querySelector('#options-tab:not(.hidden), #manage-students-tab:not(.hidden)');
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
    
    newConfirmBtn.addEventListener('click', () => {
        playSound('click');
        if (onConfirm) onConfirm();
        hideModal('confirmation-modal');
    });
    newCancelBtn.addEventListener('click', () => {
        playSound('click');
        if (onCancel) onCancel();
        hideModal('confirmation-modal');
    });
    confirmOpener = document.activeElement;
    showAnimatedModal('confirmation-modal');
    // The card itself takes the keyboard, so a held Enter can never answer for the teacher.
    requestAnimationFrame(() => {
        if (card && !card.contains(document.activeElement)) card.focus({ preventScroll: true });
    });
}

let confirmOpener = null;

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
    requestAnimationFrame(() => input.focus());
}

export function hideModal(modalId) {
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
    if (modalId === 'confirmation-modal') {
        if (modal.contains(document.activeElement) && confirmOpener?.isConnected) confirmOpener.focus?.({ preventScroll: true });
        confirmOpener = null;
    }

    const innerContent = modal.querySelector('.pop-in');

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

        let fwClosed = false;
        const settleFw = () => {
            if (fwClosed) return;
            fwClosed = true;
            finishFwClose();
        };

        const fwFallbackMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 240 : 520;
        const fwFallback = setTimeout(settleFw, fwFallbackMs);
        if (innerContent) {
            innerContent.addEventListener('animationend', (e) => {
                if (e.target === innerContent && e.animationName === 'fw-relic-close') {
                    clearTimeout(fwFallback);
                    settleFw();
                }
            }, { once: true });
        } else {
            clearTimeout(fwFallback);
            settleFw();
        }

        if (currentlySelectedDayCell) {
            currentlySelectedDayCell.classList.remove('day-selected');
            currentlySelectedDayCell = null;
        }
        return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

    if (innerContent) {
        if (reducedMotion) {
            modal.classList.add('hidden');
            releaseBackdrop();
            innerContent.classList.remove('is-modal-exiting', 'modal-origin-start');
        } else {
            innerContent.classList.add('is-modal-exiting');
            modal.style.transition = 'background-color 0.24s ease';
            requestAnimationFrame(() => {
                modal.style.backgroundColor = 'rgba(0, 0, 0, 0)';
            });

            let settled = false;
            const finishClose = () => {
                if (settled) return;
                settled = true;
                modal.classList.add('hidden');
                releaseBackdrop();
                modal.style.backgroundColor = '';
                modal.style.transition = '';
                modal.style.opacity = '';
                innerContent.classList.remove('is-modal-exiting', 'modal-origin-start');
            };

            const fallbackMs = 380;
            const fallback = setTimeout(finishClose, fallbackMs);
            innerContent.addEventListener('animationend', (e) => {
                if (e.target !== innerContent || !MODAL_EXIT_ANIMATIONS.has(e.animationName)) return;
                clearTimeout(fallback);
                finishClose();
            }, { once: true });
        }
    } else {
        modal.style.transition = 'opacity 0.25s ease';
        modal.style.opacity = '0';

        setTimeout(() => {
            modal.classList.add('hidden');
            modal.style.backgroundColor = '';
            modal.style.transition = '';
            modal.style.opacity = '';
        }, 250);
    }

    if (currentlySelectedDayCell) {
        currentlySelectedDayCell.classList.remove('day-selected');
        currentlySelectedDayCell = null;
    }
}


// --- PICKER MODALS ---

export async function showLeaguePicker(options = {}) {
    await loadLeagueControlStyles();
    const scope = options.scope ?? 'leaderboard';
    const list = document.getElementById('league-picker-list');
    if (!list) return;

    // `is-selecting` is a short-lived click lock for the selection animation.
    // The list element itself survives modal closes, so always clear that lock
    // before rebuilding its buttons for a new picker session.
    list.classList.remove('is-selecting');

    const currentLeague = scope === 'leaderboard'
        ? state.getLeaderboardEffectiveLeague()
        : state.get('globalSelectedLeague');
    const classCounts = new Map();
    (state.get('allSchoolClasses') || []).forEach((c) => {
        if (c?.questLevel) classCounts.set(c.questLevel, (classCounts.get(c.questLevel) || 0) + 1);
    });
    const myCounts = new Map();
    (state.get('allTeachersClasses') || []).forEach((c) => {
        if (c?.questLevel) myCounts.set(c.questLevel, (myCounts.get(c.questLevel) || 0) + 1);
    });

    const classId = state.get('globalSelectedClassId');
    const activeClass = classId
        ? ((state.get('allSchoolClasses') || []).find((c) => c.id === classId)
            || (state.get('allTeachersClasses') || []).find((c) => c.id === classId))
        : null;
    const followHtml = scope === 'leaderboard'
        ? leaguePickerFollowHtml({ activeClass, peeking: Boolean(state.get('leaderboardLeagueOverride')), currentLeague })
        : '';
    list.innerHTML = renderLeaguePickerHtml({
        definitions: constants.QUEST_LEAGUE_DEFINITIONS,
        currentLeague,
        classCounts,
        myCounts,
        followHtml
    });
    // Sound: bubbly-button global handler already plays click; avoid doubling.
    list.querySelector('.league-match-active-btn')?.addEventListener('click', () => {
        state.setLeaderboardLeagueOverride(null);
        hideModal('league-picker-modal');
    });
    list.querySelectorAll('.league-select-btn').forEach(btn => btn.addEventListener('click', () => {
        if (list.classList.contains('is-selecting')) return;
        list.classList.add('is-selecting');
        btn.classList.add('is-selected');
        window.setTimeout(() => {
            try {
                if (scope === 'leaderboard') {
                    state.setLeaderboardLeagueOverride(btn.dataset.league);
                } else {
                    state.setGlobalSelectedLeague(btn.dataset.league, true);
                }
            } finally {
                hideModal('league-picker-modal');
            }
        }, 360);
    }));
    showAnimatedModal('league-picker-modal');
    if (!list.dataset.escBound) {
        list.dataset.escBound = 'true';
        document.addEventListener('keydown', (event) => {
            const modal = document.getElementById('league-picker-modal');
            if (event.key === 'Escape' && modal && !modal.classList.contains('hidden')) hideModal('league-picker-modal');
        });
    }
    list.scrollTop = 0;
    // Land keyboard focus on the league being shown, so arrows/Tab start there.
    window.requestAnimationFrame(() => {
        list.querySelector('.league-select-btn.is-current')?.focus({ preventScroll: true });
    });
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
    requestAnimationFrame(() => search?.focus({ preventScroll: true }));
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
