// features/secretary/familyLogins.js — Admin → Family Logins.
// The office's key cabinet: one drawer per class, one line per student.
// From here the Secretary sees who can sign in, creates logins (one, or a whole class at once),
// gives new passwords, changes usernames, switches access off and on, deletes logins,
// and prints family slips and the school's Parent sign-in QR poster.
import * as state from '../../state.js';
import { collection, db, doc, getDoc, getDocs } from '../../firebase.js';
import { showToast } from '../../ui/effects.js';
import { createParentAccess, deleteParentAccess, disableParentAccess, resetParentAccessPassword } from '../../utils/adminRuntime.js';
import { friendlyActionError } from '../../utils/friendlyErrors.js';
import {
    copyText,
    generateFamilyPassword,
    getParentLoginUrl,
    normalizeFamilyUsername,
    printFamilyPoster,
    printClassQrSheet,
    printFamilySlips,
    renderQrSvg,
    suggestFamilyUsername
} from '../familyAccessKit.js';
import { escapeHtml, setBusyState } from '../roles/shared.js';
import { byName, liveSchoolClasses, liveStudents, plainText, renderOfficeAvatar } from './helpers.js';
import { closeOfficeModal, openOfficeModal, releaseOfficeScrollLock } from './officeModal.js';
import { cabinet, classEmblem, emptyNote, factList, glyph, officeObject, pageHead, searchBox, whoLine, windowShell } from './parts.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';

const DIALOG_ID = 'secretary-family-key-dialog';
const UNPLACED = '__unplaced';
const SEARCH_LIMIT = 40;

export const FAMILY_FILTERS = Object.freeze([
    { key: 'all', label: 'Everyone', object: 'family' },
    { key: 'none', label: 'No login yet', object: 'tray' },
    { key: 'active', label: 'Can sign in', object: 'key' },
    { key: 'off', label: 'Switched off', object: 'lock' }
]);

let linksByStudent = new Map();
let loadState = 'idle'; // idle | loading | ready | error
let loadPromise = null;
let listener = null;
let posterQrSvg = '';
let posterQrUrl = '';

// The dialog's working state. Passwords live here only until the dialog closes.
const dialog = {
    mode: null, // create | manage | batch | done | confirm-delete | confirm-off
    studentId: '',
    classId: '',
    username: '',
    password: '',
    batch: [],
    results: [],
    running: false
};

// ── Data ───────────────────────────────────────────────────────────────────

export function setFamilyLoginsListener(fn) {
    listener = fn;
}

function notify() {
    listener?.();
}

export function loadFamilyLinks({ force = false } = {}) {
    if (loadPromise && !force) return loadPromise;
    loadState = 'loading';
    loadPromise = getDocs(collection(db, `${PUBLIC_DATA_PATH}/parent_links`))
        .then((snap) => {
            const next = new Map();
            snap.forEach((item) => next.set(item.id, { studentId: item.id, ...item.data() }));
            linksByStudent = next;
            loadState = 'ready';
        })
        .catch((error) => {
            console.error('Could not load family logins:', error);
            loadState = 'error';
            loadPromise = null;
        })
        .finally(notify);
    return loadPromise;
}

/** Fills the cabinet from links already in hand (the guidebook capture uses this to draw the real panel). */
export function primeFamilyLinks(links = []) {
    linksByStudent = new Map(links.map((link) => [link.studentId, link]));
    loadState = 'ready';
    loadPromise = Promise.resolve();
}

async function refreshLink(studentId) {
    try {
        const snap = await getDoc(doc(db, `${PUBLIC_DATA_PATH}/parent_links`, studentId));
        if (snap.exists()) linksByStudent.set(studentId, { studentId, ...snap.data() });
        else linksByStudent.delete(studentId);
    } catch (error) {
        console.warn('Could not refresh a family login:', error);
    }
}

function studentById(studentId) {
    return (state.get('allStudents') || []).find((item) => item.id === studentId) || null;
}

function classById(classId) {
    return (state.get('allSchoolClasses') || []).find((item) => item.id === classId) || null;
}

function linkStatus(link) {
    if (!link) return 'none';
    return String(link.status || 'active') === 'active' ? 'active' : 'off';
}

function takenUsernames(exceptStudentId = '') {
    return [...linksByStudent.values()]
        .filter((link) => link.studentId !== exceptStudentId)
        .map((link) => link.username)
        .filter(Boolean);
}

function schoolName() {
    return state.get('schoolName') || '';
}

function classLabel(classData) {
    if (!classData) return '';
    return [classData.name, classData.createdBy?.name].filter(Boolean).join(' · ');
}

// ── Panel ──────────────────────────────────────────────────────────────────

function view() {
    return state.get('secretaryView') || {};
}

function currentFilter() {
    const key = view().familyFilter;
    return FAMILY_FILTERS.some((item) => item.key === key) ? key : 'all';
}

const linkOf = (student) => linksByStudent.get(student.id);
const plural = (count, one, many) => (count === 1 ? one : many);

