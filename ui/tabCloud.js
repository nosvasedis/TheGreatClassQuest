// ui/tabCloud.js
// Changing tab: a cloud in the chosen tab's own colour sweeps in from its side of the bottom bar,
// closes over the page, and opens again with the new tab inside it (ui/tabs/navigation.js#showTab).
//
// Kept light on purpose. The clouds' light and shade is drawn once per window size, in grey, on
// small canvases; a tab change only tints them. After that whole layers move with transform and
// opacity, which the browser runs apart from the page's own work, so the cloud keeps gliding while
// the new tab is being drawn behind it. Only an empty holder stays on the page afterwards.
import '../styles/tab_cloud.css';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { CLOUD_TIMES, cloudLayers, cloudPaints, cloudShape, enterMove, openMove } from './tabCloudCore.mjs';
import { navIconSvg } from './navIcons.mjs';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** After the next frame has been laid out and painted, not merely asked for. */
const nextPaint = () => new Promise((resolve) => {
    // A frame may never come (window hidden behind another): never wait on one for long.
    const late = setTimeout(resolve, 400);
    requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); resolve(); }, 0));
});

const isLite = () => ['gcq-lite', 'gcq-mobile'].some((name) => document.body.classList.contains(name)) || detectLowPowerTier();
const stage = () => document.getElementById('app-screen');

/** Clouds come and go inside one empty holder: taking an element out of #app-screen itself makes the browser restyle the whole page. */
function holder() {
    let el = document.getElementById('tab-cloud-holder');
    if (!el) {
        el = document.createElement('div');
        el.id = 'tab-cloud-holder';
        el.setAttribute('aria-hidden', 'true');
        el.dataset.qrIgnore = '';
        stage().append(el);
    }
    return el;
}

// ---------- The pictures ----------

let art = null; // { key, lite, width, height, shapes: { left: { box, canvas, ink } } }

function newCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    return canvas;
}

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };

