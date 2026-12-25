// The Attendance Chronicle's markup: a lantern for every lesson. Pure strings, no app state, so the
// guidebook capture draws the same window. Model: features/attendanceRegisterCore.mjs#buildRegister.
// Controller: ui/modals/attendance.js. Styles: styles/attendance_register.css (.ar-*).

import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { dayLabel, markKey } from '../../features/attendanceRegisterCore.mjs';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const LONG_DAY = { weekday: 'long', day: 'numeric', month: 'long' };
const DAY_ICONS = { break: 'fa-umbrella-beach', cancelled: 'fa-calendar-xmark', upcoming: 'fa-hourglass-half', outside: 'fa-door-closed', off: 'fa-mug-hot' };

const face = (person, cls = 'ar-face') => (person.avatar
    ? `<img src="${esc(person.avatar)}" alt="" class="${cls}" loading="lazy" decoding="async">`
    : `<span${heroFaceAttr(person.id)} class="${cls} ${cls}--initial" aria-hidden="true">${esc(person.name.trim().charAt(0).toUpperCase() || '?')}</span>`);

/** The village at lamp-lighting time: hills, pines and the schoolhouse with its bell. */
export function duskSceneSvg() {
    const pine = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0h10v14h-10z" fill="#6b3b22"/><path d="M0-62l22 30h-9l17 22h-60l17-22h-9z" fill="${fill}"/></g>`;
    const star = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    const lamp = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-9v5" /><rect x="-7" y="-4" width="14" height="17" rx="5" fill="#ffd24a"/><path d="M-4 1v7" stroke="#fff3c0" stroke-width="3"/></g>`;
    return `<svg class="ar-scene" viewBox="0 0 1400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs><linearGradient id="ar-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3a78"/><stop offset=".55" stop-color="#5c5fb0"/><stop offset="1" stop-color="#ffb07a"/></linearGradient></defs>
        <path d="M0 0h1400v150H0z" fill="url(#ar-dusk)"/>
        <g fill="#fff6cf">${star(90, 26, 2.4)}${star(330, 18, 2)}${star(520, 38, 1.7)}${star(705, 20, 2.4)}${star(870, 34, 1.7)}${star(1330, 58, 2)}${star(960, 16, 2)}</g>
        <g stroke="#2b0f14" stroke-width="3.5" stroke-linejoin="round">
            <circle cx="812" cy="62" r="25" fill="#ffe9a3"/><circle cx="804" cy="56" r="4.500" fill="#f3cf6d" stroke="none"/><circle cx="820" cy="70" r="6" fill="#f3cf6d" stroke="none"/>
            <path d="M-10 118q170-70 350-22t330-14 330 6 410-18v90H-10z" fill="#3f6f9e"/>
            <path d="M-10 132q210-46 420-12t430-8 570-6v60H-10z" fill="#1f7a72"/>
            ${pine(500, 122, 0.86, '#17635c')}${pine(560, 128, 1.05, '#1d8073')}${pine(930, 122, 0.95, '#17635c')}${pine(1262, 124, 1.15, '#1d8073')}${pine(1318, 130, 0.85, '#17635c')}
            <g transform="translate(1052 33) scale(.78)">
                <path d="M10 76h150v60H10z" fill="#f7e2b4"/><path d="M-6 80l28-36h128l26 36z" fill="#cf3f4c"/>
                <path d="M60 46V22h50v24z" fill="#f7e2b4"/><path d="M50 24l35-22 35 22z" fill="#cf3f4c"/>
                <g class="ar-scene__bell"><path d="M76 43q3-4 3-9a6 6 0 0 1 12 0q0 5 3 9z" fill="#ffd24a" stroke-width="2.500"/></g>
                <path d="M74 136V104a11 11 0 0 1 22 0v32z" fill="#8a4a24"/><path d="M26 94h30v22H26zM114 94h30v22h-30z" fill="#ffd24a"/><path d="M41 94v22M129 94v22" stroke-width="2.500"/>
            </g>
            <g fill="none" stroke-width="2.500"><path d="M930 74q56 34 122 24M1186 97q42 18 76-27"/></g>
            <g stroke-width="2.500">${lamp(968, 100)}${lamp(1012, 105)}${lamp(1226, 107)}</g>
        </g></svg>`;
}

