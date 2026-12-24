// ui/quietDragonCave.js — the Quiet Dragon's lair and the journey into it.
// The lair: a cavern under Mount Hush, moonlight falling through a hole in its roof, a still pool,
// glowing crystals and rock framing the dragon. It is sculpted offline (tools/quiet-dragon-art) and
// lit three ways, by the moon, by the gold and by embers; the stage only fades between them.
// The journey: when the dragon is opened, the camera travels through a few rock arches lit by
// torches and arrives in the lair. It is real perspective (scale = 1 / distance), worked out once and
// handed to the browser as keyframes of transform and opacity, so the graphics card flies the camera
// by itself and a busy page can never make it stutter. Weak machines get a shorter trip with fewer arches; reduced motion
// skips it. Any key or click skips ahead.
import { DRAGON_PICTURES } from './quietDragonPictures.js';

const picture = (name, cls) => `<img class="${cls}" src="${DRAGON_PICTURES[name]}" alt="" draggable="false" decoding="async">`;

/** Behind the dragon: `skyHtml` shows through the opening in the roof. */
export function lairBackHtml(skyHtml = '') {
    return `<div class="qdr-lair qdr-lair--back" aria-hidden="true">
        <div class="qdr-sky">${skyHtml}</div>
        ${picture('cave-moon', 'qdr-cave')}
        ${picture('cave-gold', 'qdr-cave qdr-cave--gold')}
        ${picture('cave-ember', 'qdr-cave qdr-cave--ember')}
        <div class="qdr-beam"></div>
        <i class="qdr-gleam qdr-gleam--v" style="left:17.5%;top:71%"></i>
        <i class="qdr-gleam" style="left:84.2%;top:70%"></i>
    </div>`;
}

/** In front of the dragon: the rocks and crystals at the edges of the picture. */
export function lairFrontHtml() {
    return `<div class="qdr-lair qdr-lair--front" aria-hidden="true">
        ${picture('cave-front', 'qdr-cave')}
        <i class="qdr-gleam qdr-gleam--near" style="left:6.4%;top:90%"></i>
        <i class="qdr-gleam qdr-gleam--near qdr-gleam--v" style="left:93.8%;top:89%"></i>
    </div>`;
}

// ─── The journey ──────────────────────────────────────────────────────────────

const ARCH_DEPTHS = [1, 1.95, 2.95, 3.85];
const Z_END = 4;
const WORLD_FAR = 0.16;

/** One rock arch with its torch; every other one is mirrored, so the torches change sides. */
function archHtml(i) {
    return `<div class="qdr-arch" data-depth="${ARCH_DEPTHS[i]}"><div class="qdr-arch__in${i % 2 ? ' is-mirrored' : ''}">
        ${picture(i < 2 ? 'arch-a' : 'arch-b', 'qdr-arch__rock')}
        <i class="qdr-arch__light"></i><i class="qdr-arch__flame"></i>
    </div></div>`;
}

/** The arches, the story captions and the cinema bars (only present during the journey). */
export function journeyHtml(lite) {
    // Farthest first, so nearer arches paint over the ones behind them.
    const arches = (lite ? [2, 0] : [3, 2, 1, 0]).map(archHtml).join('');
    return `
    <div class="qdr-arches" aria-hidden="true">${arches}</div>
    <div class="qdr-bars" aria-hidden="true"><i></i><i></i></div>
    <div class="qdr-story" aria-live="polite">
        <p class="qdr-story__line" data-line="1">Deep beneath Mount Hush…</p>
        <p class="qdr-story__line" data-line="2">…a dragon sleeps on its golden hoard.</p>
    </div>`;
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t) => t * t * t;

const STEPS = 72; // views worked out along the way; the browser glides between them

/** What the camera sees of one layer `t` (0–1) of the way along. Pure. */
function cameraView(t, { from, to, ease }) {
    const z = from + (to - from) * ease(t);
    // A gentle walk: the camera sways and bobs, and settles as it arrives.
    const calm = to > from ? 1 - t : t;
    return { z, cx: Math.sin(t * Math.PI * 2.2) * 26 * calm, cy: Math.sin(t * Math.PI * 4.4) * 7 * calm };
}
const moved = (cx, cy, s) => `translate3d(${(-cx * s).toFixed(1)}px, ${(-cy * s).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;

/** The great hall far away: it grows slowly behind the arches, so it always fills the opening. */
export function worldKeyframes(path) {
    return Array.from({ length: STEPS + 1 }, (_, i) => {
        const { z, cx, cy } = cameraView(i / STEPS, path);
        return { transform: moved(cx, cy, 1 / (1 + (Z_END - z) * WORLD_FAR)) };
    });
}

/** One rock arch: it rushes up, and is gone before the camera passes through it. */
export function archKeyframes(depth, path) {
    return Array.from({ length: STEPS + 1 }, (_, i) => {
        const { z, cx, cy } = cameraView(i / STEPS, path);
        const s = 1 / Math.max(0.2, depth - z);
        const seen = depth - z < 0.2 ? 0 : s > 2.6 ? Math.max(0, 1 - (s - 2.6) / 2.4) : 1;
        return { transform: moved(cx, cy, s), opacity: +seen.toFixed(3) };
    });
}

const lineKeyframes = (on, off) => [
    { opacity: 0, transform: 'translateY(12px)', offset: 0 }, { opacity: 0, transform: 'translateY(12px)', offset: on },
    { opacity: 1, transform: 'none', offset: on + 0.12 }, { opacity: 1, transform: 'none', offset: off - 0.1 },
    { opacity: 0, transform: 'translateY(-8px)', offset: off }, { opacity: 0, transform: 'translateY(-8px)', offset: 1 }
];

/**
 * Flies the camera between two depths. `from`/`to` are camera positions (0 = cave mouth, Z_END = the
 * lair). Returns { play(), skip(), cancel(), done: Promise }.
 */
export function flyCamera(stage, { from = 0, to = Z_END, duration = 3600, ease = easeInOut, story = false, paused = false } = {}) {
    const path = { from, to, ease };
    const world = stage.querySelector('.qdr-world');
    const timing = { duration, fill: 'both', easing: 'linear' };
    const flights = world ? [world.animate(worldKeyframes(path), timing)] : [];
    stage.querySelectorAll('.qdr-arch').forEach((el) => flights.push(el.animate(archKeyframes(Number(el.dataset.depth), path), timing)));
    if (story) {
        const [one, two] = stage.querySelectorAll('.qdr-story__line');
        if (one) flights.push(one.animate(lineKeyframes(0.04, 0.5), timing));
        if (two) flights.push(two.animate(lineKeyframes(0.48, 0.99), timing));
    }
    if (paused) flights.forEach((f) => f.pause());
    let resolveDone;
    const done = new Promise((resolve) => { resolveDone = resolve; });
    Promise.all(flights.map((f) => f.finished)).then(resolveDone, resolveDone);
    return {
        done,
        play() { flights.forEach((f) => f.play()); },
        skip() {
            const left = duration - Number(flights[0]?.currentTime || 0);
            const rate = Math.max(1, left / 420);
            flights.forEach((f) => { f.updatePlaybackRate(rate); if (f.playState === 'paused') f.play(); });
        },
        /** Puts everything back where the stylesheet has it. */
        cancel() { flights.forEach((f) => f.cancel()); resolveDone(); }
    };
}

export const CAVE_Z_END = Z_END;
export const easeInCamera = easeIn;
