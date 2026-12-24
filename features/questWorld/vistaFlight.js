/**
 * The journey between the land and the Crystal Sky: through the Crystal Portal, both ways.
 *
 * Up: the camera falls into the Portal's swirl, its light opens over the whole map, and out of
 * the light the sky rises round you, the clouds nearest first past your shoulders.
 * Down: into the swirl that lies in the cloud sea, and out of the Portal over the land.
 *
 * Cheap on purpose: a dozen whole layers move by transform and opacity on the compositor, once.
 * The two views change places while the light covers everything, so they are never drawn together.
 */

import { beyondFoot } from './starwardWay.mjs';
import { PORTAL } from './worldGeometry.mjs';

const W = 1600;
const H = 900;
const SPAN = { full: 2300, lite: 1700 };
/** When the light covers all, as a share of the journey. */
const COVERED = 0.43;

const INTO = 'cubic-bezier(.6, .02, .86, .5)';
const OUT = 'cubic-bezier(.12, .72, .2, 1)';
/**
 * Grown to `s` round a spot of the map. The layers keep their own anchor (the land's is its corner,
 * the sky's its middle): moving it would shift the lean the land already has and show its edge.
 */
const grown = ({ x, y }, s, { drop = 0, corner = false } = {}) => {
    const from = corner ? 0 : 0.5;
    return {
        scale: String(s),
        translate: `${((x / W - from) * (1 - s) * 100).toFixed(2)}% ${((y / H - from) * (1 - s) * 100 + drop).toFixed(2)}%`
    };
};

/** What flies past: rays of starlight, rings of the Portal, clouds, and the light itself. */
export function warpHtml({ lite = false, vortexSrc = '' } = {}) {
    const count = lite ? 9 : 18;
    const rays = Array.from({ length: count }, (_, i) => `<i class="tq-warp__ray" style="--turn:${((i / count) * 360 + (i % 3) * 7).toFixed(0)}deg;--n:${i % 4}"></i>`).join('');
    const clouds = Array.from({ length: lite ? 4 : 7 }, (_, i) => `<img class="tq-warp__cloud" data-qw-prop="cloud-${i % 4}" alt="">`).join('');
    return `<span class="tq-warp__light"></span><img class="tq-warp__core" src="${vortexSrc}" alt=""><span class="tq-warp__ring"></span><span class="tq-warp__ring"></span><span class="tq-warp__ring"></span><span class="tq-warp__rays">${rays}</span>${clouds}`;
}

/**
 * Plays the journey. `turn()` changes the view under cover of the light.
 * Returns `{ animations, finished }`; cancelling the animations ends it.
 */
