// Teacher Boon, the window's markup: the last night of the month. The teacher has watched the class
// from the hill all month and two stars are still in the sky. The chosen hero stands on the hill, the
// reason is drawn above as a constellation, and the two stars come down when the boon is given.
// Pure strings, no app state (tests/teacher-boon-view.test.mjs).
// Controller: ui/modals/teacherBoon.js. Styles: styles/boons.css (.tb-*).

import { heroFaceAttr } from '../core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';

const STAR = '<i class="fas fa-star" aria-hidden="true"></i>';

/**
 * One star picture per reason, on a 100 x 100 sky. `p` = the stars, `l` = the lines between them
 * (by star number), `f` = the shapes that glow faintly, `big` = the brightest star.
 */
export const CONSTELLATIONS = Object.freeze({
    leadership: { tone: '#ffd166', p: [[12, 32], [32, 54], [50, 20], [68, 54], [88, 32], [79, 78], [21, 78]], l: [[0, 1, 2, 3, 4, 5, 6, 0]], f: [[0, 1, 2, 3, 4, 5, 6]], big: 2 },
    perseverance: { tone: '#ff9f5a', p: [[54, 8], [60, 30], [78, 50], [76, 74], [50, 91], [24, 74], [22, 52], [36, 38], [50, 62]], l: [[0, 1, 2, 3, 4, 5, 6, 7, 0]], f: [[0, 1, 2, 3, 4, 5, 6, 7]], big: 8 },
    kindness: { tone: '#ff8fab', p: [[50, 88], [20, 60], [12, 36], [28, 18], [50, 32], [72, 18], [88, 36], [80, 60]], l: [[0, 1, 2, 3, 4, 5, 6, 7, 0]], f: [[0, 1, 2, 3, 4, 5, 6, 7]], big: 4 },
    bravery: { tone: '#7cc8ff', p: [[50, 10], [83, 22], [80, 56], [50, 91], [20, 56], [17, 22], [50, 46]], l: [[0, 1, 2, 3, 4, 5, 0]], f: [[0, 1, 2, 3, 4, 5]], big: 6 },
    helping_others: { tone: '#6ee7b7', p: [[8, 50], [24, 78], [50, 90], [76, 78], [92, 50], [70, 58], [50, 68], [30, 58], [50, 30]], l: [[0, 1, 2, 3, 4, 5, 6, 7, 0]], f: [[0, 1, 2, 3, 4, 5, 6, 7]], big: 8 },
    remarkable_growth: { tone: '#c4a7ff', p: [[50, 93], [50, 64], [26, 62], [10, 38], [38, 40], [50, 46], [62, 20], [90, 8], [82, 36]], l: [[0, 1, 5], [1, 2, 3, 4, 1], [5, 6, 7, 8, 5]], f: [[1, 2, 3, 4], [5, 6, 7, 8]], big: 7 },
    custom: { tone: '#fde9b8', p: [[14, 92], [34, 66], [30, 42], [52, 18], [86, 8], [80, 40], [58, 62]], l: [[0, 1, 2, 3, 4, 5, 6, 1], [1, 4]], f: [[1, 2, 3, 4, 5, 6]], big: 4 }
});

const spark = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** The star picture of a reason. `small` = the badge on a tile: thicker lines, plain dots. */
export function constellationSvg(key, { small = false } = {}) {
    const { p, l, f, big, tone } = CONSTELLATIONS[key] || CONSTELLATIONS.custom;
    const path = (ids) => ids.map((id, i) => `${i ? 'L' : 'M'}${p[id].join(' ')}`).join('');
    const stars = p.map(([x, y], i) => {
        const bright = i === big;
        if (small) return `<circle cx="${x}" cy="${y}" r="${bright ? 8.5 : 5}"/>`;
        return `<g class="tb-sign__star" style="--n:${i}"><circle cx="${x}" cy="${y}" r="${bright ? 6.5 : 3.8}" fill="${tone}" opacity=".32"/><path d="${spark(x, y, bright ? 10 : 5.4)}"/><circle cx="${x}" cy="${y}" r="${bright ? 2.6 : 1.7}"/></g>`;
    }).join('');
    return `<svg viewBox="-4 -4 108 108" aria-hidden="true" focusable="false">
        <g class="tb-sign__glow" fill="${tone}" opacity="${small ? 0.42 : 0.2}">${f.map((ids) => `<path d="${path(ids)}Z"/>`).join('')}</g>
        <g class="tb-sign__lines" fill="none" stroke="${tone}" stroke-width="${small ? 4 : 1.1}" stroke-linejoin="round" stroke-linecap="round">${l.map((ids) => `<path d="${path(ids)}"/>`).join('')}</g>
        <g fill="#fffdf2">${stars}</g></svg>`;
}

