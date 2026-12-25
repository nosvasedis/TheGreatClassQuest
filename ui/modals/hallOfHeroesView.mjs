/**
 * Hall of Heroes: the pure parts (no DOM, no state). The hall is the inside of the castle at the end
 * of the diary's trail. Every child has a stained-glass window, and every Hero of the Day crown of
 * this school year lights one pane of it. Opened by ui/modals/hallOfHeroes.js, styled in
 * styles/hall_of_heroes.css; the handbook capture draws the same markup.
 */

import { heroFaceAttr } from '../core/heroFace.mjs';
export const PANES = 10;

/** The order the panes light in: from the foot of the window up both sides to the crown at the top. */
const PANE_ANGLES = [180, 144, 216, 108, 252, 72, 288, 36, 324, 0];
const CX = 100, CY = 146, FACE = 47, PETAL = 72;
const ARCH = 'M16 264V108C16 58 56 26 100 8C144 26 184 58 184 108V264Z';
const RANK_PANES = { 3: 'rising', 5: 'golden', 10: 'mythic' };

/** Glass of each guild (five hues, one after the other); "none" wears the diary's own colours. */
const GLASS = {
    dragon_flame: ['#d42a3f', '#f47a1f', '#f6b92e', '#e5486d', '#17968b'],
    grizzly_might: ['#dd8a17', '#2f9450', '#f4c63f', '#bd5722', '#3c9dcd'],
    owl_wisdom: ['#2458cc', '#1fa6cf', '#f4c03a', '#6d50d6', '#29b9a2'],
    phoenix_rising: ['#cc2f8a', '#8b45d4', '#f8bb35', '#f56f54', '#e763a6'],
    none: ['#14897e', '#3b7fd1', '#f1b938', '#4fae62', '#a2508f'],
};
const glassOf = (guildId) => (Object.hasOwn(GLASS, guildId || '') ? guildId : 'none');

const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const dayText = (date, options = { day: 'numeric', month: 'short' }) => (date ? date.toLocaleDateString('en-GB', options) : '');

/* ─── counting ─────────────────────────────────────────────────────────────── */

/**
 * Every child's crowns of the year, newest first, from the diary's pages.
 * A page finds its hero by id first, then by name. Pages of the whole class, or of a child who has
 * left, belong to nobody here and are only counted in `elsewhere`.
 */
export function tallyCrowns(logs, students, timeOf) {
    const byId = new Map(students.map((s) => [s.id, []]));
    const byName = new Map();
    students.forEach((s) => { const key = String(s.name || '').trim().toLowerCase(); if (key && !byName.has(key)) byName.set(key, s.id); });
    let elsewhere = 0;
    (logs || []).forEach((log) => {
        const id = byId.has(log.heroStudentId) ? log.heroStudentId : byName.get(String(log.hero || '').trim().toLowerCase());
        if (!id) { elsewhere += 1; return; }
        const read = timeOf(log);
        const date = read && !Number.isNaN(read.getTime()) ? read : null;
        byId.get(id).push({ id: log.id || '', date, title: String(log.title || '').trim(), blank: log.pageStatus === 'awaiting' });
    });
    byId.forEach((list) => list.sort((a, b) => b.date - a.date));
    return { byId, elsewhere };
}

/** Most crowns first, then the newest crown, then the name. */
export function sortHallRows(rows) {
    return [...rows].sort((a, b) => b.wins - a.wins || (b.latestDate || 0) - (a.latestDate || 0) || String(a.student.name).localeCompare(String(b.student.name)));
}

/**
 * Who stands in the great windows, with a shared place for equal crowns. Only when the leading places
 * hold three children or fewer: ten children with two crowns each are ten equal windows, not a podium.
 */
export function honourPlaces(rows) {
    const places = new Map();
    const crowned = sortHallRows(rows).filter((r) => r.wins > 0);
    for (let i = 0; i < crowned.length;) {
        const tied = crowned.filter((r) => r.wins === crowned[i].wins);
        if (i + tied.length > 3) break;
        tied.forEach((r) => places.set(r.student.id ?? r.student.name, i + 1));
        i += tied.length;
    }
    return places;
}

/* ─── the glass ────────────────────────────────────────────────────────────── */

const at = (deg, r) => {
    const a = (deg - 90) * Math.PI / 180;
    return `${(CX + Math.cos(a) * r).toFixed(1)} ${(CY + Math.sin(a) * r).toFixed(1)}`;
};
const CROWN = 'M-11 7L-13-6L-6 0L0-10L6 0L13-6L11 7Z';

