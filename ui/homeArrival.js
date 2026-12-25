// ui/homeArrival.js
// The moment the loading screen becomes Home (templates/loading.js). The painted valley behind both is the
// same, so the loading view comes to rest on exactly the place where Home draws it (`homeLandFrame`). Lumi
// flies low over the empty valley to the header, which is still only sky. As she settles there and sets off round
// a title nobody can see yet, a light spreads from her, and whatever it reaches glows into being (`wakeHome`):
// the title, the header's cord, pills, date and clock, and all of Home, whatever the day brings.
// Only translate, scale and opacity move, so nothing here fights the pieces' own transforms.
import { WAVE_MS, waveMoment } from './homeArrivalPlan.mjs';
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
/** ...and while her light crosses it: a redraw then would blink, so it waits (features/homeTurn.js#homeOpening). */
const CROSSES = 'is-lumi-crossing';
const LAST_PIECE_MS = 850;
// The header: what the edge of the light itself uncovers, and what opens as it passes.
const HEADER_DRAWN = '.gcq-title-wrap > h1, .gcq-swash, .gcq-header-trim';
const HEADER_PIECES = '.gcq-quote, .gcq-header-date .gcq-glyph-cell, .gcq-twinkle, .gcq-header-controls, .gcq-header-controls > *, .gcq-time-halo, .gcq-header-time .gcq-glyph-cell, .gcq-sunarc';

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
 * before that. `lite`: weaker machines. `header`: the computer's header is hers to open too.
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
    const woken = new WeakSet();

    html.classList.add(WAKING, HOLDS);
    const light = document.createElement('div');
    light.className = 'gcq-waking';
    light.setAttribute('aria-hidden', 'true');
    // The light itself: it leaves her as she settles, and its edge is what `waveMoment` counts by.
    const reach = Math.hypot(wide, high);
    const glow = document.createElement('i');
    glow.className = 'gcq-waking__light';
    glow.style.cssText = `left:${star.x}px;top:${star.y}px`;
    const flare = document.createElement('i');
    flare.className = 'gcq-waking__flare';
    flare.style.cssText = glow.style.cssText;
    light.append(glow, flare);
    const full = reach * 2 / 480 / 0.86; // 480 px wide, its edge at 86%
    glow.animate([{ transform: 'scale(0.05)' }, { transform: `scale(${full})` }], { duration: WAVE_MS, delay: lands, fill: 'backwards', easing: 'linear' });
    glow.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.75, offset: 0.55 }, { opacity: 0 }], { duration: WAVE_MS, delay: lands, fill: 'both' });
    flare.animate([{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.7)' }],
        { duration: 1100, delay: lands - 160, fill: 'both', easing: 'cubic-bezier(.3, .6, .4, 1)' });

    const wake = (els) => {
        const now = performance.now() - began;
        // Read every place first, then move anything: one layout for all of them.
        const places = els.map((el) => ({ el, box: el.getBoundingClientRect(), placed: getComputedStyle(el).translate !== 'none' }))
            .filter(({ box }) => box.width && box.top < high && box.bottom > 0);
        places.forEach(({ el, box, placed }) => {
            woken.add(el);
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
    const bar = document.querySelector(header ? '#app-screen header.gcq-sky-header' : '#m-teacher-header');
    if (bar) {
        const drawn = [...bar.querySelectorAll(header ? HEADER_DRAWN : '.m-header__title-wrap, .m-header__trim')].map((el) => ({ el, box: el.getBoundingClientRect() })).filter(({ box }) => box.width);
        const parts = [...bar.querySelectorAll(header ? HEADER_PIECES : '.m-header__logo, .m-class-pill, .m-header__clock, .m-header__actions')].map((el) => ({ el, box: el.getBoundingClientRect(), placed: getComputedStyle(el).translate !== 'none' })).filter(({ box }) => box.width);
        drawn.forEach(({ el, box }) => {
            const at = `at ${(star.x - box.left).toFixed(0)}px ${(star.y - box.top).toFixed(0)}px`;
            el.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${reach.toFixed(0)}px ${at})` }], { duration: WAVE_MS, delay: lands, fill: 'backwards', easing: 'linear' });
        });
        parts.forEach(({ el, box, placed }) => {
            const pill = el.matches('.gcq-quote, .gcq-header-controls');
            // A pill opens where the light first touches it.
            const x = pill ? Math.max(box.left, Math.min(box.right, star.x)) : box.left + box.width / 2;
            const inside = !pill && el.closest('.gcq-header-controls');
            const at = waveMoment(star, { x, y: box.top + box.height / 2 }, { from: lands, wide, high }) + (inside ? 90 : 0);
            const start = { opacity: 0, scale: pill ? '0.86 1' : 0.7 };
            const end = { opacity: 1, scale: 1 };
            if (!placed) { start.translate = pill ? '-14px 0' : '0 5px'; end.translate = '0 0'; }
            // Only `opacity: 0` is ours: what it glows up to stays the part's own.
            delete end.opacity;
            el.animate([start, end], { id: 'gcq-lit', duration: pill ? 720 : 560, delay: at, easing: pill ? 'cubic-bezier(.2, .8, .25, 1)' : SPRING, fill: 'backwards' });
        });
    }
    document.body.append(light);

    // Home is brought up to date as the school's data comes in: what is new waits for her too, and so does what was
    // there but folded away (a note that comes out must not stand in the valley before her).
    const watch = new MutationObserver(() => {
        const fresh = piecesOf(page).filter((el) => !woken.has(el));
        if (fresh.length) wake(fresh);
    });
    watch.observe(page, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'data-state'] });

    // The phone island includes its own background and selection marker. Raise it as one piece.
    const dock = !header && document.getElementById('m-teacher-dock');
    if (dock?.offsetWidth) {
        const box = dock.getBoundingClientRect();
        const delay = waveMoment(star, { x: box.left + box.width / 2, y: box.top }, { from: lands, wide, high });
        dock.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }],
            { id: 'gcq-lit', duration: 540, delay, easing: 'cubic-bezier(.2, .85, .3, 1.08)', fill: 'backwards' });
    }

    // The clouds of the bottom bar come up as the light reaches them.
    const clouds = [...document.querySelectorAll('#bottom-nav-bar .nav-button')].filter((el) => el.offsetWidth);
    clouds.forEach((el) => el.animate([{ opacity: 0, translate: '0 5.5rem' }, { opacity: 1, offset: 0.5 }, { opacity: 1, translate: '0 0' }],
        { duration: 820, delay: waveMoment(star, { x: el.offsetLeft + el.offsetWidth / 2, y: high }, { from: lands, wide, high }), easing: 'cubic-bezier(.25, 1.25, .45, 1)', fill: 'backwards' }));
    if (clouds.length) document.getElementById('bottom-nav-bar').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: lands + WAVE_MS * 0.4, fill: 'backwards', easing: 'ease-out', pseudoElement: '::before' });

    // The greeting writes itself from the same moment (features/homeGreeting.js).
    // Counted on the animations' own clock, so a busy start of the app cannot pull the two apart.
    let settled = false;
    const settle = () => {
        if (settled) return;
        settled = true;
        html.classList.replace(HOLDS, CROSSES);
        window.dispatchEvent(new Event('gcq:lumi-home'));
        setTimeout(() => {
            html.classList.remove(CROSSES);
            window.dispatchEvent(new Event('gcq:home-open'));
        }, lands + WAVE_MS - greetingAt + LAST_PIECE_MS);
    };
    const greeting = !header && page.querySelector('.hv-words')?.getBoundingClientRect();
    const greetingAt = greeting ? waveMoment(star, { x: greeting.left + greeting.width / 2, y: greeting.top }, { from: lands, wide, high }) : lands;
    glow.animate([{ offset: 0 }, { offset: 1 }], { duration: greetingAt }).finished.then(settle, settle);
    setTimeout(settle, lands + 2500);
    setTimeout(() => watch.disconnect(), lands + 1800);
    setTimeout(() => { html.classList.remove(WAKING); light.remove(); }, lands + 2800);
}
