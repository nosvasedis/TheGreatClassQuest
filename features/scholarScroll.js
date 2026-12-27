// /features/scholarScroll.js

/** Last class id used to render Scholar's Scroll (for swap animations on header class change). */
let lastRenderedScrollClassId = null;
let scrollRenderGeneration = 0;
let swappingClass = false;
let starfallGeneration = 0;

function scrollMotionReduced() {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/** Pending grading, makeups, upcoming-test ribbon — stays visually separate from the chart “stage”. */
function getScrollQueuesHost() {
    return document.getElementById('scroll-dashboard-queues') || document.getElementById('scroll-dashboard-content');
}

function setScrollPanelStack(showDashboard) {
    const dash = document.getElementById('scroll-dashboard-content');
    const ph = document.getElementById('scroll-placeholder');
    if (!dash || !ph) return;

    dash.classList.remove('hidden');
    ph.classList.remove('hidden');

    if (!dash.classList.contains('scroll-panel')) dash.classList.add('scroll-panel');
    if (!ph.classList.contains('scroll-panel')) ph.classList.add('scroll-panel');

    const on = Boolean(showDashboard);
    dash.classList.toggle('scroll-panel--fg', on);
    dash.classList.toggle('scroll-panel--bg', !on);
    ph.classList.toggle('scroll-panel--fg', !on);
    ph.classList.toggle('scroll-panel--bg', on);

    dash.setAttribute('aria-hidden', on ? 'false' : 'true');
    ph.setAttribute('aria-hidden', on ? 'true' : 'false');
}

function waitForAnimation(el, animName, fallbackMs) {
    return new Promise((resolve) => {
        if (!el || scrollMotionReduced()) {
            resolve();
            return;
        }
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            el.removeEventListener('animationend', onEnd);
            resolve();
        };
        const onEnd = (e) => {
            if (e.target === el && e.animationName === animName) finish();
        };
        el.addEventListener('animationend', onEnd);
        const timer = setTimeout(finish, fallbackMs);
    });
}

function bumpInnerReflow(inner) {
    if (inner) void inner.offsetWidth;
}

async function playInnerEnter(inner, current) {
    if (!inner || scrollMotionReduced()) return;
    inner.classList.remove('scroll-dashboard-inner--swap-out');
    inner.classList.add('scroll-dashboard-inner--swap-in');
    await waitForAnimation(inner, 'scroll-dash-inner-swap-in', 560);
    if (current()) inner.classList.remove('scroll-dashboard-inner--swap-in');
}

async function playInnerClassSwap(inner, runRender, current) {
    if (!inner || scrollMotionReduced()) {
        runRender();
        return;
    }
    inner.classList.remove('scroll-dashboard-inner--swap-in');
    inner.classList.add('scroll-dashboard-inner--swap-out');
    await waitForAnimation(inner, 'scroll-dash-inner-swap-out', 400);
    if (!current()) return;
    runRender();
    inner.classList.remove('scroll-dashboard-inner--swap-out');
    bumpInnerReflow(inner);
    inner.classList.add('scroll-dashboard-inner--swap-in');
    await waitForAnimation(inner, 'scroll-dash-inner-swap-in', 560);
    if (current()) inner.classList.remove('scroll-dashboard-inner--swap-in');
}

// --- IMPORTS ---
import { heroEmblemHtml } from '../ui/heroEmblems.mjs';
import { heroFaceAttr } from '../ui/core/heroFace.mjs';
import { popIn, popAway } from '../ui/windowMotion.js';
import '../styles/bulk_trial.css';
import '../styles/quest_header.css';
import '../styles/scholar_study.css';

import * as state from '../state.js';
import * as utils from '../utils.js';
import { showToast, showUndoToast } from '../ui/effects.js';
import * as modals from '../ui/modals/index.js';
import { wrapAvatarWithLevelUpIndicator } from '../ui/core/avatar.js';
import {
    getAssessmentSchemeForClass,
    getAssessmentValueLabel,
    getClassAssessmentUsage,
    getNearestQualitativeLabel,
    getNormalizedPercentForScore,
    getScheduledAssessmentStatus,
    getScheduledAssignmentForClassOnDate,
    classUsesTests,
    isAssessmentSchemeEnabled,
    isUnmarkableScore,
    normalizeAssessmentScheme,
    getUpcomingScheduledAssessment,
    getAnnouncedPaperLinks,
    listScheduledAssessmentsNeedingGrades
} from './assessmentConfig.js';
import { buildMakeupGroups, makeupDismissKey } from './testDeskCore.mjs';
import { selectPendingTestsToLog } from './scheduledTestsCore.mjs';
import { testDeskHtml } from './testDeskView.mjs';
import {
    pendingTestPromptHtml,
    trialDateLabel,
    trialRowHtml,
    trialAttendHtml, trialScaleLegendHtml,
    trialTipHtml,
    trialTally,
    trialTallyText,
    trialAverageText,
    trialColumnRows,
    trialRowValue,
    numericBandFor,
    sanitizeScoreInput,
    trialKeyAction,
    UNMARKABLE_VALUE
} from './trialLogCore.mjs';
import { SCROLL_TIERS, competitionRanks, esc, formatPct, mean, tierForPercent } from './scholarScrollCore.mjs';
import { buildPapers, classHeadline, classMomentum, worthALook } from './scholarStudyCore.mjs';
import { awaitingHtml, bandsHtml, paperHeadHtml, rollRowHtml, sortHtml, studyEmptyHtml, wallHtml } from './scholarStudyView.mjs';
import { owlSvg, studySign } from './scholarStudyArt.mjs';
import { trialMonths } from './trialMonths.js';

// Trial History has its own module; the live listeners and the tab reach it through here.
const trialHistory = () => import('./trialHistory.js');
export const openTrialHistoryModal = (classId, options) => trialHistory().then((m) => m.openTrialHistoryModal(classId, options));
export const renderTrialHistoryContent = (classId, view) => trialHistory().then((m) => m.renderTrialHistoryContent(classId, view));

