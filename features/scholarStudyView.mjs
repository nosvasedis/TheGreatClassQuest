/**
 * Scholar's Scroll markup. The class's marked papers hang on a line across the study wall, the
 * newest on the right and the better ones higher; beside them, how the class is doing and who is
 * worth a look; below, the Honour Roll. Pure: no state, no DOM. Rules: scholarStudyCore.mjs.
 * Hooks read by scholarScroll.js: [data-ss-metric] [data-ss-range] [data-ss-sort] [data-ss-tier]
 * [data-ss-paper] [data-ss-action]; .chart-label-button[data-student-id] opens the folio.
 */
import { SCROLL_TIERS, esc, formatPct, ringGaugeSvg, trendFor } from './scholarScrollCore.mjs';
import { folioIcon, smoothPath } from './scholarFolioArt.mjs';
import { lineLayout } from './scholarStudyCore.mjs';
import { SHELF_LEFT, SHELF_RIGHT, owlSvg, studySign } from './scholarStudyArt.mjs';

const KIND = { test: 'Test', dictation: 'Dictation' };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const day = (time, opts) => new Date(time).toLocaleDateString('en-GB', opts);
const nameOf = (student) => String(student?.name || '').trim();
const first = (student) => nameOf(student).split(/\s+/)[0] || 'A scholar';

export function segHtml(name, options, active, label) {
    return `<div class="sdy-seg" role="group" aria-label="${esc(label)}">${options.map(([value, text, icon]) => `
        <button type="button" class="sdy-seg__btn${value === active ? ' is-on' : ''}" data-ss-${name}="${value}" aria-pressed="${value === active}">${icon ? folioIcon(icon) : ''}<span>${text}</span></button>`).join('')}</div>`;
}

export function studyEmptyHtml({ mood = 'calm', title, text, action = '' }) {
    return `
        <div class="sdy-empty">
            <span class="sdy-empty__owl" aria-hidden="true">${owlSvg(mood)}</span>
            <div>
                <p class="sdy-empty__title">${esc(title)}</p>
                <p class="sdy-empty__text">${esc(text)}</p>
                ${action}
            </div>
        </div>`;
}

function paperHtml(paper, point, { selected, markOf, index }) {
    const title = paper.title || KIND[paper.type];
    const when = paper.time ? day(paper.time, { day: 'numeric', month: 'short' }) : '';
    const on = selected === paper.key;
    return `
        <button type="button" class="sdy-paper sdy-paper--${paper.type}${on ? ' is-on' : ''}" data-ss-paper="${esc(paper.key)}" data-tier="${paper.tier}" aria-pressed="${on}"
            style="left:${point.x}px;top:${point.y}px;--i:${index};--tilt:${[-1.6, 1.1, -0.7, 1.7][index % 4]}deg"
            title="${esc(title)}, ${esc(when)}" aria-label="${esc(`${title}, ${when}, class result ${markOf(paper.avg)}, ${plural(paper.marks.length, 'mark')}`)}">
            <span class="sdy-paper__peg" aria-hidden="true"></span>
            <span class="sdy-paper__top">${folioIcon(paper.type)}<span>${esc(when)}</span></span>
            <b class="sdy-paper__mark${markOf(paper.avg).length > 4 ? ' is-word' : ''}">${esc(markOf(paper.avg))}</b>
            <span class="sdy-paper__title">${esc(title)}</span>
        </button>`;
}

/** The rope through every peg, tied to a hook at each end of the wall. */
function ropeHtml(points, width) {
    const y0 = points[0]?.y ?? 40;
    const y1 = points[points.length - 1]?.y ?? 40;
    const d = smoothPath([{ x: 6, y: Math.max(8, y0 - 14) }, ...points, { x: width - 6, y: Math.max(8, y1 - 14) }]);
    return `<svg class="sdy-rope" width="${width}" height="110" viewBox="0 0 ${width} 110" aria-hidden="true" focusable="false">
        <path d="${d}" transform="translate(3 7)" stroke="#8a5a2c" stroke-opacity=".16" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="${d}" stroke="#a9773e" stroke-width="3.400" fill="none" stroke-linecap="round"/>
        <path d="${d}" transform="translate(0 -.9)" stroke="#ecca8d" stroke-width="1.300" fill="none" stroke-linecap="round" stroke-dasharray="5 3.500"/>
        <circle cx="6" cy="${Math.max(8, y0 - 14)}" r="4.500" fill="#d59a3d"/><circle cx="${width - 6}" cy="${Math.max(8, y1 - 14)}" r="4.500" fill="#d59a3d"/>
        <circle cx="4.800" cy="${Math.max(8, y0 - 14) - 1.4}" r="1.500" fill="#fff3c9"/><circle cx="${width - 7.2}" cy="${Math.max(8, y1 - 14) - 1.4}" r="1.500" fill="#fff3c9"/>
    </svg>`;
}

