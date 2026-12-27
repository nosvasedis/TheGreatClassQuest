// ui/wallpaperPortal.js
// The journey between Home and Projector Mode: one flight over one land.
//
// Home's village and the projector's land are two pictures of the same painted country, side by
// side (tools/home-art/valley.mjs and realm.mjs: the same hills, woods, month, hour and weather).
// Opening: Home's words step aside and the village itself, exactly where it stands, begins to
// move: the camera rises off to the right, past a few trees close by, over the woods and out to
// the lake, where it looks up and comes to rest. That land IS the wallpaper. Then the clock tower
// grows out of it. Closing flies the same way back and lands on Home.
//
// How it stays smooth: the flight lives on its own light "stage" laid over the page: a sky, the
// strip of land and the near trees, three layers in all. Every movement is a transform or an
// opacity that the browser runs off the main thread, on pictures unpacked beforehand. The heavy
// wallpaper and the app behind it are switched on or off only while the stage's opaque sky covers
// the screen, so neither a slow first paint nor a reflow is ever seen or felt.

import { quietly } from '../utils/runtimeMetrics.js';
import { currentVillagePicture, syncVillage } from '../features/homeScene.js';
import { villageSrc } from '../features/homeVillageArt.js';

const FULLSCREEN_WAIT_MS = 800;
/** A slow connection never holds the button: after this the flight starts with what is there. */
const PICTURES_WAIT_MS = 1600;
/** The land the camera flies to: without it there is no flight, only a fade. */
const LAND_WAIT_MS = 5000;

const FLIGHT_MS = 4400;
const RETURN_MS = 3900;
const EASE_FLIGHT = 'cubic-bezier(.46, 0, .2, 1)';
const EASE_SOFT = 'cubic-bezier(.3, .7, .3, 1)';

/**
 * The flight's moments, as shares of its length; closing runs the same score backwards. The sky is
 * opaque from `skyFull` to `skyEnd`, and what lies behind it changes over at `change`, in between.
 */
const SCORE = { leave: 0.03, landIn: 0.07, skyIn: 0.02, skyFull: 0.16, change: 0.29, skyEnd: 0.42, skyOut: 0.66 };

/** The pictures overlap by this share of their width; the village fades out within the second. */
const OVERLAP = 0.15;
const FADE = 0.105;
/**
 * Below the village lies its own meadow (tools/home-art/glade.mjs), as on Home; its place and height
 * are shares of the picture's width. Below the wallpaper's land, a mirrored strip for the first moments.
 */
const GLADE = { overlap: 0.04, height: 0.6 };
const FOOT = 0.45;

// The clock tower rises out of the land when the camera has come to rest, and sinks back first.
const TOWER_MS = 1700;
const TOWER_SINK_MS = 700;
const EASE_TOWER = 'cubic-bezier(.22, .9, .28, 1)';
const TOWER_RISE = [{ transform: 'translateY(112vh)' }, { transform: 'translateY(0)' }];

/** The wallpaper's own weather and big clouds. */
const SKY_EXTRAS = ['#wall-weather-fx', '#wall-parallax-clouds'];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const byId = (id) => document.getElementById(id);
const px = (n) => `${Math.round(n * 100) / 100}px`;

function prefersReducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function animate(el, keyframes, options) {
    if (!el || !el.animate) return null;
    return el.animate(keyframes, { fill: 'both', ...options });
}

function settle(animations) {
    return Promise.all(animations.filter(Boolean).map((a) => a.finished.catch(quietly('ui/wallpaperPortal.js'))));
}

function cancelAll(animations) {
    animations.forEach((a) => { try { a?.cancel(); } catch { /* already gone */ } });
}

/**
 * While the projector is full screen, Esc belongs to the projector: one press plays the closing
 * journey instead of the browser dropping out of full screen under it (holding Esc still leaves
 * full screen). Browsers without the Keyboard Lock API keep their own Esc.
 */
function lockEscape() {
    navigator.keyboard?.lock?.(['Escape']).catch(quietly('ui/wallpaperPortal.js'));
}

function unlockEscape() {
    try { navigator.keyboard?.unlock?.(); } catch { /* nothing locked */ }
}

