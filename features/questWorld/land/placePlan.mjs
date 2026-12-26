/**
 * The ten milestones as one sees them standing there (quest cards and pages, features/questWorld/places/): the same
 * ground, trees and eye as a class's clearing (campPlan.mjs), without its camp, and in it what the place is known for.
 * The open ground before the eye stays free: that is where the classes stand. Pure.
 */
import { MAT } from './meshKit.mjs';
import * as model from './landModels.mjs';
import * as prop from './monthProps.mjs';
import { SKY_SPRITES } from './skySprites.mjs';

/** Which part of the land each place belongs to (campPlan.mjs#CAMP_REALMS). */
export const PLACE_REALM = Object.freeze({ bronze: 'bronze', silver: 'silver', gold: 'gold', crystal: 'crystal', portal: 'crystal', moonstep: 'sky', comet: 'sky', crown: 'sky', aurora: 'sky', palace: 'sky' });
export const PLACE_IDS = Object.freeze(Object.keys(PLACE_REALM));
/** A wider eye than at the campfire: the whole of a tower fits between the hanging board and the dock. */
export const PLACE_EYE = Object.freeze({ eye: Object.freeze([0, 4.7, 23]), forward: Object.freeze([0, -0.03, -1]), fov: 58 });
const F = 450 / Math.tan((PLACE_EYE.fov * Math.PI) / 360); const DIP = Math.atan(-PLACE_EYE.forward[1]);
/** Where a spot of the place is on the 1600 × 900 picture, and how big one unit of the land is there. */
export function placeSpot(x, y, z) {
    const dy = y - PLACE_EYE.eye[1]; const away = PLACE_EYE.eye[2] - z; const depth = away * Math.cos(DIP) - dy * Math.sin(DIP);
    return { x: 800 + (x / depth) * F, y: 450 - ((dy * Math.cos(DIP) + away * Math.sin(DIP)) / depth) * F, size: F / depth };
}
/** The Portal's ring: where its heart is in the land, and how wide. The swirl turns there, live. */
export const PLACE_RING = Object.freeze({ x: 0, y: 8.05, z: -14.4, r: 4.35 });

const GEMS = ['#a06be8', '#8a55dc', '#c08bff', '#6fc8f0', '#e29bf2', '#6f8df0'];
const LIGHTS = ['#ffd257', '#ff8f6a', '#8fe0ff', '#c6a2ff', '#a4ec9a'];
const gems = (m, on, rand, spots, big = 1) => spots.forEach(([x, z]) => { for (let i = 0; i < 7; i += 1) { const a = rand() * 6.28; const q = rand() * 1.9; on(x + Math.sin(a) * q, z + Math.cos(a) * q, () => model.crystal(m, (0.28 + rand() * 0.45) * big, (1.5 + rand() * 3.8) * big, GEMS[Math.floor(rand() * 6)], { rz: (rand() - 0.5) * 0.7, rx: (rand() - 0.5) * 0.5 })); } });
/** Steps of light from the edge of the ground up to what floats beyond it. */
const steps = (m, [x0, y0, z0], [x1, y1, z1], n) => { for (let i = 0; i < n; i += 1) { const k = i / (n - 1); m.at({ x: x0 + (x1 - x0) * k + Math.sin(k * 3.1) * 1.3, y: y0 + (y1 - y0) * k, z: z0 + (z1 - z0) * k }, () => model.stairStep(m, { w: 3, i })); } };
const float = (m, name, at) => m.at(at, () => SKY_SPRITES[name].model(m));

