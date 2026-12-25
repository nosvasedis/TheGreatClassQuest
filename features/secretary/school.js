// features/secretary/school.js — how the school is doing: every class at a glance, every student in their class drawer.
// Read only. Enrolling, moving and editing live in Admin → Students & Classes.
import * as state from '../../state.js';
import { escapeHtml } from '../roles/shared.js';
import {
    byName,
    filteredClasses,
    filteredStudents,
    formatClassSchedule,
    getClassMap,
    getLatestScoresByStudent,
    getStudentScoreMap,
    isStudentWaiting,
    liveSchoolClasses,
    renderOfficeAvatar
} from './helpers.js';
import { getAssessmentValueLabel } from '../assessmentConfig.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getNextLessonDate, parseDDMMYYYY } from '../../utils.js';
import { getGuildHouseDisplay } from '../guilds.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { renderClassCockpit } from './classCockpit.js';
import { cabinet, classEmblem, emptyNote, glyph, leagueTag, officeObject, pageHead, searchBox, tabRow } from './parts.js';

function formatLessonLabel(dateKey) {
    if (!dateKey) return 'No upcoming lesson';
    const parsed = parseDDMMYYYY(dateKey);
    if (!parsed || Number.isNaN(parsed.getTime())) return dateKey;
    return parsed.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function renderClassesList() {
    const classes = filteredClasses().slice().sort(byName);
    const allSchoolClasses = state.get('allSchoolClasses') || [];
    const overrides = state.get('allScheduleOverrides') || [];
    const holidays = state.get('schoolHolidayRanges') || [];
    const sizes = new Map();
    for (const student of state.get('allStudents') || []) {
        if (student.enrollmentStatus !== 'inactive') sizes.set(student.classId, (sizes.get(student.classId) || 0) + 1);
    }
    if (!liveSchoolClasses().length) return emptyNote({ object: 'desk', title: 'No classes yet', line: 'Open the first class under Students & Classes, and it will be here.' });
    if (!classes.length) return emptyNote({ object: 'desk', title: 'No class matches', line: 'Try a class name, a league or a teacher.' });
    return `<div class="so-classes">${classes.map((item) => {
        const count = sizes.get(item.id) || 0;
        return `
            <button type="button" class="so-class" data-secretary-open-class="${escapeHtml(item.id)}" aria-label="See how ${escapeHtml(item.name)} is doing">
                ${classEmblem(item)}
                <span class="so-class__copy">
                    <strong>${escapeHtml(item.name)}</strong>
                    <small>${escapeHtml(item.createdBy?.name || 'Teacher')} · ${count} ${count === 1 ? 'hero' : 'heroes'}</small>
                    ${leagueTag(item.questLevel)}
                </span>
                <span class="so-class__next"><small>Next lesson</small><b>${escapeHtml(formatLessonLabel(getNextLessonDate(item.id, allSchoolClasses, overrides, holidays, {})))}</b></span>
                <span class="so-class__time">${escapeHtml(formatClassSchedule(item))}</span>
            </button>`;
    }).join('')}</div>`;
}

function renderHero(student, { classMap, scoreMap, showClass, latestScores, threads }) {
    const score = scoreMap.get(student.id) || {};
    const latest = latestScores.get(student.id);
    const thread = threads.get(student.id);
    const house = getGuildHouseDisplay(student.guildId);
    const id = escapeHtml(student.id);
    const classData = classMap.get(student.classId);
    const grade = latest ? (getAssessmentValueLabel(latest, classData) || latest.scoreQualitative || 'Recorded') : 'No grade yet';
    return `
        <article class="so-hero">
            <button type="button" class="so-hero__open" data-secretary-card="${id}">
                ${renderOfficeAvatar(student, { size: 'lg' })}
                <span class="so-hero__copy"><strong>${escapeHtml(student.name)}</strong><small>${escapeHtml(showClass ? `${classData?.name || 'Waiting for a class'}${classData?.createdBy?.name ? ` · ${classData.createdBy.name}` : ''}` : [student.heroClass, house.assigned ? house.label : ''].filter(Boolean).join(' · ') || 'Hero path not chosen yet')}</small></span>
            </button>
            <p class="so-hero__facts"><span>${officeObject('star')}${Number(score.monthlyStars || 0)}<small>this month</small></span><span>${GOLD_COIN_HTML}${Math.round(getLiveYearGoldFromAppState(score, state) || 0)}</span><span>${officeObject('scroll')}${escapeHtml(grade)}</span></p>
            <div class="so-hero__jobs">
                <button type="button" class="so-mini" data-secretary-edit-student="${id}">${officeObject('book')}Record</button>
                <button type="button" class="so-mini" data-secretary-notes="${id}">${officeObject('pin')}Notes</button>
                ${thread ? `<button type="button" class="so-mini" data-secretary-thread="${escapeHtml(thread.id)}" data-secretary-open-messages="1">${officeObject('letter')}Message</button>` : ''}
            </div>
        </article>`;
}

function renderStudentsList() {
    const view = state.get('secretaryView') || {};
    const classMap = getClassMap();
    const students = filteredStudents().slice().sort(byName);
    if (!students.length) return emptyNote({ object: 'person', title: 'No student matches', line: 'Try a first name, a class or a teacher.' });
    const groups = new Map();
    for (const student of students) {
        const key = isStudentWaiting(student) || !classMap.has(student.classId) ? '__waiting' : student.classId;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(student);
    }
    const keys = [...groups.keys()].sort((a, b) => (b === '__waiting') - (a === '__waiting') || byName(classMap.get(a), classMap.get(b)));
    const searching = Boolean(String(view.studentFilter || '').trim());
    const picked = groups.has(view.schoolDrawer);
    const open = picked ? view.schoolDrawer : keys.find((key) => key !== '__waiting') || keys[0];
    const classData = classMap.get(open) || null;
    const context = {
        classMap,
        scoreMap: getStudentScoreMap(),
        latestScores: getLatestScoresByStudent(),
        threads: new Map((state.get('currentCommunicationThreads') || []).map((item) => [item.studentId, item]))
    };
    if (searching) {
        const shown = students.slice(0, 30);
        return `<div class="so-sheet"><div class="so-heroes">${shown.map((student) => renderHero(student, { ...context, showClass: true })).join('')}</div>${students.length > shown.length ? `<p class="so-hint">Showing the first ${shown.length}. Type a little more to find the right one.</p>` : ''}</div>`;
    }
    const file = `
        <header class="so-file__head">
            ${classEmblem(classData)}
            <div class="so-file__copy"><h3>${escapeHtml(classData?.name || 'Waiting for a class')}</h3><p>${classData ? `${escapeHtml(classData.createdBy?.name || 'Teacher')} · ${escapeHtml(formatClassSchedule(classData))}` : 'These heroes still need a class this year.'}</p></div>
            ${classData ? `<button type="button" class="so-btn so-btn--quiet so-btn--sm" data-secretary-open-class="${escapeHtml(classData.id)}">See the class${glyph('arrow')}</button>` : ''}
        </header>
        <div class="so-heroes">${groups.get(open).map((student) => renderHero(student, context)).join('')}</div>`;
    return cabinet({
        name: 'school',
        open,
        picked,
        file,
        drawers: keys.map((key) => {
            const item = classMap.get(key);
            return { key, name: item?.name || 'Waiting', line: item?.createdBy?.name || 'No class yet', count: groups.get(key).length, emblem: classEmblem(item), tone: item ? '' : 'waiting' };
        })
    });
}

export function renderSecretarySchool() {
    const view = state.get('secretaryView') || {};
    const subTab = view.schoolSubTab || 'classes';
    const selectedClass = subTab === 'classes' && view.selectedClassId
        ? (state.get('allSchoolClasses') || []).find((item) => item.id === view.selectedClassId)
        : null;
    if (selectedClass) return `<div class="so-page">${renderClassCockpit(selectedClass)}</div>`;

    const isClasses = subTab === 'classes';
    return `
        <div class="so-page">
            ${pageHead({
                object: 'school',
                title: 'School',
                line: canUseFeature('secretaryAccess') ? 'See how every class is doing. Press one to look inside.' : 'A clear, read-only view of every class and student.',
                actions: `<button type="button" class="so-btn so-btn--quiet so-btn--sm" data-secretary-registry-link="${isClasses ? 'classes' : 'students'}">${officeObject('cabinet')}Manage</button>`
            })}
            <div class="so-bar">
                ${tabRow([
                    { key: 'classes', label: 'Classes', object: 'desk' },
                    { key: 'students', label: 'Students', object: 'family' }
                ], subTab, 'data-secretary-school-subtab', 'School')}
                ${isClasses
                    ? searchBox('secretary-class-filter', view.classFilter, 'Class, league or teacher')
                    : searchBox('secretary-student-filter', view.studentFilter, 'Student, class or teacher')}
                <span class="so-total" data-secretary-live="school-count">${isClasses ? filteredClasses().length : filteredStudents().length} ${isClasses ? 'classes' : 'students'}</span>
            </div>
            <div data-secretary-school-panel="${subTab}" data-secretary-live="school-${subTab}">${isClasses ? renderClassesList() : renderStudentsList()}</div>
        </div>`;
}
