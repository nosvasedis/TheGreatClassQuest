// features/secretary/home.js — the reception: what needs the Office today, then the everyday jobs.
import * as state from '../../state.js';
import { escapeHtml, formatFlexibleDate } from '../roles/shared.js';
import {
    getClassMap,
    getLatestScoreSummary,
    getStudentMap,
    getThreadStudentLabel,
    getThreadTypeMeta,
    isStudentWaiting,
    isThreadWaiting,
    liveSchoolClasses,
    liveStudents,
    renderOfficeAvatar
} from './helpers.js';
import { canUseFeature, getTier } from '../../utils/subscription.js';
import { DEFAULT_SCHOOL_NAME } from '../../constants.js';
import { sumLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { normalizeSchoolYearState, formatSchoolYearLabel } from '../../utils/schoolYear.js';
import { getFormerStudents } from './formerStudents.js';
import { glyph, numberPlate, officeObject } from './parts.js';

function partOfDay(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 12) return { key: 'morning', greeting: 'Good Morning' };
    if (hour >= 12 && hour < 17) return { key: 'day', greeting: 'Good Afternoon' };
    if (hour >= 17 && hour < 21) return { key: 'evening', greeting: 'Good Evening' };
    return { key: 'night', greeting: 'Good Night' };
}

const PLAN_NAMES = { elite: 'Elite', pro: 'Pro', expired: 'Expired', starter: 'Starter' };

function planPill(tier) {
    const key = PLAN_NAMES[String(tier || '').toLowerCase()] ? String(tier).toLowerCase() : 'starter';
    return `<span class="so-plan so-plan--${key}">${officeObject(key === 'expired' ? 'hourglass' : key === 'elite' ? 'gem' : 'star')}${PLAN_NAMES[key]} plan</span>`;
}

// What waits for the Office right now, most urgent first. Each one opens where it gets done.
function deskTasks({ classCount, waitingCount, waitingLetters, hasFullConsole, yearState }) {
    const tasks = [];
    if (!classCount) {
        tasks.push({
            object: 'desk',
            title: 'Open the first class',
            detail: 'Then enrol the students into it.',
            action: 'Start here',
            attrs: 'data-secretary-registry-link="classes"'
        });
    }
    if (waitingCount > 0) {
        tasks.push({
            object: 'chair',
            title: `Seat ${waitingCount} returning student${waitingCount === 1 ? '' : 's'}`,
            detail: 'They are waiting for a class this year.',
            action: 'Seat them',
            attrs: 'data-secretary-registry-seat="1"'
        });
    }
    if (hasFullConsole && waitingLetters > 0) {
        tasks.push({
            object: 'letter',
            title: `${waitingLetters} family message${waitingLetters === 1 ? '' : 's'} waiting`,
            detail: 'A parent wrote last and has no answer yet.',
            action: 'Open messages',
            attrs: 'data-secretary-tab-link="messages"'
        });
    }
    if (!yearState.closeDate) {
        tasks.push({
            object: 'calendar',
            title: 'Set the last school day',
            detail: `${formatSchoolYearLabel(yearState.activeYearKey) || 'This year'} has no end date yet.`,
            action: 'Open School Year',
            attrs: 'data-secretary-tab-link="admin" data-secretary-admin-subtab="year"'
        });
    }
    return tasks;
}

function renderTasks(tasks) {
    if (!tasks.length) {
        return `<div class="so-clear">${officeObject('mug')}<span><strong>All clear</strong><small>Nothing is waiting for you right now.</small></span></div>`;
    }
    return `<ul class="so-tasks">${tasks.map((task, index) => `
        <li><button type="button" class="so-task${index ? '' : ' so-task--first'}" ${task.attrs}>
            ${officeObject(task.object)}
            <span class="so-task__copy"><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.detail)}</small></span>
            <span class="so-btn ${index ? 'so-btn--quiet' : 'so-btn--gold'}">${escapeHtml(task.action)}${glyph('arrow')}</span>
        </button></li>`).join('')}</ul>`;
}

function renderJobs(hasFullConsole) {
    const jobs = [
        hasFullConsole && { object: 'person', label: 'Enrol a student', attrs: 'data-secretary-enrol-in=""' },
        { object: 'cabinet', label: 'Students &amp; Classes', attrs: 'data-secretary-registry-link="students"' },
        canUseFeature('parentAccess') && { object: 'key', label: 'Family Logins', attrs: 'data-secretary-tab-link="admin" data-secretary-admin-subtab="families"' },
        { object: 'desk', label: 'How classes are doing', attrs: 'data-secretary-tab-link="school" data-secretary-school-subtab="classes"' },
        hasFullConsole && { object: 'scroll', label: 'Grades', attrs: 'data-secretary-tab-link="grades"' },
        { object: 'home', label: 'School Details', attrs: 'data-secretary-tab-link="admin" data-secretary-admin-subtab="settings"' }
    ].filter(Boolean);
    return `<div class="so-quick">${jobs.map((job) => `<button type="button" class="so-quick__job" ${job.attrs}>${officeObject(job.object)}<span>${job.label}</span></button>`).join('')}</div>`;
}

