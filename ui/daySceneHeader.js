// /ui/daySceneHeader.js
// The head of the day-book (Day Planner and Quest Log): the month's land under the date, by day
// in the Planner and after dusk in the Log. A special day (utils/schoolCalendar.mjs) adds a few
// of its own pictures and its name, and the left page opens with its card: a window onto the month's
// land with the day standing in it.

import { escapeHtml as esc } from '../utils/html.mjs';
import { describeSchoolDay } from '../utils/schoolCalendar.mjs';
import { parseDDMMYYYY } from '../utils.js';
import { monthSceneHtml } from '../features/calendarScene.mjs';
import { dayCharmHtml } from './dayCharms.mjs';
import '../styles/month_scene.css';
import '../styles/day_book.css';

// [light, lighter, ink] for days that don't carry their own colours.
const THEME_COLORS = {
    national: ['#eff6ff', '#dbeafe', '#1e3a8a'],
    remembrance: ['#f8fafc', '#e2e8f0', '#334155'],
    winter: ['#f0f9ff', '#fee2e2', '#991b1b'],
    spring: ['#f0fdf4', '#fdf2f8', '#166534'],
    kites: ['#e0f2fe', '#f0fdfa', '#0e7490'],
    flowers: ['#fdf2f8', '#fef9c3', '#9d174d'],
    dove: ['#f0f9ff', '#cffafe', '#155e75'],
    summer: ['#fffbeb', '#cffafe', '#92400e'],
    local: ['#fffbeb', '#fef3c7', '#92400e'],
    break: ['#f0fdfa', '#ccfbf1', '#115e59'],
    letters: ['#faf5ff', '#ede9fe', '#5b21b6'],
    observance: ['#faf5ff', '#ede9fe', '#5b21b6'],
};

// The few pictures that float over the header, by the day's art or theme (ui/dayCharms.mjs draws them).
const PARTICLES = {
    bats: ['🦇', '🎃', '🦇', '✨'],
    hearts: ['💗', '💌', '💗', '✨'],
    clovers: ['☘️', '✨', '☘️'],
    leaves: ['🍂', '✨', '🍂'],
    sparks: ['✨', '⭐', '✨'],
    confetti: ['🎈', '✨', '🎉', '⭐'],
    winter: ['❄️', '✨', '❄️', '⭐'],
    spring: ['🌼', '🌷', '🌼', '🥚'],
    national: ['⭐', '🕊️', '✨'],
    remembrance: ['🕊️', '✨'],
    kites: ['🪁', '☁️', '🪁'],
    flowers: ['🌼', '🌷', '🌼'],
    dove: ['🕊️', '☁️', '✨'],
    summer: ['☁️', '✨', '⭐'],
    local: ['🔔', '✨', '🔔'],
    break: ['✨', '☁️', '⭐'],
};

// Fixed spots so the scene is calm and the same every time: [left %, top %, delay s, size rem].
const SPOTS = [[58, 20, 1.3, 0.9], [65, 46, 2.4, 1.15], [72, 14, 0.7, 1]];

/** The special day on a DD-MM-YYYY date, or null. */
export function specialDayFor(dateString) {
    const day = parseDDMMYYYY(dateString);
    if (!day) return null;
    const info = describeSchoolDay(day);
    return info.headline ? { ...info.headline, closed: Boolean(info.closure) } : null;
}

/** Colours and shapes for a special day. */
export function dayLook(special) {
    const [a, b, ink] = Array.isArray(special?.colors) ? special.colors : (THEME_COLORS[special?.theme] || THEME_COLORS.break);
    const particles = PARTICLES[special?.art] || PARTICLES[special?.theme] || PARTICLES.sparks;
    return { a, b, ink, particles };
}

function styleVars(look) {
    return `--day-a:${look.a};--day-b:${look.b};--day-ink:${look.ink}`;
}

function particlesHtml(look, spots = SPOTS) {
    return spots.map(([x, y, d, size], i) => `<span class="qc-scene__bit" style="--x:${x}%;--y:${y}%;--d:${d}s;--s:${size}rem">${dayCharmHtml(look.particles[i % look.particles.length])}</span>`).join('');
}

/**
 * Paint a Planner / Quest Log header (.qc-mhead) for the date. Returns the special day (or null).
 */
