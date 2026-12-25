// features/secretary/studentDesk.js — what the Secretary can do from a student's passport:
// keep office notes on the student's file, and move (or seat) the student in a class.
// Both open as office dialogs with the Office's own open/close motion.
import * as state from '../../state.js';
import { showToast } from '../../ui/effects.js';
import { allocateReturningStudents, transferStudentToClass } from '../../utils/adminRuntime.js';
import { saveOfficeNote, deleteOfficeNote } from '../../db/actions/officeNotes.js';
import { escapeHtml, setBusyState } from '../roles/shared.js';
import { byName, liveSchoolClasses, renderOfficeAvatar } from './helpers.js';
import { classChoice, factList, glyph, officeObject, whoLine, windowShell } from './parts.js';
import { openOfficeModal, closeOfficeModal, releaseOfficeScrollLock } from './officeModal.js';
import { notifyRecordsChanged, showUndoBar } from './formerStudents.js';

const DIALOG_ID = 'secretary-student-desk';

export const OFFICE_NOTE_KINDS = Object.freeze([
    { key: 'Family', label: 'Family', object: 'phone', tone: 'sky' },
    { key: 'Health', label: 'Health', object: 'medkit', tone: 'rose' },
    { key: 'Admin', label: 'Fees & forms', object: 'coin', tone: 'amber' },
    { key: 'General', label: 'General', object: 'pin', tone: 'slate' }
]);

const desk = { mode: null, studentId: null, classId: '', kind: 'Family', text: '', editingId: '', confirmDeleteId: '' };
let unsubscribeNotes = null;

// ── Lookups ────────────────────────────────────────────────────────────────

function studentById(studentId) {
    return (state.get('allStudents') || []).find((item) => item.id === studentId) || null;
}

function classById(classId) {
    return (state.get('allSchoolClasses') || []).find((item) => item.id === classId) || null;
}

function isWaiting(student) {
    return student?.enrollmentStatus === 'pendingPlacement' || !classById(student?.classId);
}

function kindMeta(key) {
    return OFFICE_NOTE_KINDS.find((item) => item.key === key) || OFFICE_NOTE_KINDS[3];
}

