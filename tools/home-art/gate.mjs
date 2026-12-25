/**
 * The storybook's castle gate (sign-in screen) with its two oak doors, and the three homes on the
 * plan page. Modelled with the same kit and lit by the same sun as the Home valley, so the gate can
 * stand in front of it. Painted offline by render.mjs into assets/storybook. Pure.
 */
import { MAT, Mesh, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import { modelMesh } from '../../features/questWorld/land/landPlan.mjs';
import * as model from '../../features/questWorld/land/landModels.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';
import { frosted } from './valley.mjs';
const STONE = '#ecd9b4', PALE = '#f8ecd2', GILT = '#f2bd4a', OAK = '#a9713f';
const SHAPE = { hw: 15.6, hs: 30, sy: 0.42, top: 41.5, half: 36, y0: -1, y1: 54, tx: 26.6, th: 36 };
const viewOf = (half, y0, y1, width, far = 260) => { const h = y1 - y0; const mid = (y0 + y1) / 2; return { eye: [0, mid, far], forward: [0, 0, -1], fov: (Math.atan(h / 2 / far) * 360) / Math.PI, width, height: Math.round((width * h) / (half * 2)), sprite: true, shadow: 4096, sun: { centre: [0, mid, 0], w: half * 2.6, h: h * 1.5 } }; };
export const GATE_VIEW = viewOf(SHAPE.half, SHAPE.y0, SHAPE.y1, 1200);
function ring(m, { r0, r1, z0, z1, from = 0, to = 180, sy = 1, steps = 48, hex, mat = MAT.STONE, every = 0 }) {
  const at = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r * sy, z];
  for (let i = 0; i < steps; i += 1) { const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180, b = ((from + ((to - from) * (i + 1)) / steps) * Math.PI) / 180;
    const tone = every ? shade(hex, Math.floor(i / every) % 2 ? 1 : 0.88) : hex, u = i * 0.6, mid = (r0 + r1) / 2, lip = z1 - Math.min(0.25, (z1 - z0) * 0.28);
    m.face([at(r0, a, lip), at(mid, a, z1), at(mid, b, z1), at(r0, b, lip)], tone, mat, [[u, 0], [u, 1], [u + 0.6, 1], [u + 0.6, 0]]);
    m.face([at(mid, a, z1), at(r1, a, lip), at(r1, b, lip), at(mid, b, z1)], tone, mat, [[u, 1], [u, 2], [u + 0.6, 2], [u + 0.6, 1]]);
    m.face([at(r1, a, lip), at(r1, a, z0), at(r1, b, z0), at(r1, b, lip)], shade(tone, 0.94), mat, [[u, 0], [u, 1], [u + 0.6, 1], [u + 0.6, 0]]);
    m.face([at(r0, a, z0), at(r0, a, lip), at(r0, b, lip), at(r0, b, z0)], shade(tone, 0.8), mat, [[u, 0], [u, 1], [u + 0.6, 1], [u + 0.6, 0]]); } }
const lantern = (m, s = 1) => m.at({ s }, () => { const iron = '#7a5a3a';
  m.beam([0, 3.1, -1.8], [0, 3.3, 0], 0.2, iron, MAT.METAL); m.beam([0, 2.1, -1.8], [0, 3.2, -0.2], 0.14, iron, MAT.METAL); m.beam([0, 2.5, 0], [0, 3.3, 0], 0.12, iron, MAT.METAL);
  m.lathe([[0.42, 0], [0.62, 0.12], [0.62, 0.3]], 6, GILT, MAT.METAL, { flat: true }); m.at({ y: 0.3 }, () => m.lathe([[0.5, 0], [0.62, 1.5]], 6, '#ffce73', MAT.LAMP, { flat: true }));
  m.at({ y: 1.8 }, () => m.lathe([[0.84, 0], [0.42, 0.45], [0.12, 0.8], [0, 0.95]], 6, GILT, MAT.METAL, { flat: true })); m.anchor('lamp', 0, 1, 1.4); });
