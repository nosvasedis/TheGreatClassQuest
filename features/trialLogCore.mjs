// features/trialLogCore.mjs
// Pure markup + helpers for the Log New Trial marking board (no state, no DOM globals),
// so the app and the guidebook capture render the exact same rows.

import { heroFaceAttr } from '../ui/core/heroFace.mjs';
import { owlSvg, studySign } from './scholarStudyArt.mjs';

const esc = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** The mark for a trial that could not be marked at all (kept in step with UNMARKABLE_MARK in assessmentConfig.js). */
export const UNMARKABLE_VALUE = '?';

/** Keys that write the unmarkable mark in a score box: "?" and "-" mean the same thing. */
export const UNMARKABLE_KEYS = ['?', '-'];

/**
 * Cleans what was typed into a score box: only digits and one decimal point survive
 * (a comma becomes a point). "?" or "-" anywhere means "could not be marked".
 */
export function sanitizeScoreInput(raw) {
    const text = String(raw ?? '');
    if (UNMARKABLE_KEYS.some((key) => text.includes(key))) return { unmarkable: true, value: '' };
    let seenPoint = false;
    let value = '';
    for (const ch of text.replace(/,/g, '.')) {
        if (ch >= '0' && ch <= '9') value += ch;
        else if (ch === '.' && !seenPoint) {
            seenPoint = true;
            value += ch;
        }
    }
    return { unmarkable: false, value };
}

/** A typed score is valid only as a plain number from 0 up to the paper's maximum. */
export function parseTrialScore(raw, maxScore) {
    const text = String(raw ?? '').trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(text)) return { ok: false, reason: 'not-a-number' };
    const value = Number(text);
    const max = Number(maxScore) || 100;
    if (!Number.isFinite(value) || value < 0) return { ok: false, reason: 'not-a-number' };
    if (value > max) return { ok: false, reason: 'above-max', max };
    return { ok: true, value };
}

/** Ink colour family for a qualitative grade, by its normalized percent. */
export function gradeToneForPercent(pct) {
    const p = Number(pct) || 0;
    if (p >= 90) return 'emerald';
    if (p >= 65) return 'teal';
    if (p >= 40) return 'amber';
    return 'rose';
}

/** Numeric score band used for the red-pen colour of a typed score. */
export function numericBandFor(value, maxScore) {
    const v = parseFloat(value);
    if (Number.isNaN(v) || value === '' || value == null) return '';
    const max = Number(maxScore) || 100;
    if (v > max) return 'over';
    const p = Math.min(100, Math.max(0, Math.round((v / max) * 100)));
    if (p >= 80) return 'high';
    if (p >= 60) return 'good';
    if (p >= 40) return 'mid';
    if (p >= 20) return 'low';
    return 'fail';
}

/** "Today · Tue 29 Sep" style label for a yyyy-mm-dd value. */
export function trialDateLabel(isoDate, todayIso) {
    if (!isoDate) return '--/--/----';
    const [y, m, d] = String(isoDate).split('-').map(Number);
    if (!y || !m || !d) return '--/--/----';
    const date = new Date(y, m - 1, d);
    const pretty = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    if (todayIso && isoDate === todayIso) return `Today · ${pretty}`;
    if (todayIso) {
        const [ty, tm, td] = String(todayIso).split('-').map(Number);
        const diff = Math.round((new Date(ty, tm - 1, td) - date) / 86400000);
        if (diff === 1) return `Yesterday · ${pretty}`;
    }
    const sameYear = todayIso && String(todayIso).slice(0, 4) === String(y);
    return sameYear ? pretty : `${pretty} ${y}`;
}

/** What the present/absent button of a row shows. */
export const trialAttendHtml = (isAbsent) => `${studySign(isAbsent ? 'close' : 'check')}<span>${isAbsent ? 'Absent' : 'Present'}</span>`;

/**
 * Legend over the sheet: the score it is out of, or the grade stamps.
 * fill: the stamps are buttons that give the same mark to everyone still without one.
 * undo: how many marks the last press filled in ("Undo 6").
 */
