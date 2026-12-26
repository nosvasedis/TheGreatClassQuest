// The Attendance window's markup, pure strings with no app state, so the guidebook capture and the preview draw the
// same window. Two ways to look: "Roll call" (one lesson, every hero's face, a tap says who is away) and "The month"
// (every hero against every lesson). The road of lessons on top moves both to another day.
// Model: features/attendanceRegisterCore.mjs#buildRegister. Controller: ui/modals/attendance.js.
// Styles: styles/attendance_register.css (.ar-*).
import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { dayLabel, markKey } from '../../features/attendanceRegisterCore.mjs';
import { diarySign as sign } from '../../features/diarySigns.mjs';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const LONG_DAY = { weekday: 'long', day: 'numeric', month: 'long' };

const face = (person, cls = 'ar-face') => (person.avatar
    ? `<img src="${esc(person.avatar)}" alt="" class="${cls}" loading="lazy" decoding="async">`
    : `<span${heroFaceAttr(person.id)} class="${cls} ${cls}--initial" aria-hidden="true">${esc(person.name.trim().charAt(0).toUpperCase() || '?')}</span>`);

/** Fills the window's top: the painted schoolroom the diary's heroes also visit. */
export const classroomSceneHtml = (src) => `<img src="${esc(src)}" alt="" decoding="async">`;

/** The road of the month: every lesson, and every day a lesson was lost. Days with nothing to say are left out. */
function roadHtml({ calendar, monthName, canGoBack, canGoForward }) {
    const step = (dir, on, label, icon) => `<button type="button" class="ar-step" data-ar-month="${dir}" aria-label="${label}"${on ? '' : ' disabled'}>${sign(icon)}</button>`;
    let holiday = '';
    const stops = calendar.cells.filter((c) => {
        const same = c.type === 'break' && holiday === c.name; holiday = c.type === 'break' ? c.name : '';
        return c.selected || (!same && c.type !== 'off' && c.type !== 'outside');
    }).map((c) => {
        const what = c.type === 'lesson' ? (c.away ? `${c.away} away` : 'All here') : c.type === 'break' ? 'Holiday' : c.type === 'cancelled' ? 'No lesson' : c.type === 'upcoming' ? 'Coming' : '';
        return `<button type="button" class="ar-stop ar-stop--${c.type}${c.isToday ? ' is-today' : ''}${c.away ? ' has-away' : ''}${c.selected ? ' is-picked' : ''}" data-ar-day="${c.key}" data-morph-key="d${c.key}"
            aria-pressed="${c.selected}" title="${esc(`${dayLabel(c.key, LONG_DAY)}: ${c.name}`)}"><small>${c.isToday ? 'Today' : esc(dayLabel(c.key, { weekday: 'short' }))}</small><b>${c.day}</b><em>${what}</em></button>`;
    }).join('');
    return `<nav class="ar-road" aria-label="${esc(monthName)}">
        <div class="ar-month">${step(-1, canGoBack, 'Previous month', 'left')}<h3>${esc(monthName)}</h3>${step(1, canGoForward, 'Next month', 'right')}</div>
        <div class="ar-stops">${stops}</div></nav>`;
}

/** One lesson: who came. */
function rollHtml({ chosen, facts, rows }, { editable }) {
    if (!chosen) return '';
    const isLesson = chosen.type === 'lesson'; const away = new Set(chosen.awayHeroes.map((h) => h.id)); const here = facts.heroes - away.size;
    const line = !isLesson ? `<b>${esc(chosen.name)}.</b> ${esc(chosen.line)}`
        : !away.size ? '<b>Everyone is here!</b>' : `<b>${here}</b> here, <b>${away.size}</b> away`;
    const change = editable && (isLesson || chosen.type === 'upcoming')
        ? `<button type="button" class="ar-change" data-ar-change="${chosen.key}">${sign('close')}${isLesson ? 'This lesson didn’t happen' : 'This lesson can’t happen'}</button>` : '';
    const cards = !isLesson ? '' : `<ul class="ar-heroes">${[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((h, i) => {
        const gone = away.has(h.id); const name = esc(h.name);
        const inner = `<span class="ar-seat">${face(h, 'ar-portrait')}<i class="ar-rain" aria-hidden="true"></i></span><span class="ar-name">${name}</span><span class="ar-state">${gone ? 'Away' : 'Here'}</span>`;
        return `<li style="--i:${Math.min(i, 20)}" data-morph-key="h${esc(h.id)}">${editable
            ? `<button type="button" class="ar-hero ${gone ? 'is-away' : 'is-here'}" data-morph-key="${esc(markKey(h.id, chosen.key))}" data-ar-hero="${esc(h.id)}" data-ar-date="${chosen.key}" aria-pressed="${gone}" aria-label="${name}: ${gone ? 'away' : 'here'}">${inner}</button>`
            : `<span class="ar-hero ${gone ? 'is-away' : 'is-here'}">${inner}</span>`}</li>`;
    }).join('')}</ul>`;
    const hint = !isLesson ? '' : `<p class="ar-hint">${editable ? 'Tap a hero who is away. Tap again to bring them back.' : 'This month is over, so it can be read but not changed.'}</p>`;
    return `<section class="ar-roll${isLesson ? '' : ' ar-roll--none'}" aria-live="polite">
        <header class="ar-roll__head"><h3>${esc(dayLabel(chosen.key, LONG_DAY))}</h3><p>${line}</p>${isLesson && chosen.name !== 'Lesson day' ? `<span class="ar-kind">${esc(chosen.name)}</span>` : ''}${change}</header>${cards}${hint}</section>`;
}