export function gatePlan(snow) {
  const S = SHAPE; const look = { ...lookOf(snow ? 'january' : 'may'), snow: snow ? 1 : 0 }; const m = new Mesh(160000);
  const roof = snow ? frosted('#5576ad') : '#5576ad'; const { hw, hs, sy, top, tx, th } = S; const wx = tx - 2; const F = 3;
  // the wall over and beside the arch
  const N = 40; for (let i = 0; i < N; i += 1) { const a = Math.PI - (i / N) * Math.PI, b = Math.PI - ((i + 1) / N) * Math.PI; const p = [Math.cos(a) * hw, hs + Math.sin(a) * hw * sy], q = [Math.cos(b) * hw, hs + Math.sin(b) * hw * sy];
    const P = [[p[0], p[1]], [q[0], q[1]], [q[0], top], [p[0], top]]; m.face(P.map(([x, y]) => [x, y, F]), STONE, MAT.STONE, P); }
  [-1, 1].forEach((k) => m.at({ x: k * (hw + (wx - hw) / 2), y: -4, z: 0 }, () => m.box(wx - hw, top + 4, F * 2, STONE, MAT.STONE)));
  // dressed jambs, arch stones and a gilt line
  for (let i = 0, y = -4; y < hs; i += 1, y += 2.6) [-1, 1].forEach((k) => m.at({ x: k * (hw + (i % 2 ? 1 : 1.35)), y, z: 0.4 }, () => m.box(i % 2 ? 2 : 2.7, 2.42, F * 2 + 0.3, shade(PALE, i % 3 ? 1 : 0.93), MAT.STONE)));
  m.at({ y: hs }, () => { ring(m, { r0: hw, r1: hw + 2.6, z0: -F, z1: F + 0.9, sy: sy + 0.045, steps: 51, hex: PALE, every: 3 }); ring(m, { r0: hw - 0.12, r1: hw + 0.35, z0: F - 1, z1: F + 1.1, sy: sy + 0.01, steps: 56, hex: GILT, mat: MAT.METAL }); });
  // keystone with a gilt star boss
  const ky = hs + hw * sy; m.at({ y: ky - 0.7, z: F + 0.4 }, () => { m.box(2.9, 4.1, 2.2, PALE, MAT.STONE, { taper: 1.32 }); m.at({ y: 2.2, z: 1.5 }, () => { for (let i = 0; i < 10; i += 1) { const a = Math.PI / 2 + (i / 10) * 6.2832, b = Math.PI / 2 + ((i + 1) / 10) * 6.2832; const r = (j) => (j % 2 ? 0.62 : 1.42); m.face([[0, 0, 0.62], [Math.cos(a) * r(i), Math.sin(a) * r(i), 0], [Math.cos(b) * r(i + 1), Math.sin(b) * r(i + 1), 0]], GILT, MAT.METAL); } }); });
  // string course, parapet and its battlements
  m.at({ y: top - 1 }, () => m.box(wx * 2, 0.6, F * 2 + 1.4, shade(PALE, 0.94), MAT.STONE)); m.at({ y: top - 0.45 }, () => m.box(wx * 2, 0.7, F * 2 + 2, PALE, MAT.STONE));
  for (let i = -9; i <= 9; i += 1) m.at({ x: (i * wx) / 9.6, y: top - 1.9, z: F + 0.3 }, () => m.box(0.9, 1, 1, PALE, MAT.STONE, { taper: 1.35 }));
  m.at({ y: top + 0.2 }, () => m.box(wx * 2, 1.5, F * 2 + 1.2, STONE, MAT.STONE)); const n = 9; for (let i = 0; i < n; i += 1) m.at({ x: ((i - (n - 1) / 2) * wx * 2) / (n + 0.2), y: top + 1.7, z: 0.8 }, () => { m.box((wx * 2) / n * 0.6, 1.9, F * 2 - 0.4, STONE, MAT.STONE); m.at({ y: 1.9 }, () => m.box((wx * 2) / n * 0.68, 0.45, F * 2 + 0.1, PALE, MAT.STONE)); });
  // round towers with tiled cones and pennants
  [-1, 1].forEach((k) => m.at({ x: k * tx, z: 1.6 }, () => { const r = 5.1;
    m.at({ y: -4 }, () => m.lathe([[r * 1.12, 0], [r * 1.1, 6], [r * 1.02, 7], [r, 7.2], [r * 0.95, th - 3], [r * 1.13, th], [r * 1.15, th + 4]], 40, STONE, MAT.STONE, { cap: true }));
    [2.9, th - 7.6].forEach((y) => m.at({ y }, () => m.lathe([[r * 0.97, 0], [r * 1.09, 0.16], [r * 1.09, 0.7], [r * 0.97, 0.86]], 40, PALE, MAT.STONE)));
    m.at({ y: th - 0.9 }, () => m.lathe([[r * 1.13, 0], [r * 1.2, 0.12], [r * 1.2, 0.5], [r * 1.13, 0.62]], 40, GILT, MAT.METAL));
    for (let i = 0; i < 9; i += 1) { const a = -1.4 + i * 0.35; m.at({ x: Math.sin(a) * r * 1.02, z: Math.cos(a) * r * 1.02, y: th - 5.6, ry: a }, () => m.box(0.75, 1.3, 1, PALE, MAT.STONE, { taper: 1.35 })); }
    m.at({ y: th }, () => { m.lathe([[r * 1.42, -0.5], [r * 1.3, 0.2], [r * 0.88, 3.4], [r * 0.5, 7.4], [r * 0.18, 11.6], [0, 13]], 40, roof, MAT.TILES); m.at({ y: 12.4 }, () => m.lathe([[0.14, 0], [0.55, 0.5], [0.16, 1], [0.1, 3.6], [0, 3.8]], 14, GILT, MAT.METAL)); });
    // window with a hood
    [th * 0.62].forEach((y) => m.at({ y, ry: k * -0.2 }, () => m.at({ z: r * 0.99 }, () => { const w = 1.05, h = 3.1; const pts = [[-w, 0], [w, 0]]; for (let i = 0; i <= 10; i += 1) { const a = (i / 10) * Math.PI; pts.push([Math.cos(a) * w, h + Math.sin(a) * w]); }
      for (let i = 1; i < pts.length - 1; i += 1) m.face([pts[0], pts[i], pts[i + 1]].map((p) => [...p, 0.12]), '#5f7fa0', MAT.WINDOW, [pts[0], pts[i], pts[i + 1]].map(([x, yy]) => [(x + w) / (2 * w), yy / (h + w)]));
      m.at({ y: h }, () => ring(m, { r0: w, r1: w + 0.55, z0: -0.5, z1: 0.42, steps: 16, hex: PALE, every: 2 })); [-1, 1].forEach((s) => m.at({ x: s * (w + 0.27), z: -0.1 }, () => m.box(0.54, h, 1, PALE, MAT.STONE))); m.at({ y: -0.5, z: 0.1 }, () => m.box(w * 2 + 1.7, 0.5, 1.3, PALE, MAT.STONE)); })));
  }));
  [-1, 1].forEach((k) => m.at({ x: k * (hw + (tx - 5 - hw) / 2 + 0.9), y: hs * 0.62, z: F + 1.9 }, () => lantern(m, 1.35)));
  // climbing leaves and roses
  const rand = seeded(12); const beds = new Map(); const put = (name, x, y, z, s, hex) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, y, z, s, rand() * 6.283, ...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)); };
  for (let i = 0; i < 420; i += 1) { const k = i % 5 < 2 ? -1 : 1; const climb = rand() ** 1.5 * (k > 0 ? 0.86 : 0.55) * top; const spread = (1 - climb / top) * 5.6 + 0.8; const x0 = hw + 3.4 + (k > 0 ? 1.4 : 2) + Math.sin(climb * 0.35) * 1.1; const x = k * (x0 + (rand() - 0.35) * spread); const onT = Math.abs(x) > tx - 5; const z = onT ? 1.6 + Math.sqrt(Math.max(0, 25 - (Math.abs(x) - tx) ** 2)) : F;
    put('bush', x, climb - 1.2, z, 0.45 + rand() * 0.5, shade(['#5f9a45', '#74ad4e', '#4c8740'][i % 3], 0.9 + rand() * 0.2)); if (!snow && i % 4 === 0) m.at({ x: x + rand() - 0.5, y: climb - 0.2 + rand() * 0.4, z: z + 0.95 }, () => m.ball(5, 8, () => 0.27, ['#ff8fa8', '#ffd1dc', '#f7647f'][(i / 4) % 3], MAT.PLAIN)); }
  return { look, meshes: [m], plants: [...beds].map(([name, l]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(l) })), lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at), anchors: [] };
}
/** The two oak leaves, closed; the page cuts them apart down the middle. */
export function doorPlan() { const { hw, hs, sy } = SHAPE; const m = new Mesh(60000); const w = hw + 0.2; const edge = (x) => hs + Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) * w * (sy + 0.01);
  const N = 7; [-1, 1].forEach((k) => { for (let i = 0; i < N; i += 1) { const x0 = 0.12 + (i / N) * (w - 0.12), x1 = 0.12 + ((i + 1) / N) * (w - 0.12) - 0.14; const hex = ['#a9713f', '#9c6637', '#b57c47', '#a06b3b'][(i * 3 + (k > 0 ? 1 : 0)) % 4]; const n = 5;
      for (let s = 0; s < n; s += 1) { const a = x0 + ((x1 - x0) * s) / n, b = x0 + ((x1 - x0) * (s + 1)) / n; const bev = (q) => (q === 0 || q === n ? -0.22 : 0); const P = [[a, -1], [b, -1], [b, edge(b)], [a, edge(a)]]; let pts = P.map(([x, y], j) => [k * x, y, bev(j === 0 || j === 3 ? s : s + 1)]); let uv = P.map(([x, y]) => [y, x]); if (k < 0) { pts = pts.reverse(); uv = uv.reverse(); } m.face(pts, hex, MAT.WOOD, uv); } }
    // gilt-bronze straps with curled ends, and studs
    [0.14, 0.5, 0.86].forEach((t) => { const y = hs * t; const L = w * 0.8; const st = 6; for (let s = 0; s < st; s += 1) { const a = w - (L * s) / st, b = w - (L * (s + 1)) / st; const h = (q) => 0.72 * (1 - 0.55 * (q / st)); const pts = [[a, y - h(s)], [a, y + h(s)], [b, y + h(s + 1)], [b, y - h(s + 1)]].map(([x, yy]) => [k * x, yy, 0.28]); m.face(k > 0 ? pts.reverse() : pts, '#c99a4a', MAT.METAL); }
      m.at({ x: k * (w - L - 0.7), y, z: 0.25 }, () => m.at({ rx: Math.PI / 2 }, () => m.lathe([[1.05, 0], [1, 0.25], [0.55, 0.38], [0.5, 0.2]], 18, '#c99a4a', MAT.METAL))); [0.12, 0.42, 0.72].forEach((s) => m.at({ x: k * (w - L * s), y, z: 0.3 }, () => m.ball(6, 10, () => 0.3, '#f2cf7a', MAT.METAL))); });
    m.at({ x: k * 1.75, y: hs * 0.33, z: 0.3 }, () => { m.ball(7, 12, () => 0.55, GILT, MAT.METAL); m.at({ y: -1.5, z: 0.35 }, () => ring(m, { r0: 1, r1: 1.42, z0: -0.1, z1: 0.3, from: 0, to: 360, steps: 30, hex: GILT, mat: MAT.METAL })); }); });
  return { look: { ...lookOf('may'), snow: 0 }, meshes: [m], plants: [], lamps: [], anchors: [] }; }
