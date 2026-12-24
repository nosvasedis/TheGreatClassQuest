// features/anthemVideo/scenes/owlWisdom.js — "Knowledge is power." A moonlit library tower: the owl wakes in
// the hush, the stars join into a map, the moon shows a keyhole, questions drift up from an open book, a
// candle lights and a lantern path leads to the tower. In the chorus the owl spreads its wings and flies,
// guided by a beam of starlight; it hoots the clouds away and a constellation draws an owl across the sky.
// Built from depth layers (sky, town, tower, ledge, owl, framing branch) that a camera moves on the GPU;
// stars, motes and bursts of light are drawn by the particle canvas.
import '../../../styles/anthem_scenes/owl_wisdom.css';
import { poses, joint, paintedSky, lightTrail, starDial, times, f, cloudPath, layer, wash } from '../sceneKit.js';
import feathers from '../owl-wing.webp';
import { bird, birdMotion } from '../flight.js';
import spire from '../spire.webp';
import head from '../owl-head.webp';
import landscape from '../owl-range.webp';
import skyArt from '../nebula.webp';

// Line / word indices follow GUILDS.owl_wisdom.anthemLyrics.
export const cues = [
    { name: 'hush', line: 0, word: 2 },
    { name: 'moonlight', line: 0, word: 5 },
    { name: 'see', line: 0, word: 9 },
    { name: 'stars', line: 1, word: 1 },
    { name: 'map', line: 1, word: 4 },
    { name: 'key', line: 1, word: 10 },
    { name: 'questions', line: 2, word: 3 },
    { name: 'lead', line: 2, word: 6 },
    { name: 'page', line: 3, word: 1 },
    { name: 'candle', line: 3, word: 4 },
    { name: 'need', line: 3, word: 9 },
    { name: 'chorus', line: 4 },
    { name: 'wings', line: 4, word: 4 },
    { name: 'night', line: 4, word: 7 },
    { name: 'guided', line: 5, word: 2 },
    { name: 'light', line: 5, word: 4 },
    { name: 'ask', line: 6, word: 0 },
    { name: 'darkness', line: 6, word: 3 },
    { name: 'say', line: 6, word: 5 },
    { name: 'knowledge', line: 7, word: 0 },
    { name: 'show', line: 7, word: 2 },
    { name: 'way', line: 7, word: 5 },
];

const MAP_STARS = [[520, 110], [600, 80], [690, 128], [790, 96], [880, 150], [968, 104], [1050, 140]];
const OWL_STARS = [[-60, -110], [-36, -70], [36, -70], [60, -110], [52, -10], [40, 70], [0, 100], [-40, 70], [-52, -10]];
// The lantern path arcs from the desk up to the tower window.
const LANTERNS = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [760 + (1420 - 760) * t, 560 - Math.sin(t * Math.PI * 0.9) * 170 - t * 120];
});

function owl() {
    return bird('ow', head, feathers, 286, 145);
}

function rig(root, at, lite) {
    const fly = birdMotion(root, 'ow', 286, lite);
    const lids = joint(root, '.ow-lids');
    const spread = poses([[0, 0], [at('chorus'), 0], [at('wings'), 1], [at('way'), 1], [at('way') + 1.4, 0]]);
    const look = poses([[0, 0], [at('see'), -9], [at('map'), 8], [at('questions'), -14],
        [at('lead'), 12], [at('page'), -9], [at('candle'), 9], [at('chorus'), 0]]);
    return (t, beats) => {
        const [open] = spread(t);
        const [tilt] = look(t);
        const blink = Math.max(0, 1 - Math.abs(t % 4.7 - 3.8) * 10);
        lids(`translate(0 -85) scale(1 ${t < at('see') ? 1 : f(blink, 2)}) translate(0 85)`);
        fly(beats * Math.PI, open, open * Math.sin(beats * .57) * 9, tilt, -104 * (1 - open));
    };
}