// ---------------------------------------------------------------- the stage

/** A gold star cut like a jewel: every point has a lit side and a shaded side. */
export function boonStarSvg() {
    const at = (r, i) => [50 + r * Math.sin((i * Math.PI) / 5), 53 - r * Math.cos((i * Math.PI) / 5)].map((v) => v.toFixed(1)).join(' ');
    const outline = Array.from({ length: 10 }, (_, i) => at(i % 2 ? 21 : 43, i)).join('L');
    const lit = ['#fff6c9', '#ffc93f', '#ffdc6b', '#e39a16', '#ffc63a', '#cf8110', '#f4b02a', '#dd9414', '#fff0b0', '#ffd75e'];
    const facets = lit.map((fill, i) => `<path d="M50 53L${at(i % 2 ? 21 : 43, i)}L${at(i % 2 ? 43 : 21, i + 1)}Z" fill="${fill}" stroke="${fill}" stroke-width=".5"/>`).join('');
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="M${outline}Z" fill="#c97a0c" stroke="#d98d14" stroke-width="7" stroke-linejoin="round"/><path d="M${outline}Z" fill="#ffd552" stroke="#ffd552" stroke-width="3.6" stroke-linejoin="round"/>${facets}<path d="${spark(38, 36, 8)}" fill="#fff"/></svg>`;
}

/** Small stars, the same every time, so the sky never jumps. */
export function heavensSvg() {
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dots = Array.from({ length: 70 }, () => {
        const y = next() ** 1.4 * 400;
        return `<circle cx="${(next() * 440).toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.5 + next() * 1.1).toFixed(1)}" opacity="${(0.9 - y / 560).toFixed(2)}"/>`;
    }).join('');
    return `<svg class="tb-heavens" viewBox="0 0 440 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><g fill="#fff8e1">${dots}</g></svg>`;
}

/** The hill where the hero stands, with the teacher's telescope and a lantern. */
export function hillSvg() {
    const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2.500 0h5v9h-5z" fill="#3a2a4d"/><path d="M0-44L15-14H-15ZM0-30L19 2H-19Z" fill="#23495a"/><path d="M0-44L15-14H3ZM0-30L19 2H4Z" fill="#3b7272"/></g>`;
    const bloom = (x, y, c) => `<circle cx="${x}" cy="${y}" r="2.600" fill="${c}"/><circle cx="${x - 0.7}" cy="${y - 0.8}" r="1" fill="#fff" opacity=".7"/>`;
    return `<svg class="tb-hill" viewBox="0 0 440 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="tb-far" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7d6bb8"/><stop offset="1" stop-color="#e79aa8"/></linearGradient>
            <linearGradient id="tb-mid" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5a5a9e"/><stop offset="1" stop-color="#8f7bb0"/></linearGradient>
            <linearGradient id="tb-near" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5fa58a"/><stop offset=".35" stop-color="#37786f"/><stop offset="1" stop-color="#1f4a55"/></linearGradient>
            <linearGradient id="tb-side" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#47867f"/><stop offset="1" stop-color="#28566a"/></linearGradient>
            <linearGradient id="tb-stone" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#8d86b4"/><stop offset=".45" stop-color="#d9d0e6"/><stop offset="1" stop-color="#77709f"/></linearGradient>
            <linearGradient id="tb-brass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe9a3"/><stop offset=".45" stop-color="#e0a63a"/><stop offset="1" stop-color="#8f5a17"/></linearGradient>
            <radialGradient id="tb-lamp"><stop stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient>
            <radialGradient id="tb-pool"><stop stop-color="#fff3c4" stop-opacity=".6"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
        </defs>
        <path d="M0 122L46 78 82 106 134 48 176 92 214 66 262 108 318 40 366 92 402 70 440 100V240H0Z" fill="url(#tb-far)"/>
        <path d="M134 48L176 92 160 100 146 78ZM318 40L366 92 346 100 330 72ZM46 78L82 106 66 112Z" fill="#ffc9bd" opacity=".55"/>
        <path d="M0 158Q60 116 130 146T270 140 360 128 440 150V260H0Z" fill="url(#tb-mid)"/>
        <ellipse cx="220" cy="176" rx="270" ry="20" fill="#ffd9c9" opacity=".32"/>
        <path d="M0 196Q70 158 150 190L190 330H0ZM440 188Q372 156 296 188L250 330H440Z" fill="url(#tb-side)"/>
        ${pine(24, 184, 0.95)}${pine(48, 178, 0.7)}${pine(414, 176, 1)}${pine(390, 172, 0.68)}
        <path d="M0 262Q100 190 220 190T440 262V330H0Z" fill="url(#tb-near)"/>
        <path d="M14 254Q110 194 220 194T426 254" fill="none" stroke="#b7e3b4" stroke-width="2.500" opacity=".6"/>
        <g class="tb-hill__set"><ellipse cx="220" cy="224" rx="118" ry="28" fill="url(#tb-pool)"/>
        <path d="M138 218v13q0 17 82 17t82-17v-13Z" fill="url(#tb-stone)"/><path d="M138 226q0 17 82 17t82-17v5q0 17-82 17t-82-17Z" fill="#4f4a78" opacity=".4"/>
        <ellipse cx="220" cy="218" rx="82" ry="16" fill="#ece5f3"/><ellipse cx="220" cy="218" rx="67" ry="12" fill="none" stroke="#b9afd2" stroke-width="1.600"/>
        <g><ellipse cx="78" cy="252" rx="32" ry="5" fill="#143440" opacity=".4"/>
            <path d="M76 200L58 252M76 200L96 252M76 200L78 254" stroke="#5d3b26" stroke-width="4.500" stroke-linecap="round"/><path d="M75 200L57 251M95 251L76 201" stroke="#b67f4d" stroke-width="1.600" stroke-linecap="round"/>
            <g transform="rotate(-52 76 196)"><path d="M46 191h22v11H46z" fill="url(#tb-brass)"/><path d="M42 189h6v15h-6z" fill="#6b4218"/><path d="M66 188h36v17H66z" fill="#33508f"/><path d="M66 188h36v6H66z" fill="#7fa4e6"/><path d="M100 185h20v23h-20z" fill="url(#tb-brass)"/><path d="M117 183h6v27h-6z" fill="url(#tb-brass)"/><path d="M64 186h5v21h-5z" fill="url(#tb-brass)"/></g>
            <circle cx="76" cy="199" r="5" fill="url(#tb-brass)"/></g></g>
        <g><circle cx="364" cy="214" r="42" fill="url(#tb-lamp)"/><path d="M362 226h4v30h-4z" fill="#6b4a35"/><path d="M355 204h18v22h-18z" fill="#ffe7a0"/><path d="M360 210h8v14h-8z" fill="#fff8dc"/><path d="M352 204l12-10 12 10zM353 225h22v4h-22z" fill="url(#tb-brass)"/><path d="M355 204v22M373 204v22" stroke="#9a651d" stroke-width="1.600"/></g>
        ${bloom(118, 262, '#ffb3c7')}${bloom(130, 270, '#ffe08a')}${bloom(330, 266, '#ffb3c7')}${bloom(312, 274, '#cdbbff')}${bloom(390, 278, '#ffe08a')}${bloom(38, 278, '#cdbbff')}
    </svg>`;
}

