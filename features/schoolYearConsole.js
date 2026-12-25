import * as state from '../state.js';
import { db, doc, setDoc, serverTimestamp } from '../firebase.js';
import { showToast } from '../ui/effects.js';
import { askConfirm } from '../ui/modals/base.js';
import {
    previewYearRollover,
    closeSchoolYear,
    openSchoolYear,
    archiveCarriedYearGold
} from '../utils/adminRuntime.js';
import { openPlacementWizard, refreshPlacementWizardIfOpen } from './placementWizard.js';
import { openClassWizard, refreshClassWizardIfOpen } from './classWizard.js';
import { openStudentWizard, refreshStudentWizardIfOpen } from './studentWizard.js';
import { renderRegistryRollCall } from './secretary/registry.js';
import { glyph, officeObject, pageHead, windowShell } from './secretary/parts.js';
import { openOfficeModal, closeOfficeModal } from './secretary/officeModal.js';
import {
    buildRolloverConfirmationText,
    closeDateToPickerValue,
    formatCloseDateLabel,
    formatSchoolYearLabel,
    getSchoolYearStartMonthDate,
    getScheduledActiveClasses,
    hasSchoolYearBegun,
    isCloseDateReached,
    isSchoolYearAwaitingOpen,
    normalizeCloseDateInput,
    normalizeSchoolYearState,
    PUBLIC_DATA_PATH
} from '../utils/schoolYear.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toIsoDateInputValue(date) {
    if (!date || Number.isNaN(date.getTime())) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// Enrolling, seating and classes live in Admin → Students & Classes; the year view
// only shows the roll call and points there.
function renderYearSetupLaunchers() {
    return renderRegistryRollCall();
}

function friendlyCountLabel(value) {
    return String(value || '')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/^./, (letter) => letter.toUpperCase());
}

function setBusyState(button, isBusy, busyLabel) {
    if (!button) return;
    if (!button.dataset.idleHtml) {
        button.dataset.idleHtml = button.innerHTML;
    }
    button.disabled = isBusy;
    button.innerHTML = isBusy
        ? `<i class="fas fa-spinner fa-spin" aria-hidden="true"></i>${escapeHtml(busyLabel)}`
        : button.dataset.idleHtml;
}

function getSchoolYearSummary() {
    const schoolYearState = normalizeSchoolYearState(state.get('schoolYearState') || {});
    return { schoolYearState };
}

function getActiveYearStartsAt(schoolYearState) {
    const years = state.get('allSchoolYears') || [];
    const definition = years.find((year) => year.id === schoolYearState.activeYearKey);
    return definition?.startsAt || null;
}

function renderPreviewResult(result) {
    if (!result) return '';
    const warnings = result.warnings || [];
    const blockers = result.blockers || [];
    const checklist = result.checklist || [];
    const notes = (items, tone) => items.map((item) => `
        <li class="so-ready__note so-ready__note--${tone}">${glyph('alert')}<span><strong>${escapeHtml(item.label)}</strong>${escapeHtml(item.message || item.fix || '')}</span></li>`).join('');
    return `
        <div class="so-ready__verdict${result.safeToClose ? ' is-ready' : ''}">
            ${officeObject(result.safeToClose ? 'tick' : 'hourglass')}
            <span><strong>${result.safeToClose ? 'Ready to finish' : 'A few things need attention'}</strong>
            <small>${escapeHtml(formatSchoolYearLabel(result.closingYearKey))} ${glyph('arrow')} ${escapeHtml(formatSchoolYearLabel(result.nextYearKey))}</small></span>
        </div>
        ${blockers.length || warnings.length ? `<ul class="so-ready__notes">${notes(blockers, 'stop')}${notes(warnings, 'look')}</ul>` : ''}
        ${checklist.length ? `
            <ul class="so-ready__list">
                ${checklist.map((item) => `<li${item.status === 'needs_attention' ? ' class="is-open"' : ''}>${glyph(item.status === 'needs_attention' ? 'alert' : 'check')}<span>${escapeHtml(item.label)}</span><small>${escapeHtml(friendlyCountLabel(item.status))}</small></li>`).join('')}
            </ul>` : ''}
        ${result.counts ? `
            <h4 class="so-h3">What will be put away</h4>
            <div class="so-ready__counts">
                ${Object.entries(result.counts).map(([key, value]) => `<span><strong>${Number(value || 0)}</strong>${escapeHtml(friendlyCountLabel(key))}</span>`).join('')}
            </div>` : ''}
    `;
}