function factsHtml({ lessons, rate, always, daysOff }) {
    const fact = (icon, tone, value, label) => `<span class="ar-fact ar-fact--${tone}"><i class="fas ${icon}" aria-hidden="true"></i><b>${value}</b> ${label}</span>`;
    return [
        fact('fa-school', 'blue', lessons, lessons === 1 ? 'lesson' : 'lessons'),
        rate == null ? '' : fact('fa-lightbulb', 'gold', `${rate}%`, 'here'),
        lessons ? fact('fa-star', 'green', always, 'always here') : '',
        daysOff ? fact('fa-umbrella-beach', 'violet', daysOff, daysOff === 1 ? 'day off' : 'days off') : '',
    ].join('');
}

function calendarHtml({ calendar, monthName, canGoBack, canGoForward }) {
    const step = (dir, on, label, icon) => `<button type="button" class="ar-step" data-ar-month="${dir}" aria-label="${label}"${on ? '' : ' disabled'}><i class="fas ${icon}" aria-hidden="true"></i></button>`;
    const cells = calendar.cells.map((c) => {
        const says = `${dayLabel(c.key, LONG_DAY)}: ${c.type === 'lesson' ? `${c.name}, ${c.away ? `${c.away} away` : 'everyone here'}` : c.name}`;
        return `<button type="button" class="ar-day ar-day--${c.type}${c.isToday ? ' is-today' : ''}${c.selected ? ' is-picked' : ''}" data-ar-day="${c.key}" data-morph-key="d${c.key}"
            aria-pressed="${c.selected}" aria-label="${esc(says)}" title="${esc(says)}"><span>${c.day}</span>${c.away ? `<b class="ar-day__away">${c.away}</b>` : ''}</button>`;
    }).join('');
    return `<section class="ar-calendar" aria-label="${esc(monthName)}">
        <header class="ar-calendar__head">${step(-1, canGoBack, 'Previous month', 'fa-chevron-left')}<h3>${esc(monthName)}</h3>${step(1, canGoForward, 'Next month', 'fa-chevron-right')}</header>
        <div class="ar-calendar__week" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="ar-calendar__days" style="--lead:${calendar.lead + 1}">${cells}</div>
    </section>`;
}

/** One day in plain words: who was away, and the one thing a teacher may need to change about it. */
function dayCardHtml({ chosen, facts }, { editable }) {
    if (!chosen) return '';
    const isLesson = chosen.type === 'lesson';
    const here = facts.heroes - chosen.awayHeroes.length;
    let body;
    if (!isLesson) {
        body = `<p class="ar-card__line"><i class="fas ${DAY_ICONS[chosen.type] || DAY_ICONS.off}" aria-hidden="true"></i><span><b>${esc(chosen.name)}</b>${esc(chosen.line)}</span></p>`;
    } else if (!chosen.awayHeroes.length) {
        body = `<p class="ar-card__line ar-card__line--full"><i class="ar-lamp" aria-hidden="true"></i><span><b>Everyone was here</b>All ${facts.heroes} lanterns are lit.</span></p>`;
    } else {
        body = `<p class="ar-card__count"><b>${here}</b> of ${facts.heroes} here. Away:</p><ul class="ar-card__away">${chosen.awayHeroes.map((h) => {
            const name = esc(h.name);
            return `<li data-morph-key="a${esc(h.id)}">${editable
                ? `<button type="button" class="ar-away" data-ar-hero="${esc(h.id)}" data-ar-date="${chosen.key}" title="Mark ${name} as here">${face(h)}<span>${name}</span><i class="fas fa-rotate-left" aria-hidden="true"></i></button>`
                : `<span class="ar-away">${face(h)}<span>${name}</span></span>`}</li>`;
        }).join('')}</ul>`;
    }
    const action = editable && (isLesson || chosen.type === 'upcoming')
        ? `<button type="button" class="ar-change" data-ar-change="${chosen.key}"><i class="fas fa-calendar-xmark" aria-hidden="true"></i>${isLesson ? 'This lesson didn’t happen' : 'This lesson can’t happen'}</button>` : '';
    return `<section class="ar-card" aria-live="polite">
        <h3 class="ar-card__title">${esc(dayLabel(chosen.key, LONG_DAY))}${chosen.isToday ? '<span class="ar-card__today">Today</span>' : ''}</h3>
        ${isLesson && chosen.name !== 'Lesson day' ? `<p class="ar-card__kind">${esc(chosen.name)}</p>` : ''}${body}${action}
    </section>`;
}