function groupedStudents() {
    const filter = currentFilter();
    const classes = liveSchoolClasses().slice().sort(byName);
    const byClass = new Map(classes.map((item) => [item.id, []]));
    const unplaced = [];
    liveStudents().slice().sort(byName).forEach((student) => (byClass.get(student.classId) || unplaced).push(student));
    const groups = classes.map((classData) => ({ key: classData.id, classData, all: byClass.get(classData.id) }));
    if (unplaced.length) groups.push({ key: UNPLACED, classData: null, all: unplaced });
    return groups
        .map((group) => ({ ...group, visible: group.all.filter((student) => filter === 'all' || linkStatus(linkOf(student)) === filter) }))
        .filter((group) => group.visible.length);
}

function counts() {
    const tally = { all: 0, none: 0, active: 0, off: 0 };
    liveStudents().forEach((student) => {
        tally.all += 1;
        tally[linkStatus(linkOf(student))] += 1;
    });
    return tally;
}

function renderSummary(tally) {
    if (loadState !== 'ready' || !tally.all) return '';
    const percent = Math.round((tally.active / tally.all) * 100);
    return `
        <div class="so-keys__sum">
            <strong>${tally.active}<small> of ${tally.all}</small></strong>
            <div>
                <p>${plural(tally.active, 'family can', 'families can')} sign in</p>
                <div class="so-meter so-meter--green" role="img" aria-label="${percent}% of families can sign in"><span style="width:${percent}%"></span></div>
                <small>${tally.none ? `${tally.none} still ${plural(tally.none, 'needs', 'need')} a login` : 'Every student has a login'}${tally.off ? ` · ${tally.off} switched off` : ''}</small>
            </div>
        </div>`;
}

function renderPosterCard() {
    const url = getParentLoginUrl();
    return `
        <aside class="so-poster" aria-label="Family sign-in QR code">
            <div class="so-poster__qr" data-family-poster-qr>${posterQrUrl === url && posterQrSvg ? posterQrSvg : '<i></i>'}</div>
            <div class="so-poster__copy">
                <strong>One QR code for every family</strong>
                <span>It opens the parents’ sign-in. Hang it at the door.</span>
                <div class="so-poster__do">
                    <button type="button" class="so-btn so-btn--sm so-btn--gold" data-family-print-poster>${officeObject('printer')}Print poster</button>
                    <button type="button" class="so-btn so-btn--sm so-btn--gold" data-family-print-poster="el" lang="el" title="Print the poster in Greek">${officeObject('printer')}Στα ελληνικά</button>
                    <button type="button" class="so-btn so-btn--sm so-btn--quiet" data-family-copy-link>${glyph('link')}Copy link</button>
                </div>
            </div>
        </aside>`;
}

function renderFilters(tally) {
    const active = currentFilter();
    return `
        <div class="so-chips" role="group" aria-label="Show">
            ${FAMILY_FILTERS.map((item) => `
                <button type="button" class="so-chip${active === item.key ? ' is-active' : ''}" data-family-filter="${item.key}" aria-pressed="${active === item.key}">${officeObject(item.object)}${item.label}<b>${tally[item.key]}</b></button>`).join('')}
        </div>`;
}

const STATUS = {
    active: { label: 'Can sign in', tone: 'mint' },
    off: { label: 'Switched off', tone: 'slate' },
    none: { label: 'No login yet', tone: 'rose' }
};

function statusStamp(link) {
    const status = linkStatus(link);
    const label = status === 'off' && link?.disabledReason === 'left-school' ? 'Paused, left school' : STATUS[status].label;
    return { status, label, html: `<span class="so-stamp so-stamp--${STATUS[status].tone}">${label}</span>` };
}

function renderKeyRow(student, classData = null) {
    const link = linkOf(student);
    const stamp = statusStamp(link);
    const id = escapeHtml(student.id);
    return `
        <li class="so-row">
            <button type="button" class="so-row__open" data-family-open="${id}" aria-label="${escapeHtml(`${student.name}: ${stamp.label}${link?.username ? `, username ${link.username}` : ''}`)}">
                ${renderOfficeAvatar(student)}
                <span class="so-row__copy"><strong>${escapeHtml(student.name)}</strong><small>${[classData && escapeHtml(classData.name), link?.username && `<code class="so-code">${escapeHtml(link.username)}</code>`].filter(Boolean).join(' · ') || 'Nothing to sign in with yet'}</small></span>
                ${stamp.html}
                <span class="so-mini" aria-hidden="true">${officeObject(link ? 'key' : 'pencil')}${link ? 'Open' : 'Create'}</span>
            </button>
        </li>`;
}

