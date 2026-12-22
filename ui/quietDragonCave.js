// ui/quietDragonCave.js — the Quiet Dragon's lair and the journey into it.
// The lair: a cavern under Mount Hush, moonlight falling through a hole in its roof, a still pool,
// glowing crystals and rock framing the dragon. It is sculpted offline (tools/quiet-dragon-art) and
// lit three ways, by the moon, by the gold and by embers; the stage only fades between them.
// The journey: when the dragon is opened, the camera travels through a few rock arches lit by
// torches and arrives in the lair. It is real perspective (scale = 1 / distance), driven by one
// requestAnimationFrame loop that only writes transform and opacity on a handful of layers, so it
// stays smooth on weak laptops. Weak machines get a shorter trip with fewer arches; reduced motion
// skips it. Any key or click skips ahead.
import { DRAGON_PICTURES } from './quietDragonPictures.js';

const picture = (name, cls) => `<img class="${cls}" src="${DRAGON_PICTURES[name]}" alt="" draggable="false" decoding="async">`;

/** Behind the dragon: `skyHtml` shows through the opening in the roof. */
export function lairBackHtml(skyHtml = '') {
    return `<div class="qd-lair qd-lair--back" aria-hidden="true">
        <div class="qd-sky">${skyHtml}</div>
        ${picture('cave-moon', 'qd-cave')}
        ${picture('cave-gold', 'qd-cave qd-cave--gold')}
        ${picture('cave-ember', 'qd-cave qd-cave--ember')}
        <div class="qd-beam"></div>
        <i class="qd-gleam qd-gleam--v" style="left:17.5%;top:71%"></i>
        <i class="qd-gleam" style="left:84.2%;top:70%"></i>
    </div>`;
}

/** In front of the dragon: the rocks and crystals at the edges of the picture. */
export function lairFrontHtml() {
    return `<div class="qd-lair qd-lair--front" aria-hidden="true">
        ${picture('cave-front', 'qd-cave')}
        <i class="qd-gleam qd-gleam--near" style="left:6.4%;top:90%"></i>
        <i class="qd-gleam qd-gleam--near qd-gleam--v" style="left:93.8%;top:89%"></i>
    </div>`;
}

// ─── The journey ──────────────────────────────────────────────────────────────

const ARCH_DEPTHS = [1, 1.95, 2.95, 3.85];
const Z_END = 4;
const WORLD_FAR = 0.16;

/** One rock arch with its torch; every other one is mirrored, so the torches change sides. */
function archHtml(i) {
    return `<div class="qd-arch" data-depth="${ARCH_DEPTHS[i]}"><div class="qd-arch__in${i % 2 ? ' is-mirrored' : ''}">
        ${picture(i < 2 ? 'arch-a' : 'arch-b', 'qd-arch__rock')}
        <i class="qd-arch__light"></i><i class="qd-arch__flame"></i>
    </div></div>`;
}

/** The arches, the story captions and the cinema bars (only present during the journey). */
export function journeyHtml(lite) {
    // Farthest first, so nearer arches paint over the ones behind them.
    const arches = (lite ? [2, 0] : [3, 2, 1, 0]).map(archHtml).join('');
    return `
    <div class="qd-arches" aria-hidden="true">${arches}</div>
    <div class="qd-bars" aria-hidden="true"><i></i><i></i></div>
    <div class="qd-story" aria-live="polite">
        <p class="qd-story__line" data-line="1">Deep beneath Mount Hush…</p>
        <p class="qd-story__line" data-line="2">…a dragon sleeps on its golden hoard.</p>
    </div>`;
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t) => t * t * t;

/**
 * Flies the camera between two depths. `from`/`to` are camera positions (0 = cave mouth, Z_END = the
 * lair). Returns { skip(), cancel(), done: Promise }.
 */
export function flyCamera(stage, { from = 0, to = Z_END, duration = 3600, ease = easeInOut, story = false, paused = false } = {}) {
    const world = stage.querySelector('.qd-world');
    const arches = [...stage.querySelectorAll('.qd-arch')].map((el) => ({ el, depth: Number(el.dataset.depth) }));
    const lines = [...stage.querySelectorAll('.qd-story__line')];
    let start = 0;
    let speed = 1;
    let elapsed = 0;
    let raf = 0;
    let resolveDone;
    const done = new Promise((resolve) => { resolveDone = resolve; });
    if (world) world.style.willChange = 'transform';
    arches.forEach((a) => { a.el.style.willChange = 'transform, opacity'; });

    const place = (t) => {
        const z = from + (to - from) * ease(t);
        // A gentle walk: the camera sways and bobs, and settles as it arrives.
        const calm = to > from ? 1 - t : t;
        const cx = Math.sin(t * Math.PI * 2.2) * 26 * calm;
        const cy = Math.sin(t * Math.PI * 4.4) * 7 * calm;
        for (const a of arches) {
            const dz = a.depth - z;
            if (dz < 0.2) { a.el.style.visibility = 'hidden'; continue; }
            const s = 1 / dz;
            const fade = s > 2.6 ? Math.max(0, 1 - (s - 2.6) / 2.4) : 1;
            a.el.style.visibility = fade > 0 ? 'visible' : 'hidden';
            a.el.style.opacity = fade.toFixed(3);
            a.el.style.transform = `translate3d(${(-cx * s).toFixed(1)}px, ${(-cy * s).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
        }
        if (world) {
            // A great hall far away: it grows slowly behind the arches, so it always fills the opening.
            const s = 1 / (1 + (Z_END - z) * WORLD_FAR);
            world.style.transform = `translate3d(${(-cx * s).toFixed(1)}px, ${(-cy * s).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
        }
        if (story) {
            lines[0]?.classList.toggle('is-on', t > 0.06 && t < 0.5);
            lines[1]?.classList.toggle('is-on', t > 0.52 && t < 0.97);
        }
    };

    const frame = (now) => {
        if (!start) start = now;
        elapsed += (now - start) * speed;
        start = now;
        const t = Math.min(1, elapsed / duration);
        place(t);
        if (t < 1) raf = requestAnimationFrame(frame);
        else finish();
    };
    const finish = () => {
        cancelAnimationFrame(raf);
        if (world) world.style.willChange = '';
        resolveDone();
    };
    // The first view is placed at once (a paused camera waits there for play()).
    place(0);
    let playing = !paused;
    if (playing) raf = requestAnimationFrame(frame);
    return {
        done,
        play() { if (!playing) { playing = true; raf = requestAnimationFrame(frame); } },
        skip() { speed = Math.max(speed, Math.max(1, (duration - elapsed) / 420)); },
        cancel() { cancelAnimationFrame(raf); resolveDone(); }
    };
}

export const CAVE_Z_END = Z_END;
export const easeInCamera = easeIn;

/** Puts the world straight into the lair (no journey, or after it). */
export function settleCamera(stage) {
    const world = stage.querySelector('.qd-world');
    if (world) { world.style.transform = ''; world.style.willChange = ''; }
    stage.querySelectorAll('.qd-arch').forEach((el) => { el.style.visibility = 'hidden'; el.style.willChange = ''; });
}
