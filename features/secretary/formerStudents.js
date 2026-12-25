// features/secretary/formerStudents.js — students who have left the school.
// Leaving is a reversible status: the record, stars, grades and notes all stay,
// the student simply drops off every live roster. Only "Delete forever" erases data.
import * as state from '../../state.js';
import { db, collection, query, where, getDocs } from '../../firebase.js';
import { showToast, showUndoToast } from '../../ui/effects.js';
import { markStudentLeftSchool, restoreFormerStudent, purgeStudent } from '../../utils/adminRuntime.js';
import { escapeHtml, setBusyState } from '../roles/shared.js';
import { byName, liveSchoolClasses, renderOfficeAvatar } from './helpers.js';
import { openOfficeModal, closeOfficeModal, releaseOfficeScrollLock } from './officeModal.js';
import { classChoice, factList, glyph, officeObject, whoLine, windowShell } from './parts.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';

const DIALOG_ID = 'secretary-office-dialog';
const UNDO_ID = 'secretary-undo-bar';
const UNDO_MS = 9000;

export const LEAVE_REASONS = Object.freeze([
    { key: 'moved', label: 'Moved away', stamp: 'Moved away', hint: 'Changed school or left the area.', object: 'suitcase', tone: 'sky' },
    { key: 'graduated', label: 'Graduated', stamp: 'Graduated', hint: 'Finished their studies with us.', object: 'cap', tone: 'amber' },
    { key: 'other', label: 'Other reason', stamp: 'Left', hint: 'Paused, stopped lessons, or anything else.', object: 'door', tone: 'slate' }
]);

export function reasonMeta(key) {
    return LEAVE_REASONS.find((item) => item.key === key) || LEAVE_REASONS[2];
}

let cache = { status: 'idle', items: [], error: '' };
let inflight = null;
let onChange = null;
const dialog = { mode: null, studentId: null, reason: 'moved', note: '', target: 'former', classId: '', typed: '' };

export function setFormerStudentsListener(fn) {
    onChange = typeof fn === 'function' ? fn : null;
}

function notify() {
    onChange?.();
}

// Other office dialogs (moves, placements) share the same "records changed" repaint.
export function notifyRecordsChanged() {
    notify();
}

function toMillis(value) {
    if (!value) return 0;
    if (typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value.toDate === 'function') return value.toDate().getTime();
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatLeftDate(value) {
    const ms = toMillis(value);
    if (!ms) return 'Date not recorded';
    return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function sortFormer(items) {
    return items.slice().sort((a, b) => toMillis(b.leftSchoolAt) - toMillis(a.leftSchoolAt)
        || String(a.name || '').localeCompare(String(b.name || '')));
}

export function getFormerStudents() {
    return cache;
}

/** Guidebook capture and local previews only: fill the former-students file without Firestore. */
export function previewFormerStudents(items = []) {
    cache = { status: 'ready', items: sortFormer(items), error: '' };
}

export function loadFormerStudents({ force = false } = {}) {
    if (inflight) return inflight;
    if (!force && cache.status === 'ready') return Promise.resolve(cache);
    cache = { ...cache, status: cache.status === 'ready' ? 'ready' : 'loading', error: '' };
    inflight = getDocs(query(
        collection(db, `${PUBLIC_DATA_PATH}/students`),
        where('enrollmentStatus', '==', 'inactive')
    ))
        .then((snapshot) => {
            const items = (snapshot?.docs || []).map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
            cache = { status: 'ready', items: sortFormer(items), error: '' };
        })
        .catch((error) => {
            console.error('Could not load former students:', error);
            cache = { ...cache, status: 'error', error: error?.message || 'Could not load former students.' };
        })
        .finally(() => {
            inflight = null;
            notify();
        });
    return inflight;
}

function upsertFormer(record) {
    const rest = cache.items.filter((item) => item.id !== record.id);
    cache = { ...cache, status: 'ready', items: sortFormer([record, ...rest]) };
}

function dropFormer(studentId) {
    cache = { ...cache, items: cache.items.filter((item) => item.id !== studentId) };
}

function classById(classId) {
    return (state.get('allSchoolClasses') || []).find((item) => item.id === classId) || null;
}

function liveClassById(classId) {
    return liveSchoolClasses().find((item) => item.id === classId && item.createdBy?.uid) || null;
}

function studentById(studentId) {
    return (state.get('allStudents') || []).find((item) => item.id === studentId) || null;
}

function formerById(studentId) {
    return cache.items.find((item) => item.id === studentId) || null;
}

// ── Undo bar ────────────────────────────────────────────────────────────────

export function showUndoBar(message, onUndo) {
    showUndoToast(escapeHtml(message), onUndo, { key: UNDO_ID, duration: UNDO_MS });
}

// ── Core actions (each one is the undo of the other) ───────────────────────

async function leaveSchool(student, { reason, note }) {
    const classData = classById(student.classId);
    await markStudentLeftSchool({ studentId: student.id, reason, note });
    state.setAllStudents((state.get('allStudents') || []).filter((item) => item.id !== student.id));
    upsertFormer({
        ...student,
        enrollmentStatus: 'inactive',
        classId: null,
        leftReason: reason,
        leftNote: note || '',
        formerClassId: student.classId || student.formerClassId || null,
        formerClassName: classData?.name || student.formerClassName || '',
        formerTeacher: student.createdBy || null,
        formerEnrollmentStatus: student.enrollmentStatus || 'active',
        leftSchoolAt: new Date().toISOString()
    });
    notify();
}

async function bringBack(former, { classId = '', toPlacement = false } = {}) {
    const result = await restoreFormerStudent({ studentId: former.id, classId: classId || undefined, toPlacement });
    const seatedClass = result?.placement === 'class' ? classById(result.classId) : null;
    const { leftReason, leftNote, leftSchoolAt, purgeAfterAt, formerEnrollmentStatus, ...rest } = former;
    const restored = {
        ...rest,
        activeSchoolYearKey: state.getActiveSchoolYearKey?.() || former.activeSchoolYearKey,
        enrollmentStatus: seatedClass ? 'active' : 'pendingPlacement',
        classId: seatedClass ? seatedClass.id : null,
        createdBy: seatedClass?.createdBy || former.createdBy
    };
    const others = (state.get('allStudents') || []).filter((item) => item.id !== former.id);
    state.setAllStudents([...others, restored].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))));
    dropFormer(former.id);
    notify();
    return { restored, seatedClass };
}

