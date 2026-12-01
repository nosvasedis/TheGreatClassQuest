// ui/ceremonyPortal.js — the Ceremony of the Month's way in and out: a golden laurel gate.
// Opening: a disk of torchlit arena night (sunlit sky for the Growth Festival) ringed by a gold
// laurel rim grows out of the Home ceremony badge, turning as it comes, gold stars and crowns
// flying off it, until it covers the screen; the ceremony is shown underneath and painted; then
// the gate dissolves into the ceremony's own backdrop.
// Closing: the gate gathers over the stage, the ceremony is put away underneath, and the gate winds
// back down into the badge with a spiral of stars; the badge catches it with a twinkle.
// Built on the Quiet Dragon's moon gate (ui/quietDragonPortal.js), with the same smoothness rules
// as the Fortune's Wheel portal (features/fortunesWheel.js):
// - only TWO big layers (disk, rim), each a plain gradient / border, never masks, filters, blend
//   modes or clip-path on anything big;
// - the big layers are drawn once at full size, nearly invisible, before they move;
// - every step waits for the previous one (animation.finished, two frames) instead of a timer, so
//   a busy main thread can never let the page show through half way.

import '../styles/ceremony_gate.css';

const GROW_MS = 640;      // button → covers the screen
const HOLD_MS = 150;      // the stage is painted under the covering gate
const CLEAR_MS = 760;     // the gate dissolves into the ceremony
const GATHER_MS = 440;    // closing: the gate fades in over the stage
const WIND_MS = 720;      // closing: it winds back into the button

let layer = null;

