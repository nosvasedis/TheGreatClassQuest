/**
 * The map's flight to the full screen and back.
 *
 * Out: the board, the header and the cloud bar step aside while the scroll takes a breath and
 * clouds gather round it; then it flies at the reader and the clouds part to both sides.
 * It lands with a glint across the papyrus and gold from its four finials; the month's plaque
 * drops into place and the parties hop, one after the other along the road.
 * Back: the clouds close in, the scroll sinks home to its board, and the page returns round it.
 *
 * Cheap on purpose: the page takes its new size once, before the flight, behind the gathering
 * clouds. They and the falling dusk move by themselves meanwhile, so the moment the page is busy
 * never shows as a stop. Only whole layers move (transform and opacity, no loops, no filters).
 * The clouds are the map's own drawn pictures. Nothing is left behind afterwards.
 */

import { quietly } from '../../utils/runtimeMetrics.js';
import { ensureAudioReady, playPortalSfx } from '../../audio.js';
import { flightPose, cloudBank } from './mapFlightCore.mjs';

const BREATH_MS = 300;
const OUT_MS = 1250;
const BACK_MS = 1000;
const GATHER_MS = 1700;
const CALM_MS = 260;

const EASE_AWAY = 'cubic-bezier(.5, 0, .8, .5)';
const EASE_IN = 'cubic-bezier(.2, .8, .25, 1)';
const EASE_POP = 'cubic-bezier(.3, 1.6, .5, 1)';

const frames = (count) => new Promise((resolve) => {
    const next = () => (count-- > 0 ? requestAnimationFrame(next) : resolve());
    next();
});

/** Sounds as the map lands: building the notes keeps a weak machine busy, and by then nothing waits for it. */
const chime = (name) => ensureAudioReady().then(() => playPortalSfx(name)).catch(quietly('mapFlight chime'));

/** What stands round the map, and which way each piece leaves. */
const surroundings = () => [
    ['#award-header-atmosphere', '0 -110%'],
    ['#class-leaderboard-tab .qh', '0 -70%'],
    ['#bottom-nav-bar', '0 130%']
].map(([selector, away]) => [document.querySelector(selector), away]).filter(([el]) => el);

function buildLayer(bank) {
    const layer = document.createElement('div');
    layer.className = 'tq-flight';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = bank.map((cloud) => `<img class="tq-flight__cloud" data-qw-prop="${cloud.picture}" alt="" style="width:${cloud.width}px;left:${cloud.x}px;top:${cloud.y}px">`).join('');
    document.body.append(layer);
    return layer;
}