function ensurePreviewModal() {
    let modal = document.getElementById('school-year-preview-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'school-year-preview-modal';
    modal.className = 'office-dialog so-veil hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'school-year-preview-title');
    modal.innerHTML = windowShell({ id: 'school-year-preview', closeAttr: 'id="school-year-preview-modal-close"', object: 'tick' });
    modal.querySelector('#school-year-preview-title').textContent = 'Readiness check';
    modal.querySelector('#school-year-preview-subtitle').textContent = 'What finishing the year will do. Nothing changes yet.';
    document.body.appendChild(modal);
    modal.addEventListener('click', (event) => {
        if (event.target === modal || event.target.closest('#school-year-preview-modal-close')) {
            closeOfficeModal(modal);
        }
    });
    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeOfficeModal(modal);
    });
    return modal;
}

function showPreviewModal(contentHtml) {
    const modal = ensurePreviewModal();
    const content = document.getElementById('school-year-preview-body');
    if (content) content.innerHTML = contentHtml;
    if (modal.classList.contains('hidden')) openOfficeModal(modal);
}

// ── The year as one road: opening day, today, last day ─────────────────────

// A tear-off calendar leaf: the saved day and month, or a blank page when nothing is set.
function renderCalendarLeaf(pickerValue, isSaved) {
    const match = isSaved ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(pickerValue || '')) : null;
    const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
    return `
        <span class="so-yearleaf${date ? '' : ' is-blank'}" aria-hidden="true">
            <b>${escapeHtml(date ? date.toLocaleDateString('en-GB', { month: 'short' }) : 'Date')}</b>
            <strong>${date ? date.getDate() : '?'}</strong>
        </span>`;
}

function renderDateCard({ title, lead, savedLabel, pickerValue, fieldLabel, inputId, buttonId }) {
    const isSaved = Boolean(savedLabel && savedLabel !== 'Not set yet');
    return `
        <section class="so-yearday">
            ${renderCalendarLeaf(pickerValue, isSaved)}
            <div class="so-yearday__copy">
                <h3>${escapeHtml(title)}</h3>
                <p class="so-yearday__saved${isSaved ? ' is-set' : ''}">${isSaved ? `${glyph('check')}Saved: ${escapeHtml(savedLabel)}` : 'Not set yet'}</p>
            </div>
            <label class="so-field"><span>${escapeHtml(fieldLabel)}</span>
                <span class="so-inline">
                    <input type="date" id="${inputId}" class="so-input" value="${escapeHtml(pickerValue)}">
                    <button type="button" id="${buttonId}" class="so-btn so-btn--blue">Save</button>
                </span>
            </label>
            <p class="so-hint">${lead}</p>
        </section>`;
}

const renderOpeningDayCard = ({ openingDayPickerValue, openingDaySavedLabel, openingDayExample }) => renderDateCard({
    title: 'Opening day',
    lead: `Days before it never count as class days (for example ${escapeHtml(openingDayExample)}).`,
    savedLabel: openingDaySavedLabel,
    pickerValue: openingDayPickerValue,
    fieldLabel: 'First day of lessons',
    inputId: 'school-year-opening-day-input',
    buttonId: 'school-year-save-opening-day-btn'
});

const renderCloseDateCard = ({ closeDatePickerValue, closeDateSavedLabel, closeDateExample }) => renderDateCard({
    title: 'Last day of the school year',
    lead: `From this day on you can finish the year (for example ${escapeHtml(closeDateExample)}).`,
    savedLabel: closeDateSavedLabel,
    pickerValue: closeDatePickerValue,
    fieldLabel: 'Last school day',
    inputId: 'school-year-close-date-input',
    buttonId: 'school-year-save-close-date-btn'
});