function renderFile({ key, classData, all, visible }) {
    const id = escapeHtml(key);
    const missing = all.filter((student) => !linkOf(student)).length;
    return `
        <header class="so-file__head">
            ${classEmblem(classData)}
            <div class="so-file__copy">
                <h3>${escapeHtml(classData?.name || 'Waiting for a class')}</h3>
                <p>${classData ? `${escapeHtml(classData.createdBy?.name || 'Teacher')} · ` : ''}${missing ? `${missing} without a login` : 'Everyone has a login'}</p>
            </div>
            ${missing ? `<button type="button" class="so-btn so-btn--sm so-btn--blue" data-family-batch="${id}">${officeObject('key')}Create ${missing} ${plural(missing, 'login', 'logins')}</button>` : ''}
            <button type="button" class="so-btn so-btn--sm so-btn--quiet" data-family-class-slips="${id}" title="Every family's slip with username, password and sign-in QR, two per A4">${officeObject('scroll')}Print slips</button>
            <button type="button" class="so-btn so-btn--sm so-btn--quiet" data-family-qr-sheet="${id}" title="Every student's QR card on A4, with cut lines, to stick in notebooks">${officeObject('printer')}QR cards</button>
        </header>
        <ul class="so-rows">${visible.map((student) => renderKeyRow(student)).join('')}</ul>`;
}

function renderFound(needle) {
    const filter = currentFilter();
    const classes = new Map(liveSchoolClasses().map((item) => [item.id, item]));
    const found = liveStudents().filter((student) => {
        const link = linkOf(student);
        const classData = classes.get(student.classId);
        return (filter === 'all' || linkStatus(link) === filter)
            && [student.name, link?.username, classData?.name, classData?.createdBy?.name].some((field) => plainText(field).includes(needle));
    }).sort(byName);
    if (!found.length) return sheet(emptyNote({ object: 'question', title: 'No students match', line: 'Try another name, or show everyone.' }));
    const shown = found.slice(0, SEARCH_LIMIT);
    return sheet(`
        <h3 class="so-h3">Found<b class="so-h3__calm">${found.length}</b></h3>
        <ul class="so-rows">${shown.map((student) => renderKeyRow(student, classes.get(student.classId) || { name: 'Waiting for a class' })).join('')}</ul>
        ${found.length > shown.length ? `<p class="so-hint">Showing the first ${shown.length}. Type a little more to find the right one.</p>` : ''}`);
}

const sheet = (html) => `<div class="so-sheet">${html}</div>`;

function renderCabinet() {
    if (loadState === 'error') {
        return sheet(emptyNote({ object: 'lock', title: 'We couldn’t open the key cabinet', line: 'Check the connection and try again.', action: `<button type="button" class="so-btn so-btn--blue" data-family-reload>${glyph('renew')}Try again</button>` }));
    }
    if (loadState !== 'ready') {
        return sheet(`<p class="sr-only" role="status">Opening the key cabinet…</p><ul class="so-rows" aria-hidden="true">${'<li class="so-row so-row--wait"><i></i><span></span></li>'.repeat(5)}</ul>`);
    }
    if (!liveStudents().length) return sheet(emptyNote({ object: 'key', title: 'No students yet', line: 'Enrol students first. Each one gets a login here for their family.' }));
    const needle = plainText(view().familySearch).trim();
    if (needle) return renderFound(needle);
    const groups = groupedStudents();
    if (!groups.length) return sheet(emptyNote({ object: 'key', title: 'Nobody here', line: 'No student matches this choice right now.' }));
    const picked = groups.find((group) => group.key === view().familiesDrawer);
    const open = picked || groups[0];
    return cabinet({
        name: 'families',
        open: open.key,
        picked: Boolean(picked),
        file: renderFile(open),
        drawers: groups.map((group) => ({
            key: group.key,
            name: group.classData?.name || 'Waiting',
            line: group.classData?.createdBy?.name || 'No class yet',
            count: currentFilter() === 'all' ? `${group.all.filter((student) => linkStatus(linkOf(student)) === 'active').length}/${group.all.length}` : group.visible.length,
            emblem: classEmblem(group.classData)
        }))
    });
}

export function renderFamilyLogins() {
    if (loadState === 'idle') void loadFamilyLinks();
    if (!posterQrSvg || posterQrUrl !== getParentLoginUrl()) void paintPosterQr();
    const tally = counts();
    return `
        ${pageHead({ object: 'key', title: 'Family Logins', line: 'One login for each student. Create it, print the slip, and the family is in.' })}
        <div class="so-keys">
            <div data-secretary-live="family-summary">${renderSummary(tally)}</div>
            ${renderPosterCard()}
        </div>
        <div class="so-bar">
            ${searchBox('secretary-family-search', view().familySearch, 'Student, username or class')}
            <div data-secretary-live="family-filters">${renderFilters(tally)}</div>
        </div>
        <div data-secretary-live="family-cabinet">${renderCabinet()}</div>`;
}

async function paintPosterQr() {
    const url = getParentLoginUrl();
    try {
        posterQrSvg = await renderQrSvg(url, { title: 'Parent sign-in QR code' });
        posterQrUrl = url;
        document.querySelectorAll('[data-family-poster-qr]').forEach((el) => { el.innerHTML = posterQrSvg; });
    } catch (error) {
        console.warn('Could not draw the family QR code:', error);
    }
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
    modal.setAttribute('aria-labelledby', 'family-key-title');
    modal.innerHTML = windowShell({ id: 'family-key', closeAttr: 'data-family-close', object: 'key' });
    document.body.appendChild(modal);
    modal.addEventListener('click', handleDialogClick);
    modal.addEventListener('input', (event) => {
        if (event.target.id === 'family-key-username') {
            dialog.username = event.target.value;
            syncManageButtons();
        }
        if (event.target.id === 'family-key-password') {
            dialog.password = event.target.value;
            syncManageButtons();
        }
    });
    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !dialog.running) closeDialog();
        if (event.key === 'Enter' && event.target.matches?.('input')) {
            event.preventDefault();
            modal.querySelector('[data-family-save]:not(:disabled)')?.click();
        }
    });
    return modal;
}

