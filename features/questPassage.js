// features/questPassage.js
// The way from one part of the quest into another, with no cut between them:
//  - growInto: an arrival card's own picture grows until it is the full-screen scene. Both show the
//    same place, so the scene takes over with everything already where the picture left it;
//  - passThrough: the clouds of the map (or the Portal's light) close over the screen, the next
//    place is made ready behind them, and they open on it.
// Cheap on purpose: a few whole layers move once, by transform and opacity, on the compositor. The
// page does its heavy work while everything is covered. Reduced motion gets a short fade.
// Styles: styles/quest_passage.css (lazy, with this module). Pure sums: questPassageCore.mjs.
import '../styles/quest_passage.css';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { quietly } from '../utils/runtimeMetrics.js';
import { coverClouds, growPose } from './questPassageCore.mjs';

const GROW_MS = 760;
const COVER_MS = 620;
const PART_MS = 900;
/** The next place gets this long to be ready; after that the clouds open whatever is there. */
const PATIENCE_MS = 3500;

const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** After the browser has drawn, or soon anyway: a hidden page draws no frames. */
const drawn = () => Promise.race([wait(400), new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); })]);
const ended = (animation, ms) => Promise.race([animation.finished.catch(() => {}), wait(ms + 400)]);

/**
 * Grows `view` (the card's picture) into the scene that waits, unseen, in `host`.
 * `from` and `to` are the same thing in both pictures. Resolves when the scene stands alone.
 */
export async function growInto({ view, from, host, to }) {
    if (calm() || !view?.animate || !from || !to) { host.style.opacity = ''; return; }
    const pose = growPose(view.getBoundingClientRect(), from.getBoundingClientRect(), to.getBoundingClientRect());
    if (!pose) { host.style.opacity = ''; return; }
    const grow = view.animate([
        { transform: 'none' },
        { transform: `translate(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px) scale(${pose.scale.toFixed(4)})` }
    ], { duration: GROW_MS, easing: 'cubic-bezier(0.55, 0.02, 0.2, 1)', fill: 'forwards' });
    // The scene shows itself while the picture is still coming, so its last softness is never seen.
    const show = host.animate([{ opacity: 0 }, { opacity: 0, offset: 0.42 }, { opacity: 1 }], { duration: GROW_MS, easing: 'linear', fill: 'forwards' });
    await Promise.all([ended(grow, GROW_MS), ended(show, GROW_MS)]);
    host.style.opacity = '';
    show.cancel();
}

let passing = null;

/**
 * Covers the screen, runs `arrive` behind the cover (it closes what is here and opens what is
 * next), and uncovers. One passage at a time: a second press meanwhile does nothing.
 * @param {object} o
 * @param {'clouds'|'light'} [o.look]
 * @param {() => any} o.arrive
 */
export function passThrough({ look = 'clouds', arrive }) {
    passing ||= travel({ look, arrive }).finally(() => { passing = null; });
    return passing;
}

async function travel({ look, arrive }) {
    const still = calm();
    const lite = detectLowPowerTier() || document.body.classList.contains('gcq-lite');
    const layer = document.createElement('div');
    layer.className = `qps qps--${look}`;
    layer.setAttribute('aria-hidden', 'true');
    const clouds = look === 'clouds' && !still ? coverClouds({ width: window.innerWidth, height: window.innerHeight }, { lite }) : [];
    layer.innerHTML = `<span class="qps__veil"></span>${clouds.map((c) => `<img class="qps__cloud" data-qw-prop="${c.picture}" alt="" draggable="false" style="left:${c.x}px;top:${c.y}px;width:${c.width}px">`).join('')}`;
    document.body.appendChild(layer);
    const veil = layer.firstElementChild;
    const puffs = [...layer.querySelectorAll('.qps__cloud')];
    const move = (el, frames, options) => el.animate(frames, { fill: 'both', ...options });
    try {
        if (puffs.length) {
            // Kept pictures come at once; one that must still be painted is not waited for.
            const dressed = import('./questWorld/worldPainter.js').then(({ dressProps }) => dressProps(layer)).catch(quietly('features/questPassage.js'));
            await Promise.race([dressed, wait(160)]);
        }
        const cover = still ? 160 : COVER_MS;
        const from = look === 'light' && !still ? { opacity: 0, transform: 'scale(0.12)' } : { opacity: 0 };
        const full = look === 'light' && !still ? { opacity: 1, transform: 'none' } : { opacity: 1 };
        puffs.forEach((el, i) => {
            const c = clouds[i];
            move(el, [{ transform: `translate(-50%, -50%) translate(${c.awayX}px, ${c.awayY}px) scale(0.8)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }],
                { duration: cover, delay: c.delay, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
        });
        await ended(move(veil, [from, full], { duration: cover, delay: still ? 0 : 90, easing: look === 'light' ? 'cubic-bezier(0.5, 0, 0.7, 0.6)' : 'ease-in' }), cover);
        await Promise.race([Promise.resolve().then(arrive).catch((error) => console.warn('The next place did not open:', error)), wait(PATIENCE_MS)]);
        await drawn();
        const part = still ? 200 : PART_MS;
        // From here on the page below answers again.
        layer.classList.add('is-parting');
        puffs.forEach((el, i) => {
            const c = clouds[i];
            move(el, [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { opacity: 1, offset: 0.4 }, { transform: `translate(-50%, -50%) translate(${c.awayX}px, ${c.awayY}px) scale(1.35)`, opacity: 0 }],
                { duration: part, delay: c.delay * 0.6, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' });
        });
        await ended(move(veil, [{ opacity: 1 }, { opacity: 0 }], { duration: part * 0.8, easing: 'ease-out' }), part);
        if (puffs.length) await wait(part * 0.35);
    } finally {
        layer.remove();
    }
}
