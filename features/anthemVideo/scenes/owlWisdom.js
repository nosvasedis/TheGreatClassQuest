// features/anthemVideo/scenes/owlWisdom.js — "Knowledge is power." A moonlit library tower: the owl wakes in
// the hush, the stars join into a map, the moon shows a keyhole, questions drift up from an open book, a
// candle lights and a lantern path leads to the tower. In the chorus the owl spreads its wings and flies,
// guided by a beam of starlight; it hoots the clouds away and a constellation draws an owl across the sky.
// Built from depth layers (sky, town, tower, ledge, owl, framing branch) that a camera moves on the GPU;
// stars, motes and bursts of light are drawn by the particle canvas.
import '../../../styles/anthem_scenes/owl_wisdom.css';
import { poses, joint, paintedSky, lightTrail, starDial, times, f, seeded, layer, wash } from '../sceneKit.js';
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
    const leaf = root.querySelector('.ow-leaf-turn');
    const quill = joint(root, '.ow-quill');
    const turn = poses([[at('page') - .22, 0], [at('page') + .69, Math.PI]]);
    let lastAngle;
    const lights = Array.from(root.querySelectorAll('.ow-lanterns > g'), el=>el.firstElementChild);
    const spread = poses([[0, 0], [at('chorus'), 0], [at('wings'), 1], [at('way'), 1], [at('way') + 1.4, 0]]);
    const look = poses([[0, 0], [at('see'), -9], [at('map'), 8], [at('questions'), -14],
        [at('lead'), 12], [at('page'), -9], [at('candle'), 9], [at('chorus'), 0]]);
    return (t, beats) => {
        const [angle] = turn(t);
        if (angle !== lastAngle) {
            // The outer corners lag behind the spine and curl as they cross it.
            const x = Math.cos(angle), lift = Math.sin(angle);
            leaf.setAttribute('d', `M0 -7Q${46*x+43*lift} ${-27-lift*84} ${100*x+27*lift} ${-16-lift*73}
                l${-9*x-28*lift} -55 Q${49*x+15*lift} ${-81-lift*66} 0 -58Z`);
            leaf.setAttribute('opacity', f(Math.min(1, lift*7), 2));
            lastAngle = angle;
        }
        quill(`rotate(${f(2*Math.sin(t*2.7)+5*Math.sin(angle))} 2 -30)`);
        if (!lite && t > at('lead')) lights.forEach((lamp,i)=>{
            lamp.parentNode.setAttribute('transform', `translate(${f(LANTERNS[i][0]+5*Math.sin(t+i))} ${f(LANTERNS[i][1]+10*Math.cos(t*1.6+i*.8))}) rotate(${f(7*Math.sin(t*2+i))})`);
        });
        const [open] = spread(t);
        const [tilt] = look(t);
        const blink = Math.max(0, 1 - Math.abs(t % 4.7 - 3.8) * 10);
        lids(`translate(0 -85) scale(1 ${t < at('see') ? 1 : f(blink, 2)}) translate(0 85)`);
        fly(beats * Math.PI, open, open * Math.sin(beats * .57) * 9, tilt, -104 * (1 - open));
    };
}

