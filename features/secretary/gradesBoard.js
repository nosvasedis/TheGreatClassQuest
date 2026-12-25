import * as state from '../../state.js';
import { escapeHtml, formatFlexibleDate, initials } from '../roles/shared.js';
import { getAssessmentValueLabel, getNormalizedPercentForScore } from '../assessmentConfig.js';
import { avatarVariant, getClassMap, getStudentMap, renderOfficeAvatar } from './helpers.js';
import { classEmblem, emptyNote, glyph, officeObject, searchBox, tabRow } from './parts.js';

export const GRADES_PAGE_SIZE = 20;

function timestampMs(value) {
    if (!value) return 0;
    if (typeof value?.toMillis === 'function') return value.toMillis();
    if (value?.seconds) return value.seconds * 1000;
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
}

export function renderStudentAvatar(student) {
    const variant = avatarVariant(student?.name);
    const avatarHtml = student?.avatar
        ? `<img src="${escapeHtml(student.avatar)}" alt="" loading="lazy" decoding="async">`
        : escapeHtml(initials(student?.name));
    return `<div class="role-list-row__avatar role-list-row__avatar--${variant}">${avatarHtml}</div>`;
}

function assignmentDate(item) {
    if (item.testData?.date) return item.testData.date;
    if (item.date) return item.date;
    return item.createdAt;
}

function scoreBand(percent) {
    if (percent === null || percent === undefined || !Number.isFinite(percent)) return 'words';
    if (percent >= 85) return 'great';
    if (percent >= 70) return 'good';
    if (percent >= 50) return 'fair';
    return 'low';
}

function renderBoardStat(label, value, object) {
    return `<div class="so-stat">${officeObject(object)}<span><small>${escapeHtml(label)}</small><strong>${escapeHtml(String(value))}</strong></span></div>`;
}

export function renderGradesBoard({ classId = '' } = {}) {
    const view = state.get('secretaryView') || {};
    const subTab = view.gradesBoardSubTab === 'homework' ? 'homework' : 'scroll';
    const scrollCount = (state.get('allWrittenScores') || []).filter((item) => !classId || item.classId === classId).length;
    const homeworkCount = (state.get('allQuestAssignments') || []).filter((item) => !classId || item.classId === classId).length;
    const isHomework = subTab === 'homework';
    const options = { classId, search: view.gradesSearch || '', page: view.gradesPage || 0 };
    return `
        <div class="so-bar">
            ${tabRow([
                { key: 'scroll', label: "Scholar's Scroll", object: 'scroll', count: scrollCount },
                { key: 'homework', label: 'Quest Assignment', object: 'pencil', count: homeworkCount }
            ], subTab, 'data-secretary-grades-board', 'Grades views')}
            ${searchBox('secretary-grades-search', view.gradesSearch, isHomework ? 'Class or words of the homework' : 'Student, class or test')}
        </div>
        ${isHomework ? renderHomeworkBoard(options) : renderScrollBoard(options)}
    `;
}

function matchesSearch(haystack, search) {
    if (!search) return true;
    return haystack.toLowerCase().includes(String(search).trim().toLowerCase());
}

function renderPagination(page, totalPages) {
    if (totalPages <= 1) return '';
    const safePage = Math.min(Math.max(0, page), totalPages - 1);
    return `
        <nav class="so-pager" aria-label="Pages">
            <button type="button" class="so-btn so-btn--quiet so-btn--sm" data-secretary-grades-page="${safePage - 1}" ${safePage <= 0 ? 'disabled' : ''}>${glyph('back')} Newer</button>
            <span>Page ${safePage + 1} of ${totalPages}</span>
            <button type="button" class="so-btn so-btn--quiet so-btn--sm" data-secretary-grades-page="${safePage + 1}" ${safePage >= totalPages - 1 ? 'disabled' : ''}>Older ${glyph('arrow')}</button>
        </nav>
    `;
}

