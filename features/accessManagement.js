import '../styles/desk.css';
import '../styles/teacher_settings.css';
import { classLogoHtml } from '../ui/classLogoRender.js';
import {
    db,
    doc,
    getDoc
} from '../firebase.js';
import * as state from '../state.js';
import { canUseFeature } from '../utils/subscription.js';
import { createParentAccess, deleteParentAccess, disableParentAccess, resetParentAccessPassword } from '../utils/adminRuntime.js';
import { showToast } from '../ui/effects.js';
import { showModal } from '../ui/modals/index.js';
import { friendlyActionError } from '../utils/friendlyErrors.js';
import { generateFamilyPassword, printClassQrSheet, printFamilySlips, suggestFamilyUsername } from './familyAccessKit.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { createLoginBook, studentOnPage } from './familyAccessCore.mjs';

const loadStudentPicker = () => import('./familyStudentPicker.js');

/** The student box and its styles, ready to draw. */
async function preparePicker() {
    const picker = await loadStudentPicker();
    await picker.loadFamilyPickerStyles().catch(() => {});
    return picker;
}


let selectedStudentId = '';
// The details just saved, kept only so the teacher can print the family's slip; never stored.
let lastIssued = null;
// The logins read so far. The student on the page is read first; the rest follow quietly for the list and the prints.
const logins = createLoginBook();
let lookupFailedFor = '';
let restLoading = null;

function setBusyState(button, isBusy, busyLabel, idleHtml = null) {
    if (!button) return;
    if (!button.dataset.idleHtml) {
        button.dataset.idleHtml = idleHtml || button.innerHTML;
    }
    button.disabled = isBusy;
    button.classList.toggle('opacity-70', isBusy);
    button.classList.toggle('cursor-wait', isBusy);
    button.innerHTML = isBusy
        ? `<i class="fas fa-spinner fa-spin mr-2"></i>${escapeHtml(busyLabel)}`
        : button.dataset.idleHtml;
}

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isFamilyAccessStudent(student) {
    const status = student?.enrollmentStatus || 'active';
    return status !== 'inactive';
}

function getManageableStudents() {
    const role = state.get('currentUserRole');
    const currentUserId = state.get('currentUserId');
    const students = (state.get('allStudents') || []).filter(isFamilyAccessStudent);
    if (role === 'secretary') return students;
    return students.filter((student) => student.createdBy?.uid === currentUserId);
}

const readLogin = async (studentId) => {
    const ticket = logins.ask(studentId);
    const snap = await getDoc(doc(db, `${PUBLIC_DATA_PATH}/parent_links`, studentId));
    return logins.put(studentId, snap.exists() ? { studentId, ...snap.data() } : null, ticket);
};

/** Every login that was not read yet, once: for the student list, the username ideas and the class prints. */
function loadOtherLogins() {
    return (restLoading ||= Promise.all(logins.missing(getManageableStudents().map((student) => student.id)).map(readLogin))
        .finally(() => { restLoading = null; }));
}

const onPage = () => studentOnPage({
    manageable: getManageableStudents(),
    all: state.get('allStudents') || [],
    askedId: selectedStudentId,
    classId: state.get('globalSelectedClassId') || ''
});

/** The student the buttons act on: always the one drawn on the page. */
function getSelectedStudent() {
    const { student, mine } = onPage();
    return mine ? student : null;
}

