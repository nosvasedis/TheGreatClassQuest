// features/skyTheater/flights.js — how each visitor crosses the header. Pure.
//
// A flight is made for the real size of the sky it is flown in. `at(u)` (u = 0…1) gives the
// middle of the visitor: x, y in px, `s` its size (nearer or farther) and optionally `r`, a tilt in
// degrees that replaces the lean taken from the path. `steer` = the nose follows the path exactly.

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };

/**
 * @typedef {{ W: number, H: number, w: number, h: number, dir: 1 | -1, rng: () => number, tail?: number, open?: [number, number] }} FlightCtx
 *           W, H the sky; w, h the visitor; tail = length of what it tows (the banner);
 *           open = where no words lie over the sky, so the best moments are seen
 * @typedef {{ at: (u: number) => { x: number, y: number, s?: number, r?: number }, duration: number,
 *             lean?: number, steer?: boolean, cues?: { at: number, do: string }[] }} Flight  duration in ms
 */

/** A height that keeps the whole visitor in the sky, 0 = as high as it goes, 1 = as low. */
function level({ H, h }, f) {
    const top = h / 2 + 2;
    const low = H * 0.93 - h / 2;
    return low <= top ? H * 0.47 : lerp(top, low, f);
}

/** A spot in the open part of the sky: 0 = its left end, 1 = its right. */
const openX = ({ W, open }, f) => { const [a, b] = open && open[1] - open[0] > W * 0.12 ? open : [W * 0.22, W * 0.78]; return lerp(a, b, f); };

/** From off one side to off the other. */
function crossing({ W, w, dir, tail = 0 }) {
    const from = dir === 1 ? -w * 0.6 : W + w * 0.6;
    const to = dir === 1 ? W + w * 0.6 + tail : -w * 0.6 - tail;
    return { from, to, dist: Math.abs(to - from) };
}

const time = (dist, speed, lo, hi) => clamp((dist / speed) * 1000, lo, hi);
/** Never quite the same speed: it hurries and eases, but only ever forwards. */
const breath = (u, phase, n = 2, k = 0.035) => u + (k / n) * (Math.sin(u * n * TAU + phase) - Math.sin(phase)) / 1.2;
/** Comes nearer in the middle of the sky. */
const near = (u, k = 0.12) => 1 - k + 2 * k * Math.sin(Math.PI * clamp(u, 0, 1));

