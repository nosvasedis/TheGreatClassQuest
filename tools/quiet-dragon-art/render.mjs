// tools/quiet-dragon-art/render.mjs — paints every picture of the Quiet Dragon and writes the place of
// each one to ui/quietDragonLayers.mjs. Run: node tools/quiet-dragon-art/render.mjs [name …]
// (no name = everything; needs a graphics card). Output: assets/quiet-dragon/*.webp
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openStudio } from './gpu.mjs';
import { DRAGON_FRAG, PART } from './dragonShader.mjs';
import { CAVE_FRAG } from './caveShader.mjs';
import { POSES, LIGHTS, uniformsFor } from './poses.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const OUT = `${root}assets/quiet-dragon/`;
const PLACES = `${root}ui/quietDragonLayers.mjs`;
const FRAME = { w: 1600, h: 1280, halfW: 5, target: [0, 1.75, 0], cam: [0, 5.15, 16] };
const WIDE = 1.6; // the hoard and its treasures spill past the dragon's frame on both sides
const { pile, body, tip, neck, legs, wing, farWing, head, treasure } = PART;

const dragon = (pose, show, { hold = 0, light, face = {}, scene = 0, piece = 0, quality = 0.86, wide = 1, outW = FRAME.w * wide } = {}) => ({ kind: 'dragon', wide, pose, show, hold, light, face, scene, piece, quality, outW });
const cave = (mode, light, opts = {}) => ({ kind: 'cave', mode, light, w: 1600, h: 900, outW: 1600, quality: 0.8, ...opts });

export const PICTURES = {
    // asleep
    'pile-moon': dragon('sleep', pile, { wide: WIDE, quality: 0.72, outW: 1900 }),
    'pile-gold': dragon('sleep', pile, { light: { ...LIGHTS.GOLDEN, exp: 0.52 }, wide: WIDE, quality: 0.72, outW: 1900 }),
    'sleep-far-wing': dragon('sleep', farWing),
    'sleep-body': dragon('sleep', body | legs, { hold: pile }),
    'sleep-tail': dragon('sleep', tip, { hold: pile }),
    'sleep-wing': dragon('sleep', wing, { hold: body | legs }),
    'sleep-head': dragon('sleep', head, { hold: pile }),
    'sleep-peek': dragon('sleep', head, { hold: pile, face: { lid: 0.52, glow: 0.35, gaze: [0.05, 0.02, 0.1] } }),
    // awake
    'awake-far-wing': dragon('awake', farWing),
    'awake-body': dragon('awake', body | tip | neck | legs, { hold: pile }),
    'awake-wing': dragon('awake', wing, { hold: body | neck }),
    'awake-head': dragon('awake', head),
    'awake-stern': dragon('awake', head, { face: { jaw: 0, glow: 0.5, lid: 0.8 } }),
    // pleased
    'pleased-far-wing': dragon('pleased', farWing),
    'pleased-body': dragon('pleased', body | tip | neck | legs, { hold: pile }),
    'pleased-wing': dragon('pleased', wing, { hold: body | neck }),
    'pleased-head': dragon('pleased', head),
    'pleased-blink': dragon('pleased', head, { face: { lid: 0, smile: 0 } }),
    // the eight treasures, each half sunk in the gold
    ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`treasure-${i + 1}`, dragon('sleep', treasure, { hold: pile, scene: 1, wide: WIDE, piece: i + 1, light: { ...LIGHTS.GOLDEN, exp: 0.56 } })])),
    // the lair under three lights, the rocks in front, the way in
    'cave-moon': cave(0, { uMoon: 1, uGold: 0, uEmber: 0, uExp: 1.1 }),
    'cave-gold': cave(0, { uMoon: 0.75, uGold: 1, uEmber: 0, uExp: 1.05 }),
    'cave-ember': cave(0, { uMoon: 0.35, uGold: 0, uEmber: 1, uExp: 1.1 }, { outW: 1200 }),
    'cave-front': cave(1, { uMoon: 1, uGold: 0, uEmber: 0, uExp: 0.62 }, { crop: false }),
    'arch-a': cave(2, { uMoon: 1, uGold: 0, uEmber: 0, uSeed: 1, uExp: 0.8 }, { h: 1000, outW: 1360 }),
    'arch-b': cave(2, { uMoon: 1, uGold: 0, uEmber: 0, uSeed: 3.4, uExp: 0.8 }, { h: 1000, outW: 1360 })
};