function book() {
    return `
    <g transform="translate(600 600)">
        <path d="M-104 0 L0 10 L104 0 L104 -10 L0 0 L-104 -10 Z" style="fill:var(--g1)" stroke="#0b1440" stroke-width="2"/>
        <path d="M-100 -6 L0 4 L100 -6 L100 -12 L0 -2 L-100 -12 Z" fill="#e7d9b0"/>
        <path d="M0 -4 C-30 -16 -70 -20 -94 -14 L-94 -62 C-70 -68 -30 -64 0 -52 Z" fill="#fef3c7" stroke="#b08850" stroke-width="1.5"/>
        <path d="M0 -4 C30 -16 70 -20 94 -14 L94 -62 C70 -68 30 -64 0 -52 Z" fill="#fde68a" stroke="#b08850" stroke-width="1.5"/>
        <path class="ow-flip" d="M0 -4 C30 -16 70 -20 94 -14 L94 -62 C70 -68 30 -64 0 -52 Z" fill="#fffbeb" stroke="#b08850" stroke-width="1.5"/>
        ${times(4, i => `<path d="M-80 ${-24 - i * 8} q36 -4 70 4 M14 ${-26 - i * 8} q36 -8 66 -4" stroke="#b45309" stroke-width="1.4" fill="none" opacity="0.45"/>`)}
        <path d="M30 -2 L34 30 L38 22 L42 30 L42 -4 Z" fill="#dc2626"/>
    </g>`;
}

function shelf() {
    // a stack of books and an inkwell with a quill on the parapet
    const books = [[-70, 20, '#7c2d12'], [-66, 16, '#1e40af'], [-72, 18, '#065f46'], [-62, 14, '#6d28d9']];
    let y = 600;
    const stack = books.map(([w, h, c], i) => {
        y -= h;
        const x = 380 + (i % 2 ? 6 : -4);
        return `<rect x="${x + w / 2}" y="${y}" width="${-w}" height="${h}" rx="3" fill="${c}" stroke="#0b1440" stroke-width="2"/><rect x="${x + w / 2 + 6}" y="${y + 4}" width="${-w - 12}" height="3" fill="#fde68a" opacity="0.6"/>`;
    }).join('');
    return `${stack}
        <g transform="translate(1170 600)">
            <path d="M-20 0 C-24 -18 -14 -28 -10 -30 L10 -30 C14 -28 24 -18 20 0 Z" fill="#1e293b" stroke="#0b1440" stroke-width="2"/>
            <ellipse cx="0" cy="-30" rx="11" ry="3" fill="#0f172a"/>
            <path d="M2 -30 C14 -70 30 -100 56 -126 C44 -96 32 -66 6 -30 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <path d="M4 -30 L48 -118" stroke="#94a3b8" stroke-width="1.5"/>
        </g>`;
}

function candle() {
    return `
    <g transform="translate(1000 600)">
        <ellipse class="ow-candle-glow" cx="0" cy="-74" rx="110" ry="110" fill="url(#ow-warm)"/>
        <rect x="-14" y="-60" width="28" height="60" rx="4" fill="url(#ow-wax)"/>
        <path d="M-14 -56 q0 14 4 18 q4 -4 4 -16 Z M6 -58 q0 20 4 24 q3 -6 4 -24 Z" fill="#fff"/>
        <path d="M-30 -2 C-30 -8 30 -8 30 -2 L24 6 L-24 6 Z" fill="#b45309" stroke="#78350f" stroke-width="2"/>
        <path d="M30 -4 C44 -6 46 8 32 8" stroke="#b45309" stroke-width="4" fill="none"/>
        <path d="M0 -60 v-8" stroke="#334155" stroke-width="2"/>
        <g class="ow-flame"><path class="ow-flame__inner" d="M0 -66 C-10 -74 -8 -92 0 -104 C8 -92 10 -74 0 -66 Z" fill="url(#ow-fire)"/><path class="ow-flame__inner" d="M0 -68 C-4 -72 -4 -80 0 -88 C4 -80 4 -72 0 -68 Z" fill="#fff"/></g>
    </g>`;
}

