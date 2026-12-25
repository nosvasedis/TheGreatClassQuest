/**
 * The silk valance every tab's header is made of. Pure geometry and markup, no app state.
 *
 * The cloth hangs from the same gold stars as the sky's drape (ui/headerDrape.mjs): it is gathered
 * under the stars at 28% and 72% and falls in three swags between them, the middle one deepest,
 * because the title rides in it. Award Stars has no valance: its sky is open and there is no cord to
 * hang from, so its board floats (styles/award_board.css).
 * Its upper edge is tucked under the sky's gold cord.
 *
 * One hem draws everything: the cloth, its lining and shade, the gold braid and fringe, and the
 * light on the folds (assets/tab-headers/silk-*.webp, painted by tools/header-art/silk.mjs from
 * hemY below, so cloth and light always end on the same line).
 */

/** Where the cloth is gathered, in % of the width: two of the header's stars. */
export const GATHERS = [28, 72];

/** The swags as [x0, y0, controlX, controlY, x1, y1] in a 1000 x 100 box stretched to the header. */
export const SWAGS = {
    wide: [[0, 72, 140, 98, 280, 62], [280, 62, 500, 134, 720, 62], [720, 62, 860, 98, 1000, 72]],
    phone: [[0, 86, 500, 112, 1000, 86]]
};

const curve = (swags, drop = 0) => swags.map(([, , cx, cy, x, y]) => `Q${cx} ${cy + drop} ${x} ${y + drop}`).join('');

/** The hem as a path: from the left edge to the right one. */
export const hemPath = (shape, drop = 0) => `M${SWAGS[shape][0][0]} ${SWAGS[shape][0][1] + drop}${curve(SWAGS[shape], drop)}`;

/** The whole cloth. */
export function clothPath(shape, drop = 0) {
    return `${hemPath(shape, drop)}V0H0Z`;
}

/** How deep the cloth hangs at x (0 to 1000). Every swag is a parabola with an even x, so t is exact. */
export function hemY(shape, x) {
    const [x0, y0, , cy, x1, y1] = SWAGS[shape].find((s) => x <= s[4]) || SWAGS[shape].at(-1);
    const t = (x - x0) / (x1 - x0);
    return (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1;
}

const svg = (cls, inner) => `<svg class="${cls}" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${inner}</svg>`;

/** Cloth, light on its folds, braid. `id` keeps the gradient names apart: every tab is in the page at once. */
export function valanceHtml(id) {
    const layers = Object.keys(SWAGS).map((shape) => {
        const hem = hemPath(shape);
        return svg(`qh__cloth qh__cloth--${shape}`, `<defs><linearGradient id="qh-${id}-${shape}" x1="0" y1="0" x2="0" y2="1"><stop class="qh__stop-a" offset="0"/><stop class="qh__stop-b" offset=".55"/><stop class="qh__stop-c" offset="1"/></linearGradient></defs><path class="qh__shade" d="${clothPath(shape, 9)}"/><path class="qh__shade" d="${clothPath(shape, 5)}"/><path class="qh__fringe" d="${hemPath(shape, 3.5)}"/><path d="${clothPath(shape)}" fill="url(#qh-${id}-${shape})"/>`)
            + `<span class="qh__silk qh__silk--${shape}"></span>`
            + svg(`qh__braid qh__braid--${shape}`, `<path class="qh__gold" d="${hem}"/><path class="qh__gleam" d="${hem}"/>`);
    }).join('');
    return `<div class="qh__board" aria-hidden="true">${layers}</div>`;
}

/** A silk tassel under a gather: a gold star for a rosette, a bound head, a skirt of threads. */
export const tasselHtml = (side) => `<span class="qh__tassel qh__tassel--${side}" aria-hidden="true"></span>`;