export function flyVista({ root, stage, sky, up, lite, vortexSrc, dress, turn }) {
    const frame = stage.parentElement;
    const span = lite ? SPAN.lite : SPAN.full;
    const animations = [];
    const play = (el, keyframes, options = {}) => {
        if (!el) return null;
        const animation = el.animate(keyframes, { duration: span, fill: 'both', easing: 'linear', ...options });
        animations.push(animation);
        return animation;
    };
    const portal = PORTAL;
    const foot = { x: beyondFoot().x, y: 828 };
    // The light opens where the camera is heading, and thins out from where it arrives.
    const gate = up ? portal : foot;
    const exit = up ? foot : portal;

    const warp = document.createElement('div');
    warp.className = 'tq-warp';
    warp.setAttribute('aria-hidden', 'true');
    warp.innerHTML = warpHtml({ lite, vortexSrc });
    frame.append(warp);
    dress(warp);
    const size = frame.getBoundingClientRect();
    const spot = ({ x, y }) => [(x / W) * size.width, (y / H) * size.height];
    const [gx, gy] = spot(gate);
    const [ex, ey] = spot(exit);
    const [cx, cy] = [size.width / 2, size.height / 2];
    const put = (x, y, rest = '') => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${rest}`;

    // Falling in: the view grows round the Portal, slowly at first.
    const near = (el, origin, to) => {
        if (!el) return;
        const at = (s) => grown(origin, s, { corner: el === stage });
        play(el, [at(1), { ...at(1.06), offset: 0.12, easing: INTO }, { ...at(to), offset: COVERED }, at(to)]);
    };
    // Coming out: each layer settles from closer by, the nearest from the furthest out.
    const settle = (el, origin, from, drop = 0) => {
        if (!el) return;
        const start = grown(origin, from, { drop, corner: el === stage });
        play(el, [start, { ...start, offset: COVERED, easing: OUT }, grown(origin, 1)]);
    };
    const part = (name) => sky.querySelector(name);
    const tokens = part('.tq-sky-tokens');
    if (up) {
        near(stage, portal, lite ? 2.2 : 3);
        settle(part('.tqs-far'), foot, 1.14);
        settle(part('.tqs-mid'), foot, 1.42, 5);
        settle(part('.tqs-way-slot'), foot, 1.42, 5);
        settle(tokens, foot, 1.42, 5);
        settle(part('.tqs-near'), foot, 2.1, 16);
    } else {
        near(part('.tqs-far'), foot, 1.16);
        near(part('.tqs-mid'), foot, 1.7);
        near(part('.tqs-way-slot'), foot, 1.7);
        near(tokens, foot, 1.7);
        near(part('.tqs-near'), foot, 2.8);
        settle(stage, portal, lite ? 1.5 : 1.8);
    }

    // The light: a spark in the Portal, then everything, then only a glow where you came out.
    // `wide`: how much it must grow for its solid heart to reach every corner.
    const wide = Math.hypot(size.width, size.height) / 2 / (size.width * 0.3 * 0.58);
    const light = warp.querySelector('.tq-warp__light');
    const full = `scale(${(wide * 1.08).toFixed(2)})`;
    play(light, [
        { transform: put(gx, gy, 'scale(.06)'), opacity: 0 },
        { transform: put(gx, gy, 'scale(.3)'), opacity: 0.9, offset: 0.14, easing: INTO },
        { transform: put(cx, cy, full), opacity: 1, offset: COVERED - 0.05 },
        { transform: put(cx, cy, full), opacity: 1, offset: COVERED + 0.04, easing: 'cubic-bezier(.4, 0, .5, 1)' },
        { transform: put(ex, ey, `scale(${(wide * 1.3).toFixed(2)})`), opacity: 0, offset: 0.7 },
        { transform: put(ex, ey, 'scale(1)'), opacity: 0 }
    ]);
    play(warp.querySelector('.tq-warp__core'), [
        { transform: put(gx, gy, 'scale(.1) rotate(0deg)'), opacity: 0 },
        { transform: put(gx, gy, 'scale(.34) rotate(-80deg)'), opacity: 1, offset: 0.16, easing: INTO },
        { transform: put(cx, cy, 'scale(2.2) rotate(-230deg)'), opacity: 0.95, offset: COVERED - 0.04, easing: 'linear' },
        { transform: put(cx, cy, 'scale(3.6) rotate(-300deg)'), opacity: 0, offset: 0.62 },
        { transform: put(cx, cy, 'scale(3.6) rotate(-300deg)'), opacity: 0 }
    ]);
    warp.querySelectorAll('.tq-warp__ring').forEach((ring, i) => {
        const start = 0.06 + i * 0.09;
        play(ring, [
            { transform: put(gx, gy, 'scale(.12)'), opacity: 0 },
            { transform: put(gx, gy, 'scale(.12)'), opacity: 0, offset: start, easing: 'cubic-bezier(.4, 0, .8, .6)' },
            { opacity: 0.95, offset: start + 0.08 },
            { transform: put((gx + cx) / 2, (gy + cy) / 2, `scale(${(wide * 1.9).toFixed(2)})`), opacity: 0, offset: Math.min(0.62, start + 0.34) },
            { transform: put(cx, cy, `scale(${(wide * 1.9).toFixed(2)})`), opacity: 0 }
        ]);
    });
    // Starlight streams past, outwards from the middle of the light, seen against its glow.
    play(warp.querySelector('.tq-warp__rays'), [
        { transform: put(gx, gy, 'scale(.15) rotate(0deg)'), opacity: 0 },
        { transform: put(gx, gy, 'scale(.4) rotate(8deg)'), opacity: 0.9, offset: 0.2, easing: INTO },
        { transform: put(cx, cy, 'scale(1.5) rotate(20deg)'), opacity: 1, offset: COVERED },
        { transform: put(ex, ey, 'scale(3) rotate(32deg)'), opacity: 0, offset: 0.68 },
        { transform: put(ex, ey, 'scale(3) rotate(32deg)'), opacity: 0 }
    ]);
    // Clouds brush past on the way out, to every side.
    const clouds = [...warp.querySelectorAll('.tq-warp__cloud')];
    clouds.forEach((cloud, i) => {
        const angle = (i / clouds.length) * Math.PI * 2 + 0.5;
        const from = COVERED - 0.06 + (i % 3) * 0.05;
        const reach = Math.hypot(size.width, size.height) * 0.78;
        const at = (share, scale) => put(cx + Math.cos(angle) * reach * share, cy + Math.sin(angle) * reach * share * 0.8, `scale(${scale})`);
        play(cloud, [
            { transform: at(0.12, 0.5), opacity: 0 },
            { transform: at(0.12, 0.5), opacity: 0, offset: from, easing: 'cubic-bezier(.35, .1, .6, 1)' },
            { opacity: 0.95, offset: from + 0.1 },
            { transform: at(1, 2.3), opacity: 0.85, offset: Math.min(0.97, from + 0.44) },
            { transform: at(1, 2.3), opacity: 0 }
        ]);
    });
    if (up) {
        // The names of the places come in along the Way, one after the other.
        sky.querySelectorAll('.tqs-mark').forEach((mark, i) => play(mark, [{ opacity: 0, transform: 'translateY(60%) scale(.8)' }, { opacity: 1, transform: 'none' }],
            { duration: 420, delay: span * 0.62 + i * 70, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }));
    }

    let turned = false;
    const doTurn = () => { if (!turned) { turned = true; turn(); } };
    // The change of view hangs on its own clock, so a pause of the page pauses it too.
    const cover = play(light, null, { duration: span * COVERED });
    cover.finished.then(doTurn, () => {});

    const tidy = () => {
        warp.remove();
        animations.forEach((animation) => animation.cancel());
    };
    const finished = Promise.all(animations.map((animation) => animation.finished)).then(() => { doTurn(); return true; }, () => false).then((ok) => { tidy(); return ok; });
    root.dataset.vista = up ? 'rising' : 'falling';
    return { animations, finished };
}

/** The sparks of light that climb the lit Way for ever, each a small layer of its own. */
export function runWayLights(way, { from, to, points, count = 3 }) {
    if (!way || to - from < 4) return [];
    way.querySelectorAll('.tqs-spark').forEach((el) => el.remove());
    const steps = Math.max(8, Math.round((to - from) / 3));
    // Translate is counted in the spark's own size (4% of the sky's width, square).
    const unit = W * 0.04;
    const path = Array.from({ length: steps + 1 }, (_, i) => {
        const { x, y } = points(from + ((to - from) * i) / steps);
        const edge = Math.min(1, i / 2, (steps - i) / 2);
        return { transform: `translate(${((x / unit) * 100 - 50).toFixed(1)}%, ${((y / unit) * 100 - 50).toFixed(1)}%) scale(${(0.6 + 0.4 * edge).toFixed(2)})`, opacity: edge };
    });
    const duration = 3200 + (to - from) * 95;
    return Array.from({ length: count }, (_, i) => {
        const spark = document.createElement('span');
        spark.className = 'tqs-spark';
        spark.setAttribute('aria-hidden', 'true');
        way.append(spark);
        return spark.animate(path, { duration, delay: -(duration * i) / count, iterations: Infinity });
    });
}