/** How far the year has come, 0 to 100, or null while one of its two ends is missing. */
function yearProgress({ openingDaySavedLabel, openingDayPickerValue, closeDateSavedLabel, closeDatePickerValue }) {
    if (openingDaySavedLabel === 'Not set yet' || !closeDateSavedLabel || closeDateSavedLabel === 'Not set yet') return null;
    const start = Date.parse(openingDayPickerValue);
    const end = Date.parse(closeDatePickerValue);
    if (!(end > start)) return null;
    return Math.round(Math.min(1, Math.max(0, (Date.now() - start) / (end - start))) * 100);
}

function renderYearRoad(dates, { withLastDay = true } = {}) {
    const done = withLastDay ? yearProgress(dates) : null;
    return `
        <section class="so-sheet so-year">
            ${done == null ? '' : `
                <div class="so-road" role="img" aria-label="${done}% of the school year has passed">
                    <span class="so-road__done" style="transform:scaleX(${done / 100})"></span>
                    <span class="so-road__now" style="left:${Math.min(97, Math.max(3, done))}%">${officeObject('lantern')}<b>${done >= 100 ? 'Finished' : done <= 0 ? 'Not yet' : 'Today'}</b></span>
                </div>`}
            <div class="so-year__days">
                ${renderOpeningDayCard(dates)}
                ${withLastDay ? renderCloseDateCard(dates) : ''}
            </div>
        </section>`;
}

function renderYearHead({ object, activeYearKey, statusLabel, tone, lead }) {
    return pageHead({
        object,
        title: `School Year ${escapeHtml(formatSchoolYearLabel(activeYearKey))} <span class="so-stamp so-stamp--${tone}" role="status">${escapeHtml(statusLabel)}</span>`,
        line: lead
    });
}

function renderPreparingMode(dates) {
    return `
        ${renderYearHead({
            object: 'calendar',
            activeYearKey: dates.activeYearKey,
            statusLabel: 'Not started yet',
            tone: 'sky',
            lead: `Open this year’s classes for each teacher. Finishing the year appears here once a class has lesson days, or on ${escapeHtml(dates.startsAtLabel)}.`
        })}
        ${renderYearSetupLaunchers()}
        ${renderYearRoad(dates)}
    `;
}

function renderBetweenYearsMode(dates) {
    const { activeYearKey, lastClosedYearKey, startsAtLabel } = dates;
    const yearLabel = escapeHtml(formatSchoolYearLabel(activeYearKey));
    const previousLabel = lastClosedYearKey ? formatSchoolYearLabel(lastClosedYearKey) : 'The previous year';
    return `
        ${renderYearHead({
            object: 'weather',
            activeYearKey,
            statusLabel: 'Between years',
            tone: 'amber',
            lead: `${escapeHtml(previousLabel)} is finished. Teachers see the summer break until ${yearLabel} opens.`
        })}
        <section class="so-sheet so-open">
            ${officeObject('door')}
            <div>
                <h3>Open the school year</h3>
                <p>Opens on ${escapeHtml(startsAtLabel)}, or now with this button. Summer messages end; returning students can still be seated afterwards.</p>
            </div>
            <button type="button" id="school-year-open-btn" class="so-btn so-btn--gold">Open school year</button>
        </section>
        ${renderYearSetupLaunchers()}
        ${renderYearRoad(dates, { withLastDay: false })}
    `;
}

