// tools/quiet-dragon-art/poses.mjs — how the dragon lies, wakes and thanks the class (plain numbers).
// World: x right, y up, z towards the class; the picture is ten units wide.
import { PART, MAX } from './dragonShader.mjs';

const v = {
    sub: (a, b) => a.map((x, i) => x - b[i]), add: (a, b) => a.map((x, i) => x + b[i]), mul: (a, k) => a.map((x) => x * k),
    dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len: (a) => Math.hypot(...a), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }
};
export const vec = v;

/** A smooth spine through [x, y, z, radius] knots, with the ridge direction and scale rows for each point. */
function spine(knots, ridge, n) {
    const at = (t) => {
        const s = t * (knots.length - 1); const i = Math.min(knots.length - 2, Math.floor(s)); const f = s - i;
        const g = (k) => knots[Math.max(0, Math.min(knots.length - 1, k))];
        const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
        return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3));
    };
    // Even spacing in body radii, so the chain stays round where it bends.
    const fine = Array.from({ length: 400 }, (_, i) => at(i / 399)); const cum = [0];
    for (let i = 1; i < fine.length; i++) cum.push(cum[i - 1] + v.len(v.sub(fine[i].slice(0, 3), fine[i - 1].slice(0, 3))) / Math.max(0.12, (fine[i][3] + fine[i - 1][3]) / 2));
    const total = cum[cum.length - 1]; const pts = []; const ups = [];
    for (let k = 0; k < n; k++) {
        const want = (k / (n - 1)) * total; let i = cum.findIndex((c) => c >= want - 1e-9); if (i < 0) i = fine.length - 1;
        const j = Math.max(1, i); const f = (want - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
        pts.push(fine[j - 1].map((x, m) => x + (fine[j][m] - x) * f)); const r = ridge(k / (n - 1)); ups.push([...v.norm(r), want]);
    }
    return { pts, ups };
}

function buildSpikes({ pts, ups }, { from, to, count, size, tipAt, neckAt }) {
    const A = []; const B = []; const S = [];
    for (let k = 0; k < count; k++) {
        const s = from + (to - from) * (k / (count - 1)); const i = Math.min(pts.length - 2, Math.floor(s)); const f = s - i;
        const p = pts[i].map((x, m) => x + (pts[i + 1][m] - x) * f); const t = v.norm(v.sub(pts[i + 1].slice(0, 3), pts[i].slice(0, 3)));
        let u = ups[i].slice(0, 3); u = v.norm(v.sub(u, v.mul(t, v.dot(u, t)))); const q = Math.sin(Math.PI * (0.16 + 0.78 * (k / (count - 1)))) * size * (0.55 + 0.45 * Math.min(1, p[3] * 1.4));
        const base = v.add(p.slice(0, 3), v.mul(u, p[3] * 0.93)); const tip = v.add(base, v.add(v.mul(u, q), v.mul(t, q * 0.62)));
        A.push([...base, 0.17 * (q / 0.5) + 0.03]); B.push([...tip, 0.012]); S.push([...v.cross(t, u), s < neckAt ? PART.neck : s > tipAt ? PART.tip : PART.body]);
    }
    return { A, B, S };
}

/** A paw: toes fan out from the wrist along `dir`, each with a curved claw. */
function paw(at, dir, { r = 0.2, toes = 4, spread = 0.9, claws, limbs }) {
    const d = v.norm(dir); const side = v.norm(v.cross([0, 1, 0], d));
    for (let i = 0; i < toes; i++) {
        const a = ((i / (toes - 1)) - 0.5) * spread; const f = v.norm(v.add(v.mul(d, Math.cos(a)), v.mul(side, Math.sin(a))));
        const k = v.add(at, v.add(v.mul(f, r * 1.5), [0, r * 0.12, 0])); const e = v.add(at, v.add(v.mul(f, r * 2.35), [0, -r * 0.35, 0]));
        limbs.push([[...at, r * 0.62], [...k, r * 0.52]], [[...k, r * 0.52], [...e, r * 0.44]]);
        claws.push([[...v.add(e, v.mul(f, r * 0.2)), r * 0.3], [...v.add(e, v.add(v.mul(f, r * 1.25), [0, -r * 0.42, 0])), 0.012]]);
    }
}