function book() {
    const leaf = 'M0 -7Q46 -27 100 -16L91 -71Q49 -81 0 -58Z';
    const script = times(6, i => `<path d="M10 ${-51+i*7}q25 -10 46 -9t28 1" stroke-dasharray="${5+i} 2 3 2 9 2 6 2"/>`);
    return `<defs>
        <linearGradient id="ow-paper">
            <stop stop-color="#80502d"/><stop offset=".13" stop-color="#dcaa63"/>
            <stop offset=".51" stop-color="#ffedc2"/><stop offset=".9" stop-color="#efd19f"/><stop offset="1" stop-color="#c99453"/>
        </linearGradient>
        <linearGradient id="ow-brass" x2=".28" y2="1">
            <stop stop-color="#8f5522"/><stop offset=".32" stop-color="#ffedaf"/>
            <stop offset=".56" stop-color="#ab6120"/><stop offset=".77" stop-color="#faca77"/><stop offset="1" stop-color="#502112"/>
        </linearGradient>
        <g id="ow-leaf">
            <path d="M-1 5Q43 -6 109 -6L99 -70L1 -58Z" fill="#471629" stroke="url(#ow-brass)" stroke-width="3"/>
            ${times(6,i=>`<path transform="translate(0 ${10-i*1.8})" d="${leaf}" fill="#b47e45" stroke="#f7dc9d" stroke-width=".85"/>`)}
            <path d="${leaf}" fill="url(#ow-paper)" stroke="#ffedc4"/>
            <path d="M8 -16Q48 -30 92 -22L85 -66Q45 -74 8 -56Z" fill="none" stroke="#ad6936"/>
            <path d="M79 -66l6 8 2 -7M84 -23l7 -8 2 9" fill="#8d3035"/>
        </g>
    </defs>
    <g transform="translate(600 598) scale(1.13)">
        <ellipse rx="121" ry="9" fill="#03071f" opacity=".8"/>
        <use href="#ow-leaf" transform="scale(-1 1)"/>
        <use href="#ow-leaf"/>
        <g fill="none" stroke="#653e2b" stroke-width="1.7" opacity=".79">
            <g transform="scale(-1 1)">${script}</g>
            <g transform="translate(0 1) scale(.43 1)">${script}</g>
        </g>
        <g transform="translate(61 -47) scale(1 .82)">
            <circle r="20" stroke="#96462d" fill="#293255"/>
            <circle r="16" stroke="#ffd277" stroke-dasharray="1 3" fill="none" stroke-width="3"/>
            ${times(8,i=>`<path transform="rotate(${i*45})" d="M-3 0L0 ${i%2?-10:-16}L3 0Z" fill="#ffe195"/>`)}
            <circle r="4" fill="#be4431"/>
        </g>
        <path d="M24 -12Q34 7 28 31L36 24L41 31Q46 1 36 -15Z" fill="#9b1828" stroke="#f0ad55"/>
        <path class="ow-leaf-turn" opacity="0" fill="url(#ow-paper)" stroke="#fff4cc" stroke-width="1.3"/>
    </g>`;
}

function shelf() {
    const stack = ['#7b2c25','#204662','#1d5046','#572031'].map((color,i)=>`
        <g transform="translate(${380+Math.sin(i*4)*8} ${590-i*21}) scale(${1-i*.045} 1)">
            <path d="M-61 -9L-43 -16H59L49 -7Z" fill="${color}" stroke="#dc9854"/>
            <rect x="-61" y="-10" width="111" height="21" rx="5" fill="${color}" stroke="#150f24"/>
            <rect x="-60" y="-9" width="109" height="20" rx="5" fill="url(#ow-leather)"/>
            ${[-52,-46,34,40].map(x=>`<rect x="${x}" y="-10" width="3" height="20" rx="1" fill="url(#ow-brass)"/>`).join('')}
            <path d="M-38 0H-15L-6 -6L3 0H27M-15 0L-6 6L3 0" fill="none" stroke="#f9c778"/>
            <circle cx="-6" r="2" fill="#fff3aa"/>
            <path d="M50 -8L60 -14V3L50 9Z" fill="url(#ow-paper)"/>
        </g>`).join('');
    return `<defs>
        <linearGradient id="ow-leather" x2="0" y2="1">
            <stop stop-color="#ffce91" stop-opacity=".5"/><stop offset=".32" stop-opacity="0"/>
            <stop offset="1" stop-opacity=".83"/>
        </linearGradient>
    </defs>${stack}
        <g transform="translate(1170 600)">
            <ellipse rx="32" ry="5" fill="#08102b"/>
            <path d="M-19 0Q-28 -18 -11 -28H11Q28 -18 19 0Z" fill="#111736" stroke="#a27c54"/>
            <path d="M-15 -6Q-19 -16 -12 -20" stroke="#83a6ca" stroke-width="4" fill="none"/>
            <rect x="-13" y="-33" width="26" height="8" fill="url(#ow-brass)"/>
            <g class="ow-quill">
                <path d="M12 -51Q6 -78 32 -100L28 -89Q39 -112 76 -138Q73 -111 57 -98L67 -101Q54 -77 31 -68L40 -69Q27 -55 12 -51" fill="url(#ow-wax)" stroke="#c4cce1"/>
                ${times(9,i=>`<path d="M${18+i*5} ${-60-i*7}l-1 -11m1 11l14 -6" stroke="#8195b4" opacity=".75"/>`)}
                <path d="M2 -30Q20 -72 70 -131" stroke="#bb8449" stroke-width="2" fill="none"/>
            </g>
        </g>`;
}

