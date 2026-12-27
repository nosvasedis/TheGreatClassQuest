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
    '.hv-orb', '.hv-tray', '.home-party__hero', '.hv-sign', '.hv-flag', '.hv-bunting svg', '.hv-cards > *', '.hv-flow > :not(.hv-notes)', '.hv-notes > *'
].join(',');
// The painted land and its life, and the greeting's words, which write themselves (styles/home_greeting.css).
const NOT_WOKEN = '.greeting-sky, .hv-life, .hh, .hh-ground, .hr, .greeting-glint, .hv-more, .hv-earth, .greeting-title, .greeting-line, .hidden, [hidden], script, style';
const SPRING = 'cubic-bezier(.3, 1.45, .5, 1)';
/** A piece comes to light at its own soft pace: the spring moves it, but never hurries its light (that would be a pop). */
const lightUp = (el, delay) => el.animate([{ opacity: 0 }, {}], { duration: 280, delay, easing: 'cubic-bezier(.3, .3, .5, 1)', fill: 'backwards' });
const WAKING = 'is-lumi-waking';
/** On <html> while Home still waits for Lumi to settle. */
const HOLDS = 'is-lumi-on-her-way';
/** ...and while her light crosses it: a redraw then would blink, so it waits (features/homeTurn.js#homeOpening). */
const CROSSES = 'is-lumi-crossing';
const LAST_PIECE_MS = 850;
const GLIDE_MS = 520;
/** The school's data keeps coming in for a while after Home has opened: so long it is still put in softly. */
const FOLLOW_MS = 6000;
// The header: what the edge of the light itself uncovers, and what opens as it passes.
const HEADER_DRAWN = '.gcq-title-wrap > h1, .gcq-swash, .gcq-header-trim';
const HEADER_PIECES = '.gcq-quote, .gcq-header-date .gcq-glyph-cell, .gcq-twinkle, .gcq-header-controls, .gcq-header-controls > *, .gcq-time-halo, .gcq-header-time .gcq-glyph-cell, .gcq-sunarc';

/** Home's own drawing of the village, when Home is the page waiting behind the loading screen. */
export function homeLand() {
    // The computer's Home and the phone's may both be in the page; only one is shown.
    return [...document.querySelectorAll('#app-screen:not(.hidden) .hv .hv-land:is([data-hv-land="wide"], [data-hv-land="tall"])')].find((el) => el.offsetWidth) || null;
}

/**
 * Where Home's village stands once everything round it has come to rest. The app, Home and its cards may all still be
 * growing into place behind the loading screen (each from a little under full size): measured as they stand, the valley
 * would come to rest too small, with a bare strip on either side. So: the layout's own place, and only the village's
 * own move (nearer when a class is open).
 */
function restingPlace(village) {
    let left = 0; let top = 0;
    for (let at = village; at; at = at.offsetParent) {
        left += at.offsetLeft + (at === village ? 0 : at.clientLeft);
        top += at.offsetTop + (at === village ? 0 : at.clientTop);
    }
    top -= village.closest('main')?.scrollTop || 0;
    const style = getComputedStyle(village);
    const own = new DOMMatrix(style.transform === 'none' ? '' : style.transform);
    const [ox, oy] = style.transformOrigin.split(' ').map(parseFloat);
    return { width: village.offsetWidth * own.a, left: left + ox * (1 - own.a) + own.e, top: top + oy * (1 - own.d) + own.f };
}

