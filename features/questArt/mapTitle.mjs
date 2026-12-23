/**
 * The map's title: a carved plaque hung on the scroll's top edge with the name of
 * this month's stretch of the road (questWorld/monthLook.mjs), a sprig of the
 * season at each end. Fredoka letters on inline SVG. Pure.
 */

import { MONTH_LOOKS, lookOf, monthLookFor } from '../questWorld/monthLook.mjs';

const INK = '#4b2508';
const dot = (x, y, r, fill, stroke = INK, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const leaf = (turn, fill, k = 1, x = 0, y = 0) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" d="M0 0C-13-9-12-29 0-40C12-29 13-9 0 0ZM0-4V-29" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
const petals = (n, fill, r = 9, d = 11) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return dot((Math.sin(a) * d).toFixed(1), (-Math.cos(a) * d).toFixed(1), r, fill); }).join('');

/** One small ornament per month's sprig, drawn round (0, 0) about 50 units wide. */
const SPRIGS = {
    wheat: () => [-34, 0, 34].map((turn) => `<g transform="translate(0 20) rotate(${turn})"><path d="M0 0V-26" stroke="${INK}" stroke-width="3"/>${[-20, -29, -38].map((y) => `<ellipse cx="-5" cy="${y}" rx="5" ry="8" transform="rotate(24 -5 ${y})" fill="#f6c546" stroke="${INK}" stroke-width="2"/><ellipse cx="5" cy="${y}" rx="5" ry="8" transform="rotate(-24 5 ${y})" fill="#ffdc6b" stroke="${INK}" stroke-width="2"/>`).join('')}</g>`).join(''),
    leaf: () => leaf(-62, '#f2b134', 0.95, 0, 12) + leaf(62, '#c93f2c', 0.95, 0, 12) + leaf(0, '#ee7b26', 1.12, 0, 16),
    holly: () => leaf(-78, '#2f8a55', 1, 2, 4) + leaf(78, '#237246', 1, -2, 4) + leaf(0, '#3b9c63', 0.8, 0, 2) + dot(-8, 6, 8, '#e8303c') + dot(8, 6, 8, '#d3222f') + dot(0, -5, 8, '#ff5560'),
    flake: () => `<g stroke-linecap="round" fill="none">${[[INK, 9], ['#ffffff', 4.6]].map(([c, w]) => [0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0-24V24M-8-19L0-11L8-19M-8 19L0 11L8 19" stroke="${c}" stroke-width="${w}"/>`).join('')).join('')}</g>`,
    blossom: () => leaf(-84, '#8fc659', 0.8) + leaf(84, '#79b04b', 0.8) + petals(5, '#ffc3da') + dot(0, 0, 6.5, '#ffd84a'),
    bud: () => leaf(-74, '#79b04b', 0.9, 0, 8) + leaf(74, '#8fc659', 0.9, 0, 8) + petals(6, '#ffffff', 8, 11) + dot(0, 0, 7.5, '#ffc928'),
    poppy: () => leaf(-84, '#79b04b', 0.8) + leaf(84, '#669f43', 0.8) + petals(4, '#ee3b33', 12, 11) + dot(0, 0, 7, '#2f1a24'),
    sun: () => `${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M-5-13L0-26L5-13Z" fill="${i % 2 ? '#ffb21f' : '#ffd84a'}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`).join('')}${dot(0, 0, 14, '#ffc928')}`
};

/** The plaque for a date (or a month's key from monthLook.mjs). */
export function mapTitleHtml(when = Date.now()) {
    const look = MONTH_LOOKS[when] || lookOf(monthLookFor(when));
    const sprig = SPRIGS[look.sprig]();
    const end = (side) => `<svg class="tq-map-title__end tq-map-title__end--${side}" viewBox="-34 -34 68 68" aria-hidden="true">${sprig}</svg>`;
    return `<div class="tq-map-title" style="--title-a:${look.accent[0]};--title-b:${look.accent[1]}" data-title-month="${look.key}">
        <span class="tq-map-title__cord tq-map-title__cord--l"></span><span class="tq-map-title__cord tq-map-title__cord--r"></span>
        <span class="tq-map-title__plaque">${end('l')}<span class="tq-map-title__name">${look.chapter}</span>${end('r')}</span>
    </div>`;
}

/** A month's ornament on its own, for the tab's header. */
export function monthSprigSvg(when = Date.now()) {
    const look = MONTH_LOOKS[when] || lookOf(monthLookFor(when));
    return `<svg viewBox="-34 -34 68 68" aria-hidden="true">${SPRIGS[look.sprig]()}</svg>`;
}
