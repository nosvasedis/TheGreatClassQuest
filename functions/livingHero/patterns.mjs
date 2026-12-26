// functions/livingHero/patterns.mjs: markings on a coat, patterns on clothes and colours in the hair, drawn as plain
// shapes on the hero's paper (1080 wide). Only where they stand counts: the painter mixes the second colour in under
// the sculpted light, so a stripe follows the fur. Pure; works with the page's canvas and the server's.
import { MAGIC } from './magic.mjs';

/** The head on paper: middle and half sizes. The face itself stays free of markings. */
const HEAD = { x: 540, y: 504, rx: 208, ry: 200 }; const TAU = Math.PI * 2;
/** Places spread evenly over the front of a ball: x, y, how narrow it looks there, how it leans. */
function ball(n) { const out = []; for (let i = 0; i < n; i++) { const v = 1 - (2 * (i + 0.5)) / n; const a = i * 2.39996; const r = Math.sqrt(1 - v * v); const x = r * Math.cos(a); const z = r * Math.sin(a); if (z < 0.08) continue; out.push([HEAD.x + x * HEAD.rx, HEAD.y - v * HEAD.ry, Math.max(0.35, z), x]); } return out; }
const onFace = (x, y) => ((x - 540) / 176) ** 2 + ((y - 560) / 118) ** 2 < 1;
const dab = (g, x, y, rx, ry, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill(); };
/** A stripe that is thick in the middle and ends in a point. */
function claw(g, x, y, x2, y2, bend, w) { const mx = (x + x2) / 2; const my = (y + y2) / 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx + bend[0] - w * bend[2], my + bend[1] - w, x2, y2); g.quadraticCurveTo(mx + bend[0] + w * bend[2], my + bend[1] + w, x, y); g.fill(); }
function sign(g, Shape, path, x, y, size, turn = 0, squeeze = 1) { g.save(); g.translate(x, y); g.rotate(turn); g.scale((size / 100) * squeeze, size / 100); g.translate(-50, -50); g.fill(new Shape(path)); g.restore(); }
const STAR = MAGIC.stars.parts[0][0]; const HEART = MAGIC.hearts.parts[0][0];
const swirl = (g, x, y, r, squeeze) => { g.save(); g.translate(x, y); g.scale(squeeze, 1); g.lineWidth = r * 0.34; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i * 0.36; const q = (r * i) / 26; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); g.restore(); };

