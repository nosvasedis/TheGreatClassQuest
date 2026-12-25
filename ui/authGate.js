// ui/authGate.js — how the storybook comes to life. The sign-in book's picture shows the castle gate,
// asleep in soft paper colours. After a successful sign-in Lumi wakes, colour runs through the
// picture, the two doors swing open and the view flies through the arch into the valley, where the
// loading screen takes over on the very same land. Logging out (walkOutThroughGate +
// playAuthGateExit) and a cold start that ends at the sign-in screen (playAuthGateArrival) are the
// same journey backwards: the living valley draws back into its page.
//
// Smooth on weak machines: the living scene is one overlay laid out at full screen size, so its
// pictures are drawn sharp once and then only moved and faded by the compositor. The window grows
// by scaling a clipping box while its contents are scaled back by the opposite amount.

import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { CASTLE, LUMI_SPOT, VALLEY_NEAR, dressStoryScene, storyGateHtml, storyGladeHtml, storyLandHtml, storySkyHtml, storyView } from './storyScene.js';
import { lumiSvg } from './lumiArt.mjs';

const TIMING = {
    open: 260,      // colour has reached the doors: they start to swing
    enter: 520,     // the view starts to fly through the arch
    handoff: 1500,  // the valley fills the screen: the loading screen takes over
    cleanup: 2300
};
const EDGES = ['top', 'bottom', 'left', 'right'];
const EDGE_PX = 9; // the gilt frame's width (styles/auth.css .story-dive__edge)
const BACK_MS = 980;        // the valley draws back into its page
const STEPS = 30;
const GATE_STATES = ['is-gate-closing', 'is-gate-opening', 'is-gate-entering', 'is-gate-leaving', 'is-book-awake'];

let activeGate = null;
let backTimers = [];
let backDive = null;

function prefersReducedMotion() {
    try {
        return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
    } catch (_) {
        return false;
    }
}

// Dev only: window.__gcqGateSlow stretches the timeline for frame-by-frame checks.
function slowFactor() {
    return (import.meta.env?.DEV && typeof window !== 'undefined' && Number(window.__gcqGateSlow)) || 1;
}

const n = (v) => Math.round(v * 10000) / 10000;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const place = (x, y, s) => `translate(${n(x)}px, ${n(y)}px) scale(${n(s)})`;

/** The living scene, laid out at full screen size. */
function buildDive() {
    const dive = document.createElement('div');
    dive.className = 'story-dive';
    dive.setAttribute('aria-hidden', 'true');
    dive.innerHTML = `
        <div class="story-dive__dusk"></div>
        <div class="story-dive__window"><div class="story-dive__hold story-full">
            ${storySkyHtml()}
            <div class="story-dive__valley">${storyLandHtml()}${storyGladeHtml()}</div>
            ${storyGateHtml()}
        </div></div>
        ${EDGES.map((edge) => `<div class="story-dive__edge story-dive__edge--${edge}"></div>`).join('')}
        <div class="story-dive__ring"></div>
        <div class="story-dive__bloom"></div>`;
    dressStoryScene(dive);
    document.body.appendChild(dive);
    return dive;
}

/** Where everything stands in the page and where it stands when the valley fills the screen. */
function measure(dive) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const box = (el) => el.getBoundingClientRect();
    const page = document.querySelector('#auth-screen .auth-picture');
    if (!page) return null;
    const frame = box(page);
    if (!frame.width || !frame.height) return null;
    const pageLand = box(page.querySelector('.story-land'));
    const pageGate = box(page.querySelector('.story-gate'));
    const land = dive.querySelector('.story-land');
    const view = storyView();
    const [cx, cy] = CASTLE[view];
    const rest = { x: land.offsetLeft, y: land.offsetTop, w: land.offsetWidth };
    // The loading screen opens a little nearer to the castle than Home rests.
    const near = VALLEY_NEAR[view];
    const castle = { x: rest.x + rest.w * cx, y: rest.y + land.offsetHeight * cy };
    const small = pageLand.width / rest.w;
    return {
        vw,
        vh,
        frame,
        gate: pageGate,
        valley: {
            from: { x: pageLand.left - rest.x * small, y: pageLand.top - rest.y * small, s: small },
            to: { x: castle.x * (1 - near), y: castle.y * (1 - near), s: near },
            castle
        },
        lumi: box(page.querySelector('.auth-picture__lumi'))
    };
}