function lampHtml(row, mark, column, editable) {
    const says = `${esc(row.name)}, ${esc(dayLabel(mark.key))}: ${mark.absent ? 'away' : 'here'}`;
    const cls = `ar-mark ${mark.absent ? 'is-away' : 'is-here'}`;
    return `<td class="ar-hook${column.selected ? ' is-picked' : ''}">${editable
        ? `<button type="button" class="${cls}" data-morph-key="${esc(markKey(row.id, mark.key))}" data-ar-hero="${esc(row.id)}" data-ar-date="${mark.key}" aria-pressed="${mark.absent}" aria-label="${says}" title="${says}"></button>`
        : `<span class="${cls}" role="img" aria-label="${says}" title="${says}"></span>`}</td>`;
}

function wallHtml(model, { editable, monthName }) {
    const { rows, columns, sort } = model;
    if (!columns.length) {
        return `<div class="ar-wall ar-wall--bare"><i class="ar-lamp ar-lamp--off" aria-hidden="true"></i><h3>No lanterns yet in ${esc(monthName)}</h3><p>${editable ? 'After the class’s first lesson of the month, a lantern lights up here for every hero.' : 'The class had no lessons this month.'}</p></div>`;
    }
    const sortBtn = (key, label) => `<button type="button" data-ar-sort="${key}" aria-pressed="${sort === key}">${label}</button>`;
    const head = columns.map((c) => `<th scope="col" class="${c.selected ? 'is-picked' : ''}" data-morph-key="c${c.key}"><button type="button" class="ar-tag${c.isToday ? ' is-today' : ''}" data-ar-day="${c.key}" aria-pressed="${c.selected}"
            aria-label="${esc(dayLabel(c.key, LONG_DAY))}, ${c.away} away"${c.makeupFor ? ` title="Make-up for ${esc(dayLabel(c.makeupFor))}"` : ''}><small>${c.isToday ? 'Today' : esc(c.weekday)}</small><b>${c.day}</b>${c.makeupFor ? '<i class="aw-charm aw-charm--makeup" aria-hidden="true"></i>' : ''}</button></th>`).join('');
    const body = rows.map((r, i) => `<tr data-morph-key="r${esc(r.id)}" style="--i:${Math.min(i, 14)}">
            <th scope="row" class="ar-hero"><span class="ar-hero__in">${face(r)}<span class="ar-hero__name">${esc(r.name)}</span></span></th>
            ${r.marks.map((m, k) => lampHtml(r, m, columns[k], editable)).join('')}
            <td class="ar-sum${r.always ? ' is-always' : ''}">${r.always ? '<i class="fas fa-star" aria-hidden="true"></i>Always here' : `<b>${plural(r.away, 'time')}</b> away`}</td></tr>`).join('');
    return `<div class="ar-wall">
        <div class="ar-wall__scroll scrollbar-custom" tabindex="-1"><table class="ar-table"><thead><tr>
            <th class="ar-corner"><span class="ar-sort" role="group" aria-label="Order of heroes">${sortBtn('name', 'A–Z')}${sortBtn('away', 'Most away')}</span></th>${head}<th class="ar-sum-head">This month</th></tr></thead>
            <tbody>${body}</tbody></table></div>
        <p class="ar-key"><span><i class="ar-lamp" aria-hidden="true"></i>Here</span><span><i class="ar-rain" aria-hidden="true"></i>Away</span>
            <em>${editable ? '<i class="fas fa-hand-pointer" aria-hidden="true"></i>Tap a lantern when a hero is away. Tap the cloud to bring them back.' : '<i class="fas fa-lock" aria-hidden="true"></i>A past month: you can look, but not change it.'}</em></p>
    </div>`;
}

/** Everything under the window's name plate. */
export function attendanceRegisterHtml(model, view) {
    return `<div class="ar-facts">${factsHtml(model.facts)}</div>
        <div class="ar-body"><div class="ar-side">${calendarHtml({ ...view, calendar: model.calendar })}${dayCardHtml(model, view)}</div>${wallHtml(model, view)}</div>`;
}
