// features/anthemVideo/scenes/phoenixRising.js — "Fall down seven, rise up eight." A storm sky over a nest
// whose fire burns low: the sky falls in shards, one ember survives the lightning, ash rises and dawn climbs.
// In the chorus the phoenix rises from the nest and bounces with the words (down on "fall", up on "rise",
// a 7 drops and an 8 climbs), hope breaks the storm, the wings turn gold and the sun ends behind the crest.
// Built from depth layers moved by a GPU camera; rain, ash and sparks are drawn on the particle canvas.
import '../../../styles/anthem_scenes/phoenix_rising.css';
import { joint, poses, lightning, paintedSky, lightTrail, starDial, seeded, times, f, layer, wash } from '../sceneKit.js';
import feathers from '../phoenix-wing.webp';
import { bird, birdMotion } from '../flight.js';
import nestArt from '../nest.webp';
import head from '../phoenix-head.webp';
import landscape from '../phoenix-range.webp';
import skyArt from '../sunrise.webp';

// Line / word indices follow GUILDS.phoenix_rising.anthemLyrics.
export const cues = [
    { name: 'sky', line: 0, word: 2 },
    { name: 'falls', line: 0, word: 3 },
    { name: 'fire', line: 0, word: 8 },
    { name: 'low', line: 0, word: 10 },
    { name: 'ember', line: 1, word: 2 },
    { name: 'storm', line: 1, word: 6 },
    { name: 'know', line: 1, word: 8 },
    { name: 'ash', line: 2, word: 2 },
    { name: 'morning', line: 2, word: 7 },
    { name: 'climb', line: 2, word: 9 },
    { name: 'begin', line: 3, word: 4 },
    { name: 'time1', line: 3, word: 6 },
    { name: 'time2', line: 3, word: 8 },
    { name: 'chorus', line: 4 },
    { name: 'down1', line: 4, word: 1 },
    { name: 'seven1', line: 4, word: 2 },
    { name: 'rise1', line: 4, word: 3 },
    { name: 'eight', line: 4, word: 5 },
    { name: 'hope', line: 5, word: 0 },
    { name: 'flame', line: 5, word: 3 },
    { name: 'storm2', line: 5, word: 6 },
    { name: 'break', line: 5, word: 8 },
    { name: 'phoenix', line: 6, word: 0 },
    { name: 'golden', line: 6, word: 2 },
    { name: 'soar', line: 6, word: 4 },
    { name: 'down2', line: 7, word: 1 },
    { name: 'seven2', line: 7, word: 2 },
    { name: 'rise2', line: 7, word: 3 },
    { name: 'more', line: 7, word: 6 },
];

// Remap the painted feather values in local wing space before the wrist bends.
function gild(id) {
    return `<g clip-path="url(#ph-sweep)">
        <use class="ph-gild" href="#${id}-paint" filter="url(#ph-amber)"/>
    </g>`;
}

function phoenix() {
    const plumes = times(7, i => `<g transform="translate(0 60) rotate(${(i - 3) * 11})">
        <g class="ph-plume" style="--i:${i}">
            <path d="M0 0 C-35 56 26 113 -10 ${235 - Math.abs(i-3)*34} Q44 134 0 0" fill="url(#ph-plumage)"/>
            <path d="M0 0 Q15 88 -6 ${217 - Math.abs(i-3)*34}" fill="none" stroke="#fff4ae" stroke-width="2"/>
        </g></g>`);
    return bird('ph', head, feathers, 334, 185, `
        <defs>
            <linearGradient id="ph-plumage" x2="0" y2="1">
                <stop stop-color="#6b1023"/><stop offset=".33" stop-color="#c33513"/>
                <stop offset=".7" stop-color="#ffa319"/><stop offset="1" stop-color="#fff7a4" stop-opacity=".2"/>
            </linearGradient>
            <filter id="ph-amber" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
                <feColorMatrix values="1.25 .34 0 0 .025  .72 .78 0 0 -.09  .06 .76 .47 0 -.10  0 0 0 1 0"/>
            </filter>
            <clipPath id="ph-sweep"><path class="ph-front" transform="translate(400 0)" d="M0 -60Q-82 31 -22 180H420V-60Z"/></clipPath>
        </defs>
        <circle r="240" fill="url(#ph-aura)" class="ph-aura"/>
        <g class="ph-tail">${plumes}</g>`, gild);
}