/** The transform that lays the loading view (`view`, holding the picture `land`) exactly over Home's village, or null. */
export function homeLandFrame(view, land) {
    const village = homeLand();
    const home = village && restingPlace(village);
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

const restless = (name) => /^(is-|has-|hidden$)/.test(name);
/** What a piece is, however often it is drawn anew: never where it stands or what it says at the moment. Only a note is its title. */
const nameOf = (el) => [el.tagName, el.id || el.dataset.morphKey || el.dataset.fold || (el.matches('.hv-note') && el.querySelector('b')?.textContent) || '', ...String(el.className?.baseVal ?? el.className).split(/\s+/).filter((c) => c && !restless(c)).slice(0, 2)].join('|');

/** Where a piece rests inside `root`, whatever is moving it just now (null for drawings, which have no such place). */
function restOf(el, root) {
    if (el.offsetTop === undefined) return null;
    let x = 0; let y = 0;
    for (let at = el; at && at !== root; at = at.offsetParent) { x += at.offsetLeft; y += at.offsetTop; }
    return { x, y };
}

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
    const pieces = []; // every piece she wakes: { el, name, at, rest }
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
    const crossing = glow.animate([{ transform: 'scale(0.05)' }, { transform: `scale(${full})` }], { duration: WAVE_MS, delay: lands, fill: 'backwards', easing: 'linear' });
    glow.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.75, offset: 0.55 }, { opacity: 0 }], { duration: WAVE_MS, delay: lands, fill: 'both' });
    flare.animate([{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.7)' }],
        { duration: 1100, delay: lands - 160, fill: 'both', easing: 'cubic-bezier(.3, .6, .4, 1)' });

    /** From where a piece stood to where it now stands, on top of whatever is moving it already: two changes in a row become one path. */
    const glideFrom = (el, from, to) => {
        const x = from.x - to.x; const y = from.y - to.y;
        if (Math.abs(x) + Math.abs(y) < 2) return;
        el.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], { duration: GLIDE_MS, easing: 'cubic-bezier(.3, .1, .2, 1)', composite: 'add' });
    };
    /** The strip the notes hang on, when it moves: what hangs on it adds only what is left of its own way. */
    let carried = null;
    const ownWay = (el, from) => (carried?.strip.contains(el) ? { x: from.x - carried.x, y: from.y - carried.y } : from);
    // One clock for everything: the light's own. A busy start of the app holds the light back, and with it every piece.
    const clock = () => (crossing.startTime === null ? 0 : document.timeline.currentTime - crossing.startTime);
    const wake = (els, root) => {
        const now = clock();
        // Read every place first, then move anything: one layout for all of them.
        const places = els.map((el) => ({ el, box: el.getBoundingClientRect(), placed: getComputedStyle(el).translate !== 'none', rest: restOf(el, root) }))
            .filter(({ box }) => box.width);
        places.forEach(({ el, box, placed, rest }) => {
            woken.add(el);
            const name = nameOf(el);
            const x = Math.max(8, Math.min(wide - 8, box.left + box.width / 2));
            const y = Math.max(8, Math.min(box.top + box.height / 2, high - 12));
            // Drawn anew by fresh data: it takes over the moment of the one it replaces, and goes on from there.
            const old = pieces.find((p) => p.name === name && !p.el.isConnected);
            const at = old ? old.at : Math.max(now, waveMoment(star, { x, y }, { from: lands, wide, high }));
            const delay = at - now;
            if (old) {
                if (old.rest && rest) glideFrom(el, ownWay(el, old.rest), rest);
                Object.assign(old, { el, rest });
                if (delay < -LAST_PIECE_MS) return;
            } else pieces.push({ el, name, at, rest, root });
            // Far below the screen nobody sees it open: it simply stands there.
            if (box.top > high * 1.3 || box.bottom < 0) return;
            // A badge that swings in by itself (features/homeGreeting.js) needs no second entrance.
            if (el.matches('.is-pill-arrive')) return;

            if (el.matches('.hv-bunting svg')) {
                // The cord runs out from house to house a step ahead of its flags.
                const start = waveMoment(star, { x: box.left, y }, { from: lands, wide, high });
                const end = Math.max(start + 400, waveMoment(star, { x: box.right, y }, { from: lands, wide, high }));
                el.animate([{ clipPath: 'inset(-40% 100% -40% 0)' }, { clipPath: 'inset(-40% 0 -40% 0)' }],
                    { duration: end - start, delay: start - now - 80, easing: 'linear', fill: 'backwards' });
                return;
            }
            const flag = el.matches('.hv-flag');
            const big = box.width > 220;
            const from0 = { scale: flag ? 0.2 : big ? 0.96 : 0.55 };
            const to = { scale: 1 };
            if (!placed && !flag) { from0.translate = big ? '0 22px' : '0 16px'; to.translate = '0 0'; }
            lightUp(el, delay);
            el.animate([from0, to],
                { duration: big ? 760 : 620, delay, easing: big ? 'cubic-bezier(.2, .9, .25, 1.08)' : SPRING, fill: 'backwards' });
            if (lite || old || box.top > high) return; // her touch falls on a piece once
            const size = Math.min(210, Math.max(box.width, box.height) * 1.5);
            light.insertAdjacentHTML('beforeend', `<i class="gcq-waking__touch" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size.toFixed(0)}px;animation-delay:${Math.max(0, delay - 90).toFixed(0)}ms"></i>`);
            for (let i = 0; i < (flag ? 1 : 2); i += 1) {
                const a = Math.random() * Math.PI * 2;
                light.insertAdjacentHTML('beforeend', `<i class="gcq-lumi-courier__mote" style="left:${(x + Math.cos(a) * box.width * 0.4).toFixed(0)}px;top:${(y + Math.sin(a) * box.height * 0.4).toFixed(0)}px;width:${(4 + Math.random() * 4).toFixed(1)}px;aspect-ratio:1;--drift:${(Math.cos(a) * 26).toFixed(0)}px;--fall:${(18 + Math.random() * 30).toFixed(0)}px;animation-delay:${(delay + 60 + Math.random() * 160).toFixed(0)}ms"></i>`);
            }
        });
    };
    // The golden cord the notes hang on is drawn by the stylesheet: it comes down as the light gets there.
    const wakeCord = () => {
        const cord = page.querySelector('#home-reminders-container');
        if (!cord || woken.has(cord)) return;
        const box = cord.getBoundingClientRect();
        if (!box.width) return;
        woken.add(cord);
        const delay = Math.max(0, waveMoment(star, { x: box.left, y: box.top }, { from: lands, wide, high }) - clock());
        cord.animate([{ clipPath: 'inset(0 -4px 100% -4px)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { clipPath: 'inset(0 -4px 0 -4px)', opacity: 1 }],
            { duration: 620, delay, easing: 'ease-out', fill: 'backwards', pseudoElement: '::before' });
    };
    wakeCord();
    wake(piecesOf(page), page);
    const bar = document.querySelector(header ? '#app-screen header.gcq-sky-header' : '#m-teacher-header');
    if (bar) {
        const drawn = [...bar.querySelectorAll(header ? HEADER_DRAWN : '.m-header__title-wrap, .m-header__trim')].map((el) => ({ el, box: el.getBoundingClientRect() })).filter(({ box }) => box.width);
        drawn.forEach(({ el, box }) => {
            const at = `at ${(star.x - box.left).toFixed(0)}px ${(star.y - box.top).toFixed(0)}px`;
            el.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${reach.toFixed(0)}px ${at})` }], { duration: WAVE_MS, delay: lands, fill: 'backwards', easing: 'linear' });
        });
    }
    // The header's parts, now and whenever one is drawn anew or arrives late (the day's saying, the minute, a button).
    const lightBar = () => {
        if (!bar) return;
        const now = clock();
        const parts = [...bar.querySelectorAll(header ? HEADER_PIECES : '.m-header__logo, .m-class-pill, .m-header__clock, .m-header__actions')].filter((el) => !woken.has(el))
            .map((el) => ({ el, box: el.getBoundingClientRect(), placed: getComputedStyle(el).translate !== 'none' })).filter(({ box }) => box.width);
        parts.forEach(({ el, box, placed }) => {
            woken.add(el);
            const pill = el.matches('.gcq-quote, .gcq-header-controls');
            // A pill opens where the light first touches it.
            const x = pill ? Math.max(box.left, Math.min(box.right, star.x)) : box.left + box.width / 2;
            const inside = !pill && el.closest('.gcq-header-controls');
            const at = waveMoment(star, { x, y: box.top + box.height / 2 }, { from: lands, wide, high }) + (inside ? 90 : 0);
            const name = nameOf(el);
            const old = pieces.some((p) => p.name === name && !p.el.isConnected);
            pieces.push({ el, name });
            // A letter of the clock or the date that changes later on has its own small roll (ui/headerClock.js).
            if (now > at && (old || el.matches('.gcq-glyph-cell'))) return;
            const start = { scale: pill ? '0.86 1' : 0.7 };
            const end = { scale: 1 };
            if (!placed) { start.translate = pill ? '-14px 0' : '0 5px'; end.translate = '0 0'; }
            lightUp(el, Math.max(0, at - now)); // what it glows up to stays the part's own
            el.animate([start, end], { id: 'gcq-lit', duration: pill ? 720 : 560, delay: Math.max(0, at - now), easing: pill ? 'cubic-bezier(.2, .8, .25, 1)' : SPRING, fill: 'backwards' });
        });
    };
    lightBar();
    document.body.append(light);

    // Home is brought up to date as the school's data comes in, whoever draws it: what is new waits for her too (or
    // opens softly once she has passed), so does what was there but folded away, and what has to make room glides.
    let stripRest = null; { const strip = page.querySelector('#home-reminders-container'); if (strip?.offsetWidth) stripRest = restOf(strip, page); }
    const follow = (records) => {
        const added = records.flatMap((r) => [...r.addedNodes]).filter((n) => n.nodeType === 1);
        const turning = !html.classList.contains(HOLDS) && page.querySelector('.is-home-turning'); // features/homeTurn.js moves it all itself
        // Read first, then move: what has to make room, and what was folded away and is back.
        const standing = pieces.filter((p) => p.rest && p.el.isConnected).map((p) => ({ p, to: p.el.offsetWidth ? restOf(p.el, p.root) : null }));
        standing.forEach(({ p, to }) => { if (to && p.away) woken.delete(p.el); });
        const fresh = piecesOf(page).filter((el) => {
            if (woken.has(el)) return false;
            // A piece that has only been cut up or put together differently is on show already; one put into a piece that stands is not.
            const isNew = added.some((n) => n.contains(el));
            const shown = pieces.some((p) => p.root === page && p.el !== el && p.el.isConnected && !p.away && ((!isNew && p.el.contains(el)) || el.contains(p.el)));
            if (shown || turning) { woken.add(el); return false; }
            return true;
        });
        // The strip the notes hang on moves as one, its cord with it.
        const strip = page.querySelector('#home-reminders-container'); const stripAt = strip?.offsetWidth ? restOf(strip, page) : null;
        const way = stripAt && stripRest && !turning ? { x: stripRest.x - stripAt.x, y: stripRest.y - stripAt.y } : { x: 0, y: 0 };
        carried = Math.abs(way.x) + Math.abs(way.y) >= 2 ? { strip, ...way } : null;
        if (carried) glideFrom(strip, stripRest, stripAt);
        stripRest = stripAt || stripRest;
        standing.forEach(({ p, to }) => {
            if (to && !p.away && !turning) glideFrom(p.el, ownWay(p.el, p.rest), to);
            p.away = !to;
            if (to) p.rest = to;
        });
        wakeCord();
        if (fresh.length) wake(fresh, page);
        carried = null;
        // Whatever has gone without a successor is gone: something new later on is not mistaken for it.
        for (let i = pieces.length - 1; i >= 0; i -= 1) if (pieces[i].root === page && !pieces[i].el.isConnected) pieces.splice(i, 1);
    };
    const watch = new MutationObserver(follow);
    watch.observe(page, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'data-state', 'data-no-line', 'data-no-names'] });
    const watchBar = new MutationObserver(lightBar);
    if (bar) watchBar.observe(bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });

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
    setTimeout(() => { watch.disconnect(); watchBar.disconnect(); }, lands + WAVE_MS + FOLLOW_MS);
    setTimeout(() => { html.classList.remove(WAKING); light.remove(); }, lands + 2800);
}
