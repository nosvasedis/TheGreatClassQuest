// ui/lumiFlight.mjs
// Pure flight plans for Lumi, the guiding star: the curves she flies, in viewport pixels and milliseconds.
// Used by her errands with the notifications (ui/lumiErrand.js) and by her flight home from the loading
// screen (templates/loading.js). A key is a point in time: { t, x, y, vx, vy, s } (centre, speed in px/ms, scale).

/** Hermite spline through timed points with set velocities (px/ms). */
export function hermiteAt(keys, t) {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i += 1;
    const a = keys[i];
    const b = keys[i + 1];
    const d = b.t - a.t;
    const u = Math.min(1, Math.max(0, (t - a.t) / d));
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    const dh00 = 6 * u2 - 6 * u;
    const dh10 = 3 * u2 - 4 * u + 1;
    const dh01 = -6 * u2 + 6 * u;
    const dh11 = 3 * u2 - 2 * u;
    const smooth = u2 * (3 - 2 * u);
    return {
        x: h00 * a.x + h10 * d * a.vx + h01 * b.x + h11 * d * b.vx,
        y: h00 * a.y + h10 * d * a.vy + h01 * b.y + h11 * d * b.vy,
        vx: (dh00 * a.x + dh10 * d * a.vx + dh01 * b.x + dh11 * d * b.vx) / d,
        vy: (dh00 * a.y + dh10 * d * a.vy + dh01 * b.y + dh11 * d * b.vy) / d,
        scale: a.s + (b.s - a.s) * smooth,
    };
}

// ─── Her life in the header (styles/header_flourish.css, .gcq-pixie) ─────────

export const LUMI_CYCLE_MS = 26000;
/** Shares of the cycle: first glimpse of her, fully in the air, down on the star, quite melted into it, resting as the star. */
const GLIMPSE = 0.004;
const ALOFT = 0.03;
export const LUMI_LANDS = 0.4;
const MELTED = 0.43;
export const LUMI_RESTS = 0.56;

/**
 * What she is doing at a moment of her cycle, and where she must take it up again after an errand.
 * In the air: off from there, and back to that very spot of the flight (`resume`; never a spot where she is still
 * fading in). Anything else: she is the star at the
 * tip of the swash, comes out of it, and afterwards lands on it and melts into it as she always does.
 */
export function lumiMoment(ms) {
    const share = ms < 0 ? -1 : (ms % LUMI_CYCLE_MS) / LUMI_CYCLE_MS;
    if (share < GLIMPSE || share >= MELTED) return { flying: false, from: LUMI_LANDS, resume: LUMI_LANDS };
    const from = Math.min(share, LUMI_LANDS);
    return { flying: true, from, resume: Math.max(from, ALOFT) };
}

// ─── Her errands ─────────────────────────────────────────────────────────────

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const still = { vx: 0, vy: 0 };
/** She stays on the screen, whatever the curve. */
const inView = (key, margin = 18) => ({ ...key, y: Math.max(margin, key.y) });

/** A little past the seat, then down onto it. */
const landOn = (seat, t) => [
    { t: t - 170, x: seat.x + 4, y: seat.y - 7, vx: 0, vy: 0.01, s: seat.s * 1.1 },
    { t, x: seat.x, y: seat.y, ...still, s: seat.s },
];

/** From where she is in the air to her seat on the ribbon: off with the speed she has, in one swoop. */
export function planSwoop(from, seat) {
    const dx = seat.x - from.x;
    const dy = seat.y - from.y;
    const far = Math.hypot(dx, dy);
    const T = clamp(620 + far * 0.75, 680, 1150);
    const t = (T - 170) * 0.5;
    const dip = clamp(far * 0.2, 16, 46);
    return [
        { t: 0, vx: 0, vy: 0, ...from },
        inView({ t, x: from.x + dx * 0.42, y: from.y + dy * 0.5 + dip, vx: (dx / T) * 1.35, vy: (dy / T) * 0.6, s: from.s + (seat.s - from.s) * 0.45 }),
        ...landOn(seat, T),
    ];
}

/** Out of her star: a spark that rises, grows a face, looks about, and then swoops to her seat. */
export function planEmerge(star, seat) {
    const far = Math.hypot(seat.x - star.x, seat.y - star.y);
    const T = 620 + clamp(430 + far * 0.7, 520, 980);
    const perch = Math.max(0.3, seat.s * 0.46);
    // Up out of the star, but never past the edge of the screen.
    const top = Math.max(24, star.y - 30);
    return [
        { t: 0, x: star.x, y: star.y, vx: 0, vy: -0.02, s: 0.04 },
        { t: 320, x: star.x - 5, y: top - 3, vx: -0.01, vy: -0.01, s: perch * 1.12 },
        { t: 620, x: star.x - 8, y: top + 1, vx: -0.05, vy: 0.04, s: perch },
        inView({ t: 620 + (T - 790) * 0.45, x: star.x + (seat.x - star.x) * 0.3 - 10, y: (top + seat.y) / 2 + clamp(far * 0.16, 14, 40), vx: 0.16 + ((seat.x - star.x) / T) * 1.1, vy: 0.02, s: perch + (seat.s - perch) * 0.4 }),
        ...landOn(seat, T),
    ];
}

