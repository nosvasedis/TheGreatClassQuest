// features/placementWizard.js — Student placement: returning students get this year's class.
// One window. Left: who is waiting, grouped by last year's class (or league, or A–Z). Right: this
// year's classes with the best fit first. Tick a whole group, check the class, press Seat.
import * as state from '../state.js';
import { openOfficeModal, closeOfficeModal, releaseOfficeScrollLock } from './secretary/officeModal.js';
import { showToast } from '../ui/effects.js';
import { getGuildBadgeHtml, getGuildHouseDisplay } from './guilds.js';
import { escapeHtml, setBusyState } from './roles/shared.js';
import { byName, renderOfficeAvatar } from './secretary/helpers.js';
import { classChoice, emptyNote, glyph, leagueTag, officeObject, searchBox, windowShell } from './secretary/parts.js';
import { allocateReturningStudents, finalizeRollover } from '../utils/adminRuntime.js';
import { openLeaveDialog } from './secretary/formerStudents.js';
import {
    PLACEMENT_GROUP_MODES,
    buildRosterCounts,
    getActivePlacementClasses,
    getUnplacedStudents,
    groupPendingStudents,
    suggestClassesForStudent,
    suggestDestinationClasses
} from '../utils/returningStudents.js';

const WIZARD_ID = 'september-placement-wizard';
const MODES = [
    { key: PLACEMENT_GROUP_MODES.CLASS, label: 'Last year’s class' },
    { key: PLACEMENT_GROUP_MODES.LEAGUE, label: 'League' },
    { key: PLACEMENT_GROUP_MODES.ALPHA, label: 'A–Z' }
];

const fresh = () => ({
    groupMode: PLACEMENT_GROUP_MODES.CLASS,
    search: '',
    selected: new Set(),
    classId: null,
    classChosen: false, // the secretary picked it; until then the best fit follows the ticked students
    open: new Set(), // groups that show their names
    side: 'students', // a phone shows one side at a time
    seating: false
});
let wizard = fresh();
let onPlacementRerender = null;

// ── Data ───────────────────────────────────────────────────────────────────

const pendingStudents = () => getUnplacedStudents(state.get('allStudents') || []);
const activeClasses = () => getActivePlacementClasses(state.get('allSchoolClasses') || []).slice().sort(byName);
const visibleGroups = () => groupPendingStudents(state.get('allStudents') || [], wizard.groupMode, wizard.search);
const suggestionOptions = () => ({ rosterCounts: buildRosterCounts(state.get('allStudents') || []), perspective: 'secretary' });
const classById = (classId) => (state.get('allSchoolClasses') || []).find((item) => item.id === classId) || null;
const plural = (count, one, many) => (count === 1 ? one : many);

