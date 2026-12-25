// ui/homeArrival.js
// The moment the loading screen becomes Home (templates/loading.js). The painted valley behind both is the
// same, so the loading view comes to rest on exactly the place where Home draws it (`homeLandFrame`). Lumi
// flies low over the empty valley to the header. Only when she has settled there does Home open, whatever the
// day brings: a wave of light runs out from her and each piece opens as it arrives (`wakeHome`). The bottom
// clouds rise last.
// Only translate, scale and opacity move, so nothing here fights the pieces' own transforms.
import { waveMoment } from './homeArrivalPlan.mjs';
import '../styles/home_arrival.css';

// What opens on its own; anything else on Home's first screen opens as one piece (`piecesOf`), so nothing new
// can be forgotten and stand there before Lumi has come.
const ALONE = [
    '.greeting-emblem', '.hv-ribbon', '.hv-medals > *', '.hv-road', '.hv-do > *', '.hv-side__top > *', '#home-reminders-container > *',
    '.hv-orb', '.hv-tray', '.home-party__hero', '.hv-sign', '.hv-flag', '.hv-bunting svg', '.hv-cards > *', '.hv-flow > *'
].join(',');
// The painted land and its life, and the greeting's words, which write themselves (styles/home_greeting.css).
const NOT_WOKEN = '.greeting-sky, .hv-life, .hr, .greeting-glint, .hv-more, .hv-earth, .greeting-title, .greeting-line, .hidden, [hidden], script, style';
const SPRING = 'cubic-bezier(.3, 1.45, .5, 1)';
const WAKING = 'is-lumi-waking';
/** On <html> while Home still waits for Lumi to settle. */
const HOLDS = 'is-lumi-on-her-way';
const HEADER_WAITS = 'is-header-waiting';

