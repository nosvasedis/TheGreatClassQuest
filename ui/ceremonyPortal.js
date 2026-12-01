// ui/ceremonyPortal.js — the Ceremony of the Month's way in and out: a golden laurel gate.
// Opening: a disk of torchlit arena night (sunlit sky for the Growth Festival) ringed by a gold
// laurel rim grows out of the Home ceremony badge, turning as it comes, gold stars and crowns
// flying off it, until it covers the screen; the ceremony is shown underneath and painted; then
// the gate dissolves into the ceremony's own backdrop.
// Closing: the gate gathers over the stage, the ceremony is put away underneath, and the gate winds
// back down into the badge with a spiral of stars; the badge catches it with a twinkle.
// The disk and its gold rim are painted on ONE screen-sized canvas, frame by frame. They used to be
// two huge CSS circles scaled with transforms: a layer that size is drawn in tiles, and on slower
// graphics the tiles arrived late, so the gate showed as a square with flashing edges. A canvas the
// size of the screen has no tiles to wait for. Only the small stars, crowns and rings are elements.
// Each step still waits for the last (frames, not timers), so the page never shows through.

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

const PALETTES = {
    // Arena night: the heart is the ceremony screen's own colour, so the gate clears into it.
    arena: {
        stops: [[0, '#0b0716'], [0.36, '#0b0716'], [0.52, '#140a2a'], [0.64, '#241042'], [0.75, '#3b1456'], [0.84, '#5b1747'], [0.9, '#8a1d2f'], [0.945, '#c2410c'], [0.975, '#f59e0b'], [1, '#fff3c4']],
        rim: '#f5c542', rimInner: '#a86b12', rimOuter: '#3b1456', lamp: '#fff3c4', glow: 'rgba(245, 158, 11, 0.45)'
    },
    // Growth Festival: the garden's sunny sky, meadow and blossom rings.
    garden: {
        stops: [[0, '#bfe9ff'], [0.38, '#bfe9ff'], [0.54, '#d6f2ff'], [0.66, '#e9f9e4'], [0.76, '#bbf7d0'], [0.84, '#86efac'], [0.91, '#f9a8d4'], [0.95, '#fbcfe8'], [0.98, '#fde68a'], [1, '#fff7d6']],
        rim: '#fbbf24', rimInner: '#22c55e', rimOuter: '#16a34a', lamp: '#ffffff', glow: 'rgba(251, 191, 36, 0.4)'
    }
};

/** cubic-bezier(x1, y1, x2, y2) as a function of t (0..1). */
function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const xAt = (u) => ((ax * u + bx) * u + cx) * u;
    const yAt = (u) => ((ay * u + by) * u + cy) * u;
    return (t) => {
        if (t <= 0) return 0;
        if (t >= 1) return 1;
        let u = t;
        for (let i = 0; i < 8; i += 1) {
            const dx = xAt(u) - t;
            const d = (3 * ax * u + 2 * bx) * u + cx;
            if (Math.abs(dx) < 1e-5 || Math.abs(d) < 1e-6) break;
            u -= dx / d;
        }
        return yAt(Math.min(1, Math.max(0, u)));
    };
}

