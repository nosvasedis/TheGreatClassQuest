/**
 * The show the map's scroll gives as it opens and closes: one clock, every part
 * a smooth curve of it. Pure: questScroll.js draws what these say.
 *
 * Opening: the seal warms and melts into stars (glow), the cord's end is pulled
 * and it slips loose (pull, scrollCord.mjs), the two rolls glide apart (open), and while the paper is still running out the painted world
 * washes over the ink drawing from the middle (bloom), waking each realm it
 * passes. The rolls come to rest with a small, soft rebound; then the plaque drops in, the
 * buttons follow, and last the parties set off (go).
 */

/** Milliseconds from the first glow. */
export const OPENING = Object.freeze({
    full: Object.freeze({ melt: 620, pull: 360, part: 960, open: 2250, wash: 1400, washing: 2050, settle: 520, go: 3650, total: 4700 }),
    lite: Object.freeze({ melt: 340, pull: 160, part: 700, open: 1500, wash: 1020, washing: 1300, settle: 0, go: 2300, total: 2350 })
});
/** Rolling up: the colours draw back to the middle, the rolls follow them in. */
export const CLOSING = Object.freeze({ part: 260, open: 1350, washing: 1150, total: 1610 });
/** How far the wash must reach (in map widths, measured as bloomDistance does) to have passed every corner. */
export const BLOOM_END = 0.86;

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => { const k = clamp(t); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Heavy paper: slow to start, quick through the middle, long to rest. */
export const glide = (t) => { const k = clamp(t); return smooth(1 - (1 - k) ** 1.75); };

/** How far a place on the map (shares of its width) is from where the wash starts. */
export const bloomDistance = (x, y) => Math.hypot(x - 0.5, (y - 0.28125) * 1.25);

/** The scroll `ms` into its opening. `open` 0 → 1, `bloom` in map widths, `glow` and `lift` 0 → 1. */
export function openingAt(ms, tier = 'full') {
    const c = OPENING[tier] || OPENING.full;
    const since = ms - c.part;
    let open = glide(since / c.open);
    // The rolls run on a hair, come back a hair, and rest.
    const rest = (since - c.open) / (c.settle || 1);
    if (c.settle && rest > 0 && rest < 1) open = 1 - 0.0075 * Math.sin(rest * Math.PI) ** 2 * (1 - rest * 0.4);
    const speed = (glide((since + 24) / c.open) - glide((since - 24) / c.open)) * (c.open / 48);
    return {
        open,
        bloom: BLOOM_END * (1 - (1 - clamp((ms - c.wash) / c.washing)) ** 1.9),
        glow: smooth(ms / c.melt) * (1 - smooth((ms - c.melt) / (c.open * 0.5))),
        lift: clamp(speed * 0.5),
        done: ms >= c.total
    };
}

/** The scroll `ms` into rolling up. */
export function closingAt(ms) {
    const c = CLOSING;
    const since = ms - c.part;
    const speed = (glide((since + 24) / c.open) - glide((since - 24) / c.open)) * (c.open / 48);
    return { open: 1 - glide(since / c.open), bloom: BLOOM_END * (1 - smooth(ms / c.washing)), glow: 0, lift: clamp(speed * 0.5), done: ms >= c.total };
}

/** When a show first reaches a value of `key`: to take over a scroll caught half open, or to time a realm's waking. */
export function whenAt(show, key, value, total) {
    const rising = show(total)[key] >= show(0)[key];
    for (let ms = 0; ms <= total; ms += 8) {
        const now = show(ms)[key];
        if (rising ? now >= value : now <= value) return ms;
    }
    return total;
}
