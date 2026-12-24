// features/skyTheater/stage.js — one visit: a canvas over the header sky that exists only while
// somebody is flying. The visitor comes from its picture sheet; ribbons, banner, beam and dust are
// drawn around it. One loop, one canvas, nothing left behind.
import { UNIT, SHEETS } from './sheets.mjs';
import { FLIGHTS, leanAt } from './flights.js';
import { createDust } from './dust.js';

const TAU = Math.PI * 2;
const SKY_HEIGHT = 109; // the desktop header that the sizes in catalog.js were chosen for
const TRICK_S = 1;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const sheetUrl = (id, night) => (night
    ? new URL(`../../assets/sky-theater/${id}-night.webp`, import.meta.url).href
    : new URL(`../../assets/sky-theater/${id}-day.webp`, import.meta.url).href);

/** The visitor's frames at the very size they are shown, each with its soft shadow (or moonlit edge). */
async function loadCast(id, night, unitPx, dpr) {
    const s = SHEETS[id]; const [fw, fh, ox, oy] = night ? s.night : s.day;
    const img = new Image(); img.src = sheetUrl(id, night); await img.decode();
    const k = (unitPx * dpr) / UNIT; const pad = Math.ceil(7 * dpr); const w = Math.ceil(fw * k) + pad * 2; const h = Math.ceil(fh * k) + pad * 2;
    const frames = Array.from({ length: s.n }, (_, i) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high'; g.shadowColor = night ? 'rgba(196, 204, 255, 0.5)' : 'rgba(40, 72, 150, 0.32)'; g.shadowBlur = (night ? 5 : 4) * dpr; g.shadowOffsetY = night ? 0 : 2 * dpr;
        g.drawImage(img, (i % s.cols) * fw, Math.floor(i / s.cols) * fh, fw, fh, pad, pad, fw * k, fh * k); return c;
    });
    return { frames, cx: (pad + ox * k) / dpr, cy: (pad + oy * k) / dpr, w: w / dpr, h: h / dpr, bodyW: (fw * k) / dpr, bodyH: (fh * k) / dpr };
}

/** The banner, painted flat once; it is waved while it flies. */
async function sewBanner(text, unitPx, night, dpr, party, dir) {
    const font = `600 ${Math.round(unitPx * 0.5)}px Fredoka, "Open Sans", sans-serif`;
    try { await document.fonts?.load(font, text); } catch { /* the fallback font will do */ }
    const c = document.createElement('canvas'); let g = c.getContext('2d'); g.font = font;
    const h = Math.round(unitPx * 0.86); const w = Math.ceil(g.measureText(text).width + h * 1.5); const notch = h * 0.34;
    c.width = w * dpr; c.height = h * dpr; g = c.getContext('2d'); g.scale(dpr, dpr);
    const cloth = g.createLinearGradient(0, 0, 0, h);
    for (const [at, col] of night ? [[0, '#f1eeff'], [1, '#c9c6fb']] : party ? [[0, '#fff9d9'], [1, '#ffdf94']] : [[0, '#fffdf6'], [1, '#ffe9c9']]) cloth.addColorStop(at, col);
    // The end furthest from the plane is a swallowtail. Flying left, the cloth is mirrored but not its words.
    if (dir === -1) { g.translate(w, 0); g.scale(-1, 1); }
    const cut = (m) => { g.beginPath(); g.moveTo(m * 1.8, m); g.lineTo(w - m, m); g.lineTo(w - m, h - m); g.lineTo(m * 1.8, h - m); g.lineTo(notch + m, h / 2); g.closePath(); };
    g.lineJoin = 'round'; cut(1); g.fillStyle = cloth; g.fill();
    cut(h * 0.11); g.strokeStyle = night ? 'rgba(124, 108, 226, 0.6)' : 'rgba(255, 122, 142, 0.7)'; g.lineWidth = Math.max(1, h * 0.035); g.setLineDash([h * 0.13, h * 0.09]); g.stroke(); g.setLineDash([]);
    if (dir === -1) { g.scale(-1, 1); g.translate(-w, 0); }
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = night ? '#4b3fb4' : '#c23a63'; g.fillText(text, (w + dir * notch) / 2, h * 0.54);
    return { c, w, h };
}