function closeDialog() {
    if (dialog.running) return;
    const modal = document.getElementById(DIALOG_ID);
    // Passwords are forgotten the moment the dialog closes.
    Object.assign(dialog, { mode: null, password: '', batch: [], results: [] });
    closeOfficeModal(modal, { onClosed: releaseOfficeScrollLock });
}

function keyCard(student, link) {
    const classData = classById(student.classId);
    return whoLine({
        avatar: renderOfficeAvatar(student, { size: 'lg' }),
        name: student.name,
        line: classData ? escapeHtml(classLabel(classData)) : 'Waiting for a class',
        aside: statusStamp(link).html
    });
}

function usernameHint() {
    const normalized = normalizeFamilyUsername(dialog.username);
    return dialog.username && normalized !== dialog.username.trim()
        ? `Will be saved as <code class="so-code">${escapeHtml(normalized || '…')}</code>`
        : 'Letters, numbers, dots or dashes. No spaces.';
}

function credentialFields({ passwordLabel = 'Password', passwordHint = 'At least 6 characters. Easy words are easier to type from the slip.' } = {}) {
    const input = (id, value, max) => `<input id="${id}" class="so-input so-input--code" type="text" value="${escapeHtml(value)}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="${max}">`;
    return `
        <div class="so-pair">
            <label class="so-field"><span>Username</span>
                ${input('family-key-username', dialog.username, 40)}
                <small data-family-username-hint>${usernameHint()}</small>
            </label>
            <div class="so-field"><span><label for="family-key-password">${passwordLabel}</label></span>
                <span class="so-inline">${input('family-key-password', dialog.password, 60)}<button type="button" class="so-btn so-btn--quiet so-btn--icon" data-family-new-password title="Make a new one" aria-label="Make a new password">${glyph('renew')}</button></span>
                <small>${passwordHint}</small>
            </div>
        </div>`;
}

function renderCreate(student) {
    return {
        object: 'key',
        title: `A login for ${student.name}’s family`,
        subtitle: 'We suggested a username and an easy password. Change them if you like.',
        body: `
            ${keyCard(student, null)}
            ${credentialFields()}
            ${factList([
                ['arrow', 'Next you can print a slip with these details and the sign-in QR code.'],
                ['check', 'Brothers and sisters each get their own login.']
            ])}`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-family-close>Cancel</button>
            <button type="button" class="so-btn so-btn--blue" data-family-save="create">Create login</button>`
    };
}

function renderManage(student, link) {
    const off = linkStatus(link) === 'off';
    return {
        object: off ? 'lock' : 'key',
        title: `${student.name}’s family login`,
        subtitle: off
            ? 'This login is switched off. Give it a new password to switch it back on.'
            : 'Print the slip again, or give a new username or password.',
        body: `
            ${keyCard(student, link)}
            ${!off && link?.slipPassword ? `
                <div class="so-keyslip">
                    ${officeObject('scroll')}
                    <dl><div><dt>Username</dt><dd>${escapeHtml(link.username)}</dd></div><div><dt>Password</dt><dd>${escapeHtml(link.slipPassword)}</dd></div></dl>
                    <button type="button" class="so-btn so-btn--gold" data-family-print-kept>${officeObject('printer')}Print their slip</button>
                </div>` : ''}
            <h4 class="so-h3">${off ? 'Switch it back on' : 'Change the login'}</h4>
            ${credentialFields({
                passwordLabel: 'New password',
                passwordHint: link?.slipPassword
                    ? 'Only for a new password. The family’s old slip stops working.'
                    : 'Older login: type the password the family already has and save, and their slip can be printed from now on. Or save this easy password for a fresh slip.'
            })}`,
        footer: `
            <div class="so-win__rare">
                ${off ? '' : `<button type="button" class="so-btn so-btn--sm so-btn--quiet" data-family-ask-off>${glyph('power')}Switch off</button>`}
                <button type="button" class="so-btn so-btn--sm so-btn--red-quiet" data-family-ask-delete>${glyph('trash')}Delete login</button>
            </div>
            <button type="button" class="so-btn so-btn--quiet" data-family-close>Cancel</button>
            <button type="button" class="so-btn so-btn--blue" data-family-save="manage"><span data-family-save-label>${manageSaveLabel(link)}</span></button>`
    };
}

function manageSaveLabel(link) {
    const changedName = normalizeFamilyUsername(dialog.username) !== String(link?.username || '');
    if (linkStatus(link) === 'off') return changedName ? 'Save and switch on' : 'Switch back on';
    return changedName ? 'Save new username' : 'Save password and slip';
}

function syncManageButtons() {
    const modal = document.getElementById(DIALOG_ID);
    if (!modal) return;
    const hint = modal.querySelector('[data-family-username-hint]');
    if (hint) {
        hint.innerHTML = usernameHint();
    }
    if (dialog.mode === 'manage') {
        const label = modal.querySelector('[data-family-save-label]');
        if (label) label.textContent = manageSaveLabel(linksByStudent.get(dialog.studentId));
    }
}

function renderConfirm(student, link, kind) {
    const isDelete = kind === 'delete';
    const name = escapeHtml(student.name);
    return {
        object: 'lock',
        title: isDelete ? `Delete ${student.name}’s family login?` : `Switch off ${student.name}’s family login?`,
        subtitle: isDelete
            ? `The username ${link?.username || ''} stops working at once. You can create a new login any time.`
            : 'The family can’t sign in until you switch it back on with a new password.',
        body: `
            ${keyCard(student, link)}
            ${factList(isDelete
                ? [['trash', `Removes the login and its link to ${name}.`], ['check', 'Keeps every star, grade and message on file.']]
                : [['power', 'Signs the family out and blocks new sign-ins.'], ['renew', 'Switch it back on here whenever you’re ready.']])}`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-family-back>Back</button>
            <button type="button" class="so-btn ${isDelete ? 'so-btn--red' : 'so-btn--blue'}" data-family-confirm="${kind}">${isDelete ? 'Delete login' : 'Switch off'}</button>`
    };
}

