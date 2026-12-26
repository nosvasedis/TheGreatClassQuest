// /ui/modals/attendance.js
// Attendance: gathers one class's month from state, draws it (roll call or the whole month) with
// ui/modals/attendanceView.mjs and saves the teacher's taps. Rules: features/attendanceRegisterCore.mjs.
import '../../styles/attendance_register.css';
import classroomUrl from '../../assets/pages/at-classroom.webp';
import { emptyStateHtml } from '../emptyStateView.mjs';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { askConfirm, showAnimatedModal, showModal } from './base.js';
import { showToast } from '../effects.js';
import { playSound } from '../../audio.js';
import { fetchAttendanceForMonth } from '../../db/queries.js';
import { handleMarkAbsent } from '../../db/actions/index.js';
import { canUseFeature } from '../../utils/subscription.js';
import { showUpgradePrompt } from '../../utils/upgradePrompt.js';
import { getUpgradeMessage } from '../../config/tiers/features.js';
import { escapeHtml } from '../../utils/html.mjs';
import { morphInto } from '../../utils/domMorph.mjs';
import { getAwardLogMonthlyStarCredit } from '../../features/awardLogReasonMeta.js';
import { buildRegister, dayLabel, markKey, withMarks } from '../../features/attendanceRegisterCore.mjs';
import { attendanceRegisterHtml, classroomSceneHtml } from './attendanceView.mjs';

let refreshTimer = null;
let drawToken = 0;
let drawnMonth = '';
let picked = null;
let sort = 'name';
let look = 'roll';
let pastMonth = { key: '', records: [] };
const marks = new Map(); // taps the live listener has not confirmed yet

const modalEl = () => document.getElementById('attendance-chronicle-modal');
const contentEl = () => document.getElementById('attendance-chronicle-content');
const findClass = (classId) => (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
    || (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
const isOwnClass = (classId) => (state.get('allTeachersClasses') || []).some((c) => c.id === classId);

export function isLiveAttendanceChronicleOpen() {
    const modal = modalEl();
    return Boolean(modal && !modal.classList.contains('hidden') && modal.dataset.isLiveMonth === 'true' && modal.dataset.classId);
}

export function scheduleAttendanceChronicleRefresh() {
    if (!isLiveAttendanceChronicleOpen()) return;
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        const classId = isLiveAttendanceChronicleOpen() ? modalEl().dataset.classId : '';
        if (classId) renderAttendanceChronicle(classId).catch((error) => console.warn('Could not refresh Attendance Chronicle live view:', error));
    }, 90);
}