export function paintDayScene(header, dateString, { night = false } = {}) {
    if (!header) return null;
    const sky = header.querySelector('[data-day-sky]');
    const day = parseDDMMYYYY(dateString);
    if (sky && day && sky.dataset.date !== dateString) {
        sky.innerHTML = monthSceneHtml(day.getMonth(), { progress: day.getDate() / 31, night });
        sky.dataset.date = dateString;
    }
    const special = specialDayFor(dateString);
    header.querySelector('.qc-scene')?.remove();
    header.querySelector('.qc-dayname')?.remove();
    header.classList.toggle('qc-mhead--day', Boolean(special));
    if (!special) {
        header.removeAttribute('style');
        return null;
    }
    const look = dayLook(special);
    header.setAttribute('style', styleVars(look));
    sky?.insertAdjacentHTML('afterend', `<span class="qc-scene" aria-hidden="true">${particlesHtml(look)}</span>`);
    const when = header.querySelector('.qc-when');
    const label = special.also ? `${special.name} & ${special.also.name}` : special.name;
    when?.insertAdjacentHTML('afterend', `
        <span class="qc-dayname" title="${esc(special.blurb || label)}">
            <span class="qc-dayname__icon" aria-hidden="true">${dayCharmHtml(special.icon, { key: special.key })}</span>
            <span>${esc(label)}</span>
            ${special.closed ? '<span class="qc-dayname__tag">No lessons</span>' : ''}
        </span>`);
    return special;
}

/**
 * A special day's card: a gilt window onto the month's painted land with the day standing in it, and
 * its story on the paper beside it. Opens the Planner's glance, the Quest Log and the phone's day.
 * `tip` is an extra line (what the teacher can do), `date` picks the month, `night` lights the lamps,
 * `grand` puts the window over the words, for a page with little else on it.
 */
export function dayCardHtml(special, { eyebrow = '', tip = '', date = new Date(), night = false, grand = false } = {}) {
    if (!special) return '';
    const look = dayLook(special);
    const greek = [special.nameEl !== special.name && special.nameEl, special.also?.nameEl].filter(Boolean).join(' · ');
    const title = special.also ? `${special.name} & ${special.also.name}` : special.name;
    const inBreak = special.closed && special.closureName && special.closureName !== special.name ? special.closureName : '';
    return `
        <article class="qc-daycard${grand ? ' qc-daycard--grand' : ''}${night ? ' qc-daycard--night' : ''}${special.closed ? ' qc-daycard--closed' : ''}" style="${styleVars(look)}">
            <span class="qc-daycard__window" aria-hidden="true">
                ${monthSceneHtml(date.getMonth(), { progress: date.getDate() / 31, night })}
                <span class="qc-daycard__figure">${dayCharmHtml(special.icon, { key: special.key })}${special.also ? dayCharmHtml(special.also.icon, { key: special.also.key, className: 'qc-daycard__second' }) : ''}</span>
            </span>
            <span class="qc-daycard__text">
                <small class="qc-daycard__eyebrow">${esc(eyebrow || inBreak || (special.closed ? 'No lessons today' : 'Lessons as normal'))}</small>
                <strong class="font-title">${esc(title)}</strong>
                ${greek ? `<span class="qc-daycard__greek" lang="el">${esc(greek)}</span>` : ''}
                ${special.blurb ? `<span class="qc-daycard__blurb">${esc(special.blurb)}</span>` : ''}
                ${special.also?.blurb ? `<span class="qc-daycard__blurb">${esc(special.also.blurb)}</span>` : ''}
                ${tip ? `<span class="qc-daycard__tip">${esc(tip)}</span>` : ''}
            </span>
        </article>`;
}

/** The pages slide in from the side the day came from (transform and opacity only). */
export function turnDayPages(modal, fromDate, toDate) {
    if (!modal || !fromDate || fromDate === toDate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const side = parseDDMMYYYY(toDate) > parseDDMMYYYY(fromDate) ? 1 : -1;
    // The writing moves, never the paper: a fading page would let the dark cover show through.
    modal.querySelectorAll('.qd-page > *:not(.qd-marks)').forEach((part) => part.animate?.([
        { opacity: 0, transform: `translateX(${side * 2.2}rem)` }, { opacity: 1, transform: 'none' },
    ], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    modal.querySelector('.qd-leaf')?.animate?.([
        { transform: `rotate(${side * 9}deg) translateY(-0.8rem)` }, { transform: 'none' },
    ], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' });
}