function formatYmdFromAnyDateString(dateStr) {
    const d = utils.parseFlexibleDate(dateStr);
    const target = d || new Date();
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function pickBulkTestLogContext(classId) {
    const todayIso = todayIsoDate();
    const todayStr = utils.getTodayDateString();
    const incompletes = listScheduledAssessmentsNeedingGrades(classId);
    const pending = selectPendingTestsToLog(incompletes);

    if (pending.length > 0) {
        const first = pending[0];
        return {
            initialDate: first.presetDate || todayIso,
            suggestedTitle: first.title,
            status: first.status,
            pending
        };
    }

    const todayAssignment = getScheduledAssignmentForClassOnDate(classId, todayStr);
    if (todayAssignment?.testData) {
        const st = getScheduledAssessmentStatus(todayAssignment);
        if (st && !st.isConcluded) {
            return {
                initialDate: todayIso,
                suggestedTitle: String(todayAssignment.testData.title || '').trim(),
                status: st,
                pending: []
            };
        }
    }

    return {
        initialDate: todayIso,
        suggestedTitle: '',
        status: null,
        pending: []
    };
}

const TRIAL_SAVE_IDLE_HTML = `${studySign('check')} Save results`;
const TRIAL_SAVE_ONE_HTML = `${studySign('check')} Save mark`;

function todayIsoDate() {
    return formatYmdFromAnyDateString(utils.getTodayDateString());
}

function setTrialDateDisplay(isoDate) {
    const el = document.getElementById('bulk-trial-date-display');
    if (el) el.textContent = trialDateLabel(isoDate, todayIsoDate());
}

/** The mark on one sheet row: "?" when flagged unmarkable, else the stamp or typed score. */
function trialRowMark(row) {
    return trialRowValue({
        unmarkable: row.classList.contains('is-unmarkable'),
        value: row.querySelector('.bulk-grade-input')?.value ?? ''
    });
}

/** Reads what the teacher has put on the sheet so far, keyed by student id. */
function readTrialSheet() {
    const marks = new Map();
    document.querySelectorAll('#bulk-student-list .bulk-log-item').forEach((row) => {
        marks.set(row.dataset.studentId, {
            value: trialRowMark(row),
            absent: !!row.querySelector('.toggle-absent-btn')?.classList.contains('is-absent')
        });
    });
    return marks;
}

function updateTrialTally() {
    const rows = [...document.querySelectorAll('#bulk-student-list .bulk-log-item')];
    const tally = trialTally(rows.map((row) => ({
        absent: !!row.querySelector('.toggle-absent-btn')?.classList.contains('is-absent'),
        value: trialRowMark(row)
    })));
    const text = document.getElementById('bulk-trial-tally');
    const fill = document.getElementById('bulk-trial-tally-fill');
    if (text) text.textContent = rows.length ? trialTallyText(tally) : '';
    if (fill) fill.style.setProperty('--fill', tally.present ? (tally.graded / tally.present).toFixed(3) : '0');
    // Two columns fill down the left side first, so the order reads like a class register.
    document.getElementById('bulk-student-list')?.style.setProperty('--tl-rows', String(trialColumnRows(rows.length)));
    const average = document.getElementById('bulk-trial-average');
    if (average) {
        const numeric = rows
            .filter((row) => !row.querySelector('.toggle-absent-btn')?.classList.contains('is-absent') && !row.classList.contains('is-unmarkable'))
            .map((row) => row.querySelector('.bulk-grade-numeric'))
            .filter(Boolean);
        const max = Number(numeric[0]?.dataset.max) || 100;
        const avgText = numeric.length ? trialAverageText(numeric.map((input) => input.value), max) : '';
        average.textContent = avgText;
        average.classList.toggle('hidden', !avgText);
    }
    const saveBtn = document.getElementById('bulk-trial-save-btn');
    if (saveBtn) saveBtn.classList.toggle('is-ready', tally.graded > 0 && tally.graded === tally.present);
}

/** Flags a row "?" (could not be marked) or clears it; any stamp or typed score is wiped either way. */
function setRowUnmarkable(row, unmarkable) {
    const input = row.querySelector('.bulk-grade-input');
    const toggle = row.querySelector('.tl-unmark');
    row.classList.toggle('is-unmarkable', unmarkable);
    toggle?.classList.toggle('active', unmarkable);
    toggle?.setAttribute('aria-pressed', unmarkable ? 'true' : 'false');
    if (toggle) toggle.title = unmarkable ? 'Clear the ?' : 'Unmarkable: write ? when this could not be marked';
    row.querySelectorAll('.tl-stamp').forEach((stamp) => {
        stamp.disabled = unmarkable;
        stamp.classList.remove('active', 'just-stamped');
        stamp.setAttribute('aria-pressed', 'false');
    });
    if (input) {
        if (input.type === 'hidden') {
            input.value = unmarkable ? UNMARKABLE_VALUE : '';
        } else {
            input.value = '';
            input.disabled = unmarkable;
            input.placeholder = unmarkable ? UNMARKABLE_VALUE : '–';
            input.removeAttribute('data-grade');
        }
    }
    row.classList.toggle('is-graded', unmarkable);
    if (unmarkable && toggle) {
        toggle.classList.remove('just-stamped');
        void toggle.offsetWidth;
        toggle.classList.add('just-stamped');
    } else if (!unmarkable && input && input.type !== 'hidden') {
        input.focus();
    }
}

function setRowAbsent(row, isAbsent) {
    const btn = row.querySelector('.toggle-absent-btn');
    const input = row.querySelector('.bulk-grade-input');
    if (isAbsent && row.classList.contains('is-unmarkable')) setRowUnmarkable(row, false);
    const unmarkToggle = row.querySelector('.tl-unmark');
    if (unmarkToggle) unmarkToggle.disabled = isAbsent;
    btn?.classList.toggle('is-absent', isAbsent);
    if (btn && !btn.classList.contains('hidden')) {
        btn.setAttribute('aria-pressed', isAbsent ? 'true' : 'false');
        btn.title = isAbsent ? 'Mark present' : 'Mark absent';
        btn.innerHTML = trialAttendHtml(isAbsent);
    }
    row.classList.toggle('absent', isAbsent);
    row.querySelectorAll('.tl-stamp').forEach((stamp) => {
        stamp.disabled = isAbsent;
        if (isAbsent) {
            stamp.classList.remove('active');
            stamp.setAttribute('aria-pressed', 'false');
        }
    });
    if (input) {
        if (input.type !== 'hidden') input.disabled = isAbsent;
        if (isAbsent) {
            input.value = '';
            input.removeAttribute('data-grade');
            row.classList.remove('is-graded');
        }
    }
}

/** One set of delegated handlers for the whole sheet (re-assigned, never stacked). */
function wireTrialSheet(listContainer) {
    listContainer.onclick = (e) => {
        const attend = e.target.closest('.toggle-absent-btn');
        if (attend && listContainer.contains(attend)) {
            const row = attend.closest('.bulk-log-item');
            setRowAbsent(row, !attend.classList.contains('is-absent'));
            updateTrialTally();
            return;
        }
        const unmark = e.target.closest('.tl-unmark');
        if (unmark && !unmark.disabled && listContainer.contains(unmark)) {
            const row = unmark.closest('.bulk-log-item');
            setRowUnmarkable(row, !row.classList.contains('is-unmarkable'));
            updateTrialTally();
            return;
        }
        const stamp = e.target.closest('.tl-stamp');
        if (stamp && !stamp.disabled) {
            const row = stamp.closest('.bulk-log-item');
            const input = row.querySelector('.bulk-grade-input');
            const wasActive = stamp.classList.contains('active');
            row.querySelectorAll('.tl-stamp').forEach((b) => {
                b.classList.remove('active', 'just-stamped');
                b.setAttribute('aria-pressed', 'false');
            });
            if (wasActive) {
                input.value = '';
            } else {
                input.value = stamp.dataset.value;
                stamp.classList.add('active', 'just-stamped');
                stamp.setAttribute('aria-pressed', 'true');
            }
            row.classList.toggle('is-graded', !!input.value);
            updateTrialTally();
        }
    };
    /** The open row `step` places away (worked out before this row may be locked by "?" or Absent). */
    const penOf = (row) => row.querySelector('.bulk-grade-numeric:not(:disabled), .tl-stamp:not(:disabled)');
    const penMove = (row, step = 1) => {
        const open = [...listContainer.querySelectorAll('.bulk-log-item')].filter(penOf);
        const next = open[open.indexOf(row) + step];
        return () => {
            const pen = next && penOf(next);
            if (pen) {
                pen.focus();
                pen.select?.();
            } else if (step > 0) document.getElementById('bulk-trial-save-btn')?.focus();
        };
    };
    /** "?" or "-" in a score box: the paper could not be marked. The row is stamped "?" and the pen moves on. */
    const markUnmarkableFrom = (el) => {
        const row = el.closest('.bulk-log-item');
        const moveOn = penMove(row);
        setRowUnmarkable(row, true);
        updateTrialTally();
        moveOn();
    };
    listContainer.oninput = (e) => {
        const input = e.target.closest('.bulk-grade-numeric');
        if (!input) return;
        // Only marks survive: digits and one decimal point. Anything else (pasted text, phone keyboards) is dropped.
        const cleaned = sanitizeScoreInput(input.value);
        if (cleaned.unmarkable) {
            markUnmarkableFrom(input);
            return;
        }
        if (cleaned.value !== input.value) input.value = cleaned.value;
        const max = input.dataset.max;
        const band = numericBandFor(input.value, max);
        if (band) input.setAttribute('data-grade', band);
        else input.removeAttribute('data-grade');
        input.title = band === 'over' ? `The most for this paper is ${max}` : '';
        input.closest('.bulk-log-item')?.classList.toggle('is-graded', input.value !== '');
        updateTrialTally();
    };
    listContainer.onkeydown = (e) => {
        const pen = e.target.closest('.bulk-grade-numeric, .tl-stamp');
        if (!pen || e.ctrlKey || e.metaKey || e.altKey) return;
        const row = pen.closest('.bulk-log-item');
        const stamps = [...row.querySelectorAll('.tl-stamp')];
        const action = trialKeyAction(e.key, { stamps: stamps.length });
        if (action) {
            const attend = row.querySelector('.toggle-absent-btn:not(.hidden)');
            if (action.type === 'absent' && !attend) return;
            e.preventDefault();
            if (action.type === 'unmarkable') { markUnmarkableFrom(pen); return; }
            const moveOn = penMove(row, action.type === 'previous' ? -1 : 1);
            if (action.type === 'absent') attend.click();
            if (action.type === 'stamp' && !stamps[action.index].classList.contains('active')) stamps[action.index].click();
            moveOn();
            return;
        }
        if (stamps.length) {
            const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (side) stamps[stamps.indexOf(pen) + side]?.focus();
            return;
        }
        // Block every other printable key that is not part of a mark (letters, signs, spaces).
        if (e.key.length === 1 && !/[0-9.,]/.test(e.key)) e.preventDefault();
    };
    listContainer.onwheel = (e) => {
        if (e.target.closest('.bulk-grade-numeric') === document.activeElement) document.activeElement.blur();
    };
}

function populateBulkTrialStudentRows(classId, type, assessmentScheme, dateIso, carry = null) {
    const students = state.get('allStudents').filter((s) => s.classId === classId).sort((a, b) => a.name.localeCompare(b.name));
    const listContainer = document.getElementById('bulk-student-list');

    if (students.length === 0) {
        listContainer.innerHTML = `
            <div class="tl-empty">
                <span class="sdy-empty__owl" aria-hidden="true">${owlSvg('sleep')}</span>
                <p class="sdy-empty__title">No scholars yet</p>
                <p class="sdy-empty__text">Add students to this class and their lines appear here.</p>
            </div>
        `;
        updateTrialTally();
        return;
    }

    const attendance = state.get('allAttendanceRecords').filter((r) => r.classId === classId && utils.datesMatch(r.date, dateIso));

    listContainer.innerHTML = students.map((student) => {
        const wasAbsent = attendance.some((r) => r.studentId === student.id);
        const kept = carry?.marks?.get(student.id);
        const isAbsent = carry?.keepAbsences && kept ? kept.absent : wasAbsent;
        const value = !isAbsent && carry?.keepValues && kept ? kept.value : '';
        return trialRowHtml({ student, scheme: assessmentScheme, isAbsent, wasAbsent, value });
    }).join('');

    wireTrialSheet(listContainer);
    updateTrialTally();
}

/** Puts the pen on the first open mark (or on `field`) once the window has landed. Touch screens keep their keyboard down. */
function focusTrialPen(field = null) {
    if (!field && !window.matchMedia('(hover: hover)').matches) return;
    setTimeout(() => {
        const pen = field || document.querySelector('#bulk-student-list :is(.bulk-grade-numeric, .tl-stamp):not(:disabled)');
        pen?.focus({ preventScroll: true });
        if (!field) pen?.select?.();
    }, 320);
}

function rememberTrialType(classId, type) {
    try { localStorage.setItem(`gcq-trial-type-${classId}`, type); } catch (_) { /* private mode */ }
}

function recallTrialType(classId) {
    try { return localStorage.getItem(`gcq-trial-type-${classId}`); } catch (_) { return null; }
}

/** A stamp over the sheet gives its mark to every present scholar still without one. "Undo" takes those back. */
function wireTrialFill(legend, scheme, fill) {
    let filled = [];
    const draw = () => { legend.innerHTML = trialScaleLegendHtml(scheme, { fill, undo: filled.length }); };
    draw();
    legend.onclick = !fill ? null : (e) => {
        const stampOf = (row, value) => [...row.querySelectorAll('.tl-stamp')].find((s) => s.dataset.value === value);
        if (e.target.closest('[data-tl-undo]')) {
            filled.forEach(({ row, value }) => {
                const stamp = stampOf(row, value);
                if (stamp?.classList.contains('active') && !stamp.disabled) stamp.click();
            });
            filled = [];
            draw();
            return;
        }
        const value = e.target.closest('[data-tl-fill]')?.dataset.tlFill;
        if (!value) return;
        const open = [...document.querySelectorAll('#bulk-student-list .bulk-log-item')]
            .filter((row) => !row.classList.contains('absent') && trialRowMark(row) === '');
        open.forEach((row) => stampOf(row, value)?.click());
        if (!open.length) return;
        filled = open.map((row) => ({ row, value }));
        draw();
    };
}

/** Resets the parts of the board that edit/makeup mode change. */
function resetTrialBoard({ mode = 'sheet', tabsFor = null, scheme = null, tip: ownTip = '' } = {}) {
    const board = document.getElementById('bulk-trial-shell');
    if (board) {
        board.dataset.mode = mode;
        board.classList.remove('is-saved');
        board.querySelector('[data-tl-close]').onclick = () => document.getElementById('bulk-trial-close-btn')?.click();
    }
    const tabs = document.getElementById('bulk-trial-type-switch');
    if (tabs) {
        tabs.classList.toggle('hidden', !tabsFor);
        tabs.querySelectorAll('.tl-tab').forEach((tab) => {
            const on = tab.dataset.trialType === tabsFor;
            tab.classList.toggle('is-active', on);
            tab.setAttribute('aria-selected', on ? 'true' : 'false');
        });
    }
    board?.classList.toggle('tl-board--tabbed', !!tabsFor);
    const legend = document.getElementById('bulk-trial-legend');
    if (legend) wireTrialFill(legend, scheme, mode === 'sheet');
    const tip = document.getElementById('bulk-trial-tip-default');
    if (tip) tip.innerHTML = ownTip || trialTipHtml(scheme);
    const saveBtn = document.getElementById('bulk-trial-save-btn');
    if (saveBtn) {
        saveBtn.disabled = false;
        const idle = mode === 'sheet' ? TRIAL_SAVE_IDLE_HTML : TRIAL_SAVE_ONE_HTML;
        saveBtn.innerHTML = idle;
        saveBtn.dataset.idleHtml = idle;
    }
}

// --- TAB RENDERING ---

/** Viewer choices on the wall and the Honour Roll. The band and the paper reset when the class changes. */
const rollPrefs = { metric: 'overall', range: '3m', sort: 'rank', tier: 'all', paper: '' };
/** Things only move in when what they show changes (class, kind, period), not on every live update. */
let lastWallKey = '';
let lastRollKey = '';

const METRIC_LABEL = { overall: 'Overall', test: 'Tests', dictation: 'Dictations' };
const isGentle = (classData) => ['Pre-Junior', 'Nursery'].includes(classData?.questLevel);

export function findScrollClass(classId) {
    return (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || null;
}

/** Start of a period: 30 days back, or the first of the month three months back. */
function rangeStart(range) {
    const d = new Date();
    if (range === '30d') {
        d.setDate(d.getDate() - 30);
    } else {
        d.setMonth(d.getMonth() - 3);
        d.setDate(1);
    }
    d.setHours(0, 0, 0, 0);
    return d;
}

function shortDate(date, withYear = false) {
    if (!date) return '';
    const opts = { day: 'numeric', month: 'short' };
    if (withYear) opts.year = 'numeric';
    return date.toLocaleDateString('en-GB', opts);
}

function heroIconFor(student) {
    return heroEmblemHtml(student?.heroClass);
}

export function avatarMarkup(student, cls = 'sdy-av', { enlargeable = false } = {}) {
    const name = esc(student?.name || '?');
    const extra = enlargeable ? ' enlargeable-avatar' : '';
    const data = enlargeable ? ` data-student-id="${esc(student.id)}"` : '';
    if (student?.avatar) {
        return `<img src="${esc(student.avatar)}" alt="${name}" loading="lazy" decoding="async" class="${cls}${extra}"${data}>`;
    }
    return `<span${heroFaceAttr(student?.id)} class="${cls} ${cls.split(' ')[0]}--initial${extra}"${data} aria-hidden="${enlargeable ? 'false' : 'true'}">${esc((student?.name || '?').charAt(0))}</span>`;
}

export async function renderScholarsScrollTab(selectedClassId = null, opts = {}) {
    const subtleReenter = opts.subtleReenter === true;
    const activeClass = state.get('globalSelectedClassId');
    // Lazy callers may have captured the previous header selection before the module loaded.
    if (selectedClassId && selectedClassId !== activeClass) return;
    const currentVal = selectedClassId || activeClass;
    const inner = document.getElementById('scroll-dashboard-inner');
    // Same-class live data arriving during a swap will be read by the pending render.
    if (currentVal && lastRenderedScrollClassId === currentVal && swappingClass) return;

    if (currentVal) {
        const prevRendered = lastRenderedScrollClassId;
        const classChanged = prevRendered != null && prevRendered !== currentVal;
        const firstDashboardShow = prevRendered == null && currentVal != null;
        if (prevRendered !== currentVal) Object.assign(rollPrefs, { tier: 'all', paper: '' });

        lastRenderedScrollClassId = currentVal;
        const generation = classChanged || firstDashboardShow || subtleReenter ? ++scrollRenderGeneration : scrollRenderGeneration;
        const current = () => generation === scrollRenderGeneration && lastRenderedScrollClassId === currentVal
            && state.get('globalSelectedClassId') === activeClass;
        setScrollPanelStack(true);

        const runRender = () => {
            if (!current()) return;
            renderTestDesk(currentVal);
            renderStarfallCallFor(currentVal, current);
            renderScrollDashboard(currentVal);
        };

        if (classChanged) {
            swappingClass = true;
            try { await playInnerClassSwap(inner, () => { swappingClass = false; runRender(); }, current); }
            finally { if (current()) swappingClass = false; }
        } else {
            runRender();
            if (firstDashboardShow || subtleReenter) await playInnerEnter(inner, current);
        }
    } else {
        ++scrollRenderGeneration;
        swappingClass = false;
        lastRenderedScrollClassId = null;
        document.getElementById('scroll-starfall-call')?.remove();
        paintScrollHead(null);
        inner?.classList.remove('scroll-dashboard-inner--swap-in', 'scroll-dashboard-inner--swap-out');

        setScrollPanelStack(false);
    }
}

/** The Starfall waiting for this class's lesson (its module loads only when stars are waiting). */
function renderStarfallCallFor(classId, current) {
    const generation = ++starfallGeneration;
    const waiting = findScrollClass(classId)?.pendingStarfalls;
    if (!Array.isArray(waiting) || !waiting.length) {
        document.getElementById('scroll-starfall-call')?.remove();
        return;
    }
    import('./pendingStarfall.js')
        .then((m) => { if (current() && generation === starfallGeneration) m.renderStarfallCall(classId, getScrollQueuesHost()); })
        .catch((error) => console.warn('Starfall call skipped:', error));
}

/** Everything the ledger and the roll need for one class and period. */
function buildScrollModel(classId, classData, range) {
    const since = rangeStart(range);
    const usage = getClassAssessmentUsage(classData);
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    const classScores = [];
    (state.get('allWrittenScores') || []).forEach((score) => {
        if (score.classId !== classId || !score.date) return;
        if (score.type !== 'test' && score.type !== 'dictation') return;
        const date = utils.parseFlexibleDate(score.date);
        if (!date) return;
        const pct = getNormalizedPercentForScore(score, classData);
        if (!Number.isFinite(pct)) return;
        classScores.push({ score, date, time: date.getTime(), pct });
    });
    classScores.sort((a, b) => a.time - b.time);
    const scores = classScores.filter((e) => e.date >= since);

    const byStudent = new Map();
    scores.forEach((e) => {
        if (!byStudent.has(e.score.studentId)) byStudent.set(e.score.studentId, { test: [], dictation: [] });
        byStudent.get(e.score.studentId)[e.score.type].push(e);
    });

    const showTests = usage.tests || classScores.some((e) => e.score.type === 'test');
    const showDictations = usage.dictations || classScores.some((e) => e.score.type === 'dictation');

    /** Weighted 60/40 when the class uses both, as elsewhere in the app. */
    const metricValue = (bucket, metric) => {
        if (!bucket) return null;
        const t = mean(bucket.test.map((e) => e.pct));
        const d = mean(bucket.dictation.map((e) => e.pct));
        if (metric === 'test') return t;
        if (metric === 'dictation') return d;
        if (t !== null && d !== null) {
            if (usage.tests && !usage.dictations) return t;
            if (usage.dictations && !usage.tests) return d;
            return (t * 0.6) + (d * 0.4);
        }
        return t ?? d;
    };
    const seriesFor = (bucket, metric) => {
        if (!bucket) return [];
        if (metric === 'test' || metric === 'dictation') return bucket[metric];
        return [...bucket.test, ...bucket.dictation].sort((a, b) => a.time - b.time);
    };

    return { since, usage, students, classScores, scores, byStudent, showTests, showDictations, metricValue, seriesFor };
}

function schemeForMetric(classData, metric, usage) {
    if (metric === 'test') return getAssessmentSchemeForClass(classData, 'test');
    if (metric === 'dictation') return getAssessmentSchemeForClass(classData, 'dictation');
    const t = getAssessmentSchemeForClass(classData, 'test');
    const d = getAssessmentSchemeForClass(classData, 'dictation');
    if (usage.tests && usage.dictations) return t.mode === 'qualitative' && d.mode === 'qualitative' ? t : null;
    return usage.dictations ? d : t;
}

function qualLabel(scheme, pct) {
    if (!scheme || scheme.mode !== 'qualitative' || !Number.isFinite(pct)) return '';
    return getNearestQualitativeLabel(scheme, pct);
}

/** How a class result is written: the class's own words, or a percent. Pre-Junior only ever sees words. */
function markWriter(classData, metric, usage) {
    const gentle = isGentle(classData);
    const scheme = schemeForMetric(classData, metric, usage);
    return (pct) => {
        if (!Number.isFinite(pct)) return '–';
        const word = qualLabel(scheme, pct);
        if (word) return word;
        return gentle ? SCROLL_TIERS.find((t) => t.key === tierForPercent(pct))?.label || '' : formatPct(pct, 0);
    };
}

const logTrialButton = `<button type="button" class="sdy-btn sdy-btn--wax" data-ss-action="log-trial">${studySign('pen')}<span>Log New Trial</span></button>`;

function renderScrollDashboard(classId) {
    const classData = findScrollClass(classId);
    const wallEl = document.getElementById('scroll-stats-cards');
    const rollEl = document.getElementById('scroll-chart-section');
    if (!wallEl || !rollEl || !classData) return;
    ensureStudyListener();

    const model = buildScrollModel(classId, classData, rollPrefs.range);
    const { usage, showTests, showDictations } = model;
    const bothKinds = showTests && showDictations;
    if (!bothKinds) rollPrefs.metric = 'overall';
    const { metric, range } = rollPrefs;
    const gentle = isGentle(classData);
    paintScrollHead(classData, { count: model.students.length, canLog: usage.any, canBrowse: usage.any || model.classScores.length > 0 });
    wireScrollControls(classId);

    const inKind = (e) => metric === 'overall' || e.score.type === metric;
    const papers = buildPapers(model.scores.filter(inKind));
    if (!papers.some((p) => p.key === rollPrefs.paper)) rollPrefs.paper = '';
    const rows = model.students.map((student) => {
        const bucket = model.byStudent.get(student.id);
        return { student, value: model.metricValue(bucket, metric), series: model.seriesFor(bucket, metric) };
    });
    const graded = rows.filter((r) => r.value !== null);
    const avg = mean(graded.map((r) => r.value));
    const markOf = markWriter(classData, metric, usage);
    const tierLabel = SCROLL_TIERS.find((t) => t.key === tierForPercent(avg))?.label || '';

    // --- The wall ---
    let empty = '';
    if (!usage.any && !model.classScores.length) {
        empty = studyEmptyHtml({ mood: 'calm', title: 'No trials for this class', text: 'This class does not use tests or dictations. The secretary can turn them on in Grading.' });
    } else if (!papers.length) {
        const older = range === '30d' && model.classScores.some((e) => inKind(e) && e.date >= rangeStart('3m'));
        empty = older
            ? studyEmptyHtml({ mood: 'sleep', title: 'A quiet month', text: 'Nothing was marked in the last 30 days.', action: '<button type="button" class="sdy-btn" data-ss-range="3m">Show 3 months</button>' })
            : studyEmptyHtml({
                mood: 'calm',
                title: metric === 'overall' ? 'The line is still empty' : `No ${METRIC_LABEL[metric].toLowerCase()} yet`,
                text: 'Log a trial and its marked paper hangs here for the class to see.',
                action: usage.any ? logTrialButton : ''
            });
    }
    const wallKey = `${classId}|${metric}|${range}`;
    const fresh = wallKey !== lastWallKey;
    const scrolledTo = wallEl.querySelector('.sdy-line')?.scrollLeft;
    lastWallKey = wallKey;
    wallEl.classList.toggle('is-bare', !model.classScores.length); // nothing to filter yet
    wallEl.classList.toggle('is-entering', fresh && !scrollMotionReduced());
    wallEl.innerHTML = wallHtml({
        headline: empty
            ? { icon: 'book', title: 'Marked papers', text: '' }
            : classHeadline({ papers: papers.length, momentum: classMomentum(model.classScores.filter(inKind)), gentle }),
        papers,
        selected: rollPrefs.paper,
        width: lineRoom(wallEl),
        metric,
        bothKinds,
        range,
        gentle,
        markOf,
        empty,
        avatar: avatarMarkup,
        glance: { avg, avgLabel: gentle ? markOf(avg) : (qualLabel(schemeForMetric(classData, metric, usage), avg) || tierLabel), graded: graded.length, total: rows.length },
        notes: worthALook(rows)
    });
    // The newest papers are the ones the teacher is after; a live update must not move the line.
    const line = wallEl.querySelector('.sdy-line');
    if (line) line.scrollLeft = fresh || scrolledTo === undefined ? line.scrollWidth : scrolledTo;

    rollEl.hidden = !papers.length;
    if (papers.length) renderHonourRoll(classId, classData, { rows, papers, markOf, gentle, metric, usage });
}

/** Everyone in order, or (when a paper is taken off the line) everyone's mark on that paper. */
function renderHonourRoll(classId, classData, { rows, papers, markOf, gentle, metric, usage }) {
    const rollEl = document.getElementById('scroll-chart-section');
    const bodyEl = document.getElementById('scroll-performance-chart');
    const titleEl = document.getElementById('ss-roll-title');
    const bandsEl = document.getElementById('scroll-chart-legend');
    const toolsEl = document.getElementById('scroll-chart-toolbar');
    const paper = papers.find((p) => p.key === rollPrefs.paper) || null;

    let entries = rows.filter((r) => r.value !== null);
    let waiting = rows.filter((r) => r.value === null).map((r) => r.student);
    if (paper) {
        const marks = new Map(paper.marks.map((m) => [m.score.studentId, m]));
        entries = rows.filter((r) => marks.has(r.student.id)).map((r) => {
            const m = marks.get(r.student.id);
            return {
                student: r.student, series: r.series, value: m.pct,
                mark: gentle ? markOf(m.pct) : (getAssessmentValueLabel(m.score, classData) || formatPct(m.pct, 0)),
                later: m.time !== paper.time ? shortDate(m.date) : ''
            };
        });
        waiting = rows.filter((r) => !marks.has(r.student.id)).map((r) => r.student);
    }
    entries.sort((a, b) => (b.value - a.value) || a.student.name.localeCompare(b.student.name));
    const ranks = competitionRanks(entries.map((r) => Math.round(r.value * 10)));
    entries.forEach((r, i) => { r.rank = ranks[i]; r.tier = tierForPercent(r.value); });
    const counts = { high: 0, mid: 0, low: 0 };
    entries.forEach((r) => { counts[r.tier] += 1; });
    if (rollPrefs.tier !== 'all' && !counts[rollPrefs.tier]) rollPrefs.tier = 'all';

    let visible = rollPrefs.tier === 'all' ? entries : entries.filter((r) => r.tier === rollPrefs.tier);
    if (rollPrefs.sort === 'name') visible = [...visible].sort((a, b) => a.student.name.localeCompare(b.student.name));

    const rollKey = `${classId}|${metric}|${rollPrefs.range}|${rollPrefs.sort}|${rollPrefs.tier}|${rollPrefs.paper}`;
    rollEl.classList.toggle('is-entering', rollKey !== lastRollKey && !scrollMotionReduced());
    lastRollKey = rollKey;
    rollEl.classList.toggle('is-paper', Boolean(paper));
    titleEl.hidden = Boolean(paper);
    bandsEl.innerHTML = bandsHtml(counts, entries.length, rollPrefs.tier);
    toolsEl.innerHTML = paper ? paperHeadHtml(paper, { markOf }) : sortHtml(rollPrefs.sort);

    const scoreMeta = new Map((state.get('allStudentScores') || []).map((sc) => [sc.id, sc]));
    const scheme = schemeForMetric(classData, metric, usage);
    const options = {
        avatar: avatarMarkup,
        hero: heroIconFor,
        gentle,
        tierOf: tierForPercent,
        pending: (html, student) => wrapAvatarWithLevelUpIndicator(html, !!scoreMeta.get(student.id)?.pendingSkillChoice)
    };
    const perColumn = Math.ceil(visible.length / 2);
    bodyEl.innerHTML = `
        <ol class="sdy-list" style="--rows:${perColumn}">${visible.map((r, i) => rollRowHtml(r, i, { ...options, word: qualLabel(scheme, r.value) || (gentle ? markOf(r.value) : '') })).join('')}</ol>
        ${rollPrefs.tier === 'all' ? awaitingHtml(waiting, { avatar: avatarMarkup, label: paper ? 'No mark on this paper' : 'No marks yet' }) : ''}`;
}

/** How wide the line may be drawn: the wall without the glance panel. */
function lineRoom(wallEl) {
    const inside = wallEl.clientWidth || 1160;
    return Math.max(280, inside - (window.matchMedia('(max-width: 899px)').matches ? 24 : 330));
}

let studyWidth = 0;
let studyListener = false;
/** The papers spread over the wall's width, so a real change of width hangs them again. */
function ensureStudyListener() {
    studyWidth = window.innerWidth;
    if (studyListener) return;
    studyListener = true;
    let timer = 0;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (window.innerWidth === studyWidth || !lastRenderedScrollClassId) return;
            if (document.getElementById('scholars-scroll-tab')?.classList.contains('hidden')) return;
            renderScrollDashboard(lastRenderedScrollClassId);
        }, 180);
    });
}

