/**
 * Where the map's scroll stands as it opens. Lengths are shares of the map's
 * width (the map is 1 wide and 9/16 tall). Pure: the canvas (questScroll.js) and
 * the map's own edge (--tq-open in styles/team_quest_map_living.css) agree on it.
 */

/** The canvas around the map: x, y, width, height. */
export const SCROLL_BOX = Object.freeze([-0.07, -0.055, 1.14, 0.6925]);
/** The rods, rolled shut and standing at the paper's ends. */
export const ROLLED_RADIUS = 0.034;
export const OPEN_RADIUS = 0.0205;
const OPEN_LEFT = -0.0285;

/** The two rolls at `open` (0 rolled → 1 open): their middles and how thick they are with paper. */
export function scrollRolls(open) {
    const t = Math.min(1, Math.max(0, Number(open) || 0));
    // Paper wound on a rod adds area, not width: the radius goes by the square root.
    const radius = Math.sqrt(ROLLED_RADIUS ** 2 + (OPEN_RADIUS ** 2 - ROLLED_RADIUS ** 2) * t);
    const left = (0.5 - ROLLED_RADIUS) + (OPEN_LEFT - (0.5 - ROLLED_RADIUS)) * t;
    return { left, right: 1 - left, radius };
}
