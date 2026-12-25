// ui/homeArrival.js
// The moment the loading screen becomes Home (templates/loading.js). The painted valley behind both is the
// same, so the loading view comes to rest on exactly the place where Home draws it (`homeLandFrame`), and
// Lumi, flying low over it on her way to the header, wakes Home piece by piece: each one opens with a touch
// of light just after she has passed it (`wakeHome`). The bottom clouds rise last.
// Only translate, scale and opacity move, so nothing here fights the pieces' own transforms.
import { hermiteAt } from './lumiFlight.mjs';
import { passMoment } from './homeArrivalPlan.mjs';
import '../styles/home_arrival.css';

const PIECES = [
    '.hv-hello .greeting-emblem', '.hv-words :is(.hv-ribbon, .hv-road, .hv-next, .hv-medals)',
    '.hv-side :is(.hv-weather, .hv-clear, .hv-note, .campfire-home-pill, .hv-notes-more)',
    '.hv-edge .hv-orb', '.hv-tray-place > *', '.hv-heroes .home-party__hero', '.hv-sign', '.hv-cards > *'
].join(',');
const SPRING = 'cubic-bezier(.3, 1.45, .5, 1)';
const WAKING = 'is-lumi-waking';
const HEADER_WAITS = 'is-header-waiting';

/** Home's own drawing of the village, when Home is the page waiting behind the loading screen. */
export function homeLand() {
    const box = document.querySelector('#app-screen:not(.hidden) .hv > .greeting-sky .hv-land[data-hv-land="wide"], #app-screen:not(.hidden) .hv > .greeting-sky .hv-land[data-hv-land="tall"]')
        || document.querySelector('#app-screen:not(.hidden) .hv .hv-land:is([data-hv-land="wide"], [data-hv-land="tall"])');
    return box?.offsetWidth ? box : null;
}

/** The transform that lays the loading view (`view`, holding the picture `land`) exactly over Home's village, or null. */
export function homeLandFrame(view, land) {
    const home = homeLand()?.getBoundingClientRect();
    if (!home?.width || !land?.offsetWidth) return null;
    const [ox, oy] = getComputedStyle(view).transformOrigin.split(' ').map(parseFloat);
    const k = home.width / land.offsetWidth;
    return `matrix(${k}, 0, 0, ${k}, ${home.left - ox - k * (land.offsetLeft - ox)}, ${home.top - oy - k * (land.offsetTop - oy)})`;
}

/** The header's own opening may begin (ui/headerClock.js, called by the loading screen at its cue). */
export const releaseHeader = () => document.documentElement.classList.remove(HEADER_WAITS);

/**
 * Wakes Home along Lumi's flight. `keys` are the flight's points (ui/lumiFlight.mjs), `startIn` the ms until she
 * takes off, `from` the ms before which nothing shows, `cue` when the greeting's words begin, `flight` how long she flies. `lite`: weaker machines.
 */
export function wakeHome({ keys, startIn, from, cue, flight, lite = false }) {
    const land = homeLand();
    if (!land) return;
    const html = document.documentElement;
    const path = Array.from({ length: 33 }, (_, i) => { const t = flight * i / 32; const p = hermiteAt(keys, t); return { t: startIn + t, x: p.x, y: p.y }; });
    // Read every place first, then move anything: one layout for all of them.
    const places = [...land.closest('.hv-page').querySelectorAll(PIECES)].map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width && box.top < window.innerHeight);
    const clouds = [...document.querySelectorAll('#bottom-nav-bar .nav-button')].filter((el) => el.offsetWidth);
    const wide = window.innerWidth;

    html.classList.add(WAKING, HEADER_WAITS);
    const light = document.createElement('div');
    light.className = 'gcq-waking';
    light.setAttribute('aria-hidden', 'true');
    let below = 0;
    places.forEach(({ el, box }) => {
        const x = box.left + box.width / 2;
        const y = Math.min(box.top + box.height / 2, window.innerHeight - 12);
        // The words' column opens from its top, with the greeting; the rest as she passes.
        const at = !el.closest('.hv-words') ? passMoment(path, { x, y }, { from, wide }) : el.matches('.greeting-emblem') ? cue : cue + 420 + below++ * 170;
        const big = box.width > 220;
        el.animate([
            { opacity: 0, translate: big ? '0 22px' : '0 16px', scale: big ? 0.96 : 0.55 },
            { opacity: 1, offset: 0.4 },
            { opacity: 1, translate: '0 0', scale: 1 }
        ], { duration: big ? 760 : 620, delay: at, easing: big ? 'cubic-bezier(.2, .9, .25, 1.08)' : SPRING, fill: 'backwards' });
        if (lite) return;
        const size = Math.min(210, Math.max(box.width, box.height) * 1.5);
        light.insertAdjacentHTML('beforeend', `<i class="gcq-waking__touch" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size.toFixed(0)}px;animation-delay:${Math.max(0, at - 90).toFixed(0)}ms"></i>`);
        for (let i = 0; i < 2; i += 1) {
            const a = Math.random() * Math.PI * 2;
            light.insertAdjacentHTML('beforeend', `<i class="gcq-lumi-courier__mote" style="left:${(x + Math.cos(a) * box.width * 0.4).toFixed(0)}px;top:${(y + Math.sin(a) * box.height * 0.4).toFixed(0)}px;width:${(4 + Math.random() * 4).toFixed(1)}px;aspect-ratio:1;--drift:${(Math.cos(a) * 26).toFixed(0)}px;--fall:${(18 + Math.random() * 30).toFixed(0)}px;animation-delay:${(at + 60 + Math.random() * 160).toFixed(0)}ms"></i>`);
        }
    });
    document.body.append(light);

    // The clouds of the bottom bar come up together with her landing, one after another from the left.
    const landing = startIn + flight;
    clouds.forEach((el, i) => el.animate([{ opacity: 0, translate: '0 5.5rem' }, { opacity: 1, offset: 0.5 }, { opacity: 1, translate: '0 0' }],
        { duration: 820, delay: landing - 260 + i * 48, easing: 'cubic-bezier(.25, 1.25, .45, 1)', fill: 'backwards' }));
    if (clouds.length) document.getElementById('bottom-nav-bar').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: landing - 260, fill: 'backwards', easing: 'ease-out', pseudoElement: '::before' });

    setTimeout(() => { html.classList.remove(WAKING, HEADER_WAITS); light.remove(); }, landing + 2400);
}