/** The board over the study: which class this is, and its two doors (History, Log New Trial). */
function paintScrollHead(classData, { count = 0, canLog = false, canBrowse = false } = {}) {
    const tab = document.getElementById('scholars-scroll-tab');
    if (!tab) return;
    const put = (key, text) => {
        const el = tab.querySelector(`[data-ss-head="${key}"]`);
        if (el && el.textContent !== text) el.textContent = text;
    };
    put('logo', classData?.logo || '📜');
    put('name', classData?.name || 'No class yet');
    put('note', classData ? `${count} scholar${count === 1 ? '' : 's'}` : 'Choose one above');
    const log = tab.querySelector('[data-ss-action="log-trial"]');
    const history = tab.querySelector('[data-ss-action="history"]');
    if (log) { log.disabled = !canLog; log.classList.toggle('hidden', Boolean(classData) && !canLog); }
    if (history) history.disabled = !canBrowse;
}

/** One set of delegated handlers on the tab (re-assigned each render, never stacked). */
function wireScrollControls(classId) {
    const host = document.getElementById('scholars-scroll-tab');
    if (!host) return;
    host.onclick = (e) => {
        const btn = e.target.closest('[data-ss-metric],[data-ss-range],[data-ss-sort],[data-ss-tier],[data-ss-paper],[data-ss-action]');
        if (!btn || !host.contains(btn) || btn.disabled) return;
        const d = btn.dataset;
        if (d.ssAction === 'log-trial') { openTrialTypeModal(classId); return; }
        if (d.ssAction === 'history') { openTrialHistoryModal(classId); return; }
        if (d.ssAction === 'history-paper') { openTrialHistoryModal(classId, { paper: rollPrefs.paper }); return; }
        if (d.ssMetric) rollPrefs.metric = d.ssMetric;
        if (d.ssRange) rollPrefs.range = d.ssRange;
        if (d.ssSort) rollPrefs.sort = d.ssSort;
        if (d.ssTier) rollPrefs.tier = d.ssTier;
        if (d.ssPaper !== undefined) {
            rollPrefs.paper = rollPrefs.paper === d.ssPaper ? '' : d.ssPaper;
            rollPrefs.tier = 'all';
        }
        const refocus = d.ssPaper ? `[data-ss-paper="${CSS.escape(d.ssPaper)}"]` : ['ssMetric', 'ssRange', 'ssSort', 'ssTier'].filter((k) => d[k]).map((k) => `[data-ss-${k.slice(2).toLowerCase()}="${d[k]}"]`)[0];
        renderScrollDashboard(classId);
        if (refocus) host.querySelector(refocus)?.focus({ preventScroll: true });
        if (d.ssPaper && rollPrefs.paper) {
            document.getElementById('scroll-chart-section')?.scrollIntoView({ block: 'nearest', behavior: scrollMotionReduced() ? 'auto' : 'smooth' });
        }
    };
}