const RAINBOW = { day: ['#ff9db0', '#ffc58f', '#ffe98f', '#a5e8b5', '#93d3ff', '#c3b0ff'], night: ['#f58ad0', '#ffb59a', '#ffe59a', '#8fe6c8', '#86b8ff', '#ab93ff'] };

/** A ribbon laid along where the visitor has been: thin at its old end, whole at the visitor. */
function ribbon(g, path, half, shift, style, taper = 1.5) {
    if (path.length < 3) return;
    const L = []; const Rr = [];
    path.forEach((p, i) => {
        const a = path[Math.max(0, i - 1)]; const b = path[Math.min(path.length - 1, i + 1)]; const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        let nx = -(b.y - a.y) / len; let ny = (b.x - a.x) / len; if (ny < 0) { nx = -nx; ny = -ny; }
        const k = Math.sin(Math.min(1, (i / (path.length - 1)) * taper) * Math.PI / 2); const o = shift * k; const r = half * k;
        L.push([p.x + nx * (o - r), p.y + ny * (o - r)]); Rr.push([p.x + nx * (o + r), p.y + ny * (o + r)]);
    });
    g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); Rr.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = style; g.fill();
}
const fading = (g, path, stops) => { const a = path[0]; const b = path.at(-1); const f = g.createLinearGradient(a.x, 0, b.x === a.x ? a.x + 1 : b.x, 0); for (const [at, c] of stops) f.addColorStop(at, c); return f; };
const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

/**
 * Fly one visitor.
 * @param {HTMLElement} sky the header's empty layer
 * @param {{ act: import('./catalog.js').SkyTheaterAct, night?: boolean, dir?: 1 | -1, text?: string, party?: boolean,
 *           lite?: boolean, wind?: number, open?: [number, number], still?: () => boolean, onEnd?: () => void }} o  wind in px/s
 * @returns {Promise<{ stop: () => void, press: (clientX: number, clientY: number) => boolean } | null>}
 */
