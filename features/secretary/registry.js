// features/secretary/registry.js — Admin → Students & Classes.
// One place for the whole student journey: enrol a new student, seat returning
// students, give teachers their classes, and look after students who have left.
import { teacherFaceHtml, teacherPortraitOf } from '../teacherHero/teacherFace.mjs';
import * as state from '../../state.js';
import { canUseFeature } from '../../utils/subscription.js';
import { escapeHtml } from '../roles/shared.js';
import { byName, formatClassSchedule, getClassMap, isStudentWaiting, liveSchoolClasses, liveStudents, plainText, renderOfficeAvatar } from './helpers.js';
import { cabinet, classEmblem, emptyNote, glyph, leagueTag, officeObject, pageHead, searchBox, tabRow } from './parts.js';
import {
    LEAVE_REASONS,
    formatLeftDate,
    getFormerStudents,
    loadFormerStudents,
    reasonMeta
} from './formerStudents.js';

export const REGISTRY_LANES = Object.freeze([
    { key: 'students', label: 'Students', object: 'family' },
    { key: 'classes', label: 'Classes', object: 'desk' },
    { key: 'former', label: 'Former students', object: 'suitcase' }
]);

function view() {
    return state.get('secretaryView') || {};
}

function currentLane() {
    const lane = view().registryLane;
    return REGISTRY_LANES.some((item) => item.key === lane) ? lane : 'students';
}

const enrolledStudents = liveStudents;
const waitingStudents = () => enrolledStudents().filter(isStudentWaiting);
const SEARCH_LIMIT = 40;

function rosterCount(classId) {
    return enrolledStudents().filter((student) => student.classId === classId && student.enrollmentStatus !== 'pendingPlacement').length;
}

function matches(query, ...fields) {
    const needle = plainText(query).trim();
    return !needle || fields.some((field) => plainText(field).includes(needle));
}

// The two ways in: a class, then the students in it. Anyone waiting for a seat gets the gold button.
// Every class drawer below carries its own Enrol and Edit too.
function renderDeskActions(hasFullConsole) {
    const waiting = waitingStudents().length;
    const classCount = liveSchoolClasses().length;
    const lock = hasFullConsole ? '' : `<small class="so-lock">${officeObject('gem')}Elite</small>`;
    return `
        <button type="button" class="so-btn ${classCount ? 'so-btn--quiet' : 'so-btn--blue'}" data-secretary-new-class>${officeObject('desk')}Open a new class${lock}</button>
        <button type="button" id="school-year-student-desk-open-btn" class="so-btn ${classCount ? 'so-btn--blue' : 'so-btn--quiet'}">${officeObject('person')}Enrol a new student${lock}</button>
        ${waiting ? `<button type="button" id="school-year-placement-open-btn" class="so-btn so-btn--gold" aria-label="Seat returning students: ${waiting} waiting">${officeObject('chair')}Seat ${waiting} returning</button>` : ''}`;
}

function renderLaneTabs(lane) {
    const former = getFormerStudents();
    const counts = {
        students: enrolledStudents().length,
        classes: liveSchoolClasses().length,
        former: former.status === 'ready' ? former.items.length : null
    };
    return tabRow(REGISTRY_LANES.map((item) => ({ ...item, count: counts[item.key] })), lane, 'data-secretary-registry-lane', 'Students and classes');
}

function renderStudentRow(student, classData, { showClass = false } = {}) {
    const waiting = isStudentWaiting(student);
    const name = escapeHtml(student.name);
    const id = escapeHtml(student.id);
    const line = waiting
        ? (student.previousClassName ? `Last year: ${student.previousClassName}` : 'Returning student')
        : showClass ? `${classData?.name || 'Class'} · ${classData?.createdBy?.name || 'Teacher'}` : (student.heroClass ? `${student.heroClass} hero` : 'Hero path not chosen yet');
    return `
        <li class="so-row">
            <button type="button" class="so-row__open" data-secretary-card="${id}" aria-label="Open ${name}">
                ${renderOfficeAvatar(student)}
                <span class="so-row__copy"><strong>${name}</strong><small>${escapeHtml(line)}</small></span>
                ${waiting ? '<span class="so-stamp so-stamp--rose">Waiting</span>' : ''}
            </button>
            <button type="button" class="so-mini" data-secretary-edit-student="${id}" aria-label="Edit ${name}">${officeObject('pencil')}<span>Edit</span></button>
            <button type="button" class="so-mini so-mini--leave" data-secretary-leave-student="${id}" aria-label="${name} is leaving the school">${officeObject('door')}<span>Leaves</span></button>
        </li>`;
}