// --- TEST DESK (announced test + makeups, one card) ---

/** Classes whose desk shows every makeup ("Show more"), for this session. */
const openDesks = new Set();

function readDismissedMakeups(classId) {
    try { return JSON.parse(localStorage.getItem(`dismissed_makeups_${classId}`) || '{}'); } catch (_) { return {}; }
}

function writeDismissedMakeups(classId, saved) {
    try { localStorage.setItem(`dismissed_makeups_${classId}`, JSON.stringify(saved)); } catch (_) { /* private mode */ }
}

function dayKeyOf(dateValue) {
    const d = utils.parseFlexibleDate(dateValue);
    return d ? formatYmdFromAnyDateString(dateValue) : '';
}

/** Everything the Test Desk shows for one class. */
function buildTestDeskModel(classId, classData) {
    if (!classUsesTests(classData)) return null;
    const upcoming = getUpcomingScheduledAssessment(classId);
    const scheduled = upcoming ? {
        title: String(upcoming.testData.title || '').trim(),
        statusLabel: upcoming.statusLabel,
        chipLabel: upcoming.chipLabel,
        detailLabel: upcoming.detailLabel,
        tone: upcoming.tone,
        icon: upcoming.icon,
        curriculum: upcoming.testData.curriculum || '',
        date: upcoming.scheduledDate,
        canLog: ['today', 'later_today', 'in_progress', 'window_passed', 'missed'].includes(upcoming.phase),
        presetDate: formatYmdFromAnyDateString(upcoming.testData.date)
    } : null;

    const since = new Date();
    since.setMonth(since.getMonth() - 3);
    since.setHours(0, 0, 0, 0);
    const students = (state.get('allStudents') || [])
        .filter((s) => s.classId === classId)
        .map((s) => {
            const joined = s.createdAt ? (s.createdAt.toDate ? s.createdAt.toDate() : new Date(s.createdAt)) : null;
            return { id: s.id, name: s.name || '', avatar: s.avatar, joinedAt: joined && !Number.isNaN(joined.getTime()) ? joined.getTime() : null };
        });
    const testScores = (state.get('allWrittenScores') || [])
        .filter((s) => s.classId === classId && s.type === 'test')
        .map((s) => {
            const date = utils.parseFlexibleDate(s.date);
            return date ? { studentId: s.studentId, title: s.title, dayKey: dayKeyOf(s.date), time: date.getTime() } : null;
        })
        .filter(Boolean);
    const absences = new Set((state.get('allAttendanceRecords') || [])
        .filter((r) => r.classId === classId)
        .map((r) => `${r.studentId}|${dayKeyOf(r.date)}`));
    const groups = buildMakeupGroups({
        students,
        testScores,
        dismissed: readDismissedMakeups(classId),
        absences,
        since: since.getTime(),
        announced: getAnnouncedPaperLinks(classId)
    });
    if (!scheduled && !groups.length) return null;
    return { scheduled, groups };
}