function renderLetters(hasFullConsole) {
    if (!hasFullConsole) return '<p class="so-quiet-line">Family messages come with the Elite plan.</p>';
    const threads = (state.get('currentCommunicationThreads') || []).slice(0, 3);
    if (!threads.length) return '<p class="so-quiet-line">Letters from families will be here when they write.</p>';
    const studentMap = getStudentMap();
    const classMap = getClassMap();
    return threads.map((thread) => {
        const { studentName, className } = getThreadStudentLabel(thread, studentMap, classMap);
        return `
            <button type="button" class="so-news" data-secretary-thread="${escapeHtml(thread.id)}" data-secretary-open-messages="1">
                ${renderOfficeAvatar(studentMap.get(thread.studentId) || { name: studentName })}
                <span class="so-news__copy"><strong>${escapeHtml(studentName)}</strong><small>${escapeHtml(getThreadTypeMeta(thread.threadType).label)} · ${escapeHtml(className)}</small><em>${escapeHtml(thread.previewText || 'Open to read it.')}</em></span>
                ${isThreadWaiting(thread) ? '<b class="so-flag">Waiting</b>' : ''}
            </button>`;
    }).join('');
}

function renderLatestGrade(hasFullConsole) {
    const latest = getLatestScoreSummary();
    // Grades are only fetched once the Grades page has been open, so "none here" is not "none at all".
    if (!latest) return hasFullConsole
        ? `<button type="button" class="so-news" data-secretary-tab-link="grades">${officeObject('scroll')}<span class="so-news__copy"><strong>Open Grades</strong><small>See the newest results of every class.</small></span></button>`
        : '<p class="so-quiet-line">New grades will be here when teachers add them.</p>';
    const tag = hasFullConsole ? 'button' : 'div';
    return `
        <${tag} class="so-news"${hasFullConsole ? ' type="button" data-secretary-tab-link="grades"' : ''}>
            ${renderOfficeAvatar(latest.student || {})}
            <span class="so-news__copy"><strong>${escapeHtml(latest.student?.name || 'Student')}</strong><small>${escapeHtml(latest.classData?.name || 'Class')} · ${escapeHtml(formatFlexibleDate(latest.score.date))}</small><em>${escapeHtml(latest.score.title || latest.score.type || 'Assessment')}</em></span>
            <b class="so-mark">${escapeHtml(latest.label)}</b>
        </${tag}>`;
}

export function renderSecretaryHome() {
    const students = liveStudents();
    const classes = liveSchoolClasses();
    const scores = state.get('allStudentScores') || [];
    const totalStars = scores.reduce((sum, item) => sum + Number(item.totalStars || 0), 0);
    const totalGold = sumLiveYearGoldFromAppState(scores, state);
    const hasFullConsole = canUseFeature('secretaryAccess');
    const waitingCount = students.filter(isStudentWaiting).length;
    const waitingLetters = (state.get('currentCommunicationThreads') || []).filter(isThreadWaiting).length;
    const yearState = normalizeSchoolYearState(state.get('schoolYearState') || {});
    const formerCount = getFormerStudents()?.items?.length;
    const tasks = deskTasks({ classCount: classes.length, waitingCount, waitingLetters, hasFullConsole, yearState });
    const time = partOfDay();
    const name = state.get('currentUserProfile')?.displayName || 'Secretary';

    return `
    <div class="so-home">
        <section class="so-desk so-desk--${time.key}">
            <div class="so-desk__clouds" aria-hidden="true"><i></i><i></i><i></i></div>
            <div class="so-desk__room" aria-hidden="true"></div>
            <div class="so-desk__copy">
                <h2 class="so-desk__hello">${time.greeting},<span>${escapeHtml(name)}!</span></h2>
                <p class="so-desk__school"><span data-school-name>${escapeHtml(state.get('schoolName') || DEFAULT_SCHOOL_NAME)}</span>${planPill(getTier() || 'starter')}</p>
            </div>
        </section>

        <section class="so-plates" aria-label="School at a glance">
            ${numberPlate({ object: 'family', label: 'Students', value: students.length.toLocaleString(), note: waitingCount ? `${students.length - waitingCount} seated, ${waitingCount} waiting` : students.length ? 'All seated in a class' : 'Nobody enrolled yet', attrs: 'data-secretary-tab-link="school" data-secretary-school-subtab="students"' })}
            ${numberPlate({ object: 'desk', label: 'Classes', value: classes.length.toLocaleString(), note: 'This school year', attrs: 'data-secretary-tab-link="school" data-secretary-school-subtab="classes"' })}
            ${numberPlate({ object: 'star', label: 'School stars', value: totalStars.toLocaleString(), note: 'Earned so far' })}
            ${numberPlate({ object: 'coin', label: 'Gold', value: totalGold.toLocaleString(), note: 'In the purses this year' })}
        </section>

        <div class="so-home__grid">
            <section class="so-sheet so-today">
                <h3 class="so-h3">Needs you today${tasks.length ? `<b>${tasks.length}</b>` : ''}</h3>
                ${renderTasks(tasks)}
                <h3 class="so-h3">Everyday jobs</h3>
                ${renderJobs(hasFullConsole)}
            </section>
            <section class="so-sheet so-latest">
                <h3 class="so-h3">Letters from families</h3>
                ${renderLetters(hasFullConsole)}
                <h3 class="so-h3">Newest grade</h3>
                ${renderLatestGrade(hasFullConsole)}
                ${formerCount ? `<p class="so-quiet-line">${formerCount} former student${formerCount === 1 ? '' : 's'} on file. <button type="button" class="so-link" data-secretary-registry-link="former">See them</button></p>` : ''}
            </section>
        </div>
    </div>`;
}