export const frames = (n = 2) => new Promise((resolve) => {
    const step = () => (n-- <= 0 ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const done = (anim) => (anim?.finished || Promise.resolve()).catch(() => {});

/** True when the gate can play (Web Animations available, motion allowed). */
export function portalAvailable() {
    return typeof document.body.animate === 'function'
        && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** The centre and size of an element when it is on screen, else null. */
export function pointOf(el) {
    const r = el?.getBoundingClientRect?.();
    if (!r || !r.width || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width, r.height) };
}

function freshLayer() {
    layer?.remove();
    const el = document.createElement('div');
    el.className = 'cer-gate';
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

/** The two big layers, drawn at full size around `at`, plus the scale that makes them button-sized. */
function gatePieces(root, at) {
    const r = Math.ceil(Math.hypot(Math.max(at.x, window.innerWidth - at.x), Math.max(at.y, window.innerHeight - at.y)) + 40);
    const box = { left: `${at.x - r}px`, top: `${at.y - r}px`, width: `${r * 2}px`, height: `${r * 2}px` };
    root.style.setProperty('--cer-gx', `${Math.round(at.x)}px`);
    root.style.setProperty('--cer-gy', `${Math.round(at.y)}px`);
    const make = (cls) => {
        const el = piece(root, `cer-gate__layer ${cls}`);
        Object.assign(el.style, box);
        return el;
    };
    const disk = make('cer-gate__disk');
    const rim = make('cer-gate__rim');
    const s0 = Math.max(0.004, ((at.size || 28) / 2) / r);
    return { disk, rim, s0 };
}

async function warm(pieces, opacity) {
    pieces.forEach((el) => { el.style.transform = 'scale(1)'; el.style.opacity = String(opacity); });
    await frames(2);
}

const DUST = ['✦', '★', '♛', '✧', '★', '✦', '♛', '✧', '★', '✦', '♛', '✧'];

/**
 * Opens the gate from `at` ({x, y, size}). `cover()` runs once the gate covers the screen (show the
 * stage there); the returned promise resolves as the gate starts to clear (start the journey then).
 * Resolves false if a newer gate replaced this one.
 */
export async function openGate(at, { lite = false, cover = () => {}, sound = () => {}, variant = 'arena' } = {}) {
    const root = freshLayer();
    root.classList.add(`cer-gate--${variant}`);
    root.classList.add('is-opening');
    const { disk, rim, s0 } = gatePieces(root, at);
    await warm([disk, rim], 0.003);
    if (layer !== root) return false;
    sound();
    const small = (deg) => `scale(${s0}) rotate(${deg}deg)`;
    const opts = { duration: GROW_MS, fill: 'forwards', easing: 'cubic-bezier(.62, 0, .24, 1)' };
    // 1. Out of the button to the whole screen, turning as it comes.
    const grown = disk.animate([{ transform: small(-90), opacity: 1 }, { transform: 'scale(1) rotate(0deg)', opacity: 1 }], opts);
    rim.animate([{ transform: small(-90), opacity: 1 }, { transform: 'scale(1) rotate(0deg)', opacity: 1 }], opts);
    if (!lite) {
        const ring = piece(root, 'cer-gate__ring');
        ring.animate([{ transform: 'scale(.12)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 760, easing: 'ease-out', fill: 'forwards' });
        const reach = Math.min(window.innerWidth, window.innerHeight) * 0.44;
        DUST.forEach((g, i) => {
            const el = piece(root, `cer-gate__dust${g === '♛' ? ' cer-gate__dust--crown' : i % 3 === 0 ? ' cer-gate__dust--gold' : ''}`, g);
            const a = (i / DUST.length) * Math.PI * 2 + 0.4;
            const d = reach * (0.7 + (i % 3) * 0.17);
            el.animate([
                { transform: `translate(${at.x}px, ${at.y}px) scale(.3) rotate(0deg)`, opacity: 0 },
                { transform: `translate(${at.x + Math.cos(a) * d * 0.22}px, ${at.y + Math.sin(a) * d * 0.22}px) scale(1) rotate(30deg)`, opacity: 1, offset: 0.2 },
                { transform: `translate(${at.x + Math.cos(a) * d}px, ${at.y + Math.sin(a) * d}px) scale(1.2) rotate(120deg)`, opacity: 0 }
            ], { duration: 1150, delay: 40 + i * 28, easing: 'cubic-bezier(.15, .8, .3, 1)', fill: 'both' });
        });
    }
    await done(grown);
    if (layer !== root) return false;
    // 2. It covers everything: the stage is put in place underneath and painted.
    cover();
    await frames(2);
    await wait(HOLD_MS);
    if (layer !== root) return false;
    // 3. The gate dissolves into the cave mouth (its heart is the ceremony backdrop's own colour).
    root.classList.remove('is-opening');
    const cleared = disk.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.05)', opacity: 0 }], { duration: CLEAR_MS, fill: 'forwards', easing: 'cubic-bezier(.3, 0, .2, 1)' });
    rim.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.08)', opacity: 0 }], { duration: Math.round(CLEAR_MS * 0.55), fill: 'forwards', easing: 'ease-out' });
    done(cleared).then(() => { if (layer === root) { root.remove(); layer = null; } });
    return true;
}

/**
 * Closes the gate into `home`. `covered()` runs once the gate hides the stage (remove it there);
 * `delay` lets the lair start pulling back first. `instant` starts already covered (the stage was
 * never shown, e.g. Esc during the opening).
 */
export async function closeGate(home, { lite = false, covered = () => {}, delay = 0, instant = false, button = null, variant = 'arena' } = {}) {
    const root = freshLayer();
    root.classList.add(`cer-gate--${variant}`);
    root.classList.add('is-closing');
    const { disk, rim, s0 } = gatePieces(root, home);
    await warm([disk, rim], instant ? 1 : 0.003);
    if (layer !== root) return;
    if (!instant) {
        if (delay) await wait(delay);
        if (layer !== root) return;
        // 1. The gate gathers over the lair.
        const gathered = disk.animate([{ opacity: 0.003 }, { opacity: 1 }], { duration: GATHER_MS, fill: 'forwards', easing: 'ease-in-out' });
        rim.animate([{ opacity: 0.003, transform: 'scale(1.06)' }, { opacity: 1, transform: 'scale(1)' }], { duration: GATHER_MS, fill: 'forwards', easing: 'ease-in' });
        await done(gathered);
        if (layer !== root) return;
    }
    // 2. The stage is put away underneath, and the page behind it painted...
    covered();
    await frames(2);
    if (layer !== root) return;
    // 3. ...then the gate winds back down into the button, stars drawn in after it.
    const small = (deg) => `scale(${s0}) rotate(${deg}deg)`;
    const opts = { duration: WIND_MS, fill: 'forwards', easing: 'cubic-bezier(.3, .45, .3, 1)' };
    const frames3 = [{ transform: 'scale(1) rotate(0deg)', opacity: 1 }, { transform: small(160), opacity: 1, offset: 0.92 }, { transform: small(160), opacity: 0 }];
    const wound = disk.animate(frames3, opts);
    rim.animate(frames3, opts);
    if (!lite) {
        const reach = Math.hypot(window.innerWidth, window.innerHeight) * 0.3;
        for (let i = 0; i < 12; i += 1) {
            const g = i % 4 === 0 ? '♛' : i % 2 ? '★' : '✦';
            const el = piece(root, `cer-gate__dust${g === '♛' ? ' cer-gate__dust--crown' : i % 3 === 0 ? ' cer-gate__dust--gold' : ''}`, g);
            const a = (i / 12) * Math.PI * 2;
            const d = reach * (0.7 + (i % 4) * 0.12);
            const sx = home.x + Math.cos(a) * d;
            const sy = home.y + Math.sin(a) * d;
            const mx = home.x + Math.cos(a + 1.3) * d * 0.4;
            const my = home.y + Math.sin(a + 1.3) * d * 0.4;
            el.animate([
                { transform: `translate(${sx}px, ${sy}px) scale(1.1) rotate(0deg)`, opacity: 0 },
                { transform: `translate(${sx}px, ${sy}px) scale(1.1) rotate(0deg)`, opacity: 1, offset: 0.12 },
                { transform: `translate(${mx}px, ${my}px) scale(.8) rotate(-150deg)`, opacity: 1, offset: 0.6 },
                { transform: `translate(${home.x}px, ${home.y}px) scale(.2) rotate(-260deg)`, opacity: 0 }
            ], { duration: WIND_MS, delay: i * 12, easing: 'cubic-bezier(.45, 0, .55, 1)', fill: 'both' });
        }
    }
    await done(wound);
    if (layer !== root) return;
    // 4. The button catches it: a ring of gold light, a few sparks and a little bounce.
    if (!lite) {
        const ring = piece(root, 'cer-gate__ring');
        ring.animate([{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(.5)', opacity: 0 }], { duration: 540, easing: 'ease-out', fill: 'forwards' });
        for (let i = 0; i < 8; i += 1) {
            const spark = piece(root, 'cer-gate__spark');
            const a = (i / 8) * Math.PI * 2;
            spark.animate([
                { transform: `translate(${home.x}px, ${home.y}px) scale(.6)`, opacity: 1 },
                { transform: `translate(${home.x + Math.cos(a) * 34}px, ${home.y + Math.sin(a) * 34}px) scale(.2)`, opacity: 0 }
            ], { duration: 520, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'forwards' });
        }
    }
    button?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    root.classList.remove('is-closing');
    setTimeout(() => { if (layer === root) { root.remove(); layer = null; } }, 580);
}

/** Drops any gate still on screen (used when a new opening starts mid-close). */
export function dropGate() {
    layer?.remove();
    layer = null;
}