/** Home's own drawing of the village, when Home is the page waiting behind the loading screen. */
export function homeLand() {
    // The computer's Home and the phone's may both be in the page; only one is shown.
    return [...document.querySelectorAll('#app-screen:not(.hidden) .hv .hv-land:is([data-hv-land="wide"], [data-hv-land="tall"])')].find((el) => el.offsetWidth) || null;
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

/** Every piece below `root` that Lumi has to wake. */
function piecesOf(root, out = []) {
    if (root.matches(NOT_WOKEN)) return out;
    if (root.matches(ALONE)) { out.push(root); return out; }
    if (root.querySelector(ALONE) || root.matches('.hv-page, .hv, .horizons-grid')) [...root.children].forEach((el) => piecesOf(el, out));
    else out.push(root);
    return out;
}

const nameOf = (el, box) => `${el.className?.baseVal ?? el.className}|${Math.round(box.left / 12)}|${Math.round(box.top / 12)}`;

/**
 * Wakes Home from Lumi. `star` is where she settles ({ x, y }), `lands` the ms until she does: nothing of Home shows
 * before that. `lite`: weaker machines. `header`: the header is hers to open too (`releaseHeader`).
 */
export function wakeHome({ star, lands, lite = false, header = true }) {
    const land = homeLand();
    if (!land) return;
    const page = land.closest('.hv-page');
    const html = document.documentElement;
    const wide = window.innerWidth;
    const high = window.innerHeight;
    const began = performance.now();
    const known = new Set();

    html.classList.add(WAKING, HOLDS);
    if (header) html.classList.add(HEADER_WAITS);
    const light = document.createElement('div');
    light.className = 'gcq-waking';
    light.setAttribute('aria-hidden', 'true');

    const wake = (els) => {
        const now = performance.now() - began;
        // Read every place first, then move anything: one layout for all of them.
        const places = els.map((el) => ({ el, box: el.getBoundingClientRect(), placed: getComputedStyle(el).translate !== 'none' }))
            .filter(({ box }) => box.width && box.top < high && box.bottom > 0);
        places.forEach(({ el, box, placed }) => {
            const name = nameOf(el, box);
            const again = known.has(name);
            known.add(name);
            const x = Math.max(8, Math.min(wide - 8, box.left + box.width / 2));
            const y = Math.min(box.top + box.height / 2, high - 12);
            const at = waveMoment(star, { x, y }, { from: lands, wide, high });
            // Drawn anew by fresh data: it keeps its moment. Only just arrived: it opens softly now.
            let delay = at - now;
            if (delay < 0) { if (again) return; delay = 0; }

            if (el.matches('.hv-bunting svg')) {
                // The cord runs out from house to house a step ahead of its flags.
                const start = waveMoment(star, { x: box.left, y }, { from: lands, wide, high });
                const end = Math.max(start + 400, waveMoment(star, { x: box.right, y }, { from: lands, wide, high }));
                el.animate([{ clipPath: 'inset(-40% 100% -40% 0)' }, { clipPath: 'inset(-40% 0 -40% 0)' }],
                    { duration: end - start, delay: Math.max(0, start - now - 80), easing: 'linear', fill: 'backwards' });
                return;
            }
            const flag = el.matches('.hv-flag');
            const big = box.width > 220;
            const from0 = { opacity: 0, scale: flag ? 0.2 : big ? 0.96 : 0.55 };
            const to = { opacity: 1, scale: 1 };
            if (!placed && !flag) { from0.translate = big ? '0 22px' : '0 16px'; to.translate = '0 0'; }
            el.animate([from0, { opacity: 1, offset: 0.4 }, to],
                { duration: big ? 760 : 620, delay, easing: big ? 'cubic-bezier(.2, .9, .25, 1.08)' : SPRING, fill: 'backwards' });
            if (lite) return;
            const size = Math.min(210, Math.max(box.width, box.height) * 1.5);
            light.insertAdjacentHTML('beforeend', `<i class="gcq-waking__touch" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size.toFixed(0)}px;animation-delay:${Math.max(0, delay - 90).toFixed(0)}ms"></i>`);
            for (let i = 0; i < (flag ? 1 : 2); i += 1) {
                const a = Math.random() * Math.PI * 2;
                light.insertAdjacentHTML('beforeend', `<i class="gcq-lumi-courier__mote" style="left:${(x + Math.cos(a) * box.width * 0.4).toFixed(0)}px;top:${(y + Math.sin(a) * box.height * 0.4).toFixed(0)}px;width:${(4 + Math.random() * 4).toFixed(1)}px;aspect-ratio:1;--drift:${(Math.cos(a) * 26).toFixed(0)}px;--fall:${(18 + Math.random() * 30).toFixed(0)}px;animation-delay:${(delay + 60 + Math.random() * 160).toFixed(0)}ms"></i>`);
            }
        });
    };
    wake(piecesOf(page));
    document.body.append(light);

    // Home is drawn again as the school's data comes in: what is new waits for her too.
    const root = page.parentElement;
    const watch = new MutationObserver((changes) => {
        const fresh = new Set();
        changes.forEach(({ addedNodes }) => addedNodes.forEach((n) => {
            if (n.nodeType !== 1 || !n.isConnected || !n.closest('.hv-page') || n.closest(NOT_WOKEN)) return;
            const whole = n.closest(ALONE);
            if (!whole || whole === n) piecesOf(n).forEach((el) => fresh.add(el));
        }));
        if (fresh.size) wake([...fresh]);
    });
    watch.observe(root, { childList: true, subtree: true });

    // The clouds of the bottom bar come up last, one after another from the left.
    const clouds = [...document.querySelectorAll('#bottom-nav-bar .nav-button')].filter((el) => el.offsetWidth);
    clouds.forEach((el, i) => el.animate([{ opacity: 0, translate: '0 5.5rem' }, { opacity: 1, offset: 0.5 }, { opacity: 1, translate: '0 0' }],
        { duration: 820, delay: lands + 620 + i * 48, easing: 'cubic-bezier(.25, 1.25, .45, 1)', fill: 'backwards' }));
    if (clouds.length) document.getElementById('bottom-nav-bar').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: lands + 620, fill: 'backwards', easing: 'ease-out', pseudoElement: '::before' });

    // The greeting writes itself from the same moment (features/homeGreeting.js).
    setTimeout(() => { html.classList.remove(HOLDS); window.dispatchEvent(new Event('gcq:lumi-home')); }, lands);
    setTimeout(() => watch.disconnect(), lands + 1600);
    setTimeout(() => { html.classList.remove(WAKING, HEADER_WAITS); light.remove(); }, lands + 2800);
}