function renderFound(students, classMap) {
    const shown = students.slice(0, SEARCH_LIMIT);
    return `
        <div class="so-sheet">
            <h3 class="so-h3">Found<b class="so-h3__calm">${students.length}</b></h3>
            <ul class="so-rows">${shown.map((student) => renderStudentRow(student, classMap.get(student.classId), { showClass: true })).join('')}</ul>
            ${students.length > shown.length ? `<p class="so-hint">Showing the first ${shown.length}. Type a little more to find the right one.</p>` : ''}
        </div>`;
}

function renderStudentsLane() {
    const search = String(view().registrySearch || '').trim();
    const hasFullConsole = canUseFeature('secretaryAccess');
    const classMap = getClassMap();
    const classes = liveSchoolClasses().slice().sort(byName);
    const students = enrolledStudents()
        .filter((student) => {
            const classData = classMap.get(student.classId);
            return matches(search, student.name, student.heroClass, classData?.name, classData?.questLevel, classData?.createdBy?.name, student.previousClassName);
        })
        .sort(byName);

    if (search && students.length) return renderFound(students, classMap);
    if (!students.length && (search || !classes.length)) {
        return `<div class="so-sheet">${emptyNote({
            object: search ? 'question' : 'desk',
            title: search ? 'Nobody matches that search' : 'No students yet',
            line: search ? 'Try a first name, a class, or a teacher.' : 'Open this year’s first class, then enrol students into it.',
            action: !search && hasFullConsole ? `<button type="button" class="so-btn so-btn--blue" data-secretary-new-class>${officeObject('desk')}Open a new class</button>` : ''
        })}</div>`;
    }

    const groups = new Map(classes.map((item) => [item.id, []]));
    for (const student of students) {
        const key = isStudentWaiting(student) || !classMap.has(student.classId) ? '__waiting' : student.classId;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(student);
    }
    const keys = [...groups.keys()].sort((a, b) => (b === '__waiting') - (a === '__waiting') || byName(classMap.get(a), classMap.get(b)));
    const picked = groups.has(view().registryDrawer);
    const open = picked ? view().registryDrawer : keys.find((key) => key !== '__waiting') || keys[0];
    const list = groups.get(open);
    const classData = classMap.get(open) || null;
    const id = escapeHtml(open);
    const file = `
        <header class="so-file__head">
            ${classEmblem(classData)}
            <div class="so-file__copy">
                <h3>${escapeHtml(classData?.name || 'Waiting for a class')} ${leagueTag(classData?.questLevel)}</h3>
                <p>${classData ? `${escapeHtml(classData.createdBy?.name || 'Teacher')} · ${escapeHtml(formatClassSchedule(classData))}` : 'Returning or re-admitted students who still need a class this year.'}</p>
            </div>
            ${classData ? (hasFullConsole ? `
                <button type="button" class="so-btn so-btn--sm so-btn--blue" data-secretary-enrol-in="${id}" aria-label="Enrol a new student in ${escapeHtml(classData.name)}">${glyph('plus')}Enrol</button>
                <button type="button" class="so-btn so-btn--sm so-btn--quiet" data-secretary-open-class-desk="${id}">${officeObject('pencil')}Edit class</button>` : '')
        : `<button type="button" class="so-btn so-btn--sm so-btn--gold" data-secretary-registry-seat>${officeObject('chair')}Seat them</button>`}
        </header>
        ${list.length ? `<ul class="so-rows">${list.map((student) => renderStudentRow(student, classData)).join('')}</ul>`
        : emptyNote({ object: 'chair', title: 'This class is empty', line: 'Enrol a new student, or move someone here from their card.' })}`;
    return cabinet({
        name: 'registry',
        open,
        picked,
        file,
        drawers: keys.map((key) => {
            const item = classMap.get(key);
            return { key, name: item?.name || 'Waiting', line: item?.createdBy?.name || 'No class yet', count: groups.get(key).length, emblem: classEmblem(item), tone: item ? '' : 'waiting' };
        })
    });
}