/** The gate painter: a screen-sized canvas centred on `at`. paint(k, turnDeg, alpha). */
function gateCanvas(root, at, variant) {
    root.style.setProperty('--cer-gx', `${Math.round(at.x)}px`);
    root.style.setProperty('--cer-gy', `${Math.round(at.y)}px`);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const R = Math.ceil(Math.hypot(Math.max(at.x, w - at.x), Math.max(at.y, h - at.y)) + 24);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const canvas = document.createElement('canvas');
    canvas.className = 'cer-gate__canvas';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    root.append(canvas);
    const ctx = canvas.getContext('2d');
    const pal = PALETTES[variant] || PALETTES.arena;
    const s0 = Math.max(0.004, ((at.size || 28) / 2) / R);
    const paint = (k, turn = 0, alpha = 1) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const r = Math.max(1, R * k);
        if (alpha <= 0.001) return;
        ctx.globalAlpha = Math.min(1, alpha);
        const grad = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
        pal.stops.forEach(([o, c]) => grad.addColorStop(o, c));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
        ctx.fill();
        // The rim: a soft glow, a dark keel, the gold band and its inner line.
        const band = Math.max(1.5, 12 * Math.min(1, k * 3));
        ctx.lineWidth = band * 2.4;
        ctx.strokeStyle = pal.glow;
        ctx.beginPath(); ctx.arc(at.x, at.y, r + band * 0.6, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = band + 6;
        ctx.strokeStyle = pal.rimOuter;
        ctx.beginPath(); ctx.arc(at.x, at.y, r - band / 2, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = band;
        ctx.strokeStyle = pal.rim;
        ctx.beginPath(); ctx.arc(at.x, at.y, r - band / 2, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = Math.max(1, band / 4);
        ctx.strokeStyle = pal.rimInner;
        ctx.beginPath(); ctx.arc(at.x, at.y, r - band - 1, 0, Math.PI * 2); ctx.stroke();
        // A ring of lamps just inside the rim, turning with the gate.
        if (r > 40) {
            const lr = r - band - Math.max(6, band * 1.6);
            const n = Math.max(12, Math.min(72, Math.round((2 * Math.PI * lr) / 34)));
            const dot = Math.max(1.5, band * 0.32);
            const base = (turn * Math.PI) / 180;
            ctx.fillStyle = pal.lamp;
            ctx.beginPath();
            for (let i = 0; i < n; i += 1) {
                const a = base + (i / n) * Math.PI * 2;
                const x = at.x + Math.cos(a) * lr;
                const y = at.y + Math.sin(a) * lr;
                ctx.moveTo(x + dot, y);
                ctx.arc(x, y, dot, 0, Math.PI * 2);
            }
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    };
    return { canvas, paint, s0 };
}

/** Run `step(e)` each frame for `ms` (e eased 0..1); resolves at the end, or false if the gate was replaced. */
function tween(root, ms, ease, step) {
    return new Promise((resolve) => {
        const start = performance.now();
        const frame = (now) => {
            if (layer !== root) { resolve(false); return; }
            const t = Math.min(1, (now - start) / ms);
            step(ease(t));
            if (t < 1) requestAnimationFrame(frame);
            else resolve(true);
        };
        requestAnimationFrame(frame);
    });
}

const EASE_GROW = bezier(0.62, 0, 0.24, 1);
const EASE_CLEAR = bezier(0.3, 0, 0.2, 1);
const EASE_IN_OUT = bezier(0.42, 0, 0.58, 1);
const EASE_WIND = bezier(0.3, 0.45, 0.3, 1);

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
    const { paint, s0 } = gateCanvas(root, at, variant);
    paint(s0, -90, 1);
    await frames(1);
    if (layer !== root) return false;
    sound();
    // 1. Out of the button to the whole screen, turning as it comes.
    const grown = tween(root, GROW_MS, EASE_GROW, (e) => paint(s0 + (1 - s0) * e, -90 + 90 * e, 1));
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
    if (!(await grown)) return false;
    // 2. It covers everything: the stage is put in place underneath and painted.
    cover();
    await frames(2);
    await wait(HOLD_MS);
    if (layer !== root) return false;
    // 3. The gate dissolves into the cave mouth (its heart is the ceremony backdrop's own colour).
    root.classList.remove('is-opening');
    tween(root, CLEAR_MS, EASE_CLEAR, (e) => paint(1 + 0.05 * e, 0, 1 - e))
        .then((ok) => { if (ok && layer === root) { root.remove(); layer = null; } });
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
    const { paint, s0 } = gateCanvas(root, home, variant);
    paint(1, 0, instant ? 1 : 0);
    await frames(1);
    if (layer !== root) return;
    if (!instant) {
        if (delay) await wait(delay);
        if (layer !== root) return;
        // 1. The gate gathers over the stage.
        if (!(await tween(root, GATHER_MS, EASE_IN_OUT, (e) => paint(1 + 0.06 * (1 - e), 0, e)))) return;
    }
    // 2. The stage is put away underneath, and the page behind it painted...
    covered();
    await frames(2);
    if (layer !== root) return;
    // 3. ...then the gate winds back down into the button, stars drawn in after it.
    const wound = tween(root, WIND_MS, EASE_WIND, (e) => {
        const k = 1 - (1 - s0) * Math.min(1, e / 0.92);
        paint(k, 160 * Math.min(1, e / 0.92), e < 0.92 ? 1 : 1 - (e - 0.92) / 0.08);
    });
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
    if (!(await wound)) return;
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