/** One cloud in greys: mid grey takes the tab's colour as it is, lighter is light, darker is shade. */
function drawShape(name, width, height, longest) {
    const { box, body, puffs } = cloudShape(name, width, height);
    const k = Math.min(1, longest / Math.max(box.w, box.h));
    const canvas = newCanvas(box.w * k, box.h * k);
    const ctx = canvas.getContext('2d');
    ctx.scale(k, k);
    // The outline first, all of it cloud.
    ctx.fillStyle = 'rgb(140,140,140)';
    ctx.beginPath();
    ctx.ellipse(body.x, body.y, body.rx, body.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    puffs.forEach(({ x, y, r }) => circle(ctx, x, y, r));
    // Then each puff: lit on its crown, melting into the cloud below it, with a soft shade
    // falling on the cloud behind.
    ctx.globalCompositeOperation = 'source-atop';
    for (const { x, y, r, light } of puffs) {
        const halo = ctx.createRadialGradient(x, y - r * 0.12, r * 0.7, x, y - r * 0.12, r * 1.32);
        halo.addColorStop(0, 'rgba(92,92,92,.3)');
        halo.addColorStop(0.45, 'rgba(92,92,92,.2)');
        halo.addColorStop(1, 'rgba(92,92,92,0)');
        ctx.fillStyle = halo;
        circle(ctx, x, y - r * 0.12, r * 1.32);
        const crown = ctx.createLinearGradient(x - r * 0.3, y - r, x + r * 0.18, y + r * 0.9);
        const top = Math.round(196 + light * 44);
        crown.addColorStop(0, `rgb(${top},${top},${top})`);
        crown.addColorStop(0.32, 'rgba(184,184,184,.96)');
        crown.addColorStop(0.62, 'rgba(158,158,158,.62)');
        crown.addColorStop(1, 'rgba(142,142,142,0)');
        ctx.fillStyle = crown;
        circle(ctx, x, y, r);
    }
    // Light from above, shade at the foot, over the whole heap.
    const fall = ctx.createLinearGradient(0, 0, 0, box.h);
    fall.addColorStop(0, 'rgba(255,255,255,.3)');
    fall.addColorStop(0.42, 'rgba(255,255,255,0)');
    fall.addColorStop(0.62, 'rgba(70,70,70,0)');
    fall.addColorStop(1, 'rgba(70,70,70,.32)');
    ctx.fillStyle = fall;
    ctx.fillRect(0, 0, box.w, box.h);
    // A thin line of light along every upper edge.
    const rim = newCanvas(canvas.width, canvas.height);
    const rimCtx = rim.getContext('2d');
    rimCtx.drawImage(canvas, 0, 0);
    rimCtx.globalCompositeOperation = 'source-in';
    rimCtx.fillStyle = '#fff';
    rimCtx.fillRect(0, 0, rim.width, rim.height);
    rimCtx.globalCompositeOperation = 'destination-out';
    rimCtx.drawImage(canvas, 0, Math.max(1.5, canvas.height * 0.006));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.6;
    ctx.drawImage(rim, 0, 0);
    return { box, canvas };
}

const LONGEST = { full: { left: 860, right: 860, heart: 520, wisp: 260 }, lite: { left: 480, right: 480, heart: 320, wisp: 160 } };

function currentArt() {
    const lite = isLite();
    const width = window.innerWidth;
    const height = window.innerHeight;
    const key = `${width}x${height}${lite ? 'l' : ''}`;
    if (art?.key !== key) {
        art = { key, lite, width, height, shapes: {} };
        spare = null;
    }
    return art;
}

function shapeArt(from, name) {
    from.shapes[name] ||= drawShape(name, from.width, from.height, LONGEST[from.lite ? 'lite' : 'full'][name]);
    return from.shapes[name];
}

const shapeNames = (lite) => [...new Set(cloudLayers({ lite }).map((layer) => layer.shape))];

let resizeTimer = 0;
function watchWindowSize() {
    if (resizeTimer) return;
    resizeTimer = 1;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(prepareTabCloud, 900);
    });
}

/** Draws the grey clouds ahead of the first tab change, a piece at a time, while nothing else is going on. */
export function prepareTabCloud() {
    watchWindowSize();
    holder();
    idle(() => document.querySelectorAll('.app-tab').forEach((tab) => tabLook(tab.id)));
    const step = () => {
        const now = currentArt();
        const name = shapeNames(now.lite).find((shape) => !now.shapes[shape]);
        if (!name) return;
        shapeArt(now, name);
        idle(step);
    };
    idle(step);
}

function idle(job) {
    if (window.requestIdleCallback) window.requestIdleCallback(job, { timeout: 4000 });
    else setTimeout(job, 60);
}

const looks = new Map(); // tab id (and 'night') -> { paints, icon }
const isNight = () => document.body.classList.contains('night-mode');

/**
 * The colours and the icon are the bar's own, as its cloud wears them when chosen. They are read
 * from a hidden twin of the button, ahead of time: asking for them in the middle of a tab change
 * would make the browser restyle the whole page first.
 */
function tabLook(tabId) {
    const night = isNight();
    const key = `${tabId}${night ? ' night' : ''}`;
    const known = looks.get(key);
    if (known) return known;
    const button = document.querySelector(`#bottom-nav-bar .nav-button[data-tab="${tabId}"]`)
        || document.querySelector(`.m-more-item[data-tab="${tabId}"]`);
    let from = '';
    let to = '';
    if (button) {
        const twin = button.cloneNode(false);
        twin.removeAttribute('data-tab');
        twin.removeAttribute('id');
        twin.classList.add('active');
        twin.style.display = 'none';
        button.parentElement.append(twin);
        const style = getComputedStyle(twin);
        from = style.getPropertyValue('--nav-from').trim();
        to = style.getPropertyValue('--nav-to').trim();
        twin.remove();
    }
    const look = {
        paints: cloudPaints(from, to, { night }),
        icon: button?.querySelector('i.fas')?.className.match(/\bfa-(?!fw\b)[a-z0-9-]+/)?.[0] || 'fa-cog'
    };
    looks.set(key, look);
    return look;
}

