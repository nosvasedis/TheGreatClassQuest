// Award Stars: a three-star award sends a wave across the whole tab. It gives every other cloud in view a
// small swoosh and, for a blink, the colour of the virtue their classmate has just been praised for.
// When and how each cloud moves: features/awardWavePlan.mjs. The wave itself is one ready-painted ring
// (painted while idle by ui/awardFxSprites.js) that only grows; clouds move by transform, and the colour
// is a copy of the cloud's own art in the virtue's palette that only fades. Never takes a tap.

import { quietly } from '../utils/runtimeMetrics.js';
import { WAVE_START_MS, planWave } from '../features/awardWavePlan.mjs';

const SIZE = 720;
const MID = SIZE / 2;
/** Where the crest is painted: the ring meets a cloud when the plan says so. */
const CREST = 300;

const PALETTES = {
    teamwork: { top: '#fbf8ff', mid: '#e4d8ff', bot: '#b294f8', belly: '#8660ea', heart: '#f3edff', rim: 'rgba(124, 58, 237, 0.75)', glint: '#ffffff', halo: 'rgba(167, 139, 250, 0.75)' },
    creativity: { top: '#fff7fb', mid: '#ffd9ec', bot: '#fa94c8', belly: '#ea58a5', heart: '#ffeef7', rim: 'rgba(219, 39, 119, 0.7)', glint: '#fde047', halo: 'rgba(249, 168, 212, 0.8)' },
    respect: { top: '#f5fffa', mid: '#cff7e4', bot: '#78d9ae', belly: '#36b681', heart: '#ebfdf5', rim: 'rgba(5, 150, 105, 0.7)', glint: '#ffffff', halo: 'rgba(110, 231, 183, 0.8)' },
    focus: { top: '#fffdf4', mid: '#ffeabb', bot: '#ffb84d', belly: '#f08a24', heart: '#fff8e6', rim: 'rgba(217, 119, 6, 0.75)', glint: '#ffffff', halo: 'rgba(252, 211, 77, 0.8)' }
};

// ───────────── The four rings ─────────────

function board() {
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    const g = c.getContext('2d');
    g.translate(MID, MID);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    return [c, g];
}

/** The light the crest pulls behind it: clear in the middle, so the hero is never covered. */
function wash(g, rgb, inner, strength) {
    const fill = g.createRadialGradient(0, 0, inner, 0, 0, CREST + 44);
    fill.addColorStop(0, `rgba(${rgb}, 0)`);
    fill.addColorStop((CREST - inner) / (CREST + 44 - inner), `rgba(${rgb}, ${strength})`);
    fill.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = fill;
    g.beginPath();
    g.arc(0, 0, CREST + 44, 0, Math.PI * 2);
    g.fill();
}