function batchState(item) {
    const result = dialog.results.find((entry) => entry.studentId === item.studentId);
    if (result) return result.ok ? `<span class="so-stamp so-stamp--mint">Ready</span>` : `<span class="so-stamp so-stamp--rose">${escapeHtml(result.error)}</span>`;
    return dialog.running && dialog.results.length === dialog.batch.indexOf(item) ? '<span class="so-stamp so-stamp--sky">Creating…</span>' : '';
}

function renderBatch() {
    const classData = classById(dialog.classId);
    const total = dialog.batch.length;
    const logins = plural(total, 'login', 'logins');
    return {
        object: 'key',
        title: `${total} new family ${logins}`,
        subtitle: `${classData ? classLabel(classData) : 'Students waiting for a class'}. Each family gets its own username and an easy password.`,
        body: `
            <ol class="so-rows so-batch">
                ${dialog.batch.map((item) => `
                    <li class="so-row">
                        ${renderOfficeAvatar(studentById(item.studentId) || { name: item.studentName })}
                        <span class="so-row__copy"><strong>${escapeHtml(item.studentName)}</strong><small><code class="so-code">${escapeHtml(item.username)}</code></small></span>
                        ${batchState(item)}
                    </li>`).join('')}
            </ol>`,
        footer: dialog.running
            ? `<div class="so-batch__go" role="status"><span>Creating ${Math.min(dialog.results.length + 1, total)} of ${total}…</span><div class="so-meter so-meter--green"><span style="width:${(dialog.results.length / total) * 100}%"></span></div></div>`
            : `
                <button type="button" class="so-btn so-btn--quiet" data-family-close>Cancel</button>
                <button type="button" class="so-btn so-btn--blue" data-family-run-batch>Create ${total} ${logins}</button>`
    };
}

function renderDone() {
    const ok = dialog.results.filter((item) => item.ok);
    const failed = dialog.results.filter((item) => !item.ok);
    const single = ok.length === 1 && !failed.length ? ok[0] : null;
    return {
        object: ok.length ? 'tick' : 'question',
        title: single ? `${single.studentName}’s family can sign in` : `${ok.length} family ${plural(ok.length, 'login', 'logins')} ready`,
        subtitle: ok.length ? 'Print now, or any time later from the same place.' : 'Nothing was created this time.',
        body: `
            ${failed.length ? `
                <div class="so-stop">${glyph('alert')}<div>
                    <strong>${failed.length} couldn’t be created</strong>
                    <ul>${failed.map((item) => `<li>${escapeHtml(item.studentName)}: ${escapeHtml(item.error)}</li>`).join('')}</ul>
                    Open the student here to try again with another username.
                </div></div>` : ''}
            <div class="so-stack">
                ${ok.map((item) => `
                    <div class="so-keyslip">
                        ${ok.length > 1 ? `<strong class="so-keyslip__name">${escapeHtml(item.studentName)}</strong>` : officeObject('scroll')}
                        <dl><div><dt>Username</dt><dd>${escapeHtml(item.username)}</dd></div><div><dt>Password</dt><dd>${escapeHtml(item.password)}</dd></div></dl>
                        <button type="button" class="so-btn so-btn--sm so-btn--quiet" data-family-copy="${escapeHtml(item.studentId)}" aria-label="Copy ${escapeHtml(item.studentName)}’s login details">${glyph('copy')}Copy</button>
                    </div>`).join('')}
            </div>`,
        footer: `
            <button type="button" class="so-btn so-btn--quiet" data-family-close>Done</button>
            ${ok.length ? `<button type="button" class="so-btn so-btn--gold" data-family-print-slips>${officeObject('printer')}Print ${ok.length === 1 ? 'slip' : `${ok.length} slips`}</button>` : ''}`
    };
}

