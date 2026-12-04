// ui/ceremonyPortal.js — the Ceremony of the Month's way in and out: the Home ceremony badge lights
// up and its golden light swells until it fills the whole screen; the ceremony is put in place
// underneath, and the light fades away into it. Closing runs it backwards: the light gathers over
// the stage, the ceremony is put away, and the light shrinks back into the badge, which catches it.
//
// Built so it cannot stutter or show artifacts on slow school laptops:
// - Everything that moves is one of a few elements animated with the Web Animations API on
//   transform and opacity only, so the compositor runs it even while the page is busy building
//   the ceremony. Nothing is painted per frame (the last version painted a full-screen canvas
//   every frame, which stuttered).
// - The light is a single element a little larger than the screen, painted once at full size and
//   only ever scaled DOWN from there (max scale 1). A layer scaled UP from small has to be redrawn
//   in tiles as it grows, and late tiles showed as flashing squares.
// - It is put in place and painted (two frames) before it starts to move.
// - The caller does its heavy work only while the light covers the screen.

import '../styles/ceremony_gate.css';

const FLARE_MS = 240;     // the badge lights up
const GROW_MS = 700;      // its light swells over the screen
const HOLD_MS = 120;      // the stage is painted under the light
const CLEAR_MS = 720;     // the light fades into the ceremony
const GATHER_MS = 420;    // closing: the light gathers over the stage
const SHRINK_MS = 680;    // closing: it shrinks back into the badge

// The light's solid core reaches this far out (0..1 of its ellipse).
const CORE = 0.8;

let layer = null;