/** The glint that crosses the papyrus, and the gold that jumps from the four finials, `at` ms from now. */
function land(layer, rect, animate, { at, lite }) {
    const pane = document.createElement('div');
    pane.className = 'tq-flight__pane';
    pane.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px`;
    pane.innerHTML = '<i class="tq-flight__glint"></i>';
    layer.append(pane);
    const played = [animate(pane.firstChild, { transform: [`translateX(${-rect.height * 0.7}px) skewX(-18deg)`, `translateX(${rect.width + rect.height * 0.4}px) skewX(-18deg)`], opacity: [0, 1, 1, 0] }, { duration: 900, delay: at, easing: 'ease-in-out' })];
    const each = lite ? 3 : 6;
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([right, low]) => {
        for (let i = 0; i < each; i += 1) {
            const spark = document.createElement('i');
            spark.className = 'tq-flight__spark';
            spark.style.left = `${rect.left + right * rect.width}px`;
            spark.style.top = `${rect.top + low * rect.height}px`;
            layer.append(spark);
            // A fan that opens towards the middle of the map
            const angle = ((i + 0.5) / each) * (Math.PI / 2);
            const reach = rect.height * (0.12 + 0.07 * (i % 3));
            const x = Math.cos(angle) * reach * (right ? -1 : 1);
            const y = Math.sin(angle) * reach * (low ? -1 : 1);
            played.push(animate(spark, { transform: ['translate(-50%, -50%) scale(.2)', `translate(calc(-50% + ${x * 0.8}px), calc(-50% + ${y * 0.8}px)) scale(1) rotate(80deg)`, `translate(calc(-50% + ${x}px), calc(-50% + ${y + 18}px)) scale(0) rotate(160deg)`], opacity: [0, 1, 0] }, { duration: 640 + (i % 3) * 130, delay: at + i * 22, easing: 'cubic-bezier(.15, .7, .4, 1)' }));
        }
    });
    return played;
}

/** The plaque drops, the buttons rise, the parties hop in the order they stand on the road. */
function wake(root, animate, { at, lite }) {
    const played = [
        animate(root.querySelector('.tq-map-title'), { translate: ['0 -220%', '0 0'], opacity: [0, 1] }, { duration: 620, delay: at, easing: EASE_POP }),
        animate(root.querySelector('.tq-map-controls'), { translate: ['0 180%', '0 0'], opacity: [0, 1] }, { duration: 520, delay: at + 90, easing: EASE_IN })
    ];
    if (lite) return played;
    const box = (el) => el.getBoundingClientRect();
    [...root.querySelectorAll('.tq-token')].filter((el) => box(el).width > 0).sort((a, b) => box(a).left - box(b).left).slice(0, 14)
        .forEach((token, i) => played.push(animate(token.querySelector('.tq-token__body'), { translate: ['0 0', '0 -34%', '0 0'], scale: ['1 1', '1.12 1.12', '1 1'] }, { duration: 460, delay: at + 140 + i * 65, easing: 'ease-in-out' })));
    return played;
}

/** The three poses of a cloud: small and far, in front of the map, past the reader. */
const cloudPoses = (c) => {
    const at = (share, scale) => `translate(calc(-50% + ${c.toX * share}px), calc(-50% + ${c.toY * share}px)) scale(${scale})`;
    return { far: at(0, c.small), here: at(0.22, (c.small + c.big) / 2.2), past: at(1, c.big) };
};

/**
 * Flies the map. `turn()` gives the page its new size and puts everything on the map in its
 * place; `flight.stop()` ends it all at once (the tab was left), the page as the caller wants it.
 */
export async function flyMap({ root, full, lite, calm, turn, flight }) {
    const running = new Set();
    let layer = null;
    const scroller = root.closest('main');
    const night = root.closest('.tq-board__race');
    const animate = (el, keyframes, options) => {
        if (!el?.animate || flight.stopped) return null;
        const animation = el.animate(keyframes, { fill: 'both', ...options });
        running.add(animation);
        return animation;
    };
    const drop = (list) => list.forEach((animation) => { animation?.cancel(); running.delete(animation); });
    const done = (list) => Promise.all(list.filter(Boolean).map((a) => a.finished.catch(() => {})));
    const tidy = () => {
        drop([...running]);
        layer?.remove();
        root.classList.remove('is-map-flying');
        night?.classList.remove('is-in-flight');
        document.body.classList.remove('is-map-landing');
        if (scroller) scroller.style.paddingRight = '';
    };
    flight.end = tidy;

    try {
        if (calm) {
            const fade = (opacity) => animate(root, { opacity }, { duration: CALM_MS, easing: 'ease-in-out' });
            await done([fade([1, 0])]);
            if (flight.stopped) return;
            turn();
            await frames(2);
            await done([fade([0, 1])]);
            return;
        }

        const view = { width: window.innerWidth, height: window.innerHeight };
        const pieces = surroundings();
        const bank = cloudBank(view, { lite });
        const poses = bank.map(cloudPoses);
        layer = buildLayer(bank);
        const { dressProps } = await import('./worldPainter.js');
        await Promise.race([dressProps(layer), new Promise((resolve) => setTimeout(resolve, 250))]);
        if (flight.stopped) return;
        root.classList.add('is-map-flying');
        night?.classList.add('is-in-flight');

        // The clouds gather and the dusk falls (or lifts) right through the change of size.
        const clouds = [...layer.children];
        const gather = clouds.map((el, i) => animate(el, { transform: [full ? poses[i].far : poses[i].past, poses[i].here], opacity: [0, 0.96] }, { duration: GATHER_MS, delay: bank[i].delay * 0.5, easing: 'cubic-bezier(.1, .62, .45, .94)' }));
        const dusk = full
            ? animate(night, { opacity: [0, 1] }, { duration: 700, easing: 'ease-in-out', pseudoElement: '::before' })
            : null;
        const breath = [animate(root, { transform: ['none', full ? 'scale(.955)' : 'scale(1.012)'] }, { duration: BREATH_MS, easing: 'cubic-bezier(.3, 0, .4, 1)' })];
        if (full) pieces.forEach(([el, away]) => breath.push(animate(el, { translate: ['0 0', away], opacity: [1, 0] }, { duration: BREATH_MS, easing: EASE_AWAY })));
        await done(breath);
        if (flight.stopped) return;

        const from = root.getBoundingClientRect();
        drop(breath);
        turn();
        if (!full && scroller) {
            // The board's own place, with the room round it open so that no edge cuts the map on its way.
            scroller.scrollTop = 0;
            const bar = scroller.offsetWidth - scroller.clientWidth;
            document.body.classList.add('is-map-landing');
            if (bar) scroller.style.paddingRight = `calc(${getComputedStyle(scroller).paddingRight} + ${bar}px)`;
        }
        const to = root.getBoundingClientRect();
        const pose = flightPose(from, to);
        // Whatever set off for its new place by itself (parties, clouds) is there already.
        root.getAnimations({ subtree: true }).forEach((animation) => { if (animation instanceof CSSTransition) animation.finish(); });

        const lean = full ? 9 : -5;
        const span = full ? OUT_MS : BACK_MS;
        const mid = 0.42;
        const swing = (share, s, tilt, lift = 0) => `perspective(1800px) translate(${pose.x * share}px, ${pose.y * share - lift}px) scale(${s}) rotateX(${tilt}deg)`;
        const held = [animate(root, [
            { transform: swing(1, pose.scale, 0), easing: 'cubic-bezier(.5, .05, .7, .6)' },
            { transform: swing(1 - mid, pose.scale + (1 - pose.scale) * mid, lean, full ? view.height * 0.02 : 0), offset: mid, easing: 'cubic-bezier(.25, .5, .25, 1)' },
            { transform: swing(0, full ? 1.018 : 0.985, 0), offset: 0.84, easing: 'ease-in-out' },
            { transform: swing(0, 1, 0) }
        ], { duration: span })];
        if (full) {
            const landing = { at: span * 0.8, lite };
            held.push(...land(layer, to, animate, landing), ...wake(root, animate, landing));
        } else {
            held.push(animate(night, { opacity: [1, 0] }, { duration: span * 0.7, easing: 'ease-in-out', pseudoElement: '::before' }));
            pieces.forEach(([el, away], i) => held.push(animate(el, { translate: [away, '0 0'], opacity: [0, 1] }, { duration: 520, delay: span * 0.42 + i * 60, easing: EASE_IN })));
        }
        // In its first pose until the browser has painted the map at its new size.
        held.forEach((animation) => animation?.pause());
        await frames(3);
        if (flight.stopped) return;
        held.forEach((animation) => animation?.play());
        // From wherever they have drifted to, the clouds part (or melt away behind the map).
        clouds.forEach((el, i) => {
            const { transform, opacity } = getComputedStyle(el);
            drop([gather[i]]);
            held.push(animate(el, { transform: [transform, full ? poses[i].past : poses[i].far], opacity: [opacity, full ? 0.9 : 0] }, { duration: span * 0.78, delay: bank[i].delay * 0.6, easing: full ? 'cubic-bezier(.5, 0, .75, .6)' : 'cubic-bezier(.4, 0, .5, 1)' }));
        });
        await done([held[0]]);
        if (flight.stopped) return;
        chime(full && !lite ? 'open' : 'step');
        await done([...held, dusk]);
    } finally {
        tidy();
    }
}
