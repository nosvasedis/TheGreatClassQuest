// The sundial: the class's logo on a raised medallion in the middle of today's sky. A 24-hour dial of enamel in a
// gilt frame, noon at the top and midnight at the bottom, daylight between today's real sunrise and sunset. The
// golden sun (or tonight's real moon) stands at the hour, and the medallion throws its shadow the other way, as a
// sundial does. A gem on the frame for every lesson of the day. Pressed, the sun goes once round its day and a
// ribbon says when it sets or rises.
// Everything still is one cached picture or gradient; only a handful of layers ever move, by transform and opacity.
// Styles: styles/home_sundial.css.
import { getSolarTimes } from '../utils.js';
import { escapeHtml as esc } from '../utils/html.mjs';
import {
    dialAngle, dialAngleFromMidnight, currentLightSpan, moonPhase, moonPhaseName, moonLitPath, pointOnDial
} from '../utils/dayCycle.mjs';
import { untilWords } from './homeSundialWords.mjs';

const C = 120; // the pictures' centre (viewBox 0 0 240 240)
const RIM_OUT = 118;
const RIM_IN = 101;
const FACE_R = 60; // the medallion
const SKY_R = (RIM_IN + FACE_R) / 2;
const GEM_R = (RIM_OUT + RIM_IN) / 2;
const INTRO_MS = 3200;
const WORDS_MS = 4200;

let clock = null;
let introPending = true; // the first Home render of the session plays the intro
let introStartedAt = null;

const f = (n) => Math.round(n * 100) / 100;
const picture = (body, box = '0 0 240 240') => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`)}`;
const img = (src, cls) => `<img class="sundial__${cls}" src="${src}" alt="" draggable="false" decoding="async">`;
const formatTime = (time) => new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/**
 * The intro plays when the Home tab opens. Home also re-renders quietly when data changes; a re-render
 * during the intro carries on from where it was (negative delay) instead of restarting or cutting it off.
 */
export function requestDayRingIntro() {
    introPending = true;
}

function takeIntroOffset() {
    const now = performance.now();
    if (introPending) {
        introPending = false;
        introStartedAt = now;
        return 0;
    }
    if (introStartedAt != null && now - introStartedAt < INTRO_MS) return now - introStartedAt;
    return null;
}

/** The enamel sky round the dial: lapis night, violet and rose before the sun, gold as it rises, clear blue at noon. */
function skyGradient(sunrise, sunset) {
    const r = dialAngleFromMidnight(sunrise);
    const s = dialAngleFromMidnight(sunset);
    const noon = (r + s) / 2;
    const stops = [
        ['#141b52', 0], ['#1d2468', r - 40], ['#41358f', r - 20], ['#8a5fc4', r - 9], ['#ee94a8', r - 2], ['#ffc879', r + 6], ['#ffeab8', r + 15],
        ['#a9e0f6', r + 30], ['#5fbdf0', noon - 18], ['#46aeea', noon], ['#5fbdf0', noon + 18],
        ['#a9e0f6', s - 30], ['#ffe6a8', s - 15], ['#ffb566', s - 6], ['#ee7f86', s + 2], ['#8a55b8', s + 9], ['#41358f', s + 20], ['#1d2468', s + 40], ['#141b52', 360]
    ];
    return `conic-gradient(from 180deg, ${stops.map(([c, a]) => `${c} ${f(Math.min(360, Math.max(0, a)))}deg`).join(', ')})`;
}

