// features/secretary/messages.js — letters from families: the tray at the left, the open letter at the right.
// On a phone it is one or the other (secretaryView.messageView).
import * as state from '../../state.js';
import { escapeHtml, formatFlexibleDate } from '../roles/shared.js';
import {
    getActiveThread,
    getClassMap,
    getStudentMap,
    getThreadStudentLabel,
    getThreadTypeMeta,
    isThreadWaiting,
    renderOfficeAvatar
} from './helpers.js';
import { emptyNote, glyph, officeObject, pageHead } from './parts.js';

const TYPE_OBJECTS = {
    homework: 'book',
    'progress-share': 'scroll',
    celebration: 'star',
    'attendance-alert': 'calendar',
    'meeting-request': 'mug',
    'admin-announcement': 'megaphone',
    'school-message': 'letter',
    'family-question': 'question',
    'absence-note': 'medkit',
    'family-message': 'letter'
};
const typeObject = (type) => officeObject(TYPE_OBJECTS[String(type || '').trim().toLowerCase()] || 'letter');

const AUTHORS = { secretary: 'You', parent: 'Parent', teacher: 'Teacher' };

function renderTray(threads, activeThread, studentMap, classMap) {
    return `
        <nav class="so-tray" aria-label="Conversations" data-keep-scroll="messages">
            ${threads.map((thread) => {
                const { studentName, className } = getThreadStudentLabel(thread, studentMap, classMap);
                const isOpen = thread.id === activeThread?.id;
                return `
                    <button type="button" class="so-envelope${isOpen ? ' is-open' : ''}" data-secretary-thread="${escapeHtml(thread.id)}" data-secretary-message-view="thread" aria-pressed="${isOpen}">
                        ${typeObject(thread.threadType)}
                        <span class="so-envelope__copy">
                            <strong>${escapeHtml(studentName)}</strong>
                            <small>${escapeHtml(getThreadTypeMeta(thread.threadType).label)} · ${escapeHtml(className)}</small>
                            <em>${escapeHtml(thread.previewText || 'Open to read the full conversation.')}</em>
                        </span>
                        ${isThreadWaiting(thread) ? '<b class="so-flag">Waiting</b>' : ''}
                    </button>`;
            }).join('')}
        </nav>`;
}

function renderLetter(thread, studentMap, classMap) {
    const messages = state.get('currentCommunicationMessages') || [];
    const { studentName, className } = getThreadStudentLabel(thread, studentMap, classMap);
    const student = studentMap.get(thread.studentId);
    const who = `${renderOfficeAvatar(student || { name: studentName }, { size: 'lg' })}<span><strong>${escapeHtml(studentName)}</strong><small>${escapeHtml(className)} · ${escapeHtml(getThreadTypeMeta(thread.threadType).label)}</small></span>`;
    return `
        <section class="so-letter" data-secretary-file="${escapeHtml(thread.id)}" aria-label="Conversation about ${escapeHtml(studentName)}">
            <header class="so-letter__head">
                <button type="button" class="so-back so-letter__back" data-secretary-message-view="inbox">${glyph('back')} All letters</button>
                ${student ? `<button type="button" class="so-letter__who" data-secretary-card="${escapeHtml(student.id)}">${who}</button>` : `<div class="so-letter__who">${who}</div>`}
                <time>${escapeHtml(formatFlexibleDate(thread.lastMessageAt, true))}</time>
            </header>
            <div class="so-talk custom-scrollbar" data-scroll-end tabindex="0" role="log" aria-label="Messages">
                ${messages.length ? messages.map((message) => `
                    <div class="so-bubble${message.authorRole === 'secretary' ? ' so-bubble--own' : ''}">
                        <p class="so-bubble__meta"><b>${AUTHORS[message.authorRole] || 'School'}</b> ${escapeHtml(formatFlexibleDate(message.createdAt, true))}</p>
                        <p class="so-bubble__body">${escapeHtml(message.body || '')}</p>
                    </div>`).join('') : emptyNote({ object: 'letter', title: 'No messages here yet', line: 'Write the first one below.' })}
            </div>
            <form id="secretary-message-form" class="so-reply">
                <label class="so-field so-reply__text">
                    <span>Your reply</span>
                    <textarea id="secretary-message-text" class="so-input" rows="2" data-draft="${escapeHtml(thread.id)}" placeholder="Write to the family of ${escapeHtml(studentName)}"></textarea>
                </label>
                <label class="so-field so-reply__type">
                    <span>Kind of message</span>
                    <select id="secretary-message-type" class="so-input">
                        <option value="admin-announcement">Announcement</option>
                        <option value="meeting-request">Meeting request</option>
                        <option value="attendance-alert">Attendance note</option>
                        <option value="celebration">Celebration</option>
                        <option value="progress-share">Progress update</option>
                        <option value="homework">Homework</option>
                        <option value="school-message">General message</option>
                    </select>
                </label>
                <button type="submit" id="secretary-message-send-btn" class="so-btn so-btn--blue">Send message${glyph('arrow')}</button>
            </form>
        </section>`;
}

export function renderSecretaryMessages() {
    const threads = state.get('currentCommunicationThreads') || [];
    const activeThread = getActiveThread();
    const studentMap = getStudentMap();
    const classMap = getClassMap();
    const waiting = threads.filter(isThreadWaiting).length;
    const reading = state.get('secretaryView')?.messageView === 'thread';
    return `
        <div class="so-page so-page--messages${reading ? ' is-reading' : ''}">
            ${pageHead({
                object: 'letter',
                title: 'Messages',
                line: !threads.length ? 'Letters from families, and your answers.'
                    : waiting ? `${waiting} ${waiting === 1 ? 'family waits' : 'families wait'} for an answer.` : 'Every family has an answer.'
            })}
            ${threads.length ? `
                <div class="so-post">
                    ${renderTray(threads, activeThread, studentMap, classMap)}
                    ${activeThread ? renderLetter(activeThread, studentMap, classMap) : emptyNote({ object: 'letter', title: 'Choose a letter to read' })}
                </div>`
                : `<div class="so-sheet">${emptyNote({ object: 'letter', title: 'No letters yet', line: 'Messages from families will appear here once teachers share updates.' })}</div>`}
        </div>
    `;
}