// ---------- One cloud on the page ----------

let spare = null; // the last cloud's canvases, used again by the next one
const clouds = []; // back to front; the last one is the cloud of the tab chosen last

function buildCloud() {
    const from = currentArt();
    if (spare) {
        const again = spare;
        spare = null;
        return again;
    }
    const root = document.createElement('div');
    root.className = 'tab-cloud';
    const layers = cloudLayers({ lite: from.lite }).map((layer) => {
        const { box, canvas: grey } = shapeArt(from, layer.shape);
        const canvas = newCanvas(grey.width, grey.height);
        canvas.className = 'tab-cloud__layer';
        canvas.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
        root.append(canvas);
        return { ...layer, canvas, grey };
    });
    const light = document.createElement('div');
    light.className = 'tab-cloud__light';
    const badge = document.createElement('div');
    badge.className = 'tab-cloud__icon';
    badge.append(document.createElement('i'));
    root.append(light, badge);
    return { key: from.key, width: from.width, height: from.height, root, layers, light, badge };
}

function tint(cloud, tabId) {
    const { paints, icon } = tabLook(tabId);
    for (const { canvas, grey, tone } of cloud.layers) {
        const ctx = canvas.getContext('2d');
        const paint = ctx.createLinearGradient(0, 0, 0, canvas.height);
        paint.addColorStop(0.08, paints[tone][0]);
        paint.addColorStop(0.92, paints[tone][1]);
        ctx.globalCompositeOperation = 'copy';
        ctx.fillStyle = paint;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'hard-light';
        ctx.drawImage(grey, 0, 0);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(grey, 0, 0);
    }
    const customSvg = navIconSvg(tabId, { className: 'gcq-nico tab-cloud__svg' });
    if (customSvg) {
        cloud.badge.innerHTML = customSvg;
    } else {
        cloud.badge.innerHTML = `<i class="fas ${icon}"></i>`;
    }
    cloud.badge.style.setProperty('--tab-cloud-ink', paints.full[1]);
}

function play(cloud, el, keyframes, options) {
    const animation = el.animate(keyframes, { fill: 'both', ...options });
    cloud.moves.push(animation);
    return animation;
}

function sweepIn(cloud) {
    const moves = cloud.layers.map((layer) => {
        const { delay, keyframes } = enterMove(layer, cloud.side, cloud.width, cloud.height);
        return play(cloud, layer.canvas, keyframes, { duration: CLOUD_TIMES.enter, delay, easing: 'cubic-bezier(0.24, 0.72, 0.28, 1)' });
    });
    play(cloud, cloud.light, [{ opacity: 0, transform: 'scale(0.5)' }, { opacity: 0.55, transform: 'scale(0.8)' }], { duration: 260, delay: CLOUD_TIMES.cover - 90, easing: 'ease-out' });
    play(cloud, cloud.badge, [{ opacity: 0, transform: 'scale(0.55)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 240, delay: CLOUD_TIMES.cover - 110, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' });
    return moves[0];
}

function partOpen(cloud) {
    const timing = { duration: CLOUD_TIMES.open, easing: 'cubic-bezier(0.3, 0.35, 0.3, 1)' };
    const last = cloud.layers.map((layer) => play(cloud, layer.canvas, openMove(layer, cloud.side, cloud.width, cloud.height).keyframes, timing)).at(-1);
    play(cloud, cloud.light, [{ opacity: 0.55, transform: 'scale(0.8)' }, { opacity: 0.8, transform: 'scale(1.25)', offset: 0.28 }, { opacity: 0, transform: 'scale(2.1)' }], { duration: CLOUD_TIMES.open, easing: 'ease-out' });
    play(cloud, cloud.badge, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 260, easing: 'ease-in' });
    return last;
}