function renderScrollBoard({ classId, search, page }) {
    const studentMap = getStudentMap();
    const classMap = getClassMap();
    let scores = (state.get('allWrittenScores') || [])
        .slice()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (classId) scores = scores.filter((item) => item.classId === classId);

    scores = scores.filter((item) => {
        const student = studentMap.get(item.studentId);
        const classData = classMap.get(item.classId);
        return matchesSearch([
            item.title,
            item.type,
            student?.name,
            classData?.name
        ].join(' '), search);
    });

    // A "?" (could not be marked) is recorded but is neither a mark nor a word grade.
    const unmarkableCount = scores.filter((item) => item.unmarkable === true).length;
    const numericScores = scores.filter((item) => item.unmarkable !== true && item.gradingMode !== 'qualitative');
    const normalizedValues = scores
        .map((item) => getNormalizedPercentForScore(item, classMap.get(item.classId)))
        .filter((value) => Number.isFinite(value));
    const averagePercent = normalizedValues.length
        ? `${Math.round(normalizedValues.reduce((sum, value) => sum + value, 0) / normalizedValues.length)}%`
        : '—';

    const totalPages = Math.max(1, Math.ceil(scores.length / GRADES_PAGE_SIZE));
    const safePage = Math.min(Math.max(0, page), totalPages - 1);
    const pageScores = scores.slice(safePage * GRADES_PAGE_SIZE, (safePage + 1) * GRADES_PAGE_SIZE);

    const grouped = [];
    for (const item of pageScores) {
        const key = item.date || 'undated';
        const last = grouped[grouped.length - 1];
        if (last && last.date === key) last.items.push(item);
        else grouped.push({ date: key, items: [item] });
    }

    return `
        <div class="so-stats" data-secretary-live="grades-stats">
            ${renderBoardStat('Recorded', scores.length, 'scroll')}
            ${renderBoardStat('Average', averagePercent, 'star')}
            ${renderBoardStat('With marks', numericScores.length, 'pencil')}
            ${renderBoardStat('With words', scores.length - numericScores.length - unmarkableCount, 'letter')}
        </div>
        <div class="so-sheet" data-secretary-live="grades-results">
        ${pageScores.length ? grouped.map((group) => `
            <section class="so-dated">
                <h3 class="so-dated__date">${escapeHtml(formatFlexibleDate(group.date))}<small>${group.items.length}</small></h3>
                <div class="so-slips">
                    ${group.items.map((item) => {
                        const student = studentMap.get(item.studentId);
                        const classData = classMap.get(item.classId);
                        const label = getAssessmentValueLabel(item, classData) || item.scoreQualitative || 'Recorded';
                        const normalizedPercent = getNormalizedPercentForScore(item, classData);
                        const hasPercent = normalizedPercent !== null && Number.isFinite(normalizedPercent);
                        return `
                            <article class="so-slip">
                                ${renderOfficeAvatar(student || { name: 'Student' })}
                                <div class="so-slip__copy">
                                    <strong>${escapeHtml(student?.name || 'Student')}</strong>
                                    <small>${escapeHtml(item.title || item.type || 'Assessment')} · ${escapeHtml(classData?.name || 'Class')}</small>
                                </div>
                                <div class="so-slip__mark so-slip__mark--${scoreBand(normalizedPercent)}">
                                    <strong>${hasPercent ? `${normalizedPercent}%` : escapeHtml(label)}</strong>
                                    ${hasPercent && label !== `${normalizedPercent}%` ? `<small>${escapeHtml(label)}</small>` : ''}
                                </div>
                            </article>`;
                    }).join('')}
                </div>
            </section>
        `).join('') : emptyNote({ object: 'scroll', title: search ? 'No grades match that search' : 'No grades recorded yet', line: search ? 'Try a student, a class or the name of a test.' : 'They appear here as soon as teachers add them.' })}
        ${renderPagination(safePage, totalPages)}
        </div>
    `;
}

function renderHomeworkBoard({ classId, search, page }) {
    const classMap = getClassMap();
    let assignments = (state.get('allQuestAssignments') || [])
        .slice()
        .sort((a, b) => timestampMs(assignmentDate(b)) - timestampMs(assignmentDate(a)));

    if (classId) assignments = assignments.filter((item) => item.classId === classId);

    assignments = assignments.filter((item) => {
        const classData = classMap.get(item.classId);
        return matchesSearch([
            item.text,
            item.testData?.title,
            classData?.name
        ].join(' '), search);
    });

    const totalPages = Math.max(1, Math.ceil(assignments.length / GRADES_PAGE_SIZE));
    const safePage = Math.min(Math.max(0, page), totalPages - 1);
    const pageItems = assignments.slice(safePage * GRADES_PAGE_SIZE, (safePage + 1) * GRADES_PAGE_SIZE);

    return `
        <div class="so-stats" data-secretary-live="grades-stats">
            ${renderBoardStat('Assignments', assignments.length, 'book')}
            ${renderBoardStat('With a test', assignments.filter((item) => item.testData).length, 'scroll')}
        </div>
        <div class="so-sheet" data-secretary-live="grades-results">
        ${pageItems.length ? `<div class="so-quests">${pageItems.map((item) => {
            const classData = classMap.get(item.classId);
            return `
                <article class="so-quest">
                    <header>${classEmblem(classData, 'book')}<span><strong>${escapeHtml(classData?.name || 'Class')}</strong><small>${escapeHtml(formatFlexibleDate(assignmentDate(item)))}</small></span></header>
                    <p>${escapeHtml(item.text || item.testData?.title || 'Quest Assignment')}</p>
                    ${item.testData?.title ? `<span class="so-quest__test">${officeObject('scroll')}${escapeHtml(item.testData.title)}${item.testData.date ? ` · ${escapeHtml(formatFlexibleDate(item.testData.date))}` : ''}</span>` : ''}
                </article>`;
        }).join('')}</div>` : emptyNote({ object: 'book', title: search ? 'No Quest Assignment matches that search' : 'No Quest Assignment yet' })}
        ${renderPagination(safePage, totalPages)}
        </div>
    `;
}