/** Every layer's path from the page (0) to the full valley (1). */
function paths(m) {
    const frames = { window: [], hold: [], valley: [], gate: [], top: [], bottom: [], left: [], right: [] };
    // The gate is drawn at twice its size in the page, so it stays sharp as it comes nearer.
    const gateW = m.gate.width * 2;
    const arch = { x: 0.5, y: 0.66 };
    const start = { x: m.gate.left + m.gate.width * arch.x, y: m.gate.top + m.gate.height * arch.y };
    const gateH = gateW * 917 / 1200;
    const { from, to, castle } = m.valley;
    // The castle leads: its place on the screen glides, the size follows.
    const c0 = { x: from.x + castle.x * from.s, y: from.y + castle.y * from.s };
    const c1 = { x: to.x + castle.x * to.s, y: to.y + castle.y * to.s };
    for (let k = 0; k <= STEPS; k += 1) {
        const u = k / STEPS;
        const t = smooth(u);
        const grow = Math.min(1, smooth(Math.min(1, u * 1.12)));
        const w = mix(m.frame.width, m.vw, grow) / m.vw;
        const h = mix(m.frame.height, m.vh, grow) / m.vh;
        const x = mix(m.frame.left, 0, grow);
        const y = mix(m.frame.top, 0, grow);
        frames.window.push({ offset: u, transform: `translate(${n(x)}px, ${n(y)}px) scale(${n(w)}, ${n(h)})` });
        frames.hold.push({ offset: u, transform: `scale(${n(1 / w)}, ${n(1 / h)}) translate(${n(-x)}px, ${n(-y)}px)` });
        // The picture's gilt frame grows with it: each side only slides and stretches along itself.
        const wide = (mix(m.frame.width, m.vw, grow) + EDGE_PX * 2) / m.vw;
        const high = (mix(m.frame.height, m.vh, grow) + EDGE_PX * 2) / m.vh;
        const out = Math.max(0, (grow - 0.9) * 10) * EDGE_PX;
        frames.top.push({ offset: u, transform: `translate(${n(x - EDGE_PX)}px, ${n(y - EDGE_PX - out)}px) scaleX(${n(wide)})` });
        frames.bottom.push({ offset: u, transform: `translate(${n(x - EDGE_PX)}px, ${n(y + h * m.vh + out)}px) scaleX(${n(wide)})` });
        frames.left.push({ offset: u, transform: `translate(${n(x - EDGE_PX - out)}px, ${n(y - EDGE_PX)}px) scaleY(${n(high)})` });
        frames.right.push({ offset: u, transform: `translate(${n(x + w * m.vw + out)}px, ${n(y - EDGE_PX)}px) scaleY(${n(high)})` });
        const s = from.s * ((to.s / from.s) ** t);
        frames.valley.push({ offset: u, transform: place(mix(c0.x, c1.x, t) - castle.x * s, mix(c0.y, c1.y, t) - castle.y * s, s) });
        // The arch rushes past faster than the land behind it: that is the flight.
        const gs = 0.5 * (13 ** (u ** 1.35));
        const gx = mix(start.x, c1.x, t);
        const gy = mix(start.y, Math.min(m.vh * 0.62, c1.y + m.vh * 0.2), t);
        frames.gate.push({ offset: u, opacity: u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.24), transform: place(gx - gateW * arch.x * gs, gy - gateH * arch.y * gs, gs) });
    }
    return { frames, gateW };
}