function renderFinish({ schoolYearState, closeReady, closeDateSavedLabel, confirmationText }) {
    const step = (number, done, body) => `<li class="so-finish__step${done ? ' is-done' : ''}"><span class="so-finish__num" aria-hidden="true">${done ? glyph('check') : number}</span>${body}</li>`;
    return `
        <section class="so-finish${closeReady ? ' is-ready' : ''}" aria-label="Finish the school year">
            <header class="so-finish__head">
                ${officeObject(closeReady ? 'seal' : 'lock')}
                <div>
                    <h3>Finish the school year <span class="so-stamp so-stamp--${closeReady ? 'mint' : 'slate'}">${closeReady ? 'Available' : 'Locked'}</span></h3>
                    <p>Once a year, and it cannot be undone. It stores the finished year with its Gold and Fortune Ledger, keeps the guild houses, sets stars, Gold, Golden Legend and Prodigy counts back to the start, and sends returning students to wait for their next class.</p>
                </div>
            </header>
            <ol class="so-finish__steps">
                ${step(1, Boolean(schoolYearState.closeDate), `<div><strong>Set the last school day</strong><small>${schoolYearState.closeDate ? `Saved: ${escapeHtml(closeDateSavedLabel)}` : 'Use the date card above.'}</small></div>`)}
                ${step(2, false, `<div><strong>Check that everything is ready</strong><small>See what will happen before you start.</small>
                    <button type="button" id="school-year-preview-btn" class="so-btn so-btn--quiet">Check readiness</button></div>`)}
                ${step(3, false, `<div><strong>Type the words and finish</strong>
                    <label class="so-field"><span>Type exactly: <b>${escapeHtml(confirmationText)}</b></span>
                        <input type="text" id="school-year-close-confirmation" class="so-input" autocomplete="off" placeholder="${escapeHtml(confirmationText)}" ${closeReady ? '' : 'disabled'}>
                    </label>
                    <button type="button" id="school-year-close-btn" class="so-btn so-btn--red" ${closeReady ? '' : 'disabled'}>${closeReady ? 'Finish school year' : (schoolYearState.closeDate ? `Available on ${escapeHtml(closeDateSavedLabel)}` : 'Set the last school day first')}</button></div>`)}
            </ol>
        </section>`;
}

function renderUnderwayMode(dates) {
    const { activeYearKey, scheduledCount } = dates;
    return `
        ${renderYearHead({
            object: 'calendar',
            activeYearKey,
            statusLabel: 'In progress',
            tone: 'mint',
            lead: Date.parse(dates.openingDayPickerValue) > Date.now()
                ? `Lessons start on ${escapeHtml(dates.startsAtLabel)}.`
                : `Lessons are under way in ${scheduledCount} ${scheduledCount === 1 ? 'class' : 'classes'}.`
        })}
        ${renderYearRoad(dates)}
        ${renderYearSetupLaunchers()}
        ${renderFinish(dates)}
    `;
}

export function renderSchoolYearSection() {
    const { schoolYearState } = getSchoolYearSummary();
    const activeYearKey = schoolYearState.activeYearKey;
    const closeReady = isCloseDateReached(schoolYearState.closeDate);
    const classes = state.get('allSchoolClasses') || [];
    const activeClasses = classes
        .filter((classData) => classData.status !== 'archived')
        .sort((a, b) => a.name.localeCompare(b.name));
    const scheduledClasses = getScheduledActiveClasses(activeClasses);
    const startsAt = getActiveYearStartsAt(schoolYearState);
    const yearBegun = hasSchoolYearBegun({
        startsAt,
        activeClasses,
        now: new Date()
    });
    const confirmationText = buildRolloverConfirmationText(activeYearKey);
    const closeDateValue = schoolYearState.closeDate || '';
    const closeDatePickerValue = closeDateToPickerValue(closeDateValue);
    const closeDateSavedLabel = formatCloseDateLabel(closeDateValue);
    const closeDateExample = `10/06/${String(activeYearKey || '').slice(5) || 'YYYY'}`;
    const startsAtLabel = formatCloseDateLabel(startsAt) === 'Not set yet'
        ? 'the official start date'
        : formatCloseDateLabel(startsAt);
    const openingDayPickerValue = startsAt
        ? closeDateToPickerValue(startsAt)
        : toIsoDateInputValue(getSchoolYearStartMonthDate(startsAt, activeYearKey));
    const openingDaySavedLabel = startsAt ? formatCloseDateLabel(startsAt) : 'Not set yet';
    const openingDayExample = `18/09/${String(activeYearKey || '').slice(0, 4) || 'YYYY'}`;

    if (isSchoolYearAwaitingOpen(schoolYearState)) {
        return renderBetweenYearsMode({
            schoolYearState,
            activeYearKey,
            startsAtLabel,
            openingDayPickerValue,
            openingDaySavedLabel,
            openingDayExample,
            lastClosedYearKey: schoolYearState.lastClosedYearKey || null
        });
    }

    if (!yearBegun) {
        return renderPreparingMode({
            schoolYearState,
            activeYearKey,
            startsAtLabel,
            openingDayPickerValue,
            openingDaySavedLabel,
            openingDayExample,
            closeDatePickerValue,
            closeDateSavedLabel,
            closeDateExample
        });
    }

    return renderUnderwayMode({
        schoolYearState,
        activeYearKey,
        scheduledCount: scheduledClasses.length,
        closeReady,
        openingDayPickerValue,
        openingDaySavedLabel,
        openingDayExample,
        closeDatePickerValue,
        closeDateSavedLabel,
        closeDateExample,
        confirmationText
    });
}