export const frames = (n = 2) => new Promise((resolve) => {
    const step = () => (n-- <= 0 ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** True when the light can play (Web Animations available, motion allowed). */
export function portalAvailable() {
    return typeof document.body.animate === 'function'
        && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Where an element sits on screen (centre, size, box and corner radius), else null. */
export function pointOf(el) {
    const r = el?.getBoundingClientRect?.();
    if (!r || !r.width || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
    let radius = 12;
    try { radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; } catch (_) { /* default */ }
    return {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        size: Math.min(r.width, r.height),
        w: r.width,
        h: r.height,
        radius: Math.min(radius, r.height / 2)
    };
}

function freshLayer(variant) {
    layer?.remove();
    const el = document.createElement('div');
    el.className = `cer-glow cer-glow--${variant}`;
    el.setAttribute('aria-hidden', 'true');
    document.body.append(el);
    layer = el;
    return el;
}

function piece(parent, cls, html = '') {
    const el = document.createElement('div');
    el.className = cls;
    if (html) el.innerHTML = html;
    parent.append(el);
    return el;
}

/**
 * The light: a screen-sized glowing ellipse that grows out of the badge (scale <= 1, so it is
 * painted once at full size and never redrawn while it moves), and a screen-sized wash of the same
 * gold that fades in under it to fill the corners. Both are exactly the screen's size: bigger layers
 * can run past the graphics memory of a weak laptop and show up with missing squares.
 */
function lightOf(root, at) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const wash = piece(root, 'cer-glow__wash');
    const light = piece(root, 'cer-glow__light');
    // Small: the light's solid core fits the badge (its ellipse has the screen's shape, so on a
    // tall phone it is sized by the badge's height, on a wide screen by its width).
    const w = Math.max(24, (at.w || at.size || 40) * 1.15);
    const h = Math.max(24, (at.h || at.size || 40) * 1.3);
    const s0 = Math.min(1, w / (vw * CORE), h / (vh * CORE));
    const dx = Math.round(at.x - vw / 2);
    const dy = Math.round(at.y - vh / 2);
    return {
        light,
        wash,
        small: `translate(${dx}px, ${dy}px) scale(${s0.toFixed(4)})`,
        full: 'translate(0px, 0px) scale(1)'
    };
}

/** A bright twin of the badge laid exactly over it (the badge "lighting up"). */
function badgeTwin(root, at) {
    const w = at.w || at.size || 40;
    const h = at.h || at.size || 40;
    const twin = piece(root, 'cer-glow__badge');
    twin.style.cssText = `left:${Math.round(at.x - w / 2)}px;top:${Math.round(at.y - h / 2)}px;width:${Math.round(w)}px;height:${Math.round(h)}px;border-radius:${Math.round(at.radius ?? h / 2)}px`;
    return twin;
}

function sparkle(root, at, { inward = false, count = 12 } = {}) {
    const reach = Math.min(window.innerWidth, window.innerHeight) * 0.42;
    const glyphs = ['✦', '★', '♛', '✧'];
    for (let i = 0; i < count; i += 1) {
        const g = glyphs[i % glyphs.length];
        const el = piece(root, `cer-glow__dust${g === '♛' ? ' cer-glow__dust--crown' : i % 3 === 0 ? ' cer-glow__dust--gold' : ''}`, g);
        const a = (i / count) * Math.PI * 2 + 0.4;
        const d = reach * (0.7 + (i % 3) * 0.17);
        const out = `translate(${at.x + Math.cos(a) * d}px, ${at.y + Math.sin(a) * d}px)`;
        const home = `translate(${at.x}px, ${at.y}px)`;
        const keys = inward
            ? [
                { transform: `${out} scale(1.1) rotate(0deg)`, opacity: 0 },
                { transform: `${out} scale(1.1) rotate(0deg)`, opacity: 1, offset: 0.15 },
                { transform: `${home} scale(.2) rotate(-240deg)`, opacity: 0 }
            ]
            : [
                { transform: `${home} scale(.3) rotate(0deg)`, opacity: 0 },
                { transform: `translate(${at.x + Math.cos(a) * d * 0.22}px, ${at.y + Math.sin(a) * d * 0.22}px) scale(1) rotate(30deg)`, opacity: 1, offset: 0.2 },
                { transform: `${out} scale(1.2) rotate(120deg)`, opacity: 0 }
            ];
        el.animate(keys, {
            duration: inward ? SHRINK_MS : 1100,
            delay: inward ? i * 14 : FLARE_MS * 0.5 + i * 26,
            easing: inward ? 'cubic-bezier(.45, 0, .55, 1)' : 'cubic-bezier(.15, .8, .3, 1)',
            fill: 'both'
        });
    }
}

const done = (animation) => animation.finished.then(() => true, () => false);

/**
 * Opens from the badge at `at` (pointOf). `cover()` runs once the light covers the screen (build
 * and show the stage there); the returned promise resolves as the light starts to fade into it.
 * Resolves false if a newer opening or closing replaced this one.
 */
export async function openGate(at, { lite = false, cover = () => {}, sound = () => {}, variant = 'arena' } = {}) {
    const root = freshLayer(variant);
    root.classList.add('is-opening');
    // The lit badge sits under the light, so the light grows out of it and swallows it.
    const twin = badgeTwin(root, at);
    const { light, wash, small, full } = lightOf(root, at);
    light.style.transform = small;
    light.style.opacity = '0';
    wash.style.opacity = '0';
    // Put everything in place and let it paint before anything moves.
    await frames(2);
    if (layer !== root) return false;
    sound();
    // 1. The badge lights up: a bright twin swells over it, a ring of light leaves it.
    twin.animate([
        { transform: 'scale(1)', opacity: 0 },
        { transform: 'scale(1.08)', opacity: 1, offset: 0.25 },
        { transform: 'scale(1.18)', opacity: 1 }
    ], { duration: FLARE_MS + GROW_MS * 0.55, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' });
    // It stays lit until the light has swallowed it, then melts into it.
    twin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: FLARE_MS + GROW_MS * 0.55, easing: 'ease-in', fill: 'forwards', composite: 'replace' });
    if (!lite) {
        const ring = piece(root, 'cer-glow__ring');
        ring.style.left = `${at.x}px`;
        ring.style.top = `${at.y}px`;
        ring.animate([{ transform: 'translate(-50%, -50%) scale(.15)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }],
            { duration: 820, delay: FLARE_MS * 0.6, easing: 'ease-out', fill: 'both' });
        sparkle(root, at);
    }
    // 2. Its light swells from the badge to the whole screen.
    const grow = light.animate([
        { transform: small, opacity: 0 },
        { transform: small, opacity: 1, offset: 0.06 },
        { transform: full, opacity: 1 }
    ], { duration: GROW_MS, delay: FLARE_MS, easing: 'cubic-bezier(.65, 0, .3, 1)', fill: 'forwards' });
    // The corners fill with the same gold as the light reaches them.
    wash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: GROW_MS * 0.5, delay: FLARE_MS + GROW_MS * 0.5, easing: 'ease-in', fill: 'forwards' });
    if (!(await done(grow)) || layer !== root) return false;
    wash.style.opacity = '1';
    twin.remove();
    // 3. It covers everything: the stage is built and shown underneath, and painted.
    cover();
    await frames(2);
    await wait(HOLD_MS);
    if (layer !== root) return false;
    // 4. The light fades into the ceremony.
    root.classList.remove('is-opening');
    light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLEAR_MS * 0.8, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'forwards' });
    const clear = wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLEAR_MS, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'forwards' });
    done(clear).then(() => { if (layer === root) { root.remove(); layer = null; } });
    return true;
}

