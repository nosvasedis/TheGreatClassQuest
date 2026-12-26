// ui/questRailCore.mjs
// Pure sums for ui/questRail.js: how long the bead is, where it stands, and back again.

export const MIN_BEAD = 56;
/** A jewel, not a bar: on a page only a little longer than the screen it stays short. */
export const MAX_BEAD = 112;

/** `view`: the height one sees, `full`: the height of the page, `top`: how far it is scrolled, `rail`: the rail's length. Null when there is nothing to scroll. */
export function beadAt({ view, full, top, rail }) {
    const room = full - view;
    if (!(view > 0) || room < 2 || rail < MIN_BEAD * 1.5) return null;
    const size = Math.min(MAX_BEAD, Math.max(MIN_BEAD, Math.round(rail * view / full)));
    const share = Math.min(1, Math.max(0, top / room));
    return { size, share, y: (rail - size) * share };
}

/** The scroll place that puts the bead's upper end at `y`. */
export function scrollFor(y, { view, full, rail, size }) {
    const way = rail - size;
    return way > 0 ? Math.min(1, Math.max(0, y / way)) * (full - view) : 0;
}