const rotY = (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rotX = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const rotZ = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const mm = (a, b) => a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));
/** yaw (turn left −/right +), pitch (nose down +), roll: head-to-world, columns for GLSL. */
export function headMatrix(yaw, pitch, roll) { const m = mm(mm(rotY(yaw), rotX(pitch)), rotZ(roll)); return [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]; }

const MOON = { exp: 0.40, keyDir: [0.5, 0.85, 0.3], keyCol: [1.25, 1.4, 1.85], rimDir: [-0.75, 0.35, -0.55], rimCol: [0.25, 1.3, 1.5], fillDir: [-0.65, 0.25, 0.75], fillCol: [0.12, 0.26, 0.42], sky: [0.09, 0.1, 0.3], ground: [0.55, 0.27, 0.07] };
const EMBER = { exp: 0.5, keyDir: [-0.35, 0.55, 0.75], keyCol: [2.0, 1.05, 0.6], rimDir: [0.7, 0.35, -0.6], rimCol: [2.6, 0.6, 0.2], fillDir: [0.6, 0.6, 0.3], fillCol: [0.22, 0.28, 0.62], sky: [0.14, 0.08, 0.24], ground: [0.95, 0.32, 0.08] };
const GOLDEN = { exp: 0.5, keyDir: [0.35, 0.8, 0.5], keyCol: [1.9, 1.65, 1.35], rimDir: [-0.7, 0.4, -0.55], rimCol: [1.8, 1.3, 0.55], fillDir: [-0.5, 0.1, 0.85], fillCol: [0.42, 0.32, 0.24], sky: [0.14, 0.14, 0.32], ground: [1.0, 0.52, 0.14] };

// The tail lies the same way in every pose, so only the front of the dragon changes when it wakes.
const HAUNCH = [[1.85, 0.98, -0.2, 1.02], [2.72, 0.72, 0.2, 0.76], [3.28, 0.4, 0.95, 0.53], [3.05, 0.14, 1.75, 0.4], [2.2, -0.02, 2.25, 0.32], [1.1, -0.08, 2.45, 0.25], [0.05, -0.08, 2.5, 0.19], [-0.85, 0.0, 2.62, 0.13], [-1.45, 0.14, 2.78, 0.075]];
const RIDGE = (t) => (t < 0.5 ? [0, 1, -0.42] : [0.15, 1, -0.25]);

function hindLeg(limbs, claws) {
    limbs.push([[2.0, 0.85, 0.4, 0.74], [1.45, 0.48, 1.05, 0.47]], [[1.45, 0.42, 1.05, 0.39], [1.75, 0.12, 1.4, 0.25]]);
    paw([1.55, 0.08, 1.55], [-0.75, 0, 0.7], { r: 0.23, limbs, claws });
}

function sleeping() {
    const limbs = []; const claws = [];
    const sp = spine([[-2.3, 0.6, 1.0, 0.42], [-1.75, 0.82, 0.72, 0.5], [-1.05, 1.02, 0.25, 0.68], [-0.2, 1.1, -0.15, 0.95], [0.8, 1.1, -0.35, 1.12], ...HAUNCH], RIDGE, 38);
    limbs.push([[-0.75, 0.75, 0.6, 0.46], [-0.5, 0.36, 1.2, 0.34]], [[-0.5, 0.36, 1.2, 0.32], [-1.3, 0.14, 1.68, 0.23]]);
    paw([-1.45, 0.14, 1.82], [-0.82, 0, 0.55], { r: 0.25, limbs, claws });
    hindLeg(limbs, claws);
    return {
        name: 'sleep', spine: sp, limbs, claws, spikes: { from: 3, to: 31, count: 19, size: 0.5 }, tipAt: 30, neckAt: 0,
        wing: [[-0.35, 1.75, 0.35], [0.25, 2.25, 0.3], [-0.6, 2.1, 0.85], [3.2, 2.05, 0.4], [3.3, 1.25, 1.1], [2.7, 0.7, 1.55], [1.75, 0.52, 1.68], [0.75, 0.6, 1.58], [0.0, 0.85, 1.15]],
        far: [[0.0, 1.8, -0.8], [0.4, 2.3, -1.0], [0.0, 2.6, -1.1], [3.1, 2.5, -1.3], [3.3, 1.9, -1.4], [2.9, 1.4, -1.5], [2.0, 1.1, -1.5], [1.0, 1.1, -1.4], [0.4, 1.3, -1.2]], sag: 0.1,
        head: { pos: [-2.72, 0.72, 1.45], rot: headMatrix(-0.5, 0.1, 0.07), s: 1.1, jaw: 0, lid: 0, brow: 0, glow: 0, gaze: [0, 0, 0] }, light: MOON
    };
}