// ── Dialog ─────────────────────────────────────────────────────────────────

function ensureDialog() {
    let modal = document.getElementById(DIALOG_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = DIALOG_ID;
    modal.className = 'office-dialog so-veil hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'office-dialog-title');
    modal.innerHTML = windowShell({ id: 'office-dialog', closeAttr: 'data-office-dialog-close', object: 'suitcase' });
    document.body.appendChild(modal);
    modal.addEventListener('click', handleDialogClick);
    modal.addEventListener('input', (event) => {
        if (event.target.id === 'office-leave-note') dialog.note = event.target.value;
        if (event.target.id === 'office-delete-typed') {
            dialog.typed = event.target.value;
            modal.querySelector('[data-office-confirm-delete]').disabled = !typedNameMatches();
        }
    });
    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeDialog();
    });
    return modal;
}

function closeDialog() {
    const modal = document.getElementById(DIALOG_ID);
    closeOfficeModal(modal, { onClosed: releaseOfficeScrollLock });
}

function studentSummary(record, { classData } = {}) {
    const line = classData
        ? `${classData.name} · ${classData.createdBy?.name || 'Teacher'}`
        : record.enrollmentStatus === 'pendingPlacement' ? 'Waiting for a class this year' : record.enrollmentStatus === 'inactive' ? 'Former student, record kept' : 'No class';
    return whoLine({ avatar: renderOfficeAvatar(record, { size: 'lg' }), name: record.name, line: escapeHtml(line) });
}