/** Enters full screen and resolves once the new size is in place (or it was refused). */
export async function enterFullscreen() {
    const root = document.documentElement;
    if (!root.requestFullscreen || document.fullscreenElement) return;
    const changed = new Promise((resolve) => {
        document.addEventListener('fullscreenchange', resolve, { once: true });
        setTimeout(resolve, FULLSCREEN_WAIT_MS);
    });
    root.requestFullscreen().then(lockEscape, () => {});
    await changed;
    await nextFrames();
}

/** Leaves full screen and resolves once the page is back at its normal size. */
export async function leaveFullscreen() {
    unlockEscape();
    if (!document.fullscreenElement || !document.exitFullscreen) return;
    const changed = new Promise((resolve) => {
        document.addEventListener('fullscreenchange', resolve, { once: true });
        setTimeout(resolve, FULLSCREEN_WAIT_MS);
    });
    document.exitFullscreen().catch(quietly('ui/wallpaperPortal.js'));
    await changed;
    await nextFrames();
}

// ─── The pictures ───────────────────────────────────────────────────────────

function picture(src) {
    const img = new Image();
    img.src = src; img.alt = ''; img.draggable = false; img.decoding = 'async';
    return img;
}

/** The flight's pictures, kept by address so that they are fetched and unpacked only once. */
const ready = new Map();
function readyPicture(src) {
    if (!ready.has(src)) {
        const img = picture(src);
        ready.set(src, img);
        img.decode().catch(() => ready.delete(src)); // tried again next time
    }
    return ready.get(src);
}

/** Fetches the flight's pictures ahead of time (Home is at rest, or the projector button is under the pointer). */
export function warmPortal() {
    if (prefersReducedMotion()) return;
    const name = currentVillagePicture();
    const views = ['realm', 'grove', 'glade'].map((view) => villageSrc(view, name));
    [...ready.keys()].forEach((src) => { if (!views.includes(src)) ready.delete(src); });
    views.forEach(readyPicture);
}

/** True once the wallpaper's land is there to fly to. */
const landIsReady = (name) => Promise.race([
    readyPicture(villageSrc('realm', name)).decode().then(() => true, () => false),
    wait(LAND_WAIT_MS).then(() => false)
]);

/** The wallpaper's own land always carries its picture before anything is copied from it. */
function hangRealm(name) {
    const land = byId('wall-horizon').firstElementChild;
    if (land.querySelector('.hv-pic')) return;
    const img = readyPicture(villageSrc('realm', name)).cloneNode();
    img.className = 'hv-pic';
    land.dataset.hvPicture = name;
    land.prepend(img);
}

/** Resolves when every picture is unpacked and can be shown without a hitch, or when time is up. */
const unpacked = (pictures) => Promise.race([
    Promise.all(pictures.map((img) => img.decode().catch(quietly('ui/wallpaperPortal.js')))),
    wait(PICTURES_WAIT_MS)
]);

// ─── Where the land lies ────────────────────────────────────────────────────

/**
 * Home's village on screen, in viewport pixels, or null when Home isn't showing (or is scrolled
 * away, or a class is in view and Home shows its house from the inside): then the flight fades in
 * over it instead of leaving from the village.
 */
function measureVillage(vh) {
    const panel = document.querySelector('#about-tab:not(.hidden) .hv-page:not(.is-hh-inside) .greeting-panel');
    const land = panel?.querySelector('[data-hv-land="wide"] .hv-pic:last-of-type');
    const box = land?.getBoundingClientRect();
    if (!box || box.width < 300 || box.top > vh * 0.4 || box.bottom + box.height * FOOT < vh) return null;
    return { panel, box, src: land.currentSrc || land.src };
}

/** The wallpaper's own land at rest: the flight ends on it to the pixel. */
function measureRealm() {
    return byId('wall-horizon').firstElementChild.getBoundingClientRect();
}

/** Everything on Home's scene except its sky and land. */
function homeWords(village) {
    return village ? [...village.panel.children].filter((el) => !el.matches('.greeting-sky')) : [];
}

// ─── The stage ──────────────────────────────────────────────────────────────