export function trialScaleLegendHtml(scheme, { fill = false, undo = 0 } = {}) {
    if (!scheme) return '';
    if (scheme.mode === 'qualitative') {
        const stamps = (scheme.scale || [])
            .map((entry) => {
                const tone = `tl-legend__stamp tl-ink--${gradeToneForPercent(entry.normalizedPercent)}`;
                return fill
                    ? `<button type="button" class="${tone}" data-tl-fill="${esc(entry.label)}" title="Give ${esc(entry.label)} to everyone without a mark">${esc(entry.label)}</button>`
                    : `<span class="${tone}">${esc(entry.label)}</span>`;
            })
            .join('');
        if (!fill) return stamps;
        return `<span class="tl-legend__word">Give the rest</span>${stamps}${undo ? `<button type="button" class="tl-legend__undo" data-tl-undo>Undo ${undo}</button>` : ''}`;
    }
    const max = Number(scheme.maxScore) || 100;
    return `<span class="tl-legend__score">Marks out of <b>${max}</b></span>`;
}

/**
 * One student's line on the marking sheet.
 * Contract read by handleBulkSaveTrial: .bulk-log-item[data-student-id][data-trial-id?],
 * .toggle-absent-btn(.is-absent)[data-was-absent], .bulk-grade-input (value),
 * .is-unmarkable on the row when the teacher wrote "?" (read the mark with trialRowValue).
 */
export function trialRowHtml({ student, scheme, isAbsent = false, wasAbsent = isAbsent, value = '', note = '', lockAttendance = false }) {
    const unmarkable = !isAbsent && String(value ?? '') === UNMARKABLE_VALUE;
    const name = esc(student?.name || 'Student');
    const initial = esc((student?.name || '?').charAt(0).toUpperCase());
    const avatar = student?.avatar
        ? `<img src="${esc(student.avatar)}" alt="" loading="lazy" decoding="async" class="tl-row__avatar student-avatar">`
        : `<span${heroFaceAttr(student?.id)} class="tl-row__avatar tl-row__avatar--initial student-avatar" aria-hidden="true">${initial}</span>`;

    let gradeHtml;
    if (scheme?.mode === 'qualitative') {
        const stamps = (scheme.scale || []).map((entry) => {
            const active = !unmarkable && value && String(value) === String(entry.label);
            return `<button type="button" class="tl-stamp tl-ink--${gradeToneForPercent(entry.normalizedPercent)}${active ? ' active' : ''}"
                data-value="${esc(entry.label)}" aria-pressed="${active ? 'true' : 'false'}" ${isAbsent || unmarkable ? 'disabled' : ''}>${esc(entry.label)}</button>`;
        }).join('');
        gradeHtml = `
            <div class="tl-stamps" role="group" aria-label="Grade for ${name}">
                ${stamps}
                <input type="hidden" class="bulk-grade-input" value="${esc(value)}">
            </div>`;
    } else {
        const max = Number(scheme?.maxScore) || 100;
        const typed = unmarkable ? '' : value;
        const band = numericBandFor(typed, max);
        gradeHtml = `
            <label class="tl-score">
                <input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="6" class="tl-score__input bulk-grade-input bulk-grade-numeric"
                    placeholder="${unmarkable ? UNMARKABLE_VALUE : '–'}" data-max="${max}" value="${esc(typed)}" ${band ? `data-grade="${band}"` : ''}
                    aria-label="Score for ${name} out of ${max}" ${isAbsent || unmarkable ? 'disabled' : ''}>
                <span class="tl-score__max">/${max}</span>
            </label>`;
    }

    const attendance = lockAttendance
        ? `<button type="button" class="toggle-absent-btn hidden" tabindex="-1" aria-hidden="true" data-was-absent="false"></button>`
        : `<button type="button" class="tl-attend toggle-absent-btn${isAbsent ? ' is-absent' : ''}" data-was-absent="${wasAbsent ? 'true' : 'false'}"
                aria-pressed="${isAbsent ? 'true' : 'false'}" title="${isAbsent ? 'Mark present' : 'Mark absent'}">
                ${trialAttendHtml(isAbsent)}
            </button>`;

    const unmark = `<button type="button" class="tl-unmark${unmarkable ? ' active' : ''}" data-unmarkable-toggle
                aria-pressed="${unmarkable ? 'true' : 'false'}" ${isAbsent ? 'disabled' : ''}
                title="${unmarkable ? 'Clear the ?' : 'Unmarkable: write ? when this could not be marked'}"
                aria-label="Unmarkable (?) for ${name}">${UNMARKABLE_VALUE}</button>`;

    return `
        <div class="tl-row bulk-log-item${isAbsent ? ' absent' : ''}${unmarkable ? ' is-unmarkable' : ''}${value !== '' && value != null ? ' is-graded' : ''}" data-student-id="${esc(student?.id || '')}">
            <div class="tl-row__who">
                ${avatar}
                <div class="tl-row__id">
                    <p class="tl-row__name">${name}</p>
                    ${note ? `<span class="tl-row__note">${esc(note)}</span>` : attendance}
                    ${note ? attendance : ''}
                </div>
            </div>
            <div class="tl-row__grade grade-input-wrapper">${gradeHtml}${unmark}</div>
            <span class="tl-row__absent-stamp" aria-hidden="true">Absent</span>
        </div>`;
}