function paintDialog() {
    const modal = ensureDialog();
    const student = studentById(dialog.studentId);
    const link = linksByStudent.get(dialog.studentId) || null;
    let viewModel = null;
    if (dialog.mode === 'create' && student) viewModel = renderCreate(student);
    else if (dialog.mode === 'manage' && student) viewModel = renderManage(student, link);
    else if (dialog.mode === 'confirm-delete' && student) viewModel = renderConfirm(student, link, 'delete');
    else if (dialog.mode === 'confirm-off' && student) viewModel = renderConfirm(student, link, 'off');
    else if (dialog.mode === 'batch') viewModel = renderBatch();
    else if (dialog.mode === 'done') viewModel = renderDone();
    if (!viewModel) {
        closeDialog();
        return false;
    }
    modal.dataset.mode = dialog.mode;
    modal.querySelector('#family-key-object').innerHTML = officeObject(viewModel.object);
    modal.querySelector('#family-key-title').textContent = viewModel.title;
    modal.querySelector('#family-key-subtitle').textContent = viewModel.subtitle;
    const body = modal.querySelector('#family-key-body');
    const { scrollTop } = body;
    body.innerHTML = viewModel.body;
    if (dialog.running) {
        body.scrollTop = scrollTop;
        body.querySelector('.so-stamp--sky')?.scrollIntoView({ block: 'nearest' });
    }
    modal.querySelector('#family-key-footer').innerHTML = viewModel.footer;
    modal.querySelector('.so-win__close')?.classList.toggle('hidden', dialog.running);
    return true;
}

function showDialog({ focus = 'input' } = {}) {
    const modal = ensureDialog();
    const wasOpen = !modal.classList.contains('hidden');
    if (!paintDialog()) return;
    if (!wasOpen) {
        document.body.classList.add('placement-wizard-open');
        openOfficeModal(modal);
    }
    requestAnimationFrame(() => {
        const target = focus === 'input'
            ? modal.querySelector('#family-key-password') || modal.querySelector('[data-family-close]')
            : modal.querySelector('#family-key-footer :is([data-family-print-slips], [data-family-back], [data-family-run-batch])') || modal.querySelector('#family-key-footer [data-family-close]');
        target?.focus({ preventScroll: true });
        if (target?.id === 'family-key-password') target.select?.();
    });
}

/** Opens a student's key tag: create when there's no login, manage when there is. */
export function openFamilyLogin(studentId) {
    const student = studentById(studentId);
    if (!student) return;
    const open = () => {
        const link = linksByStudent.get(studentId) || null;
        Object.assign(dialog, {
            mode: link ? 'manage' : 'create',
            studentId,
            classId: student.classId || '',
            username: link?.username || suggestFamilyUsername(student.name, takenUsernames(studentId)),
            password: generateFamilyPassword(),
            batch: [],
            results: []
        });
        showDialog();
    };
    if (loadState === 'ready') open();
    else void loadFamilyLinks().then(open);
}

function openBatch(classKey) {
    const students = liveStudents()
        .filter((student) => (classKey === UNPLACED
            ? !liveSchoolClasses().some((item) => item.id === student.classId)
            : student.classId === classKey))
        .filter((student) => !linksByStudent.get(student.id))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (!students.length) return;
    const taken = takenUsernames();
    const batch = students.map((student) => {
        const username = suggestFamilyUsername(student.name, taken);
        taken.push(username);
        return {
            studentId: student.id,
            studentName: student.name,
            classId: student.classId || '',
            username,
            password: generateFamilyPassword()
        };
    });
    Object.assign(dialog, { mode: 'batch', studentId: '', classId: classKey === UNPLACED ? '' : classKey, batch, results: [], running: false });
    showDialog({ focus: 'action' });
}

function validateCredentials() {
    const username = normalizeFamilyUsername(dialog.username);
    const password = String(dialog.password || '').trim();
    if (username.length < 3) return { error: 'Choose a username with at least 3 letters or numbers.' };
    if (password.length < 6) return { error: 'Passwords need at least 6 characters.' };
    const clash = [...linksByStudent.values()].find((link) => link.studentId !== dialog.studentId && link.username === username);
    if (clash) {
        const other = studentById(clash.studentId);
        return { error: `${username} is already used by ${other ? `${other.name}’s family` : 'another family'}. Try another.` };
    }
    return { username, password };
}