function renderTestDesk(classId) {
    const host = getScrollQueuesHost();
    const existing = document.getElementById('scroll-test-desk');
    const model = host ? buildTestDeskModel(classId, findScrollClass(classId)) : null;
    if (!model) {
        existing?.remove();
        return;
    }
    const { html, label } = testDeskHtml({
        ...model,
        open: openDesks.has(classId),
        avatar: (student) => avatarMarkup(student, 'sdy-av sdy-av--xs')
    });
    // Live updates redraw only when what the desk shows changed (no replayed entrance).
    const key = `${classId}|${html}`;
    if (existing && existing.dataset.renderKey === key) return;

    const desk = existing || document.createElement('article');
    desk.id = 'scroll-test-desk';
    desk.className = `sdy-desk${existing ? ' is-settled' : ''}`;
    desk.setAttribute('aria-label', label);
    desk.dataset.renderKey = key;
    desk.innerHTML = html;
    if (!existing) host.prepend(desk);

    desk.onclick = (e) => {
        if (e.target.closest('.ss-testdesk-more')) {
            if (openDesks.has(classId)) openDesks.delete(classId); else openDesks.add(classId);
            renderTestDesk(classId);
            desk.querySelector('.ss-testdesk-more')?.focus({ preventScroll: true });
            return;
        }
        if (e.target.closest('.ss-testdesk-log') && model.scheduled) {
            const cls = findScrollClass(classId);
            const usage = cls ? getClassAssessmentUsage(cls) : { tests: true, dictations: false };
            openBulkLogModal(classId, 'test', {
                allowTypeSwitch: Boolean(usage.tests && usage.dictations),
                presetDate: model.scheduled.presetDate,
                presetTitle: model.scheduled.title
            });
            return;
        }
        const log = e.target.closest('.makeup-trigger');
        if (log) {
            openMakeupModal(classId, log.dataset.studentId, log.dataset.type, log.dataset.title);
            return;
        }
        const dismiss = e.target.closest('.makeup-dismiss-btn');
        if (!dismiss) return;
        const dismissKey = makeupDismissKey(dismiss.dataset.title, dismiss.dataset.studentId, dismiss.dataset.type);
        const name = dismiss.closest('.scroll-makeup-item')?.querySelector('.ss-makeup__name')?.textContent || 'This scholar';
        writeDismissedMakeups(classId, { ...readDismissedMakeups(classId), [dismissKey]: true });
        dismiss.closest('.scroll-makeup-item')?.classList.add('is-leaving');
        setTimeout(() => renderTestDesk(classId), scrollMotionReduced() ? 0 : 260);
        showUndoToast(`${name}: no makeup for ${dismiss.dataset.title}.`, () => {
            const saved = readDismissedMakeups(classId);
            delete saved[dismissKey];
            writeDismissedMakeups(classId, saved);
            renderTestDesk(classId);
        }, { key: `makeup-${classId}` });
    };
}

