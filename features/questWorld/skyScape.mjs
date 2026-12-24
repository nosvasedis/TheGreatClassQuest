/**
 * What the heavens behind the Crystal Sky are made of, for each light: the colours of the
 * painted aether (land/skyShaders.js) and the great clouds and far isles laid over it
 * (worldPainter.js puts them together into one picture). Pure.
 */

import { beyondPoint } from './starwardWay.mjs';

const seeded = (seed) => {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
};

/** The lights the heavens are painted in; the map's other lights borrow the nearest. */
export const SKY_LIGHTS = Object.freeze({
    day: { top: '#4f7fe0', mid: '#93a9f6', low: '#ffd3ea', glow: '#fff3cf', veilA: '#f7b7e6', veilB: '#9fe9f5', night: 0, world: 0.62, haze: '#c9c4fb', shade: '#b9a6ee', shadeBy: 0.34 },
    golden: { top: '#5a66cf', mid: '#d58fd0', low: '#ffcf9c', glow: '#ffe9b0', veilA: '#ff9ec2', veilB: '#ffc48f', night: 0.15, world: 0.72, haze: '#eab0cf', shade: '#e08bb4', shadeBy: 0.42 },
    twilight: { top: '#1b1f63', mid: '#64429f', low: '#e58bbd', glow: '#ffd2b8', veilA: '#c35cc4', veilB: '#4a78d8', night: 0.7, world: 0.9, haze: '#7a5cb8', shade: '#6a49a8', shadeBy: 0.6 },
    night: { top: '#070b2c', mid: '#221d62', low: '#59409c', glow: '#c9b6ff', veilA: '#6a3aa8', veilB: '#1f6d9c', night: 1, world: 0.95, haze: '#3d3286', shade: '#2f2670', shadeBy: 0.72 }
});

/** The painted light for the map's `data-light`. */
export const skyLightFor = (light) => (SKY_LIGHTS[light] ? light : light === 'dawn' ? 'golden' : 'day');

/** The ringed world: where its middle is, and how wide. */
export const RINGED_WORLD = Object.freeze({ x: 846, y: 392, r: 128 });

/** `count` points of the Way, from under the clouds to the Palace. */
export function riverPoints(count) {
    return Array.from({ length: count }, (_, i) => {
        const { x, y } = beyondPoint(100 + (i / (count - 1)) * 100);
        return [x, y];
    });
}

/** A tower of cloud: wide at the foot, heaped to a crown at `top`. */
function tower(rand, { x, foot, top, wide }) {
    const list = [];
    const rows = Math.max(2, Math.round((foot - top) / (wide * 0.17)));
    for (let row = rows; row >= 0; row -= 1) {
        const k = row / rows; // 1 at the crown
        const span = wide * (1 - k * 0.62) * (0.86 + rand() * 0.22);
        const heads = k > 0.75 ? 1 : k > 0.35 ? 2 : 3;
        for (let i = 0; i < heads; i += 1) {
            const side = heads === 1 ? (rand() - 0.5) * 0.24 : (i / (heads - 1) - 0.5) * 0.86 + (rand() - 0.5) * 0.12;
            const w = (span / heads) * (heads === 1 ? 1.15 : 1.75);
            list.push({ x: x + side * span, y: foot - (foot - top) * k + w * 0.17, w, cloud: Math.floor(rand() * 4), flip: rand() > 0.5 });
        }
    }
    return list;
}

function bank(rand, { from, to, y, wide }) {
    const list = [];
    for (let x = from; x < to; x += wide * (0.42 + rand() * 0.2)) {
        const w = wide * (0.8 + rand() * 0.5);
        list.push({ x, y: y + (rand() - 0.5) * wide * 0.12, w, cloud: Math.floor(rand() * 4), flip: rand() > 0.5 });
    }
    return list;
}

/**
 * The clouds and far isles, back to front. Each layer: `haze` (0–1, how far it has faded into
 * the air), its `clouds` ({ x, y of the foot, w, cloud, flip }) and `isles` ({ name, x, y, w }).
 */
export function skyLayers() {
    const rand = seeded(20261224);
    return [
        { haze: 0.74, isles: [{ name: 'sky-far', x: 1090, y: 118, w: 40 }, { name: 'sky-low', x: 1010, y: 176, w: 28 }, { name: 'sky-north', x: 150, y: 176, w: 46 }, { name: 'sky-low', x: 76, y: 262, w: 30 }],
            clouds: [...tower(rand, { x: 1090, foot: 800, top: 500, wide: 380 }), ...tower(rand, { x: 610, foot: 800, top: 560, wide: 330 }), ...bank(rand, { from: -40, to: 1660, y: 770, wide: 260 })] },
        { haze: 0.46, isles: [{ name: 'sky-north', x: 720, y: 640, w: 62 }, { name: 'sky-far', x: 1290, y: 470, w: 54 }],
            clouds: [...tower(rand, { x: 1500, foot: 860, top: 352, wide: 470 }), ...tower(rand, { x: 60, foot: 860, top: 430, wide: 430 }), ...bank(rand, { from: 240, to: 1330, y: 826, wide: 300 })] },
        // Small ones adrift between the isles, high up.
        { haze: 0.38, isles: [], clouds: [[700, 172, 190], [1010, 206, 130], [96, 128, 210], [1230, 392, 210], [470, 584, 230], [250, 176, 120], [1560, 262, 200], [930, 660, 220]]
            .map(([x, y, w], i) => ({ x, y, w, cloud: i % 4, flip: i % 3 === 0 })) },
        { haze: 0.2, isles: [], clouds: [...tower(rand, { x: 1420, foot: 400, top: 292, wide: 380 }), ...tower(rand, { x: 1590, foot: 900, top: 560, wide: 400 }), ...tower(rand, { x: -10, foot: 900, top: 610, wide: 360 })] }
    ];
}