async function saveSingle(button) {
    const student = studentById(dialog.studentId);
    if (!student) return;
    const link = linksByStudent.get(student.id) || null;
    const checked = validateCredentials();
    if (checked.error) {
        showToast(checked.error, 'error');
        document.getElementById(checked.error.startsWith('Passwords') ? 'family-key-password' : 'family-key-username')?.focus();
        return;
    }
    const { username, password } = checked;
    const onlyPassword = link && linkStatus(link) === 'active' && username === link.username;
    try {
        setBusyState(button, true, onlyPassword ? 'Saving password…' : 'Saving login…');
        if (onlyPassword) {
            await resetParentAccessPassword({ studentId: student.id, password });
        } else {
            // Creating, renaming and switching back on all go through the same call,
            // which also marks the family's profile active again.
            await createParentAccess({ studentId: student.id, classId: student.classId, studentName: student.name, username, password });
        }
        await refreshLink(student.id);
        Object.assign(dialog, {
            mode: 'done',
            results: [{ ok: true, studentId: student.id, studentName: student.name, className: classById(student.classId)?.name || '', username, password }]
        });
        showDialog({ focus: 'action' });
        notify();
    } catch (error) {
        console.error('Could not save family login:', error);
        showToast(friendlyActionError(error, 'Could not save the family login.'), 'error');
        setBusyState(button, false);
    }
}

async function runBatch() {
    if (dialog.running) return;
    dialog.running = true;
    dialog.results = [];
    paintDialog();
    for (const item of dialog.batch) {
        try {
            const student = studentById(item.studentId);
            await createParentAccess({
                studentId: item.studentId,
                classId: student?.classId || item.classId,
                studentName: student?.name || item.studentName,
                username: item.username,
                password: item.password
            });
            dialog.results.push({ ok: true, ...item, className: classById(item.classId)?.name || '' });
        } catch (error) {
            console.error('Could not create a family login:', error);
            dialog.results.push({ ok: false, ...item, error: friendlyActionError(error, 'Could not create this login.') });
        }
        paintDialog();
    }
    await loadFamilyLinks({ force: true });
    dialog.running = false;
    dialog.mode = 'done';
    showDialog({ focus: 'action' });
    const made = dialog.results.filter((item) => item.ok).length;
    if (made) showToast(`${made} family login${made === 1 ? '' : 's'} created.`, 'success');
}

async function confirmAction(kind, button) {
    const student = studentById(dialog.studentId);
    if (!student) return;
    try {
        setBusyState(button, true, kind === 'delete' ? 'Deleting…' : 'Switching off…');
        if (kind === 'delete') await deleteParentAccess({ studentId: student.id });
        else await disableParentAccess({ studentId: student.id });
        await refreshLink(student.id);
        closeDialog();
        showToast(kind === 'delete' ? `${student.name}’s family login was deleted.` : `${student.name}’s family login is switched off.`, 'success');
        notify();
    } catch (error) {
        console.error('Could not update family login:', error);
        showToast(friendlyActionError(error, 'Could not update the family login.'), 'error');
        setBusyState(button, false);
    }
}

function slipDetails(item) {
    return `${schoolName() ? `${schoolName()}\n` : ''}Family login for ${item.studentName}\nUsername: ${item.username}\nPassword: ${item.password}\nSign in: ${getParentLoginUrl()}`;
}

async function handleDialogClick(event) {
    const modal = document.getElementById(DIALOG_ID);
    if (event.target === modal) { closeDialog(); return; }
    if (event.target.closest('[data-family-close]')) { closeDialog(); return; }

    if (event.target.closest('[data-family-new-password]')) {
        dialog.password = generateFamilyPassword();
        const input = document.getElementById('family-key-password');
        if (input) {
            input.value = dialog.password;
            input.focus();
            input.select();
        }
        return;
    }
    const keptBtn = event.target.closest('[data-family-print-kept]');
    if (keptBtn) {
        const student = studentById(dialog.studentId);
        const link = student ? linksByStudent.get(student.id) : null;
        if (!student || !link?.slipPassword) return;
        try {
            setBusyState(keptBtn, true, 'Preparing…');
            await printFamilySlips({ schoolName: schoolName(), slips: [{ studentName: student.name, className: classById(student.classId)?.name || '', username: link.username, password: link.slipPassword }] });
        } catch (error) {
            console.error('Could not print the family slip:', error);
            showToast('Could not open printing. Try again.', 'error');
        } finally {
            setBusyState(keptBtn, false);
        }
        return;
    }
    const saveBtn = event.target.closest('[data-family-save]');
    if (saveBtn) { await saveSingle(saveBtn); return; }

    if (event.target.closest('[data-family-ask-off]')) { dialog.mode = 'confirm-off'; showDialog({ focus: 'action' }); return; }
    if (event.target.closest('[data-family-ask-delete]')) { dialog.mode = 'confirm-delete'; showDialog({ focus: 'action' }); return; }
    if (event.target.closest('[data-family-back]')) { dialog.mode = 'manage'; showDialog(); return; }
    const confirmBtn = event.target.closest('[data-family-confirm]');
    if (confirmBtn) { await confirmAction(confirmBtn.dataset.familyConfirm, confirmBtn); return; }

    if (event.target.closest('[data-family-run-batch]')) { await runBatch(); return; }

    const copyBtn = event.target.closest('[data-family-copy]');
    if (copyBtn) {
        const item = dialog.results.find((entry) => entry.studentId === copyBtn.dataset.familyCopy);
        if (item && await copyText(slipDetails(item))) showToast('Login details copied.', 'success');
        else showToast('Could not copy. Select the details and copy them by hand.', 'error');
        return;
    }
    const printBtn = event.target.closest('[data-family-print-slips]');
    if (printBtn) {
        const slips = dialog.results.filter((item) => item.ok).map((item) => ({
            studentName: item.studentName,
            className: item.className,
            username: item.username,
            password: item.password
        }));
        try {
            setBusyState(printBtn, true, 'Preparing…');
            await printFamilySlips({ schoolName: schoolName(), slips });
        } catch (error) {
            console.error('Could not print family slips:', error);
            showToast('Could not open printing. Try again.', 'error');
        } finally {
            setBusyState(printBtn, false);
        }
    }
}

