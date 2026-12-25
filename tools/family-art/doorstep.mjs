/**
 * The family's own cottage: the picture at the top of the Family Portal, for every month. It stands
 * in the same land as the Home village (tools/home-art/valley.mjs), so the school's castle looks
 * over the hill behind it and the lane leads there from the garden gate. Pure.
 */
import { Mesh, MAT, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import * as model from '../../features/questWorld/land/landModels.mjs';
import * as prop from '../../features/questWorld/land/monthProps.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';
import { curve, frosted, groundOf, HILL, plantLand, planOf, rawHeight } from '../home-art/valley.mjs';
import { smooth } from '../../features/questWorld/land/landform.mjs';

export const HOUSE = { x: -9, z: 44, ry: -0.02 };
const FAR = [[13, 8, -0.2, { roof: '#7a5a8c', shutters: '#3f6d8f' }], [-22, 6, 0.1, { roof: '#3f7f86', shutters: '#b0563f', w: 5.6 }], [47, 14, -0.4, { roof: '#b05a35', shutters: '#4f7c6a' }]];
const lane = curve([[2, 84], [0, 70], [-5.5, 60], [2, 52], [12, 44], [16, 32], [8, 22], [18, 14], [30, 9], [44, 2], [42, -9], [31, -8], [25, -15], [31, -21]]);
const path = [[-5.5, 60], [-7.4, 55], [-8.2, 49]];

let shared = null;
const ground = () => (shared ??= groundOf({ height: rawHeight, lane, wetAt: () => 60, houses: [[HOUSE.x, HOUSE.z], ...FAR.map(([x, z]) => [x, z])], squares: [{ x: HOUSE.x + 1.1, z: HOUSE.z + 6.6, rx: 2, rz: 3.6 }, { x: HILL.x - 1, z: HILL.z + 6, rx: 8, rz: 4 }] }));

/** A letterbox on its post: the family's letters come here. */
function letterbox(m) {
    m.box(0.22, 1.7, 0.22, '#9a6738', MAT.WOOD);
    m.at({ y: 1.6 }, () => { m.box(0.85, 0.62, 1.15, '#c8483a', MAT.WOOD); m.at({ y: 0.6, rx: 0 }, () => m.gable(0.85, 0.3, 1.15, 0.1, 0.07, '#a5342b', MAT.WOOD)); });
    m.at({ x: 0.48, y: 1.95, z: 0.2 }, () => { m.box(0.07, 0.6, 0.07, '#f2bd4a', MAT.METAL); m.at({ y: 0.5, z: -0.16 }, () => m.box(0.07, 0.26, 0.36, '#f2bd4a', MAT.METAL)); });
}

const DRESS = {
    september: ({ stand }) => { stand(-17.5, 53, (m) => model.hayBale(m), { ry: 0.5, s: 0.9 }); },
    october: ({ stand }) => { [[-4.6, 50, 0.7], [-11.6, 51, 0.85], [-12.9, 52, 0.55]].forEach(([x, z, r]) => stand(x, z, (m) => prop.pumpkin(m, r, { lit: true }))); },
    november: ({ stand }) => { stand(-14.5, 53, (m) => prop.leafPile(m, 6), { s: 0.9 }); },
    december: ({ stand }) => { stand(-1.5, 47, (m) => prop.festiveFir(m, 6.4)); stand(-0.2, 50, (m) => prop.presents(m), { s: 0.7 }); stand(-14.4, 53.5, (m) => prop.snowman(m), { ry: 0.3, s: 0.95 }); },
    january: ({ stand }) => { stand(-14.4, 53.5, (m) => prop.snowman(m, '#3f7fc8'), { ry: 0.3, s: 1 }); stand(-2, 50.5, (m) => prop.sled(m), { ry: 0.5 }); },
    february: ({ stand }) => { stand(-14.4, 53.5, (m) => prop.snowman(m, '#d8343f'), { ry: 0.3, s: 0.85 }); },
    april: ({ stand }) => { [['#ff8fb4', '#ffe27a', -13], ['#8fd0ff', '#ffffff', -11.8], ['#b9a0ff', '#ffd2e4', -4.4]].forEach(([a, b, x], i) => stand(x, 52 - (i % 2), (m) => prop.egg(m, a, b, 0.6))); },
    summer: ({ stand }) => { stand(-1.8, 49, (m) => prop.parasol(m, '#22a3b8', '#fff4dc'), { s: 0.8 }); },
    june: ({ stand }) => { stand(-1.8, 49, (m) => prop.parasol(m, '#ff7a6b', '#fff4dc'), { s: 0.8 }); }
};

export function doorstepPlan(month) {
    const { field, maps, squares, ground: land } = ground();
    const look = { ...lookOf(month) }; if (look.snow > 0.8) look.snow = 1;
    const white = look.snow > 0.8; const roof = (hex) => (white ? frosted(hex) : hex);
    const m = new Mesh(200000); const solid = [];
    const stand = (x, z, draw, extra = {}, r = 1) => { solid.push({ x, z, r }); m.at({ x, y: field.heightAt(x, z) - 0.1, z, ...extra }, () => draw(m)); };
    stand(HOUSE.x, HOUSE.z, () => model.cottage(m, { roof: roof('#b5533a'), shutters: '#3f7f86', chimney: 1, w: 6.8, wing: true, name: 'home' }), { ry: HOUSE.ry }, 6.4);
    FAR.forEach(([x, z, ry, o]) => stand(x, z, () => model.cottage(m, { ...o, roof: roof(o.roof) }), { ry }, 6));
    m.at({ x: HILL.x, y: field.heightAt(HILL.x, HILL.z) - 0.4, z: HILL.z, s: 0.6, ry: -0.2 }, () => model.citadel(m)); solid.push({ x: HILL.x, z: HILL.z, r: 13 });
    // The garden: a low fence with a gap for the gate, the letterbox and a lamp beside it.
    const up = (x, z) => [x, field.heightAt(x, z), z];
    model.fence(m, [[-21, 50], [-19.5, 55], [-15, 57.4], [-9, 57.6]].map(([x, z]) => up(x, z)));
    model.fence(m, [[-3.4, 56.2], [0.4, 53], [3, 48.4]].map(([x, z]) => up(x, z)));
    stand(-3.1, 57.6, letterbox, { ry: 0.25 });
    stand(-9.2, 58.6, () => model.lampPost(m), { s: 0.82 });
    stand(20, 36, () => model.lampPost(m), { s: 0.85, ry: Math.PI });
    (DRESS[look.key] || (() => {}))({ stand });
    const hides = (x, z) => (z > HOUSE.z - 1 && Math.abs(x - HOUSE.x) < 12) || (z > 8 && x > -2 && x < 26) || (Math.abs(x - HILL.x) < 15 && z > HILL.z && z < 6) || z > 62;
    const beds = plantLand({ look, field, solid, squares, hides, sides: (x) => smooth(24, 44, Math.abs(x - 2)) * 0.8 });
    // Flowers along the fence and up the garden path.
    const rand = seeded(77); const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const put = (name, x, z, s, hex) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, field.heightAt(x, z), z, s, rand() * 6.28, ...rgb(hex)); };
    for (let i = 0; i < Math.min(240, look.flowerCount); i += 1) { const x = -19 + rand() * 21; const z = 49 + rand() * 9; if (Math.abs(x + 7.4) > 1.7) put('flower', x, z, 0.5 + rand() * 0.4, look.flowers[Math.floor(rand() * look.flowers.length)]); }
    for (let i = 0; i < 22; i += 1) { const x = -20 + rand() * 6; put('bush', x + (rand() < 0.4 ? 18.5 : 0), 47 + rand() * 4, 0.5 + rand() * 0.4, shade(look.bush[i % look.bush.length], 1)); }
    return planOf({ look, field, maps, ground: land, m, beds });
}

export const VIEWS = {
    phone: { eye: [-13, 15, 122], forward: [0.16, -0.012, -1], fov: 21, width: 1170, height: 900 },
    // Only the top is kept: below it the page's book covers the picture.
    wide: { eye: [-2, 13, 108], forward: [0.36, -0.075, -1], fov: 32, width: 2732, height: 820, keep: 640 }
};