/** The parent-login card. Exported (with the links passed in) so the guidebook capture renders the real card. */
export function renderParentAccessCard(data = null) {
    const students = getManageableStudents().slice().sort((a, b) => a.name.localeCompare(b.name));
    const { student: selectedStudent, mine } = onPage();
    // Still looking it up: the student shows at once, and nothing can be pressed until their login is known.
    const waiting = !data && mine && !logins.has(selectedStudent?.id);
    data ||= { parentLinksByStudent: logins.links() };
    if (selectedStudent && (!mine || waiting)) return renderAccessCardWithoutLogin(selectedStudent, students, waiting);
    const link = selectedStudent ? data.parentLinksByStudent[selectedStudent.id] : null;

    const status = link ? String(link.status || 'active') : '';
    const statusTone = !link ? 'none' : status === 'active' ? 'active' : 'off';
    const statusLabel = !link ? 'No login yet' : status === 'active' ? 'This login works' : 'Switched off';
    const suggested = !link && selectedStudent
        ? suggestFamilyUsername(selectedStudent.name, Object.values(data.parentLinksByStudent || {}).map((item) => item.username))
        : '';
    const issued = lastIssued && selectedStudent && lastIssued.studentId === selectedStudent.id ? lastIssued : null;
    // The slip shows the password the family has: just set here, or kept with the login.
    const slip = issued || (link && status === 'active' && link.slipPassword ? { username: link.username, password: link.slipPassword } : null);

    return `
        <article class="ts-access">
            ${students.length ? `
                <div class="ts-access__who">
                    ${renderStudentPickerButton(selectedStudent, students.length, link)}
                    <div class="ts-keytag ts-keytag--${statusTone}">
                        <span class="ts-keytag__hole" aria-hidden="true"></span>
                        <span class="ts-keytag__icon" aria-hidden="true"><i class="fas ${link ? 'fa-key' : 'fa-hourglass-start'}"></i></span>
                        <span class="ts-keytag__text">
                            <span class="ts-keytag__status">${escapeHtml(statusLabel)}</span>
                            ${link
                                ? `<span class="ts-keytag__user">${escapeHtml(link.username)}</span>`
                                : '<span class="ts-keytag__user">This family cannot sign in yet.</span>'}
                        </span>
                    </div>
                </div>
                <div class="ts-access__form">
                    <p class="ts-access__lede">${!link ? 'Choose a username and a password, save, then print the slip for the family.' : status === 'active' ? 'To give a new password, type it below and press Set new password.' : 'The family cannot sign in now. Type a password and press Switch back on.'}</p>
                    <div class="ts-row ts-row--2">
                        <label class="ts-field" for="options-parent-username">
                            <span class="ts-label">Username</span>
                            <input id="options-parent-username" type="text" class="ts-input" value="${escapeHtml(link?.username || suggested)}" placeholder="e.g. maria.p" autocomplete="off">
                        </label>
                        <label class="ts-field" for="options-parent-password">
                            <span class="ts-label">Password</span>
                            <input id="options-parent-password" type="text" class="ts-input" placeholder="${link ? 'Type a new password' : 'At least 6 characters'}" autocomplete="off" autocapitalize="off" spellcheck="false">
                        </label>
                    </div>
                    ${slip ? `
                        <div class="ts-access__issued" role="status">
                            <span><i class="fas fa-circle-check" aria-hidden="true"></i> ${issued ? 'Ready' : 'Family login'}: <code>${escapeHtml(slip.username)}</code> / <code>${escapeHtml(slip.password)}</code></span>
                            <button type="button" id="options-parent-print-btn" class="ts-btn ts-btn--quiet bubbly-button"><i class="fas fa-print"></i> Print family slip</button>
                        </div>` : (link && status === 'active' ? `
                        <div class="ts-access__issued ts-access__issued--slip">
                            <span><i class="fas fa-receipt" aria-hidden="true"></i> This login was made before slips were saved. Type the password the family already has above, then print. Their password stays the same.</span>
                            <button type="button" id="options-parent-slip-btn" class="ts-btn ts-btn--quiet bubbly-button"><i class="fas fa-print"></i> Print family slip</button>
                        </div>` : '')}
                    <div class="ts-actions">
                        <button type="button" id="options-parent-suggest-btn" class="ts-btn ts-btn--quiet bubbly-button" title="Make an easy password"><i class="fas fa-dice"></i> Easy password</button>
                        <button type="button" id="options-parent-create-btn" class="ts-btn ts-btn--save bubbly-button"><i class="fas fa-check"></i> ${link ? 'Save this login' : 'Create the login'}</button>
                        <button type="button" id="options-parent-reset-btn" class="ts-btn ts-btn--quiet bubbly-button ${link ? '' : 'hidden'}"><i class="fas fa-rotate"></i> ${status === 'active' ? 'Set new password' : 'Switch back on'}</button>
                    </div>
                    <div class="ts-actions ts-actions--rare ${link ? '' : 'hidden'}">
                        <button type="button" id="options-parent-disable-btn" class="ts-btn ts-btn--text bubbly-button ${link && status === 'active' ? '' : 'hidden'}"><i class="fas fa-ban"></i> Switch off for now</button>
                        <button type="button" id="options-parent-delete-btn" class="ts-btn ts-btn--text ts-btn--danger bubbly-button ${link ? '' : 'hidden'}"><i class="fas fa-trash"></i> Delete this login</button>
                    </div>
                </div>
                ${renderQrSheetRow(students)}
            ` : '<div class="parent-empty ts-empty"><div class="ts-empty__icon" aria-hidden="true">👪</div><p class="ts-empty__text">Add students to a class first. Then you can give their families a login here.</p></div>'}
        </article>
    `;
}