/** Month names cut into the ledge, under the first paper of each month. */
function monthsHtml(papers, points) {
    let last = '';
    return papers.map((p, i) => {
        const label = p.time ? day(p.time, { month: 'long' }) : '';
        if (!label || label === last) return '';
        last = label;
        return `<span class="sdy-month" style="left:${points[i].x}px">${esc(label)}</span>`;
    }).join('');
}

const NOTE = {
    top: { icon: 'crown', label: 'Top scholar', many: 'Top scholars' },
    climb: { icon: 'up', label: 'Biggest climb' },
    hand: { icon: 'support', label: 'Could use a hand' }
};

function noteHtml(note, { avatar }) {
    const { icon, label, many } = NOTE[note.kind];
    const shown = note.students.slice(0, note.students.length > 1 ? 3 : 1);
    const rest = note.students.length - shown.length;
    return `
        <li class="sdy-note sdy-note--${note.kind}">
            ${folioIcon(icon)}
            <span class="sdy-note__label">${note.students.length > 1 && many ? many : label}</span>
            <span class="sdy-note__who">${shown.map((s) => `
                <button type="button" class="sdy-note__name chart-label-button" data-student-id="${esc(s.id)}" title="Open ${esc(nameOf(s))}'s folio">${avatar(s, 'sdy-av sdy-av--xs')}${shown.length === 1 ? `<span>${esc(nameOf(s))}</span>` : `<span>${esc(first(s))}</span>`}</button>`).join('')}${rest > 0 ? `<span class="sdy-note__more">+${rest}</span>` : ''}</span>
        </li>`;
}

/**
 * The wall. `glance`: { avg, avgLabel, graded, total }; `notes` from worthALook().
 */
export function wallHtml({ headline, papers, selected = null, width, metric, bothKinds, range, glance, notes, avatar, markOf, gentle, empty = '' }) {
    const { width: full, points } = lineLayout(papers, { width });
    const ring = glance.avg === null ? '' : `
        <div class="sdy-ring">${ringGaugeSvg(glance.avg, { size: 92, stroke: 10 })}
            <span class="sdy-ring__in">${gentle ? folioIcon('star') : `<b>${formatPct(glance.avg, 0)}</b><small>average</small>`}</span></div>
        <p class="sdy-glance__word">${esc(glance.avgLabel)}<small>${plural(papers.length, 'paper')}, ${glance.graded} of ${plural(glance.total, 'scholar')}</small></p>`;
    return `
        <header class="sdy-wall__head">
            <p class="sdy-headline">${folioIcon(headline.icon)}<span><b>${esc(headline.title)}</b><small>${esc(headline.text)}</small></span></p>
            <div class="sdy-wall__tools">
                ${bothKinds ? segHtml('metric', [['overall', 'All'], ['test', 'Tests', 'test'], ['dictation', 'Dictations', 'dictation']], metric, 'Kind of trial') : ''}
                ${segHtml('range', [['30d', '30 days'], ['3m', '3 months']], range, 'Period')}
            </div>
        </header>
        <div class="sdy-wall__body">
            <div class="sdy-line" tabindex="-1">
                ${papers.length ? `<div class="sdy-line__run" style="width:${full}px">
                    ${ropeHtml(points, full)}
                    ${papers.map((p, i) => paperHtml(p, points[i], { selected, markOf, index: papers.length - 1 - i })).join('')}
                    ${monthsHtml(papers, points)}
                </div>` : empty}
            </div>
            ${papers.length ? `<aside class="sdy-glance" aria-label="The class at a glance">
                <div class="sdy-glance__top">${ring}</div>
                <ul class="sdy-notes">${notes.map((n) => noteHtml(n, { avatar })).join('')}</ul>
            </aside>` : ''}
        </div>
        <span class="sdy-ledge" aria-hidden="true"></span>
        <span class="sdy-prop sdy-prop--l" aria-hidden="true">${SHELF_LEFT}</span>
        <span class="sdy-prop sdy-prop--r" aria-hidden="true">${SHELF_RIGHT}</span>`;
}