/** Three homes for three plans. */
export function housePlan(which, snow) { const look = { ...lookOf(snow ? 'january' : 'may'), snow: snow ? 1 : 0 }; const m = new Mesh(120000); const r = (h) => (snow ? frosted(h) : h);
  if (which === 'cottage') model.cottage(m, { roof: r('#b5552f'), shutters: '#3f7f86' });
  if (which === 'hall') { model.cottage(m, { w: 9.5, d: 6, tall: 3.4, roof: r('#4f6fa8'), shutters: '#b0563f', wing: true, chimney: -1 }); m.at({ x: -6.6, z: 0.6 }, () => model.tower(m, { r: 1.9, h: 11.5, spire: r('#4f6fa8'), spireH: 5.4, slits: 3, crown: false })); }
  if (which === 'castle') model.citadel(m);
  return { look, meshes: [m], plants: [], lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at), anchors: [] }; }
const HOUSE_VIEW = { cottage: [6.5, -0.5, 11], hall: [11.5, -0.5, 20], castle: [14.5, -1, 35] };
/** The homes are seen a little from above and from the left. */
export const houseView = (which) => { const [half, y0, y1] = HOUSE_VIEW[which]; const mid = (y0 + y1) / 2; const v = viewOf(half, y0, y1, 560); return { ...v, eye: [-52, mid + 58, 240], forward: [52, -58, -240].map((q) => q / 252.3), fov: (Math.atan((y1 - y0) / 2 / 252) * 360) / Math.PI }; };
