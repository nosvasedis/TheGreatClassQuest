// ui/core/heroStageFlight.js: the portrait's flight. It leaves its place in the list, turns once like a
// medal and lands as the sun over the hero's land; closing sends it home the same way.
// Only transforms move, so it stays smooth on a weak classroom computer.

export const FLIGHT_MS = 640;
export const HOME_MS = 420;
export const lessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2);

/**
 * The way from one circle to another as `steps` + 1 poses {x, y, s}: `x`, `y` the top left corner, `s` the
 * size as a share of `size`. It bows upwards and swells a touch before it settles. Pure.
 */
export function flightPoses(from, to, size, { steps = 24, bow = 0.16, swell = 0.07 } = {}) {
    const a = { x: from.left + from.width / 2, y: from.top + from.height / 2, w: from.width };
    const b = { x: to.left + to.width / 2, y: to.top + to.height / 2, w: to.width };
    const lift = Math.min(120, Math.hypot(b.x - a.x, b.y - a.y) * bow);
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const e = ease(t);
        const w = (a.w + (b.w - a.w) * e) * (1 + Math.sin(Math.PI * e) * swell);
        const cx = a.x + (b.x - a.x) * e;
        const cy = a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift;
        return { x: cx - w / 2, y: cy - w / 2, s: w / size };
    });
}

const pose = ({ x, y, s }) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;

/** Resolves when the animation ends, is cancelled, or the tab was asleep and never told us. */
export const settled = (animation, ms) => Promise.race([
    animation.finished.then(() => {}, () => {}),
    new Promise((done) => { setTimeout(done, ms + 120); })
]);

/** Flies `flyer` (laid out at 0,0 with width `size`) and turns its medal `turns` times. */
export async function fly(flyer, from, to, size, { ms = FLIGHT_MS, turns = 1 } = {}) {
    const poses = flightPoses(from, to, size);
    flyer.style.transform = pose(poses.at(-1));
    if (lessMotion() || !flyer.animate) return;
    flyer.getAnimations().forEach((a) => a.cancel());
    const flight = flyer.animate(poses.map((p) => ({ transform: pose(p) })), { duration: ms, easing: 'linear' });
    if (turns) {
        flyer.firstElementChild?.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${turns * 360}deg)` }], { duration: ms, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' });
    }
    await settled(flight, ms);
}

/** Star dust shaken off along the way. */
export function dust(layer, from, to, { ms = FLIGHT_MS, count = 14 } = {}) {
    if (lessMotion() || !layer.animate) return;
    const poses = flightPoses(from, to, 1, { steps: count });
    poses.slice(0, count).forEach((p, i) => {
        const mote = document.createElement('i');
        mote.className = 'hs-mote';
        const turn = i * 2.4;
        const x = p.x + p.s / 2 + Math.cos(turn) * p.s * 0.34;
        const y = p.y + p.s / 2 + Math.sin(turn) * p.s * 0.34;
        const size = 9 + ((i * 7) % 5) * 3;
        Object.assign(mote.style, { left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px` });
        layer.append(mote);
        const drift = `translate(${(Math.cos(turn) * 26).toFixed(1)}px, ${(34 + (i % 3) * 14)}px) rotate(120deg) scale(0)`;
        const fall = mote.animate([
            { transform: 'scale(0)', opacity: 0 },
            { transform: 'scale(1)', opacity: 1, offset: 0.18 },
            { transform: drift, opacity: 0 }
        ], { duration: 760, delay: (i / count) * ms * 0.86, easing: 'ease-out', fill: 'both' });
        settled(fall, 760 + ms).then(() => mote.remove());
    });
}

/** The face in the list steps aside while its portrait is away. Changes no attribute, so a redraw is never confused. */
export function stepAside(el) {
    const away = el.animate?.([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' });
    return () => away?.cancel();
}

/** Home again: a small happy bounce. */
export function welcomeHome(el) {
    if (lessMotion() || !el?.animate) return;
    el.animate([{ scale: '1.16' }, { scale: '0.95', offset: 0.55 }, { scale: '1' }], { duration: 320, easing: 'ease-out' });
}