/** The one-line tip beside the legend; it depends on how this trial is graded. */
export function trialTipHtml(scheme) {
    const key = (k) => `<b class="tl-tip__key">${k}</b>`;
    const stamps = scheme?.mode === 'qualitative' ? (scheme.scale || []).length : 0;
    const first = stamps ? `<span>${key('1')}–${key(stamps)} stamp</span>` : `<span>${key('Enter')} next</span>`;
    return `${first}<span>${key('A')} absent</span><span>${key('?')} could not be marked</span>`;
}

/**
 * What a key does while the pen is on one row (null = the key keeps its normal meaning).
 * Numeric papers type their score; stamped papers choose the 1st, 2nd… stamp by its number.
 */
export function trialKeyAction(key, { stamps = 0 } = {}) {
    if (key === 'Enter' && !stamps) return { type: 'next' };
    if (key === 'ArrowDown') return { type: 'next' };
    if (key === 'ArrowUp') return { type: 'previous' };
    if (key === 'a' || key === 'A') return { type: 'absent' };
    if (UNMARKABLE_KEYS.includes(key)) return { type: 'unmarkable' };
    if (stamps && /^[1-9]$/.test(key) && Number(key) <= stamps) return { type: 'stamp', index: Number(key) - 1 };
    return null;
}

/** The mark a row holds: "?" when flagged unmarkable, else what was stamped or typed. */
export function trialRowValue({ unmarkable = false, value = '' } = {}) {
    return unmarkable ? UNMARKABLE_VALUE : String(value ?? '');
}

/** Counts for the live tally: graded (a "?" counts as marked) / unmarkable / present / absent. */
export function trialTally(rows) {
    let graded = 0;
    let unmarkable = 0;
    let absent = 0;
    let total = 0;
    rows.forEach((row) => {
        total += 1;
        if (row.absent) absent += 1;
        else if (row.value !== '' && row.value != null) {
            graded += 1;
            if (String(row.value) === UNMARKABLE_VALUE) unmarkable += 1;
        }
    });
    return { graded, unmarkable, absent, present: total - absent, total };
}

export function trialTallyText({ graded, unmarkable = 0, absent, present }) {
    let text = present === 0 ? 'Nobody present' : `${graded} of ${present} marked`;
    if (unmarkable) text += ` · ${unmarkable} unmarkable`;
    if (absent) text += ` · ${absent} absent`;
    return text;
}

/**
 * Live class average for a numeric paper ("Class average 14.6/20"), from the scores typed so far.
 * Blank, "?" and over-the-maximum boxes are left out. Empty string when nothing counts yet.
 */
export function trialAverageText(values = [], maxScore = 100) {
    const max = Number(maxScore) || 100;
    const nums = values
        .map((v) => String(v ?? '').trim().replace(',', '.'))
        .filter((v) => /^\d+(\.\d+)?$/.test(v))
        .map(Number)
        .filter((v) => v >= 0 && v <= max);
    if (!nums.length) return '';
    const avg = nums.reduce((sum, v) => sum + v, 0) / nums.length;
    const shown = Math.round(avg * 10) / 10;
    return `Class average ${shown}/${max}`;
}

