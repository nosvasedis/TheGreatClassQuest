// features/secretary/studentCard.js — one child, everything the Office can do for them.
// Opened by the search and by any student row. Each choice hands over to the place that already does the job.
import * as state from '../../state.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getAssessmentValueLabel } from '../assessmentConfig.js';
import { getGuildHouseDisplay } from '../guilds.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { escapeHtml, formatFlexibleDate } from '../roles/shared.js';
import { formatClassSchedule, getClassMap, getLatestScoresByStudent, getStudentScoreMap, isStudentWaiting, liveStudents, renderOfficeAvatar } from './helpers.js';
import { closeOfficeModal, openOfficeModal, releaseOfficeScrollLock } from './officeModal.js';
import { classEmblem, glyph, leagueTag, officeObject } from './parts.js';

const DIALOG_ID = 'secretary-student-card';
let onChoose = null;
let returnTo = null;

function choices(student, { waiting, thread }) {
    const elite = canUseFeature('secretaryAccess');
    const id = student.id;
    return [
        elite && { key: 'record', object: 'book', label: 'Student record', line: 'Name, birthday, path and details', attrs: `data-secretary-edit-student="${id}"` },
        { key: 'notes', object: 'pin', label: 'Office notes', line: 'Calls, health, fees and forms', attrs: `data-secretary-notes="${id}"` },
        canUseFeature('parentAccess') && { key: 'login', object: 'key', label: 'Family login', line: 'Password, username and slip', attrs: `data-family-open="${id}"` },
        elite && { key: 'move', object: 'chair', label: waiting ? 'Seat in a class' : 'Move to another class', line: waiting ? 'They have no class yet' : 'Stars, gold and notes go too', attrs: `data-secretary-move-student="${id}"` },
        !waiting && { key: 'class', object: 'desk', label: 'See their class', line: 'How it is going there', attrs: `data-secretary-view-class="${student.classId}"` },
        elite && thread && { key: 'letters', object: 'letter', label: 'Messages', line: 'Open the family conversation', attrs: `data-secretary-thread="${thread.id}" data-secretary-open-messages="1"` }
    ].filter(Boolean);
}

function render(student) {
    const classData = getClassMap().get(student.classId);
    const waiting = isStudentWaiting(student) || !classData;
    const score = getStudentScoreMap().get(student.id) || {};
    const grade = getLatestScoresByStudent().get(student.id);
    const thread = (state.get('currentCommunicationThreads') || []).find((item) => item.studentId === student.id);
    const house = getGuildHouseDisplay(student.guildId);
    const fact = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return `
        <div class="so-win so-child" data-office-panel>
            <button type="button" class="so-win__close" data-card-close aria-label="Close">${glyph('close')}</button>
            <aside class="so-child__page">
                ${renderOfficeAvatar(student, { size: 'xl' })}
                <h3 class="so-child__name" id="secretary-student-card-title">${escapeHtml(student.name)}</h3>
                ${student.heroClass ? `<p class="so-child__path">${escapeHtml(student.heroClass)}</p>` : ''}
                <div class="so-child__class">
                    ${waiting ? `${classEmblem(null)}<span><strong>Waiting for a class</strong><small>${escapeHtml(student.previousClassName ? `Last year: ${student.previousClassName}` : 'No class this year yet')}</small></span>`
        : `${classEmblem(classData)}<span><strong>${escapeHtml(classData.name)}</strong><small>${escapeHtml(classData.createdBy?.name || 'Teacher')} · ${escapeHtml(formatClassSchedule(classData))}</small></span>`}
                </div>
                ${waiting ? '' : leagueTag(classData.questLevel)}
                <dl class="so-child__facts">
                    ${fact('Stars this month', Number(score.monthlyStars || 0))}
                    ${fact('Gold', `${Math.round(getLiveYearGoldFromAppState(score, state) || 0)} ${GOLD_COIN_HTML}`)}
                    ${house.assigned ? fact('Guild', escapeHtml(house.label)) : ''}
                    ${grade ? fact('Last grade', `${escapeHtml(getAssessmentValueLabel(grade, classData) || grade.scoreQualitative || 'Recorded')} <small>${escapeHtml(formatFlexibleDate(grade.date))}</small>`) : ''}
                </dl>
            </aside>
            <div class="so-child__jobs">
                <p class="so-child__ask">What do you need?</p>
                <div class="so-jobs">
                    ${choices(student, { waiting, thread }).map((item) => `
                        <button type="button" class="so-job" data-card-choice ${item.attrs}>
                            ${officeObject(item.object)}<span><strong>${item.label}</strong><small>${item.line}</small></span>
                        </button>`).join('')}
                </div>
                <button type="button" class="so-leave" data-card-choice data-secretary-leave-student="${escapeHtml(student.id)}">${officeObject('suitcase')}<span><strong>Leaves the school</strong><small>The record is kept. You can bring them back.</small></span></button>
            </div>
        </div>`;
}

function close({ restoreFocus = true } = {}) {
    closeOfficeModal(document.getElementById(DIALOG_ID), { onClosed: releaseOfficeScrollLock });
    if (restoreFocus) returnTo?.focus?.({ preventScroll: true });
}

function ensureDialog() {
    let modal = document.getElementById(DIALOG_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = DIALOG_ID;
    modal.className = 'office-dialog so-veil hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'secretary-student-card-title');
    document.body.appendChild(modal);
    modal.addEventListener('click', (event) => {
        const choice = event.target.closest('[data-card-choice]');
        if (choice) {
            close({ restoreFocus: false });
            onChoose?.(choice);
        } else if (event.target === modal || event.target.closest('[data-card-close]')) close();
    });
    modal.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
    return modal;
}

/** `choose` gets the pressed button; it carries the same data hooks as the pages' own buttons. */
export function openStudentCard(studentId, choose) {
    const student = liveStudents().find((item) => item.id === studentId);
    if (!student) return;
    onChoose = choose;
    returnTo = document.activeElement;
    const modal = ensureDialog();
    modal.innerHTML = render(student);
    document.body.classList.add('placement-wizard-open');
    openOfficeModal(modal);
    requestAnimationFrame(() => modal.querySelector('.so-job')?.focus({ preventScroll: true }));
}
