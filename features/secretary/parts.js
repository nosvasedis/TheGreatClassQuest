// features/secretary/parts.js — the pieces every School Office page and window is made of
// (styles/secretary_office.css, prefix "so-"). Pure markup: no state, no listeners.
//
//   officeObject('bell')   one of the 3D objects in assets/office/objects.webp
//   glyph('plus')          a small line sign that takes the text colour
//   pageHead(...)          the title line on top of a page
//   searchBox(...)         a page's own search
//   cabinet(...)           drawers at the left, the open drawer's file at the right
//   windowShell(...)       the honey-wood window that the Office's dialogs are painted in
import { getQuestLeagueDefinition } from '../../constants.js';
import { classIconHtml } from '../../ui/classIcons/index.mjs';
import { escapeHtml } from '../roles/shared.js';
import { glyph, officeObject } from './glyphs.mjs';

export { glyph, officeObject };

export function classEmblem(classData, fallback = 'chair') {
    return `<span class="so-emblem" aria-hidden="true"><span>${classData ? classIconHtml(classData.logo || '📚') : officeObject(fallback)}</span></span>`;
}

export function leagueTag(leagueName) {
    const league = getQuestLeagueDefinition(leagueName);
    if (!league) return leagueName ? `<span class="so-league">${escapeHtml(leagueName)}</span>` : '';
    return `<span class="so-league league-picker-option--${escapeHtml(league.pickerTheme)}">${escapeHtml(league.name)}</span>`;
}

/** `title` and `line` are trusted markup: escape what comes from data. */
export function pageHead({ object, title, line = '', actions = '', id = '' }) {
    return `
        <header class="so-head">
            ${officeObject(object, 'so-head__obj')}
            <div class="so-head__copy">
                <h2 class="so-head__title"${id ? ` id="${id}"` : ''}>${title}</h2>
                ${line ? `<p class="so-head__line">${line}</p>` : ''}
            </div>
            ${actions ? `<div class="so-head__actions">${actions}</div>` : ''}
        </header>`;
}

export function searchBox(id, value, placeholder) {
    return `
        <label class="so-search">
            ${glyph('search')}
            <input type="search" id="${id}" value="${escapeHtml(value || '')}" placeholder="${escapeHtml(placeholder)}" autocomplete="off" aria-label="${escapeHtml(placeholder)}">
        </label>`;
}

/** A row of page markers. `attr` is the data attribute the console listens to. */
export function tabRow(tabs, active, attr, label) {
    return `
        <div class="so-tabs" role="tablist" aria-label="${escapeHtml(label)}">
            ${tabs.map((tab) => `
                <button type="button" class="so-tab${tab.key === active ? ' is-active' : ''}" ${attr}="${tab.key}" role="tab" aria-selected="${tab.key === active}">
                    ${officeObject(tab.object)}<span>${escapeHtml(tab.label)}</span>${tab.count == null ? '' : `<b>${tab.count}</b>`}
                </button>`).join('')}
        </div>`;
}

export function emptyNote({ object, title, line = '', action = '', tone = '' }) {
    return `
        <div class="so-empty${tone ? ` so-empty--${tone}` : ''}" role="status">
            ${officeObject(object)}
            <strong>${escapeHtml(title)}</strong>
            ${line ? `<p>${escapeHtml(line)}</p>` : ''}
            ${action}
        </div>`;
}

export function numberPlate({ object, label, value, note = '', attrs = '' }) {
    const tag = attrs ? 'button' : 'div';
    return `
        <${tag} class="so-plate"${attrs ? ` type="button" ${attrs}` : ''}>
            ${officeObject(object)}
            <span class="so-plate__copy"><small>${escapeHtml(label)}</small><strong>${value}</strong>${note ? `<em>${escapeHtml(note)}</em>` : ''}</span>
        </${tag}>`;
}

/**
 * Drawers at the left, one open file at the right. On a phone it is one or the other.
 * @param {object} o
 * @param {string} o.name     whose cabinet: 'registry', 'school' or 'families' (kept as `${name}Drawer` in secretaryView)
 * @param {{key: string, name: string, line: string, count: string|number, emblem: string, tone?: string}[]} o.drawers
 * @param {string} o.open     key of the open drawer
 * @param {boolean} o.picked  the secretary chose it (a phone shows the file only then)
 * @param {string} o.file     markup of the open file
 */
