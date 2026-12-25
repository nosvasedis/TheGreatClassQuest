// ui/classSkyView.mjs
// Pure markup of the Class Sky (the header's class picker). No state, no DOM: ui/classSky.js
// gathers the model and moves the sheet, styles/class_sky.css paints it.
//
// Hooks the controller relies on: [data-cs-id] = a class to pick ("" = General view),
// [data-cs-follow] = the schedule switch, .csky-find__input, .csky-tiles, .csky-medal, .csky-none.
import { escapeHtml } from '../utils/html.mjs';
import { clockLabel } from '../features/classSkyCore.mjs';
import { classLogoHtml } from './classLogoRender.js';
import { HEADER_ICON_GENERAL } from './headerIcons.mjs';

const STAR = '<svg class="csky-star" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 0 12.4 7.6 20 10 12.4 12.4 10 20 7.6 12.4 0 10 7.6 7.6Z"/></svg>';
const RING = 2 * Math.PI * 46;

/** The cloth's lower hem: swags on a gold cord with a star at each pin, like the header's own.
 *  The cloth itself is masked with the same curve in styles/class_sky.css (four swags). */
export function hemHtml(swags = 4) {
    const w = 1000 / swags;
    const all = Array.from({ length: swags }, (_, i) => i);
    const cord = `M0 5${all.map((i) => `Q${(i + 0.5) * w} 27 ${(i + 1) * w} 5`).join('')}`;
    const under = `${all.reverse().map((i) => `Q${(i + 0.5) * w} 37 ${i * w} 5`).join('')}Z`;
    const pins = Array.from({ length: swags + 1 }, (_, i) => `<i class="csky-hem__pin" style="left:${(i / swags) * 100}%"></i>`).join('');
    return `<i class="csky-hem__cloth"></i><svg viewBox="0 0 1000 24" preserveAspectRatio="none" focusable="false">
            <path class="csky-hem__lining" d="${cord}${under}"/>
            <path class="csky-hem__cord" d="${cord}" vector-effect="non-scaling-stroke"/>
        </svg>${pins}`;
}

/** The parts that never change while the sheet is open: they are written once. */
export function shellHtml() {
    return `
        <div class="csky-shade" aria-hidden="true"></div>
        <div class="csky-tail" aria-hidden="true"></div>
        <div class="csky-window"><div class="csky-pane">
            <div class="csky-sheet">
                <div class="csky-air" aria-hidden="true">
                    <span class="csky-air__glow"></span>
                    <span class="csky-air__stars">${'<i></i>'.repeat(9)}</span>
                    <span class="csky-cloud csky-cloud--a"><sky-cloud name="cumulus-0" far="0.25"></sky-cloud></span>
                    <span class="csky-cloud csky-cloud--b"><sky-cloud name="puff-1" far="0.5"></sky-cloud></span>
                    <span class="csky-air__bank"><sky-cloud name="long-0" far="1"></sky-cloud><sky-cloud name="long-2" far="0.75" flipped></sky-cloud></span>
                </div>
                <div class="csky-content"></div>
            </div>
        </div></div>
        <div class="csky-hem" aria-hidden="true">${hemHtml()}</div>
        <div class="csky-cloth" aria-hidden="true"><div class="csky-cloth__strip"><span class="csky-cloth__sky"></span></div></div>`;
}

function medalHtml({ id, logo, theme, live, progress }) {
    const ring = live
        ? `<svg class="csky-medal__time" viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="46"/><circle class="is-done" cx="50" cy="50" r="46" stroke-dasharray="${(RING * progress).toFixed(1)} ${RING.toFixed(1)}"/></svg>`
        : '';
    const emblem = id ? classLogoHtml(logo) : HEADER_ICON_GENERAL;
    return `<span class="csky-medal ${theme}" aria-hidden="true">
            <i class="csky-medal__string"></i>
            <span class="csky-medal__face">${ring}<span class="csky-medal__logo">${emblem}</span></span>
        </span>`;
}

function stageHtml(now, follow) {
    const eyebrow = follow
        ? '<i class="fas fa-clock"></i>Following the schedule'
        : `<i class="fas fa-map-pin"></i>${now.id ? 'Now leading' : 'Whole school'}`;
    const live = now.live ? `<span class="csky-stage__live"><i></i>${escapeHtml(now.live)}</span>` : '';
    return `<div class="csky-stage">
            ${medalHtml(now)}
            <span class="csky-stage__words">
                <span class="csky-stage__eyebrow">${eyebrow}</span>
                <span class="csky-stage__name">${escapeHtml(now.name)}</span>
                <span class="csky-stage__meta">${escapeHtml(now.meta)}${live}</span>
            </span>
        </div>`;
}

