// The Campfire's painted night: a clearing above a moonlit lake, with a glowing tent and big framing trees.
// Everything is painted ONCE per size into canvases. Firelight is a second, warm painting of the same land
// that fades in and out (opacity only), so a weak classroom laptop never repaints the forest.
import { FIRE_W, FIRE_H } from './fireParticlesCore.mjs';

const TAU = Math.PI * 2;
/** Tiny deterministic noise: the same trees and stones on every laptop and every render. */
const noise = (i, seed) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };

function brush(canvas, w, h, dpr) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
}
function ramp(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([p, color]) => g.addColorStop(p, color));
    return g;
}
function glow(c, x, y, r, stops) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([p, color]) => g.addColorStop(p, color));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

function paintSky(c, w, h) {
    c.fillStyle = ramp(c, 0, 0, 0, h * 0.72, [[0, '#070b2a'], [0.3, '#101a4e'], [0.58, '#2b2f78'], [0.8, '#5a4490'], [0.94, '#8d5a96'], [1, '#b07491']]);
    c.fillRect(0, 0, w, h);
    // The Milky Way: soft overlapping clouds along one rising line, with star dust in it.
    c.globalCompositeOperation = 'screen';
    const along = (t) => ({ x: w * (-0.05 + t * 1.1), y: h * (0.5 - t * 0.5 + Math.sin(t * 5) * 0.025) });
    for (let i = 0; i < 46; i++) {
        const p = along(i / 45), r = h * (0.09 + noise(i, 2) * 0.13);
        const tone = ['#4d63c8', '#8a5bc4', '#3f86b8', '#b56a9e'][i % 4];
        glow(c, p.x, p.y + (noise(i, 4) - 0.5) * h * 0.13, r, [[0, tone + '30'], [0.5, tone + '14'], [1, tone + '00']]);
    }
    for (let i = 0; i < 520; i++) {
        const p = along(noise(i, 6)), spread = (noise(i, 7) + noise(i, 8) + noise(i, 9) - 1.5) * h * 0.22;
        c.globalAlpha = 0.12 + noise(i, 10) * 0.5;
        c.fillStyle = i % 5 ? '#e8ecff' : '#ffe6c0';
        c.fillRect(p.x, p.y + spread, 1.3, 1.3);
    }
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 190; i++) {
        const x = noise(i, 12) * w, y = Math.pow(noise(i, 13), 1.25) * h * 0.55, r = 0.6 + Math.pow(noise(i, 14), 4) * 1.9;
        c.globalAlpha = 0.45 + noise(i, 15) * 0.55;
        c.fillStyle = i % 6 === 0 ? '#ffe1b5' : i % 7 === 0 ? '#bcd4ff' : '#fff';
        c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
}

function ridge(c, w, y, amp, seed, base, fill) {
    c.beginPath(); c.moveTo(0, base); c.lineTo(0, y);
    const n = 14;
    let px = 0, py = y;
    for (let i = 1; i <= n; i++) {
        const x = w * i / n, ny = y - (noise(i, seed) - 0.35) * amp;
        c.quadraticCurveTo(px + (x - px) * 0.35, py - (i % 2 ? amp * 0.12 : -amp * 0.04), x, ny); px = x; py = ny;
    }
    c.lineTo(w, base); c.closePath(); c.fillStyle = fill; c.fill();
}

/** A storybook pine: four soft, overlapping skirts, darker underneath, moonlight on the right edge. */
function pine(c, x, base, s, tone) {
    const [dark, mid, rim] = tone;
    c.fillStyle = '#1a1430'; c.fillRect(x - s * 0.035, base - s * 0.16, s * 0.07, s * 0.18);
    for (let k = 3; k >= 0; k--) {
        const top = base - s + k * s * 0.19, bottom = top + s * 0.36, half = s * (0.13 + k * 0.075);
        const skirt = (dx) => {
            c.beginPath(); c.moveTo(x, top);
            c.quadraticCurveTo(x + half * 0.35 + dx, top + s * 0.2, x + half + dx, bottom);
            c.quadraticCurveTo(x + half * 0.5, bottom - s * 0.035, x + half * 0.2, bottom + s * 0.012);
            c.quadraticCurveTo(x, bottom - s * 0.03, x - half * 0.3, bottom + s * 0.012);
            c.quadraticCurveTo(x - half * 0.6, bottom - s * 0.03, x - half, bottom);
            c.quadraticCurveTo(x - half * 0.35, top + s * 0.2, x, top); c.closePath();
        };
        skirt(0); c.fillStyle = ramp(c, 0, top, 0, bottom, [[0, mid], [1, dark]]); c.fill();
        c.save(); skirt(0); c.clip(); c.strokeStyle = rim; c.lineWidth = s * 0.03;
        c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + half * 0.35, top + s * 0.2, x + half, bottom); c.stroke(); c.restore();
    }
}

