// ui/homeArrivalPlan.mjs
// Pure timing for ui/homeArrival.js: when does a piece of Home open, once Lumi has settled on the header?

/** The ms Lumi's light needs to cross the whole screen, corner to corner, at one steady speed. */
export const WAVE_MS = 1150;

/**
 * The ms at which the piece at `{ x, y }` opens: never before `from` (she has settled at `star`), and later the
 * further it stands from her.
 */
export function waveMoment(star, { x, y }, { from = 0, wide = 1366, high = 768 } = {}) {
    const far = Math.hypot(x - star.x, y - star.y) / Math.hypot(wide, high);
    return Math.round(from + Math.min(1, far) * WAVE_MS);
}
