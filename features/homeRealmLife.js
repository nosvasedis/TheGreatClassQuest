// Moves the realm over the Home village (features/homeRealm.mjs): a class's balloon flies from where this device last
// saw it to where its stars have brought it, and what it passes on the way celebrates. Off screen, everything rests.
// Only transform, translate and opacity move, off the main thread.
import '../styles/home_realm.css';
import { villageRealmHtml, farRealmHtml, routeAt, stopsCrossed } from './homeRealm.mjs';
import { readSeen, keepSeen, SMALLEST_FLIGHT } from './homeRealmMemory.mjs';

const artUrls = {
    isle: new URL('../assets/home-village/life-isle.avif', import.meta.url).href,
    palace: new URL('../assets/home-village/life-palace.avif', import.meta.url).href,
    balloon: new URL('../assets/home-village/life-balloon.avif', import.meta.url).href,
    'geese-up': new URL('../assets/home-village/life-geese-up.avif', import.meta.url).href,
    'geese-down': new URL('../assets/home-village/life-geese-down.avif', import.meta.url).href,
    swan: new URL('../assets/home-village/life-swan.avif', import.meta.url).href,
    cloud: new URL('../assets/home-village/cloud-2.avif', import.meta.url).href
};

/** The realm's markup with its pictures. `realm` comes from features/homeFacts.js. */
export const currentRealmHtml = (realm, view = 'wide') => villageRealmHtml(realm, { view, art: (name) => artUrls[name] });

/** The far distance, to stand behind the land in Home's sky. */
export const currentFarRealmHtml = (realm, view = 'wide') => farRealmHtml(realm, { view, art: (name) => artUrls[name] });

/** Home's sky stays through every refresh; only its far distance is brought up to date, when it has changed. */
export function syncFarRealm(sky, nextSky) {
    const old = sky.querySelector('[data-hr-heavens]'); const next = nextSky.querySelector('[data-hr-heavens]');
    if (old && next && old.dataset.hrHeavens !== next.dataset.hrHeavens) old.replaceWith(next.cloneNode(true));
}

/** Classes this file adds to what Home draws: a live refresh leaves them. */
export const REALM_SCRIPT_CLASSES = ['is-resting', 'is-cheering'];

const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const FLIGHT_EASE = 'cubic-bezier(.45, .05, .25, 1)';

/** One burst of stars at a spot of the picture; it takes itself away. */
function burst(box, x, y, { delay = 0, big = false } = {}) {
    const el = document.createElement('span');
    el.className = `hr-burst${big ? ' is-big' : ''}`;
    el.style.cssText = `left:${x}%;top:${y}%;animation-delay:${delay}ms`;
    el.addEventListener('animationend', () => el.remove(), { once: true });
    box.append(el);
}

function celebrate(box, stop, view) {
    if (!box.isConnected) return;
    const banner = box.querySelector(`[data-realm="${stop.id}"]`);
    if (banner) {
        burst(box, parseFloat(banner.style.left), parseFloat(banner.style.top) - 7);
        banner.classList.add('is-cheering');
        setTimeout(() => banner.classList.remove('is-cheering'), 1500);
        return;
    }
    const [x, y] = routeAt(stop.at, view);
    burst(box, x, y);
    // The month's goal and the Palace are the great moments: fireworks over the castle.
    if (stop.id === 'portal' || stop.id === 'palace') [[60, 14], [71, 10], [65.6, 4], [57, 10], [74, 18]].forEach(([fx, fy], i) => burst(box, fx, fy, { delay: 260 + i * 330, big: true }));
}

/** Flies one balloon along the way from `from` to the place it is drawn at. */
function fly(box, el, from, view, wait) {
    const to = Number(el.dataset.reach);
    const { width, height } = box.getBoundingClientRect();
    const scale = width / box.offsetWidth || 1;
    const px = (x, y) => [((x - Number(el.dataset.x)) / 100) * (width / scale), ((y - Number(el.dataset.y)) / 100) * (height / scale)];
    const steps = 14;
    const [endX, endY, endSize] = routeAt(to, view);
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
        const [x, y, size] = routeAt(from + (to - from) * (i / steps), view);
        // The step aside for a neighbour comes in gently on the way.
        const aside = i / steps;
        const [dx, dy] = px(x + (Number(el.dataset.x) - endX) * aside, y + (Number(el.dataset.y) - endY) * aside);
        return { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: (size / endSize).toFixed(3) };
    });
    const duration = Math.min(5200, 1700 + Math.abs(to - from) * 70);
    el.animate(frames, { duration, delay: wait, easing: FLIGHT_EASE, fill: 'backwards' });
    stopsCrossed(from, to).forEach((stop) => setTimeout(() => celebrate(box, stop, view), wait + duration * (0.12 + 0.8 * ((stop.at - from) / (to - from)))));
}

/** Balloons whose class has moved on since this device last showed them set off; everyone's place is remembered. */
function setOff(panel) {
    const box = panel.querySelector('.hr');
    if (!box || !box.offsetHeight) return;
    const now = new Date();
    const seen = readSeen(now);
    const balloons = [...box.querySelectorAll('.hr-balloon')];
    const wait = panel.classList.contains('is-greeting-intro') ? 1500 : 350;
    if (!calm()) {
        balloons.forEach((el, i) => {
            const from = seen[el.dataset.party];
            if (from != null && Number(el.dataset.reach) - from >= SMALLEST_FLIGHT) fly(box, el, from, box.dataset.view, wait + i * 220);
        });
    }
    keepSeen(Object.fromEntries(balloons.map((el) => [el.dataset.party, Number(el.dataset.reach)])), now);
}

/** The far distance shifts a little against the land as the pointer moves: the depth of a real window. One layer, moved by the compositor. */
const LEAN = 0.55; // cqw at the page's edge
function lean(panel) {
    if (calm() || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    let last = 0;
    panel.addEventListener('pointermove', (event) => {
        if (event.timeStamp - last < 90 || document.documentElement.dataset.wxLite === '1') return;
        last = event.timeStamp;
        const far = panel.querySelector('[data-hr-heavens]');
        if (far) far.style.translate = `${((event.clientX / window.innerWidth - 0.5) * -2 * LEAN).toFixed(2)}cqw ${((event.clientY / window.innerHeight - 0.5) * -LEAN).toFixed(2)}cqw`;
    }, { passive: true });
}

let watcher = null;
let watched = null;
/** After every drawing of Home. */
export function wakeRealm(root = document) {
    const panel = root.querySelector('.hv.greeting-panel');
    if (!panel) return;
    if (panel === watched) {
        if (!panel.classList.contains('is-resting')) setOff(panel);
        return;
    }
    watched = panel;
    lean(panel);
    if (typeof IntersectionObserver === 'undefined') { setOff(panel); return; }
    watcher?.disconnect();
    // Scrolled away, or another tab of the app is open: nothing moves and nothing is missed.
    watcher = new IntersectionObserver(([entry]) => {
        panel.classList.toggle('is-resting', !entry.isIntersecting);
        if (entry.isIntersecting) setOff(panel);
    });
    watcher.observe(panel);
}