export function bandsHtml(counts, total, active) {
    const chip = (key, label, note, n) => `
        <button type="button" class="sdy-band${active === key ? ' is-on' : ''}" data-ss-tier="${key}" ${key === 'all' ? '' : `data-tier="${key}"`} aria-pressed="${active === key}"${key !== 'all' && !n ? ' disabled' : ''}${note ? ` title="${esc(note)}"` : ''}>
            ${key === 'all' ? '' : '<i class="sdy-band__gem" aria-hidden="true"></i>'}<span>${label}</span><b>${n}</b>
        </button>`;
    return `<div class="sdy-bands" role="group" aria-label="Show scholars by band">
        ${chip('all', 'Everyone', '', total)}${SCROLL_TIERS.map((t) => chip(t.key, t.label, t.range, counts[t.key])).join('')}
    </div>`;
}

export const sortHtml = (sort) => segHtml('sort', [['rank', 'Best first'], ['name', 'A to Z']], sort, 'Order');

/** The last few marks as little columns, the newest on the right. */
function columnsHtml(pcts, tierOf) {
    const last = pcts.slice(-7);
    return `<span class="sdy-cols" aria-hidden="true">${last.map((p) => `<i data-tier="${tierOf(p)}" style="--h:${Math.max(0.14, p / 100).toFixed(2)}"></i>`).join('')}</span>`;
}

/**
 * One scholar. In a chosen paper `row.mark` holds that paper's own mark ("18/20", "Great!!").
 * `word` is the class's own grade word, shown under (or, when gentle, instead of) the percent.
 */
export function rollRowHtml(row, index, { avatar, hero, word, gentle, tierOf, pending }) {
    const { student, value, series, rank, tier, mark } = row;
    const pcts = series.map((e) => e.pct);
    const trend = mark ? null : trendFor(pcts);
    const dir = { up: ['up', 'getting better'], down: ['fall', 'slipping'], steady: ['level', 'steady'] }[trend?.dir];
    const big = mark || (gentle ? word || tier : formatPct(value, 0));
    const emblem = hero ? hero(student) : '';
    const meta = mark ? (row.later ? `Sat it on ${row.later}` : '') : plural(series.length, 'mark');
    return `
        <li class="sdy-row" data-tier="${tier}" style="--i:${Math.min(index, 20)}">
            ${gentle ? '' : `<span class="sdy-rank"${rank <= 3 ? ` data-medal="${rank}"` : ''} title="Place ${rank}">${rank}</span>`}
            <span class="sdy-row__face">${pending(avatar(student, 'sdy-av', { enlargeable: true }), student)}</span>
            <button type="button" class="sdy-row__who chart-label-button" data-student-id="${esc(student.id)}" aria-label="Open ${esc(nameOf(student))}'s folio">
                <span class="sdy-row__name">${esc(nameOf(student))}</span>
                <span class="sdy-row__meta">${emblem ? `<span class="sdy-row__hero" aria-hidden="true">${emblem}</span>` : ''}${esc(meta)}</span>
            </button>
            ${mark ? '' : columnsHtml(pcts, tierOf)}
            <span class="sdy-row__mark${big.length > 5 ? ' is-word' : ''}"><b>${esc(big)}</b>${mark
        ? (gentle || String(big).includes('%') ? '' : `<small>${formatPct(value, 0)}</small>`)
        : (dir ? `<small class="sdy-trend" data-dir="${trend.dir}" title="The latest mark against the ones before it">${studySign(dir[0])}<span class="sr-only">${dir[1]}</span>${trend.dir === 'steady' || gentle ? '' : Math.round(Math.abs(trend.delta))}</small>` : '')}</span>
        </li>`;
}

export function awaitingHtml(students, { avatar, label }) {
    if (!students.length) return '';
    return `
        <div class="sdy-await">
            <p>${folioIcon('hourglass')}<b>${esc(label)}</b></p>
            <div>${students.map((s) => `
                <button type="button" class="sdy-await__one chart-label-button" data-student-id="${esc(s.id)}" title="Open ${esc(nameOf(s))}'s folio">${avatar(s, 'sdy-av sdy-av--xs')}<span>${esc(nameOf(s))}</span></button>`).join('')}
            </div>
        </div>`;
}

/** Above the roll while one paper is taken off the line. */
export function paperHeadHtml(paper, { markOf }) {
    const title = paper.title || KIND[paper.type];
    return `
        <p class="sdy-pick">${folioIcon(paper.type)}<span><b>${esc(title)}</b><small>${paper.time ? esc(day(paper.time, { weekday: 'long', day: 'numeric', month: 'long' })) : ''} · class result ${esc(markOf(paper.avg))}</small></span></p>
        <button type="button" class="sdy-btn" data-ss-action="history-paper">${studySign('pen')}<span>Correct marks</span></button>
        <button type="button" class="sdy-btn" data-ss-paper="">${studySign('left')}<span>All results</span></button>`;
}