/** From one ribbon to the next: a light hop, longer the farther it is. */
export function planHop(from, seat) {
    const far = Math.hypot(seat.x - from.x, seat.y - from.y);
    const T = clamp(300 + far * 0.8, 340, 900);
    return [
        { t: 0, vx: 0, vy: 0, ...from },
        inView({ t: T * 0.45, x: (from.x + seat.x) / 2, y: Math.min(from.y, seat.y) - 10, vx: (seat.x - from.x) / T, vy: 0, s: (from.s + seat.s) / 2 }),
        { t: T, x: seat.x, y: seat.y, ...still, s: seat.s },
    ];
}

/** Home: up in a curl and down to the exact spot, arriving with the speed she left it with. */
export function planHome(from, home) {
    const dx = home.x - from.x;
    const dy = home.y - from.y;
    const far = Math.hypot(dx, dy);
    const T = clamp(820 + far * 0.75, 900, 1400);
    return [
        { t: 0, vx: 0, vy: 0, ...from },
        inView({ t: T * 0.3, x: from.x + clamp(far * 0.12, 10, 40), y: from.y - 26, vx: -0.02, vy: -0.03, s: from.s * 0.72 }),
        inView({ t: T * 0.66, x: from.x + dx * 0.55, y: Math.min(from.y, home.y) + dy * 0.2 - 12, vx: (dx / T) * 1.5, vy: 0.05, s: from.s * 0.3 + home.s * 0.7 }),
        { t: T, x: home.x, y: home.y, vx: home.vx || 0, vy: home.vy || 0, s: home.s },
    ];
}

/** When the header cannot be seen she comes from beyond the edge, and leaves over it. */
export function planFromAfar(seat, below = false) {
    const T = 720;
    return [
        { t: 0, x: seat.x - (below ? 60 : 230), y: seat.y + (below ? 150 : -90), vx: 0.4, vy: below ? -0.35 : 0.05, s: seat.s * 0.35 },
        ...landOn(seat, T),
    ];
}
export function planAway(from) {
    return [
        { t: 0, vx: 0, vy: 0, ...from },
        { t: 160, x: from.x - 6, y: from.y + 6, ...still, s: from.s },
        { t: 620, x: from.x + 150, y: from.y - 170, vx: 0.5, vy: -0.6, s: from.s * 0.25 },
    ];
}

const r2 = (v) => Math.round(v * 100) / 100;

/**
 * A plan as animation frames, evenly spaced: her place, her tilt and the tail of light behind her.
 * @param {object[]} keys
 * @param {{ size: number, turn?: number, tilt?: number, steps?: number }} o
 *        size of her picture in px; whole turns on the way; the tilt she starts with (degrees).
 */
export function flightFrames(keys, { size, turn = 0, tilt = 0, steps = 36 }) {
    const T = keys[keys.length - 1].t;
    const fly = [];
    const body = [];
    const tail = [];
    for (let k = 0; k <= steps; k += 1) {
        const u = k / steps;
        const p = hermiteAt(keys, T * u);
        const speed = Math.hypot(p.vx, p.vy);
        const ends = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5);
        const whirl = Math.min(1, Math.max(0, (u - 0.12) / 0.62));
        const lean = clamp(p.vx * 26, -20, 20) * ends;
        fly.push({ offset: u, transform: `translate3d(${r2(p.x - size / 2)}px, ${r2(p.y - size / 2)}px, 0) scale(${Math.round(p.scale * 1000) / 1000})` });
        body.push({ offset: u, transform: `rotate(${r2(tilt * (1 - Math.min(1, u * 3)) + 360 * turn * whirl * whirl * (3 - 2 * whirl) + lean)}deg)` });
        tail.push({ offset: u, opacity: r2(Math.min(0.9, speed * 1.1) * ends), transform: `rotate(${r2((Math.atan2(p.vy, p.vx) * 180) / Math.PI)}deg) scaleX(${r2(Math.min(1, speed * 0.9))})` });
    }
    // The tail turns the short way round.
    let last = null;
    tail.forEach((f) => {
        let deg = Number(f.transform.match(/rotate\((-?[\d.]+)/)[1]);
        if (last !== null) { while (deg - last > 180) deg -= 360; while (deg - last < -180) deg += 360; }
        last = deg;
        f.transform = f.transform.replace(/rotate\(-?[\d.]+/, `rotate(${r2(deg)}`);
    });
    return { fly, body, tail, duration: T };
}