function tent(c, x, base, s) {
    glow(c, x, base - s * 0.3, s * 1.5, [[0, '#ffb45c55'], [0.5, '#ff9a4a1c'], [1, '#ff9a4a00']]);
    const side = (dir) => { c.beginPath(); c.moveTo(x, base - s * 0.78); c.quadraticCurveTo(x + dir * s * 0.34, base - s * 0.42, x + dir * s * 0.72, base); c.lineTo(x, base); c.closePath(); };
    side(-1); c.fillStyle = ramp(c, x - s * 0.7, base, x, base - s * 0.5, [[0, '#8a3f3a'], [1, '#e08a4e']]); c.fill();
    side(1); c.fillStyle = ramp(c, x, base - s * 0.5, x + s * 0.7, base, [[0, '#f3a75f'], [1, '#a14c40']]); c.fill();
    c.save(); side(1); c.clip(); c.strokeStyle = '#fff1cf55'; c.lineWidth = s * 0.05;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x, base - s * 0.78); c.lineTo(x + s * 0.24 * i, base); c.stroke(); }
    c.restore();
    c.beginPath(); c.moveTo(x, base - s * 0.62); c.quadraticCurveTo(x - s * 0.05, base - s * 0.2, x - s * 0.24, base); c.lineTo(x + s * 0.2, base); c.quadraticCurveTo(x + s * 0.06, base - s * 0.25, x, base - s * 0.62);
    c.fillStyle = ramp(c, 0, base - s * 0.6, 0, base, [[0, '#ffd98a'], [1, '#fff3c9']]); c.fill();
    c.strokeStyle = '#5c2a2a'; c.lineWidth = s * 0.022; c.beginPath(); c.moveTo(x - s * 0.03, base - s * 0.86); c.lineTo(x + s * 0.02, base - s * 0.72); c.moveTo(x + s * 0.03, base - s * 0.86); c.lineTo(x - s * 0.02, base - s * 0.72); c.stroke();
}