export function cabinet({ name, drawers, open, picked, file, label = 'Classes' }) {
    return `
        <div class="so-cab${picked ? ' is-picked' : ''}">
            <nav class="so-cab__drawers" aria-label="${escapeHtml(label)}" data-keep-scroll="${name}">
                ${drawers.map((drawer) => `
                    <button type="button" class="so-drawer${drawer.key === open ? ' is-open' : ''}${drawer.tone ? ` so-drawer--${drawer.tone}` : ''}"
                        data-secretary-drawer="${escapeHtml(drawer.key)}" data-secretary-cabinet="${name}" aria-pressed="${drawer.key === open}">
                        ${drawer.emblem}
                        <span class="so-drawer__copy"><strong>${escapeHtml(drawer.name)}</strong><small>${escapeHtml(drawer.line)}</small></span>
                        <span class="so-drawer__count">${drawer.count}</span>
                    </button>`).join('')}
            </nav>
            <div class="so-cab__file" data-secretary-file="${escapeHtml(open)}">
                <button type="button" class="so-back so-cab__back" data-secretary-drawer="" data-secretary-cabinet="${name}">${glyph('back')} All classes</button>
                ${file}
            </div>
        </div>`;
}

/** A honey-wood window. The dialog paints into `${id}-title`, `-subtitle`, `-body` and `-footer`. */
export function windowShell({ id, closeAttr, object = 'folder' }) {
    return `
        <div class="so-win" data-office-panel>
            <header class="so-win__head">
                <span class="so-win__obj" id="${id}-object">${officeObject(object)}</span>
                <div class="so-win__copy">
                    <h3 class="so-win__title" id="${id}-title"></h3>
                    <p class="so-win__line" id="${id}-subtitle"></p>
                </div>
                <button type="button" class="so-win__close" ${closeAttr} aria-label="Close">${glyph('close')}</button>
            </header>
            <div class="so-win__body custom-scrollbar" id="${id}-body"></div>
            <footer class="so-win__foot" id="${id}-footer"></footer>
        </div>`;
}

/** Two or three views of one page that are all drawn at once, so nothing half-typed is lost on the way. */
export function paneTabs(group, tabs, active, label) {
    return `
        <div class="so-tabs so-tabs--panes" role="tablist" aria-label="${escapeHtml(label)}">
            ${tabs.map((tab) => `
                <button type="button" class="so-tab${tab.key === active ? ' is-active' : ''}" data-secretary-pane="${group}:${tab.key}" role="tab" aria-selected="${tab.key === active}">
                    ${officeObject(tab.object)}<span>${escapeHtml(tab.label)}</span>
                </button>`).join('')}
        </div>`;
}

export function pane(group, key, active, html) {
    return `<div class="so-pane" data-pane="${group}:${key}" role="tabpanel"${key === active ? '' : ' hidden'}>${html}</div>`;
}

export const cardTitle = (object, title, line = '') => `<header class="so-card__head">${officeObject(object)}<div><h3>${title}</h3>${line ? `<p>${line}</p>` : ''}</div></header>`;

/** Who the window is about. `avatar` and `line` are trusted markup. */
export const whoLine = ({ avatar, name, line, aside = '' }) => `
    <div class="so-who">${avatar}<div><strong>${escapeHtml(name || 'Student')}</strong><span>${line}</span></div>${aside}</div>`;

/** One class to pick, in every window where a student gets a seat. */
export const classChoice = ({ classData, attrs, line, selected = false, disabled = false, best = false }) => `
    <button type="button" class="so-seat${selected ? ' is-selected' : ''}${best ? ' is-best' : ''}" ${attrs} aria-pressed="${selected}"${disabled ? ' disabled' : ''}>
        ${classEmblem(classData)}
        <span class="so-seat__copy"><strong>${escapeHtml(classData.name)}</strong><small>${escapeHtml(line)}</small></span>
        ${best ? '<span class="so-mark">Best fit</span>' : ''}
    </button>`;

/** What will happen, one short line each: [glyph name, trusted text]. */
export const factList = (facts) => `<ul class="so-facts">${facts.map(([sign, text]) => `<li>${glyph(sign)}<span>${text}</span></li>`).join('')}</ul>`;
