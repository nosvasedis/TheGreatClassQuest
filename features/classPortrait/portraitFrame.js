// features/classPortrait/portraitFrame.js: a child whose picture is a painted portrait, not a Living Hero, stands on
// the class portrait in a golden frame on a slim stand, as in the class's house on Home. The face is as large as the
// faces of the heroes beside it. Everything is in shares of the hero's paper, so a frame and a hero change places freely.
import { FEET, FRAME } from './portraitPlan.mjs';

/** The enamel ring of a frame: light, full, deep. */
const JEWELS = [['#ff9fb6', '#d83f6b', '#8a1c42'], ['#9fd8ff', '#3b86de', '#1d4691'], ['#a8efb4', '#2fa562', '#14603a'], ['#d3b5ff', '#8453d6', '#4b2794'], ['#ffd58f', '#ee8a2c', '#9a4a10'], ['#9ff0ea', '#1f9fa6', '#0c5a66']];
const read = new Map();
/** The portrait, allowed on the saved photo (`crossOrigin`); null when it cannot be read. */
function portrait(url) {
    if (!read.has(url)) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url; read.set(url, im.decode().then(() => im).catch((error) => { read.delete(url); console.warn('Class portrait: a portrait could not be read.', error); return null; })); }
    return read.get(url);
}
export const forgetPortraits = () => read.clear();

const down = (g, y0, y1, colours) => { const l = g.createLinearGradient(0, y0, 0, y1); colours.forEach((c, i) => l.addColorStop(i / (colours.length - 1), c)); return l; };
const round = (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); };
function gold(g, r) { const l = g.createConicGradient(-2.3, 0, 0); ['#fff6cf', '#e9b64f', '#b9791f', '#ffe08a', '#a96b19', '#f7d98a', '#fff6cf'].forEach((c, i) => l.addColorStop(i / 6, c)); g.fillStyle = l; round(g, r); g.fill(); }

function stand(g, from, to, r) {
    const wide = r * 0.13; const across = g.createLinearGradient(-wide, 0, wide, 0); ['#8f5a16', '#ffe9a8', '#e0a63e', '#8f5a16'].forEach((c, i) => across.addColorStop([0, 0.36, 0.64, 1][i], c));
    g.fillStyle = across; g.fillRect(-wide / 2, from, wide, to - from); const knob = from + (to - from) * 0.55; g.beginPath(); g.ellipse(0, knob, wide * 0.95, wide * 0.62, 0, 0, 7); g.fill();
    g.fillStyle = '#8f5a16'; g.beginPath(); g.ellipse(0, to + r * 0.035, r * 0.52, r * 0.13, 0, 0, 7); g.fill(); g.fillStyle = down(g, to - r * 0.13, to + r * 0.13, ['#fff0b8', '#d79c36', '#a56c1c']); g.beginPath(); g.ellipse(0, to, r * 0.5, r * 0.115, 0, 0, 7); g.fill();
}
/** Changed places with one who flies: small golden wings carry the frame. */
function wings(g, r) {
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1); for (const [turn, long] of [[0.5, 0.62], [0.12, 0.76], [-0.26, 0.84]]) { g.save(); g.translate(r * 0.86, r * 0.08); g.rotate(turn); const l = g.createLinearGradient(0, 0, r * long, 0); l.addColorStop(0, '#f0b94c'); l.addColorStop(1, '#fffbe6'); g.fillStyle = l; g.strokeStyle = '#b87a22'; g.lineWidth = r * 0.02; g.beginPath(); g.moveTo(0, -r * 0.1); g.quadraticCurveTo(r * long * 0.7, -r * 0.24, r * long, -r * 0.03); g.quadraticCurveTo(r * long * 0.6, r * 0.18, 0, r * 0.12); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); }
}
/** What sits on top of the frame; (0, 0) is the upper edge. */
const TOPS = {
    crown(g, r, [light, full]) { g.fillStyle = down(g, -r * 0.34, r * 0.1, ['#fff3b8', '#f0b13a', '#b5701a']); g.strokeStyle = '#8f5a16'; g.lineWidth = r * 0.025; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-r * 0.3, r * 0.1); g.lineTo(-r * 0.36, -r * 0.2); g.lineTo(-r * 0.15, -r * 0.05); g.lineTo(0, -r * 0.34); g.lineTo(r * 0.15, -r * 0.05); g.lineTo(r * 0.36, -r * 0.2); g.lineTo(r * 0.3, r * 0.1); g.quadraticCurveTo(0, r * 0.03, -r * 0.3, r * 0.1); g.fill(); g.stroke(); g.fillStyle = full; g.beginPath(); g.ellipse(0, -r * 0.03, r * 0.06, r * 0.075, 0, 0, 7); g.fill(); g.fillStyle = light; g.beginPath(); g.arc(-r * 0.02, -r * 0.055, r * 0.022, 0, 7); g.fill(); },
    star(g, r) { g.fillStyle = down(g, -r * 0.26, r * 0.22, ['#fff8d0', '#ffcf4d', '#d0831b']); g.strokeStyle = '#9a5f16'; g.lineWidth = r * 0.025; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = r * (i % 2 ? 0.13 : 0.26); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); },
    gem(g, r, [light, full, deep]) { gold(g, r * 0.2); g.fillStyle = down(g, -r * 0.14, r * 0.14, [light, full, deep]); round(g, r * 0.14); g.fill(); g.fillStyle = 'rgb(255 255 255 / .8)'; g.beginPath(); g.ellipse(-r * 0.045, -r * 0.06, r * 0.045, r * 0.03, -0.6, 0, 7); g.fill(); },
    bow(g, r, [light, full, deep]) { g.strokeStyle = deep; g.lineWidth = r * 0.02; for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.fillStyle = down(g, -r * 0.2, r * 0.2, [light, full, deep]); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.12, -r * 0.3, r * 0.42, -r * 0.26, r * 0.4, 0); g.bezierCurveTo(r * 0.38, r * 0.2, r * 0.14, r * 0.14, 0, 0); g.fill(); g.stroke(); g.restore(); } g.fillStyle = full; round(g, r * 0.09); g.fill(); g.stroke(); }
};
/** A laurel on both sides of the lower half. */
function laurel(g, r) { for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const a = Math.PI / 2 - d * (0.3 + i * 0.27); g.save(); g.translate(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0); g.rotate(a - d * 1.05); g.fillStyle = down(g, -r * 0.07, r * 0.07, ['#fff2b0', '#e5a836', '#a86a18']); g.strokeStyle = '#8f5a16'; g.lineWidth = r * 0.014; g.beginPath(); g.ellipse(r * 0.06, 0, r * 0.15, r * 0.06, 0, 0, 7); g.fill(); g.stroke(); g.restore(); } }