function candle() {
    return `
    <g transform="translate(1000 600)">
        <ellipse class="ow-candle-glow" cx="0" cy="-74" rx="110" ry="110" fill="url(#ow-warm)"/>
        <rect x="-14" y="-60" width="28" height="60" rx="4" fill="url(#ow-wax)"/>
        <path d="M-14 -56 q0 14 4 18 q4 -4 4 -16 Z M6 -58 q0 20 4 24 q3 -6 4 -24 Z" fill="#fff"/>
        <path d="M-30 -2 C-30 -8 30 -8 30 -2 L24 6 L-24 6 Z" fill="url(#ow-brass)" stroke="#78350f" stroke-width="2"/>
        <path d="M30 -4 C44 -6 46 8 32 8" stroke="url(#ow-brass)" stroke-width="4" fill="none"/>
        <path d="M0 -60 v-8" stroke="#334155" stroke-width="2"/>
        <g class="ow-flame"><path class="ow-flame__inner" d="M0 -66 C-10 -74 -8 -92 0 -104 C8 -92 10 -74 0 -66 Z" fill="url(#ow-fire)"/><path class="ow-flame__inner" d="M0 -68 C-4 -72 -4 -80 0 -88 C4 -80 4 -72 0 -68 Z" fill="#fff"/></g>
    </g>`;
}

function cloudBank(side) {
    const rand = seeded(side === 'l' ? 77 : 239);
    const x = side === 'l' ? 10 : 830;
    return `<defs>
        <radialGradient id="ow-storm-${side}" cx=".5" cy=".5" r=".5">
            <stop stop-color="#0b0c23"/><stop offset=".57" stop-color="#151630" stop-opacity=".96"/>
            <stop offset=".81" stop-color="#34305d" stop-opacity=".65"/><stop offset="1" stop-color="#706899" stop-opacity="0"/>
        </radialGradient>
    </defs>
    <g fill="url(#ow-storm-${side})">
        ${times(18,i=>`<ellipse cx="${f(x+i*44)}" cy="${f(96+rand()*152)}" rx="${f(164+rand()*95)}" ry="${f(89+rand()*114)}"/>`)}
    </g>`;
}

function skyline() {
    return `<image href="${landscape}" x="-340" y="298" width="2280" height="490" preserveAspectRatio="none"/>`;
}

function balustrade() {
    const baluster = x => `<path d="M${x - 9} 676 h18 v-6 c-6 -6 -6 -14 0 -22 c6 -8 4 -18 -3 -24 v-17 h-12 v17 c-7 6 -9 16 -3 24 c6 8 6 16 0 22 Z"/>`;
    return `
        <rect x="-700" y="600" width="3000" height="700" fill="url(#ow-stone)"/>
        <defs>
            <linearGradient id="ow-column">
                <stop stop-color="#0b112f"/><stop offset=".37" stop-color="#4f5380"/>
                <stop offset=".63" stop-color="#302d54"/><stop offset="1" stop-color="#080c27"/>
            </linearGradient>
            <linearGradient id="ow-edge" x2="0" y2="1">
                <stop stop-color="#948ab3"/><stop offset=".27" stop-color="#393452"/>
                <stop offset=".65" stop-color="#191634"/><stop offset="1" stop-color="#080d25"/>
            </linearGradient>
        </defs>
        <g fill="url(#ow-column)">${times(48, i => baluster(-700 + i * 64 + 26))}</g>
        <rect x="-700" y="676" width="3000" height="18" fill="url(#ow-edge)"/>
        <rect x="-700" y="590" width="3000" height="18" rx="4" fill="url(#ow-edge)"/>
        <path d="M-700 602H2300M-700 607H2300" stroke="#dcaf62" stroke-width="1.6" opacity=".78"/>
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
        <linearGradient id="ow-wax" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a6745a"/><stop offset="0.4" stop-color="#fff"/><stop offset="1" stop-color="#d0a570"/></linearGradient>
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
            <path class="ow-keyhole" d="M0 -40 a22 22 0 0 1 12 40 L22 46 L-22 46 L-12 0 A22 22 0 0 1 0 -40 Z" fill="#0b1440" stroke="#d3a25c" stroke-width="4"/>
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
    const lanterns = `${lightTrail("lead","M600 560 Q912 157 1360 440","#ffc159",3.1)}<g class="ow-lanterns">${LANTERNS.map(([x, y], i) => `<g transform="translate(${f(x)} ${f(y)})"><g class="ow-lantern" style="--i:${i}"><circle r="46" fill="url(#ow-warm)"/><path d="M-9 -10H9L7 9H-7Z" fill="url(#ow-fire)" stroke="#703020" stroke-width="2"/><path d="M-13 -9L0 -19L13 -9ZM-8 9H8L0 16Z" fill="url(#ow-brass)" stroke="#49231d"/><path d="M0 -9V9M-4 -15Q0 -30 4 -15" stroke="#ffd394" stroke-width="1.4" fill="none"/></g></g>`).join('')}</g>`;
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
