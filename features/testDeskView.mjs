/**
 * Test Desk markup (Scholar's Scroll): slips lying at the top of the tab. The test that is coming up
 * or waiting for marks first, then every marked test someone still owes, with each name on its slip.
 * Pure: no state, no DOM. Rules live in testDeskCore.mjs; wiring in scholarScroll.js.
 * DOM hooks scholarScroll.js relies on: .ss-testdesk-more, .ss-testdesk-log, .makeup-trigger,
 * .makeup-dismiss-btn (data-student-id / data-title / data-type), .scroll-makeup-item.
 */
import { escapeHtml as esc } from '../utils/html.mjs';
import { paperProgress, testDeskSummary } from './testDeskCore.mjs';
import { studySign } from './scholarStudyArt.mjs';

/** Before "Show more": this many slips, and this many names on a slip. */
export const DESK_SLIPS = 2;
export const DESK_NAMES = 3;

function dayFromKey(dayKey) {
    const [y, m, d] = String(dayKey || '').split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
}

/** Torn calendar leaf: weekday, day, month. */
function dateLeafHtml(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        return '<span class="sdy-leaf" aria-hidden="true"><b>?</b></span>';
    }
    return `<span class="sdy-leaf" aria-hidden="true">
            <small>${esc(date.toLocaleDateString('en-GB', { weekday: 'short' }))}</small>
            <b>${date.getDate()}</b>
            <em>${esc(date.toLocaleDateString('en-GB', { month: 'short' }))}</em>
        </span>`;
}

function scheduledSlipHtml(test) {
    return `
        <section class="sdy-slip sdy-slip--test${test.canLog ? ' is-due' : ''}">
            ${dateLeafHtml(test.date)}
            <div class="sdy-slip__main">
                <p class="sdy-slip__kicker"><b>${esc(test.canLog ? test.statusLabel : 'Next test')}</b><span>${esc(test.chipLabel)}</span></p>
                <h4 class="sdy-slip__title" title="${esc(test.title || 'Scheduled test')}">${esc(test.title || 'Scheduled test')}</h4>
                ${test.curriculum ? `<p class="sdy-slip__meta" title="${esc(test.curriculum)}">${esc(test.curriculum)}</p>` : (test.detailLabel ? `<p class="sdy-slip__meta">${esc(test.detailLabel)}</p>` : '')}
            </div>
            ${test.canLog ? '<button type="button" class="sdy-btn sdy-btn--wax ss-testdesk-log">' + studySign('pen') + '<span>Log results</span></button>' : ''}
        </section>`;
}

function makeupChipHtml(entry, group, avatar) {
    const { student, absent } = entry;
    const day = dayFromKey(group.dayKey);
    const dayText = day ? day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
    const why = absent ? `Absent ${dayText}`.trim() : 'No mark yet';
    const data = `data-student-id="${esc(student.id)}" data-title="${esc(group.title)}" data-type="test"`;
    return `
        <li class="scroll-makeup-item sdy-owes${absent ? ' is-absent' : ''}">
            <button type="button" class="makeup-trigger sdy-owes__log" ${data}
                title="${esc(why)}. Log ${esc(student.name)}'s makeup mark" aria-label="Log ${esc(student.name)}'s makeup mark. ${esc(why)}">
                ${avatar(student)}<span class="ss-makeup__name">${esc(student.name)}</span>${studySign('pen')}
            </button>
            <button type="button" class="makeup-dismiss-btn sdy-owes__no" ${data}
                title="No makeup needed" aria-label="No makeup needed for ${esc(student.name)}">${studySign('close')}</button>
        </li>`;
}

function makeupSlipHtml(group, avatar, open) {
    const progress = paperProgress(group.sat, group.expected);
    const shown = open ? group.missing : group.missing.slice(0, DESK_NAMES);
    return `
        <section class="sdy-slip sdy-slip--makeup">
            ${dateLeafHtml(dayFromKey(group.dayKey))}
            <div class="sdy-slip__main">
                <p class="sdy-slip__kicker"><b>Still to sit it</b><span>${esc(progress.label)}</span></p>
                <h4 class="sdy-slip__title" title="${esc(group.title)}">${esc(group.title)}</h4>
                ${group.announcedAs ? `<p class="sdy-slip__meta">Announced as ${esc(group.announcedAs)}</p>` : ''}
            </div>
            <ul class="sdy-owing">${shown.map((entry) => makeupChipHtml(entry, group, avatar)).join('')}</ul>
        </section>`;
}

/**
 * @param {object} model
 * @param {object|null} model.scheduled  { title, statusLabel, chipLabel, detailLabel, curriculum, date, canLog }
 * @param {Array} model.groups           from buildMakeupGroups
 * @param {boolean} [model.open]         "Show more" was pressed
 * @param {(student: object) => string} [model.avatar]
 * @returns {{ html: string, label: string }}
 */
export function testDeskHtml({ scheduled = null, groups = [], open = false, avatar = () => '' }) {
    const makeups = groups.reduce((n, g) => n + g.missing.length, 0);
    const toMark = !!scheduled?.canLog;
    const label = testDeskSummary({ toMark, upcoming: !!scheduled && !toMark, makeups });
    const room = DESK_SLIPS - (scheduled ? 1 : 0);
    const shown = open ? groups : groups.slice(0, room);
    const hidden = makeups - shown.reduce((n, g) => n + (open ? g.missing.length : Math.min(DESK_NAMES, g.missing.length)), 0);
    const more = hidden > 0 || open
        ? `<button type="button" class="ss-testdesk-more sdy-btn sdy-btn--small" aria-expanded="${open}">${open ? 'Show fewer' : `${hidden} more makeup${hidden === 1 ? '' : 's'}`}</button>`
        : '';
    const html = `
        <div class="sdy-desk__slips">
            ${scheduled ? scheduledSlipHtml(scheduled) : ''}
            ${shown.map((g) => makeupSlipHtml(g, avatar, open)).join('')}
        </div>${more}`;
    return { html, label };
}