/** Up on its front legs, wings thrown wide, roaring at the class (never scary: a story-book roar). */
function awake() {
    const limbs = []; const claws = [];
    const sp = spine([[-1.95, 3.35, 1.05, 0.42], [-1.75, 2.85, 0.72, 0.47], [-1.35, 2.2, 0.55, 0.6], [-0.65, 1.62, 0.35, 0.86], [0.55, 1.3, 0.0, 1.1], ...HAUNCH], RIDGE, 38);
    limbs.push([[-0.95, 1.45, 0.85, 0.48], [-1.15, 0.72, 1.15, 0.34]], [[-1.15, 0.72, 1.15, 0.32], [-1.35, 0.14, 1.6, 0.24]]); paw([-1.4, 0.14, 1.72], [-0.45, 0, 0.9], { r: 0.26, limbs, claws });
    limbs.push([[-1.2, 1.4, 0.1, 0.44], [-2.0, 0.85, 0.35, 0.32]], [[-2.0, 0.85, 0.35, 0.3], [-2.35, 0.14, 0.75, 0.23]]); paw([-2.4, 0.14, 0.85], [-0.6, 0, 0.8], { r: 0.25, limbs, claws });
    hindLeg(limbs, claws);
    return {
        name: 'awake', spine: sp, limbs, claws, spikes: { from: 2, to: 31, count: 20, size: 0.55 }, tipAt: 30, neckAt: 8,
        wing: [[-0.1, 2.15, 0.35], [0.9, 3.0, 0.2], [1.15, 4.25, 0.35], [4.35, 4.75, -0.2], [4.55, 3.55, 0.15], [4.0, 2.5, 0.4], [3.05, 1.95, 0.55], [2.0, 1.75, 0.6], [0.8, 1.75, 0.55]],
        far: [[-0.7, 2.2, -0.35], [-1.7, 3.1, -0.6], [-1.75, 4.3, -0.7], [-4.45, 4.55, -1.0], [-4.6, 3.35, -0.9], [-4.1, 2.35, -0.8], [-3.3, 1.75, -0.75], [-2.4, 1.55, -0.7], [-1.2, 1.55, -0.5]], sag: 0.16,
        head: { pos: [-2.2, 3.5, 1.35], rot: headMatrix(-0.32, 0.02, -0.06), s: 1.14, jaw: 0.55, lid: 0.95, brow: -0.9, glow: 1, gaze: [0.05, 0.02, 0.1] }, light: EMBER
    };
}

