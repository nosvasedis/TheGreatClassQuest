// ui/modals/moveStudent.js — the teacher's Move Student modal (two routes, one window).
// Two routes for a student who leaves their class:
//   • another class  → transferStudentToClass (stars, gold, guild and notes travel with them)
//   • the waiting list → releaseStudentToPlacement (they wait in Student placement, the same
//     lot the Secretary and the September rollover use, until someone seats them)
// A student who is already waiting can be seated in one of the teacher's own classes.
// Markup shell: templates/modals/student.js (#move-student-modal). Styles: styles/move_student.css.
import '../../styles/desk.css';
import { heroFaceAttr } from '../core/heroFace.mjs';
import '../../styles/move_student.css';
import * as state from '../../state.js';
import { showAnimatedModal, hideModal } from './base.js';
import { showToast } from '../effects.js';
import { deskIcon, ensureDeskIcons } from '../deskIcons.mjs';
import { classLogoHtml } from '../classLogoRender.js';
import { escapeHtml } from '../../features/roles/shared.js';
import {
    allocateReturningStudents,
    releaseStudentToPlacement,
    transferStudentToClass
} from '../../utils/adminRuntime.js';

const MODAL_ID = 'move-student-modal';
const ROUTE_CLASS = 'class';
const ROUTE_WAITING = 'waiting';

const view = {
    studentId: null,
    route: ROUTE_CLASS,
    classId: '',
    query: '',
    showOtherLeagues: false,
    busy: false
};

// ── Lookups ────────────────────────────────────────────────────────────────

function studentById(studentId) {
    return (state.get('allStudents') || []).find((item) => item.id === studentId) || null;
}

function classById(classId) {
    if (!classId) return null;
    return (state.get('allSchoolClasses') || []).find((item) => item.id === classId) || null;
}

function isWaiting(student) {
    return student?.enrollmentStatus === 'pendingPlacement' || !classById(student?.classId);
}

function liveClasses() {
    const yearKey = state.getActiveSchoolYearKey();
    return (state.get('allSchoolClasses') || []).filter((item) => {
        if (!item?.createdBy?.uid) return false;
        if (item.status === 'archived' || item.status === 'closed') return false;
        if (yearKey && item.schoolYearKey && item.schoolYearKey !== yearKey) return false;
        return true;
    });
}

function rosterSize(classId) {
    return (state.get('allStudents') || []).filter((item) => item.classId === classId
        && item.enrollmentStatus !== 'inactive'
        && item.enrollmentStatus !== 'pendingPlacement').length;
}

function waitingCount(excludeId) {
    return (state.get('allStudents') || []).filter((item) => item.id !== excludeId
        && item.enrollmentStatus === 'pendingPlacement').length;
}

function isMine(classData) {
    return Boolean(classData?.createdBy?.uid) && classData.createdBy.uid === state.get('currentUserId');
}

function byName(a, b) {
    return String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' });
}

function matchesQuery(classData) {
    const needle = view.query.trim().toLowerCase();
    if (!needle) return true;
    return [classData.name, classData.questLevel, classData.createdBy?.name]
        .some((value) => String(value || '').toLowerCase().includes(needle));
}

function firstName(student) {
    return String(student?.name || 'this student').trim().split(/\s+/)[0];
}

// ── Pieces ─────────────────────────────────────────────────────────────────