/** A closed line around the crest that swings in and out `count` times. */
function swing(g, count, depth, shift, radius = CREST) {
    g.beginPath();
    for (let i = 0; i <= 360; i += 1) {
        const a = (i * Math.PI) / 180;
        const r = radius + Math.sin(a * count + shift) * depth;
        if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
}

/** Two ribbons plaited round each other. */
function paintTeamwork() {
    const [c, g] = board();
    wash(g, '139, 92, 246', 130, 0.34);
    [['#8b5cf6', 0], ['#38bdf8', Math.PI]].forEach(([hue, shift]) => {
        swing(g, 18, 13, shift);
        g.lineWidth = 13;
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.stroke();
        g.lineWidth = 8;
        g.strokeStyle = hue;
        g.stroke();
    });
    return c;
}

/** A wobbly rainbow with confetti riding on it. */
function paintCreativity() {
    const [c, g] = board();
    wash(g, '236, 72, 153', 130, 0.3);
    ['#a855f7', '#22d3ee', '#4ade80', '#facc15', '#ec4899'].forEach((hue, i) => {
        swing(g, 7, 17, 0.6, CREST - 14 + i * 5.5);
        g.lineWidth = 6;
        g.strokeStyle = hue;
        g.globalAlpha = 0.8;
        g.stroke();
    });
    g.globalAlpha = 1;
    const hues = ['#ec4899', '#facc15', '#22d3ee', '#a855f7', '#4ade80'];
    for (let i = 0; i < 40; i += 1) {
        const a = (Math.PI * 2 * i) / 40 + Math.random() * 0.1;
        const r = CREST + 26 - Math.random() * 100;
        g.save();
        g.translate(Math.cos(a) * r, Math.sin(a) * r);
        g.rotate(Math.random() * 6);
        g.fillStyle = hues[i % hues.length];
        g.beginPath();
        if (i % 2) g.roundRect(-6, -3, 12, 6, 2); else g.arc(0, 0, 4, 0, Math.PI * 2);
        g.fill();
        g.restore();
    }
    return c;
}

/** One broad calm swell, with a thin line of leaves on its crest. */
function paintRespect() {
    const [c, g] = board();
    wash(g, '52, 211, 153', 90, 0.32);
    g.beginPath();
    g.arc(0, 0, CREST, 0, Math.PI * 2);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(5, 150, 105, 0.8)';
    g.stroke();
    for (let i = 0; i < 56; i += 1) {
        g.save();
        g.rotate((Math.PI * 2 * i) / 56);
        g.translate(CREST, 0);
        g.rotate(Math.PI / 2 + (i % 2 ? 0.62 : -0.62));
        g.fillStyle = i % 2 ? '#10b981' : '#34d399';
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(12, -8, 27, 0);
        g.quadraticCurveTo(12, 8, 0, 0);
        g.fill();
        g.restore();
    }
    return c;
}

/** One thin, sharp line of light with fine needles behind it. */
function paintFocus() {
    const [c, g] = board();
    wash(g, '251, 191, 36', 190, 0.34);
    for (let i = 0; i < 72; i += 1) {
        g.save();
        g.rotate((Math.PI * 2 * i) / 72);
        const from = CREST - (i % 3 ? 44 : 92);
        const fill = g.createLinearGradient(from, 0, CREST, 0);
        fill.addColorStop(0, 'rgba(245, 158, 11, 0)');
        fill.addColorStop(1, 'rgba(245, 158, 11, 0.9)');
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(from, 0);
        g.lineTo(CREST, -2.4);
        g.lineTo(CREST, 2.4);
        g.fill();
        g.restore();
    }
    [[11, 'rgba(251, 191, 36, 0.55)'], [5, '#f59e0b'], [2, '#fffbeb']].forEach(([width, hue]) => {
        g.beginPath();
        g.arc(0, 0, CREST, 0, Math.PI * 2);
        g.lineWidth = width;
        g.strokeStyle = hue;
        g.stroke();
    });
    return c;
}

/** Pictures to paint while idle: [name, painter]. */
export const WAVE_JOBS = [
    ['wave-teamwork', paintTeamwork], ['wave-creativity', paintCreativity],
    ['wave-respect', paintRespect], ['wave-focus', paintFocus]
];

// ───────────── The wave ─────────────

/** The other clouds on screen, measured together before anything is drawn. */
export function readWaveClouds(card) {
    const found = [];
    document.querySelectorAll('.student-cloud-card').forEach((el) => {
        if (el === card) return;
        const r = el.getBoundingClientRect();
        if (r.width && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth) {
            found.push({ el, x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }
    });
    return found;
}

/** Clouds still swaying from the wave before: a second wave passes over them. */
const swaying = new WeakSet();

function swoosh(lift, push, late) {
    const anim = lift.animate(push.frames, { duration: push.duration, delay: Math.max(0, WAVE_START_MS + push.delay - late) });
    const done = () => swaying.delete(lift);
    swaying.add(lift);
    anim.onfinish = done;
    anim.oncancel = done;
}

const fade = (peak) => [{ opacity: 0 }, { opacity: peak, offset: 0.24 }, { opacity: peak, offset: 0.46 }, { opacity: 0 }];

/** The cloud's own art again, in the virtue's colours, laid over it and faded in and out. */
function tint(cloudEl, virtue, timing, peak) {
    const art = cloudEl.querySelector('.aw-cloud__art');
    if (!art) return;
    const copy = document.createElement('div');
    copy.className = 'aw-cloud__tint';
    for (const [name, value] of Object.entries(PALETTES[virtue])) copy.style.setProperty(`--awc-${name}`, value);
    // Only the ids change: the colour variables must stay --awc-*.
    copy.innerHTML = art.outerHTML.replace(/(id="|#)awc-/g, '$1awcv-');
    art.after(copy);
    const anim = copy.animate(fade(peak), { ...timing, fill: 'both' });
    anim.onfinish = () => copy.remove();
    anim.oncancel = () => copy.remove();
}

/** Weak machines: only the glow behind the cloud takes the colour. */
function glow(cloudEl, virtue, timing) {
    const halo = cloudEl.querySelector('.aw-cloud__halo');
    if (!halo) return;
    halo.style.setProperty('--awc-halo', PALETTES[virtue].halo);
    const anim = halo.animate(fade(1), timing);
    const done = () => halo.style.removeProperty('--awc-halo');
    anim.onfinish = done;
    anim.oncancel = done;
}

/**
 * @param {(picture: string, size: number, frames: object[], timing: object) => void} throwPicture draws one ready picture at the stars
 * @param {{ virtue: string, origin: {x: number, y: number}, clouds: {el: HTMLElement, x: number, y: number}[], light: boolean }} wave
 */
export function playAwardWave(throwPicture, { virtue, origin, clouds, light }) {
    const plan = planWave({ virtue, origin, clouds, view: { width: window.innerWidth, height: window.innerHeight } });
    if (!plan) return;
    // It runs on past the far corner, so the crest leaves the screen instead of fading on it.
    const grown = (plan.radius * 1.12) / CREST;
    const turn = { teamwork: 24, creativity: -16, respect: 0, focus: 0 }[virtue];
    throwPicture(`wave-${virtue}`, SIZE, [
        { transform: 'scale(0) rotate(0deg)', opacity: 0 },
        { transform: `scale(${grown * 0.08}) rotate(${turn * 0.08}deg)`, opacity: 1, offset: 0.08 },
        { transform: `scale(${grown * 0.7}) rotate(${turn * 0.7}deg)`, opacity: 0.9, offset: 0.7 },
        { transform: `scale(${grown}) rotate(${turn}deg)`, opacity: 0.35 }
    ], { duration: plan.travel * 1.12, delay: WAVE_START_MS, easing: 'linear' });

    const start = performance.now();
    const queue = plan.pushes.map((push) => ({ push, el: clouds[push.index].el }));
    // One cloud a frame, well before the wave: the copies never arrive all at once.
    const next = () => {
        const item = queue.shift();
        if (!item) return;
        try {
            const lift = item.el.isConnected ? item.el.querySelector('.aw-card__lift') : null;
            if (lift?.animate && !swaying.has(lift)) {
                const late = performance.now() - start;
                swoosh(lift, item.push, late);
                const cloudEl = lift.querySelector('.aw-cloud');
                const timing = { duration: item.push.duration + 260, delay: Math.max(0, WAVE_START_MS + item.push.delay - late), easing: 'ease-in-out' };
                if (cloudEl && light) glow(cloudEl, virtue, timing);
                else if (cloudEl) tint(cloudEl, virtue, timing, 0.55 + 0.45 * item.push.strength);
            }
        } catch (error) { quietly('ui/awardWave.js')(error); }
        requestAnimationFrame(next);
    };
    setTimeout(() => requestAnimationFrame(next), 180);
}