/** Lumi wakes on her page, hops off it and leads the way through the arch. */
function flyLumi(dive, m, slow, lowPower) {
    const size = m.lumi.width * 1.7;
    const lumi = document.createElement('div');
    lumi.className = 'story-dive__lumi';
    lumi.style.width = `${size}px`;
    lumi.style.height = `${size}px`;
    lumi.innerHTML = lumiSvg('dive-lumi');
    dive.appendChild(lumi);
    const x0 = m.lumi.left + m.lumi.width / 2;
    const y0 = m.lumi.top + m.lumi.height / 2;
    const gateX = m.gate.left + m.gate.width / 2;
    const gateY = m.gate.top + m.gate.height * 0.55;
    const s0 = 1 / 1.7;
    // She lands where the loading screen's Lumi waits, at her size (styles/loading2.css, loading-phone.css).
    const [spotX, spotY] = LUMI_SPOT[storyView()];
    const end = (storyView() === 'tall' ? Math.min(124, Math.max(92, m.vw * 0.27)) : Math.min(150, Math.max(104, m.vh * 0.15))) / size;
    // Time (ms), centre, scale, turn.
    const keys = [
        [0, x0, y0, s0, 0], [110, x0, y0 + 5, s0 * 1.12, -8], [300, x0 + m.lumi.width * 0.3, y0 - m.lumi.height * 1.25, s0 * 1.75, 10],
        [520, mix(x0, gateX, 0.6), gateY - m.gate.height * 0.24, 1.15, 150], [760, gateX + m.gate.width * 0.13, gateY, 0.95, 360],
        [1080, m.vw * 0.53, m.vh * 0.47, 0.8, 366], [1460, m.vw * spotX, m.vh * spotY, end, 360], [1500, m.vw * spotX, m.vh * spotY, end, 360]
    ];
    const at = (key) => `translate(${n(key[1] - size / 2)}px, ${n(key[2] - size / 2)}px) rotate(${key[4]}deg) scale(${n(key[3])})`;
    lumi.animate(keys.map((key) => ({ offset: key[0] / TIMING.handoff, transform: at(key), easing: 'cubic-bezier(.4,.1,.6,.9)' })), { duration: TIMING.handoff * slow, fill: 'both' });
    // Stardust where she has passed.
    const grains = lowPower ? 10 : 26;
    let html = '';
    for (let i = 0; i < grains; i += 1) {
        const t = 90 + (i / grains) * 1150;
        const next = Math.max(1, keys.findIndex((key) => key[0] >= t));
        const [a, b] = [keys[next - 1], keys[next]];
        const u = (t - a[0]) / (b[0] - a[0]);
        const spread = () => (Math.random() - 0.5) * size * 0.55;
        html += `<span class="story-dive__grain" style="left:${Math.round(mix(a[1], b[1], u) + spread())}px;top:${Math.round(mix(a[2], b[2], u) + spread())}px;--s:${Math.round(8 + Math.random() * 15)}px;--d:${Math.round(t * slow)}ms;--x:${Math.round(spread())}px;--y:${Math.round(30 + Math.random() * 70)}px"></span>`;
    }
    lumi.insertAdjacentHTML('beforebegin', html);
}

function play(el, frames, options) {
    return el.animate(frames, { fill: 'both', easing: 'linear', ...options });
}

function endGate(gate) {
    gate.timers.forEach(clearTimeout);
    gate.timers = [];
    gate.authScreen.classList.remove(...GATE_STATES);
    gate.dive?.remove();
}

/**
 * Plays the picture coming to life. onHandoff runs when the valley has filled the screen (that is
 * where the loading screen should appear). The returned promise resolves right after the handoff,
 * or at once when the animation can't or shouldn't run.
 */