function takeAway(cloud) {
    const at = clouds.indexOf(cloud);
    if (at >= 0) clouds.splice(at, 1);
    if (!cloud.root.isConnected) return;
    cloud.root.remove();
    if (!clouds.length) {
        delete stage().dataset.tabCloud;
        sayGone?.();
        sayGone = null;
    }
    cloud.moves.forEach((animation) => animation.cancel());
    cloud.root.classList.remove('is-open');
    if (cloud.key === art?.key) spare = { key: cloud.key, width: cloud.width, height: cloud.height, root: cloud.root, layers: cloud.layers, light: cloud.light, badge: cloud.badge };
}

// ---------- The show ----------

let opening = Promise.resolve();
let sayOpening = null;

/** Resolves when no cloud hides the page: at once, or as the cloud starts to open. */
export const whenCloudOpens = () => opening;

let gone = Promise.resolve();
let sayGone = null;

/** Resolves when the last cloud has left the page: at once when there is none. */
export const whenCloudsGone = () => gone;

/** True while a cloud hides the page or is on its way over it. */
export const isTabCloudCovering = () => stage()?.dataset.tabCloud === 'closing';

/**
 * Plays the cloud for `tabId`. `arrive` puts the new tab on the page and draws it; it runs once
 * the page is covered. A newer call takes over at once: its cloud goes over this one, and only the
 * newest `arrive` runs. Resolves when the new tab can be read (or a newer choice took over).
 */
export async function playTabCloud({ tabId, side, arrive }) {
    const newest = clouds.at(-1);
    // Tapping faster than clouds can travel: the one on its way changes colour and goes there instead.
    if (clouds.length > 1 && newest.phase === 'in') {
        newest.arrive = arrive;
        tint(newest, tabId);
        return newest.done;
    }
    const cloud = Object.assign(buildCloud(), { side, arrive, phase: 'in', moves: [] });
    tint(cloud, tabId);
    clouds.push(cloud);
    if (!sayGone) gone = new Promise((resolve) => { sayGone = resolve; });
    if (!sayOpening) opening = new Promise((resolve) => { sayOpening = resolve; });
    stage().dataset.tabCloud = 'closing';
    holder().append(cloud.root);
    cloud.done = perform(cloud);
    return cloud.done;
}

async function perform(cloud) {
    const isNewest = () => clouds.at(-1) === cloud;
    try {
        const lead = sweepIn(cloud);
        // Counted from the first frame really shown, so a slow start never leaves a gap.
        await Promise.race([lead.ready, wait(700)]);
        await wait(CLOUD_TIMES.cover);
        if (!isNewest()) return;
        cloud.phase = 'closed';
        clouds.slice(0, -1).forEach(takeAway);
        const drawn = Promise.resolve(cloud.arrive()).catch((error) => { console.error('Tab could not be drawn:', error); });
        await Promise.all([Promise.race([drawn, wait(CLOUD_TIMES.maxHold)]), wait(CLOUD_TIMES.minHold)]);
        // The new page's first layout is the heavy part: over before the cloud moves again.
        await nextPaint();
        if (!isNewest()) return;
        cloud.phase = 'open';
        const last = partOpen(cloud);
        sayOpening?.();
        sayOpening = null;
        Promise.race([last.finished.catch(() => {}), wait(CLOUD_TIMES.open + 400)]).then(() => takeAway(cloud));
        await wait(CLOUD_TIMES.readable);
        cloud.root.classList.add('is-open');
        if (isNewest()) stage().dataset.tabCloud = 'open';
        await drawn;
    } catch (error) {
        // Never leave the page covered, whatever went wrong.
        console.error('Tab cloud stopped:', error);
        if (!isNewest() && clouds.includes(cloud)) return;
        [...clouds].forEach(takeAway);
        sayOpening?.();
        sayOpening = null;
    }
}