/** Deterministic scatter, so the stars stay where they are from one day to the next. */
function seeded(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

const STAR = 'M0-5C.5-1.4 1.4-.5 5 0 1.4.5.5 1.4 0 5-.5 1.4-1.4.5-5 0-1.4-.5-.5-1.4 0-5Z';

/** Gold stars inlaid along the night, clouds of pale enamel along the day. */
function inlayHtml(sunrise, sunset) {
    const rise = dialAngle(sunrise); const set = dialAngle(sunset);
    const night = (rise - set + 360) % 360; const day = 360 - night;
    const rand = seeded(42);
    const count = Math.max(0, Math.round((night - 26) / 8));
    const stars = Array.from({ length: count }, (_, i) => {
        const p = pointOnDial(set + 16 + (night - 32) * ((i + 0.5 * rand()) / Math.max(1, count - 1)), FACE_R + 10 + rand() * (RIM_IN - FACE_R - 18), C, C);
        return i % 3 === 0
            ? `<path d="${STAR}" transform="translate(${f(p.x)} ${f(p.y)}) scale(${f(0.95 + rand() * 0.35)})" fill="url(#g)"/>`
            : `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(0.9 + rand() * 0.6)}" fill="#ffe9a6"/>`;
    }).join('');
    const clouds = [[0.2, 3, 1], [0.45, -4, 1.2], [0.71, 5, 0.95], [0.87, -5, 0.8]].map(([t, dr, s]) => {
        const a = rise + day * t; const p = pointOnDial(a, SKY_R + dr, C, C);
        const puff = '<ellipse cy="2" rx="10" ry="3.4"/><circle cx="-3.6" cy="-.6" r="4"/><circle cx="2.8" cy="-2" r="5.2"/>';
        return `<g transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(a)}) scale(${s})"><g fill="#3b86bd" opacity=".28" transform="translate(.4 1.8)">${puff}</g><g fill="#fffdf6" opacity=".92">${puff}</g></g>`;
    }).join('');
    return `${stars}${clouds}`;
}

let platePart = { key: '', src: '' };
/** All that never moves above the enamel, as one picture: inlay, frame, hours, and the light that falls on them. */
function plateSrc(sunrise, sunset) {
    const key = `${formatTime(sunrise)}|${formatTime(sunset)}`;
    if (platePart.key === key) return platePart.src;
    const hours = Array.from({ length: 24 }, (_, h) => {
        const a = (h * 15 + 180) % 360;
        if (h % 12 === 0) return '';
        const p = pointOnDial(a, GEM_R, C, C); const r = h % 3 === 0 ? 3.7 : 1.9;
        const at = `cx="${f(p.x)}" cy="${f(p.y)}"`;
        return h % 3 === 0
            ? `<circle ${at} r="${r + 1.3}" fill="#8f5a12"/><circle ${at} r="${r}" fill="url(#p)"/>`
            : `<circle ${at} r="${r + 0.5}" fill="#8a5410" opacity=".55"/><circle cx="${f(p.x - 0.3)}" cy="${f(p.y - 0.4)}" r="${r}" fill="#fff0b8"/>`;
    }).join('');
    // Noon and midnight are set on little gilt cartouches: a sun above, a moon below.
    const cartouche = (y, inner) => `<g transform="translate(${C} ${y})"><circle r="10.5" fill="#8f5a12" opacity=".7" cy="1"/><circle r="10" fill="url(#g)"/><circle r="7.6" fill="#24307c"/><circle r="7.6" fill="none" stroke="#7a4a0c" stroke-width=".7" opacity=".7"/>${inner}</g>`;
    const rays = Array.from({ length: 8 }, (_, i) => `<path d="M0-6.2 1-3.4-1-3.4Z" transform="rotate(${i * 45})"/>`).join('');
    const marks = [sunrise, sunset].map((t) => {
        const a = dialAngle(t); const p0 = pointOnDial(a, FACE_R + 3, C, C); const p1 = pointOnDial(a, RIM_IN - 1, C, C);
        return `<path d="M${f(p0.x)} ${f(p0.y)}L${f(p1.x)} ${f(p1.y)}" stroke="#7a4a0c" stroke-width="2.6" opacity=".4"/><path d="M${f(p0.x)} ${f(p0.y)}L${f(p1.x)} ${f(p1.y)}" stroke="#ffe59a" stroke-width="1.4"/>`;
    }).join('');
    const src = picture(`<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".35" stop-color="#f6cb58"/><stop offset=".7" stop-color="#d1912a"/><stop offset="1" stop-color="#a7681a"/></linearGradient>
<linearGradient id="h" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffeeb0"/><stop offset=".45" stop-color="#dfa438"/><stop offset="1" stop-color="#9a5f15"/></linearGradient>
<radialGradient id="p" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f6ecdc"/><stop offset="1" stop-color="#bda37c"/></radialGradient>
<radialGradient id="i" gradientUnits="userSpaceOnUse" cx="${C}" cy="${C}" r="${RIM_IN}"><stop offset=".86" stop-color="#0c1240" stop-opacity="0"/><stop offset="1" stop-color="#0c1240" stop-opacity=".5"/></radialGradient>
<linearGradient id="l" x1=".15" y1="0" x2=".6" y2=".75"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
${inlayHtml(sunrise, sunset)}${marks}
<circle cx="${C}" cy="${C}" r="${RIM_IN}" fill="url(#i)"/>
<path d="M27 96A96 96 0 0 1 150 28C112 34 64 62 41 116 30 114 26 104 27 96Z" fill="url(#l)"/>
<circle cx="${C}" cy="${C}" r="${GEM_R}" fill="none" stroke="#a7681a" stroke-opacity=".28" stroke-width="10"/>
<circle cx="${C}" cy="${C}" r="${RIM_OUT - 1.4}" fill="none" stroke="url(#g)" stroke-width="2.8"/>
<circle cx="${C}" cy="${C}" r="${RIM_IN + 1.3}" fill="none" stroke="url(#h)" stroke-width="3"/>
${hours}
${cartouche(C - GEM_R + 1, `<g fill="#ffe07a">${rays}<circle r="2.9"/></g>`)}
${cartouche(C + GEM_R - 1, '<path d="M1.6-4.6A4.7 4.7 0 1 0 4.6 1.8 3.9 3.9 0 0 1 1.6-4.6Z" fill="#fff3c4"/><circle cx="3" cy="-1.6" r=".8" fill="#fff3c4"/>')}`);
    platePart = { key, src };
    return src;
}

/** The sun, with a calm smile cut in its gold. */
const sunSrc = (() => {
    const cache = {};
    return (low) => {
        const [a, b, c, ink] = low ? ['#fff0c9', '#ffb35c', '#e8702c', '#9c3f12'] : ['#fffbe0', '#ffd84f', '#ef9f1f', '#a9650c'];
        return (cache[low] ||= picture(`<defs><radialGradient id="d" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient></defs>
<circle r="18.6" fill="${c}"/><circle r="17.4" fill="url(#d)"/><path d="M-14-6A15.4 15.4 0 0 1 4-15 20 20 0 0 0-14-6Z" fill="#fff" opacity=".75"/>
<g fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"><path d="M-8.4-1.6Q-5.6 1.2-2.8-1.6M2.8-1.6Q5.6 1.2 8.4-1.6M-5 6Q0 10.6 5 6"/></g><g fill="#f4774a" opacity=".45"><circle cx="-9.6" cy="4" r="2.6"/><circle cx="9.6" cy="4" r="2.6"/></g>`, '-20 -20 40 40'));
    };
})();
const raysSrc = (() => {
    const cache = {};
    const ray = (long) => (long ? 'M-4.6-19C-3-25 2.6-28 .4-37 6-30 6-24 4.6-19Z' : 'M-3.6-19 0-30 3.6-19Z');
    return (low) => (cache[low] ||= picture(`<defs><radialGradient id="r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="38"><stop offset=".5" stop-color="${low ? '#ff9a3f' : '#ffc93c'}"/><stop offset="1" stop-color="${low ? '#ffd08a' : '#fff0a8'}"/></radialGradient></defs><g fill="url(#r)" stroke="${low ? '#c9551c' : '#d98e18'}" stroke-width=".7" stroke-linejoin="round">${Array.from({ length: 16 }, (_, i) => `<path d="${ray(i % 2 === 0)}" transform="rotate(${i * 22.5})"/>`).join('')}</g>`, '-40 -40 80 80'));
})();
let moonPart = { key: '', src: '' };
/** Tonight's real moon: silver where it is lit, the rest just visible, in a thin gold ring. */
function moonSrc(phase) {
    const key = f(phase);
    if (moonPart.key !== key) {
        const lit = moonLitPath(phase, 17);
        moonPart = { key, src: picture(`<defs><radialGradient id="m" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f3eedd"/><stop offset="1" stop-color="#b9b8cf"/></radialGradient><clipPath id="c"><path d="${lit || 'M0 0'}"/></clipPath></defs>
<circle r="18.8" fill="#c18a2c"/><circle r="17.8" fill="#ffe7a1"/><circle r="17" fill="#3a4488"/><g fill="#5a66ab" opacity=".55"><circle cx="-5" cy="-6" r="3.6"/><circle cx="6.4" cy="4" r="2.8"/><circle cx="-2" cy="8" r="2"/></g>
${lit ? `<path d="${lit}" fill="url(#m)"/><g clip-path="url(#c)" fill="#a6a4c0" opacity=".5"><circle cx="-5" cy="-6" r="3.6"/><circle cx="6.4" cy="4" r="2.8"/><circle cx="-2" cy="8" r="2"/><circle cx="7.4" cy="-7.4" r="1.6"/></g>` : ''}`, '-20 -20 40 40') };
    }
    return moonPart.src;
}

function dialState(now, sunrise, sunset) {
    const span = currentLightSpan(now, sunrise, sunset);
    const from = dialAngle(span.start);
    // Unwrapped, so the way from sunrise (or sunset) to now always runs clockwise.
    let to = dialAngle(now);
    while (to < from) to += 360;
    return { span, from, to, phase: moonPhase(now), kind: span.isDay ? 'day' : 'night' };
}

function dialLabel(now, sunrise, sunset, st) {
    const time = formatTime(now);
    if (st.span.isDay) return `Daytime, ${time}. Sunrise ${formatTime(sunrise)}, sunset ${formatTime(sunset)}.`;
    return `Night, ${time}. ${moonPhaseName(st.phase)}. Sunrise at ${formatTime(sunrise)}.`;
}

/** A gem on the frame at the hour of each of today's lessons (rows of describeLessonTimeline). */
function gemsHtml(lessons, mineIds) {
    const at = new Map();
    lessons.forEach((row) => {
        if (row.start == null) return;
        const gem = at.get(row.start) || { mine: false, status: row.status };
        gem.mine ||= !mineIds || mineIds.has(row.cls.id);
        if (row.status === 'now') gem.status = 'now';
        at.set(row.start, gem);
    });
    return [...at].map(([start, gem]) => `<i class="is-${gem.status}${gem.mine ? ' is-mine' : ''}" style="rotate:${f((start / 4 + 180) % 360)}deg"></i>`).join('');
}

/** The whole sundial around the class's logo. `lessons` set the gems; without `mineIds` they are all the teacher's own. */
export function getDayRingEmblemHtml(logo, { now = Date.now(), sunrise, sunset, intro, lessons = [], mineIds = null } = {}) {
    if (sunrise == null || sunset == null) ({ sunrise, sunset } = getSolarTimes());
    const st = dialState(now, sunrise, sunset);
    const label = esc(dialLabel(now, sunrise, sunset, st));
    // Near the horizon the sun is a warmer gold.
    const low = st.span.isDay && Math.sin(st.span.progress * Math.PI) < 0.35;
    const offset = intro === false ? null : intro === true ? 0 : takeIntroOffset();
    return `
    <button type="button" class="greeting-emblem sundial sundial--${st.kind}${low ? ' is-low' : ''}${offset == null ? '' : ' is-intro'}" data-day-ring
        data-sunrise="${sunrise}" data-sunset="${sunset}" data-kind="${st.kind}" title="${label}" aria-label="${label}"
        style="--sd-from:${f(st.from)}deg;--sd-to:${f(st.to)}deg;--sd-sky:${skyGradient(sunrise, sunset)};${offset == null ? '' : `--sd-t0:${Math.round(-offset)}ms`}">
        <span class="sundial__rim" aria-hidden="true"></span>
        <span class="sundial__sky" aria-hidden="true"></span>
        ${img(plateSrc(sunrise, sunset), 'plate')}
        <span class="sundial__gems" data-sundial-gems aria-hidden="true">${gemsHtml(lessons, mineIds)}</span>
        <span class="sundial__carrier" aria-hidden="true"><span class="sundial__shadow"></span><span class="sundial__light"></span></span>
        <span class="greeting-emblem__face sundial__face" aria-hidden="true">${logo}</span>
        <span class="sundial__carrier" aria-hidden="true"><span class="sundial__body">${st.span.isDay ? `${img(raysSrc(low), 'rays')}${img(sunSrc(low), 'disc')}` : img(moonSrc(st.phase), 'disc')}</span></span>
        <span class="sundial__words" role="status"></span>
    </button>`;
}

/**
 * A live Home refresh meets the sundial already on screen: it stays (its own clock moves it, and an intro under
 * way plays on); only the logo and the lessons' gems change. False when it must be drawn again.
 */
export function syncDayRing(ring, next) {
    if (['kind', 'sunrise', 'sunset'].some((k) => ring.dataset[k] !== next.dataset[k])) return false;
    ['.greeting-emblem__face', '[data-sundial-gems]'].forEach((part) => {
        const a = ring.querySelector(part); const b = next.querySelector(part);
        if (a && b && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML;
    });
    return true;
}

/** Keeps the sundial on the real time: moves the sun or moon, and draws it again at sunrise and sunset. */
export function startDayRingClock(root = document) {
    if (clock) clearInterval(clock);
    const tick = () => {
        const ring = root.querySelector('[data-day-ring]');
        if (!ring) {
            clearInterval(clock);
            clock = null;
            return;
        }
        if (ring.classList.contains('is-intro')) {
            if (introStartedAt != null && performance.now() - introStartedAt < INTRO_MS + 200) return;
            ring.classList.remove('is-intro');
        }
        const { sunrise, sunset } = getSolarTimes();
        const now = Date.now();
        const st = dialState(now, sunrise, sunset);
        if (st.kind !== ring.dataset.kind || String(sunrise) !== ring.dataset.sunrise || String(sunset) !== ring.dataset.sunset) {
            const holder = document.createElement('div');
            holder.innerHTML = getDayRingEmblemHtml(ring.querySelector('.greeting-emblem__face')?.innerHTML || '', { now, sunrise, sunset, intro: false });
            const fresh = holder.firstElementChild;
            fresh.querySelector('[data-sundial-gems]').innerHTML = ring.querySelector('[data-sundial-gems]')?.innerHTML || '';
            ring.replaceWith(fresh);
            return;
        }
        ring.style.setProperty('--sd-from', `${f(st.from)}deg`);
        ring.style.setProperty('--sd-to', `${f(st.to)}deg`);
        const label = dialLabel(now, sunrise, sunset, st);
        ring.setAttribute('aria-label', label);
        ring.setAttribute('title', label);
    };
    clock = setInterval(tick, 30000);
    // Solar times usually land a moment after first paint; wait for the intro to finish.
    setTimeout(tick, INTRO_MS + 400);
}

/** The press: once round the whole day, and the ribbon with the next thing the sky will do. */
function pressSundial(ring) {
    const words = ring.querySelector('.sundial__words');
    if (!words || ring.classList.contains('is-telling')) return;
    ring.classList.remove('is-intro');
    const now = Date.now();
    const { isDay, end } = currentLightSpan(now, Number(ring.dataset.sunrise), Number(ring.dataset.sunset));
    words.innerHTML = `<b>${isDay ? 'Sunset' : 'Sunrise'} ${formatTime(end)}</b><small>${esc(untilWords(end - now))}</small>`;
    ring.classList.add('is-telling');
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        const to = parseFloat(ring.style.getPropertyValue('--sd-to')) || 0;
        const lap = { duration: 1700, easing: 'cubic-bezier(.5, 0, .15, 1)' };
        ring.querySelectorAll('.sundial__carrier').forEach((hand) => hand.animate([{ transform: `rotate(${to - 360}deg)` }, { transform: `rotate(${to}deg)` }], lap));
        ring.querySelector('.sundial__body')?.animate([{ transform: `rotate(${360 - to}deg)` }, { transform: `rotate(${-to}deg)` }], lap);
    }
    setTimeout(() => ring.classList.remove('is-telling'), WORDS_MS);
}

if (typeof document !== 'undefined') {
    document.addEventListener('click', (event) => {
        const ring = event.target.closest?.('[data-day-ring]');
        if (ring) pressSundial(ring);
    });
}