function cloudBank(side) {
    const sign = side === 'l' ? -1 : 1;
    const cx = 800 + sign * 380;
    return `<g fill="#141c44"><path d="${cloudPath(cx - 420, 240, [[0, 0, 90], [130, -50, 120], [280, -64, 130], [430, -30, 110], [560, 4, 80], [660, 20, 60]], 70)}"/></g>
        <g fill="#1f2a5c"><path d="${cloudPath(cx - 320, 170, [[0, 0, 56], [100, -30, 76], [210, -16, 64], [300, 6, 46]], 36)}"/></g>
`;
}

function skyline() {
    return `<image href="${landscape}" x="-340" y="298" width="2280" height="490" preserveAspectRatio="none"/>`;
}

function balustrade() {
    const baluster = x => `<path d="M${x - 9} 676 h18 v-6 c-6 -6 -6 -14 0 -22 c6 -8 4 -18 -3 -24 h-12 c-7 6 -9 16 -3 24 c6 8 6 16 0 22 Z"/>`;
    return `
        <rect x="-700" y="600" width="3000" height="700" fill="url(#ow-stone)"/>
        <g fill="#18245a">${times(48, i => baluster(-700 + i * 64 + 26))}</g>
        <rect x="-700" y="676" width="3000" height="18" fill="#1e2a62"/>
        <rect x="-700" y="590" width="3000" height="18" rx="4" fill="#2a3a7a"/>
        <rect x="-700" y="590" width="3000" height="4" fill="#6b83c9" opacity="0.6"/>`;
}

function tower() {
    return `<image href="${spire}" x="1299" y="12" width="252" height="680"/>
        <g class="ow-window-glow">
            <ellipse cx="1424" cy="328" rx="109" ry="110" fill="url(#ow-warm)"/>
            <ellipse cx="1422" cy="473" rx="88" ry="80" fill="url(#ow-warm)"/>
        </g>`;
}