/** Rows per column when the sheet shows two columns (the list fills down the left column first). */
export function trialColumnRows(count) {
    return Math.max(1, Math.ceil((Number(count) || 0) / 2));
}

function pendingLeafHtml(date, fallbackIso = '') {
    let d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
    if (!d && fallbackIso) {
        const [y, m, day] = String(fallbackIso).split('-').map(Number);
        if (y && m && day) d = new Date(y, m - 1, day);
    }
    if (!d) {
        return '<span class="ptp-leaf" aria-hidden="true"><b>?</b></span>';
    }
    return `<span class="ptp-leaf" aria-hidden="true">
        <small>${esc(d.toLocaleDateString('en-GB', { weekday: 'short' }))}</small>
        <b>${d.getDate()}</b>
        <small>${esc(d.toLocaleDateString('en-GB', { month: 'short' }))}</small>
    </span>`;
}

/**
 * Markup for the owl's letter shown before Log New Trial when a class
 * has one or more ungraded (pending) tests from today or an earlier lesson.
 */
export function pendingTestPromptHtml({ classData = {}, pendingTests = [], hasDictations = true, selectedIndex = 0 } = {}) {
    const list = Array.isArray(pendingTests) ? pendingTests : [];
    const multiple = list.length > 1;
    const safeIdx = Math.min(Math.max(0, Number(selectedIndex) || 0), Math.max(0, list.length - 1));
    const className = String(classData?.name || 'Class').trim();
    const classLogo = String(classData?.logo || '📜').trim();
    const heading = multiple ? `${list.length} tests are waiting for marks` : 'This test is waiting for its marks';
    const otherLabel = hasDictations ? 'Log something else' : 'Log a different test';

    const slipsHtml = list.map((item, idx) => {
        const selected = idx === safeIdx;
        const inner = `
            ${pendingLeafHtml(item.scheduledDate, item.presetDate)}
            <span class="ptp-slip__main">
                <span class="ptp-slip__meta">
                    <span class="ptp-slip__status">${esc(item.statusLabel || 'Ready to mark')}</span>
                    ${item.chipLabel ? `<span class="ptp-slip__chip">${esc(item.chipLabel)}</span>` : ''}
                </span>
                <strong class="ptp-slip__title">${esc(item.title || 'Scheduled Test')}</strong>
                ${item.dateLabel ? `<span class="ptp-slip__date">${esc(item.dateLabel)}</span>` : ''}
                ${item.curriculum ? `<span class="ptp-slip__topics"><b>Topics</b> ${esc(item.curriculum)}</span>` : ''}
            </span>
            ${multiple ? `<span class="ptp-slip__check" aria-hidden="true">${studySign('check')}</span>` : ''}`;
        if (multiple) {
            return `<button type="button" class="ptp-slip ptp-slip--pickable${selected ? ' is-selected' : ''}" data-ptp-index="${idx}" aria-pressed="${selected ? 'true' : 'false'}">${inner}</button>`;
        }
        return `<div class="ptp-slip" data-ptp-index="0">${inner}</div>`;
    }).join('');

    return `
        <div class="ptp-card pop-in" role="dialog" aria-modal="true" aria-labelledby="pending-test-prompt-title">
            <button type="button" class="tl-x" data-ptp-action="dismiss" aria-label="Close">${studySign('close')}</button>
            <div class="ptp-perch" aria-hidden="true">${owlSvg('letter')}<span class="ptp-perch__branch"></span></div>
            <div class="ptp-letter">
                <p class="ptp-class"><span aria-hidden="true">${esc(classLogo)}</span><span>${esc(className)}</span></p>
                <h2 id="pending-test-prompt-title" class="ptp-title">${esc(heading)}</h2>
                <div class="ptp-slips" role="${multiple ? 'radiogroup' : 'group'}" aria-label="Pending tests">${slipsHtml}</div>
                <div class="ptp-actions">
                    <button type="button" class="tl-btn tl-btn--save" data-ptp-action="log">${studySign('pen')}<span>Mark this test</span></button>
                    <button type="button" class="tl-btn tl-btn--ghost" data-ptp-action="other"><span>${esc(otherLabel)}</span></button>
                </div>
            </div>
        </div>`;
}