async function saveSchoolYearCloseDate(button) {
    const { schoolYearState } = getSchoolYearSummary();
    const closeDate = normalizeCloseDateInput(document.getElementById('school-year-close-date-input')?.value);
    if (!closeDate) {
        const exampleYear = String(schoolYearState.activeYearKey || '').slice(5) || 'YYYY';
        showToast(`Enter a valid last school day (for example 10/06/${exampleYear}).`, 'error');
        return;
    }
    try {
        setBusyState(button, true, 'Saving...');
        await setDoc(doc(db, `${PUBLIC_DATA_PATH}/school_year_state/current`), {
            closeDate,
            updatedAt: serverTimestamp()
        }, { merge: true });
        await setDoc(doc(db, `${PUBLIC_DATA_PATH}/school_years/${schoolYearState.activeYearKey}`), {
            endsAt: closeDate,
            closeAvailableAt: closeDate,
            updatedAt: serverTimestamp()
        }, { merge: true });
        state.setSchoolYearState({ ...schoolYearState, closeDate });
        showToast('Last school day saved.', 'success');
        onSchoolYearConsoleRerender?.();
    } catch (error) {
        console.error('Could not save close date:', error);
        showToast(error?.message || 'Could not save the last school day.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

async function saveSchoolYearOpeningDay(button) {
    const { schoolYearState } = getSchoolYearSummary();
    const activeYearKey = schoolYearState.activeYearKey;
    if (!activeYearKey) {
        showToast('The active school year is unavailable right now.', 'error');
        return;
    }
    const startsAt = closeDateToPickerValue(document.getElementById('school-year-opening-day-input')?.value);
    if (!startsAt) {
        showToast('Enter a valid opening day (the first day of lessons).', 'error');
        return;
    }
    try {
        setBusyState(button, true, 'Saving...');
        await setDoc(doc(db, `${PUBLIC_DATA_PATH}/school_years/${activeYearKey}`), {
            startsAt,
            updatedAt: serverTimestamp()
        }, { merge: true });
        const years = state.get('allSchoolYears') || [];
        state.setAllSchoolYears(years.map((year) =>
            year.id === activeYearKey ? { ...year, startsAt } : year
        ));
        showToast('Opening day saved.', 'success');
        onSchoolYearConsoleRerender?.();
    } catch (error) {
        console.error('Could not save opening day:', error);
        showToast(error?.message || 'Could not save the opening day.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

async function runSchoolYearPreview(button) {
    const { schoolYearState } = getSchoolYearSummary();
    try {
        setBusyState(button, true, 'Checking...');
        showPreviewModal(`<div class="so-ready__busy" role="status">${officeObject('hourglass')}<strong>Checking ${escapeHtml(formatSchoolYearLabel(schoolYearState.activeYearKey))}…</strong></div>`);
        const result = await previewYearRollover({
            closingYearKey: schoolYearState.activeYearKey,
            nextYearKey: schoolYearState.nextYearKey
        });
        const resultHtml = renderPreviewResult(result);
        showPreviewModal(resultHtml);
        showToast(result?.safeToClose ? 'Everything is ready to finish the year.' : 'The check found a few things to review.', result?.safeToClose ? 'success' : 'info');
    } catch (error) {
        console.error('Year close preview failed:', error);
        showPreviewModal(`<div class="so-ready__busy so-ready__busy--bad" role="alert">${officeObject('question')}<strong>The check did not work</strong><p>${escapeHtml(error?.message || 'Could not run preview.')}</p></div>`);
        showToast(error?.message || 'Could not run year-close preview.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

async function runSchoolYearClose(button) {
    const { schoolYearState } = getSchoolYearSummary();
    const confirmation = document.getElementById('school-year-close-confirmation')?.value?.trim() || '';
    try {
        setBusyState(button, true, 'Closing school year...');
        await closeSchoolYear({
            closingYearKey: schoolYearState.activeYearKey,
            nextYearKey: schoolYearState.nextYearKey,
            confirmation
        });
        showToast('The school year is safely finished.', 'success');
        onSchoolYearConsoleRerender?.();
    } catch (error) {
        console.error('School year close failed:', error);
        showToast(error?.message || 'Could not close the school year.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

async function runSchoolYearOpen(button) {
    const { schoolYearState } = getSchoolYearSummary();
    const yearLabel = formatSchoolYearLabel(schoolYearState.activeYearKey);
    const confirmed = await askConfirm({
        title: `Open school year ${yearLabel}?`,
        message: 'Teachers leave the summer break screens. Returning students can still be placed afterwards.',
        confirmText: 'Open the year',
        cancelText: 'Not yet'
    });
    if (!confirmed) return;
    try {
        setBusyState(button, true, 'Opening school year...');
        const result = await openSchoolYear({
            schoolYearKey: schoolYearState.activeYearKey
        });
        showToast(
            result?.alreadyOpen
                ? `${yearLabel} is already open.`
                : `${yearLabel} is open. Welcome back, heroes!`,
            'success'
        );
        onSchoolYearConsoleRerender?.();
    } catch (error) {
        console.error('School year open failed:', error);
        showToast(error?.message || 'Could not open the school year.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

let onSchoolYearConsoleRerender = null;
let carriedGoldArchivePromise = null;

function maybeArchiveCarriedYearGold() {
    const schoolYearState = normalizeSchoolYearState(state.get('schoolYearState') || {});
    if (!schoolYearState.lastClosedYearKey) return;
    if (String(schoolYearState.rolloverStatus || '').toLowerCase() !== 'active') return;
    if (carriedGoldArchivePromise) return;
    carriedGoldArchivePromise = archiveCarriedYearGold().catch((error) => {
        console.warn('Could not archive last year\'s Gold:', error);
        carriedGoldArchivePromise = null;
    });
}

export function wireSchoolYearConsoleHandlers({ onRerender }) {
    onSchoolYearConsoleRerender = () => {
        onRerender?.();
        refreshPlacementWizardIfOpen();
        refreshClassWizardIfOpen();
        refreshStudentWizardIfOpen();
    };
    maybeArchiveCarriedYearGold();
}

export function handleSchoolYearConsoleClick(event) {
    const previewBtn = event.target.closest('#school-year-preview-btn');
    if (previewBtn) {
        runSchoolYearPreview(previewBtn);
        return true;
    }

    const closeBtn = event.target.closest('#school-year-close-btn');
    if (closeBtn) {
        runSchoolYearClose(closeBtn);
        return true;
    }

    const openBtn = event.target.closest('#school-year-open-btn');
    if (openBtn) {
        runSchoolYearOpen(openBtn);
        return true;
    }

    const saveOpeningDayBtn = event.target.closest('#school-year-save-opening-day-btn');
    if (saveOpeningDayBtn) {
        saveSchoolYearOpeningDay(saveOpeningDayBtn);
        return true;
    }

    const saveCloseDateBtn = event.target.closest('#school-year-save-close-date-btn');
    if (saveCloseDateBtn) {
        saveSchoolYearCloseDate(saveCloseDateBtn);
        return true;
    }

    const studentDeskBtn = event.target.closest('#school-year-student-desk-open-btn');
    if (studentDeskBtn) {
        openStudentWizard({ onRerender: () => onSchoolYearConsoleRerender?.() });
        return true;
    }

    const classDeskBtn = event.target.closest('#school-year-class-desk-open-btn');
    if (classDeskBtn) {
        openClassWizard({ onRerender: () => onSchoolYearConsoleRerender?.() });
        return true;
    }

    const placementOpenBtn = event.target.closest('#school-year-placement-open-btn');
    if (placementOpenBtn) {
        openPlacementWizard({ onRerender: () => onSchoolYearConsoleRerender?.() });
        return true;
    }

    return false;
}