/** One pane: the long outer piece, a paler petal beside the portrait, and the small crown of a rank. */
function paneShape(i) {
    const mid = PANE_ANGLES[i], a = mid - 18, b = mid + 18;
    return {
        outer: `M${at(a, PETAL)}L${at(a, 270)}L${at(b, 270)}L${at(b, PETAL)}A${PETAL} ${PETAL} 0 0 0 ${at(a, PETAL)}Z`,
        petal: `M${at(a, FACE)}L${at(a, PETAL)}A${PETAL} ${PETAL} 0 0 1 ${at(b, PETAL)}L${at(b, FACE)}A${FACE} ${FACE} 0 0 0 ${at(a, FACE)}Z`,
        // the panes at the sides are narrow: their crown sits in the petal
        mark: `translate(${at(mid, i === 4 ? 59.5 : i === 9 ? 93 : 88)}) scale(${i === 4 ? 0.62 : 0.9})`,
        boss: [0, 1, 7, 8].includes(i) ? at(mid, 89) : '',
    };
}
const SHAPES = PANE_ANGLES.map((_, i) => paneShape(i));

const metal = (id, ...stops) => `<linearGradient id="${id}" x2="1" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const METAL = {
    none: ['#cdbd9b', '#a18c66', '#c4b18c'],
    rising: ['#ffffff', '#93a6bd', '#eef4fa', '#8093ab'],
    golden: ['#fff0b0', '#d99a22', '#ffe28a', '#a86b12'],
    mythic: ['#ffe9a0', '#c0479d', '#7a4be0', '#ffd873'],
};

/** The same picture hangs on every window, so the browser draws it once and only copies it. */
const picture = (defs, inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -8 212 288"><defs><clipPath id="a"><path d="${ARCH}"/></clipPath>${defs}</defs>${inner}</svg>`.replace(/\s*\n\s*/g, ''))}")`;