/** Where a point of the sculpture lands in the dragon's frame, in percent. */
function project([x, y, z]) {
    const [, cy, cz] = FRAME.cam; const ty = FRAME.target[1]; const D = Math.hypot(cy - ty, cz); const fy = (ty - cy) / D; const fz = -cz / D;
    const dy = y - cy; const dz = z - cz; const k = D / (dy * fy + dz * fz) / FRAME.halfW; const up = dy * -fz + dz * fy;
    return [50 + 50 * x * k, 50 - (50 * up * k * FRAME.w) / FRAME.h].map((v) => +v.toFixed(2));
}
const anchorsOf = ({ wing: near, far, head: h, spine, tipAt }) => {
    const R = h.rot; const onHead = (p) => [0, 1, 2].map((i) => h.pos[i] + h.s * (R[i] * p[0] + R[i + 3] * p[1] + R[i + 6] * p[2]));
    return { shoulder: project(near[0]), farShoulder: project(far[0]), neck: project(onHead([0, -0.05, -0.55])), nose: project(onHead([0, 0.13, 1.45])), mouth: project(onHead([0, -0.25, 1.1])), tail: project(spine.pts[tipAt]) };
};

async function paint(studio, name, p, aa, out) {
    let r;
    if (p.kind === 'dragon') {
        const pose = POSES[p.pose]; const u = uniformsFor({ ...pose, light: p.light || pose.light, head: { ...pose.head, ...p.face } });
        Object.assign(u.i, { uShow: p.show, uHold: p.hold, uScene: p.scene, uTreasure: p.piece }); u.f.uHalfW = FRAME.halfW * p.wide; Object.assign(u.v3, { uCam: FRAME.cam, uTarget: FRAME.target });
        r = await studio.draw({ program: 'dragon', w: FRAME.w * p.wide, h: FRAME.h, aa, u, quality: p.quality, outW: p.outW });
    } else r = await studio.draw({ program: 'cave', w: p.w, h: p.h, aa, u: { i: { uMode: p.mode }, f: { uSeed: 1, ...p.light } }, crop: false, quality: p.quality, outW: p.outW });
    writeFileSync(`${out}${name}.webp`, r.data);
    return p.kind === 'dragon' ? [0.5 + (r.x - 0.5) * p.wide, r.y, r.w * p.wide, r.h].map((x) => +(x * 100).toFixed(3)) : null;
}

const args = process.argv.slice(2); const draft = args.includes('--draft'); const names = args.filter((a) => !a.startsWith('--')); const wanted = names.length ? names : Object.keys(PICTURES);
const out = OUT; mkdirSync(out, { recursive: true });
const studio = await openStudio();
const places = {};
try {
    if (wanted.some((n) => PICTURES[n].kind === 'dragon')) await studio.compile('dragon', DRAGON_FRAG);
    if (wanted.some((n) => PICTURES[n].kind === 'cave')) await studio.compile('cave', CAVE_FRAG);
    for (const name of wanted) { const t = Date.now(); places[name] = await paint(studio, name, PICTURES[name], draft ? 1 : PICTURES[name].kind === 'cave' ? 2 : 3, out); console.log(name, `${((Date.now() - t) / 1000).toFixed(1)}s`, `${(readFileSync(`${out}${name}.webp`).length / 1024).toFixed(0)} KB`); }
} finally { await studio.close(); }

// Keep the places of pictures that were not painted this time.
let old = {}; try { old = JSON.parse(readFileSync(PLACES, 'utf8').match(/PLACES = (\{[\s\S]*?\});/)[1]); } catch { /* first run */ }
for (const [k, x] of Object.entries(places)) if (x) old[k] = x;
if (Object.values(places).some(Boolean)) {
const lines = Object.keys(PICTURES).filter((k) => old[k]).map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(old[k]).replaceAll(',', ', ')}`).join(',\n');
writeFileSync(PLACES, `// ui/quietDragonLayers.mjs — written by tools/quiet-dragon-art/render.mjs; do not edit by hand.\n// Where each picture sits in the dragon's frame (${FRAME.w}×${FRAME.h}): left, top, width, height in percent.\nexport const FRAME_RATIO = '${FRAME.w} / ${FRAME.h}';\nexport const PLACES = {\n${lines}\n};\n// Joints and nostrils of each pose, in percent of the same frame.\nexport const ANCHORS = ${JSON.stringify(Object.fromEntries(Object.entries(POSES).map(([k, x]) => [k, anchorsOf(x)])), null, 4)};\n`);
}