/** One stretch of land and what lies below its foot: its meadow's picture, or its own once more (mirrored). */
function stretch(land, left, width, height, meadow = null) {
    const wrap = document.createElement('div');
    wrap.className = 'wp-stretch';
    Object.assign(wrap.style, { left: px(left), width: px(width), height: px(height) });
    if (meadow) {
        meadow.className = 'hv-pic wp-stretch__glade';
        Object.assign(meadow.style, { top: px(height - width * GLADE.overlap), height: px(width * GLADE.height) });
        wrap.append(land, meadow);
        return wrap;
    }
    const below = document.createElement('div');
    below.className = 'wp-stretch__foot';
    below.style.height = px(height * FOOT);
    const again = land.matches('img') ? land.cloneNode() : land.querySelector('.hv-pic')?.cloneNode();
    if (again) { again.style.height = px(height); below.append(again); }
    wrap.append(land, below);
    return wrap;
}

/** Puts every loop of the copy (the mill's sails, drifting clouds) at its original's moment. */
function syncLoops(from, to) {
    const a = from?.getAnimations?.({ subtree: true }) || [];
    const b = to?.getAnimations?.({ subtree: true }) || [];
    if (a.length === b.length) b.forEach((anim, i) => { if (a[i].currentTime != null) anim.currentTime = a[i].currentTime; });
}

/**
 * Builds the stage: the sky (the wallpaper's own, with Home's clouds), then the land (the village,
 * its right edge melting into the wallpaper's land beyond the woods), then the near trees.
 * Resolves once everything is unpacked and laid out, still unseen.
 */
async function buildStage(wallEl, vw, vh) {
    const village = measureVillage(vh);
    const name = currentVillagePicture();
    const horizon = byId('wall-horizon');
    const rest = measureRealm();
    const { width: W, height: H } = rest;

    const stage = document.createElement('div');
    const moods = [...wallEl.classList].filter((c) => c === 'is-night' || c.startsWith('weather-'));
    stage.className = ['wp-stage', ...moods].join(' ');
    stage.setAttribute('aria-hidden', 'true');

    const sky = document.createElement('div');
    sky.className = 'wp-sky';
    sky.innerHTML = '<div class="wall-sky"></div>';
    const homeClouds = village?.panel.querySelector('.wx-clouds--greeting');
    const clouds = homeClouds?.cloneNode(true);
    if (clouds) {
        const box = homeClouds.getBoundingClientRect();
        clouds.removeAttribute('data-wx-key');
        Object.assign(clouds.style, { inset: 'auto', left: px(box.left), top: px(box.top), width: px(box.width), height: px(box.height) });
        sky.append(clouds);
    }

    const camera = document.createElement('div');
    camera.className = 'wp-camera';
    const land = document.createElement('div');
    land.className = 'wp-land';
    const villagePic = picture(village?.src || villageSrc('wide', name));
    villagePic.className = 'hv-pic';
    const here = stretch(villagePic, 0, W, H, picture(villageSrc('glade', name)));
    here.classList.add('wp-stretch--village');
    here.style.setProperty('--wp-solid', `${(1 - OVERLAP) * 100}%`);
    here.style.setProperty('--wp-gone', `${(1 - OVERLAP + FADE) * 100}%`);
    const there = stretch(horizon.firstElementChild.cloneNode(true), W * (1 - OVERLAP), W, H);
    land.append(there, here);

    const grove = picture(villageSrc('grove', name));
    grove.className = 'wp-grove';
    camera.append(land, grove);
    stage.append(sky, camera);
    stage.style.opacity = '0.001';
    document.body.append(stage);
    await unpacked([villagePic, grove, ...land.querySelectorAll('img')]);
    syncLoops(homeClouds, clouds);
    syncLoops(horizon.firstElementChild, there.firstElementChild);

    // Without Home on screen the flight begins over the village, framed like the arrival.
    const from = village?.box || { left: rest.left, top: rest.top, width: W };
    const at = (left, top, scale) => `translate3d(${px(left)}, ${px(top)}, 0) scale(${Math.round(scale * 1e5) / 1e5})`;
    return {
        stage, sky, clouds, camera, land, grove, village,
        poses: [at(from.left, from.top, from.width / W), at(rest.left - W * (1 - OVERLAP), rest.top, 1)],
        groveRun: [px(vw * 1.04), px(-(grove.getBoundingClientRect().width || vw) * 1.04)]
    };
}