function beadHtml(b, currentId) {
    const word = b.status === 'live' ? 'Now' : clockLabel(b.start);
    const said = b.status === 'live' ? 'in session now' : b.status === 'done' ? `finished, it started at ${word}` : `at ${word}`;
    return `<button type="button" class="csky-bead is-${b.status}${b.id === currentId ? ' is-current' : ''} ${b.theme}" style="left:${b.x.toFixed(2)}%"
            data-cs-id="${escapeHtml(b.id)}" data-morph-key="bead-${escapeHtml(b.id)}" title="${escapeHtml(b.name)}" aria-label="${escapeHtml(`${b.name}, ${said}`)}">
            <span class="csky-bead__gem">${classLogoHtml(b.logo)}${b.status === 'done' ? '<i class="fas fa-check"></i>' : ''}</span>
            <span class="csky-bead__time">${word}</span>
        </button>`;
}

function dayHtml({ follow, hint, road, currentId }) {
    const cord = road.beads.length ? `
            <div class="csky-road" role="group" aria-label="Today’s lessons">
                <span class="csky-road__cord" aria-hidden="true"></span>
                <span class="csky-road__sun" style="left:${road.sun.toFixed(2)}%" aria-hidden="true"></span>
                ${road.beads.map((b) => beadHtml(b, currentId)).join('')}
            </div>` : '';
    return `<div class="csky-day${follow ? ' is-on' : ''}" data-morph-key="day">
            <button type="button" class="csky-follow" data-cs-follow role="switch" aria-checked="${follow}">
                <span class="csky-follow__words">
                    <span class="csky-follow__title">Follow today’s schedule</span>
                    <span class="csky-follow__hint">${hint}</span>
                </span>
                <span class="csky-switch" aria-hidden="true"><i class="csky-switch__sun"></i></span>
            </button>${cord}
        </div>`;
}

function tagHtml(tag) {
    if (!tag) return '';
    const mark = { live: '<i class="csky-tag__dot"></i>', done: '<i class="fas fa-check"></i>', next: '<i class="far fa-calendar"></i>' }[tag.kind] || '<i class="far fa-clock"></i>';
    return `<span class="csky-tag csky-tag--${tag.kind}">${mark}${escapeHtml(tag.text)}</span>`;
}

/** One class, as a chunky little plaque in its league's colour. */
export function tileHtml(c, i, current) {
    return `<button type="button" class="csky-tile ${c.theme}${current ? ' is-current' : ''}${c.tag?.kind === 'live' ? ' is-live' : ''}" role="option" aria-selected="${current}"
            data-cs-id="${escapeHtml(c.id)}" data-cs-find="${escapeHtml(c.find)}" data-morph-key="tile-${escapeHtml(c.id)}" title="${escapeHtml(c.name)}" style="--i:${Math.min(i, 12)}">
            <span class="csky-tile__gem" aria-hidden="true">${c.id ? classLogoHtml(c.logo) : HEADER_ICON_GENERAL}</span>
            <span class="csky-tile__words">
                <span class="csky-tile__name">${escapeHtml(c.name)}</span>
                <span class="csky-tile__meta"><i class="fas ${escapeHtml(c.icon)}" aria-hidden="true"></i>${escapeHtml(c.meta)}</span>
                ${tagHtml(c.tag)}
            </span>
            ${current ? `<span class="csky-tile__seal" aria-hidden="true">${STAR}</span>` : ''}
        </button>`;
}

/**
 * @param {{
 *   now: { id:string, name:string, logo:string, theme:string, meta:string, live:string, progress:number },
 *   follow: boolean, hint: string (safe HTML), road: { beads:object[], sun:number|null },
 *   tiles: object[], currentId: string, search: boolean, query: string, hasClasses: boolean
 * }} m
 */
export function contentHtml(m) {
    const find = m.search ? `
        <label class="csky-find" data-morph-key="find">
            <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
            <input type="text" class="csky-find__input" placeholder="Find a class" autocomplete="off" spellcheck="false" aria-label="Find a class" value="${escapeHtml(m.query)}">
        </label>` : '';
    return `${stageHtml(m.now, m.follow)}
        ${dayHtml(m)}${find}
        <div class="csky-tiles custom-scrollbar" role="listbox" aria-label="Classes">
            ${m.tiles.map((c, i) => tileHtml(c, i, c.id === m.currentId)).join('')}
            <p class="csky-none"${m.hasClasses ? ' hidden' : ''}>${m.hasClasses ? 'No class by that name' : 'No classes yet. Create your first one in Settings.'}</p>
        </div>`;
}