function paintLand(c, w, h) {
    const far = h * 0.6, water = h * 0.665, shore = h * 0.735;
    ridge(c, w, far - h * 0.05, h * 0.13, 3, water, ramp(c, 0, far - h * 0.18, 0, water, [[0, '#4d4793'], [0.7, '#75589c'], [1, '#8f6a9f']]));
    ridge(c, w, far + h * 0.015, h * 0.075, 8, water, ramp(c, 0, far - h * 0.05, 0, water, [[0, '#34387e'], [1, '#4c4a8c']]));
    // The lake, holding the light of the sky and a broken path of moonlight.
    c.fillStyle = ramp(c, 0, water, 0, shore + h * 0.05, [[0, '#8a6ba8'], [0.35, '#4d51a0'], [1, '#1c2a66']]); c.fillRect(0, water, w, h * 0.13);
    const moonX = w * 0.885;
    for (let i = 0; i < 44; i++) {
        const t = i / 43, y = water + t * h * 0.085, len = w * (0.012 + noise(i, 20) * 0.05) * (0.5 + t);
        c.globalAlpha = 0.5 - t * 0.28; c.fillStyle = '#fff1d6';
        c.beginPath(); c.ellipse(moonX + (noise(i, 21) - 0.5) * w * 0.07 * (0.4 + t), y, len / 2, 1.1 + t * 1.2, 0, 0, TAU); c.fill();
    }
    for (let i = 0; i < 40; i++) { c.globalAlpha = 0.16; c.fillStyle = '#cfd6ff'; c.beginPath(); c.ellipse(noise(i, 23) * w, water + noise(i, 24) * h * 0.09, 14 + noise(i, 25) * 46, 1, 0, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    // Woods on the far shore, then the wooded banks that open onto the clearing.
    const wood = (n, seed, y, lo, hi, tone, gap = 0) => {
        for (let i = 0; i < n; i++) {
            const x = (i + noise(i, seed) * 0.8) / n * w * 1.04 - w * 0.02, off = Math.abs(x / w - 0.5) * 2;
            if (off < gap) continue;
            pine(c, x, y - (off - gap) * h * 0.0 + noise(i, seed + 1) * h * 0.012, (lo + noise(i, seed + 2) * (hi - lo)) * h * (0.75 + off * 0.35), tone);
        }
    };
    wood(Math.round(w / 26), 30, water + h * 0.012, 0.035, 0.07, ['#2b2f6d', '#3b3f84', '#8f8ad0']);
    wood(Math.round(w / 40), 36, shore + h * 0.012, 0.1, 0.19, ['#15224f', '#22346b', '#6f86cc'], 0.46);
    // The meadow
    c.beginPath(); c.moveTo(0, shore - h * 0.01); c.bezierCurveTo(w * 0.22, shore - h * 0.03, w * 0.32, shore + h * 0.035, w * 0.5, shore + h * 0.035); c.bezierCurveTo(w * 0.7, shore + h * 0.035, w * 0.8, shore - h * 0.03, w, shore - h * 0.005); c.lineTo(w, h); c.lineTo(0, h); c.closePath();
    c.fillStyle = ramp(c, 0, shore - h * 0.03, 0, h, [[0, '#24406e'], [0.35, '#19305a'], [1, '#0c1838']]); c.fill();
    const s = Math.min(h * 0.24, w * 0.16);
    tent(c, w * 0.17, shore + h * 0.055, s);
    wood(Math.round(w / 90), 44, shore + h * 0.055, 0.2, 0.33, ['#0e1a40', '#193059', '#5d7fc4'], 0.84);
    // Grass and night flowers
    for (let i = 0; i < 420; i++) {
        const y = shore + h * (0.045 + noise(i, 50) * 0.23), x = noise(i, 51) * w, k = (y - shore) / (h * 0.27), len = 4 + k * 13;
        c.strokeStyle = i % 3 ? '#2f5a86' : '#3f7393'; c.globalAlpha = 0.45; c.lineWidth = 1 + k;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (noise(i, 52) - 0.5) * 6, y - len * 0.6, x + (noise(i, 52) - 0.5) * 14, y - len); c.stroke();
        if (i % 14 === 0) { c.globalAlpha = 0.85; c.fillStyle = ['#ffe6a8', '#e5b8ff', '#ffb3c4'][i % 3]; c.beginPath(); c.arc(x, y - len, 1.6 + k * 1.6, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
}

/** Two great trees and a fringe of leaves: the edge of the clearing we are looking in from. */
function paintFrame(c, w, h) {
    const trunk = (dir) => {
        c.save(); if (dir < 0) { c.translate(w, 0); c.scale(-1, 1); }
        c.fillStyle = ramp(c, 0, 0, w * 0.075, 0, [[0, '#0a0f2c'], [1, '#1a2350']]);
        c.beginPath(); c.moveTo(-10, -10); c.lineTo(w * 0.036, -10); c.bezierCurveTo(w * 0.03, h * 0.35, w * 0.032, h * 0.65, w * 0.075, h * 1.01); c.lineTo(-10, h * 1.01); c.closePath(); c.fill();
        c.strokeStyle = '#33427f'; c.lineWidth = 2; c.globalAlpha = 0.5;
        for (let i = 0; i < 5; i++) { const x = w * 0.006 * (i + 0.6); c.beginPath(); c.moveTo(x, h * 0.12 * i); c.bezierCurveTo(x - 5, h * 0.3, x + 7, h * 0.6, x + w * 0.004 * i, h * 0.95); c.stroke(); }
        c.globalAlpha = 1;
        for (let i = 0; i < 95; i++) {
            const t = noise(i, 60), u = noise(i, 61), x = t * t * w * 0.2 - w * 0.02, y = u * h * 0.2 * (1 - t * 0.75) - h * 0.02, r = h * (0.022 + noise(i, 62) * 0.03);
            c.fillStyle = ['#0b1436', '#111d47', '#182858'][i % 3];
            c.beginPath(); c.ellipse(x, y, r * 1.35, r * 0.72, 0.5 + noise(i, 63) * 0.9, 0, TAU); c.fill();
        }
        // Ferns at its foot
        for (let i = 0; i < 26; i++) {
            const x = noise(i, 66) * w * 0.12, a = -1.9 + noise(i, 67) * 0.95, len = h * (0.06 + noise(i, 68) * 0.08);
            c.strokeStyle = i % 2 ? '#12224c' : '#1b3262'; c.lineWidth = h * 0.009; c.lineCap = 'round';
            c.beginPath(); c.moveTo(x, h * 1.01); c.quadraticCurveTo(x + Math.cos(a) * len * 0.3, h - len * 0.8, x + Math.cos(a) * len, h + Math.sin(a) * len); c.stroke();
        }
        c.restore();
    };
    trunk(1); trunk(-1);
}

/** The same shapes painted in firelight: only where the land is, strongest beside the hearth. */
function paintFirelight(c, w, h, layers) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    layers.forEach((layer) => c.drawImage(layer, 0, 0)); c.restore();
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#ff9a4a'; c.globalAlpha = 1;
    c.save(); c.translate(w / 2, h * 0.93); c.scale(1, 0.52);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.52);
    [[0, 'rgba(255,190,96,.78)'], [0.22, 'rgba(255,142,66,.52)'], [0.55, 'rgba(240,96,60,.2)'], [1, 'rgba(200,70,70,0)']].forEach(([p, color]) => g.addColorStop(p, color));
    c.fillStyle = g; c.fillRect(-w, -h * 2.2, w * 2, h * 4); c.restore();
    c.globalCompositeOperation = 'source-over';
}

function stone(c, x, y, rx, ry, seed, lit) {
    const path = (k = 1, dx = 0, dy = 0) => {
        c.beginPath();
        for (let i = 0; i <= 9; i++) {
            const a = i / 9 * TAU, r = k * (0.9 + noise(i % 9, seed) * 0.18), px = x + dx + Math.cos(a) * rx * r, py = y + dy + Math.sin(a) * ry * r;
            const b = (i - 0.5) / 9 * TAU; if (i) c.quadraticCurveTo(x + dx + Math.cos(b) * rx * r * 1.1, y + dy + Math.sin(b) * ry * r * 1.1, px, py); else c.moveTo(px, py);
        }
        c.closePath();
    };
    path(); c.fillStyle = lit ? ramp(c, 0, y - ry, 0, y + ry, [[0, '#ffc487'], [0.45, '#d9804e'], [1, '#7a3b3c']]) : ramp(c, 0, y - ry, 0, y + ry, [[0, '#7a83b8'], [0.5, '#4b5288'], [1, '#262a56']]); c.fill();
    c.strokeStyle = lit ? '#5a2430' : '#171a3c'; c.lineWidth = 2.4; c.stroke();
    path(0.52, -rx * 0.16, -ry * 0.34); c.fillStyle = lit ? '#ffe0a6aa' : '#a3add866'; c.fill();
}
function log(c, x1, y1, x2, y2, r, lit) {
    const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
    c.save(); c.translate(x1, y1); c.rotate(a);
    c.beginPath(); c.roundRect(0, -r, len, r * 2, r * 0.7);
    c.fillStyle = lit ? ramp(c, 0, -r, 0, r, [[0, '#ffb066'], [0.4, '#b85a30'], [1, '#5c2420']]) : ramp(c, 0, -r, 0, r, [[0, '#8a6058'], [0.45, '#5c3b45'], [1, '#2c1c34']]); c.fill();
    c.strokeStyle = lit ? '#48181c' : '#1d1230'; c.lineWidth = 2.6; c.stroke();
    c.lineWidth = 2; c.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) { const y = -r * 0.55 + i * r * 0.32, x = 14 + noise(i, 71) * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len * (0.2 + noise(i, 72) * 0.4), y + 1); c.stroke(); }
    c.globalAlpha = 1;
    for (const x of [0, len]) {
        c.beginPath(); c.ellipse(x, 0, r * 0.55, r, 0, 0, TAU); c.fillStyle = lit ? '#ffd796' : '#c79a7e'; c.fill(); c.lineWidth = 2.4; c.stroke();
        c.lineWidth = 1.4; for (const k of [0.62, 0.3]) { c.beginPath(); c.ellipse(x, 0, r * 0.55 * k, r * k, 0, 0, TAU); c.stroke(); }
    }
    c.restore();
}
const RING = Array.from({ length: 14 }, (_, i) => {
    const a = (i + 0.35) / 14 * TAU, front = Math.sin(a) > 0.02;
    return { a, front, x: 240 + Math.cos(a) * 158, y: 510 + Math.sin(a) * 34, rx: (front ? 29 : 23) + noise(i, 4) * 6, ry: (front ? 20 : 14) + noise(i, 9) * 5, i };
});
function hearthBack(c, lit) {
    if (!lit) { c.fillStyle = '#060a22'; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(240, 522, 212, 44, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = lit ? '#e0632c' : '#191433'; c.beginPath(); c.ellipse(240, 510, 140, 28, 0, 0, TAU); c.fill();
    if (lit) glow(c, 240, 508, 130, [[0, '#ffe08acc'], [0.5, '#ff8a3a66'], [1, '#ff5a1f00']]);
    RING.filter((s) => !s.front).forEach((s) => stone(c, s.x, s.y, s.rx, s.ry, s.i + 3, lit));
    [[166, 520, 236, 396, 11], [316, 520, 244, 392, 11], [204, 524, 250, 404, 9], [282, 524, 230, 408, 9]].forEach((p) => log(c, ...p, lit));
}
function hearthFront(c, lit) {
    log(c, 128, 536, 336, 500, 17, lit); log(c, 146, 500, 354, 538, 17, lit);
    RING.filter((s) => s.front).sort((a, b) => a.y - b.y).forEach((s) => stone(c, s.x, s.y, s.rx, s.ry, s.i + 3, lit));
}

export const NIGHT_MARKUP = '<div class="cf-night" aria-hidden="true"><canvas class="cf-sky"></canvas><i class="cf-twinkles cf-twinkles--a"></i><i class="cf-twinkles cf-twinkles--b"></i><i class="cf-shooting"></i>';
export const LAND_MARKUP = '<div class="cf-land-wrap" aria-hidden="true"><canvas class="cf-landscape"></canvas><canvas class="cf-frame"></canvas><canvas class="cf-firelight" data-lit></canvas></div>';
export const HEARTH_MARKUP = '<div class="cf-hearth" aria-hidden="true"><i class="cf-fire-halo" data-lit></i><canvas data-hearth="back"></canvas><canvas data-hearth="back" data-lit></canvas><canvas class="cf-fire"></canvas><canvas data-hearth="front"></canvas><canvas data-hearth="front" data-lit></canvas></div>';

/** Paint the whole night for this window size. Returns { dispose }. */
export function paintNight(root, { lite = false } = {}) {
    const dpr = Math.min(globalThis.devicePixelRatio || 1, lite ? 1 : 1.5);
    const el = (cls) => root.querySelector(cls);
    let size = '', timer = 0;
    const paint = () => {
        const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight;
        if (size === w + 'x' + h) return;
        size = w + 'x' + h;
        paintSky(brush(el('.cf-sky'), w, h, dpr), w, h);
        paintLand(brush(el('.cf-landscape'), w, h, dpr), w, h);
        if (!el('.cf-frame')) return; // the Ember Oaths window only wants the view
        paintFrame(brush(el('.cf-frame'), w, h, dpr), w, h);
        // Firelight is soft: half the pixels are plenty.
        const lit = el('.cf-firelight'), half = document.createElement('canvas');
        const hc = brush(half, w, h, dpr);
        paintFirelight(hc, w, h, [el('.cf-landscape'), el('.cf-frame')]);
        lit.width = Math.round(w / 2 * dpr); lit.height = Math.round(h / 2 * dpr);
        lit.getContext('2d').drawImage(half, 0, 0, lit.width, lit.height);
    };
    root.querySelectorAll('[data-hearth]').forEach((canvas) => {
        const c = brush(canvas, FIRE_W, FIRE_H, Math.max(1, dpr));
        (canvas.dataset.hearth === 'back' ? hearthBack : hearthFront)(c, 'lit' in canvas.dataset);
    });
    paint();
    const onResize = () => { clearTimeout(timer); timer = setTimeout(paint, 180); };
    addEventListener('resize', onResize);
    return { dispose() { clearTimeout(timer); removeEventListener('resize', onResize); } };
}