const DRESS = {
    bronze(m, { on, plant }) {
        on(9.4, -21, () => model.windmill(m, { name: 'mill' }), { ry: -0.25, s: 1.35 });
        on(-14.6, -14, () => model.cottage(m), { ry: 0.55, s: 1.25 }); on(-3.4, -31, () => model.cottage(m, { roof: '#c8693a' }), { ry: 0.2, s: 1.15 }); on(23, -20, () => model.cottage(m, { roof: '#7a5a96', shutters: '#3f7fb0' }), { ry: -0.6, s: 1.2 });
        on(11.6, -6.2, () => model.cart(m), { ry: -0.5, s: 1.25 }); on(15.4, -7.6, () => model.hayBale(m), { ry: 1, s: 1 }); on(-9.4, -7.4, () => model.barrel(m), { s: 1.25 }); on(-8, -7.9, () => model.barrel(m), { s: 1.1 });
        model.fence(m, [[-27, -8], [-23, -7.2], [-19, -7], [-15.4, -7.6]].map(([x, z]) => [x, on.y(x, z), z])); model.fence(m, [[10, -12.6], [13.6, -12], [17.4, -12.2], [21, -13]].map(([x, z]) => [x, on.y(x, z), z]));
        on(-10.8, 2.2, () => model.lampPost(m), { s: 1.3, ry: 0.4 }); plant({ leafy: 0.8, far: 26 });
    },
    silver(m, { on, plant, peak }) {
        [[-26, -64, 26, 42, 3], [20, -78, 32, 52, 8], [46, -64, 27, 40, 5], [-56, -56, 24, 32, 9]].forEach(([x, z, r, h, s]) => peak(m, x, z, r, h, s, '#8a93a8'));
        on(1, -33, () => model.fortress(m), { s: 1.36, ry: -0.12, y: 4.4 });
        [[-10.6, 0.6, 0.4], [10.8, 0.4, 2.8]].forEach(([x, z, ry]) => on(x, z, () => model.lampPost(m), { s: 1.35, ry })); on(-12.4, -5.6, () => prop.sled(m), { s: 1.3, ry: 0.5 }); plant({ leafy: 0.05, far: 34 });
    },
    gold(m, { on, plant }) {
        on(2, -48, () => model.citadel(m), { s: 1.24, ry: -0.12, y: 2.4 });
        [[-13.8, -7, '#d8433b', 0.72, 3], [13.8, -7, '#2f74bd', -0.72, 5], [-15.8, -16, '#8a55c4', 0.6, 7], [16.4, -16.4, '#3a9a63', -0.6, 9]].forEach(([x, z, cloth, ry, seed]) => on(x, z, () => model.stall(m, { cloth, seed }), { ry, s: 1.45 }));
        on(0, -15, () => model.fountain(m), { s: 1.05 });
        const poles = [[-12, -3.8], [-6.6, -10.8], [6.6, -10.8], [12, -3.8]].map(([x, z]) => [x, on.y(x, z), z]); prop.bunting(m, poles, LIGHTS, { h: 5.8, lights: true });
        on(-9.2, -3.4, () => model.barrel(m), { s: 1.2 }); plant({ leafy: 0.86, far: 18 });
    },
    crystal(m, { on, look, plant, rand, peak }) {
        [[-34, -58, 22, 26, 4], [36, -66, 26, 30, 6]].forEach(([x, z, r, h, s]) => peak(m, x, z, r, h, s, '#8b84ae'));
        m.at({ x: 3, y: 11.4, z: -40, ry: -0.08, s: 0.95 }, () => model.portalIsle(m, { grass: look.isle, ring: { x: 0, y: 5.6, z: 0.6, r: 3.1 } }));
        steps(m, [0, 0.9, -8], [3, 11, -31], 17);
        gems(m, on, rand, [[-11.6, -6], [12, -6], [-15.4, -14], [16, -14], [-7, -17], [8.6, -19], [-22, -10], [23, -12]], 1.35); plant({ leafy: 0.2, far: 14 });
    },
    portal(m, { on, look, plant, rand }) {
        const { x, y, z, r } = PLACE_RING; const s = r / 3.1;
        m.at({ x, y: y - 5.6 * s, z: z - 0.6 * s, s }, () => model.portalIsle(m, { grass: look.isle, ring: { x: 0, y: 5.6, z: 0.6, r: 3.1 } }));
        for (let i = 0; i < 5; i += 1) m.at({ y: 1.75 - i * 0.34, z: -8 + i * 1.12 }, () => m.box(4.4 + i * 0.5, 0.36, 1.2, i % 2 ? '#e6dcff' : '#d3ecff', MAT.STONE));
        gems(m, on, rand, [[-13, -7], [13.4, -7], [-17.4, -13], [18, -13], [-20.4, -3], [21, -4]], 1.45); plant({ leafy: 0.2, far: 14 });
    },
    moonstep(m, { on, rand }) {
        float(m, 'sky-moon', { x: 0.4, y: 7.6, z: -17, ry: -0.16, s: 1.42 }); steps(m, [-3, 0.2, -7], [-1.2, 1.5, -14], 6);
        float(m, 'sky-far', { x: -19, y: 4, z: -34, s: 1.3 }); float(m, 'sky-east', { x: 23, y: 1, z: -40, s: 1.1 }); gems(m, on, rand, [[-11.6, -6], [11.8, -6.4]]);
    },
    comet(m, { on, rand }) {
        float(m, 'sky-comet', { x: 0, y: 1.6, z: -25, s: 1.5 }); steps(m, [0, 0.2, -8], [0, 2.2, -14], 6);
        float(m, 'sky-low', { x: 22, y: 6, z: -42, s: 1.4 }); float(m, 'sky-far', { x: -23, y: 7, z: -44, s: 1.5 }); gems(m, on, rand, [[-12, -5.4], [12.2, -5]]);
    },
    crown(m, { on, rand }) {
        float(m, 'sky-shrine', { x: 0, y: 0.2, z: -23, s: 1.4 }); float(m, 'sky-crown', { x: 0, y: 7.4, z: -23, s: 0.98 }); steps(m, [0, 0.1, -8], [0, 0.6, -13.4], 5);
        float(m, 'sky-far', { x: -25, y: 8, z: -46, s: 1.5 }); float(m, 'sky-north', { x: 25, y: 5, z: -46, s: 1.2 }); gems(m, on, rand, [[-12.4, -5], [12.6, -5.2]]);
    },
    aurora(m, { on, rand }) {
        float(m, 'sky-bridge', { x: 0, y: 1.2, z: -24, s: 1.42 }); steps(m, [0, 0.2, -8], [0, 4.6, -40], 14);
        float(m, 'sky-garden', { x: 0, y: 3.8, z: -56, s: 1.1 }); gems(m, on, rand, [[-12.2, -4.8], [12.4, -5]]);
    },
    palace(m, { on, rand }) {
        float(m, 'sky-palace', { x: 0, y: -0.6, z: -43, s: 1.22 }); steps(m, [0, 0.1, -8], [0, 1, -33], 14);
        gems(m, on, rand, [[-12.4, -4.6], [12.6, -4.8]]);
    }
};
/** Dresses the ground for a place; `peak` and `on` come from campPlan.mjs. */
export const dressPlace = (id, m, more) => { DRESS[id]?.(m, more); if (PLACE_REALM[id] !== 'sky' && more.season === 'december') more.on(-12.2, -2.2, () => prop.festiveFir(m, 6.2)); };