/** @type {Record<string, (ctx: FlightCtx) => Flight>} */
export const FLIGHTS = {
    /** An easy cruise on long soft waves. */
    glide(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.3 + ctx.rng() * 0.4); const amp = ctx.H * 0.085; const p = ctx.rng() * TAU;
        return { duration: time(dist, 165, 7000, 13500), lean: 0.6, at: (u) => ({ x: lerp(from, to, breath(u, p)), y: y + amp * Math.sin(u * 2.1 * TAU + p) + amp * 0.35 * Math.sin(u * 5.3 * TAU), s: near(u) }) };
    },
    /** The plane with its banner: steady, so the words can be read. */
    tow(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.35 + ctx.rng() * 0.2); const p = ctx.rng() * TAU;
        return { duration: time(dist, 135, 10000, 21000), lean: 0.6, at: (u) => ({ x: lerp(from, to, u), y: y + ctx.H * 0.06 * Math.sin(u * 2.6 * TAU + p) }) };
    },
    /** Down from the heights, low over the clouds, up and away. */
    swoop(ctx) {
        const { from, to, dist } = crossing(ctx); const high = level(ctx, 0); const low = level(ctx, 0.95); const p = ctx.rng() * TAU;
        return { duration: time(dist, 185, 6500, 12000), lean: 0.85, at: (u) => ({ x: lerp(from, to, breath(u, 2.6, 1, 0.09)), y: lerp(high, low, Math.sin(Math.PI * u) ** 1.6) + ctx.H * 0.035 * Math.sin(u * 4 * TAU + p), s: near(u, 0.17) }) };
    },
    /** A dragon's long serpentine, with a puff of fire on the way. */
    weave(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.5); const amp = Math.max(4, (level(ctx, 1) - level(ctx, 0)) * 0.44); const p = ctx.rng() * TAU;
        return { duration: time(dist, 170, 7500, 13500), lean: 0.8, cues: [{ at: 0.46, do: 'breathe' }], at: (u) => ({ x: lerp(from, to, breath(u, p, 2, 0.05)), y: y + amp * Math.sin(u * 2.3 * TAU + p), s: near(u, 0.14) }) };
    },
    /** Slow and stately on the wind. */
    drift(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.35 + ctx.rng() * 0.3); const p = ctx.rng() * TAU;
        return { duration: time(dist, 92, 11000, 21000), lean: 0, at: (u) => ({ x: lerp(from, to, u), y: y + ctx.H * 0.04 * Math.sin(u * 2.4 * TAU + p), r: 2.4 * Math.sin(u * 3.1 * TAU + p), s: near(u, 0.06) }) };
    },
    /** The whale leaps out of the cloud bank and dives back in, again and again, where it can be seen. */
    breach(ctx) {
        const { H, h, w, dir } = ctx; const l = openX(ctx, 0) - w * 0.35; const r = openX(ctx, 1) + w * 0.35; const from = dir === 1 ? l : r; const to = dir === 1 ? r : l;
        const leaps = clamp(Math.round((r - l) / 270), 1, 4); const deep = H + h * 0.66; const top = level(ctx, 0.1); const cues = [];
        for (let i = 0; i < leaps; i += 1) for (const f of [0.13, 0.87]) cues.push({ at: (i + f) / leaps, do: 'splash' });
        return { duration: leaps * 3400, lean: 0.62, cues, at: (u) => { const k = u >= 1 ? 1 : (u * leaps) % 1; return { x: lerp(from, to, u), y: lerp(deep, top, Math.sin(Math.PI * k) ** 0.8) }; } };
    },
    /** Quick and cheeky, up and down. */
    dart(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.5); const amp = Math.max(4, (level(ctx, 1) - level(ctx, 0)) * 0.4); const p = ctx.rng() * TAU;
        return { duration: time(dist, 190, 6500, 11500), lean: 0.55, at: (u) => ({ x: lerp(from, to, breath(u, p, 3, 0.09)), y: y + amp * (0.72 * Math.sin(u * 3.2 * TAU + p) + 0.28 * Math.sin(u * 7.4 * TAU)), s: near(u) }) };
    },
    /** Dances from flower to flower. */
    flutter(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.5); const amp = Math.max(4, (level(ctx, 1) - level(ctx, 0)) * 0.34); const p = ctx.rng() * TAU;
        return { duration: time(dist, 112, 9500, 17000), lean: 0.12, at: (u) => ({ x: lerp(from, to, u) + ctx.dir * 13 * Math.sin(u * 6 * TAU), y: y + amp * Math.sin(u * 3.1 * TAU + p) + amp * 0.4 * Math.sin(u * 9.7 * TAU), s: near(u) }) };
    },
    /** Tugs on its string, falls back a little, tugs again. */
    kite(ctx) {
        const { from, to, dist } = crossing(ctx); const y = level(ctx, 0.3); const p = ctx.rng() * TAU;
        return { duration: time(dist, 118, 9500, 16500), at: (u) => { const g = Math.sin(u * 3.6 * TAU + p); return { x: lerp(from, to, breath(u, p, 4, 0.16)), y: y + ctx.H * 0.11 * g, r: ctx.dir * (9 * Math.cos(u * 3.6 * TAU + p) + 3 * Math.sin(u * 11 * TAU)), s: near(u, 0.08) }; } };
    },
    /** In, all the way round, and out again. */
    loop(ctx) {
        const { H, dir, rng } = ctx; const { from, to } = crossing(ctx); const low = level(ctx, 0.95); const R = Math.max(10, (low - level(ctx, 0.05)) / 2); const cx = openX(ctx, 0.35 + rng() * 0.3);
        // One path measured by its length, so the plane keeps its pace through the loop.
        const a = Math.abs(cx - from); const ring = TAU * R * 1.5; const all = a + ring + Math.abs(to - cx); const wave = (s) => H * 0.05 * Math.sin((s / 260) * TAU) * smooth(s / 60);
        return { duration: time(all, 215, 6500, 11000), steer: true, at: (u) => {
            const s = u * all;
            if (s < a) return { x: from + dir * s, y: low + wave(a - s) };
            if (s < a + ring) { const th = ((s - a) / ring) * TAU; return { x: cx + dir * R * 1.5 * Math.sin(th), y: low - R * (1 - Math.cos(th)) }; }
            return { x: cx + dir * (s - a - ring), y: low + wave(s - a - ring) };
        } };
    },
    /** Lifts off from the clouds, bends over and roars away across the whole sky. */
    launch(ctx) {
        const { W, H, h, dir, rng } = ctx; const x0 = openX(ctx, dir === 1 ? 0.06 + rng() * 0.12 : 0.94 - rng() * 0.12); const end = dir === 1 ? W + h : -h; const y0 = H + h * 0.1; const y1 = level({ H, h: h * 0.42 }, 0.28); const hold = 0.14;
        return { duration: time(Math.abs(end - x0), 190, 6500, 9500), steer: true, cues: [{ at: 0.02, do: 'splash' }], at: (u) => {
            if (u < hold) return { x: x0 + 0.9 * Math.sin(u * 420), y: y0 - 3 * (u / hold), r: 0 };
            const t = (u - hold) / (1 - hold); const x = x0 + (end - x0) * t ** 3;
            return { x, y: y1 + (y0 - 3 - y1) * (1 - smooth(t / 0.5)) + H * 0.02 * Math.sin(t * 9) * t };
        } };
    },
    /** A falling star that takes its time to be seen. */
    streak(ctx) {
        const { from, to, dist } = crossing(ctx); const a = -ctx.h * 0.4; const b = level(ctx, 0.9);
        return { duration: time(dist, 330, 3600, 6200), lean: 0, at: (u) => ({ x: lerp(from, to, u), y: lerp(a, b, Math.sin(u * Math.PI * 0.62) / Math.sin(Math.PI * 0.62)), r: ctx.dir * 14 * Math.sin(u * 3 * TAU), s: near(u, 0.15) }) };
    },
    /** Comes, looks, shines its light, and is gone. */
    hover(ctx) {
        const { dir, rng } = ctx; const { from, to } = crossing(ctx); const y = level(ctx, 0.08); const cx = openX(ctx, 0.35 + rng() * 0.3); const a = 0.3; const b = 0.76;
        return { duration: 11500, lean: 0.35, cues: [{ at: a + 0.03, do: 'beam-on' }, { at: b - 0.07, do: 'beam-off' }], at: (u) => {
            if (u < a) { const t = u / a; const e = 1 - (1 - t) ** 2.4; return { x: lerp(from, cx, e), y: y + 5 * Math.sin(t * TAU) * (1 - t), r: dir * 11 * (1 - t) ** 1.4 * Math.sin(Math.PI * Math.min(1, t * 1.4)) }; }
            if (u < b) { const t = (u - a) / (b - a); return { x: cx + 5 * Math.sin(t * 2 * TAU), y: y + 2.5 * Math.sin(t * 3 * TAU), r: 2.5 * Math.sin(t * 2 * TAU) }; }
            const t = (u - b) / (1 - b); return { x: lerp(cx, to, t ** 3) - dir * 16 * Math.sin(Math.PI * Math.min(1, t * 2.4)) * (t < 0.42 ? 1 : 0), y: y - 5 * Math.sin(Math.PI * Math.min(1, t * 2)), r: dir * 13 * smooth(t * 2) };
        } };
    },
    /** Sways down under its canopy. */
    parachute(ctx) {
        const { H, h, dir, rng } = ctx; const go = openX(ctx, 1) - openX(ctx, 0); const x0 = openX(ctx, 0.3 + rng() * 0.4) - dir * go * 0.18; const p = rng() * TAU; const swing = 2.6;
        return { duration: 12500, at: (u) => ({ x: x0 + dir * go * 0.36 * u + 15 * Math.sin(u * swing * TAU + p), y: lerp(-h * 0.55, H + h * 0.55, u + 0.115 * Math.sin(u * TAU)), r: 8 * Math.cos(u * swing * TAU + p) }) };
    },
    /** Lighter than that: it slides, stalls and slides back. */
    fall(ctx) {
        const { H, h, dir, rng } = ctx; const go = openX(ctx, 1) - openX(ctx, 0); const x0 = openX(ctx, 0.35 + rng() * 0.3) - dir * go * 0.22; const sway = 34 + rng() * 14; const p = rng() * TAU;
        return { duration: 11000, at: (u) => { const g = u * 3 * TAU + p; return { x: x0 + dir * go * 0.44 * u + sway * Math.sin(g), y: lerp(-h * 0.6, H + h * 0.6, u) - 6 * Math.cos(2 * g), r: 20 * Math.cos(g) }; } };
    }
};

/** Which way the visitor leans at u, in degrees (clockwise), for one drawn facing right and mirrored for dir -1. */
export function leanAt(flight, u, dir) {
    const here = flight.at(u);
    if (here.r !== undefined) return here.r;
    const e = 0.004; const a = flight.at(Math.max(0, u - e)); const b = flight.at(Math.min(1, u + e));
    const deg = (Math.atan2(b.y - a.y, (b.x - a.x) * dir) * 180) / Math.PI;
    return dir * (flight.steer ? deg : clamp(deg, -42, 42) * (flight.lean ?? 0.5));
}