/** Awake and pleased: neck in a soft curve, eyes half closed in a smile, wings resting. */
function pleased() {
    const limbs = []; const claws = [];
    const sp = spine([[-2.1, 2.15, 1.1, 0.42], [-1.75, 1.8, 0.65, 0.48], [-1.3, 1.5, 0.35, 0.62], [-0.45, 1.25, 0.1, 0.9], [0.65, 1.15, -0.2, 1.12], ...HAUNCH], RIDGE, 38);
    limbs.push([[-0.85, 1.0, 0.75, 0.46], [-0.7, 0.45, 1.25, 0.34]], [[-0.7, 0.45, 1.25, 0.32], [-1.4, 0.14, 1.75, 0.23]]); paw([-1.52, 0.14, 1.9], [-0.7, 0, 0.7], { r: 0.25, limbs, claws });
    limbs.push([[-1.1, 1.0, 0.2, 0.42], [-1.85, 0.5, 0.7, 0.3]], [[-1.85, 0.5, 0.7, 0.29], [-2.45, 0.14, 1.25, 0.22]]); paw([-2.55, 0.14, 1.35], [-0.65, 0, 0.75], { r: 0.24, limbs, claws });
    hindLeg(limbs, claws);
    return {
        name: 'pleased', spine: sp, limbs, claws, spikes: { from: 2, to: 31, count: 20, size: 0.52 }, tipAt: 30, neckAt: 8,
        wing: [[-0.25, 1.9, 0.4], [0.45, 2.55, 0.3], [-0.1, 2.95, 0.8], [3.6, 3.1, 0.2], [3.75, 2.15, 0.9], [3.05, 1.4, 1.35], [2.05, 1.05, 1.5], [1.0, 0.95, 1.45], [0.05, 1.05, 1.15]],
        far: [[-0.2, 1.9, -0.7], [0.1, 2.7, -1.0], [-0.3, 3.3, -1.1], [2.9, 3.75, -1.5], [3.4, 2.9, -1.5], [2.9, 2.1, -1.5], [2.0, 1.6, -1.5], [1.0, 1.4, -1.4], [0.3, 1.4, -1.2]], sag: 0.12,
        head: { pos: [-2.4, 2.32, 1.5], rot: headMatrix(-0.3, 0.12, 0.12), s: 1.12, jaw: 0, lid: 0.9, brow: 0.9, smile: 1, pupil: 1, glow: 0.12, gaze: [0.05, -0.05, 0.1] }, light: GOLDEN
    };
}
export const POSES = { sleep: sleeping(), awake: awake(), pleased: pleased() };
export const LIGHTS = { MOON, EMBER, GOLDEN };
// The hoard's smooth height (see pileH in dragonShader.mjs), so each treasure sits a little sunk in the gold.
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gold = (x, z) => { const a = Math.abs(x - 0.1); return -0.07 - 0.012 * a * a - 1.9 * ss(4.2, 6.6, a) - 0.055 * z * z - 0.16 * Math.max(z - 2.2, 0); };
export const SPOTS = [[0, 0, 0], [-3.3, 2.7, 0.4], [4.55, 1.35, 0], [-0.7, 3.05, 0], [-1.95, 3.2, 0], [3.45, 2.5, -0.3], [1.95, 3.2, 0], [-4.45, 0.35, 0], [0.55, 3.4, 0]].map(([x, z, turn], i) => [x, i ? gold(x, z) - 0.06 : 0, z, turn]);

export function uniformsFor(pose) {
    const { pts, ups } = pose.spine; const sk = buildSpikes(pose.spine, { ...pose.spikes, tipAt: pose.tipAt, neckAt: pose.neckAt });
    if (pts.length > MAX.spine || sk.A.length > MAX.spikes || pose.limbs.length > MAX.limbs || pose.claws.length > MAX.claws) throw new Error(`${pose.name}: too many pieces (${pose.limbs.length} limbs, ${pose.claws.length} claws)`);
    const L = pose.light; const h = pose.head; const n = v.norm;
    return {
        i: { uSpineN: pts.length, uSpikeN: sk.A.length, uLimbN: pose.limbs.length, uClawN: pose.claws.length },
        f: { uTipAt: pose.tipAt, uNeckAt: pose.neckAt, uSag: pose.sag, uHeadS: h.s, uJaw: h.jaw, uLid: h.lid, uBrow: h.brow, uGlow: h.glow, uSmile: h.smile || 0, uPupil: h.pupil || 0, uSeed: 4, uExp: L.exp },
        v4: { uSpine: pts.flat(), uUp: ups.flat(), uSpikeA: sk.A.flat(), uSpikeB: sk.B.flat(), uSpikeS: sk.S.flat(), uLimbA: pose.limbs.flatMap((l) => l[0]), uLimbB: pose.limbs.flatMap((l) => l[1]), uClawA: pose.claws.flatMap((l) => l[0]), uClawB: pose.claws.flatMap((l) => l[1]), uSpot: SPOTS.flat() },
        v3: { uWing: pose.wing.flat(), uFar: pose.far.flat(), uHeadPos: h.pos, uGaze: h.gaze, uTan: pts.flatMap((_, i) => n(v.sub(pts[Math.min(i + 1, pts.length - 1)].slice(0, 3), pts[Math.max(i - 1, 0)].slice(0, 3)))), uKeyDir: n(L.keyDir), uKeyCol: L.keyCol, uRimDir: n(L.rimDir), uRimCol: L.rimCol, uSky: L.sky, uGround: L.ground, uFillDir: n(L.fillDir), uFillCol: L.fillCol },
        m3: { uHeadRot: h.rot }
    };
}