function renderClassesLane() {
    const search = String(view().registrySearch || '').trim();
    const classes = liveSchoolClasses()
        .filter((item) => matches(search, item.name, item.questLevel, item.createdBy?.name))
        .sort(byName);
    const hasFullConsole = canUseFeature('secretaryAccess');
    if (!classes.length && search) return `<div class="so-sheet">${emptyNote({ object: 'question', title: 'No class matches that search', line: 'Try a class name, a league or a teacher.' })}</div>`;
    return `
        <div class="so-classes">
            ${classes.map((item) => {
                const count = rosterCount(item.id);
                const id = escapeHtml(item.id);
                const name = escapeHtml(item.name);
                return `
                    <article class="so-class so-class--desk">
                        ${classEmblem(item)}
                        <div class="so-class__copy">
                            <strong>${name}</strong>
                            <small>${teacherFaceHtml(teacherPortraitOf(item), 'so-teacher')}${escapeHtml(item.createdBy?.name || 'No teacher yet')} · ${count} ${count === 1 ? 'student' : 'students'}</small>
                            ${leagueTag(item.questLevel)}
                        </div>
                        <p class="so-class__when">${escapeHtml(formatClassSchedule(item))}</p>
                        <div class="so-class__jobs">
                            ${hasFullConsole ? `
                                <button type="button" class="so-mini" data-secretary-enrol-in="${id}" aria-label="Enrol a new student in ${name}">${officeObject('person')}Enrol</button>
                                <button type="button" class="so-mini" data-secretary-open-class-desk="${id}" aria-label="Edit ${name}">${officeObject('pencil')}Edit</button>` : ''}
                            <button type="button" class="so-mini" data-secretary-view-class="${id}" aria-label="See how ${name} is doing">${officeObject('desk')}View</button>
                        </div>
                    </article>`;
            }).join('')}
            ${hasFullConsole && !search ? `
                <button type="button" class="so-class so-class--new" data-secretary-new-class>
                    ${officeObject('desk')}<span class="so-class__copy"><strong>Open a new class</strong><small>Name, emblem, league, days and teacher.</small></span>
                </button>` : ''}
        </div>`;
}

function renderFormerCard(former) {
    const meta = reasonMeta(former.leftReason);
    const teacher = former.formerTeacher?.name || former.createdBy?.name || '';
    const id = escapeHtml(former.id);
    return `
        <li class="so-row so-row--former">
            ${renderOfficeAvatar(former, { muted: true })}
            <span class="so-row__copy">
                <strong>${escapeHtml(former.name)} <span class="so-stamp so-stamp--${meta.tone}">${escapeHtml(meta.stamp)}</span></strong>
                <small>Left ${escapeHtml(formatLeftDate(former.leftSchoolAt))}${former.formerClassName ? ` · was in ${escapeHtml(former.formerClassName)}` : ''}${teacher ? ` with ${escapeHtml(teacher)}` : ''}</small>
                ${former.leftNote ? `<em>“${escapeHtml(former.leftNote)}”</em>` : ''}
            </span>
            <button type="button" class="so-btn so-btn--sm so-btn--blue" data-secretary-return-student="${id}">${officeObject('door')}Bring back</button>
            <button type="button" class="so-erase" data-secretary-delete-former="${id}" aria-label="Delete ${escapeHtml(former.name)} forever">${glyph('trash')}<span>Delete forever</span></button>
        </li>`;
}