function renderAccessCardWithoutLogin(student, students, waiting) {
    const failed = waiting && lookupFailedFor === student.id;
    const [title, line] = failed ? ['Could not look it up', 'Check the connection.']
        : waiting ? ['Looking up the login…', student.name]
            : ['Kept by the School Office', 'This teacher account cannot change it.'];
    return `
        <article class="ts-access"${waiting && !failed ? ' aria-busy="true"' : ''}>
            <div class="ts-access__who">
                ${renderStudentPickerButton(student, students.length, null)}
                <div class="ts-keytag ts-keytag--none${waiting && !failed ? ' is-looking' : ''}" role="status">
                    <span class="ts-keytag__hole" aria-hidden="true"></span>
                    <span class="ts-keytag__icon" aria-hidden="true"><i class="fas fa-key"></i></span>
                    <span class="ts-keytag__text">
                        <span class="ts-keytag__status">${title}</span>
                        <span class="ts-keytag__user">${escapeHtml(line)}</span>
                    </span>
                </div>
            </div>
            <div class="ts-access__form">
                ${failed ? `
                    <p class="ts-access__lede">The login of ${escapeHtml(student.name)} did not load, so nothing can be changed yet.</p>
                    <div class="ts-actions"><button type="button" id="options-parent-retry-btn" class="ts-btn ts-btn--save bubbly-button">Try again</button></div>`
        : waiting ? '<span class="ts-access__ghost" aria-hidden="true"></span><span class="ts-access__ghost ts-access__ghost--row" aria-hidden="true"></span><span class="ts-access__ghost ts-access__ghost--btn" aria-hidden="true"></span>'
            : `<p class="ts-access__lede">The School Office can make or change the login of ${escapeHtml(student.name)}. To work on another family, press the student box.</p>`}
            </div>
            ${renderQrSheetRow(students)}
        </article>`;
}

function pickerInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

/** The closed student picker: who is picked, their class and key colour. Opens the class roll (features/familyStudentPicker.js). */
function renderStudentPickerButton(student, total, link) {
    const classData = student ? classesById().get(student.classId) : null;
    const tone = !link ? 'none' : String(link.status || 'active') === 'active' ? 'active' : 'off';
    const face = student?.avatar
        ? `<span class="fsp-trigger__face"><img src="${escapeHtml(student.avatar)}" alt="" loading="lazy" decoding="async"></span>`
        : `<span class="fsp-trigger__face fsp-trigger__face--initials" aria-hidden="true">${escapeHtml(pickerInitials(student?.name))}</span>`;
    return `
        <div class="ts-field fsp-field">
            <span class="ts-label" id="fsp-label">Student</span>
            <button type="button" class="fsp-trigger" id="options-access-student-trigger" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="fsp-label fsp-trigger-name" title="Choose from ${total} students">
                ${face}
                <span class="fsp-trigger__text">
                    <span class="fsp-trigger__name" id="fsp-trigger-name">${escapeHtml(student?.name || 'Choose a student')}</span>
                    ${classData ? `<span class="fsp-trigger__class">${classLogoHtml(classData.logo || '📚')} ${escapeHtml(classData.name || '')}</span>` : ''}
                </span>
                <span class="fsp-dot fsp-dot--${tone}" aria-hidden="true"></span>
                <span class="fsp-trigger__open" aria-hidden="true"><i class="fas fa-chevron-down"></i></span>
            </button>
        </div>`;
}