export function playAuthGateEntrance({ onHandoff } = {}) {
    cancelAuthGate();
    stopGoingBack();
    const handoff = () => {
        try { onHandoff?.(); } catch (error) { console.error('Gate handoff failed:', error); }
    };
    const authScreen = document.getElementById('auth-screen');
    if (!authScreen || authScreen.classList.contains('hidden') || prefersReducedMotion() || typeof Element.prototype.animate !== 'function') {
        handoff();
        return Promise.resolve();
    }
    const dive = buildDive();
    const m = measure(dive);
    if (!m) {
        dive.remove();
        handoff();
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        const gate = { authScreen, dive, timers: [], resolve, handedOff: false };
        activeGate = gate;
        const slow = slowFactor();
        const lowPower = detectLowPowerTier();
        const { frames, gateW } = paths(m);
        const q = (sel) => dive.querySelector(sel);
        const fly = { duration: (TIMING.handoff - TIMING.enter) * slow, delay: TIMING.enter * slow };
        const gateEl = q('.story-gate');
        gateEl.style.width = `${gateW}px`;
        authScreen.classList.add('is-gate-opening', 'is-book-awake');

        // Colour runs into the picture from where Lumi wakes.
        play(q('.story-dive__window'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 * slow, delay: 60 * slow, easing: 'ease-out' });
        const ring = q('.story-dive__ring');
        const lx = m.lumi.left + m.lumi.width / 2;
        const ly = m.lumi.top + m.lumi.height / 2;
        play(ring, [
            { opacity: 0, transform: place(lx, ly, 0.02) },
            { offset: 0.25, opacity: 1, transform: place(lx, ly, 0.3) },
            { opacity: 0, transform: place(lx, ly, 1.7) }
        ], { duration: 720 * slow, delay: 40 * slow, easing: 'cubic-bezier(.2,.6,.4,1)' });

        // The doors swing inwards, light behind them.
        const swing = { duration: 720 * slow, delay: TIMING.open * slow, easing: 'cubic-bezier(.45,0,.2,1)' };
        play(q('.story-gate__leaf--left'), [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(82deg)' }], swing);
        play(q('.story-gate__leaf--right'), [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-82deg)' }], swing);
        play(q('.story-gate__light'), [{ opacity: 0 }, { offset: 0.4, opacity: 1 }, { opacity: 0 }], { duration: 900 * slow, delay: TIMING.open * slow });

        play(q('.story-dive__window'), frames.window, fly);
        play(q('.story-dive__hold'), frames.hold, fly);
        play(q('.story-dive__valley'), frames.valley, fly);
        play(gateEl, frames.gate, fly);
        EDGES.forEach((edge) => play(q(`.story-dive__edge--${edge}`), frames[edge], fly));
        play(q('.story-dive__dusk'), [{ opacity: 0 }, { opacity: 1 }], { ...fly, duration: fly.duration * 0.7 });
        play(q('.story-dive__bloom'), [{ opacity: 0, transform: 'scale(0.5)' }, { offset: 0.45, opacity: 0.75, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 900 * slow, delay: 700 * slow, easing: 'ease-in-out' });
        flyLumi(dive, m, slow, lowPower);

        const later = (ms, fn) => gate.timers.push(setTimeout(fn, ms * slow));
        later(TIMING.handoff, () => {
            gate.handedOff = true;
            handoff();
            resolve();
            // The loading screen now stands on the same land: this copy melts off it.
            play(dive, [{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: 520 * slow });
        });
        later(TIMING.cleanup, () => {
            endGate(gate);
            if (activeGate === gate) activeGate = null;
        });
    });
}

/** Stops a running opening and puts the book back (e.g. sign-in was refused). */
export function cancelAuthGate() {
    const gate = activeGate;
    if (!gate) return;
    activeGate = null;
    endGate(gate);
    if (!gate.handedOff) gate.resolve();
}

// ── Backwards: the valley draws back into its page ─────────────────────────

function stopGoingBack() {
    backTimers.forEach(clearTimeout);
    backTimers = [];
    backDive?.remove();
    backDive = null;
    document.getElementById('auth-screen')?.classList.remove(...GATE_STATES);
}

/** Plays a full-screen dive backwards into the page, then lets the picture fall asleep again. */
function drawBackIntoPage(dive, delayMs = 0) {
    const authScreen = document.getElementById('auth-screen');
    const m = authScreen && !authScreen.classList.contains('hidden') ? measure(dive) : null;
    backDive = dive;
    if (!m) {
        play(dive, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
        backTimers.push(setTimeout(stopGoingBack, 320));
        return;
    }
    const slow = slowFactor();
    const { frames, gateW } = paths(m);
    const q = (sel) => dive.querySelector(sel);
    const back = { duration: BACK_MS * slow, delay: delayMs * slow, direction: 'reverse' };
    const gateEl = q('.story-gate');
    gateEl.style.width = `${gateW}px`;
    gateEl.style.visibility = '';
    // The form can be used at once: the overlay never takes a press.
    play(q('.story-dive__window'), frames.window, back);
    play(q('.story-dive__hold'), frames.hold, back);
    play(q('.story-dive__valley'), frames.valley, back);
    play(gateEl, frames.gate, back);
    EDGES.forEach((edge) => play(q(`.story-dive__edge--${edge}`), frames[edge], back));
    play(q('.story-dive__dusk'), [{ opacity: 0 }, { opacity: 1 }], back);
    const shut = { duration: 620 * slow, delay: (delayMs + BACK_MS * 0.62) * slow, easing: 'cubic-bezier(.4,0,.3,1)' };
    play(q('.story-gate__leaf--left'), [{ transform: 'rotateY(82deg)' }, { transform: 'rotateY(0deg)' }], shut);
    play(q('.story-gate__leaf--right'), [{ transform: 'rotateY(-82deg)' }, { transform: 'rotateY(0deg)' }], shut);
    const doneAt = delayMs + BACK_MS * 0.62 + 640;
    play(dive, [{ opacity: 1 }, { opacity: 0 }], { duration: 520 * slow, delay: doneAt * slow, easing: 'ease-in-out' });
    backTimers.push(setTimeout(stopGoingBack, (doneAt + 560) * slow));
}

/**
 * A cold start that ends at the sign-in screen: as the loading scene melts, its valley becomes the
 * picture in the book. delayMs is how long the loading scene still covers the screen.
 */
export function playAuthGateArrival({ delayMs = 0 } = {}) {
    const authScreen = document.getElementById('auth-screen');
    if (!authScreen || prefersReducedMotion() || typeof Element.prototype.animate !== 'function') return;
    stopGoingBack();
    dressStoryScene(authScreen);
    if (delayMs <= 0) return;
    // Built just before it is needed, so the loading film has the machine to itself.
    const lead = Math.min(delayMs, 450);
    backTimers.push(setTimeout(() => {
        if (authScreen.classList.contains('hidden')) return;
        const dive = buildDive();
        dive.classList.add('story-dive--under');
        drawBackIntoPage(dive, lead + 260);
    }, delayMs - lead));
}

let veil = null;
let veilSafetyTimer = 0;
let exitPending = false;

function dropVeil() {
    clearTimeout(veilSafetyTimer);
    const current = veil;
    veil = null;
    if (!current) return;
    play(current, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 });
    setTimeout(() => current.remove(), 540);
}

/**
 * Log out with a walk back out through the gate: the app melts into the valley, then doSignOut
 * runs. The sign-in screen picks it up with playAuthGateExit().
 */
export async function walkOutThroughGate(doSignOut) {
    if (prefersReducedMotion() || !document.getElementById('auth-screen') || typeof Element.prototype.animate !== 'function') {
        await doSignOut();
        return;
    }
    veil?.remove();
    veil = buildDive();
    // It takes every press while the app is being left.
    veil.style.pointerEvents = 'auto';
    veil.querySelector('.story-gate').style.visibility = 'hidden';
    play(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 420 * slowFactor(), easing: 'ease-in-out' });
    clearTimeout(veilSafetyTimer);
    // Never leave the screen covered if the sign-out stalls.
    veilSafetyTimer = setTimeout(dropVeil, 6000);
    await new Promise((resolve) => setTimeout(resolve, 440 * slowFactor()));
    exitPending = true;
    try {
        await doSignOut();
    } catch (error) {
        exitPending = false;
        dropVeil();
        throw error;
    }
}

/** True once, right after walkOutThroughGate signed the user out. */
export function consumeGateExit() {
    const pending = exitPending;
    exitPending = false;
    return pending;
}

/** The sign-in screen after logging out: the valley draws back into its page and the doors close. */
export function playAuthGateExit() {
    cancelAuthGate();
    stopGoingBack();
    dressStoryScene(document.getElementById('auth-screen'));
    clearTimeout(veilSafetyTimer);
    const dive = veil;
    veil = null;
    if (!dive) return;
    if (prefersReducedMotion()) {
        dive.remove();
        return;
    }
    dive.style.pointerEvents = 'none';
    // Give the freshly shown page one frame to settle before measuring it.
    backDive = dive;
    requestAnimationFrame(() => { if (backDive === dive) drawBackIntoPage(dive, 60); });
}

/** The book's pictures are fetched the first time the sign-in screen is really shown. */
export function watchAuthPictures() {
    const screen = document.getElementById('auth-screen');
    if (!screen || typeof MutationObserver === 'undefined') return;
    const dress = () => { if (!screen.classList.contains('hidden')) dressStoryScene(screen); };
    new MutationObserver(dress).observe(screen, { attributes: true, attributeFilter: ['class'] });
    window.matchMedia?.('(min-width: 1024px)').addEventListener?.('change', dress);
    window.addEventListener('gcq:sky-scene', dress);
    dress();
}

if (import.meta.env?.DEV && typeof window !== 'undefined') {
    // Lets the gate be previewed in dev without a real sign-in.
    window.__gcqAuthGate = { playAuthGateEntrance, cancelAuthGate, playAuthGateArrival, playAuthGateExit, walkOutThroughGate };
}