/**
 * The whole flight as one score, forwards or (`back`) backwards. All of it starts on the same
 * frame and none of it needs the main thread again.
 */
function fly(set, { duration, back = false }) {
    const all = { duration, direction: back ? 'reverse' : 'normal' };
    const { leave, landIn, skyIn, skyFull, skyEnd, skyOut } = SCORE;
    const hold = (frames) => frames.map(([offset, frame, easing]) => ({ offset, ...frame, ...(easing ? { easing } : {}) }));
    const [start, end] = set.poses;
    const [enter, exit] = set.groveRun;
    const see = (opacity) => ({ opacity });
    const move = (transform) => ({ transform });
    const moves = [
        // Leaving Home, its picture takes over unseen; from elsewhere the whole scene fades in.
        animate(set.stage, hold(set.village ? [[0, see(1)], [1, see(1)]] : [[0, see(0)], [skyFull, see(1)], [1, see(1)]]), all),
        animate(set.camera, hold(set.village ? [[0, see(0)], [landIn, see(1)], [1, see(1)]] : [[0, see(1)], [1, see(1)]]), all),
        animate(set.sky, hold([[0, see(set.village ? 0 : 1)], [skyIn, see(set.village ? 0 : 1)], [skyFull, see(1)], [skyEnd, see(1), 'ease-in-out'], [skyOut, see(0)], [1, see(0)]]), all),
        // The camera: across the land and, towards the end, up to the sky.
        animate(set.land, hold([[0, move(start)], [leave, move(start), EASE_FLIGHT], [1, move(end)]]), all),
        // Near trees sweep by almost twice as fast.
        animate(set.grove, hold([[0, move(`translate3d(${enter}, 0, 0)`)], [leave, move(`translate3d(${enter}, 0, 0)`), EASE_FLIGHT], [1, move(`translate3d(${exit}, 0, 0)`)]]), all),
        // Clouds are far away: they hardly move.
        animate(set.clouds, hold([[0, move('translate3d(0, 0, 0)')], [leave, move('translate3d(0, 0, 0)'), EASE_FLIGHT], [1, move('translate3d(-9vw, 2vh, 0)')]]), all)
    ];
    return moves.filter(Boolean);
}

/**
 * Everything that sits over the scene, as [element id, what is shown]. The tower rises and sinks;
 * the rest only fades, it never moves or resizes. The ribbon fades inside its container, which keeps its own
 * opacity (it stays hidden until the day's quote has loaded).
 */
const FOREGROUND = [
    ['wall-center-hub', (el) => el],
    ['wall-quote-container', (el) => el.firstElementChild],
    ['wall-remote', (el) => el],
    ['wall-floating-area', (el) => el],
    ['wall-timer-overlay', (el) => el]
];

function foreground() {
    return FOREGROUND.map(([id, pick]) => {
        const el = byId(id);
        return el ? pick(el) : null;
    });
}

/** The wallpaper's weather and big clouds. */
function skyExtras(wallEl) {
    return SKY_EXTRAS.map((sel) => wallEl.querySelector(sel));
}

/** Keeps elements invisible (without touching their inline styles) until cancelled. */
function holdHidden(elements) {
    return elements.map((el) => animate(el, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }));
}

/**
 * Plays the opening. The wallpaper element must already be visible (no `hidden`) and this must
 * be called straight from the button press so full screen counts as user-initiated.
 * `onCovered` runs once the stage covers the whole screen (Home is out of sight from then on).
 * Resolves when the scene is at rest.
 */