function most(students, field) {
    const counts = new Map();
    students.forEach((student) => {
        const value = String(student[field] || '').trim();
        if (value) counts.set(value, (counts.get(value) || 0) + 1);
    });
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

/** This year's classes, the best fit for the ticked students first; by name while nobody is ticked. */
function rankedClasses() {
    const options = suggestionOptions();
    if (!wizard.selected.size) return activeClasses().map((classData) => ({ classData, rosterCount: Number(options.rosterCounts[classData.id] || 0) }));
    const students = pendingStudents().filter((student) => wizard.selected.has(student.id));
    return suggestDestinationClasses({
        students,
        previousLeague: most(students, 'previousQuestLevel'),
        previousClassName: most(students, 'previousClassName')
    }, activeClasses(), options);
}

function pruneSelection() {
    const waiting = new Set(pendingStudents().map((student) => student.id));
    wizard.selected = new Set([...wizard.selected].filter((id) => waiting.has(id)));
    const destination = wizard.classId && classById(wizard.classId);
    if (!destination || destination.status === 'archived') Object.assign(wizard, { classId: null, classChosen: false });
}

// ── Students ───────────────────────────────────────────────────────────────

function renderStudent(student, classes, options) {
    const picked = wizard.selected.has(student.id);
    const id = escapeHtml(student.id);
    const name = escapeHtml(student.name);
    const house = getGuildHouseDisplay(student.guildId);
    const fit = classes ? suggestClassesForStudent(student, classes, options).find((entry) => entry.score > 0) : null;
    const line = [
        wizard.groupMode === PLACEMENT_GROUP_MODES.CLASS ? '' : (student.previousClassName || 'Previous class unknown'),
        wizard.groupMode === PLACEMENT_GROUP_MODES.LEAGUE ? '' : (student.previousQuestLevel || 'League not recorded'),
        fit ? `fits ${fit.classData.name}` : ''
    ].filter(Boolean).join(' · ');
    return `
        <li class="so-row${picked ? ' is-picked' : ''}">
            <button type="button" class="so-row__open" data-placement-toggle-student="${id}" role="checkbox" aria-checked="${picked}" aria-label="${name}">
                <span class="so-tickbox">${glyph('check')}</span>
                ${renderOfficeAvatar(student)}
                <span class="so-row__copy"><strong>${name}</strong><small>${escapeHtml(line)}</small></span>
                ${house.assigned ? `<span class="so-seating__guild" title="${escapeHtml(house.name)}">${getGuildBadgeHtml(student.guildId, 'w-7 h-7')}</span>` : ''}
            </button>
            <button type="button" class="so-mini so-mini--leave" data-placement-left="${id}" aria-label="${name} is leaving the school">${officeObject('door')}<span>Leaves</span></button>
        </li>`;
}

function renderGroup(group, classes, options) {
    const alpha = wizard.groupMode === PLACEMENT_GROUP_MODES.ALPHA;
    const picked = group.students.filter((student) => wizard.selected.has(student.id)).length;
    const open = alpha || Boolean(wizard.search.trim()) || wizard.open.has(group.key);
    const key = escapeHtml(group.key);
    const names = open ? `<ul class="so-rows">${group.students.map((student) => renderStudent(student, classes, options)).join('')}</ul>` : '';
    if (alpha) return `<section class="so-seating__letter"><h4 class="so-h3">${escapeHtml(group.title)}</h4>${names}</section>`;
    const all = picked === group.students.length;
    const count = group.students.length;
    const line = [group.previousTeacher?.name, group.naturalNextLeague && `next league: ${group.naturalNextLeague}`].filter(Boolean).join(' · ');
    return `
        <section class="so-seating__group${picked ? ' is-picked' : ''}${open ? ' is-open' : ''}">
            <header>
                <button type="button" class="so-seating__all" data-placement-group="${key}" role="checkbox" aria-checked="${all ? 'true' : picked ? 'mixed' : 'false'}">
                    <span class="so-tickbox">${glyph('check')}</span>
                    <span class="so-row__copy"><strong>${escapeHtml(group.title)}</strong>${line ? `<small>${escapeHtml(line)}</small>` : ''}</span>
                    ${wizard.groupMode === PLACEMENT_GROUP_MODES.CLASS ? leagueTag(group.previousLeague) : ''}
                </button>
                <button type="button" class="so-mini so-mini--text so-seating__names" data-placement-unfold="${key}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} the ${count} ${plural(count, 'name', 'names')} of ${escapeHtml(group.title)}">${picked && !all ? `${picked} of ${count}` : `${count} ${plural(count, 'student', 'students')}`}${glyph('down')}</button>
            </header>
            ${names}
        </section>`;
}

function renderStudents() {
    const groups = visibleGroups();
    if (!groups.length) return emptyNote({ object: 'question', title: 'No matches for that search', line: 'Try another name, class, teacher or league.' });
    const alpha = wizard.groupMode === PLACEMENT_GROUP_MODES.ALPHA;
    const visible = groups.flatMap((group) => group.students);
    const picked = visible.filter((student) => wizard.selected.has(student.id)).length;
    const classes = alpha ? activeClasses() : null;
    const options = alpha ? suggestionOptions() : null;
    return `
        <div class="so-seating__pick">
            <span>${picked ? `${picked} of ${visible.length} chosen` : alpha ? 'Tick the students.' : 'Tick a group, or open it for the names.'}</span>
            <button type="button" class="so-mini so-mini--text" data-placement-select-all ${picked === visible.length ? 'disabled' : ''}>Select all</button>
            <button type="button" class="so-mini so-mini--text" data-placement-select-none ${picked ? '' : 'disabled'}>Unselect all</button>
        </div>
        ${groups.map((group) => renderGroup(group, classes, options)).join('')}`;
}

// ── Classes ────────────────────────────────────────────────────────────────

function renderClasses() {
    const ranked = rankedClasses();
    if (!ranked.length) {
        return emptyNote({
            object: 'desk',
            title: 'No classes yet this year',
            line: 'Open this year’s first class. You come straight back here afterwards.',
            action: `<button type="button" class="so-btn so-btn--blue" data-placement-open-class-desk>${officeObject('desk')}Open a new class</button>`
        });
    }
    const chosen = wizard.selected.size > 0;
    return `
        <div class="so-seats so-seats--list">
            ${ranked.map((entry) => {
                const { classData, rosterCount } = entry;
                return classChoice({
                    classData,
                    attrs: `data-placement-class="${escapeHtml(classData.id)}"`,
                    line: [classData.createdBy?.name || 'Teacher', classData.questLevel, rosterCount ? `${rosterCount} already seated` : 'empty and ready'].filter(Boolean).join(' · '),
                    selected: wizard.classId === classData.id,
                    best: Boolean(chosen && entry.isBest && entry.score > 0)
                });
            }).join('')}
        </div>`;
}

// ── Window ─────────────────────────────────────────────────────────────────

function ensureWizard() {
    let modal = document.getElementById(WIZARD_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = WIZARD_ID;
    modal.className = 'office-dialog so-veil so-veil--wide hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'placement-wizard-title');
    modal.innerHTML = windowShell({ id: 'placement-wizard', closeAttr: 'data-placement-close', object: 'chair' });
    modal.querySelector('#placement-wizard-title').textContent = 'Student placement';
    document.body.appendChild(modal);
    modal.addEventListener('click', handleClick);
    modal.addEventListener('input', (event) => {
        if (event.target.id !== 'placement-wizard-search') return;
        wizard.search = event.target.value;
        paintWizard();
        modal.querySelector('[data-placement-students]')?.scrollTo(0, 0);
    });
    modal.addEventListener('keydown', (event) => { if (event.key === 'Escape') closePlacementWizard(); });
    return modal;
}

function renderFrame() {
    return `
        <div class="so-seating">
            <section class="so-seating__side" aria-label="Who is waiting">
                <h4 class="so-h3">1. Who is coming back?</h4>
                <div class="so-bar">
                    ${searchBox('placement-wizard-search', wizard.search, 'Name, class, teacher or league')}
                    <div class="so-chips" role="group" aria-label="Group the students by">
                        ${MODES.map((mode) => `<button type="button" class="so-chip so-chip--plain" data-placement-group-mode="${mode.key}">${mode.label}</button>`).join('')}
                    </div>
                </div>
                <div class="so-seating__list custom-scrollbar" data-placement-students></div>
            </section>
            <section class="so-seating__side so-seating__side--classes" aria-label="This year’s classes">
                <h4 class="so-h3">2. Which class this year?</h4>
                <div class="so-seating__list custom-scrollbar" data-placement-classes></div>
            </section>
        </div>`;
}

function renderFooter() {
    const count = wizard.selected.size;
    const destination = classById(wizard.classId);
    const label = !count ? 'Tick who is coming back' : !destination ? 'Pick a class' : `Seat ${count} ${plural(count, 'student', 'students')} in ${escapeHtml(destination.name)}`;
    return `
        <button type="button" class="so-btn so-btn--quiet so-seating__turn" data-placement-side="${wizard.side === 'students' ? 'classes' : 'students'}" ${wizard.side === 'students' && !count ? 'disabled' : ''}>${wizard.side === 'students' ? 'Choose the class' : `${glyph('back')}Students`}</button>
        <button type="button" class="so-btn so-btn--blue" data-placement-seat ${count && destination ? '' : 'disabled'}>${officeObject('chair')}${label}</button>`;
}

const HOOKS = ['toggleStudent', 'group', 'unfold', 'class', 'side', 'selectAll', 'selectNone'];

/** A way back to the pressed button after its list was drawn again. */
function focusKey(modal) {
    const el = document.activeElement;
    if (!modal.contains(el)) return null;
    const hook = HOOKS.find((name) => el.dataset?.[`placement${name[0].toUpperCase()}${name.slice(1)}`] !== undefined);
    if (!hook) return null;
    const attr = `data-placement-${hook.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
    const value = el.getAttribute(attr);
    return () => [...modal.querySelectorAll(`[${attr}]`)].find((item) => item.getAttribute(attr) === value)?.focus({ preventScroll: true });
}

function paintWizard() {
    const modal = ensureWizard();
    const waiting = pendingStudents().length;
    const body = modal.querySelector('#placement-wizard-body');
    const footer = modal.querySelector('#placement-wizard-footer');
    const subtitle = modal.querySelector('#placement-wizard-subtitle');
    modal.dataset.side = wizard.side;
    if (!waiting) {
        subtitle.textContent = 'Everyone has a class.';
        body.innerHTML = emptyNote({ object: 'tick', title: 'All returning students are seated', line: 'If someone is waiting later, you can open this again.' });
        footer.innerHTML = '<button type="button" class="so-btn so-btn--blue" data-placement-close>Done</button>';
        return;
    }
    subtitle.textContent = `${waiting} returning ${plural(waiting, 'student still needs', 'students still need')} a class.`;
    if (!wizard.classChosen) {
        const best = wizard.selected.size ? rankedClasses()[0] : null;
        wizard.classId = best?.score > 0 ? best.classData.id : null;
    }
    const refocus = focusKey(modal);
    if (!body.querySelector('.so-seating')) body.innerHTML = renderFrame();
    const lists = [['[data-placement-students]', renderStudents], ['[data-placement-classes]', renderClasses]];
    for (const [selector, render] of lists) {
        const list = body.querySelector(selector);
        const { scrollTop } = list;
        list.innerHTML = render();
        list.scrollTop = scrollTop;
    }
    body.querySelectorAll('[data-placement-group-mode]').forEach((button) => {
        const active = button.dataset.placementGroupMode === wizard.groupMode;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
    });
    if (!wizard.seating) footer.innerHTML = renderFooter();
    refocus?.();
}

// ── Actions ────────────────────────────────────────────────────────────────

function select(ids, on) {
    ids.forEach((id) => (on ? wizard.selected.add(id) : wizard.selected.delete(id)));
    if (!wizard.selected.size) wizard.classChosen = false;
    paintWizard();
}

async function openClassDesk() {
    closePlacementWizard();
    const { openClassWizard } = await import('./classWizard.js');
    const rerender = onPlacementRerender;
    const backToPlacement = () => openPlacementWizard({ onRerender: rerender });
    openClassWizard({ create: true, onRerender: rerender, onCreated: backToPlacement, onCancelled: backToPlacement });
}

function handleClick(event) {
    if (wizard.seating) return;
    const button = event.target.closest('button');
    if (!button) {
        if (event.target.id === WIZARD_ID && !wizard.selected.size) closePlacementWizard();
        return;
    }
    const data = button.dataset;
    if ('placementClose' in data) closePlacementWizard();
    else if ('placementOpenClassDesk' in data) void openClassDesk();
    // The same leaving window as Admin → Students & Classes, opened on top of placement.
    else if (data.placementLeft) openLeaveDialog(data.placementLeft);
    else if (data.placementGroupMode) {
        Object.assign(wizard, { groupMode: data.placementGroupMode, selected: new Set(), open: new Set(), classChosen: false });
        paintWizard();
        document.querySelector(`#${WIZARD_ID} [data-placement-students]`)?.scrollTo(0, 0);
    } else if (data.placementGroup) {
        const group = visibleGroups().find((entry) => entry.key === data.placementGroup);
        const ids = (group?.students || []).map((student) => student.id);
        const on = !ids.every((id) => wizard.selected.has(id));
        if (on) wizard.open.add(data.placementGroup);
        select(ids, on);
    } else if (data.placementUnfold) {
        if (!wizard.open.delete(data.placementUnfold)) wizard.open.add(data.placementUnfold);
        paintWizard();
    } else if ('placementSelectAll' in data || 'placementSelectNone' in data) {
        select(visibleGroups().flatMap((group) => group.students.map((student) => student.id)), 'placementSelectAll' in data);
    } else if (data.placementToggleStudent) select([data.placementToggleStudent], !wizard.selected.has(data.placementToggleStudent));
    else if (data.placementClass) {
        Object.assign(wizard, { classId: data.placementClass, classChosen: true });
        paintWizard();
    } else if (data.placementSide) {
        wizard.side = data.placementSide;
        paintWizard();
    } else if ('placementSeat' in data) void runSeat(button);
}

async function quietlyFinalizePlacement() {
    try {
        await finalizeRollover({ schoolYearKey: state.getActiveSchoolYearKey() });
        showToast('Guilds are synced for this year.', 'success');
    } catch (error) {
        console.warn('Could not sync guilds after placement:', error);
    }
}

async function runSeat(button) {
    const { classId } = wizard;
    const studentIds = [...wizard.selected];
    if (!classId || !studentIds.length || wizard.seating) return;
    wizard.seating = true;
    setBusyState(button, true, 'Seating...');
    try {
        const result = await allocateReturningStudents({ classId, studentIds });
        const placed = result?.placedCount || studentIds.length;
        const seated = new Set(studentIds);
        state.setAllStudents((state.get('allStudents') || []).map((student) => (
            seated.has(student.id) ? { ...student, enrollmentStatus: 'active', classId } : student
        )));
        showToast(`${placed} ${plural(placed, 'student', 'students')} seated in ${classById(classId)?.name || 'their class'}.`, 'success');
        Object.assign(wizard, { selected: new Set(), open: new Set(), classId: null, classChosen: false, side: 'students', seating: false });
        onPlacementRerender?.();
        paintWizard();
        if (!pendingStudents().length) await quietlyFinalizePlacement();
    } catch (error) {
        console.error('Allocation failed:', error);
        showToast(error?.message || 'Could not place those students.', 'error');
        wizard.seating = false;
        paintWizard();
    }
}

export function openPlacementWizard({ onRerender } = {}) {
    if (typeof onRerender === 'function') onPlacementRerender = onRerender;
    if (!pendingStudents().length) {
        showToast('Nobody is waiting for student placement.', 'info');
        return;
    }
    wizard = fresh();
    const modal = ensureWizard();
    modal.querySelector('#placement-wizard-body').innerHTML = '';
    paintWizard();
    document.body.classList.add('placement-wizard-open');
    openOfficeModal(modal);
    requestAnimationFrame(() => modal.querySelector('#placement-wizard-search')?.focus({ preventScroll: true }));
}

export function closePlacementWizard() {
    if (wizard.seating) return;
    closeOfficeModal(document.getElementById(WIZARD_ID), { onClosed: releaseOfficeScrollLock });
}

export function isPlacementWizardOpen() {
    const modal = document.getElementById(WIZARD_ID);
    return Boolean(modal && !modal.classList.contains('hidden'));
}

export function refreshPlacementWizardIfOpen() {
    if (!isPlacementWizardOpen()) return;
    pruneSelection();
    paintWizard();
}