function renderFormerLane() {
    const former = getFormerStudents();
    if (former.status === 'idle') void loadFormerStudents();
    const search = view().registrySearch || '';
    const filter = view().formerFilter || 'all';
    const counts = LEAVE_REASONS.reduce((acc, reason) => ({
        ...acc,
        [reason.key]: former.items.filter((item) => reasonMeta(item.leftReason).key === reason.key).length
    }), {});
    const items = former.items.filter((item) => (filter === 'all' || reasonMeta(item.leftReason).key === filter)
        && matches(search, item.name, item.formerClassName, item.formerTeacher?.name, item.leftNote));

    let body;
    if (former.status === 'loading' || former.status === 'idle') {
        body = `<ul class="so-rows" aria-busy="true" aria-label="Opening the file">${'<li class="so-row so-row--wait"><i></i><span></span></li>'.repeat(4)}</ul>`;
    } else if (former.status === 'error' && !former.items.length) {
        body = emptyNote({
            object: 'lock',
            title: 'Could not open the former students file',
            line: former.error,
            action: `<button type="button" class="so-btn so-btn--blue" data-secretary-former-reload>${glyph('renew')}Try again</button>`
        });
    } else if (!items.length) {
        body = emptyNote({
            object: former.items.length ? 'question' : 'suitcase',
            title: former.items.length ? 'Nobody matches' : 'No former students',
            line: former.items.length ? 'Try another name or reason.' : 'When a student leaves, choose Leaves on their row. Their record is kept here, ready to bring back.'
        });
    } else {
        body = `<ul class="so-rows">${items.map(renderFormerCard).join('')}</ul>`;
    }
    const chip = (key, label, object, count) => `
        <button type="button" class="so-chip${filter === key ? ' is-active' : ''}" data-secretary-former-filter="${key}" aria-pressed="${filter === key}">${officeObject(object)}${escapeHtml(label)}<b>${count}</b></button>`;

    return `
        <div class="so-sheet">
            <div class="so-chips" role="group" aria-label="Filter by reason">
                ${chip('all', 'All', 'folder', former.items.length)}
                ${LEAVE_REASONS.map((reason) => chip(reason.key, reason.label, reason.object, counts[reason.key])).join('')}
            </div>
            <p class="so-hint">Former students keep every star, grade and note. Nothing is deleted unless you choose Delete forever.</p>
            ${body}
        </div>`;
}

const SEARCH_WORDS = { students: 'Student, class or teacher', classes: 'Class, league or teacher', former: 'Former student' };

export function renderRegistry() {
    const lane = currentLane();
    const body = lane === 'classes' ? renderClassesLane() : lane === 'former' ? renderFormerLane() : renderStudentsLane();
    return `
        ${pageHead({ object: 'cabinet', title: 'Students &amp; Classes', line: 'Enrol, seat, edit, or bring someone back.', actions: renderDeskActions(canUseFeature('secretaryAccess')) })}
        <div class="so-bar">
            ${renderLaneTabs(lane)}
            ${searchBox('secretary-registry-search', view().registrySearch, SEARCH_WORDS[lane])}
        </div>
        <div data-secretary-live="registry-results">${body}</div>
    `;
}

// A short roll call for other screens, pointing into the registry.
export function renderRegistryRollCall() {
    const former = getFormerStudents();
    const waiting = waitingStudents().length;
    const plate = (link, object, value, label, alert = false) => `
        <button type="button" class="so-roll${alert ? ' is-alert' : ''}" data-secretary-registry-link="${link}">${officeObject(object)}<strong>${value}</strong><span>${label}</span></button>`;
    return `
        <section class="so-rollcall" aria-label="Students and classes">
            ${plate('students', 'family', enrolledStudents().length, 'students')}
            ${plate('classes', 'desk', liveSchoolClasses().length, 'classes')}
            ${plate('students', 'chair', waiting, 'waiting for a class', waiting > 0)}
            ${plate('former', 'suitcase', former.status === 'ready' ? former.items.length : '—', 'former students')}
        </section>`;
}