function classesById() {
    const map = new Map();
    [...(state.get('allTeachersClasses') || []), ...(state.get('allSchoolClasses') || [])].forEach((item) => { if (item?.id && !map.has(item.id)) map.set(item.id, item); });
    return map;
}

/** One "print QR cards" button per class: every student's QR card on A4 with cut lines, for notebooks. */
function renderQrSheetRow(students) {
    const classes = classesById();
    const ids = [...new Set(students.map((student) => student.classId).filter((id) => classes.has(id)))]
        .sort((a, b) => String(classes.get(a).name || '').localeCompare(String(classes.get(b).name || '')));
    if (!ids.length) return '';
    return `
        <div class="ts-access__qr-sheets">
            <h3 class="ts-print__title">Print for a whole class</h3>
            <div class="ts-print">
            <p class="ts-access__lede"><strong><i class="fas fa-qrcode" aria-hidden="true"></i> QR cards for notebooks</strong>Every student on one A4 page, ready to cut. Each card opens the sign-in page with the username filled in.</p>
            <div class="ts-actions">
                ${ids.map((id) => {
                    const classData = classes.get(id);
                    return `<button type="button" class="ts-btn ts-btn--quiet bubbly-button" data-access-qr-sheet="${escapeHtml(id)}"><i class="fas fa-print"></i> ${classLogoHtml(classData.logo || '📚')} ${escapeHtml(classData.name || 'Class')}</button>`;
                }).join('')}
            </div>
            </div>
            <div class="ts-print">
            <p class="ts-access__lede"><strong><i class="fas fa-receipt" aria-hidden="true"></i> Family slips</strong>Username, password and a QR that signs the family straight in. Two slips on each A4 page.</p>
            <div class="ts-actions">
                ${ids.map((id) => {
                    const classData = classes.get(id);
                    return `<button type="button" class="ts-btn ts-btn--quiet bubbly-button" data-access-class-slips="${escapeHtml(id)}"><i class="fas fa-print"></i> ${classLogoHtml(classData.logo || '📚')} ${escapeHtml(classData.name || 'Class')}</button>`;
                }).join('')}
            </div>
            </div>
        </div>`;
}

function printOneSlip(student, username, password) {
    const classData = (state.get('allSchoolClasses') || state.get('allTeachersClasses') || []).find((item) => item.id === student.classId);
    return printFamilySlips({
        schoolName: state.get('schoolName') || '',
        slips: [{ studentName: student.name, className: classData?.name || '', username, password }]
    });
}