function markHtml(row, mark, column, editable) {
    const says = `${esc(row.name)}, ${esc(dayLabel(mark.key))}: ${mark.absent ? 'away' : 'here'}`;
    const cls = `ar-mark ${mark.absent ? 'is-away' : 'is-here'}`;
    return `<td${column.selected ? ' class="is-picked"' : ''}>${editable
        ? `<button type="button" class="${cls}" data-morph-key="${esc(markKey(row.id, mark.key))}" data-ar-hero="${esc(row.id)}" data-ar-date="${mark.key}" aria-pressed="${mark.absent}" aria-label="${says}" title="${says}"></button>`
        : `<span class="${cls}" role="img" aria-label="${says}" title="${says}"></span>`}</td>`;
}

/** The whole month: every hero against every lesson. */
function monthHtml({ rows, columns, sort, facts }, { editable }) {
    const sortBtn = (key, label) => `<button type="button" data-ar-sort="${key}" aria-pressed="${sort === key}">${label}</button>`;
    const head = columns.map((c) => `<th scope="col"${c.selected ? ' class="is-picked"' : ''} data-morph-key="c${c.key}"><button type="button" class="ar-tag${c.isToday ? ' is-today' : ''}" data-ar-day="${c.key}" aria-pressed="${c.selected}"
        aria-label="${esc(dayLabel(c.key, LONG_DAY))}, ${c.away} away"${c.makeupFor ? ` title="Make-up for ${esc(dayLabel(c.makeupFor))}"` : ''}><small>${c.isToday ? 'Today' : esc(c.weekday)}</small><b>${c.day}</b></button></th>`).join('');
    const body = rows.map((r) => `<tr data-morph-key="r${esc(r.id)}"><th scope="row"><span class="ar-row">${face(r)}<span>${esc(r.name)}</span></span></th>
        ${r.marks.map((m, k) => markHtml(r, m, columns[k], editable)).join('')}
        <td class="ar-sum${r.always ? ' is-always' : ''}">${r.always ? `${sign('star')}Always here` : `<b>${plural(r.away, 'time')}</b> away`}</td></tr>`).join('');
    return `<section class="ar-sheet"><header class="ar-sheet__head"><p><b>${plural(facts.lessons, 'lesson')}</b> so far${facts.rate == null ? '' : `, <b>${facts.rate}%</b> here`}. <b>${facts.always}</b> of ${plural(facts.heroes, 'hero', 'heroes')} never missed one.</p>
        <span class="ar-sort" role="group" aria-label="Order of heroes">${sortBtn('name', 'A to Z')}${sortBtn('away', 'Most away')}</span></header>
        <div class="ar-sheet__scroll" tabindex="-1"><table class="ar-table"><thead><tr><th class="ar-corner"></th>${head}<th>This month</th></tr></thead><tbody>${body}</tbody></table></div></section>`;
}

/** Everything under the window's name plate. view.look: 'roll' | 'month'. */
export function attendanceRegisterHtml(model, view) {
    const look = view.look === 'month' ? 'month' : 'roll';
    const tab = (key, label) => `<button type="button" data-ar-look="${key}" aria-pressed="${look === key}">${label}</button>`;
    const nothing = `<div class="ar-none"><h3>No lessons yet in ${esc(view.monthName)}</h3><p>${view.editable ? 'After the first lesson of the month, every hero shows up here.' : 'This class held no lessons in this month.'}</p></div>`;
    return `<div class="ar-looks" role="group" aria-label="How to look at it">${tab('roll', 'Roll call')}${tab('month', 'The month')}</div>
        ${roadHtml({ ...view, calendar: model.calendar })}
        <div class="ar-body">${look === 'month' ? (model.columns.length ? monthHtml(model, view) : nothing) : `${model.columns.length || model.chosen?.type === 'upcoming' ? '' : nothing}${model.columns.length || model.chosen?.type === 'upcoming' ? rollHtml(model, view) : ''}`}</div>`;
}