/** One framed portrait on a canvas as large as the paper. `look`: portraitPlan.mjs#frameFor. */
export async function paintFrame({ picture, letter, look }, { air, frame }, px) {
    const im = await portrait(picture); const cv = Object.assign(document.createElement('canvas'), { width: px, height: px }); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    const r = (frame * px) / 2; const jewel = JEWELS[look.jewel]; const y = (FEET - FRAME.up) * px; g.translate(px / 2, 0); if (!air) stand(g, y + r * 0.9, FEET * px, r);
    g.translate(0, y); g.rotate((look.tilt * Math.PI) / 180); if (air) wings(g, r);
    gold(g, r); g.fillStyle = '#8a5414'; round(g, r * 0.93); g.fill(); g.fillStyle = down(g, -r, r, jewel); round(g, r * 0.915); g.fill(); gold(g, r * 0.855);
    const face = r * 0.82; g.save(); round(g, face); g.clip(); const back = g.createRadialGradient(-r * 0.3, -r * 0.4, 0, 0, 0, r); back.addColorStop(0, jewel[0]); back.addColorStop(1, jewel[2]); g.fillStyle = back; g.fillRect(-r, -r, r * 2, r * 2);
    if (im) { const w = im.naturalWidth || 1; const h = im.naturalHeight || 1; const s = Math.min(w, h); g.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, -face, -face, face * 2, face * 2); }
    else { g.fillStyle = '#fff6da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${r * 0.95}px "GCQ Line", "Fredoka One", sans-serif`; g.fillText(letter, 0, r * 0.05); }
    // The glass: a little shade under the rim, a soft light above.
    const rim = g.createRadialGradient(0, r * 0.05, face * 0.82, 0, 0, face); rim.addColorStop(0, 'rgb(40 20 10 / 0)'); rim.addColorStop(1, 'rgb(40 20 10 / .42)'); g.fillStyle = rim; g.fillRect(-r, -r, r * 2, r * 2); const glass = g.createLinearGradient(-r * 0.6, -r * 0.8, r * 0.1, r * 0.1); glass.addColorStop(0, 'rgb(255 255 255 / .34)'); glass.addColorStop(1, 'rgb(255 255 255 / 0)'); g.fillStyle = glass; g.beginPath(); g.ellipse(-r * 0.12, -r * 0.42, face * 0.86, face * 0.52, -0.35, 0, 7); g.fill(); g.restore();
    if (look.laurel) laurel(g, r); g.translate(0, -r * 0.93); TOPS[look.top](g, r, jewel); return cv;
}