function avatar(student) {
    if (student.avatar) {
        return `<span class="dk-seat ms-seat" aria-hidden="true"><img src="${escapeHtml(student.avatar)}" alt="" loading="lazy" decoding="async"></span>`;
    }
    const initial = String(student.name || '?').trim().charAt(0).toUpperCase() || '?';
    return `<span${heroFaceAttr(student.id)} class="dk-seat ms-seat" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

function classChip(classData) {
    const selected = view.classId === classData.id;
    const size = rosterSize(classData.id);
    const who = isMine(classData) ? 'Your class' : (classData.createdBy?.name || 'Teacher');
    return `
        <button type="button" class="ms-class dk-pick" data-ms-class="${escapeHtml(classData.id)}" aria-pressed="${selected ? 'true' : 'false'}">
            <span class="ms-class__logo" aria-hidden="true">${classLogoHtml(classData.logo)}</span>
            <span class="ms-class__copy">
                <strong>${escapeHtml(classData.name || 'Class')}</strong>
                <small>${escapeHtml(who)}, ${size} ${size === 1 ? 'student' : 'students'}</small>
            </span>
        </button>
    `;
}

function renderClassPicker(student, current, { seatOnly }) {
    const homeLeague = current?.questLevel || student.previousQuestLevel || '';
    let classes = liveClasses().filter((item) => item.id !== current?.id);
    // A waiting student can only be seated by a teacher in their own class (the Office seats anywhere).
    if (seatOnly) classes = classes.filter(isMine);
    const visible = classes.filter(matchesQuery);
    const sameLeague = visible.filter((item) => (item.questLevel || '') === homeLeague).sort(byName);
    const otherLeagues = visible.filter((item) => (item.questLevel || '') !== homeLeague);
    const searching = Boolean(view.query.trim());
    const showOthers = view.showOtherLeagues || searching || !sameLeague.length
        || otherLeagues.some((item) => item.id === view.classId);
    const leagues = [...new Set(otherLeagues.map((item) => item.questLevel || 'Other'))].sort();

    if (!classes.length) {
        return `
            <div class="ms-empty">
                <p>${seatOnly
                    ? 'You have no class this school year to seat them in yet.'
                    : 'There is no other class this school year yet.'}</p>
                ${seatOnly ? '' : `<button type="button" class="dk-btn dk-btn--quiet" data-ms-route="${ROUTE_WAITING}">Use the waiting list instead</button>`}
            </div>
        `;
    }

    return `
        <label class="ms-search">
            <span class="sr-only">Find a class</span>
            <input type="search" id="move-student-search" class="dk-field" value="${escapeHtml(view.query)}"
                placeholder="Find a class, league or teacher" autocomplete="off" spellcheck="false">
        </label>
        ${sameLeague.length ? `
            <section class="ms-league" aria-label="${escapeHtml(homeLeague || 'Same league')}">
                <p class="ms-league__name">${homeLeague ? `League ${escapeHtml(homeLeague)}, ` : ''}${current ? 'the same as now' : 'their league'}</p>
                <div class="ms-class-grid">${sameLeague.map((item) => classChip(item)).join('')}</div>
            </section>
        ` : ''}
        ${otherLeagues.length ? (showOthers ? leagues.map((league) => `
            <section class="ms-league ms-league--other" aria-label="${escapeHtml(league)}">
                <p class="ms-league__name">League ${escapeHtml(league)}</p>
                <div class="ms-class-grid">
                    ${otherLeagues.filter((item) => (item.questLevel || 'Other') === league).sort(byName)
                        .map((item) => classChip(item)).join('')}
                </div>
            </section>
        `).join('') : `
            <button type="button" class="dk-btn dk-btn--text ms-more" data-ms-other-leagues>Show ${otherLeagues.length} in other leagues</button>
        `) : ''}
        ${!visible.length ? `<p class="ms-none">No class matches “${escapeHtml(view.query.trim())}”.</p>` : ''}
    `;
}

function renderWaitingPanel(student, current) {
    const others = waitingCount(student.id);
    const name = escapeHtml(firstName(student));
    return `
        <div class="ms-wait">
            <h3>${name} leaves ${escapeHtml(current?.name || 'your class')} but stays in the school</h3>
            <p>They wait until a teacher or the School Office gives them a class. ${others
                ? `${others} other student${others === 1 ? ' is' : 's are'} waiting too.`
                : 'Nobody else is waiting right now.'}</p>
        </div>
        <ul class="ms-facts">
            <li>They leave your student list and your lessons at once.</li>
            <li>Stars, gold, hero, guild and notes are kept.</li>
            <li>With a new class this school year, they go on from where they were.</li>
            <li>The family app says they are waiting for a class.</li>
        </ul>
        <p class="dk-help">Leaving the school for good? The School Office does that.</p>
    `;
}

function renderClassFacts(current, target) {
    if (!target) return '';
    const mine = isMine(target);
    const leagueChange = current && (target.questLevel || '') !== (current.questLevel || '');
    return `
        <ul class="ms-facts">
            <li>Stars, gold, hero, guild and notes go with them. So does the family app.</li>
            ${mine
                ? '<li>They stay your student, in another of your classes.</li>'
                : `<li class="is-warn">${escapeHtml(target.createdBy?.name || 'Their new teacher')} becomes their teacher. After the move you can no longer change anything for them.</li>`}
            ${leagueChange ? `<li class="is-warn">The league changes from ${escapeHtml(current.questLevel || 'none')} to ${escapeHtml(target.questLevel || 'none')}.</li>` : ''}
        </ul>
    `;
}

/** One end of the journey in the foot: a class with its logo, the waiting list, or an empty seat. */
function stop({ logo, label, tone }) {
    const mark = logo ? classLogoHtml(logo) : (tone === 'empty' ? '?' : deskIcon('waiting'));
    return `<span class="ms-stop ms-stop--${tone}" data-stop="${escapeHtml(label)}"><span class="ms-stop__mark" aria-hidden="true">${mark}</span><strong>${escapeHtml(label)}</strong></span>`;
}

// ── Render ─────────────────────────────────────────────────────────────────

function render({ keepFocus = false } = {}) {
    const modal = document.getElementById(MODAL_ID);
    const student = studentById(view.studentId);
    if (!modal || !student) return;
    const waiting = isWaiting(student);
    const current = waiting ? null : classById(student.classId);
    const seatOnly = waiting;
    const route = seatOnly ? ROUTE_CLASS : view.route;
    const target = route === ROUTE_CLASS ? classById(view.classId) : null;

    const search = modal.querySelector('#move-student-search');
    const hadFocus = keepFocus && search && document.activeElement === search;
    const caret = hadFocus ? search.selectionStart : null;
    const body = modal.querySelector('.ms-body');
    const scrollTop = body ? body.scrollTop : 0;

    const from = current ? stop({ logo: current.logo || '📚', label: current.name, tone: 'from' }) : stop({ label: 'Waiting list', tone: 'wait' });
    let to = stop({ label: 'Choose a class', tone: 'empty' });
    if (route === ROUTE_WAITING) to = stop({ label: 'Waiting list', tone: 'wait' });
    else if (target) to = stop({ logo: target.logo || '📚', label: target.name, tone: 'to' });
    const arrived = to !== modal._msTo;
    modal._msTo = to;

    let confirmLabel = 'Choose a class';
    if (route === ROUTE_WAITING) confirmLabel = 'Send to the waiting list';
    else if (target) confirmLabel = `${seatOnly ? 'Put in' : 'Move to'} ${target.name}`;
    if (view.busy) confirmLabel = seatOnly || route === ROUTE_CLASS ? 'Moving…' : 'Sending…';
    const canConfirm = !view.busy && (route === ROUTE_WAITING || Boolean(target));

    const currentLine = current
        ? `Now in ${escapeHtml(current.name)}${current.questLevel ? `, League ${escapeHtml(current.questLevel)}` : ''}`
        : `Waiting for a class${student.previousClassName ? `, last in ${escapeHtml(student.previousClassName)}` : ''}`;
    const routeButton = (attrs, id, icon, title, hint) => `
                <button type="button" class="ms-route dk-pick" role="radio" aria-checked="${route === id}" tabindex="${route === id ? 0 : -1}" ${attrs}>
                    ${deskIcon(icon)}
                    <span><strong>${title}</strong><small>${hint}</small></span>
                </button>`;

    ensureDeskIcons();
    modal.querySelector('.ms-card').innerHTML = `
        <header class="dk-win__head">
            ${avatar(student)}
            <div class="dk-win__copy">
                <h2 id="move-student-title" class="dk-win__title">${seatOnly
                    ? `Choose a class for ${escapeHtml(firstName(student))}`
                    : `Where is ${escapeHtml(firstName(student))} going?`}</h2>
                <p class="dk-win__sub">${currentLine}</p>
            </div>
            <button type="button" class="dk-win__close" data-ms-cancel aria-label="Close">&times;</button>
        </header>
        <div class="ms-body dk-win__body" data-route="${route}">
            ${seatOnly ? '' : `<div class="ms-routes" role="radiogroup" aria-label="Where they go">${
                routeButton(`data-ms-route="${ROUTE_CLASS}"`, ROUTE_CLASS, 'move', 'Another class', 'Every star goes with them')}${
                routeButton(`data-ms-route="${ROUTE_WAITING}"`, ROUTE_WAITING, 'waiting', 'Waiting list', 'Leaves your class for now')}</div>`}
            ${route === ROUTE_WAITING ? renderWaitingPanel(student, current) : renderClassPicker(student, current, { seatOnly })}
        </div>
        <footer class="ms-foot dk-win__foot">
            ${route === ROUTE_CLASS ? renderClassFacts(current, target) : ''}
            <div class="ms-journey${arrived ? ' is-new' : ''}">
                ${from}
                <svg class="ms-journey__path" viewBox="0 0 64 16" aria-hidden="true"><path d="M2 8h50M46 2l8 6-8 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
                ${to}
            </div>
            <button type="button" class="dk-btn dk-btn--text" data-ms-cancel>Cancel</button>
            <button type="button" id="move-student-confirm-btn" class="dk-btn dk-btn--gold" data-ms-confirm ${view.busy ? 'aria-busy="true"' : ''} ${canConfirm ? '' : 'disabled'}><span>${escapeHtml(confirmLabel)}</span></button>
        </footer>
    `;

    const nextBody = modal.querySelector('.ms-body');
    if (nextBody) nextBody.scrollTop = scrollTop;
    if (hadFocus) {
        const nextSearch = modal.querySelector('#move-student-search');
        nextSearch?.focus({ preventScroll: true });
        if (nextSearch && caret !== null) nextSearch.setSelectionRange(caret, caret);
    }
}

// ── Actions ────────────────────────────────────────────────────────────────

function close() {
    if (view.busy) return;
    hideModal(MODAL_ID);
}

async function offerUndo(message, onUndo) {
    try {
        const { showUndoBar } = await import('../../features/secretary/formerStudents.js');
        showUndoBar(message, onUndo);
    } catch (error) {
        console.error('Could not show the undo bar:', error);
        showToast(message, 'success');
    }
}

async function confirm() {
    const student = studentById(view.studentId);
    if (!student || view.busy) return;
    const waiting = isWaiting(student);
    const current = waiting ? null : classById(student.classId);
    const route = waiting ? ROUTE_CLASS : view.route;
    const target = route === ROUTE_CLASS ? classById(view.classId) : null;
    if (route === ROUTE_CLASS && !target) {
        showToast('Pick the class they move to.', 'info');
        return;
    }

    view.busy = true;
    render();
    try {
        if (route === ROUTE_WAITING) {
            await releaseStudentToPlacement({ studentId: student.id });
            view.busy = false;
            hideModal(MODAL_ID);
            if (current && isMine(current)) {
                offerUndo(`${student.name} is on the waiting list.`, async () => {
                    await allocateReturningStudents({ classId: current.id, studentIds: [student.id] });
                    showToast(`${student.name} is back in ${current.name}.`, 'success');
                });
            } else {
                showToast(`${student.name} is on the waiting list.`, 'success');
            }
        } else if (waiting) {
            await allocateReturningStudents({ classId: target.id, studentIds: [student.id] });
            view.busy = false;
            hideModal(MODAL_ID);
            showToast(`${student.name} is now in ${target.name}.`, 'success');
        } else {
            await transferStudentToClass({ studentId: student.id, classId: target.id });
            view.busy = false;
            hideModal(MODAL_ID);
            // They stay ours only when the new class is ours too, so only then can it be undone.
            if (current && isMine(target)) {
                offerUndo(`${student.name} moved to ${target.name}.`, async () => {
                    await transferStudentToClass({ studentId: student.id, classId: current.id });
                    showToast(`${student.name} is back in ${current.name}.`, 'success');
                });
            } else {
                showToast(`${student.name} moved to ${target.name}. ${target.createdBy?.name || 'Their new teacher'} has them now.`, 'success');
            }
        }
    } catch (error) {
        console.error('Could not move student:', error);
        view.busy = false;
        render();
        showToast(error?.message || 'Could not move that student. Please try again.', 'error');
    }
}

// ── Wiring ─────────────────────────────────────────────────────────────────

function bind(modal) {
    if (modal.dataset.msBound === '1') return;
    modal.dataset.msBound = '1';
    modal.classList.add('dk-veil');
    modal.querySelector('.ms-card').classList.add('dk-win');

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            close();
            return;
        }
        if (view.busy) return;
        if (event.target.closest('[data-ms-cancel]')) {
            close();
            return;
        }
        const routeBtn = event.target.closest('[data-ms-route]');
        if (routeBtn) {
            view.route = routeBtn.dataset.msRoute === ROUTE_WAITING ? ROUTE_WAITING : ROUTE_CLASS;
            render();
            modal.querySelector(`[data-ms-route="${view.route}"]`)?.focus({ preventScroll: true });
            return;
        }
        const classBtn = event.target.closest('[data-ms-class]');
        if (classBtn) {
            const id = classBtn.dataset.msClass;
            view.classId = view.classId === id ? '' : id;
            render();
            modal.querySelector(`[data-ms-class="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
            return;
        }
        if (event.target.closest('[data-ms-other-leagues]')) {
            view.showOtherLeagues = true;
            render();
            return;
        }
        if (event.target.closest('[data-ms-confirm]')) confirm();
    });

    modal.addEventListener('input', (event) => {
        if (event.target.id !== 'move-student-search') return;
        view.query = event.target.value;
        render({ keepFocus: true });
    });

    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            close();
            return;
        }
        // Arrow keys switch between the two routes, like a radio group.
        const routeBtn = event.target.closest?.('[data-ms-route]');
        if (routeBtn && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
            event.preventDefault();
            view.route = view.route === ROUTE_CLASS ? ROUTE_WAITING : ROUTE_CLASS;
            render();
            modal.querySelector(`[data-ms-route="${view.route}"]`)?.focus({ preventScroll: true });
        }
    });
}

export function openMoveStudentModal(studentId, options = {}) {
    const student = studentById(studentId);
    const modal = document.getElementById(MODAL_ID);
    if (!student || !modal) return;
    if (student.enrollmentStatus === 'inactive') {
        showToast(`${student.name} has left the school.`, 'info');
        return;
    }
    Object.assign(view, {
        studentId,
        route: options.route === ROUTE_WAITING ? ROUTE_WAITING : ROUTE_CLASS,
        classId: '',
        query: '',
        showOtherLeagues: false,
        busy: false
    });
    modal.dataset.studentId = studentId;
    bind(modal);
    render();
    showAnimatedModal(MODAL_ID);
    requestAnimationFrame(() => {
        const focusTarget = modal.querySelector('.ms-route[aria-checked="true"]')
            || modal.querySelector('#move-student-search')
            || modal.querySelector('[data-ms-cancel]');
        focusTarget?.focus({ preventScroll: true });
    });
}
