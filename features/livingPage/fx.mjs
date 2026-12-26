// features/livingPage/fx.mjs: what is in the air of a diary picture. One drawing for the flat picture (a still moment)
// and for the living page (time runs), so both show the same weather. Pure canvas: nothing is loaded or kept.
const HUES = ['#e8527a', '#f0a92e', '#4d9be6', '#58b368', '#8f6be8', '#f2784b'];
const PETALS = ['#f7b6cb', '#fbd3dd', '#f59ab8']; const LEAVES = ['#d9822b', '#c4552d', '#e6b13c', '#8a9a3f'];
const TAU = Math.PI * 2;
const some = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** n: how many. fall: heights of the picture per second (minus rises). */
export const AIRS = {
    confetti: { n: 46, fall: 0.11 }, sparks: { n: 22, fall: -0.03 }, embers: { n: 26, fall: -0.09 }, stars: { n: 9, fall: 0.3 },
    petals: { n: 20, fall: 0.06 }, snow: { n: 54, fall: 0.07 }, rain: { n: 60, fall: 1.05 }, leaves: { n: 16, fall: 0.075 }
};
const glint = (g, r) => { g.beginPath(); for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4; g.quadraticCurveTo(0, 0, Math.cos(a) * r, Math.sin(a) * r); } g.quadraticCurveTo(0, 0, r, 0); g.fill(); };
const SHAPES = {
    confetti(g, i, u, t) { g.rotate(some(i, 3) * TAU + t * 1.6); g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i))); g.fillStyle = HUES[i % 6]; g.beginPath(); if (i % 3) g.roundRect(-0.6 * u, -0.36 * u, 1.2 * u, 0.72 * u, 0.16 * u); else g.arc(0, 0, 0.42 * u, 0, TAU); g.fill(); g.globalAlpha *= 0.35; g.fillStyle = '#fff'; g.fillRect(-0.5 * u, -0.3 * u, u, 0.2 * u); },
    sparks(g, i, u, t) { g.globalAlpha *= 0.3 + 0.7 * Math.abs(Math.sin(t * 1.3 + i * 1.7)); g.fillStyle = '#fff3bf'; glint(g, (0.8 + some(i, 4)) * u); },
    embers(g, i, u, t) { g.globalAlpha *= 0.45 + 0.5 * Math.abs(Math.sin(t * 2 + i)); const r = (0.55 + some(i, 4) * 0.5) * u; const w = g.createRadialGradient(0, 0, 0, 0, 0, r); w.addColorStop(0, '#fff1b0'); w.addColorStop(0.35, '#ffae45'); w.addColorStop(1, 'rgb(255 110 40 / 0)'); g.fillStyle = w; g.fillRect(-r, -r, 2 * r, 2 * r); },
    stars(g, i, u) { const w = g.createLinearGradient(0, 0, 9 * u, -7 * u); w.addColorStop(0, 'rgb(255 244 190 / .9)'); w.addColorStop(1, 'rgb(255 244 190 / 0)'); g.strokeStyle = w; g.lineWidth = 0.4 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(9 * u, -7 * u); g.stroke(); g.fillStyle = '#fffbe2'; glint(g, 1.7 * u); },
    petals(g, i, u, t) { g.rotate(some(i, 3) * TAU + Math.sin(t + i) * 0.9); g.fillStyle = PETALS[i % 3]; g.beginPath(); g.ellipse(0, 0, 0.8 * u, 0.46 * u, 0, 0, TAU); g.fill(); g.globalAlpha *= 0.5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-0.2 * u, -0.1 * u, 0.4 * u, 0.16 * u, 0, 0, TAU); g.fill(); },
    snow(g, i, u) { const r = (0.3 + some(i, 4) * 0.5) * u; const w = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r); w.addColorStop(0, 'rgb(255 255 255 / .95)'); w.addColorStop(1, 'rgb(255 255 255 / 0)'); g.fillStyle = w; g.fillRect(-r, -r, 2 * r, 2 * r); },
    rain(g, i, u) { g.globalAlpha *= 0.5; g.strokeStyle = '#d7ecfb'; g.lineWidth = 0.18 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0.35 * u, -2.4 * u); g.stroke(); },
    leaves(g, i, u, t) { g.rotate(some(i, 3) * TAU + Math.sin(t * 0.9 + i) * 1.1); const w = g.createLinearGradient(-u, -u, u, u); w.addColorStop(0, '#f6cf73'); w.addColorStop(0.5, LEAVES[i % 4]); g.fillStyle = w; g.beginPath(); g.moveTo(-1.1 * u, 0); g.quadraticCurveTo(0, -0.95 * u, 1.1 * u, 0); g.quadraticCurveTo(0, 0.95 * u, -1.1 * u, 0); g.fill(); }
};
/** Draws the air at the moment `t` (seconds). `part`: 1 all of it, less on slow computers. */
export function drawAir(g, W, H, kind, t = 0, part = 1) {
    const air = AIRS[kind]; if (!air) return; const u = W / 90;
    for (let i = 0; i < air.n * part; i++) {
        const own = 0.7 + some(i, 5) * 0.6; const y = (((some(i, 2) + t * air.fall * own) % 1) + 1) % 1; const x = (some(i, 1) + Math.sin(t * 0.7 * own + i) * 0.012 - (kind === 'stars' ? y * 0.3 : 0) + 1) % 1; const edge = Math.min(1, y * 9, (1 - y) * 7);
        g.save(); g.globalAlpha = Math.max(0, edge) * 0.92; g.translate(x * W, y * H * (kind === 'stars' ? 0.62 : 1)); SHAPES[kind](g, i, u * (0.75 + some(i, 6) * 0.5), t); g.restore();
    }
}
