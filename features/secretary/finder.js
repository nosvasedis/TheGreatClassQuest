// features/secretary/finder.js — the one search of the School Office: any student, class or page, from anywhere.
// It only opens what already exists. Every answer carries the Office's own data hooks, so the click handler in
// secretaryConsole.js does the opening; this file only looks, lists and moves the highlight.
import * as state from '../../state.js';
import { popIn, popAway, isPoppingAway } from '../../ui/windowMotion.js';
import { canUseFeature } from '../../utils/subscription.js';
import { escapeHtml } from '../roles/shared.js';
import { byName, getClassMap, isStudentWaiting, liveSchoolClasses, liveStudents, plainText, renderOfficeAvatar } from './helpers.js';
import { classEmblem, glyph, officeObject } from './parts.js';
import { getFormerStudents } from './formerStudents.js';

const PAGES = [
    { name: 'Enrol a new student', words: 'add register sign up', object: 'person', attrs: 'data-secretary-enrol-in=""', elite: true },
    { name: 'Open a new class', words: 'add create class', object: 'desk', attrs: 'data-secretary-new-class', elite: true },
    { name: 'Students & Classes', words: 'registry drawers edit', object: 'cabinet', attrs: 'data-secretary-registry-link="students"' },
    { name: 'Former students', words: 'left return bring back graduated', object: 'suitcase', attrs: 'data-secretary-registry-link="former"' },
    { name: 'Family Logins', words: 'parents password username qr poster slips keys', object: 'key', area: 'families', feature: 'parentAccess' },
    { name: 'School Year', words: 'open close finish last day september', object: 'calendar', area: 'year' },
    { name: 'Holidays and breaks', words: 'calendar days off lessons', object: 'weather', area: 'settings', pane: 'details:holidays' },
    { name: 'School Details', words: 'name weather city', object: 'home', area: 'settings', pane: 'details:school' },
    { name: 'Account and plan', words: 'password username billing subscription credentials', object: 'lock', area: 'settings', pane: 'details:account' },
    { name: 'Grading', words: 'marks tests dictations rules', object: 'pencil', area: 'grading', elite: true },
    { name: 'Grades', words: 'tests scores homework quest assignment', object: 'scroll', tab: 'grades', elite: true },
    { name: 'Messages', words: 'letters families parents inbox', object: 'letter', tab: 'messages', elite: true }
];

let active = -1;

const box = () => document.getElementById('secretary-find');
const list = () => document.getElementById('secretary-find-results');

/** Words may come in any order; a match at the start of a name comes first. */
function rank(needle, name, rest) {
    const title = plainText(name);
    const words = needle.split(/\s+/);
    if (!words.every((word) => title.includes(word) || rest.includes(word))) return 0;
    if (title.startsWith(needle)) return 4;
    if (title.split(/\s+/).some((part) => part.startsWith(words[0]))) return 3;
    return words.every((word) => title.includes(word)) ? 2 : 1;
}

function best(items, limit) {
    return items.filter((item) => item.rank).sort((a, b) => b.rank - a.rank || byName(a, b)).slice(0, limit);
}

/** Pure: what a search finds. */
export function findInOffice(query, { students, classes, former = [], pages = [] }) {
    const needle = plainText(query).trim();
    if (!needle) return { students: [], classes: [], pages: [], more: 0 };
    const classById = new Map(classes.map((item) => [item.id, item]));
    const found = students
        .map((student) => ({ ...student, rank: rank(needle, student.name, plainText(`${classById.get(student.classId)?.name || ''} ${student.name}`)) }))
        .concat(former.map((student) => ({ ...student, isFormer: true, rank: rank(needle, student.name, '') })));
    const hits = found.filter((item) => item.rank).length;
    const shown = best(found, 7);
    return {
        students: shown,
        more: hits - shown.length,
        classes: best(classes.map((item) => ({ ...item, rank: rank(needle, item.name, plainText(`${item.createdBy?.name || ''} ${item.questLevel || ''}`)) })), 4),
        pages: best(pages.map((page) => ({ ...page, rank: rank(needle, page.name, plainText(page.words)) })), 3)
    };
}

function row(attrs, picture, title, line, tail = '') {
    return `
        <button type="button" class="so-find__row" role="option" aria-selected="false" tabindex="-1" ${attrs}>
            ${picture}<span class="so-find__copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(line)}</small></span>${tail || glyph('arrow')}
        </button>`;
}