/** Every active family login of a class whose password is kept, as printed slips. */
async function printClassSlips(button) {
    const classId = button.dataset.familyClassSlips;
    const classIds = new Set(liveSchoolClasses().map((item) => item.id));
    const classData = classId === UNPLACED ? null : classById(classId);
    const active = liveStudents()
        .filter((student) => (classId === UNPLACED ? !classIds.has(student.classId) : student.classId === classId))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
        .map((student) => ({ student, link: linksByStudent.get(student.id) }))
        .filter(({ link }) => linkStatus(link) === 'active');
    const slips = active.filter(({ link }) => link.slipPassword).map(({ student, link }) => ({
        studentName: student.name, className: classData?.name || '', username: link.username, password: link.slipPassword
    }));
    const missing = active.length - slips.length;
    if (!slips.length) {
        showToast(active.length
            ? 'These logins were made before slips were saved. Open each family login, type the password they already have and save once; after that the class slips include them.'
            : 'No family logins in this class yet.', 'info');
        return;
    }
    setBusyState(button, true, 'Preparing…');
    try {
        await printFamilySlips({ schoolName: schoolName(), slips });
        if (missing) showToast(`${missing} older ${missing === 1 ? 'login was' : 'logins were'} left out: open it, type the family's password and save once.`, 'info');
    } catch (error) {
        console.error('Could not print the class slips:', error);
        showToast('Could not open printing. Try again.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

/** Every student of the class (never only the filtered ones) on cut-out notebook QR cards. */
async function printClassQrCards(button) {
    const classId = button.dataset.familyQrSheet;
    const classIds = new Set(liveSchoolClasses().map((item) => item.id));
    const classData = classId === UNPLACED ? null : classById(classId);
    const students = liveStudents()
        .filter((student) => (classId === UNPLACED ? !classIds.has(student.classId) : student.classId === classId))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (!students.length) return;
    setBusyState(button, true, 'Preparing…');
    try {
        await printClassQrSheet({
            schoolName: schoolName(),
            className: classData ? classLabel(classData) : 'Waiting for a class',
            cards: students.map((student) => {
                const link = linksByStudent.get(student.id);
                return { studentName: student.name, username: linkStatus(link) === 'active' ? link.username : '' };
            })
        });
    } catch (error) {
        console.error('Could not print the QR cards:', error);
        showToast('Could not open printing. Try again.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

// ── Panel clicks (wired from secretaryConsole.js) ──────────────────────────

/** Returns true when the click belonged to the Family Logins panel. */
export function handleFamilyLoginsClick(event) {
    const openBtn = event.target.closest('[data-family-open]');
    if (openBtn) { openFamilyLogin(openBtn.dataset.familyOpen); return true; }

    const batchBtn = event.target.closest('[data-family-batch]');
    if (batchBtn) { openBatch(batchBtn.dataset.familyBatch); return true; }

    const qrSheetBtn = event.target.closest('[data-family-qr-sheet]');
    if (qrSheetBtn) { void printClassQrCards(qrSheetBtn); return true; }

    const classSlipsBtn = event.target.closest('[data-family-class-slips]');
    if (classSlipsBtn) { void printClassSlips(classSlipsBtn); return true; }

    const filterBtn = event.target.closest('[data-family-filter]');
    if (filterBtn) {
        state.setSecretaryView({ familyFilter: filterBtn.dataset.familyFilter });
        notify();
        return true;
    }
    if (event.target.closest('[data-family-reload]')) { void loadFamilyLinks({ force: true }); notify(); return true; }

    const posterBtn = event.target.closest('[data-family-print-poster]');
    if (posterBtn) {
        setBusyState(posterBtn, true, 'Preparing…');
        printFamilyPoster({ schoolName: schoolName(), lang: posterBtn.dataset.familyPrintPoster === 'el' ? 'el' : 'en' })
            .catch((error) => {
                console.error('Could not print the QR poster:', error);
                showToast('Could not open printing. Try again.', 'error');
            })
            .finally(() => setBusyState(posterBtn, false));
        return true;
    }
    if (event.target.closest('[data-family-copy-link]')) {
        copyText(getParentLoginUrl()).then((ok) => showToast(ok ? 'Parent sign-in link copied.' : 'Could not copy the link.', ok ? 'success' : 'error'));
        return true;
    }
    return false;
}