const COAT = {
    spots(g, where) { if (where === 'head') for (const [x, y, s] of ball(74)) { if (!onFace(x, y)) dab(g, x, y, 21 * s, 21); } else grid(g, 58, (x, y, i) => dab(g, x, y, 15 + (i % 3) * 3, 15 + (i % 3) * 3)); },
    speckles(g, where) { if (where === 'head') for (const [x, y, s] of ball(330)) { if (!onFace(x, y)) dab(g, x, y, 6.5 * s, 6.5); } else grid(g, 26, (x, y, i) => dab(g, x, y, 4 + (i % 3) * 1.6, 4 + (i % 3) * 1.6)); },
    stars(g, where, Shape) { if (where === 'head') for (const [x, y, s] of ball(60)) { if (!onFace(x, y)) sign(g, Shape, STAR, x, y, 46, x * 0.02, s); } else grid(g, 62, (x, y, i) => sign(g, Shape, STAR, x, y, 38, i)); },
    hearts(g, where, Shape) { if (where === 'head') for (const [x, y, s] of ball(60)) { if (!onFace(x, y)) sign(g, Shape, HEART, x, y, 40, (x - 540) * 0.002, s); } else grid(g, 60, (x, y, i) => sign(g, Shape, HEART, x, y, 34, (i % 3) * 0.3 - 0.3)); },
    swirls(g, where) { if (where === 'head') for (const [x, y, s] of ball(44)) { if (!onFace(x, y)) swirl(g, x, y, 27, s); } else grid(g, 70, (x, y) => swirl(g, x, y, 24, 1)); },
    stripes(g, where) {
        if (where === 'head') { for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) claw(g, 540 + s * 214, 440 + i * 56, 540 + s * (112 + (i === 0 ? 18 : i === 3 ? 14 : 28)), 462 + i * 46, [0, -8, 0], 12); claw(g, 540 + s * 62, 292, 540 + s * 34, 426, [s * 14, 0, 1], 9); } claw(g, 540, 288, 540, 446, [0, 0, 1], 13); } else for (let y = 200; y < 1080; y += 58) for (const s of [-1, 1]) claw(g, 540 + s * 470, y - 26, 540 + s * 46, y + 18, [0, 16, 0], 15);
    },
    patches(g, where) { if (where === 'head') { dab(g, 652, 408, 96, 88, 0.4); dab(g, 366, 560, 62, 96, 0.2); dab(g, 456, 318, 60, 42, -0.3); dab(g, 716, 640, 60, 52, 0.3); } else { for (const [x, y, a, b, t] of [[430, 760, 62, 50, 0.4], [640, 870, 76, 60, -0.3], [500, 960, 60, 44, 0.2], [720, 700, 50, 64, 0.5], [340, 830, 52, 66, 0.2], [230, 720, 80, 60, 0.5], [180, 560, 60, 70, 0], [470, 230, 70, 60, 0], [640, 240, 40, 70, 0]]) dab(g, x, y, a, b, t); } }
};
/** Rows that step like bricks. */
function grid(g, step, put, x0 = 20, x1 = 1060, y0 = 130, y1 = 1060) { let i = 0; for (let y = y0, row = 0; y < y1; y += step * 0.87, row++) for (let x = x0 + (row % 2 ? step / 2 : 0); x < x1; x += step) put(x, y, i++ * 7 + row); }
const FLOWER = [0, 1, 2, 3, 4].map((i) => [Math.cos((i * TAU) / 5 - 1.57), Math.sin((i * TAU) / 5 - 1.57)]);
const CLOTH = {
    dots: (g) => grid(g, 40, (x, y) => dab(g, x, y, 9, 9)), stars: (g, _, Shape) => grid(g, 52, (x, y, i) => sign(g, Shape, STAR, x, y, 27, (i % 5) * 0.2)), hearts: (g, _, Shape) => grid(g, 48, (x, y) => sign(g, Shape, HEART, x, y, 24)),
    moons: (g, _, Shape) => grid(g, 52, (x, y) => sign(g, Shape, MAGIC.moons.parts[0][0], x, y, 27)), flowers: (g) => grid(g, 54, (x, y) => FLOWER.forEach(([a, b]) => dab(g, x + a * 8.5, y + b * 8.5, 6.4, 6.4))),
    stripes: (g) => { for (let x = 18; x < 1080; x += 36) g.fillRect(x, 100, 14, 980); }, checks: (g) => { g.save(); g.globalAlpha = 0.55; for (let x = 6; x < 1080; x += 44) g.fillRect(x, 100, 21, 980); for (let y = 110; y < 1080; y += 44) g.fillRect(0, y, 1080, 21); g.restore(); },
    diamonds: (g) => grid(g, 48, (x, y) => { g.beginPath(); g.moveTo(x, y - 19); g.lineTo(x + 13, y); g.lineTo(x, y + 19); g.lineTo(x - 13, y); g.fill(); }), waves: (g) => { g.lineWidth = 9; g.lineCap = 'round'; for (let y = 120; y < 1080; y += 34) { g.beginPath(); for (let x = 0; x <= 1080; x += 8) g.lineTo(x, y + Math.sin(x / 13) * 7); g.stroke(); } }
};
const HAIR = {
    temples(g) {
        for (const [x, y] of [[392, 533], [722, 520]]) {
            const fade = g.createRadialGradient(x, y, 22, x, y, 133);
            fade.addColorStop(0, '#000');
            fade.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = fade;
            g.fillRect(x - 134, y - 134, 268, 268);
        }
    },
    pepper(g) {
        // Fixed, fine tapered strands so the highlights stay put through every pose.
        for (let i = 0; i < 104; i++) {
            const x = 540 + Math.sin(i * 2.4) * 263;
            const y = 250 + (i * 43) % 150;
            g.globalAlpha = .3 + (i % 7) * .1;
            g.beginPath();
            g.moveTo(540 + (x - 540) * .34, y);
            g.quadraticCurveTo(x, 434, x, 850);
            g.quadraticCurveTo(x + 4 + i % 6, 434, 540 + (x - 540) * .34, y);
            g.fill();
        }
        g.globalAlpha = 1;
    },
    tips(g, up) { const l = up ? g.createLinearGradient(0, 372, 0, 250) : g.createLinearGradient(0, 470, 0, 690); l.addColorStop(0, 'rgb(0 0 0 / 0)'); l.addColorStop(1, 'rgb(0 0 0 / 1)'); g.fillStyle = l; g.fillRect(0, 0, 1080, 1080); },
    streaks(g) { for (const [a, w] of [[-1.18, 17], [-0.72, 13], [-0.3, 18], [0.16, 12], [0.56, 18], [0.98, 13], [1.35, 16]]) { const x = 540 + Math.sin(a) * 215; g.beginPath(); g.moveTo(540 + Math.sin(a) * 26, 250); g.quadraticCurveTo(x - w, 380, x - w, 900); g.lineTo(x + w, 900); g.quadraticCurveTo(x + w, 380, 540 + Math.sin(a) * 26 + w * 0.7, 250); g.fill(); } },
    halves(g) { const l = g.createLinearGradient(534, 0, 552, 0); l.addColorStop(0, 'rgb(0 0 0 / 0)'); l.addColorStop(1, 'rgb(0 0 0 / 1)'); g.fillStyle = l; g.fillRect(0, 0, 1080, 1080); }
};
/** Draws one pattern as solid shapes; the canvas is already turned to paper measures. */
export function drawPattern(g, { art, where }, Shape = globalThis.Path2D) {
    g.fillStyle = '#000'; g.strokeStyle = '#000'; if (where === 'up' || where === 'down') HAIR[art]?.(g, where === 'up'); else (where === 'cloth' ? CLOTH : COAT)[art]?.(g, where, Shape);
}