function toDate(value) {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function noteDate(note) {
    return toDate(note.createdAt) || toDate(note.updatedAt) || new Date();
}

export function isOfficeNote(note) {
    return note?.authorRole === 'office';
}

export function getStudentNotes(studentId) {
    const notes = (state.get('allHeroChronicleNotes') || [])
        .filter((note) => note.studentId === studentId)
        .sort((a, b) => noteDate(b) - noteDate(a));
    return {
        office: notes.filter(isOfficeNote),
        classroom: notes.filter((note) => !isOfficeNote(note))
    };
}

function teacherNameFor(teacherId) {
    if (!teacherId) return 'Teacher';
    const owned = (state.get('allSchoolClasses') || []).find((item) => item.createdBy?.uid === teacherId);
    return owned?.createdBy?.name || 'Teacher';
}

function studentLine(student) {
    const classData = classById(student.classId);
    if (classData) return escapeHtml(`${classData.name} · ${classData.createdBy?.name || 'Teacher'}`);
    return student.enrollmentStatus === 'pendingPlacement' ? 'Waiting for a class this year' : 'No class yet';
}

const summary = (student) => whoLine({ avatar: renderOfficeAvatar(student, { size: 'lg' }), name: student.name, line: studentLine(student) });

function formatDay(date) {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ── Notes view ─────────────────────────────────────────────────────────────

function renderOfficeNoteCard(note) {
    const meta = kindMeta(note.category);
    const id = escapeHtml(note.id);
    return `
        <article class="so-pinned so-pinned--${meta.tone}${desk.editingId === note.id ? ' is-editing' : ''}">
            <header>${officeObject(meta.object)}<strong>${escapeHtml(meta.label)}</strong><time>${escapeHtml(formatDay(noteDate(note)))}</time></header>
            <p>${escapeHtml(note.noteText || '')}</p>
            <footer>
                ${desk.confirmDeleteId === note.id ? `
                    <span>Delete this note?</span>
                    <button type="button" class="so-mini so-mini--text" data-desk-note-keep>Keep</button>
                    <button type="button" class="so-mini so-mini--text so-mini--red" data-desk-note-delete-yes="${id}">Delete</button>
                ` : `
                    <span>${escapeHtml(note.authorName || 'School office')}</span>
                    <button type="button" class="so-mini" data-desk-note-edit="${id}" aria-label="Edit note">${officeObject('pencil')}Edit</button>
                    <button type="button" class="so-erase" data-desk-note-delete="${id}" aria-label="Delete note">${glyph('trash')}</button>
                `}
            </footer>
        </article>`;
}

function renderClassroomNote(note) {
    return `
        <li><strong>${escapeHtml(teacherNameFor(note.teacherId))}</strong><small>${escapeHtml(note.category || 'General')} · ${escapeHtml(formatDay(noteDate(note)))}</small><p>${escapeHtml(note.noteText || '')}</p></li>`;
}

function renderNotesView() {
    const student = studentById(desk.studentId);
    if (!student) return null;
    const { office, classroom } = getStudentNotes(student.id);
    const editing = Boolean(desk.editingId);
    return {
        object: 'pin',
        title: `${student.name}'s notes`,
        subtitle: 'What the front desk should remember. Only the office sees the office notes.',
        body: `
            <div class="so-notes">
                <section class="so-notes__write${editing ? ' is-editing' : ''}" aria-label="${editing ? 'Edit note' : 'New note'}">
                    ${summary(student)}
                    <div class="so-chips" role="radiogroup" aria-label="What the note is about">
                        ${OFFICE_NOTE_KINDS.map((kind) => `
                            <button type="button" class="so-chip${desk.kind === kind.key ? ' is-active' : ''}" role="radio" aria-checked="${desk.kind === kind.key}" data-desk-kind="${kind.key}">${officeObject(kind.object)}${escapeHtml(kind.label)}</button>`).join('')}
                    </div>
                    <label class="so-field"><span>${editing ? 'Edit the note' : 'New note'}</span>
                        <textarea id="secretary-desk-note-text" class="so-input" rows="5" maxlength="600" placeholder="e.g. Mum called: Anna has a dentist appointment on Thursday">${escapeHtml(desk.text)}</textarea>
                    </label>
                    <div class="so-notes__save">
                        ${editing ? '<button type="button" class="so-btn so-btn--quiet" data-desk-note-cancel>Cancel edit</button>' : ''}
                        <button type="button" class="so-btn so-btn--blue" data-desk-note-save ${desk.text.trim() ? '' : 'disabled'}>${editing ? 'Update note' : 'Save note'}</button>
                    </div>
                </section>
                <div class="so-notes__read">
                    <section aria-label="Office notes on file">
                        <h4 class="so-h3">Office notes<b class="so-h3__calm">${office.length}</b></h4>
                        ${office.length ? `<div class="so-pins">${office.map(renderOfficeNoteCard).join('')}</div>` : '<p class="so-hint">No office notes yet. The first one you save appears here.</p>'}
                    </section>
                    <section aria-label="Notes from the classroom">
                        <h4 class="so-h3">From the teachers<b class="so-h3__calm">${classroom.length}</b></h4>
                        ${classroom.length ? `<ul class="so-classnotes">${classroom.map(renderClassroomNote).join('')}</ul>` : '<p class="so-hint">Teachers have not written notes about this student yet.</p>'}
                    </section>
                </div>
            </div>`,
        footer: ''
    };
}

// ── Move view ──────────────────────────────────────────────────────────────

function classSize(classId) {
    return (state.get('allStudents') || []).filter((item) => item.classId === classId && item.enrollmentStatus !== 'inactive').length;
}

function renderMoveView() {
    const student = studentById(desk.studentId);
    if (!student) return null;
    const waiting = isWaiting(student);
    const current = waiting ? null : classById(student.classId);
    const classes = liveSchoolClasses().filter((item) => item.createdBy?.uid);
    const homeLeague = current?.questLevel || student.previousQuestLevel || '';
    const leagues = [...new Set(classes.map((item) => item.questLevel || 'Other'))]
        .sort((a, b) => (a === homeLeague ? -1 : b === homeLeague ? 1 : String(a).localeCompare(String(b))));
    const target = classById(desk.classId);
    const chip = (item) => {
        const isCurrent = current?.id === item.id;
        return classChoice({
            classData: item,
            attrs: `data-desk-class="${escapeHtml(item.id)}"`,
            line: isCurrent ? 'Their class now' : `${item.createdBy?.name || 'Teacher'} · ${classSize(item.id)} students`,
            selected: desk.classId === item.id,
            disabled: isCurrent
        });
    };
    return {
        object: 'chair',
        title: waiting ? `Seat ${student.name} in a class` : `Move ${student.name}`,
        subtitle: waiting
            ? 'Pick the class they join this school year. Their teacher sees them straight away.'
            : 'Pick the class they move to. Their stars, gold, guild and notes go with them.',
        body: `
            ${summary(student)}
            ${classes.length ? leagues.map((league) => `
                <section class="so-seats__league" aria-label="${escapeHtml(league)}">
                    <h4 class="so-h3">${escapeHtml(league)}${league === homeLeague ? `<small>${waiting ? 'their league last year' : 'their league'}</small>` : ''}</h4>
                    <div class="so-seats">${classes.filter((item) => (item.questLevel || 'Other') === league).sort(byName).map(chip).join('')}</div>
                </section>`).join('') : '<p class="so-hint">There are no classes with a teacher this school year yet. Open one in Students &amp; Classes first.</p>'}
            ${factList([
                waiting ? ['arrow', 'Joins the class roster for this school year.'] : ['arrow', `Leaves ${escapeHtml(current?.name || 'their class')} and joins the new roster at once.`],
                ['check', 'Their guild stays the same. Guilds are for life.'],
                ['link', 'The family app and messages follow them to the new teacher.']
            ])}`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-desk-close>Cancel</button>
            <button type="button" class="so-btn so-btn--blue" data-desk-confirm-move ${target ? '' : 'disabled'}>${target ? `${waiting ? 'Seat in' : 'Move to'} ${escapeHtml(target.name)}` : 'Pick a class'}</button>`
    };
}

// ── Dialog shell ───────────────────────────────────────────────────────────

function ensureDialog() {
    let modal = document.getElementById(DIALOG_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = DIALOG_ID;
    modal.className = 'office-dialog so-veil so-veil--wide hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'secretary-desk-title');
    modal.innerHTML = windowShell({ id: 'secretary-desk', closeAttr: 'data-desk-close', object: 'pin' });
    document.body.appendChild(modal);
    modal.addEventListener('click', handleClick);
    modal.addEventListener('input', (event) => {
        if (event.target.id !== 'secretary-desk-note-text') return;
        desk.text = event.target.value;
        const save = modal.querySelector('[data-desk-note-save]');
        if (save) save.disabled = !desk.text.trim();
    });
    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeDesk();
    });
    return modal;
}

function paint({ keepScroll = false } = {}) {
    const modal = ensureDialog();
    const view = desk.mode === 'notes' ? renderNotesView() : renderMoveView();
    if (!view) {
        closeDesk();
        return false;
    }
    const body = modal.querySelector('#secretary-desk-body');
    const scrollTop = keepScroll ? body.scrollTop : 0;
    modal.dataset.mode = desk.mode;
    modal.querySelector('#secretary-desk-object').innerHTML = officeObject(view.object);
    modal.querySelector('#secretary-desk-title').textContent = view.title;
    modal.querySelector('#secretary-desk-subtitle').textContent = view.subtitle;
    body.innerHTML = view.body;
    modal.querySelector('#secretary-desk-footer').innerHTML = view.footer;
    body.scrollTop = scrollTop;
    return true;
}

function showDesk() {
    if (!paint()) return;
    const modal = document.getElementById(DIALOG_ID);
    document.body.classList.add('placement-wizard-open');
    openOfficeModal(modal);
    requestAnimationFrame(() => {
        const focusTarget = desk.mode === 'notes'
            ? modal.querySelector('#secretary-desk-note-text')
            : modal.querySelector('.so-seat:not([disabled])');
        (focusTarget || modal.querySelector('[data-desk-close]'))?.focus({ preventScroll: true });
    });
}

function closeDesk() {
    unsubscribeNotes?.();
    unsubscribeNotes = null;
    const modal = document.getElementById(DIALOG_ID);
    closeOfficeModal(modal, { onClosed: releaseOfficeScrollLock });
}

// ── Public entry points ────────────────────────────────────────────────────

export function openStudentNotes(studentId) {
    if (!studentById(studentId)) return;
    Object.assign(desk, { mode: 'notes', studentId, kind: 'Family', text: '', editingId: '', confirmDeleteId: '' });
    import('../../db/listeners.js')
        .then(({ ensureHeroChronicleNotesListener }) => ensureHeroChronicleNotesListener())
        .catch((error) => console.error('Could not load student notes:', error));
    unsubscribeNotes?.();
    unsubscribeNotes = state.subscribe('allHeroChronicleNotes', () => {
        if (desk.mode === 'notes' && !document.getElementById(DIALOG_ID)?.classList.contains('hidden')) paint({ keepScroll: true });
    });
    showDesk();
}

export function openStudentMove(studentId) {
    if (!studentById(studentId)) return;
    Object.assign(desk, { mode: 'move', studentId, classId: '' });
    showDesk();
}

// ── Actions ────────────────────────────────────────────────────────────────

function applyLocalPlacement(studentId, classData) {
    const students = (state.get('allStudents') || []).map((item) => (item.id === studentId
        ? { ...item, classId: classData.id, createdBy: classData.createdBy || item.createdBy, enrollmentStatus: 'active' }
        : item));
    state.setAllStudents(students);
    notifyRecordsChanged();
}

async function runMove(button) {
    const student = studentById(desk.studentId);
    const target = classById(desk.classId);
    if (!student || !target) return;
    const waiting = isWaiting(student);
    const previous = waiting ? null : classById(student.classId);
    try {
        setBusyState(button, true, waiting ? 'Seating...' : 'Moving...');
        if (student.enrollmentStatus === 'pendingPlacement') {
            await allocateReturningStudents({ classId: target.id, studentIds: [student.id] });
        } else {
            await transferStudentToClass({ studentId: student.id, classId: target.id });
        }
        applyLocalPlacement(student.id, target);
        closeDesk();
        if (previous) {
            showUndoBar(`${student.name} moved to ${target.name}.`, async () => {
                await transferStudentToClass({ studentId: student.id, classId: previous.id });
                applyLocalPlacement(student.id, previous);
                showToast(`${student.name} is back in ${previous.name}.`, 'success');
            });
        } else {
            showToast(`${student.name} now sits in ${target.name}.`, 'success');
        }
    } catch (error) {
        console.error('Could not move student:', error);
        showToast(error?.message || 'Could not move that student. Please try again.', 'error');
        setBusyState(button, false);
    }
}

async function runSaveNote(button) {
    const text = desk.text.trim();
    if (!text) return;
    try {
        setBusyState(button, true, 'Saving...');
        await saveOfficeNote({ studentId: desk.studentId, text, category: desk.kind, noteId: desk.editingId || null });
        showToast(desk.editingId ? 'Note updated.' : 'Note saved.', 'success');
        Object.assign(desk, { text: '', editingId: '', confirmDeleteId: '' });
        paint({ keepScroll: true });
    } catch (error) {
        console.error('Could not save office note:', error);
        showToast(error?.message || 'Could not save the note.', 'error');
        setBusyState(button, false);
    }
}

async function runDeleteNote(button, noteId) {
    try {
        setBusyState(button, true, 'Deleting...');
        await deleteOfficeNote(noteId);
        showToast('Note deleted.', 'success');
        if (desk.editingId === noteId) Object.assign(desk, { text: '', editingId: '' });
        desk.confirmDeleteId = '';
        paint({ keepScroll: true });
    } catch (error) {
        console.error('Could not delete office note:', error);
        showToast(error?.message || 'Could not delete the note.', 'error');
        setBusyState(button, false);
    }
}

function handleClick(event) {
    const modal = document.getElementById(DIALOG_ID);
    if (event.target === modal || event.target.closest('[data-desk-close]')) {
        closeDesk();
        return;
    }
    const classBtn = event.target.closest('[data-desk-class]');
    if (classBtn) {
        desk.classId = classBtn.dataset.deskClass;
        paint({ keepScroll: true });
        modal.querySelector('.so-seat.is-selected')?.focus({ preventScroll: true });
        return;
    }
    const confirmMove = event.target.closest('[data-desk-confirm-move]');
    if (confirmMove) {
        void runMove(confirmMove);
        return;
    }
    const kindBtn = event.target.closest('[data-desk-kind]');
    if (kindBtn) {
        desk.kind = kindBtn.dataset.deskKind;
        modal.querySelectorAll('[data-desk-kind]').forEach((btn) => {
            const on = btn === kindBtn;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        return;
    }
    const saveBtn = event.target.closest('[data-desk-note-save]');
    if (saveBtn) {
        void runSaveNote(saveBtn);
        return;
    }
    if (event.target.closest('[data-desk-note-cancel]')) {
        Object.assign(desk, { text: '', editingId: '', kind: 'Family' });
        paint({ keepScroll: true });
        return;
    }
    const editBtn = event.target.closest('[data-desk-note-edit]');
    if (editBtn) {
        const note = (state.get('allHeroChronicleNotes') || []).find((item) => item.id === editBtn.dataset.deskNoteEdit);
        if (!note) return;
        Object.assign(desk, { editingId: note.id, text: note.noteText || '', kind: kindMeta(note.category).key, confirmDeleteId: '' });
        paint();
        modal.querySelector('#secretary-desk-note-text')?.focus();
        return;
    }
    const deleteBtn = event.target.closest('[data-desk-note-delete]');
    if (deleteBtn) {
        desk.confirmDeleteId = deleteBtn.dataset.deskNoteDelete;
        paint({ keepScroll: true });
        return;
    }
    if (event.target.closest('[data-desk-note-keep]')) {
        desk.confirmDeleteId = '';
        paint({ keepScroll: true });
        return;
    }
    const deleteYes = event.target.closest('[data-desk-note-delete-yes]');
    if (deleteYes) void runDeleteNote(deleteYes, deleteYes.dataset.deskNoteDeleteYes);
}