// Bake the gold colour once while the nest is on screen. Both articulated
// wings can reuse it without running a colour filter per joint per frame.
let gildedWing;
async function goldPaint() {
    const source = new Image();
    source.src = feathers;
    await source.decode();
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(672, source.naturalWidth);
    canvas.height = Math.round(canvas.width * source.naturalHeight / source.naturalWidth);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;
    for (let i=0; i<data.length; i+=4) {
        const r=data[i], g=data[i+1], b=data[i+2];
        data[i] = 1.25*r + .34*g + 6;
        data[i+1] = .72*r + .78*g - 23;
        data[i+2] = .06*r + .76*g + .47*b - 26;
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL('image/webp', .94);
}

function rig(root, at, lite) {
    gildedWing ??= goldPaint().catch(() => null);
    gildedWing.then(src => {
        if (!src || !root.isConnected) return; // SVG colour matrix remains the fallback.
        root.querySelectorAll('.ph-gild').forEach(use => {
            const paint = root.querySelector(use.getAttribute('href')).cloneNode();
            paint.removeAttribute('id');
            paint.setAttribute('href', src);
            use.replaceWith(paint);
        });
    });
    const fly = birdMotion(root, 'ph', 334, lite);
    const sweep = joint(root, '.ph-front');
    const gold = poses([[at('golden') - .12, 72], [at('soar') - .06, -340]]);
    const tongues = root.querySelectorAll('.ph-nest-fire > g');
    const turn = poses([[0, 0, .35], [at('chorus'), 0, .65], [at('down1'), -7, .55],
        [at('rise1'), 0, 1], [at('eight'), 6, 1], [at('hope'), 0, .86], [at('break'), -8, 1],
        [at('phoenix'), -14, .88], [at('golden'), 5, 1], [at('soar'), 15, 1],
        [at('down2'), 0, .52], [at('rise2'), 0, 1], [at('more'), -5, 1], [at('finale'), 0, .87]]);
    return (t, beats) => {
        if (t < at('hope') + 1.2) {
            tongues.forEach((tongue, i) => {
                const phase = t*(6+i*.31) + i*4;
                const fan = (i/(tongues.length-1)-.5);
                const length = .84 - Math.abs(fan)*.72 + .16*Math.cos(phase);
                tongue.setAttribute('transform', `translate(${f(fan*67)} 0) skewX(${f(10*Math.sin(phase)+fan*13)}) scale(${lite ? .89 : .78} ${f(length)})`);
            });
        }
        sweep(`translate(${f(gold(t)[0])} 0)`);
        if (t < at('chorus')) return;
        const [bank, reach] = turn(t);
        fly(beats * Math.PI, reach, bank, Math.sin(beats * .74) * 5);
    };
}

/** A heavy storm deck seen from below: soft overlapping puffs (radial gradients, no filters) under a dark ceiling. */
function cloudBank(side, lite) {
    const rand = seeded(side === 'l' ? 41 : 43);
    const x0 = side === 'l' ? -760 : 700;
    const x1 = x0 + 1660;
    const puff = (y0, y1, rMin, rMax, fill, n) => times(lite ? 8 : n, () => {
        const r = rMin + rand() * (rMax - rMin);
        return `<circle cx="${f(x0 + rand() * (x1 - x0))}" cy="${f(y0 + rand() * (y1 - y0))}" r="${f(r)}" fill="${fill}"/>`;
    });
    return `<rect x="${x0}" y="-500" width="${x1 - x0}" height="560" fill="url(#ph-ceiling)"/>
        ${puff(-20, 90, 110, 190, 'url(#ph-puff1)', 16)}
        ${puff(60, 170, 70, 130, 'url(#ph-puff2)', 18)}
        ${puff(130, 220, 40, 80, 'url(#ph-puff3)', 16)}`;
}

function numeral(text, x, cls) {
    return `<text class="ph-num ${cls}" x="${x}" y="0" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="170" fill="url(#ph-goldwing)" stroke="#7c2d12" stroke-width="5" paint-order="stroke">${text}</text>`;
}

// The camera: wide on the storm, down into the nest as the fire burns low, the tiniest ember up close,
// a jolt on the thunder, up with the ash to the dawn, then the chorus bursts wide and rides every
// fall and rise with the bird.
export const camera = [
    { cue: 'start', x: 0, y: 8, z: 1.12 },
    { cue: 'falls', x: 0, y: 10, z: 1.06, beats: 2.5 },
    { cue: 'fire', x: 0, y: -8, z: 1.42, beats: 1.6 },
    { cue: 'low', x: 0, y: -12, z: 1.56, beats: 1.6 },
    { cue: 'ember', x: 0, y: -16, z: 1.78, beats: 2.75 },
    { cue: 'storm', x: 2, y: -4, z: 1.3, beats: 1, ease: 'cubic-bezier(.1, .9, .2, 1)' },
    { cue: 'know', x: 0, y: -12, z: 1.55, beats: 1.5 },
    { cue: 'ash', x: 0, y: -9, z: 1.3, beats: 3 },
    { cue: 'morning', x: 0, y: -7, z: 1.12, beats: 2 },
    { cue: 'climb', x: 0, y: 4, z: 1.08, beats: 2 },
    { cue: 'begin', x: 0, y: -6, z: 1.32, beats: 2 },
    { cue: 'time1', x: 0, y: -8, z: 1.4, beats: 1.25 },
    { cue: 'time2', x: 0, y: -10, z: 1.48, beats: 1.4 },
    { cue: 'chorus', x: 0, y: 8, z: 0.98, beats: 1, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'down1', x: 0, y: -2, z: 1.08, beats: 1, ease: 'cubic-bezier(.5, 0, .7, .4)' },
    { cue: 'rise1', x: 0, y: 10, z: 1.0, beats: 1.5, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'eight', x: 0, y: 12, z: 1.08, beats: 2 },
    { cue: 'hope', x: 0, y: 10, z: 1.16, beats: 2.5 },
    { cue: 'storm2', x: 0, y: 8, z: 1.1, beats: 1, ease: 'cubic-bezier(.1, .9, .2, 1)' },
    { cue: 'break', x: 0, y: 8, z: 0.95, beats: 2, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'phoenix', x: 9, y: 12, z: 1.1, beats: 2.5 },
    { cue: 'soar', x: -9, y: 14, z: 1.12, beats: 3 },
    { cue: 'down2', x: 0, y: 0, z: 1.06, beats: 1, ease: 'cubic-bezier(.5, 0, .7, .4)' },
    { cue: 'rise2', x: 0, y: 10, z: 1.02, beats: 1.5, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'more', x: 0, y: 13, z: 1.16, beats: 3.5 },
    { cue: 'finale', x: 0, y: 8, z: 1.0, beats: 1.75 },
];
export const shakes = { falls: 5, storm: 11, chorus: 9, down1: 6, eight: 5, storm2: 13, break: 6, down2: 6, more: 6, finale: 5 };
export const flashes = {
    storm: 'radial-gradient(circle at 26% 10%, #f5f3ff, rgba(221, 214, 254, 0.5) 40%, rgba(167, 139, 250, 0.15) 80%)',
    chorus: 'radial-gradient(circle at 50% 60%, #fff1d6, rgba(251, 146, 60, 0.4) 45%, transparent 85%)',
    storm2: 'radial-gradient(circle at 76% 10%, #f5f3ff, rgba(221, 214, 254, 0.5) 40%, rgba(167, 139, 250, 0.15) 80%)',
    break: 'radial-gradient(circle at 50% 70%, #fff7d6, rgba(252, 211, 77, 0.45) 50%, transparent 90%)',
    golden: 'radial-gradient(circle at 50% 40%, #fff7d6, rgba(252, 211, 77, 0.35) 45%, transparent 85%)',
};
const FIRE = ['#fde68a', '#fb923c', '#f472b6', '#fff1d6'];
const GOLD = ['#fde68a', '#fcd34d', '#fff7d6'];
export const fx = {
    emitters: [
        // the storm: slanted rain until hope breaks it
        { type: 'rain', x: [-200, 1900], y: [-80, -20], rate: 95, size: [1.6, 2.6], life: [1.1, 1.4], speed: [820, 1000], angle: Math.PI / 2 + 0.14, colors: ['#c7d2fe', '#ddd6fe'], off: 'break', boost: { storm: 1.5, know: 0.8, chorus: 1.1, storm2: 1.6 } },
        // a few sparks escape the dying fire
        { type: 'rise', x: [770, 830], y: [480, 500], rate: 2.4, size: [1.2, 2.6], life: [0.8, 1.6], speed: [40, 120], spread: 0.5, colors: FIRE, off: 'ash' },
        // ash lifts off the nest and climbs toward the dawn
        { type: 'rise', kind: 'flake', x: [700, 900], y: [470, 510], rate: 7, size: [5, 10], life: [3.5, 6], speed: [50, 110], spread: 0.5, sway: 36, colors: ['#9ca3af', '#d1d5db', '#6b7280'], on: 'ash', off: 'chorus' },
        { type: 'rise', x: [700, 900], y: [470, 510], rate: 4, size: [1.2, 2.8], life: [2, 3.5], speed: [60, 140], spread: 0.5, sway: 20, colors: FIRE, on: 'morning', off: 'chorus' },
        // the chorus: fire sparks pour upward, gold after the storm breaks
        { type: 'rise', x: [0, 1600], y: [920, 960], rate: 12, size: [1.4, 3.8], life: [3, 5.5], speed: [120, 260], spread: 0.3, sway: 26, colors: FIRE, section: 'chorus', boost: { break: 1.4 } },
        { type: 'rise', x: [740, 860], y: [470, 500], rate: 8, size: [1.4, 3.6], life: [1.2, 2.2], speed: [160, 320], spread: 0.45, gravity: 120, colors: FIRE, on: 'chorus' },
        { type: 'wander', x: [0, 1600], y: [100, 600], rate: 2, size: [1.4, 3], life: [3, 5], speed: [6, 18], blink: 3, colors: GOLD, on: 'golden' },
    ],
    bursts: [
        { cue: 'ember', at: [800, 500], count: 16, colors: GOLD, size: [1.2, 2.6], speed: [30, 90], life: [0.8, 1.4], drag: 1.4 },
        { cue: 'know', at: [800, 500], count: 34, colors: GOLD, size: [1.2, 3], speed: [140, 320], life: [0.6, 1.2], drag: 1.6 },
        { cue: 'time1', at: [800, 500], count: 24, colors: FIRE, size: [1.2, 3], speed: [120, 280], life: [0.6, 1.2], drag: 1.6 },
        { cue: 'time2', at: [800, 500], count: 32, colors: FIRE, size: [1.2, 3.2], speed: [140, 320], life: [0.6, 1.2], drag: 1.6 },
        { cue: 'chorus', at: [800, 490], count: 110, colors: FIRE, size: [1.6, 4.6], speed: [280, 680], life: [0.9, 2], drag: 0.7, gravity: 360, angle: -Math.PI / 2, spread: 0.7 },
        { cue: 'rise1', at: [800, 380], count: 36, colors: FIRE, size: [1.4, 3.6], speed: [160, 380], life: [0.6, 1.3], drag: 1.5, angle: Math.PI / 2, spread: 0.8 },
        { cue: 'eight', at: [1120, 290], count: 44, colors: GOLD, size: [1.4, 3.6], speed: [140, 360], life: [0.7, 1.5], drag: 1.4 },
        { cue: 'hope', at: [800, 236], count: 30, colors: GOLD, size: [1.4, 3.2], speed: [100, 260], life: [0.7, 1.4], drag: 1.4 },
        { cue: 'break', at: [800, 260], count: 90, colors: [...GOLD, '#f9a8d4'], size: [1.6, 4.2], speed: [220, 620], life: [0.9, 2], drag: 1.1 },
        { cue: 'golden', at: [800, 300], count: 60, colors: GOLD, size: [1.4, 4], speed: [160, 480], life: [0.9, 1.8], drag: 1.2 },
        { cue: 'more', at: [800, 220], count: 50, colors: GOLD, size: [1.4, 3.8], speed: [160, 420], life: [0.7, 1.5], drag: 1.3 },
        { cue: 'finale', at: [800, 300], count: 110, colors: [...FIRE, ...GOLD], size: [1.6, 4.4], speed: [160, 520], life: [0.9, 2], drag: 1.1 },
    ],
};

export function render({ lite = false } = {}) {
    const S = 'avs-phoenix';
    const shards = [[300, -40], [520, -60], [760, -30], [980, -70], [1200, -40], [1400, -60]];
    const defs = `<defs>
        <linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a1f"/><stop offset="0.6" stop-color="#2e1636"/><stop offset="1" stop-color="#4a1d3d"/></linearGradient>
        <radialGradient id="ph-sun"><stop offset="0" stop-color="#fff7d6"/><stop offset="0.6" stop-color="#fcd34d"/><stop offset="1" stop-color="#f97316"/></radialGradient>
        <radialGradient id="ph-glow"><stop offset="0" stop-color="#fde68a" stop-opacity="0.9"/><stop offset="1" stop-color="#f472b6" stop-opacity="0"/></radialGradient>
        <linearGradient id="ph-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="0.45" stop-color="#f97316"/><stop offset="1" stop-color="#db2777" stop-opacity="0.2"/></linearGradient>
        <radialGradient id="ph-aura"><stop offset="0" stop-color="#fdba74" stop-opacity="0.55"/><stop offset="1" stop-color="#f472b6" stop-opacity="0"/></radialGradient>
        <radialGradient id="ph-emberglow"><stop offset="0" stop-color="#fff7d6"/><stop offset="0.35" stop-color="#fde68a" stop-opacity="0.8"/><stop offset="1" stop-color="#fb923c" stop-opacity="0"/></radialGradient>
        <linearGradient id="ph-ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.38"/><stop offset="0.6" stop-color="#ffc2d6" stop-opacity="0.1"/><stop offset="1" stop-color="#ffb4c8" stop-opacity="0"/></linearGradient>
        <linearGradient id="ph-ceiling" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0614"/><stop offset="0.8" stop-color="#140a22"/><stop offset="1" stop-color="#140a22" stop-opacity="0"/></linearGradient>
        <radialGradient id="ph-puff1"><stop offset="0" stop-color="#150b24"/><stop offset="0.6" stop-color="#150b24" stop-opacity="0.85"/><stop offset="1" stop-color="#150b24" stop-opacity="0"/></radialGradient>
        <radialGradient id="ph-puff2" cy="0.62"><stop offset="0" stop-color="#2a1840"/><stop offset="0.55" stop-color="#22133a" stop-opacity="0.8"/><stop offset="1" stop-color="#22133a" stop-opacity="0"/></radialGradient>
        <radialGradient id="ph-puff3" cy="0.7"><stop offset="0" stop-color="#4a2c62"/><stop offset="0.5" stop-color="#3a2252" stop-opacity="0.7"/><stop offset="1" stop-color="#3a2252" stop-opacity="0"/></radialGradient>
        <linearGradient id="ph-goldwing" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f59e0b"/><stop offset="0.6" stop-color="#fcd34d"/><stop offset="1" stop-color="#fff7d6"/></linearGradient>
    </defs>`;
    const sky = `${defs}<rect x="-700" y="-500" width="3000" height="1800" fill="url(#ph-sky)"/>${paintedSky(skyArt)}`;
    const sun = `<g transform="translate(800 640)">
        <g class="ph-rays">${times(lite ? 10 : 18, i => `<path d="M-22 0 L22 0 L0 -760 Z" transform="rotate(${f((i / (lite ? 10 : 18)) * 360)})" fill="url(#ph-ray)"/>`)}</g>
        <circle r="210" fill="url(#ph-glow)" class="av-pulse" style="--pulse:1.06"/>
        ${starDial(151,48,"#fff0ac")}
        <circle r="118" fill="url(#ph-sun)"/>
    </g>`;
    const bolts = `${lightning('ph-bolt ph-bolt--1', 425, 1)}
        ${lightning('ph-bolt ph-bolt--2', 1175, -1)}
        <g class="ph-shards">${shards.map(([x, y], i) => `<g transform="translate(${x} ${y})"><path class="ph-shard" style="--i:${i}" d="M0 0 L46 10 L14 60 Z" fill="#a78bfa" opacity="0.75"/></g>`).join('')}</g>`;
    const mountains = `<rect x="-700" y="685" width="3000" height="800" fill="#080610"/>
        <image href="${landscape}" x="-300" y="233" width="2200" height="530" preserveAspectRatio="none"/>
        <ellipse class="ph-rim" cx="800" cy="503" rx="800" ry="220" fill="url(#ph-glow)"/>`;
    const nestRock = `
        <ellipse class="ph-nest-glow" cx="800" cy="520" rx="300" ry="140" fill="url(#ph-glow)"/>
        <image href="${nestArt}" x="500" y="423" width="600" height="470" preserveAspectRatio="none"/>
        <g transform="translate(800 526) scale(1.3)">
            ${times(2, i => `<ellipse class="ph-loop ph-loop--${i + 1}" rx="60" ry="22" fill="none" stroke="#fbcfe8" stroke-width="4"/>`)}
            <g class="ph-nest-fire">
                <ellipse cy="1" rx="49" ry="13" fill="url(#ph-emberglow)"/>
                <ellipse cy="-30" rx="94" ry="110" fill="url(#ph-glow)"/>
                ${times(lite ? 4 : 9, i => `<g transform="translate(${lite ? (i-1.5)*18 : (i-4)*9} 0) scale(${f(.69 + .26 * Math.cos(i * 1.6),2)})">
                    <path class="ph-flick" style="animation-delay:-${i * .17}s" d="M0 4 C-49 -27 4 -55 -13 -117 Q13 -90 3 -55 Q26 -73 20 -92 Q41 -22 0 4" fill="url(#ph-fire)"/>
                    <path class="ph-flick" d="M0 0 Q-17 -12 6 -62 Q4 -37 12 -23 Q17 -8 0 0" fill="#fff6b8" opacity=".69"/>
                </g>`)}
            </g>
            <g class="ph-ember"><circle cy="-10" r="30" fill="url(#ph-emberglow)"/><circle cy="-10" r="10" fill="#fff7d6"/></g>
            <circle class="ph-ember-ring" cx="0" cy="-10" r="20" fill="none" stroke="#fde68a" stroke-width="4"/>

        </g>`;
    const numerals = `<g transform="translate(0 330)">
        ${numeral('7', 480, 'ph-num--7a')}${numeral('8', 1120, 'ph-num--8a')}
        ${numeral('7', 480, 'ph-num--7b')}
    </g>`;
    const hero = `
        ${['ash','rise1','break','rise2'].map((cue,i) => [-1,1].map(side => `<g transform="translate(800 0) scale(${side} 1)">
            ${lightTrail(cue, 'M0 502 C135 412 25 245 238 218 S472 177 562 22', i<2 ? '#ff749c' : '#ffb733', 2.1)}
            ${lightTrail(cue, 'M0 502 C77 409 98 296 280 268 Q437 245 507 164', '#ffde78', 1.9, .18)}
        </g>`).join('')).join('')}
        <g transform="translate(800 240)" class="ph-shield">${times(2, i => `<circle class="ph-shield__ring" style="--i:${i}" r="120" fill="none" stroke="#fde68a" stroke-width="6"/>`)}</g>
        <g transform="translate(800 360)"><g class="ph-ring">
            ${times(lite ? 10 : 16, i => `<g transform="rotate(${f((i / (lite ? 10 : 16)) * 360)}) translate(0 -176)"><path class="ph-feather" style="--i:${i}" d="M0 0 C-14 -16 -12 -44 0 -62 C12 -44 14 -16 0 0 Z" fill="url(#ph-fire)"/></g>`)}
        </g></g>
        ${phoenix()}`;
    // jagged crags close to the camera frame the bottom corners
    const fg = `<path d="M-700 1300 L-700 760 L-300 800 L-120 720 L60 790 L200 760 L330 860 L380 1300 Z M1220 1300 L1280 850 L1400 770 L1520 820 L1680 730 L1900 790 L2300 760 L2300 1300 Z" fill="#0a040a"/>
        <path d="M-300 800 L-120 720 L60 790 L200 760 L330 860 M1280 850 L1400 770 L1520 820 L1680 730 L1900 790" stroke="#f472b6" stroke-width="2.5" fill="none" opacity="0.3" stroke-linejoin="round"/>`;
    return [
        layer(S, 'sky', 0.05, sky),
        wash('ph-dawn', 0.05),
        layer(S, 'sun', 0.12, sun),
        layer(S, 'bolts', 0.15, bolts),
        layer(S, 'cloudl', 0.3, cloudBank('l', lite)),
        layer(S, 'cloudr', 0.3, cloudBank('r', lite)),
        layer(S, 'mountains', 0.45, mountains),
        layer(S, 'nest', 0.85, nestRock),
        layer(S, 'nums', 0.92, numerals),
        layer(S, 'hero', 1, hero),
        layer(S, 'fg', 1.3, fg),
        wash('ph-goldwash', 0),
    ].join('');
}

// Movement lengths and anticipation are in beats, relative to the sung cue.
const motion = {
    '.ph-path': [
        { cue: 'start', x: 800, y: 490, z: 0.1 },
        { cue: 'chorus', x: 800, y: 339, z: 0.77, beats: 1, lead: 0 },
        { cue: 'down1', x: 800, y: 461, z: 0.72, beats: 1.25, lead: 0 },
        { cue: 'rise1', x: 800, y: 298, z: 0.9, beats: 1.5, lead: 0.6 },
        { cue: 'eight', x: 800, y: 240, z: 0.97, beats: 1, lead: 0.95 },
        { cue: 'phoenix', x: 600, y: 245, z: 0.94, beats: 3, lead: 1 },
        { cue: 'soar', x: 1000, y: 225, z: 1, beats: 3.5, lead: 2 },
        { cue: 'down2', x: 800, y: 428, z: 0.79, beats: 1.85, lead: 0.75 },
        { cue: 'rise2', x: 800, y: 261, z: 0.98, beats: 1.7, lead: 0.7 },
        { cue: 'more', x: 800, y: 225, z: 1.07, beats: 2.1, lead: 1.1 },
        { cue: 'finale', x: 800, y: 140, z: 0.54, beats: 1.7, lead: 0.25 },
    ],
};

export default { rig, motion, cues, render, camera, shakes, flashes, fx };