export async function flyVisitor(sky, { act, night = false, dir = 1, text = '', party = false, lite = false, wind = 0, open, still, onEnd } = {}) {
    const W = sky.clientWidth; const H = sky.clientHeight; if (!W || !H) return null;
    const small = W < 700; const dpr = Math.min(lite && !small ? 1 : 2, window.devicePixelRatio || 1);
    // A phone's sky is as high as the classroom's but full of words: smaller visitors there.
    const scale = small ? 0.66 : clamp(H / SKY_HEIGHT, 0.62, 1.4); const unitPx = act.px * scale;
    const [cast, banner] = await Promise.all([loadCast(act.id, night, unitPx, dpr), act.flight === 'tow' && text ? sewBanner(text, unitPx, night, dpr, party, dir) : null]);
    if (!sky.isConnected || (still && !still())) return null;

    const canvas = document.createElement('canvas'); canvas.className = 'sky-theater-canvas'; canvas.dataset.visitor = act.id; canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); sky.replaceChildren(canvas);
    const g = canvas.getContext('2d');
    const rope = unitPx * 0.4; const tail = banner ? banner.w + rope + unitPx : 0;
    const flight = FLIGHTS[act.flight]({ W, H, w: cast.bodyW, h: cast.bodyH, dir, rng: Math.random, tail, open });
    const dust = createDust({ night, scale, limit: lite ? 45 : 90, wind });
    const span = flight.duration / 1000; const cues = [...(flight.cues || [])];

    let raf = 0; let last = 0; let t = 0; let over = false; let trickAt = -1; let beam = 0; let beaming = false; let owed = 0; let fire = 0;
    let now = { x: -999, y: -999, s: 1, r: 0 }; const path = []; const bows = [];

    const turned = (px, py, p = now) => { const a = (p.r * Math.PI) / 180; const x = px * dir * unitPx * p.s; const y = py * unitPx * p.s; return [p.x + x * Math.cos(a) - y * Math.sin(a), p.y + x * Math.sin(a) + y * Math.cos(a)]; };
    // Where the trail leaves the visitor, in units of the sculpture (forwards, down).
    const FROM = { rocket: [0, 0.98], dragon: [1, 0.1], comet: [-0.25, 0.1], pegasus: [-0.55, 0.12], paperPlane: [-0.55, 0.05], treasure: [0, 0.55] };

    function cue(name) {
        const cloud = (n) => { for (let i = 0; i < n; i += 1) dust.add('smoke', now.x + (Math.random() - 0.5) * cast.bodyW * 0.75, H * 0.9 - Math.random() * 5, { push: [(Math.random() - 0.5) * 70 * scale, -Math.random() * 46 * scale], size: 1.25, back: i % 2 === 0 }); };
        if (name === 'splash') cloud(lite ? 7 : 14); else if (name === 'breathe') fire = 0.75; else if (name === 'beam-on') beaming = true; else if (name === 'beam-off') beaming = false;
    }

    function trail(dt) {
        const p = turned(...(FROM[act.id] || [-0.5, 0]));
        if (['rainbow', 'comet', 'contrail'].includes(act.trail)) { path.push({ x: p[0], y: p[1], t }); const keep = act.trail === 'contrail' ? 1.5 : act.trail === 'comet' ? 0.75 : 1.15; while (path.length && t - path[0].t > keep) path.shift(); }
        const rate = { stardust: 13, smoke: 26, feather: 1.1, confetti: 9, ember: act.id === 'dragon' ? 3 : 8, coin: 1.6, snow: 9, comet: 24, rainbow: 5 }[act.trail] || 0;
        owed += rate * dt * (lite ? 0.6 : 1); const kind = act.trail === 'rainbow' ? 'stardust' : act.trail;
        while (owed >= 1) { owed -= 1; if (p[0] > -20 && p[0] < W + 20) { const a = ((now.r - 90) * Math.PI) / 180; dust.add(kind, p[0] + (Math.random() - 0.5) * 6 * scale, p[1] + (Math.random() - 0.5) * 6 * scale, act.trail === 'smoke' ? { push: [-Math.cos(a) * 46 * scale, -Math.sin(a) * 46 * scale] } : {}); } }
        if (fire > 0) { fire -= dt; const m = turned(1.05, -0.32); for (let i = 0; i < (lite ? 1 : 3); i += 1) dust.add('ember', m[0], m[1], { push: [dir * (290 + Math.random() * 110) * scale, (Math.random() - 0.4) * 34 * scale], size: 1.5, back: false }); }
        if (beaming && Math.random() < dt * 9) dust.add('lift', now.x + (Math.random() - 0.5) * unitPx * 1.1, H * 0.92, {});
    }

    function drawTrail() {
        if (path.length < 3) return;
        if (act.trail === 'rainbow') { const bands = RAINBOW[night ? 'night' : 'day']; const b = unitPx * 0.075; bands.forEach((c, i) => ribbon(g, path, b * 0.56, (i - 2.5) * b, fading(g, path, [[0, alpha(c, 0)], [0.35, alpha(c, 0.55)], [1, alpha(c, 0.92)]]))); return; }
        if (act.trail === 'comet') { ribbon(g, path, unitPx * 0.42, 0, fading(g, path, [[0, 'rgba(255,214,110,0)'], [1, 'rgba(255,214,110,0.55)']]), 0.8); ribbon(g, path, unitPx * 0.2, 0, fading(g, path, [[0, 'rgba(255,250,220,0)'], [1, 'rgba(255,250,220,0.95)']]), 0.7); return; }
        // The paper plane's dotted line, as in a child's drawing.
        g.lineCap = 'round'; g.strokeStyle = night ? '#dfe3ff' : '#ffffff'; g.lineWidth = Math.max(1.4, unitPx * 0.06);
        for (let i = 1; i < path.length; i += 1) { const p = path[i]; const q = path[i - 1]; if (Math.floor(p.t * 11) % 2) continue; g.globalAlpha = 0.9 * (1 - (t - p.t) / 1.5); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke(); } g.globalAlpha = 1;
    }

    function drawBanner(u) {
        const speed = Math.abs(flight.at(1).x - flight.at(0).x); const hook = turned(-0.74, -0.1); const step = lite ? 6 : 4; const wave = (d) => banner.h * 0.13 * Math.min(1, d / (banner.w * 0.35)) * Math.sin(d / (banner.h * 0.95) - t * 6.2);
        const yAt = (d) => flight.at(clamp(u - d / speed, 0, 1)).y + wave(d) - unitPx * 0.1; const near = hook[0] - dir * rope;
        g.strokeStyle = night ? 'rgba(226,228,255,0.9)' : 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(1, unitPx * 0.035); const y0 = yAt(rope);
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(...hook); g.lineTo(near, y0 + s * banner.h * 0.44); g.stroke(); }
        for (let d = 0; d < banner.w; d += step) {
            const x = near - dir * d; const y = yAt(rope + d); const w = Math.min(step, banner.w - d); const slope = (yAt(rope + d + 3) - y) / 3; const left = dir === 1 ? x - w : x;
            const sx = dir === 1 ? banner.w - d - w : d;
            g.drawImage(banner.c, sx * dpr, 0, w * dpr, banner.h * dpr, left, y - banner.h / 2, w + 0.6, banner.h);
            const sh = clamp(slope * 0.55, -0.22, 0.22); if (Math.abs(sh) > 0.03) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh > 0 ? `rgba(90,60,140,${sh})` : `rgba(255,255,255,${-sh * 1.6})`; g.fillRect(left, y - banner.h / 2 + 1, w + 0.3, banner.h - 2); g.globalCompositeOperation = 'source-over'; }
        }
    }

    /** The kite's own tail: a string of bows that follows the one before it. */
    function drawKiteTail(dt) {
        const root = turned(-0.52, 0.62); const gap = unitPx * 0.24; const n = 7; if (!bows.length) for (let i = 0; i < n; i += 1) bows.push({ x: root[0] - dir * gap * i, y: root[1] + gap * i * 0.5 });
        let prev = { x: root[0], y: root[1] };
        bows.forEach((b, i) => { b.x += (-dir * 30 * scale + wind) * dt; b.y += (16 + 34 * Math.sin(t * 5 - i * 0.9)) * scale * dt; const dx = b.x - prev.x; const dy = b.y - prev.y; const d = Math.hypot(dx, dy) || 1; b.x = prev.x + (dx / d) * gap; b.y = prev.y + (dy / d) * gap; prev = b; });
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(1, unitPx * 0.04); g.lineCap = 'round'; g.beginPath(); g.moveTo(...root); bows.forEach((b) => g.lineTo(b.x, b.y)); g.stroke();
        const str = turned(0.12, 0.1); g.globalAlpha = 0.7; g.lineWidth = Math.max(0.8, unitPx * 0.022); g.beginPath(); g.moveTo(...str); g.quadraticCurveTo(str[0] - dir * unitPx * 0.3, (str[1] + H) / 2 + unitPx * 0.3, str[0] - dir * unitPx * 2.1, H + 4); g.stroke(); g.globalAlpha = 1;
        const colors = night ? ['#f29bd4', '#ffd98a', '#8fb8ff'] : ['#ff8396', '#ffcf5c', '#74c6ff']; bows.forEach((b, i) => { if (i % 2 === 0) return; const p = bows[i - 1]; const s = unitPx * 0.15; g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.y - p.y, b.x - p.x)); g.fillStyle = colors[(i >> 1) % 3]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * 0.3, -s * 1.5, s * 0.75, -s * 1.1); g.lineTo(0, 0); g.quadraticCurveTo(-s * 0.3, s * 1.5, s * 0.75, s * 1.1); g.closePath(); g.fill(); g.restore(); });
    }

    function drawBeam() {
        if (beam < 0.01) return; const y = now.y + unitPx * 0.3; const a = unitPx * 0.2; const b = unitPx * 0.95; const f = g.createLinearGradient(0, y, 0, H); f.addColorStop(0, `rgba(255,250,196,${0.85 * beam})`); f.addColorStop(1, `rgba(255,250,196,${0.14 * beam})`);
        for (const k of [1, 0.55]) { g.globalAlpha = k === 1 ? 0.6 : 0.75; g.fillStyle = f; g.beginPath(); g.moveTo(now.x - a * k, y); g.lineTo(now.x + a * k, y); g.lineTo(now.x + b * k * beam, H); g.lineTo(now.x - b * k * beam, H); g.closePath(); g.fill(); } g.globalAlpha = 1;
    }

    function frame(ms) {
        if (over) return; raf = requestAnimationFrame(frame);
        if (lite && last && ms - last < 30) return;
        // A tab that slept, or a stutter, never makes the visitor jump.
        const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; last = ms; t += dt;
        if (!sky.isConnected || !sky.clientWidth) { stop(); return; }
        const u = Math.min(1, t / span); const p = flight.at(u);
        let r = leanAt(flight, u, dir); if (act.upright && p.r === undefined) r += 90 * dir;
        let hopY = 0; let s = p.s ?? 1;
        if (trickAt >= 0) { const k = (t - trickAt) / TRICK_S; if (k >= 1) trickAt = -1; else { const e = k * k * (3 - 2 * k); if (act.trick === 'roll') r += dir * -360 * e; else { hopY = -Math.abs(Math.sin(k * TAU)) * (1 - k) * unitPx * 0.55; r += Math.sin(k * TAU * 1.5) * 9 * (1 - k); } s *= 1 + 0.14 * Math.sin(Math.PI * k); } }
        now = { x: p.x, y: p.y + hopY, s, r };
        while (cues.length && u >= cues[0].at) cue(cues.shift().do);
        beam += ((beaming ? 1 : 0) - beam) * Math.min(1, dt * 7);
        if (u < 1) trail(dt); else while (path.length && t - path[0].t > 1.2) path.shift();
        dust.step(dt);

        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        drawTrail(); dust.draw(g, true); drawBeam(); if (banner) drawBanner(u); if (act.flight === 'kite') drawKiteTail(dt);
        if (u < 1) {
            const n = cast.frames.length; const f = cast.frames[Math.floor((t / act.beat) * n) % n];
            g.save(); g.translate(now.x, now.y); g.rotate((r * Math.PI) / 180); g.scale(dir * s, s); g.drawImage(f, -cast.cx, -cast.cy, cast.w, cast.h); g.restore();
        }
        dust.draw(g, false);
        if (u >= 1 && !dust.count) stop();
    }

    function stop() { if (over) return; over = true; cancelAnimationFrame(raf); canvas.remove(); onEnd?.(); }

    /** A press on the visitor: it rolls over or hops, and scatters a little light. */
    function press(clientX, clientY) {
        if (over || trickAt >= 0) return false; const box = canvas.getBoundingClientRect(); const x = (clientX - box.left) * (W / (box.width || W)); const y = (clientY - box.top) * (H / (box.height || H));
        if (y < 0 || y > H || Math.abs(x - now.x) > Math.max(26, cast.bodyW * 0.52) || Math.abs(y - now.y) > Math.max(26, cast.bodyH * 0.55)) return false;
        trickAt = t; dust.burst({ treasure: 'coin', parrot: 'confetti', snowflake: 'snow', dragon: 'ember' }[act.id] || 'stardust', now.x, now.y, lite ? 10 : 18, 120); return true;
    }

    raf = requestAnimationFrame(frame);
    return { stop, press };
}