function paint() {
    const query = box().value;
    const panel = list();
    active = -1;
    if (!query.trim()) return close();
    const classMap = getClassMap();
    const elite = canUseFeature('secretaryAccess');
    const found = findInOffice(query, {
        students: liveStudents(),
        classes: liveSchoolClasses(),
        former: getFormerStudents().items,
        pages: PAGES.filter((page) => (!page.elite || elite) && (!page.feature || canUseFeature(page.feature)))
    });
    const group = (title, rows) => (rows.length ? `<p class="so-find__group">${title}</p>${rows.join('')}` : '');
    const html = group('Students', found.students.map((student) => {
        const classData = classMap.get(student.classId);
        const line = student.isFormer ? 'Former student' : isStudentWaiting(student) ? 'Waiting for a class' : `${classData?.name || 'Class'} · ${classData?.createdBy?.name || 'Teacher'}`;
        return row(student.isFormer ? 'data-secretary-registry-link="former"' : `data-secretary-card="${escapeHtml(student.id)}"`, renderOfficeAvatar(student, { muted: student.isFormer }), student.name, line);
    }))
        + (found.more > 0 ? `<p class="so-find__more">and ${found.more} more. Type a little more of the name.</p>` : '')
        + group('Classes', found.classes.map((item) => row(`data-secretary-view-drawer="${escapeHtml(item.id)}"`, classEmblem(item), item.name, `${item.questLevel || ''} · ${item.createdBy?.name || 'Teacher'}`)))
        + group('Pages', found.pages.map((page) => row(page.attrs || (page.area ? `data-secretary-tab-link="admin" data-secretary-admin-subtab="${page.area}"${page.pane ? ` data-secretary-pane="${page.pane}"` : ''}` : `data-secretary-tab-link="${page.tab}"`), officeObject(page.object), page.name, 'Open this page')));
    panel.innerHTML = html || `<div class="so-find__none">${officeObject('question')}<span><strong>Nothing by that name</strong><small>Try a first name, a class or a teacher.</small></span></div>`;
    panel.querySelectorAll('.so-find__row').forEach((item, index) => { item.id = `secretary-find-${index}`; });
    const opens = panel.classList.contains('hidden') || isPoppingAway(panel);
    panel.classList.remove('hidden');
    if (opens) popIn(panel, { near: true });
    box().setAttribute('aria-expanded', 'true');
    move(1);
    panel.scrollTop = 0;
}

function close() {
    const panel = list();
    if (panel && !panel.classList.contains('hidden')) popAway(panel, { then: () => panel.classList.add('hidden') });
    box()?.setAttribute('aria-expanded', 'false');
    box()?.removeAttribute('aria-activedescendant');
    active = -1;
}

function move(step) {
    const rows = [...list().querySelectorAll('.so-find__row')];
    if (!rows.length) return;
    active = (active + step + rows.length) % rows.length;
    rows.forEach((item, index) => {
        item.classList.toggle('is-active', index === active);
        item.setAttribute('aria-selected', String(index === active));
    });
    rows[active].scrollIntoView({ block: 'nearest' });
    box().setAttribute('aria-activedescendant', rows[active].id);
}

export function focusOfficeFinder() {
    box()?.focus();
    box()?.select();
}

export function wireOfficeFinder() {
    const input = box();
    if (!input) return;
    input.addEventListener('input', paint);
    input.addEventListener('focus', () => { if (input.value.trim()) paint(); });
    input.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            move(event.key === 'ArrowDown' ? 1 : -1);
        } else if (event.key === 'Enter') {
            event.preventDefault();
            list().querySelector('.so-find__row.is-active')?.click();
        } else if (event.key === 'Escape') {
            if (input.value) input.value = '';
            else input.blur();
            close();
        }
    });
    // Choosing an answer (its own hook opens it) or clicking elsewhere puts the list away.
    document.addEventListener('click', (event) => {
        if (event.target.closest('.so-find__row')) {
            input.value = '';
            // A student's window gives the keyboard back to the search when it closes (not on a phone: its keys would pop up).
            const opensWindow = event.target.closest('[data-secretary-card]') && !document.body.classList.contains('gcq-mobile');
            if (opensWindow) input.focus();
            else input.blur();
            close();
        } else if (!event.target.closest('.so-find')) close();
    });
    document.addEventListener('keydown', (event) => {
        const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
        const quick = (event.key === '/' && !typing) || (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey));
        const screen = document.getElementById('secretary-screen');
        if (!quick || !screen || screen.classList.contains('hidden')) return;
        // Every closed window of the app stays in the page, so only one that is really on screen counts.
        if ([...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((el) => el.getClientRects().length)) return;
        event.preventDefault();
        focusOfficeFinder();
    });
}