/** Every active family login of a class whose password is kept, as printed slips. */
async function printClassSlips(button) {
    const classId = button.dataset.accessClassSlips;
    const classData = classesById().get(classId);
    const students = getManageableStudents()
        .filter((student) => student.classId === classId)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (!await loginsReadyForPrint(button, students)) return;
    const active = students.map((student) => ({ student, link: logins.get(student.id) }))
        .filter(({ link }) => link && String(link.status || 'active') === 'active');
    const slips = active.filter(({ link }) => link.slipPassword).map(({ student, link }) => ({
        studentName: student.name, className: classData?.name || '', username: link.username, password: link.slipPassword
    }));
    const missing = active.length - slips.length;
    if (!slips.length) {
        showToast(active.length
            ? 'These logins were made before slips were saved. Open each student, type the family\'s password and print their slip once; after that the class slips include them.'
            : 'No family logins in this class yet.', 'info');
        return;
    }
    setBusyState(button, true, 'Preparing…');
    try {
        await printFamilySlips({ schoolName: state.get('schoolName') || '', slips });
        if (missing) showToast(`${missing} older ${missing === 1 ? 'login was' : 'logins were'} left out: open the student, type the family's password and print once.`, 'info');
    } catch (error) {
        console.error('Could not print the class slips:', error);
        showToast('Could not open printing. Try again.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

/** The class prints read the class's logins again: a paper must carry today's passwords. False (with a word to the teacher) when they did not load. */
async function loginsReadyForPrint(button, students) {
    setBusyState(button, true, 'Preparing…');
    try {
        await Promise.all(students.map((student) => readLogin(student.id)));
        return true;
    } catch (error) {
        console.error('Could not load the family logins:', error);
        showToast('The family logins did not load. Check the connection and try again.', 'error');
        return false;
    } finally {
        setBusyState(button, false);
    }
}

async function printQrSheetForClass(button) {
    const classId = button.dataset.accessQrSheet;
    const classData = classesById().get(classId);
    const students = getManageableStudents()
        .filter((student) => student.classId === classId)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (!students.length || !await loginsReadyForPrint(button, students)) return;
    setBusyState(button, true, 'Preparing…');
    try {
        await printClassQrSheet({
            schoolName: state.get('schoolName') || '',
            className: classData?.name || '',
            cards: students.map((student) => {
                const link = logins.get(student.id);
                return { studentName: student.name, username: link && String(link.status || 'active') === 'active' ? link.username : '' };
            })
        });
    } catch (error) {
        console.error('Could not print the QR cards:', error);
        showToast('Could not open printing. Try again.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

function drawAccessCard() {
    const container = document.getElementById('options-access-content');
    if (container) container.innerHTML = renderParentAccessCard();
    return container;
}

/** True while the teacher has typed something on the card: then nothing may redraw it under their hands. */
function isTyping() {
    const name = document.getElementById('options-parent-username');
    const password = document.getElementById('options-parent-password');
    return Boolean(password?.value) || Boolean(name && name.value !== name.defaultValue);
}

/** Reads one student's login again and redraws the card, unless the teacher has moved on to another student. */
async function refreshLogin(studentId) {
    await readLogin(studentId);
    if (onPage().student?.id === studentId) drawAccessCard();
}

/** An idea for a username can only avoid the names in use once they are all read. */
function freshenUsernameIdea() {
    const { student, mine } = onPage();
    const input = document.getElementById('options-parent-username');
    if (!mine || !input || logins.get(student.id) || input.value !== input.defaultValue || document.activeElement === input) return;
    const idea = suggestFamilyUsername(student.name, Object.values(logins.links()).map((item) => item.username));
    input.value = idea;
    input.defaultValue = idea;
}

/**
 * Shows the student at once, then their login, then quietly reads the other families' logins.
 * What was read before shows straight away and is checked again behind the page.
 */
export async function renderAccessCenterUi() {
    const container = document.getElementById('options-access-content');
    if (!container) return;
    if (!canUseFeature('parentAccess')) {
        container.innerHTML = `
            <div class="parent-empty ts-empty">Parent access is not included in this school's plan.</div>
        `;
        return;
    }

    (await preparePicker()).closeFamilyStudentPicker();
    const { student, mine } = onPage();
    // From here the page stays with this student, whatever class the header turns to.
    selectedStudentId = student?.id || '';
    if (lookupFailedFor === selectedStudentId) lookupFailedFor = '';
    drawAccessCard();
    if (student && mine) await lookUpLogin(student);
}

/** The login of the student on the page first, then the others. A teacher who moved on is never pulled back. */
async function lookUpLogin(student) {
    const known = logins.has(student.id);
    try {
        const changed = await readLogin(student.id);
        if (selectedStudentId === student.id && changed && !(known && isTyping())) drawAccessCard();
    } catch (error) {
        console.error('Could not look up the family login:', error);
        lookupFailedFor = student.id;
        if (selectedStudentId === student.id && !known) drawAccessCard();
        return;
    }
    // The list and the prints ask again themselves when this does not work now.
    await loadOtherLogins().then(freshenUsernameIdea).catch(() => {});
}

/** Picking a student redraws the card from the logins already loaded. */
function showPickedStudent(studentId) {
    selectedStudentId = studentId;
    lastIssued = null;
    drawAccessCard()?.querySelector('#options-access-student-trigger')?.focus({ preventScroll: true });
    const { student, mine } = onPage();
    if (mine) void lookUpLogin(student);
}

async function openStudentPicker(trigger) {
    trigger.setAttribute('aria-busy', 'true');
    try {
        const [{ openFamilyStudentPicker }] = await Promise.all([loadStudentPicker(), loadOtherLogins()]);
        // The card may have been redrawn while the logins came in.
        const button = document.getElementById('options-access-student-trigger');
        if (!button) return;
        await openFamilyStudentPicker({
            trigger: button,
            students: getManageableStudents(),
            classes: classesById(),
            links: logins.links(),
            selectedId: getSelectedStudent()?.id || '',
            onPick: showPickedStudent
        });
    } catch (error) {
        console.error('Could not open the student list:', error);
        showToast('Could not open the student list. Try again.', 'error');
    } finally {
        document.getElementById('options-access-student-trigger')?.removeAttribute('aria-busy');
    }
}

/** Turns the page to this student straight away, before Settings opens, so no other student is ever seen on it. */
export function openAccessCenterForStudent(studentId) {
    if (selectedStudentId !== studentId) lastIssued = null;
    selectedStudentId = studentId || '';
    if (document.querySelector('#options-access-content .ts-access')) drawAccessCard();
    else void preparePicker().catch(() => {}); // first visit: ready by the time the page shows
}

export function wireAccessCenterEvents() {
    document.getElementById('options-tab')?.addEventListener('click', async (event) => {
        const selectedStudent = getSelectedStudent();
        const currentLink = selectedStudent ? logins.get(selectedStudent.id) : null;

        if (event.target.closest('#options-parent-retry-btn')) {
            void renderAccessCenterUi();
            return;
        }

        const pickerTrigger = event.target.closest('#options-access-student-trigger');
        if (pickerTrigger) {
            void openStudentPicker(pickerTrigger);
            return;
        }

        if (event.target.closest('#options-parent-suggest-btn')) {
            const input = document.getElementById('options-parent-password');
            if (input) {
                input.value = generateFamilyPassword();
                input.focus();
                input.select();
            }
            return;
        }

        const classSlipsBtn = event.target.closest('[data-access-class-slips]');
        if (classSlipsBtn) {
            void printClassSlips(classSlipsBtn);
            return;
        }

        const qrSheetBtn = event.target.closest('[data-access-qr-sheet]');
        if (qrSheetBtn) {
            void printQrSheetForClass(qrSheetBtn);
            return;
        }

        if (event.target.closest('#options-parent-slip-btn')) {
            // An older login with no kept password: the teacher types the one the family already
            // has. Setting it again changes nothing for the family and keeps it for later slips.
            const button = event.target.closest('#options-parent-slip-btn');
            if (!selectedStudent || !currentLink) return;
            const input = document.getElementById('options-parent-password');
            const password = input?.value?.trim() || '';
            if (password.length < 6) {
                showToast('Type the password the family already has in the Password box, then press Print family slip.', 'info');
                input?.focus();
                return;
            }
            try {
                setBusyState(button, true, 'Preparing…');
                await resetParentAccessPassword({ studentId: selectedStudent.id, password });
                currentLink.slipPassword = password;
                lastIssued = { studentId: selectedStudent.id, username: currentLink.username, password };
                await printOneSlip(selectedStudent, currentLink.username, password);
                await refreshLogin(selectedStudent.id);
            } catch (error) {
                console.error('Could not print the family slip:', error);
                showToast(friendlyActionError(error, 'Could not print the slip.'), 'error');
                setBusyState(button, false);
            }
            return;
        }

        if (event.target.closest('#options-parent-print-btn')) {
            if (!selectedStudent) return;
            const issued = lastIssued && lastIssued.studentId === selectedStudent.id ? lastIssued : null;
            const username = issued?.username || currentLink?.username;
            const password = issued?.password || currentLink?.slipPassword;
            if (!username || !password) return;
            printOneSlip(selectedStudent, username, password).catch(() => showToast('Could not open printing. Try again.', 'error'));
            return;
        }

        if (event.target.closest('#options-parent-create-btn')) {
            const button = event.target.closest('#options-parent-create-btn');
            if (!selectedStudent) {
                showToast('Choose a student first.', 'info');
                return;
            }
            const username = document.getElementById('options-parent-username')?.value?.trim();
            const password = document.getElementById('options-parent-password')?.value?.trim();
            if (!username || !password) {
                showToast('Type a username and a password first.', 'error');
                return;
            }
            if (password.length < 6) {
                showToast('Passwords need at least 6 characters.', 'error');
                return;
            }
            try {
                setBusyState(button, true, 'Saving Parent Account...');
                await createParentAccess({
                    studentId: selectedStudent.id,
                    classId: selectedStudent.classId,
                    studentName: selectedStudent.name,
                    username,
                    password
                });
                lastIssued = { studentId: selectedStudent.id, username: username.toLowerCase().replace(/[^a-z0-9._-]/g, ''), password };
                showToast('Parent account saved. You can print the family slip now.', 'success');
                await refreshLogin(selectedStudent.id);
            } catch (error) {
                console.error('Could not save parent access:', error);
                showToast(friendlyActionError(error, 'Could not save the parent account.'), 'error');
            } finally {
                setBusyState(button, false);
            }
            return;
        }

        if (event.target.closest('#options-parent-reset-btn')) {
            const button = event.target.closest('#options-parent-reset-btn');
            if (!selectedStudent || !currentLink) return;
            const password = document.getElementById('options-parent-password')?.value?.trim();
            if (!password) {
                showToast('Type the new password first, or press Easy password.', 'info');
                return;
            }
            if (password.length < 6) {
                showToast('Passwords need at least 6 characters.', 'error');
                return;
            }
            try {
                const isOff = String(currentLink.status || 'active') !== 'active';
                setBusyState(button, true, isOff ? 'Switching on...' : 'Resetting Password...');
                if (isOff) {
                    // Switching back on goes through the same call as creating, which reactivates the family's profile too.
                    await createParentAccess({
                        studentId: selectedStudent.id,
                        classId: selectedStudent.classId,
                        studentName: selectedStudent.name,
                        username: currentLink.username,
                        password
                    });
                } else {
                    await resetParentAccessPassword({ studentId: selectedStudent.id, password });
                }
                lastIssued = { studentId: selectedStudent.id, username: currentLink.username, password };
                showToast(isOff ? 'Parent access is back on.' : 'Parent password reset.', 'success');
                await refreshLogin(selectedStudent.id);
            } catch (error) {
                console.error('Could not reset parent password:', error);
                showToast(friendlyActionError(error, 'Could not reset the parent password.'), 'error');
            } finally {
                setBusyState(button, false);
            }
            return;
        }

        if (event.target.closest('#options-parent-disable-btn')) {
            const button = event.target.closest('#options-parent-disable-btn');
            if (!selectedStudent || !currentLink) return;
            try {
                setBusyState(button, true, 'Disabling Parent Access...');
                await disableParentAccess({ studentId: selectedStudent.id });
                lastIssued = null;
                showToast('Parent access disabled.', 'success');
                await refreshLogin(selectedStudent.id);
            } catch (error) {
                console.error('Could not disable parent access:', error);
                showToast(friendlyActionError(error, 'Could not disable parent access.'), 'error');
            } finally {
                setBusyState(button, false);
            }
            return;
        }

        if (event.target.closest('#options-parent-delete-btn')) {
            const button = event.target.closest('#options-parent-delete-btn');
            if (!selectedStudent || !currentLink) return;
            showModal(
                'Delete Parent Access?',
                `This will permanently delete the parent login for ${escapeHtml(selectedStudent.name)}. The username can be recreated later.`,
                async () => {
                    try {
                        setBusyState(button, true, 'Deleting Parent Access...');
                        await deleteParentAccess({ studentId: selectedStudent.id });
                        showToast('Parent access deleted.', 'success');
                        await refreshLogin(selectedStudent.id);
                    } catch (error) {
                        console.error('Could not delete parent access:', error);
                        showToast(friendlyActionError(error, 'Could not delete parent access.'), 'error');
                    } finally {
                        setBusyState(button, false);
                    }
                },
                'Delete',
                'Cancel'
            );
            return;
        }

    });
}