// --- NEW MODAL LOGIC ---

let activePendingPrompt = null;

function retirePendingPrompt(owner) {
    if (!owner || activePendingPrompt !== owner) return;
    activePendingPrompt = null;
    owner.cleanup();
    const { overlay } = owner;
    overlay.inert = true;
    overlay.removeAttribute('id');
    overlay.querySelector('.ptp-title')?.removeAttribute('id');
    popAway(overlay);
}

/**
 * Show a warm parchment-and-wax-seal prompt before opening Log New Trial whenever
 * the class has pending (ungraded) tests from an earlier lesson or today.
 */
function openPendingTestPrompt({ classData, pendingTests, hasDictations, onLogPending, onLogOther }) {
    retirePendingPrompt(activePendingPrompt);
    if (!Array.isArray(pendingTests) || pendingTests.length === 0) return;

    let selectedIndex = 0;
    const overlay = document.createElement('div');
    const owner = { overlay, cleanup: null };
    activePendingPrompt = owner;
    const isCurrent = () => activePendingPrompt === owner;
    overlay.id = 'pending-test-prompt-modal';
    overlay.className = 'ptp-overlay fixed inset-0 z-[74] flex items-center justify-center p-3 sm:p-4';
    overlay.innerHTML = pendingTestPromptHtml({ classData, pendingTests, hasDictations, selectedIndex });
    document.body.appendChild(overlay);
    popIn(overlay);

    const onKeyDown = (e) => {
        if (isCurrent() && e.key === 'Escape') {
            e.preventDefault();
            retirePendingPrompt(owner);
        }
    };
    document.addEventListener('keydown', onKeyDown, true);
    let focusTimer;
    owner.cleanup = () => {
        clearTimeout(focusTimer);
        document.removeEventListener('keydown', onKeyDown, true);
    };

    overlay.addEventListener('click', (e) => {
        if (!isCurrent()) return;
        if (e.target === overlay) {
            retirePendingPrompt(owner);
            return;
        }
        const pick = e.target.closest('[data-ptp-index]');
        if (pick && pendingTests.length > 1) {
            const idx = Number(pick.dataset.ptpIndex);
            if (Number.isInteger(idx) && idx >= 0 && idx < pendingTests.length) {
                selectedIndex = idx;
                overlay.querySelectorAll('[data-ptp-index]').forEach((el) => {
                    const active = Number(el.dataset.ptpIndex) === selectedIndex;
                    el.classList.toggle('is-selected', active);
                    el.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
            }
            return;
        }
        const actionEl = e.target.closest('[data-ptp-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.ptpAction;
        if (action === 'dismiss') {
            retirePendingPrompt(owner);
            return;
        }
        if (action === 'log') {
            const chosen = pendingTests[selectedIndex] || pendingTests[0];
            retirePendingPrompt(owner);
            onLogPending?.(chosen);
            return;
        }
        if (action === 'other') {
            retirePendingPrompt(owner);
            onLogOther?.();
        }
    });

    const primaryBtn = overlay.querySelector('[data-ptp-action="log"]');
    if (primaryBtn) focusTimer = setTimeout(() => { if (isCurrent()) primaryBtn.focus({ preventScroll: true }); }, 40);
}

/** Log New Trial: asks first when a pending test is waiting; otherwise opens the marking board directly. */
export function openTrialTypeModal(classId) {
    if (!classId) return;
    const classData = state.get('allSchoolClasses').find(c => c.id === classId);
    if (!classData) return;
    const usage = getClassAssessmentUsage(classData);
    if (!usage.any) {
        showToast('This class does not use tests or dictations.', 'info');
        return;
    }
    const allowTypeSwitch = Boolean(usage.tests && usage.dictations);

    if (usage.tests) {
        const pendingTests = selectPendingTestsToLog(listScheduledAssessmentsNeedingGrades(classId));
        if (pendingTests.length > 0) {
            openPendingTestPrompt({
                classData,
                pendingTests,
                hasDictations: usage.dictations,
                onLogPending: (chosen) => {
                    openBulkLogModal(classId, 'test', {
                        allowTypeSwitch,
                        presetDate: chosen.presetDate,
                        presetTitle: chosen.title
                    });
                },
                onLogOther: () => {
                    const fallbackType = usage.dictations ? 'dictation' : 'test';
                    openBulkLogModal(classId, fallbackType, {
                        allowTypeSwitch,
                        skipPendingPrefill: true
                    });
                }
            });
            return;
        }
    }

    if (usage.tests && !usage.dictations) {
        openBulkLogModal(classId, 'test');
        return;
    }
    if (!usage.tests && usage.dictations) {
        openBulkLogModal(classId, 'dictation');
        return;
    }
    const last = recallTrialType(classId);
    const type = last === 'test' || last === 'dictation' ? last : 'dictation';
    openBulkLogModal(classId, type, { allowTypeSwitch: true });
}

/** The date button opens the paper calendar; the day stays inside the active school year. */
function setupBulkDatePicker(classId) {
    const chip = document.getElementById('bulk-trial-date-chip');
    const input = document.getElementById('bulk-trial-date');
    if (!chip || !input) return;
    const edge = (date) => (date ? formatYmdFromAnyDateString(date) : '');
    chip.onclick = () => import('./questDatePicker.js')
        .then((m) => m.openQuestDatePicker({
            trigger: chip, input, classId, mode: 'mark',
            min: edge(state.getActiveSchoolYearStartDate()), max: edge(state.getActiveSchoolYearEndDate())
        }))
        .catch((err) => {
            console.error('Trial date calendar failed to load:', err);
            showToast('The calendar could not open. Please try again.', 'error');
        });
}

export function openBulkLogModal(classId, type, options = {}) {
    const classData = state.get('allSchoolClasses').find((c) => c.id === classId);
    if (!classData) return;
    const assessmentScheme = getAssessmentSchemeForClass(classData, type);
    if (!isAssessmentSchemeEnabled(assessmentScheme)) {
        showToast(type === 'dictation' ? 'This class does not use dictations.' : 'This class does not use tests.', 'info');
        return;
    }
    const modal = document.getElementById('bulk-trial-modal');
    const isSwitch = !!options.carry;

    document.getElementById('bulk-trial-title').innerText = type === 'dictation' ? 'Log Dictation' : 'Log Test';
    document.getElementById('bulk-trial-subtitle').innerText = `${classData.logo} ${classData.name}`;
    if (!isSwitch) resetTrialBoard({ tabsFor: options.allowTypeSwitch ? type : null, scheme: assessmentScheme });
    else resetTrialBoard({ tabsFor: type, scheme: assessmentScheme });
    rememberTrialType(classId, type);

    const skipPendingPrefill = options.skipPendingPrefill === true || (isSwitch && modal.dataset.skipPendingPrefill === '1');
    const pendingCtx = type === 'test' && !skipPendingPrefill ? pickBulkTestLogContext(classId) : null;

    const dateInput = document.getElementById('bulk-trial-date');
    if (!isSwitch) {
        let initialDate =
            typeof options.presetDate === 'string' && options.presetDate.trim()
                ? formatYmdFromAnyDateString(options.presetDate.trim())
                : null;
        if (!initialDate && pendingCtx?.status && pendingCtx.initialDate) {
            initialDate = formatYmdFromAnyDateString(pendingCtx.initialDate);
        }
        if (!initialDate) initialDate = todayIsoDate();
        dateInput.value = initialDate;
    }
    setTrialDateDisplay(dateInput.value);

    const titleWrapper = document.getElementById('bulk-trial-title-wrapper');
    const titleInput = document.getElementById('bulk-trial-name');

    if (type === 'test') {
        titleWrapper.classList.remove('hidden');
        const presetTitle = typeof options.presetTitle === 'string' ? options.presetTitle.trim() : '';
        if (presetTitle) {
            titleInput.value = presetTitle;
        } else {
            const assignmentOnDate = getScheduledAssignmentForClassOnDate(classId, dateInput.value);
            const fallbackTitle = !skipPendingPrefill && pendingCtx?.status ? pendingCtx.suggestedTitle : '';
            titleInput.value = String(assignmentOnDate?.testData?.title || fallbackTitle || '').trim();
        }
    } else {
        titleWrapper.classList.add('hidden');
        titleInput.value = '';
    }

    dateInput.onchange = (e) => {
        setTrialDateDisplay(e.target.value);
        if (type === 'test') {
            const assn = getScheduledAssignmentForClassOnDate(classId, e.target.value);
            if (assn?.testData?.title || !titleInput.value.trim()) titleInput.value = String(assn?.testData?.title || '').trim();
        }
        // Keep the marks already written; attendance follows the new day's register.
        populateBulkTrialStudentRows(classId, type, assessmentScheme, e.target.value, { marks: readTrialSheet(), keepValues: true });
    };

    setupBulkDatePicker(classId);
    populateBulkTrialStudentRows(classId, type, assessmentScheme, dateInput.value, options.carry || null);
    titleInput.oninput = null;

    const tabs = document.getElementById('bulk-trial-type-switch');
    if (tabs) {
        tabs.onclick = (e) => {
            const tab = e.target.closest('.tl-tab');
            const next = tab?.dataset.trialType;
            if (!next || next === modal.dataset.type) return;
            const marks = readTrialSheet();
            const switchNow = () => openBulkLogModal(classId, next, {
                allowTypeSwitch: true,
                skipPendingPrefill,
                carry: { marks, keepAbsences: true }
            });
            const hasMarks = [...marks.values()].some((m) => !m.absent && m.value !== '');
            if (hasMarks) {
                modals.showModal(
                    `Switch to ${next === 'test' ? 'Test' : 'Dictation'}?`,
                    'The marks on this sheet will be cleared. Absences stay as they are.',
                    switchNow,
                    'Switch',
                    'Keep marking'
                );
            } else {
                switchNow();
            }
        };
    }

    document.getElementById('bulk-trial-close-btn').onclick = () => modals.hideModal('bulk-trial-modal');

    modal.dataset.classId = classId;
    modal.dataset.type = type;
    modal.dataset.gradingMode = assessmentScheme.mode;
    modal.dataset.skipPendingPrefill = skipPendingPrefill ? '1' : '';

    if (isSwitch) {
        const sheet = modal.querySelector('.tl-sheet');
        sheet?.classList.remove('tl-sheet--flip');
        void sheet?.offsetWidth;
        sheet?.classList.add('tl-sheet--flip');
        return;
    }
    modals.showAnimatedModal('bulk-trial-modal');
    focusTrialPen(type === 'test' && !titleInput.value.trim() ? titleInput : null);
}

// --- SINGLE EDIT MODAL ---

export function openSingleTrialEditModal(classId, trialId) {
    const score = (state.get('allWrittenScores') || []).find((s) => s.id === trialId) || trialMonths.find(trialId);
    if (!score) return;

    const classData = findScrollClass(classId);
    if (!classData) return;
    let assessmentScheme = getAssessmentSchemeForClass(classData, score.type);
    if (!isAssessmentSchemeEnabled(assessmentScheme) && score.gradingSnapshot) {
        assessmentScheme = normalizeAssessmentScheme(score.gradingSnapshot, score.gradingSnapshot);
    }

    const modal = document.getElementById('bulk-trial-modal');
    resetTrialBoard({ mode: 'edit', scheme: assessmentScheme, tip: '<span>Choose Absent and this mark is removed.</span>' });

    document.getElementById('bulk-trial-title').innerText = 'Correct a mark';
    document.getElementById('bulk-trial-subtitle').innerText = `${classData.logo || ''} ${classData.name}`.trim();

    const dateInput = document.getElementById('bulk-trial-date');
    dateInput.value = formatYmdFromAnyDateString(score.date);
    dateInput.onchange = (e) => setTrialDateDisplay(e.target.value);
    setTrialDateDisplay(dateInput.value);
    setupBulkDatePicker(classId);

    const titleWrapper = document.getElementById('bulk-trial-title-wrapper');
    const titleInput = document.getElementById('bulk-trial-name');

    if (score.type === 'test') {
        titleWrapper.classList.remove('hidden');
        titleInput.value = score.title || '';
    } else {
        titleWrapper.classList.add('hidden');
    }

    const listContainer = document.getElementById('bulk-student-list');
    listContainer.innerHTML = '';

    const student = state.get('allStudents').find(s => s.id === score.studentId);
    if (student) {
        const value = isUnmarkableScore(score)
            ? UNMARKABLE_VALUE
            : (score.scoreQualitative || (score.scoreNumeric !== null && score.scoreNumeric !== undefined ? String(score.scoreNumeric) : ''));
        listContainer.innerHTML = trialRowHtml({ student, scheme: assessmentScheme, value });
        listContainer.querySelector('.bulk-log-item').dataset.trialId = trialId;
        if (value !== '') {
            const was = assessmentScheme.mode === 'qualitative' || value === UNMARKABLE_VALUE ? value : `${value}/${Number(assessmentScheme.maxScore) || 100}`;
            listContainer.insertAdjacentHTML('afterbegin', `<p class="tl-was">It was <b>${esc(was)}</b></p>`);
        }
    }
    wireTrialSheet(listContainer);
    updateTrialTally();

    modal.dataset.classId = classId;
    modal.dataset.type = score.type;
    modal.dataset.gradingMode = assessmentScheme.mode;

    const saveBtn = document.getElementById('bulk-trial-save-btn');
    const newSaveBtn = saveBtn.cloneNode(true);
    saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);

    import('../db/actions/index.js').then(actions => {
        newSaveBtn.addEventListener('click', actions.handleBulkSaveTrial);
    });

    modals.showAnimatedModal('bulk-trial-modal');
    focusTrialPen();
    document.getElementById('bulk-trial-close-btn').onclick = () => modals.hideModal('bulk-trial-modal');
}


// --- MAKEUP ---

function openMakeupModal(classId, studentId, type, title) {
    const classData = state.get('allSchoolClasses').find(c => c.id === classId);
    const student = state.get('allStudents').find(s => s.id === studentId);
    if (!classData || !student) return;
    const assessmentScheme = getAssessmentSchemeForClass(classData, type);

    // Reuse the marking board, configured for one makeup line
    const modal = document.getElementById('bulk-trial-modal');
    resetTrialBoard({ mode: 'makeup', scheme: assessmentScheme, tip: '<span>The date is the day they sat it.</span>' });

    document.getElementById('bulk-trial-title').innerText = 'A second chance';
    document.getElementById('bulk-trial-subtitle').innerText = `${classData.logo || ''} ${classData.name} · ${type === 'dictation' ? 'Dictation' : 'Test'} makeup`.trim();

    const dateInput = document.getElementById('bulk-trial-date');
    dateInput.value = todayIsoDate();
    dateInput.onchange = (e) => setTrialDateDisplay(e.target.value);
    setTrialDateDisplay(dateInput.value);
    setupBulkDatePicker(classId);

    // Always show the title for a makeup, to confirm which trial it belongs to
    const titleWrapper = document.getElementById('bulk-trial-title-wrapper');
    const titleInput = document.getElementById('bulk-trial-name');
    titleWrapper.classList.remove('hidden');
    titleInput.value = title || '';

    const listContainer = document.getElementById('bulk-student-list');
    listContainer.innerHTML = trialRowHtml({ student, scheme: assessmentScheme, note: 'Taking makeup', lockAttendance: true });
    wireTrialSheet(listContainer);
    updateTrialTally();

    // Set modal datasets for saving
    modal.dataset.classId = classId;
    modal.dataset.type = type;
    modal.dataset.gradingMode = assessmentScheme.mode;
    modal.dataset.skipPendingPrefill = '';

    // Bind Save Button
    const saveBtn = document.getElementById('bulk-trial-save-btn');
    const newSaveBtn = saveBtn.cloneNode(true);
    saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);

    // We need to import handleBulkSaveTrial from actions to bind it
    import('../db/actions/index.js').then(actions => {
        newSaveBtn.addEventListener('click', actions.handleBulkSaveTrial);
    });

    // Show
    modals.showAnimatedModal('bulk-trial-modal');
    focusTrialPen();
    document.getElementById('bulk-trial-close-btn').onclick = () => modals.hideModal('bulk-trial-modal');
}