const faceHtml = (person, cls) => (person.avatar
    ? `<img src="${esc(person.avatar)}" alt="" class="${cls}" decoding="async">`
    : `<span${heroFaceAttr(person.id)} class="${cls} ${cls}--initial" aria-hidden="true">${esc(String(person.name || '?').trim().charAt(0).toUpperCase())}</span>`);

/** The hero on the hill. `stars` = their month so far, null while the month is sealed. */
export function heroSlotHtml(hero, { name = '', stars = null, given = false } = {}) {
    if (!hero) {
        return given
            ? `<span class="tb-medal tb-medal--empty" aria-hidden="true">${STAR}</span><span class="tb-plate"><span class="tb-plate__name">Boon given</span></span>`
            : '<span class="tb-medal tb-medal--empty" aria-hidden="true"><i class="fas fa-question"></i></span><span class="tb-plate"><span class="tb-plate__name">Who shone?</span></span>';
    }
    const line = given
        ? `<span class="tb-plate__line">${STAR}<b>+2</b> from you</span>`
        : stars === null
            ? '<span class="tb-plate__line"><i class="fas fa-lock" aria-hidden="true"></i>Month sealed</span>'
            : `<span class="tb-plate__line">${STAR}<b>${esc(stars)}</b> this month <em>+2</em></span>`;
    return `<span class="tb-medal">${faceHtml(hero, 'tb-medal__face')}</span><span class="tb-plate"><span class="tb-plate__name">${esc(name || hero.name)}</span>${line}</span>`;
}

/** What the sky says: the star picture, its name, and the teacher's own words. */
export function skyHtml({ presetKey = '', label = '', words = '' } = {}) {
    if (!presetKey && !words) return '';
    return `<div class="tb-sign" style="--tone:${(CONSTELLATIONS[presetKey] || CONSTELLATIONS.custom).tone}">${constellationSvg(presetKey || 'custom')}</div>
        ${label ? `<p class="tb-sky__word">${esc(label)}</p>` : ''}${words ? `<p class="tb-sky__quote">“${esc(words)}”</p>` : ''}`;
}

// ---------------------------------------------------------------- the page