/** Dark leafy boughs that frame the shot from the corners, closest to the camera. */
function bough() {
    // pointed leaves on short stems, hanging from the branch
    const leaf = ([x, y, s, a]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0 C8 -6 26 -8 40 0 C26 8 8 6 0 0 Z"/>`;
    const topLeaves = [[-40, 40, 1.2, 30], [10, 58, 1, 60], [40, 34, 1.1, 10], [70, 52, 0.9, 50], [-90, 30, 1.2, 70], [-10, 20, 1, -10], [90, 30, 0.8, 20], [-130, 52, 1.1, 40], [24, 76, 0.9, 80]];
    const sideLeaves = [[1700, 640, 1.3, -150], [1680, 700, 1.2, -120], [1730, 580, 1.2, -170], [1660, 760, 1.1, -100], [1760, 540, 1.1, 170]];
    return `<g fill="#03061a">
        <path d="M-700 -80 C-400 -40 -160 0 60 28 C100 34 130 40 150 36 C120 48 80 46 50 42 C-160 26 -400 20 -700 40 Z"/>
        <path d="M-60 18 C-30 30 0 46 10 60 M30 34 C50 44 60 52 66 58" stroke="#03061a" stroke-width="5" fill="none" stroke-linecap="round"/>
        ${topLeaves.map(leaf).join('')}
        <path d="M2300 1300 L2300 420 C2100 440 1900 500 1790 570 C1740 620 1712 700 1704 800 L1680 1300 Z"/>
        ${sideLeaves.map(leaf).join('')}
    </g>`;
}

// The camera: close on the sleepy owl, a tilt up to the moon and the star map, in to the book and the
// candle, across to the tower, a big pull back as the owl takes wing, after it to the tower, a punch on
// the hoot, then wide as the clouds part.
export const camera = [
    { cue: 'start', x: 0, y: -4, z: 1.38 },
    { cue: 'hush', x: 0, y: -2, z: 1.32, beats: 1.5 },
    { cue: 'moonlight', x: 6, y: -8, z: 1.12, beats: 4 },
    { cue: 'stars', x: 4, y: -5, z: 1.02, beats: 4 },
    { cue: 'key', x: 10, y: -4, z: 1.08, beats: 2, ease: 'cubic-bezier(.2, .9, .3, 1)' },
    { cue: 'questions', x: 15, y: -12, z: 1.5, beats: 3 },
    { cue: 'lead', x: -19, y: -7, z: 1.22, beats: 1.8 },
    { cue: 'page', x: 15, y: -21, z: 1.55, beats: 1.8 },
    { cue: 'candle', x: -12, y: -19, z: 1.55, beats: 2 },
    { cue: 'need', x: 0, y: -5, z: 1.28, beats: 1.5 },
    { cue: 'chorus', x: 0, y: 6, z: 0.98, beats: 2.5, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'wings', x: 0, y: 12, z: 1.06, beats: 2 },
    { cue: 'night', x: 2, y: 8, z: 1.0, beats: 3 },
    { cue: 'light', x: 0, y: 14, z: 1.14, beats: 2.5, ease: 'cubic-bezier(.2, .9, .3, 1)' },
    { cue: 'ask', x: -18, y: 8, z: 1.24, beats: 1.75 },
    { cue: 'darkness', x: -12, y: 6, z: 1.12, beats: 1.65 },
    { cue: 'say', x: -20, y: 9, z: 1.32, beats: 1, ease: 'cubic-bezier(.1, .9, .2, 1)' },
    { cue: 'knowledge', x: 0, y: 6, z: 0.95, beats: 2.5, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'show', x: -4, y: 10, z: 1.0, beats: 2 },
    { cue: 'way', x: 0, y: -2, z: 1.12, beats: 3 },
    { cue: 'finale', x: 0, y: 2, z: 1.0, beats: 2.5 },
];
export const shakes = { key: 4, chorus: 7, light: 5, say: 12, knowledge: 7, finale: 5 };
export const flashes = {
    key: 'radial-gradient(circle at 21% 21%, #ffffff, rgba(191, 219, 254, 0.45) 30%, transparent 65%)',
    chorus: 'radial-gradient(circle at 50% 55%, #e0f2fe, rgba(147, 197, 253, 0.35) 50%, transparent 85%)',
    light: 'radial-gradient(circle at 50% 8%, #ffffff, rgba(224, 242, 254, 0.45) 40%, transparent 80%)',
    knowledge: 'radial-gradient(circle at 50% 40%, #fff7d6, rgba(191, 219, 254, 0.4) 50%, transparent 90%)',
};
const STAR = ['#e0f2fe', '#bfdbfe', '#ffffff'];
const GOLD = ['#fde68a', '#fcd34d', '#fff7d6'];
export const fx = {
    stars: { count: 110, bottom: 560, color: '#e0e7ff', size: [0.7, 2.2], base: 0.45, fade: { stars: 1, darkness: 0.25, knowledge: 1 } },
    emitters: [
        // dust drifting in the moonbeam
        { type: 'wander', x: [380, 820], y: [280, 600], rate: 3, size: [1, 2.4], life: [4, 7], speed: [4, 14], colors: STAR, blink: 2.4, on: 'moonlight', off: 'chorus' },
        // slow golden motes over the desk once the candle is lit
        { type: 'rise', x: [500, 1100], y: [560, 620], rate: 3.2, size: [1.2, 3], life: [4, 7], speed: [20, 45], spread: 0.4, sway: 22, colors: GOLD, on: 'candle', off: 'darkness' },
        // the night wind of the chorus: starlight streaming past the flying owl
        { type: 'rise', x: [0, 1600], y: [920, 960], rate: 7, size: [1, 2.6], life: [3, 5], speed: [180, 300], spread: 0.15, colors: STAR, section: 'chorus', off: 'darkness', boost: { light: 1.6 } },
        { type: 'rise', x: [0, 1600], y: [920, 960], rate: 6, size: [1.2, 3], life: [3, 6], speed: [90, 180], spread: 0.3, sway: 18, colors: [...STAR, ...GOLD], on: 'knowledge' },
    ],
    bursts: [
        { cue: 'stars', at: [780, 120], count: 30, colors: STAR, size: [1.2, 3], speed: [40, 160], life: [0.8, 1.8], drag: 1.4, jitter: 260 },
        { cue: 'key', at: [330, 196], count: 46, colors: STAR, size: [1.4, 3.4], speed: [120, 320], life: [0.7, 1.5], drag: 1.5 },
        { cue: 'questions', at: [600, 560], count: 26, colors: STAR, size: [1.2, 3], speed: [80, 200], life: [0.8, 1.6], drag: 1.2, angle: -Math.PI / 2, spread: 0.6 },
        { cue: 'candle', at: [1000, 500], count: 30, colors: GOLD, size: [1.2, 3], speed: [60, 180], life: [0.6, 1.4], drag: 1.6, gravity: -40 },
        { cue: 'chorus', at: [800, 520], count: 70, colors: [...STAR, ...GOLD], size: [1.4, 3.8], speed: [200, 520], life: [0.8, 1.8], drag: 1.2 },
        { cue: 'light', at: [800, 80], count: 60, colors: STAR, size: [1.4, 3.6], speed: [160, 440], life: [0.7, 1.6], drag: 1.3 },
        { cue: 'say', at: [1250, 210], count: 50, colors: STAR, size: [1.4, 3.4], speed: [200, 480], life: [0.6, 1.3], drag: 1.6 },
        { cue: 'knowledge', at: [800, 300], count: 90, colors: [...STAR, ...GOLD], size: [1.4, 4], speed: [180, 560], life: [0.9, 2], drag: 1.1 },
        { cue: 'way', at: [1090, 420], count: 40, colors: GOLD, size: [1.2, 3.2], speed: [80, 240], life: [0.8, 1.6], drag: 1.3, jitter: 200 },
        { cue: 'finale', at: [800, 360], count: 100, colors: [...STAR, ...GOLD], size: [1.4, 4], speed: [160, 500], life: [0.9, 2], drag: 1.1 },
    ],
};

export function render({ lite = false } = {}) {
    const S = 'avs-owl';
    const mapLines = MAP_STARS.slice(1).map(([x, y], i) => `<line class="ow-map-line" style="--i:${i}" x1="${MAP_STARS[i][0]}" y1="${MAP_STARS[i][1]}" x2="${x}" y2="${y}" stroke="#bfdbfe" stroke-width="2.4" stroke-dasharray="6 6"/>`).join('');
    const owlLines = OWL_STARS.map(([x, y], i) => {
        const [nx, ny] = OWL_STARS[(i + 1) % OWL_STARS.length];
        return `<line class="ow-const-line" style="--i:${i}" x1="${x}" y1="${y}" x2="${nx}" y2="${ny}" stroke="#e0e7ff" stroke-width="2.4"/>`;
    }).join('');
    const sparkle = (x, y, r, cls = '', i = 0) => `<g transform="translate(${f(x)} ${f(y)})"><path class="${cls}" style="--i:${i}" d="M0 ${-r} L${f(r * 0.25)} ${f(-r * 0.25)} L${r} 0 L${f(r * 0.25)} ${f(r * 0.25)} L0 ${r} L${f(-r * 0.25)} ${f(r * 0.25)} L${-r} 0 L${f(-r * 0.25)} ${f(-r * 0.25)} Z" fill="#f8fafc"/></g>`;
    const defs = `<defs>
        <linearGradient id="ow-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030620"/><stop offset="0.45" stop-color="#0c1a4e"/><stop offset="0.75" stop-color="#1f3f94"/><stop offset="1" stop-color="#2c4fa8"/></linearGradient>
        <radialGradient id="ow-milky"><stop offset="0" stop-color="#c7d2fe" stop-opacity="0.22"/><stop offset="0.6" stop-color="#a5b4fc" stop-opacity="0.08"/><stop offset="1" stop-color="#a5b4fc" stop-opacity="0"/></radialGradient>
        <radialGradient id="ow-moon" cx="0.42" cy="0.4" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#e0ecff"/><stop offset="1" stop-color="#9cc3fb"/></radialGradient>
        <radialGradient id="ow-halo"><stop offset="0" stop-color="#bfdbfe" stop-opacity="0.55"/><stop offset="1" stop-color="#60a5fa" stop-opacity="0"/></radialGradient>
        <radialGradient id="ow-warm"><stop offset="0" stop-color="#fcd34d" stop-opacity="0.55"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
        <radialGradient id="ow-starglow"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.3" stop-color="#e0f2fe" stop-opacity="0.45"/><stop offset="1" stop-color="#e0f2fe" stop-opacity="0"/></radialGradient>
        <linearGradient id="ow-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity="0.7"/><stop offset="1" stop-color="#e0f2fe" stop-opacity="0"/></linearGradient>
        <linearGradient id="ow-fire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff7d6"/><stop offset="0.5" stop-color="#fbbf24"/><stop offset="1" stop-color="#f97316"/></linearGradient>
        <linearGradient id="ow-wax" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2e8f0"/><stop offset="0.4" stop-color="#fff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
        <linearGradient id="ow-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101a48"/><stop offset="1" stop-color="#060b26"/></linearGradient>
    </defs>`;
    const sky = `${defs}
        <rect x="-700" y="-500" width="3000" height="1800" fill="url(#ow-sky)"/>${paintedSky(skyArt)}
        <ellipse cx="820" cy="300" rx="1300" ry="160" transform="rotate(-18 820 300)" fill="url(#ow-milky)"/>
        <g transform="translate(330 190)">
            <circle class="ow-halo av-pulse" r="230" fill="url(#ow-halo)"/>
            ${starDial(129,48,"#dbfaff")}
            <circle r="140" fill="none" stroke="#dbeafe" stroke-width="1.5" opacity="0.25"/>
            <circle r="98" fill="url(#ow-moon)"/>
            <circle cx="-30" cy="24" r="15" fill="#bcd4f6" opacity="0.6"/><circle cx="28" cy="-30" r="10" fill="#bcd4f6" opacity="0.5"/><circle cx="40" cy="30" r="7" fill="#bcd4f6" opacity="0.5"/><circle cx="-44" cy="-20" r="6" fill="#bcd4f6" opacity="0.5"/>
            <path class="ow-keyhole" d="M0 -40 a22 22 0 0 1 12 40 L22 46 L-22 46 L-12 0 A22 22 0 0 1 0 -40 Z" fill="#0b1440"/>
        </g>`;
    const constellations = `
        ${lightTrail('moonlight','M330 185 C572 42 1000 91 1322 305 Q1440 389 1580 296','#94cdff',3.3)}
        ${lightTrail('stars','M1510 40Q951 336 802 234T330 190','#dbbeff',3.8)}
        ${lightTrail('knowledge','M255 420Q453 220 790 295T1380 70','#e9c4ff',3.1)}
        <g class="ow-map">${mapLines}${MAP_STARS.map(([x, y], i) => sparkle(x, y, 9, 'ow-map-star', i)).join('')}</g>
        <g transform="translate(1020 200)" class="ow-constellation">${owlLines}${OWL_STARS.map(([x, y], i) => sparkle(x, y, 8, 'ow-const-star', i)).join('')}
            <circle cx="-22" cy="-62" r="5" fill="#fde68a"/><circle cx="22" cy="-62" r="5" fill="#fde68a"/></g>`;
    const beam = '<path d="M290 240 L370 240 L900 612 L470 612 Z" fill="url(#ow-beam)"/>';
    const guide = `<path d="M760 90 L840 90 L900 600 L700 600 Z" fill="url(#ow-beam)"/>
        <g transform="translate(800 70)"><circle r="70" fill="url(#ow-starglow)"/><g class="ow-guide-star">${sparkle(0, 0, 34)}</g><circle r="10" fill="#fff"/></g>`;
    const lanterns = `${lightTrail("lead","M600 560 Q912 157 1360 440","#ffc159",3.1)}<g class="ow-lanterns">${LANTERNS.map(([x, y], i) => `<g transform="translate(${f(x)} ${f(y)})"><g class="ow-lantern" style="--i:${i}"><circle r="26" fill="url(#ow-warm)"/><path d="M-6 -8 h12 l2 14 h-16 Z" fill="#fde68a" stroke="#92400e" stroke-width="1.5"/><path d="M-4 -8 v-4 h8 v4" stroke="#92400e" stroke-width="1.5" fill="none"/></g></g>`).join('')}</g>`;
    const ledge = `<g class="ow-ledge">${balustrade()}</g>
        <ellipse class="ow-desk-glow" cx="800" cy="600" rx="440" ry="130" fill="url(#ow-warm)"/>
        ${shelf()}
        ${book()}
        <g class="ow-questions">${times(6, i => `<g transform="translate(${600 + (i - 2.5) * 34} 540)"><text class="ow-q" style="--i:${i}" text-anchor="middle" font-family="Fredoka One, Fredoka, sans-serif" font-size="${28 + (i % 3) * 8}" fill="#bfdbfe" stroke="#1e3a8a" stroke-width="3" paint-order="stroke">?</text></g>`)}</g>
        ${candle()}`;
    const hero = `
        <g transform="translate(1250 230)" class="ow-hoots">${times(3, i => `<circle class="ow-hoot" style="--i:${i}" r="34" fill="none" stroke="#bfdbfe" stroke-width="4"/>`)}</g>
        ${owl()}
        <g transform="translate(800 360)"><g class="ow-ring">
            <circle r="200" fill="none" stroke="#bfdbfe" stroke-width="2" stroke-dasharray="4 10" opacity="0.7"/>
            ${times(lite ? 8 : 12, i => { const a = (i / (lite ? 8 : 12)) * Math.PI * 2; return sparkle(Math.cos(a) * 200, Math.sin(a) * 200, 12, 'ow-ring-star', i); })}
        </g></g>`;
    return [
        layer(S, 'sky', 0.06, sky),
        layer(S, 'stars', 0.12, constellations),
        layer(S, 'beam', 0.3, beam),
        layer(S, 'town', 0.3, skyline()),
        layer(S, 'cloudl', 0.35, cloudBank('l')),
        layer(S, 'cloudr', 0.35, cloudBank('r')),
        layer(S, 'guide', 0.5, guide),
        layer(S, 'tower', 0.72, `${tower()}${lanterns}`),
        layer(S, 'ledge', 0.94, ledge),
        wash('ow-dark', 0),
        layer(S, 'hero', 1, hero),
        layer(S, 'bough', 1.3, bough()),
        wash('ow-glow', 0),
    ].join('');
}

// Movement lengths and anticipation are in beats, relative to the sung cue.
const motion = {
    '.ow-path': [
        { cue: 'start', x: 800, y: 596, z: 0.95 },
        { cue: 'wings', x: 800, y: 330, z: 0.85, beats: 3, lead: 2.5 },
        { cue: 'light', x: 800, y: 300, z: 0.9, beats: 2, lead: 1 },
        { cue: 'ask', x: 1190, y: 330, z: 0.84, beats: 3.8, lead: 1.4 },
        { cue: 'knowledge', x: 800, y: 320, z: 0.94, beats: 3.5, lead: 1.4 },
        { cue: 'way', x: 800, y: 596, z: 0.95, beats: 3, lead: 0 },
        { cue: 'finale', x: 1190, y: 596, z: 0.7, beats: 2.5, lead: 0.4 },
    ],
};

export default { rig, motion, cues, render, camera, shakes, flashes, fx };