export async function playPortalOpen(wallEl, { onCovered } = {}) {
    const [hub, ribbon, remote, floating, timer] = foreground();
    const extras = skyExtras(wallEl);
    // The wallpaper stays out of sight until the stage covers the whole screen.
    wallEl.style.visibility = 'hidden';
    const holds = holdHidden([hub, ribbon, remote, floating, timer, ...extras]);

    await enterFullscreen();
    await Promise.race([syncVillage(), wait(PICTURES_WAIT_MS)]);

    const name = currentVillagePicture();
    const landed = await landIsReady(name);
    if (landed) hangRealm(name);
    if (!landed || prefersReducedMotion()) {
        wallEl.style.visibility = '';
        cancelAll(holds);
        const fade = animate(wallEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
        await settle([fade]);
        onCovered?.();
        cancelAll([fade]);
        return;
    }

    // 1. The stage is laid out, unseen, with the village exactly where it stands on Home.
    const set = await buildStage(wallEl, window.innerWidth, window.innerHeight);
    wallEl.classList.add('is-journeying');
    await nextFrames();

    // 2. Off we go. Home's words step aside while its land already begins to move.
    const words = homeWords(set.village).map((el) => animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: FLIGHT_MS * SCORE.landIn, easing: 'ease-out' }));
    const flight = fly(set, { duration: FLIGHT_MS });
    await wait(FLIGHT_MS * SCORE.change);
    // Behind the opaque sky the wallpaper takes the place of the app.
    wallEl.style.visibility = '';
    onCovered?.();
    const weather = extras.map((el) => animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 1400, delay: FLIGHT_MS * (SCORE.skyEnd - SCORE.change), easing: 'ease-out' }));
    await settle(flight);

    // 3. The camera has come to rest on the wallpaper's own land: the stage goes, nothing changes.
    wallEl.classList.remove('is-journeying');
    await nextFrames();
    set.stage.remove();
    cancelAll(flight);
    // The clock tower grows up out of the land first; everything else then fades in around it.
    const tower = animate(hub, TOWER_RISE, { duration: TOWER_MS, easing: EASE_TOWER });
    const arrive = [[ribbon, 1000, 800], [timer, 1000, 800], [remote, 1100, 600]].map(([el, delay, ms]) => animate(el, [
        { opacity: 0 },
        { opacity: 1 }
    ], { duration: ms, delay, easing: EASE_SOFT }));
    arrive.push(animate(floating, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 }));
    cancelAll(holds);
    await settle([...arrive, ...weather]);
    await settle([tower]);
    cancelAll([...arrive, ...weather, tower]);
    // Home (under the projector now) is whole again for when the projector closes.
    cancelAll(words);
}

/**
 * Plays the closing and leaves the wallpaper invisible. Resolves with a cleanup that the
 * caller runs once the wallpaper is `hidden`.
 */
export async function playPortalClose(wallEl, { onWake } = {}) {
    if (prefersReducedMotion()) {
        await leaveFullscreen();
        onWake?.();
        const fade = animate(wallEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in' });
        await settle([fade]);
        return () => cancelAll([fade]);
    }

    // 1. The tower sinks back into the land and everything around it bows out while full screen is
    // left, so the flight plays at its final size.
    const [hub, ...around] = foreground();
    const bows = [...around, ...skyExtras(wallEl)].map((el) => animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in' }));
    bows.push(animate(hub, [...TOWER_RISE].reverse(), { duration: TOWER_SINK_MS, easing: 'cubic-bezier(.5, 0, .85, .45)' }));
    await Promise.all([leaveFullscreen(), wait(TOWER_SINK_MS)]);
    onWake?.();
    if (await landIsReady(currentVillagePicture())) hangRealm(currentVillagePicture());
    await nextFrames();

    // 2. The stage is laid out over the wallpaper, unseen, its land lying exactly on the wallpaper's.
    const set = await buildStage(wallEl, window.innerWidth, window.innerHeight);
    const words = homeWords(set.village);
    const wordsHold = holdHidden(words);
    wallEl.classList.add('is-journeying');
    await nextFrames();

    // 3. The same flight backwards; the wallpaper goes while the sky is opaque, and the village
    // comes to rest where it stands on Home.
    const flight = fly(set, { duration: RETURN_MS, back: true });
    await wait(RETURN_MS * (1 - SCORE.change));
    wallEl.style.visibility = 'hidden';
    await wait(RETURN_MS * (SCORE.change - SCORE.landIn));
    const wordsIn = words.map((el) => animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out' }));
    cancelAll(wordsHold);
    await settle(flight);
    set.stage.remove();
    settle(wordsIn).then(() => cancelAll(wordsIn));

    return () => {
        cancelAll([...bows, ...flight]);
        wallEl.style.visibility = '';
        wallEl.classList.remove('is-journeying');
    };
}