/**
 * Closes into the badge at `home` (pointOf). `covered()` runs once the light hides the stage (put
 * it away there). `instant` starts already covered (the stage was never shown).
 */
export async function closeGate(home, { lite = false, covered = () => {}, delay = 0, instant = false, button = null, variant = 'arena' } = {}) {
    const root = freshLayer(variant);
    root.classList.add('is-closing');
    const { light, wash, small, full } = lightOf(root, home);
    light.style.transform = full;
    light.style.opacity = instant ? '1' : '0';
    wash.style.opacity = instant ? '1' : '0';
    await frames(2);
    if (layer !== root) return;
    if (!instant) {
        if (delay) await wait(delay);
        if (layer !== root) return;
        // 1. The light gathers over the stage.
        light.animate([{ opacity: 0 }, { opacity: 1 }], { duration: GATHER_MS, easing: 'cubic-bezier(.42, 0, .58, 1)', fill: 'forwards' });
        const gather = wash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: GATHER_MS, easing: 'cubic-bezier(.42, 0, .58, 1)', fill: 'forwards' });
        if (!(await done(gather)) || layer !== root) return;
    }
    light.style.opacity = '1';
    wash.style.opacity = '1';
    // 2. The stage is put away underneath, and the page behind it painted...
    covered();
    await frames(2);
    if (layer !== root) return;
    // 3. ...then the light shrinks back into the badge (the corners clear first), stars drawn in after it.
    wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SHRINK_MS * 0.45, easing: 'ease-out', fill: 'forwards' });
    const shrink = light.animate([
        { transform: full, opacity: 1 },
        { transform: small, opacity: 1, offset: 0.86 },
        { transform: small, opacity: 0 }
    ], { duration: SHRINK_MS, easing: 'cubic-bezier(.55, 0, .35, 1)', fill: 'forwards' });
    if (!lite) sparkle(root, home, { inward: true });
    if (!(await done(shrink)) || layer !== root) return;
    // 4. The badge catches it: it glows, a ring of light and a little bounce.
    const twin = badgeTwin(root, home);
    twin.animate([{ opacity: 1, transform: 'scale(1.1)' }, { opacity: 0, transform: 'scale(1)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
    if (!lite) {
        const ring = piece(root, 'cer-glow__ring');
        ring.style.left = `${home.x}px`;
        ring.style.top = `${home.y}px`;
        ring.animate([{ transform: 'translate(-50%, -50%) scale(.1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(.5)', opacity: 0 }], { duration: 540, easing: 'ease-out', fill: 'forwards' });
    }
    button?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    root.classList.remove('is-closing');
    setTimeout(() => { if (layer === root) { root.remove(); layer = null; } }, 600);
}

/** Drops any light still on screen (used when a new opening starts mid-close). */
export function dropGate() {
    layer?.remove();
    layer = null;
}