/** Shared paints for every window on the page: two clear panes of glass, four frames and the hues. */
export function glassDefs() {
    const beam = (id, color) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="170"><stop offset=".26" stop-color="#fff" stop-opacity=".95"/><stop offset=".42" stop-color="${color}" stop-opacity=".72"/><stop offset=".9" stop-color="${color}"/></radialGradient>`;
    return `<svg class="hoh-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
        <clipPath id="hoh-arch"><path d="${ARCH}"/></clipPath>
        ${Object.entries(GLASS).map(([key, hues]) => hues.map((c, i) => beam(`hoh-${key}-${i}`, c)).join('')).join('')}
    </defs></svg><style>.hoh-clear{background-image:${clearGlass(true)}}.hoh-clear--early{background-image:${clearGlass(false)}}${Object.keys(METAL).map((tier) => `.hoh-frame--${tier}{background-image:${framePicture(tier)}}`).join('')}</style>`;
}

const bossAt = (s, fill, line) => (s.boss ? `<circle cx="${s.boss.split(' ')[0]}" cy="${s.boss.split(' ')[1]}" r="8.5" fill="${fill}" fill-opacity=".55" stroke="${line}" stroke-width="2"/>` : '');

function clearGlass(ranks) {
    return picture('<linearGradient id="c" x2="0" y2="1"><stop stop-color="#d3e7f4"/><stop offset=".6" stop-color="#eaf4f8"/><stop offset="1" stop-color="#fbf6e6"/></linearGradient>', `
        <path d="${ARCH}" fill="url(#c)"/>
        <g clip-path="url(#a)" fill="none" stroke="#8fa9b8" stroke-width="2.4">${SHAPES.map((s) => `<path d="${s.outer}"/><path d="${s.petal}" fill="#fff" fill-opacity=".5"/>${bossAt(s, '#fff', '#8fa9b8')}`).join('')}</g>
        ${ranks ? Object.keys(RANK_PANES).map((n) => `<path d="${CROWN}" transform="${SHAPES[n - 1].mark}" fill="#7f9dae" fill-opacity=".6"/>`).join('') : ''}`);
}

/** Over all the glass: a pearl border, a sheen, and the frame in the metal of the rank. */
function framePicture(tier) {
    return picture(metal('m', ...METAL[tier]), `
        <g clip-path="url(#a)"><path d="M-10 190L120 -20H158L-10 252ZM60 280L214 32V62L78 280Z" fill="#fff" fill-opacity=".16"/>
        <g transform="translate(100 140) scale(.868 .9) translate(-100 -140)" fill="none"><path d="${ARCH}" stroke="#5b4a38" stroke-opacity=".6" stroke-width="13"/><path d="${ARCH}" stroke="#fffdf2" stroke-width="9"/><path d="${ARCH}" stroke="#d9a441" stroke-width="9" stroke-dasharray="3 15.4"/></g></g>
        <path d="${ARCH}" fill="none" stroke="#5d4a2c" stroke-width="15" stroke-linejoin="round"/>
        <path d="${ARCH}" fill="none" stroke="url(#m)" stroke-width="11.5" stroke-linejoin="round"/>
        <path d="${ARCH}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linejoin="round"/>
        ${tier === 'none' ? '' : `<path d="M100 -5L111 9L100 23L89 9Z" fill="${{ rising: '#5fa8d8', golden: '#d83a4c', mythic: '#8b45d4' }[tier]}" stroke="#5d4a2c" stroke-width="2.2"/><path d="M100 -1L106 9L100 9Z" fill="#fff" fill-opacity=".6"/>`}`);
}

const litPane = (glass, i, ranks) => {
    const hue = `url(#hoh-${glass}-${i % 5})`;
    return `<path d="${SHAPES[i].outer}" fill="${hue}"/><path d="${SHAPES[i].petal}" fill="${GLASS[glass][(i + 2) % 5]}" fill-opacity=".8"/>${bossAt(SHAPES[i], '#fff3c4', '#4b3a2a')}${ranks && RANK_PANES[i + 1] ? `<path d="${CROWN}" transform="${SHAPES[i].mark}" fill="#fff7d6" stroke="none"/>` : ''}`;
};
const litSvg = (inner, cls = '', style = '') => `<svg class="hoh-glass hoh-lit${cls}" viewBox="0 0 200 272"${style ? ` style="${style}"` : ''} aria-hidden="true" focusable="false"><g clip-path="url(#hoh-arch)" stroke="#4b3a2a" stroke-width="2.6">${inner}</g></svg>`;

/** A whole window. `paneByPane` gives each pane its own layer, so they can light one after the other. */
export function windowHtml(row, { ranks = true, paneByPane = false, newest = false, icon = '' } = {}) {
    const glass = glassOf(row.student.guildId);
    const lit = Math.min(PANES, row.wins);
    const panes = Array.from({ length: lit }, (_, i) => litPane(glass, i, ranks));
    const face = row.student.avatar
        ? `<img src="${esc(row.student.avatar)}" alt="" loading="lazy" decoding="async">`
        : `<span${heroFaceAttr(row.student.id)} class="hoh-face__initial">${esc(String(row.student.name || '?').trim().charAt(0).toUpperCase())}</span>`;
    return `<span class="hoh-window" style="--c1:${GLASS[glass][0]};--c2:${GLASS[glass][2]}">
        ${lit ? '<span class="hoh-spill" aria-hidden="true"></span>' : ''}
        <span class="hoh-clear${ranks ? '' : ' hoh-clear--early'}"></span>
        ${paneByPane ? panes.map((p, i) => litSvg(p, ' hoh-lit--pane', `--p:${i}`)).join('') : (lit ? litSvg(panes.join('')) : '')}
        <span class="hoh-frame hoh-frame--${ranks ? row.tier.key : 'none'}"></span>
        <span class="hoh-face">${face}</span>
        ${newest ? '<i class="fas fa-crown hoh-newest" aria-hidden="true"></i>' : ''}
        ${icon ? `<span class="hoh-class" title="${esc(row.student.heroClass)}">${icon}</span>` : ''}
    </span>`;
}

/* ─── the hall ─────────────────────────────────────────────────────────────── */

const PLACE = ['', 'First', 'Second', 'Third'];

/** The steps of the ladder; `label` and the discount come from the app's own rank table. */
export function rankSteps(tierOf) {
    return [3, 5, 10].map((crowns) => ({ crowns, ...tierOf(crowns) }));
}

function nextText(row, tierOf) {
    if (!row.nextThreshold) return 'The whole window shines';
    const next = tierOf?.(row.nextThreshold)?.label || { 3: 'Rising Legend', 5: 'Golden Legend', 10: 'Mythic Legend' }[row.nextThreshold];
    return `${row.nextThreshold - row.wins} more to <b>${esc(next)}</b>`;
}

function heroWindow(row, i, { place = 0, newest = false, ranks, icons, tierOf }) {
    const crowns = plural(row.wins, 'crown');
    const icon = icons?.[row.student.heroClass]?.icon || '';
    const last = row.latestDate ? dayText(row.latestDate) : '';
    const label = [row.student.name, row.wins ? crowns : 'waiting for the first crown', ranks && row.wins ? row.tier.label : '', newest ? 'newest crown' : ''].filter(Boolean).join(', ');
    return `<button type="button" class="hoh-hero hoh-hero--${ranks ? row.tier.key : 'none'}${place ? ` hoh-hero--great hoh-hero--place${place}` : ''}${row.wins ? '' : ' is-clear'}" data-hoh-hero="${esc(row.student.id ?? row.student.name)}" style="--i:${Math.min(i, 14)}" aria-label="${esc(label)}">
        ${place ? `<span class="hoh-place">${PLACE[place]}</span>` : ''}
        ${windowHtml(row, { ranks, newest, icon })}
        <span class="hoh-sill" aria-hidden="true"></span>
        <span class="hoh-name">${esc(row.student.name)}</span>
        ${row.wins ? `<span class="hoh-crowns"><i class="fas fa-crown" aria-hidden="true"></i>${crowns}</span>` : ''}
        ${ranks && row.wins && row.tier.key !== 'none' ? `<span class="hoh-rank">${esc(row.tier.label)}</span>` : ''}
        ${ranks && place && row.tier.extraDiscount ? `<span class="hoh-next">${row.tier.extraDiscount}% off in the Market</span>` : ''}
        ${ranks && row.wins ? `<span class="hoh-next">${nextText(row, tierOf)}</span>` : ''}
        ${last ? `<span class="hoh-last">Last crowned ${last}</span>` : ''}
    </button>`;
}

/**
 * The hall itself.
 * @param {Array} legendRows  {student, wins, tier, nextThreshold, latestDate, crowns?}
 * @param {number} crownCount every crown of the year, the whole class's included
 * @param {{early?:boolean, elsewhere?:number, icons?:object, tierOf?:Function}} options
 *        `early` (Pre-Junior): one wall in ABC order, no places and no ranks.
 */
export function buildHallOfHeroesHtml(legendRows, crownCount, { early = false, elsewhere = 0, icons = null, tierOf = null } = {}) {
    const key = (row) => row.student.id ?? row.student.name;
    const crowned = sortHallRows(legendRows.filter((r) => r.wins > 0));
    const waiting = legendRows.filter((r) => !r.wins).sort((a, b) => String(a.student.name).localeCompare(String(b.student.name)));
    const newest = crowned.reduce((best, r) => (r.latestDate && (!best || r.latestDate > best.latestDate) ? r : best), null);
    const places = early ? new Map() : honourPlaces(legendRows);
    const great = crowned.filter((r) => places.has(key(r)));
    const wall = early ? [...legendRows].sort((a, b) => String(a.student.name).localeCompare(String(b.student.name))) : crowned.filter((r) => !places.has(key(r)));
    const sole = great.filter((r) => places.get(key(r)) === 1).length === 1; // equal crowns, equal windows
    let i = 0;
    const draw = (row) => heroWindow(row, i++, { place: places.get(key(row)) || 0, newest: row === newest, ranks: !early, icons, tierOf });
    const top = crowned[0]?.wins || 0;
    const sharing = crowned.filter((r) => r.wins === top).length;
    const equal = !early && !great.length && sharing > 1 && sharing === crowned.length
        ? `<p class="hoh-equal">${sharing} heroes, ${plural(top, 'crown')} each: they shine side by side.</p>` : '';

    return `<div class="hoh-hall${early ? ' hoh-hall--early' : ''}">
        ${glassDefs()}
        <div class="hoh-facts">
            <span class="hoh-fact"><b>${crownCount}</b> ${crownCount === 1 ? 'crown' : 'crowns'} given</span>
            <span class="hoh-fact"><b>${crowned.length}</b> ${crowned.length === 1 ? 'hero' : 'heroes'} crowned</span>
            <span class="hoh-fact"><b>${waiting.length}</b> still waiting</span>
            ${newest ? `<button type="button" class="hoh-fact hoh-fact--newest" data-hoh-hero="${esc(key(newest))}"><i class="fas fa-crown" aria-hidden="true"></i><span>Newest crown: <b>${esc(newest.student.name)}</b>, ${dayText(newest.latestDate)}</span></button>` : ''}
        </div>
        ${crowned.length ? '' : `<div class="hoh-first"><p class="hoh-first__title">Every window is ready for its first colour</p><p>Press <b>Crown Today's Hero</b> in the diary. That child's window lights up here.</p></div>`}
        ${great.length ? `<section class="hoh-great hoh-great--${great.length}${sole ? ' hoh-great--sole' : ''}" aria-label="The great windows">${great.map(draw).join('')}</section>` : ''}
        ${equal}
        ${wall.length ? `<section class="hoh-wall" aria-label="${early ? 'Our windows' : 'More windows'}">${wall.map(draw).join('')}</section>` : ''}
        ${!early && waiting.length ? `${crowned.length ? '<h3 class="hoh-title"><span>Waiting for their first crown</span></h3>' : ''}<section class="hoh-wall hoh-wall--clear" aria-label="Waiting for their first crown">${waiting.map(draw).join('')}</section>` : ''}
        ${legendRows.length ? '' : '<div class="hoh-first"><p class="hoh-first__title">This class has no heroes yet</p><p>Add students to the class and each one gets a window.</p></div>'}
        <footer class="hoh-key">
            <p class="hoh-key__rule">Every crown lights one pane of your window.</p>
            <ul>${[[3, 'Rising Legend', 5], [5, 'Golden Legend', 10], [10, 'Mythic Legend', 15]].map(([n, fallback, off]) => {
                const tier = tierOf?.(n);
                return `<li class="hoh-key__step hoh-key__step--${RANK_PANES[n]}"><i class="fas fa-crown" aria-hidden="true"></i>${n} crowns${early ? '' : ` · ${esc(tier?.label || fallback)}`} · ${tier?.extraDiscount ?? off}% off in the Market</li>`;
            }).join('')}</ul>
            ${elsewhere ? `<p class="hoh-key__more">${plural(elsewhere, 'crown')} went to the whole class or to a hero who has moved on.</p>` : ''}
        </footer>
    </div>`;
}

/* ─── one hero, up close ───────────────────────────────────────────────────── */

/** The open book beside a big window: the way to the next rank and every crowned day of the year. */
export function heroNearHtml(row, { early = false, icons = null, tierOf = null, canOpenPages = true, many = true } = {}) {
    const steps = tierOf ? rankSteps(tierOf) : [];
    const name = esc(row.student.name);
    const first = esc(String(row.student.name || '').trim().split(/\s+/)[0]);
    const days = (row.crowns || []).filter((c) => c.date).map((c) => {
        const inner = `<span class="hoh-day__date"><b>${c.date.getDate()}</b>${dayText(c.date, { month: 'short' })}</span><span class="hoh-day__title">${c.blank ? 'A page waiting for its story' : esc(c.title || 'Daily Chronicle')}<small>${dayText(c.date, { weekday: 'long' })}</small></span>`;
        return `<li>${canOpenPages && c.id ? `<button type="button" class="hoh-day" data-hoh-page="${esc(c.id)}" data-month="${String(c.date.getMonth() + 1).padStart(2, '0')}-${c.date.getFullYear()}">${inner}<span class="hoh-day__go">Open page<i class="fas fa-chevron-right" aria-hidden="true"></i></span></button>` : `<span class="hoh-day">${inner}</span>`}</li>`;
    }).join('');
    const ladder = early || !steps.length ? '' : `
        <ol class="hoh-ladder" aria-label="Legend ranks">${steps.map((s) => `<li class="hoh-ladder__step hoh-ladder__step--${s.key}${row.wins >= s.crowns ? ' is-reached' : ''}"><i class="fas fa-crown" aria-hidden="true"></i><b>${esc(s.label)}</b><span>${s.crowns} crowns</span> <span>${s.extraDiscount}% off</span></li>`).join('')}</ol>`;
    return `
        <div class="hoh-near__stage">${windowHtml(row, { ranks: !early, paneByPane: true, icon: icons?.[row.student.heroClass]?.icon || '' })}<span class="hoh-sill" aria-hidden="true"></span></div>
        <div class="hoh-near__book">
            <h3 class="hoh-near__name" id="hoh-near-name">${name}</h3>
            <p class="hoh-near__sum"><i class="fas fa-crown" aria-hidden="true"></i>${row.wins ? `${plural(row.wins, 'crown')} this year` : 'The first crown is still to come'}${early ? '' : ` · ${esc(row.tier.label)}`}</p>
            ${!early && row.wins ? `<p class="hoh-near__next">${nextText(row, tierOf)}</p>` : ''}
            ${ladder}
            ${row.wins ? `<h4 class="hoh-near__head">${first}'s crowned days</h4>${days ? `<ul class="hoh-days">${days}</ul>` : ''}`
            : `<p class="hoh-near__wait">The crown goes round the class, so everyone gets a turn. When it reaches ${first}, the first pane of this window lights up.</p>`}
        </div>
        <button type="button" class="hoh-near__back" data-hoh-back><i class="fas fa-arrow-left" aria-hidden="true"></i><span>Back to the hall</span></button>
        ${many ? '<button type="button" class="hoh-near__step hoh-near__step--prev" data-hoh-step="-1" aria-label="The hero before"><i class="fas fa-chevron-left" aria-hidden="true"></i></button><button type="button" class="hoh-near__step hoh-near__step--next" data-hoh-step="1" aria-label="The next hero"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>' : ''}`;
}