function renderLeaveDialog() {
    const student = studentById(dialog.studentId);
    if (!student) return null;
    const classData = classById(student.classId);
    return {
        object: reasonMeta(dialog.reason).object,
        title: `${student.name} is leaving`,
        subtitle: 'Choose why. Nothing is deleted, and you can bring them back at any time.',
        body: `
            ${studentSummary(student, { classData })}
            <div class="so-picks so-picks--3" role="group" aria-label="Reason for leaving">
                ${LEAVE_REASONS.map((reason) => `
                    <button type="button" class="so-pick${dialog.reason === reason.key ? ' is-selected' : ''}" data-office-reason="${reason.key}" aria-pressed="${dialog.reason === reason.key}">
                        ${officeObject(reason.object)}<strong>${escapeHtml(reason.label)}</strong><small>${escapeHtml(reason.hint)}</small>
                    </button>`).join('')}
            </div>
            <label class="so-field"><span>Note for the record <em>optional</em></span>
                <textarea id="office-leave-note" class="so-input" maxlength="240" rows="2" placeholder="e.g. Moved to Thessaloniki in October">${escapeHtml(dialog.note)}</textarea>
            </label>
            ${factList([
                ['arrow', `Leaves ${classData ? `the ${escapeHtml(classData.name)}` : 'every'} roster, and every classroom list.`],
                ['check', 'Keeps stars, grades, notes and history on file.'],
                ['power', 'Family app access pauses until they return.'],
                ['renew', 'Find them later under Former students to bring them back.']
            ])}`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-office-dialog-close>Cancel</button>
            <button type="button" class="so-btn so-btn--blue" data-office-confirm-leave>Mark as left</button>`
    };
}

function renderReturnDialog() {
    const former = formerById(dialog.studentId);
    if (!former) return null;
    const formerClass = liveClassById(former.formerClassId);
    const classes = liveSchoolClasses().filter((item) => item.createdBy?.uid).slice().sort(byName);
    const meta = reasonMeta(former.leftReason);
    const option = (key, object, title, detail) => `
        <button type="button" class="so-pick${dialog.target === key ? ' is-selected' : ''}" data-office-return-target="${key}" aria-pressed="${dialog.target === key}">
            ${officeObject(object)}<strong>${title}</strong><small>${detail}</small>
        </button>`;
    return {
        object: 'door',
        title: `Bring ${former.name} back`,
        subtitle: `${meta.label} on ${formatLeftDate(former.leftSchoolAt)}${former.formerClassName ? ` from ${former.formerClassName}` : ''}. Their record is exactly as they left it.`,
        body: `
            ${studentSummary(former)}
            ${former.leftNote ? `<p class="so-quote">“${escapeHtml(former.leftNote)}”</p>` : ''}
            <div class="so-picks so-picks--3" role="group" aria-label="Where they go">
                ${formerClass ? option('former', 'desk', `Back to ${escapeHtml(formerClass.name)}`, `${escapeHtml(formerClass.createdBy?.name || 'Teacher')}'s class, the one they left`) : ''}
                ${classes.length ? option('class', 'chair', 'Choose a class', 'Straight into another class this year') : ''}
                ${option('placement', 'hourglass', 'Wait in Student placement', 'Seat them later with the other returning students')}
            </div>
            ${dialog.target === 'class' ? `
                <div class="so-seats" role="group" aria-label="Choose a class">
                    ${classes.map((item) => classChoice({ classData: item, attrs: `data-office-return-class="${escapeHtml(item.id)}"`, line: item.createdBy?.name || 'Teacher', selected: dialog.classId === item.id })).join('')}
                </div>` : ''}`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-office-dialog-close>Cancel</button>
            <button type="button" class="so-btn so-btn--blue" data-office-confirm-return ${dialog.target === 'class' && !dialog.classId ? 'disabled' : ''}>Bring back</button>`
    };
}

const typedNameMatches = () => dialog.typed.trim() === String(formerById(dialog.studentId)?.name || '').trim();