export async function openAttendanceChronicle(explicitClassId) {
    if (!canUseFeature('advancedAttendance')) {
        showUpgradePrompt('Pro', { message: getUpgradeMessage('Pro', 'advancedAttendance') });
        return;
    }
    const classId = (typeof explicitClassId === 'string' && explicitClassId) || state.get('globalSelectedClassId') || '';
    const classData = (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
    if (!classData) return;

    state.setAttendanceViewDate(new Date());
    picked = null;
    look = 'roll';
    drawnMonth = '';
    pastMonth = { key: '', records: [] };

    const scene = document.getElementById('attendance-chronicle-scene');
    if (scene && !scene.firstChild) scene.innerHTML = classroomSceneHtml(classroomUrl);
    document.getElementById('attendance-chronicle-class').textContent = `${classData.logo || ''} ${classData.name || ''}`.trim();
    contentEl().replaceChildren();
    wire();
    // Opened straight from Home, the live attendance may not have been asked for yet: without it
    // every hero would look present.
    import('../../db/listeners.js').then((m) => m.activateDataFeature('attendance')).catch((error) => console.warn('Attendance did not start:', error));
    const drawn = renderAttendanceChronicle(classId);
    showAnimatedModal('attendance-chronicle-modal');
    await drawn;
    showPicked(contentEl()); // only a window that is on the screen can be scrolled
}

/** Every day of the viewed month and the lessons held so far in it. */
function readMonth(classId, year, month, records) {
    const classes = state.get('allSchoolClasses');
    const overrides = state.get('allScheduleOverrides') || [];
    const holidays = state.get('schoolHolidayRanges') || [];
    const endDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const now = new Date();
    const days = [];
    const held = new Set();
    for (let date = new Date(year, month, 1); date.getMonth() === month; date = new Date(year, month, date.getDate() + 1)) {
        const key = utils.getDDMMYYYY(date);
        days.push({ key, date, insight: utils.getClassDayChronicleInsight(classId, date, classes, overrides, holidays, endDates) });
        if (date <= now && utils.doesClassMeetOnDate(classId, date, classes, overrides, holidays, endDates)) held.add(key);
    }
    // A day where attendance was taken counts too (a one-off lesson).
    const inMonth = new Set(days.map((d) => d.key));
    records.forEach((r) => { if (inMonth.has(r.date)) held.add(r.date); });
    return { days, lessonDates: days.map((d) => d.key).filter((key) => held.has(key)) };
}

export async function renderAttendanceChronicle(classId) {
    const content = contentEl();
    const modal = modalEl();
    if (!content || !modal) return;
    const token = ++drawToken;
    const viewDate = state.get('attendanceViewDate') || new Date();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const now = new Date();
    const editable = year === now.getFullYear() && month === now.getMonth();
    const monthKey = `${classId}|${year}-${month}`;
    modal.dataset.classId = classId || '';
    modal.dataset.isLiveMonth = editable ? 'true' : 'false';

    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    if (!findClass(classId) || !students.length) {
        content.innerHTML = `<div class="ar-body ar-body--empty">${emptyStateHtml({ icon: 'fa-clipboard-user', title: 'No heroes in this class yet', line: 'Add students to this class and each one shows up here.' })}</div>`;
        return;
    }

    let records;
    if (editable) {
        records = withMarks((state.get('allAttendanceRecords') || []).filter((r) => r.classId === classId), marks);
    } else {
        if (pastMonth.key !== monthKey) {
            content.classList.add('is-loading');
            const fetched = await fetchAttendanceForMonth(classId, year, month + 1);
            // Another month was chosen while this one loaded.
            if (token !== drawToken) return;
            pastMonth = { key: monthKey, records: fetched };
        }
        records = pastMonth.records;
    }
    content.classList.remove('is-loading');

    const start = state.getActiveSchoolYearStartDate();
    const model = buildRegister({ students, records, ...readMonth(classId, year, month, records), todayKey: utils.getDDMMYYYY(now), selected: picked, sort });
    picked = model.chosen?.key || null;
    const html = attendanceRegisterHtml(model, {
        editable,
        look,
        monthName: viewDate.toLocaleString('en-GB', { month: 'long', year: 'numeric' }),
        canGoBack: Boolean(start) && new Date(year, month, 1) > new Date(start.getFullYear(), start.getMonth(), 1),
        canGoForward: new Date(year, month + 1, 1) <= now,
    });
    if (drawnMonth === monthKey) {
        morphInto(content, html, { keepClasses: ['just-lit', 'just-away'] });
        return;
    }
    drawnMonth = monthKey;
    content.innerHTML = html;
    showPicked(content);
}

/** A long month: the chosen lesson is brought into sight. */
function showPicked(content) {
    for (const [box, at] of [['.ar-stops', '.ar-stop.is-picked'], ['.ar-sheet__scroll', 'thead .is-picked']]) {
        const road = content.querySelector(box); const stop = content.querySelector(at);
        if (road && stop) road.scrollLeft += stop.getBoundingClientRect().left - road.getBoundingClientRect().left - road.clientWidth / 2;
    }
}

const redraw = () => renderAttendanceChronicle(modalEl()?.dataset.classId);

function wire() {
    const content = contentEl();
    if (content.dataset.wired) return;
    content.dataset.wired = 'true';
    content.addEventListener('click', (event) => {
        const btn = event.target.closest('button');
        if (!btn || btn.disabled) return;
        const { arMonth, arDay, arSort, arHero, arDate, arChange, arLook } = btn.dataset;
        if (arMonth) changeMonth(Number(arMonth));
        else if (arLook) { look = arLook; redraw().then(() => showPicked(content)); }
        else if (arHero) toggleMark(arHero, arDate);
        else if (arChange) lessonDidNotHappen(arChange);
        else if (arSort) { sort = arSort; redraw(); }
        else if (arDay) { picked = arDay; redraw(); }
    });
    // Arrow keys walk the month, mark by mark.
    content.addEventListener('keydown', (event) => {
        const cell = event.target.closest('.ar-mark')?.closest('td');
        const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
        if (!cell || !step) return;
        const row = cell.parentElement.parentElement.children[cell.parentElement.sectionRowIndex + step[0]];
        const next = row?.children[cell.cellIndex + step[1]]?.querySelector('.ar-mark');
        if (!next) return;
        event.preventDefault();
        next.focus();
    });
}

function changeMonth(delta) {
    const from = state.get('attendanceViewDate') || new Date();
    state.setAttendanceViewDate(new Date(from.getFullYear(), from.getMonth() + delta, 1));
    picked = null;
    redraw();
}

/** Stars this hero earned that day: an absence takes them back, so the teacher is asked first. */
function starsEarnedOn(studentId, date) {
    return (state.get('allAwardLogs') || [])
        .filter((l) => l.studentId === studentId && l.date === date)
        .reduce((sum, l) => sum + getAwardLogMonthlyStarCredit(l), 0);
}

async function toggleMark(studentId, date) {
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    const key = markKey(studentId, date);
    // One save at a time for each hero.
    if (!student || (marks.has(key) && marks.get(key).savedAt == null)) return;
    const records = withMarks((state.get('allAttendanceRecords') || []), marks);
    const absent = !records.some((r) => r.studentId === studentId && r.date === date);

    const stars = absent ? starsEarnedOn(studentId, date) : 0;
    if (stars > 0) {
        const count = `${stars} star${stars === 1 ? '' : 's'}`;
        const ok = await askConfirm({
            title: 'Take the stars back?',
            message: `<b>${escapeHtml(student.name)}</b> earned <b>${count}</b> on ${escapeHtml(dayLabel(date))}. Marking them away takes ${stars === 1 ? 'it' : 'them'} back, and marking them here again does not return ${stars === 1 ? 'it' : 'them'}.`,
            confirmText: 'Mark away',
            cancelText: 'Keep as here',
        });
        if (!ok) return;
    }

    playSound('click');
    const mark = { studentId, date, absent };
    marks.set(key, mark);
    picked = date;
    await redraw();
    const lamp = contentEl()?.querySelector(`:is(.ar-hero, .ar-mark)[data-morph-key="${CSS.escape(key)}"]`);
    if (lamp) {
        lamp.classList.add(absent ? 'just-away' : 'just-lit');
        lamp.addEventListener('animationend', () => lamp.classList.remove('just-away', 'just-lit'), { once: true });
    }
    // Answers undefined (and says so itself) when the save fails.
    const saved = await handleMarkAbsent(studentId, student.classId, absent, date, { silent: true }).catch(() => {
        showToast('Failed to update attendance.', 'error');
    });
    if (saved) mark.savedAt = Date.now(); else marks.delete(key);
    scheduleAttendanceChronicleRefresh();
}

function lessonDidNotHappen(date) {
    const classId = modalEl()?.dataset.classId;
    // The Lesson Change slip: why it didn't happen (you, the class, or the whole school
    // closed), a make-up day, and the test moved, all in one place.
    if (isOwnClass(classId)) {
        import('./lessonChange.js').then((m) => m.openLessonChange({
            classId,
            missedDate: date,
            onSaved: () => setTimeout(() => renderAttendanceChronicle(classId), 400),
        }));
        return;
    }
    showModal(
        'No lesson on this day?',
        `<p class="mb-4"><b>${escapeHtml(dayLabel(date))}</b> leaves the register and nobody is counted away.</p>
        <label class="flex items-center justify-center gap-3 cursor-pointer"><input type="checkbox" id="holiday-checkbox"><span>The whole school was closed (all classes)</span></label>`,
        () => {
            const isGlobal = Boolean(document.getElementById('holiday-checkbox')?.checked);
            import('../../db/actions/index.js').then((actions) => actions.handleRemoveAttendanceColumn(classId, date, isGlobal));
        },
        'Remove the day'
    );
}
