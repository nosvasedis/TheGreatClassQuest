// ui/homeArrivalPlan.mjs
// Pure timing for ui/homeArrival.js: when does a piece of Home wake as Lumi flies over the village?

/**
 * The ms at which a piece at `{ x, y }` wakes: a breath after Lumi is nearest to it, later the further off
 * she passes, never before `from`. `path` is her flight as `{ t, x, y }`; `wide` the width of the screen.
 */
export function passMoment(path, { x, y }, { from = 0, wide = 1366 } = {}) {
    let best = Infinity;
    let at = from;
    for (const p of path) {
        const far = Math.hypot(p.x - x, p.y - y);
        if (far < best) { best = far; at = p.t; }
    }
    return Math.round(Math.max(from, at + 60 + Math.min(1, best / wide) * 700));
}