// The only thing in the Office that cannot be undone, so it looks like nothing else here.
function renderDeleteDialog() {
    const former = formerById(dialog.studentId);
    if (!former) return null;
    return {
        object: 'lock',
        title: `Delete ${former.name} forever?`,
        subtitle: 'This cannot be undone. Nobody can bring the record back, not even us.',
        body: `
            ${studentSummary(former)}
            <p class="so-stop">${glyph('alert')}<span>This erases the whole record: <strong>stars, grades, notes, messages, avatar and family access.</strong></span></p>
            <p class="so-hint">If they might come back one day, keep them as a former student instead.</p>
            <label class="so-field"><span>Type <b>${escapeHtml(former.name)}</b> to continue</span>
                <input type="text" id="office-delete-typed" class="so-input" autocomplete="off" spellcheck="false" value="${escapeHtml(dialog.typed)}">
            </label>`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-office-dialog-close>Keep the record</button>
            <button type="button" class="so-btn so-btn--red" data-office-confirm-delete ${typedNameMatches() ? '' : 'disabled'}>Delete forever</button>`
    };
}

const VIEWS = { leave: renderLeaveDialog, return: renderReturnDialog, delete: renderDeleteDialog };

function paintDialog() {
    const modal = ensureDialog();
    const view = VIEWS[dialog.mode]?.();
    if (!view) {
        closeDialog();
        return false;
    }
    modal.dataset.mode = dialog.mode;
    modal.querySelector('#office-dialog-object').innerHTML = officeObject(view.object);
    modal.querySelector('#office-dialog-title').textContent = view.title;
    modal.querySelector('#office-dialog-subtitle').textContent = view.subtitle;
    const body = modal.querySelector('#office-dialog-body');
    const { scrollTop } = body;
    body.innerHTML = view.body;
    body.scrollTop = scrollTop;
    modal.querySelector('#office-dialog-footer').innerHTML = view.footer;
    return true;
}

// A choice repaints the window; the keyboard stays on what was chosen.
function repaintOn(selector) {
    paintDialog();
    document.querySelector(`#${DIALOG_ID} ${selector}`)?.focus({ preventScroll: true });
}

function showDialog() {
    if (!paintDialog()) return;
    const modal = document.getElementById(DIALOG_ID);
    modal.querySelector('#office-dialog-body').scrollTop = 0;
    document.body.classList.add('placement-wizard-open');
    openOfficeModal(modal);
    requestAnimationFrame(() => (modal.querySelector('.so-pick.is-selected, #office-delete-typed') || modal.querySelector('[data-office-dialog-close]'))?.focus({ preventScroll: true }));
}

export function openLeaveDialog(studentId) {
    if (!studentById(studentId)) return;
    Object.assign(dialog, { mode: 'leave', studentId, reason: 'moved', note: '' });
    showDialog();
}

export function openReturnDialog(studentId) {
    const former = formerById(studentId);
    if (!former) return;
    Object.assign(dialog, {
        mode: 'return',
        studentId,
        target: liveClassById(former.formerClassId) ? 'former' : 'placement',
        classId: ''
    });
    showDialog();
}

export function confirmDeleteFormer(studentId) {
    if (!formerById(studentId)) return;
    Object.assign(dialog, { mode: 'delete', studentId, typed: '' });
    showDialog();
}

async function runDelete(button) {
    const former = formerById(dialog.studentId);
    if (!former || !typedNameMatches()) return;
    try {
        setBusyState(button, true, 'Deleting...');
        await purgeStudent({ studentId: former.id });
        closeDialog();
        dropFormer(former.id);
        notify();
        showToast(`${former.name}'s record was deleted.`, 'success');
    } catch (error) {
        console.error('Could not delete former student:', error);
        showToast(error?.message || 'Could not delete that record.', 'error');
        setBusyState(button, false);
        button.disabled = false;
    }
}

async function runLeave(button) {
    const student = studentById(dialog.studentId);
    if (!student) return;
    const snapshot = { ...student };
    const reason = dialog.reason;
    const note = String(dialog.note || '').trim();
    try {
        setBusyState(button, true, 'Filing...');
        await leaveSchool(snapshot, { reason, note });
        closeDialog();
        showUndoBar(`${snapshot.name} moved to Former students.`, async () => {
            const former = formerById(snapshot.id);
            if (!former) return;
            const back = snapshot.enrollmentStatus === 'pendingPlacement'
                ? await bringBack(former, { toPlacement: true })
                : await bringBack(former, { classId: snapshot.classId });
            showToast(`${snapshot.name} is back${back.seatedClass ? ` in ${back.seatedClass.name}` : ' in Student placement'}.`, 'success');
        });
    } catch (error) {
        console.error('Could not mark student as left:', error);
        showToast(error?.message || 'Could not update that student.', 'error');
        setBusyState(button, false);
    }
}

async function runReturn(button) {
    const former = formerById(dialog.studentId);
    if (!former) return;
    const snapshot = { ...former };
    const options = dialog.target === 'placement'
        ? { toPlacement: true }
        : { classId: dialog.target === 'class' ? dialog.classId : former.formerClassId };
    try {
        setBusyState(button, true, 'Bringing back...');
        const { seatedClass } = await bringBack(snapshot, options);
        closeDialog();
        const where = seatedClass ? `back in ${seatedClass.name}` : 'waiting in Student placement';
        showUndoBar(`${snapshot.name} is ${where}.`, async () => {
            const student = studentById(snapshot.id);
            if (!student) return;
            await leaveSchool(student, { reason: snapshot.leftReason || 'other', note: snapshot.leftNote || '' });
            showToast(`${snapshot.name} is back in Former students.`, 'info');
        });
    } catch (error) {
        console.error('Could not bring student back:', error);
        showToast(error?.message || 'Could not bring that student back.', 'error');
        setBusyState(button, false);
    }
}

function handleDialogClick(event) {
    const modal = document.getElementById(DIALOG_ID);
    if (event.target === modal || event.target.closest('[data-office-dialog-close]')) {
        closeDialog();
        return;
    }
    const reasonBtn = event.target.closest('[data-office-reason]');
    if (reasonBtn) {
        dialog.reason = reasonBtn.dataset.officeReason;
        repaintOn('.so-pick.is-selected');
        return;
    }
    const targetBtn = event.target.closest('[data-office-return-target]');
    if (targetBtn) {
        dialog.target = targetBtn.dataset.officeReturnTarget;
        if (dialog.target !== 'class') dialog.classId = '';
        repaintOn('.so-pick.is-selected');
        return;
    }
    const classBtn = event.target.closest('[data-office-return-class]');
    if (classBtn) {
        dialog.classId = classBtn.dataset.officeReturnClass;
        repaintOn('.so-seat.is-selected');
        return;
    }
    const leaveBtn = event.target.closest('[data-office-confirm-leave]');
    if (leaveBtn) {
        runLeave(leaveBtn);
        return;
    }
    const deleteBtn = event.target.closest('[data-office-confirm-delete]');
    if (deleteBtn && !deleteBtn.disabled) {
        runDelete(deleteBtn);
        return;
    }
    const returnBtn = event.target.closest('[data-office-confirm-return]');
    if (returnBtn && !returnBtn.disabled) runReturn(returnBtn);
}
