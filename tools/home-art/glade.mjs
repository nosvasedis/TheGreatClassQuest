/**
 * The meadow in front of the Home village, where the page's cards lie, and the treetops along the
 * page's lower edge. The glade is painted through the valley's own window slid downwards
 * (valley.mjs#VIEWS), so the lane and the stream simply run on from the village picture. Pure.
 */
import { MAT, Mesh, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import { smooth } from '../../features/questWorld/land/landform.mjs';
import { modelMesh } from '../../features/questWorld/land/landPlan.mjs';
import * as model from '../../features/questWorld/land/landModels.mjs';
import * as prop from '../../features/questWorld/land/monthProps.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';
import { curve, groundOf, lampsAlong, plantLand, planOf, rawHeight, streamAt } from './valley.mjs';

/** This land begins so much nearer to us than the valley's. */
const NEARER = 55;
const here = (points) => points.map(([x, z, ...rest]) => [x, z - NEARER, ...rest]);
const lane = curve(here([[-30, 40], [-24, 56], [-30, 74], [-29, 86], [-20, 96], [-16, 108], [-19, 126]]));
const stream = curve(here([[22, 42, 2.9], [30, 56, 3.6], [44, 74, 4.4], [43, 90, 4.4], [28, 102, 4], [21, 114, 4], [24, 128, 4]]));
// Never as low as the water, or the meadow would have puddles.
const height = (x, z) => Math.max(0.9, rawHeight(x, z + NEARER));
/** Half of what the window shows at this depth. */
const reach = (z) => 9 + (85 - z) * 0.62;

let shared = null;
export function gladePlan(month) {
    const { field, maps, ground } = shared ??= groundOf({ height, lane, wetAt: streamAt(stream), houses: [], squares: [] });
    const look = { ...lookOf(month) }; if (look.snow > 0.8) look.snow = 1;
    const m = new Mesh(120000); const solid = [];
    const stand = (x, z, r, draw, extra = {}) => { solid.push({ x, z: z - NEARER, r }); m.at({ x, y: field.heightAt(x, z - NEARER) - 0.1, z: z - NEARER, ...extra }, draw); };
    model.fence(m, [[-36, 72], [-35.5, 78], [-35, 84], [-31, 91]].map(([x, z]) => [x, field.heightAt(x, z - NEARER), z - NEARER]));
    if (look.snow > 0.8) { stand(22, 73, 1.4, () => prop.snowman(m, '#3f7fc8'), { ry: -0.3, s: 1.1 }); stand(-14, 71, 1.4, () => prop.sled(m), { ry: 0.6, s: 1.1 }); }
    else { stand(24, 74, 1.6, () => model.hayBale(m), { ry: 0.5, s: 1.2 }); stand(-14, 71, 1, () => prop.mushrooms(m), { s: 1.4 }); }
    if (look.key === 'october') [[17, 73, 1.2], [19, 74.4, 0.8], [-18, 74, 1]].forEach(([x, z, r]) => stand(x, z, 1.2, () => prop.pumpkin(m, r, { lit: true })));
    lampsAlong(m, field, lane, solid);
    // The middle stays an open meadow for the cards; the woods close in on both sides.
    const hides = (x, z) => Math.abs(x) < reach(z) * 0.74;
    const beds = plantLand({ look, field, solid, squares: [], hides, sides: (x, z = 0) => 1.5 * smooth(reach(z) * 0.7, reach(z) * 0.86, Math.abs(x)) });
    return planOf({ look, field, maps, ground, m, beds });
}

/** A bank with the nearest trees on it, low in the middle and tall at both ends. Nothing but air behind them. */
export function footPlan(month) {
    const look = { ...lookOf(month) }; const white = look.snow > 0.8; if (white) look.snow = 1;
    const rand = seeded(19); const beds = new Map(); const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const put = (name, x, y, z, s, hex) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, y, z, s, rand() * 6.283, ...rgb(hex)); };
    const bare = (look.bare || 0) > 0.3; const any = (list) => list[Math.floor(rand() * list.length) % list.length];
    const top = (x) => 172.6 + 1.6 * Math.pow(Math.abs(x) / 30, 1.6) + Math.sin(x * 0.33) * 0.35;
    const m = new Mesh(60000);
    // The bank itself: soft overlapping mounds.
    for (let x = -36; x <= 36; x += 2) m.at({ x, y: top(x) - 9, z: -1, sx: 9, sy: 9, sz: 6 }, () => m.ball(16, 32, () => 1, white ? '#f3f7ff' : shade(look.grass[0], 0.96), white ? MAT.PLAIN : MAT.LEAF));
    for (let x = -31; x <= 31; x += 1.25) {
        const k = Math.pow(Math.abs(x) / 30, 1.5); const at = x + (rand() - 0.5) * 0.9; const z = -3.4 + rand() * 6; const y = top(at) - 0.35 - Math.abs(z + 1) * 0.12;
        const roll = rand();
        if (k > 0.2 && roll < 0.35 + k * 0.6) {
            const s = 0.62 + k * 0.62 + rand() * 0.22;
            if (rand() < 0.62) put(rand() < 0.5 ? 'fir0' : 'fir1', at, y, z, s, shade(any(look.fir), 0.9 + rand() * 0.2));
            else if (bare) put('bare', at, y, z, s, white ? '#d0c8cf' : '#c89c7c');
            else put(`leafy${Math.floor(rand() * 3)}`, at, y, z, s, shade(any(look.leafy), 0.9 + rand() * 0.2));
        } else put('bush', at, y, z, 0.6 + rand() * 0.6, any(look.bush));
    }
    for (let i = 0; i < 1500; i += 1) { const x = (rand() - 0.5) * 64; const z = -2 + rand() * 5; put('tuft', x, top(x) - 0.1 - Math.abs(z + 1) * 0.2, z, 0.3 + rand() * 0.3, shade(any(look.grass), 0.92 + rand() * 0.2)); }
    for (let i = 0; i < Math.min(260, look.flowerCount * 2); i += 1) { const x = (rand() - 0.5) * 60; const z = rand() * 3; put('flower', x, top(x) - 0.1 - z * 0.2, z, 0.5 + rand() * 0.35, any(look.flowers)); }
    const stand = (x, draw, extra = {}) => m.at({ x, y: top(x) - 0.25, z: 1.6, ...extra }, draw);
    [-17, -6.5, 6.5, 17].forEach((x) => stand(x, () => model.lampPost(m), { s: 0.82, ry: x < 0 ? 0 : Math.PI }));
    ({
        december: () => { stand(-10.5, () => prop.snowman(m), { s: 0.95, ry: 0.3 }); stand(11, () => prop.festiveFir(m, 5)); stand(8.8, () => prop.presents(m), { s: 0.8 }); },
        january: () => { stand(-10.5, () => prop.snowman(m, '#3f7fc8'), { s: 0.95, ry: 0.3 }); stand(10.5, () => prop.snowman(m), { s: 0.8, ry: -0.3 }); },
        february: () => { stand(-10.5, () => prop.snowman(m, '#d8343f'), { s: 0.9, ry: 0.3 }); },
        october: () => { [[-11, 0.95], [-9.4, 0.6], [10.4, 1.1], [12.2, 0.7]].forEach(([x, r]) => stand(x, () => prop.pumpkin(m, r, { lit: true }))); },
        november: () => { stand(-10.5, () => prop.leafPile(m, 6), { s: 1.1 }); stand(10.5, () => prop.mushrooms(m), { s: 1.3 }); },
        april: () => { [[-11, '#ff8fb4', '#ffe27a'], [-9.6, '#8fd0ff', '#ffffff'], [10.6, '#b9a0ff', '#ffd2e4']].forEach(([x, a, b]) => stand(x, () => prop.egg(m, a, b, 0.75))); },
        summer: () => { stand(-10.5, () => prop.tent(m), { s: 0.8, ry: 0.3 }); }
    }[look.key] || (() => { stand(-10.5, () => prop.mushrooms(m), { s: 1.3 }); stand(10.5, () => model.hayBale(m), { s: 0.95, ry: 0.5 }); }))();
    return { look, meshes: [m], plants: [...beds].map(([name, list]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(list) })), lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at), anchors: [] };
}