const PLACE_WORDS = { 1: '1st', 2: '2nd', 3: '3rd' };

/** One medal per place 1-3 with stars; a tie shares the number, as on the podium. */
function placeHtml(hero, heroes) {
    if (!(hero.stars > 0) || !(hero.rank <= 3)) return '';
    const tied = heroes.filter((other) => other.rank === hero.rank).length > 1;
    const says = `${tied ? 'Tied for ' : ''}${PLACE_WORDS[hero.rank]} place`;
    return `<span class="tb-hero__place tb-hero__place--${hero.rank}" title="${says}">${hero.rank}</span>`;
}

/**
 * The class. Each hero: { id, name, avatar, stars, rank, honour?: { kind: 'prodigy'|'rising', label, title } }.
 * While the month is sealed neither stars nor places are drawn.
 */
export function heroesHtml(heroes, { selectedId = '', names = new Map(), sealed = false, format = String } = {}) {
    if (!heroes.length) return '<p class="tb-empty">Add students to this class to give a Teacher Boon.</p>';
    return heroes.map((hero) => {
        const on = hero.id === selectedId;
        const name = names.get(hero.id) || hero.name;
        const { honour } = hero;
        const says = [hero.name, sealed ? '' : `${format(hero.stars)} ${hero.stars === 1 ? 'star' : 'stars'} this month`, honour?.title].filter(Boolean).join(', ');
        return `<button type="button" role="radio" class="tb-hero${on ? ' is-selected' : ''}" data-teacher-boon-student="${esc(hero.id)}" aria-checked="${on}" aria-label="${esc(says)}" title="${esc(hero.name)}" tabindex="-1">
            ${sealed ? '' : placeHtml(hero, heroes)}${faceHtml(hero, 'tb-hero__face')}
            <span class="tb-hero__name${name.length > 9 ? ' is-long' : ''}">${esc(name)}</span>
            ${sealed ? '' : `<span class="tb-hero__stars">${STAR}${esc(format(hero.stars))}</span>`}
            ${honour ? `<span class="tb-honour tb-honour--${honour.kind}" title="${esc(honour.title)}"><i class="fas ${honour.kind === 'rising' ? 'fa-meteor' : 'fa-crown'}" aria-hidden="true"></i>${esc(honour.label)}</span>` : ''}
        </button>`;
    }).join('');
}

export function reasonsHtml(presets, selectedKey = '') {
    return presets.map(({ key, label }) => {
        const on = key === selectedKey;
        return `<button type="button" role="radio" class="tb-reason${on ? ' is-selected' : ''}" data-teacher-boon-preset="${esc(key)}" aria-checked="${on}" tabindex="-1">
            <span class="tb-reason__sky">${constellationSvg(key, { small: true })}</span><span>${esc(label)}</span></button>`;
    }).join('');
}

/** The whole gift in one sentence, and what the button says. */
export function boonLine({ name = '', label = '', words = '' }) {
    const why = Boolean(label || words);
    if (!name && !why) return { sentence: 'Two stars are waiting for one hero.', button: 'Choose a hero' };
    if (!name) return { sentence: 'The sky is ready. Who is it for?', button: 'Choose a hero' };
    if (!why) return { sentence: `What did ${name} do to shine?`, button: 'Choose what for' };
    return {
        sentence: `${name} gets 2 stars${label ? ` for ${label}` : ''}. That is this month’s boon.`,
        button: `Give ${name} the stars`
    };
}

/** The page after the boon is given: a letter to read aloud. */
export function letterHtml({ heroName = '', month = '', label = '', words = '', teacher = '', givenOn = '', opensOn = '' }) {
    const by = [teacher && `by ${teacher}`, givenOn && `on ${givenOn}`].filter(Boolean).join(' ');
    return `<article class="tb-letter">
        <p class="tb-letter__month">${esc(month)}’s Teacher Boon</p>
        <h3 class="tb-letter__name">${esc(heroName || 'A hero who has left the class')}</h3>
        <p class="tb-letter__stars">${STAR}${STAR}<span>2 stars${label ? ` for ${esc(label)}` : ''}</span></p>
        ${words ? `<p class="tb-letter__words">“${esc(words)}”</p>` : ''}
        ${by ? `<p class="tb-letter__by">Given ${esc(by)}</p>` : ''}
        <span class="tb-letter__seal" aria-hidden="true">${STAR}</span>
    </article>
    <ul class="tb-next"><li><i class="fas fa-ribbon" aria-hidden="true"></i>It will show as a ribbon in the Ceremony of the Month.</li>
        ${opensOn ? `<li><i class="fas fa-moon" aria-hidden="true"></i>The next boon opens on ${esc(opensOn)}.</li>` : ''}</ul>`;
}
