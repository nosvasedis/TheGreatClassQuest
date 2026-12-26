/** A class's camp beside the road: a striped tent, its banner, a fire with logs to sit on. Modelled, like the land. Pure. */
import { MAT, shade } from './meshKit.mjs';

/** The cloths of the camps, one for each party of a league in turn. */
export const CAMP_CLOTHS = Object.freeze(['#c8413b', '#2f74bd', '#3a9a63', '#8a55c4', '#d98a1f', '#1f9a9a']);
const WOOD = '#7a4d2a'; const CREAM = '#fff0cf';

export const camp = (cloth) => (m) => {
    // The tent: two sloping sides in stripes, the front open on a warm dark.
    m.at({ x: -1.1, z: -0.7, ry: 0.5 }, () => {
        const top = 3.1; const half = 1.75; const deep = 2.1; const stripes = 6;
        [-1, 1].forEach((side) => {
            for (let i = 0; i < stripes; i += 1) {
                const z0 = deep - (i * deep * 2) / stripes; const z1 = deep - ((i + 1) * deep * 2) / stripes;
                const sag = (z) => top - 0.16 * Math.cos((z / deep) * Math.PI * 0.5);
                const quad = [[side * half * 1.12, 0, z0], [side * half * 1.12, 0, z1], [0, sag(z1), z1], [0, sag(z0), z0]];
                m.face(side > 0 ? quad : quad.reverse(), i % 2 ? CREAM : cloth, MAT.CLOTH);
            }
        });
        m.face([[-half, 0, -deep], [0, top, -deep], [half, 0, -deep]], shade(cloth, 0.7), MAT.CLOTH);
        m.face([[-half * 0.98, 0.02, deep - 0.5], [half * 0.98, 0.02, deep - 0.5], [0, top - 0.35, deep - 0.5]], '#5a3420', MAT.PLAIN);
        // The two flaps, tied back.
        m.face([[-half * 1.12, 0, deep], [-half * 0.5, 0, deep + 0.42], [0, top - 0.02, deep]], cloth, MAT.CLOTH);
        m.face([[half * 0.5, 0, deep + 0.42], [half * 1.12, 0, deep], [0, top - 0.02, deep]], shade(cloth, 0.92), MAT.CLOTH);
        m.beam([0, 0, deep + 0.04], [0, top + 0.5, deep + 0.04], 0.13, WOOD);
        m.at({ y: top + 0.5, z: deep + 0.04 }, () => m.ball(6, 8, () => 0.17, '#f0c04a', MAT.METAL));
    });
    // The banner stands behind the tent.
    m.at({ x: 1.5, z: -1.7 }, () => {
        m.beam([0, 0, 0], [0, 5.3, 0], 0.15, WOOD);
        m.beam([-0.08, 5, 0.02], [1.35, 5, 0.02], 0.11, WOOD);
        m.face([[0.1, 2.75, 0.05], [0.68, 2.25, 0.12], [1.28, 2.75, 0.05], [1.28, 4.95, 0], [0.1, 4.95, 0]], cloth, MAT.CLOTH);
        m.face([[0.1, 4.3, 0.08], [1.28, 4.3, 0.08], [1.28, 4.6, 0.08], [0.1, 4.6, 0.08]], CREAM, MAT.CLOTH);
        m.at({ y: 5.36 }, () => m.ball(6, 8, () => 0.2, '#f0c04a', MAT.METAL));
    });
    // The fire, in a ring of stones, and two logs to sit on.
    m.at({ x: 1.9, z: 1.5 }, () => {
        for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; m.at({ x: Math.sin(a) * 0.78, y: 0.1, z: Math.cos(a) * 0.78 }, () => m.ball(4, 6, () => 0.23, i % 2 ? '#9c9488' : '#b3aa9b', MAT.STONE)); }
        for (let i = 0; i < 4; i += 1) { const a = i * 1.57 + 0.4; m.beam([Math.sin(a) * 0.62, 0.05, Math.cos(a) * 0.62], [0, 0.72, 0], 0.17, '#5d3a20'); }
        m.lathe([[0.3, 0.12], [0.4, 0.45], [0.24, 0.95], [0, 1.5]], 9, '#ff9c34', MAT.LAMP);
        m.beam([-1.7, 0.24, 1.0], [-0.5, 0.24, 1.75], 0.44, '#8a5a32');
        m.beam([1.35, 0.24, 0.75], [1.55, 0.24, -0.85], 0.44, '#8a5a32');
    });
    m.at({ x: -3.1, z: 1.7, ry: 0.35 }, () => { m.box(0.95, 0.8, 0.8, '#a9743f', MAT.WOOD); m.at({ x: 0.9, z: 0.35 }, () => m.lathe([[0.36, 0], [0.45, 0.4], [0.36, 0.85], [0, 0.86]], 10, '#8d5b2f', MAT.WOOD)); });
};
