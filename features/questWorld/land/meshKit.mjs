/**
 * A tiny modelling kit: boxes, roofs, towers, rocks and leaves as plain
 * triangles in typed arrays, ready for the GPU. Pure (no WebGL).
 *
 * A vertex is 28 bytes: position (3 floats), normal (4 signed bytes),
 * colour (3 bytes) + material (1 byte), uv (2 floats).
 */

/** What a surface is made of; the shader draws its pattern (landShaders.js). */
export const MAT = Object.freeze({
    PLAIN: 0, GROUND: 1, STONE: 2, TILES: 3, WOOD: 4, LEAF: 5, WATER: 6, CRYSTAL: 7,
    WINDOW: 8, GLOW: 9, PLASTER: 10, CLOTH: 11, WHEAT: 12, FALLS: 13, METAL: 14, ROCK: 15, LAMP: 16
});
export const VERTEX_BYTES = 28;

const cache = new Map();
export function rgb(hex) {
    let value = cache.get(hex);
    if (!value) {
        const n = parseInt(hex.slice(1), 16);
        value = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        cache.set(hex, value);
    }
    return value;
}
/** A repeatable random stream. */
export function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
export const shade = (hex, k) => {
    const c = rgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
    return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

export class Mesh {
    constructor(capacity = 4096) {
        this.count = 0;
        this.reserve(capacity);
        this.stack = [];
        this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; // columns x, y, z, then offset
        this.anchors = [];
    }

    reserve(capacity) {
        const buffer = new ArrayBuffer(capacity * VERTEX_BYTES);
        if (this.buffer) new Uint8Array(buffer).set(new Uint8Array(this.buffer, 0, this.count * VERTEX_BYTES));
        this.buffer = buffer;
        this.capacity = capacity;
        this.f = new Float32Array(buffer);
        this.i8 = new Int8Array(buffer);
        this.u8 = new Uint8Array(buffer);
    }

    /** Runs `draw` with everything moved, turned (radians about y, then x, z) and scaled. */
    at({ x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, sx = s, sy = s, sz = s }, draw) {
        const cy = Math.cos(ry); const syy = Math.sin(ry);
        const cx = Math.cos(rx); const sxx = Math.sin(rx);
        const cz = Math.cos(rz); const szz = Math.sin(rz);
        // R = Ry · Rx · Rz
        const r = [
            cy * cz + syy * sxx * szz, cx * szz, -syy * cz + cy * sxx * szz,
            -cy * szz + syy * sxx * cz, cx * cz, syy * szz + cy * sxx * cz,
            syy * cx, -sxx, cy * cx
        ];
        const l = [r[0] * sx, r[1] * sx, r[2] * sx, r[3] * sy, r[4] * sy, r[5] * sy, r[6] * sz, r[7] * sz, r[8] * sz, x, y, z];
        const p = this.m;
        const o = new Array(12);
        for (let c = 0; c < 4; c += 1) {
            for (let k = 0; k < 3; k += 1) {
                o[c * 3 + k] = p[k] * l[c * 3] + p[3 + k] * l[c * 3 + 1] + p[6 + k] * l[c * 3 + 2] + (c === 3 ? p[9 + k] : 0);
            }
        }
        this.stack.push(p);
        this.m = o;
        draw(this);
        this.m = this.stack.pop();
        return this;
    }

    point(x, y, z) {
        const { m } = this;
        return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
    }

    turn(n) {
        const { m } = this;
        const v = [m[0] * n[0] + m[3] * n[1] + m[6] * n[2], m[1] * n[0] + m[4] * n[1] + m[7] * n[2], m[2] * n[0] + m[5] * n[1] + m[8] * n[2]];
        const l = Math.hypot(v[0], v[1], v[2]) || 1;
        return [v[0] / l, v[1] / l, v[2] / l];
    }

    /** Remembers a named spot (a chimney top, a windmill hub, a flag pole). */
    anchor(name, x, y, z) { this.anchors.push({ name, at: this.point(x, y, z) }); }

    vertex(p, n, colour, mat, uv) {
        if (this.count >= this.capacity) this.reserve(this.capacity * 2);
        const i = this.count * VERTEX_BYTES;
        const j = i >> 2;
        const { f, i8, u8 } = this;
        f[j] = p[0]; f[j + 1] = p[1]; f[j + 2] = p[2];
        i8[i + 12] = n[0] * 127; i8[i + 13] = n[1] * 127; i8[i + 14] = n[2] * 127;
        u8[i + 16] = colour[0]; u8[i + 17] = colour[1]; u8[i + 18] = colour[2]; u8[i + 19] = mat;
        f[j + 5] = uv ? uv[0] : 0; f[j + 6] = uv ? uv[1] : 0;
        this.count += 1;
    }

    /** A flat triangle or quad (corners anticlockwise from outside). */
    face(points, hex, mat = 0, uvs = null) {
        const colour = Array.isArray(hex) ? hex : rgb(hex);
        const w = points.map((p) => this.point(p[0], p[1], p[2]));
        const [a, b, c] = w;
        const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
        const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
        const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const l = Math.hypot(n[0], n[1], n[2]) || 1;
        n[0] /= l; n[1] /= l; n[2] /= l;
        (points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]).forEach((k) => this.vertex(w[k], n, colour, mat, uvs?.[k]));
        return this;
    }

    /** The same, with a normal for every corner (rounded shapes). */
    smoothFace(points, normals, hex, mat = 0, uvs = null) {
        const colour = Array.isArray(hex) ? hex : rgb(hex);
        const w = points.map((p) => this.point(p[0], p[1], p[2]));
        const ns = normals.map((n) => this.turn(n));
        (points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]).forEach((k) => this.vertex(w[k], ns[k], colour, mat, uvs?.[k]));
        return this;
    }

    /** A box standing on its middle: width x, height y, depth z. */
    box(w, h, d, hex, mat = 0, { taper = 1, bottom = false } = {}) {
        const a = w / 2; const b = d / 2; const c = a * taper; const e = b * taper;
        const P = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-c, h, e], [c, h, e], [c, h, -e], [-c, h, -e]];
        const side = (i, j, k, l, len) => this.face([P[i], P[j], P[k], P[l]], hex, mat, [[0, 0], [len, 0], [len, h], [0, h]]);
        side(0, 1, 5, 4, w); side(1, 2, 6, 5, d); side(2, 3, 7, 6, w); side(3, 0, 4, 7, d);
        this.face([P[4], P[5], P[6], P[7]], hex, mat, [[0, 0], [w, 0], [w, d], [0, d]]);
        if (bottom) this.face([P[3], P[2], P[1], P[0]], hex, mat);
        return this;
    }

    /** A round body turned from a profile of [radius, height] rings. */
    lathe(profile, sides, hex, mat = 0, { flat = false, phase = 0, colours = null, cap = false } = {}) {
        for (let s = 0; s < sides; s += 1) {
            const a0 = phase + (s / sides) * Math.PI * 2;
            const a1 = phase + ((s + 1) / sides) * Math.PI * 2;
            const am = (a0 + a1) / 2;
            for (let i = 0; i < profile.length - 1; i += 1) {
                const [r0, y0] = profile[i];
                const [r1, y1] = profile[i + 1];
                const run = Math.hypot(r0 - r1, y1 - y0) || 1;
                const slope = (r0 - r1) / run;
                const out = (y1 - y0) / run;
                const n = (angle) => [Math.sin(angle) * out, slope, Math.cos(angle) * out];
                const p = (r, angle, y) => [Math.sin(angle) * r, y, Math.cos(angle) * r];
                const colour = colours ? colours[i % colours.length] : hex;
                const wide = Math.max(r0, r1);
                const uv = [[a0 * wide, y0], [a1 * wide, y0], [a1 * wide, y1], [a0 * wide, y1]];
                const pts = [p(r0, a0, y0), p(r0, a1, y0), p(r1, a1, y1), p(r1, a0, y1)];
                const ns = flat ? [n(am), n(am), n(am), n(am)] : [n(a0), n(a1), n(a1), n(a0)];
                if (r1 < 1e-3) this.smoothFace(pts.slice(0, 3), [ns[0], ns[1], n(am)], colour, mat, uv);
                else if (r0 < 1e-3) this.smoothFace([pts[0], pts[2], pts[3]], [n(am), ns[2], ns[3]], colour, mat, uv);
                else this.smoothFace(pts, ns, colour, mat, uv);
            }
        }
        if (cap) {
            const [r, y] = profile[profile.length - 1];
            for (let s = 0; s < sides; s += 1) {
                const a0 = phase + (s / sides) * Math.PI * 2;
                const a1 = phase + ((s + 1) / sides) * Math.PI * 2;
                this.face([[0, y, 0], [Math.sin(a0) * r, y, Math.cos(a0) * r], [Math.sin(a1) * r, y, Math.cos(a1) * r]], hex, mat);
            }
        }
        return this;
    }

    /** A gabled roof along x: two thick slopes, left open at the gable ends. */
    gable(w, h, d, over, thick, hex, mat = MAT.TILES, edge = hex) {
        const a = w / 2 + over; const b = d / 2 + over;
        const drop = (over * h) / (d / 2);
        const slope = Math.hypot(b, h + drop);
        [1, -1].forEach((k) => {
            const P = [[-a, -drop, b * k], [a, -drop, b * k], [a, h, 0], [-a, h, 0]];
            const T = P.map(([x, y, z], i) => [x, y + thick, i < 2 ? z + thick * 0.35 * k : 0]);
            const wind = (list) => (k > 0 ? list : [...list].reverse());
            this.face(wind([T[0], T[1], T[2], T[3]]), hex, mat, wind([[0, 0], [a * 2, 0], [a * 2, slope], [0, slope]]));
            this.face(wind([P[3], P[2], P[1], P[0]]), edge, MAT.WOOD);
            this.face(wind([P[0], P[1], T[1], T[0]]), edge, MAT.WOOD);
            this.face(wind([P[1], P[2], T[2], T[1]]), edge, MAT.WOOD);
            this.face(wind([P[3], P[0], T[0], T[3]]), edge, MAT.WOOD);
        });
        return this;
    }

    /** A rounded, lumpy ball (rocks, bushes): `shape(dir)` gives the radius. */
    ball(rings, sides, shape, hex, mat = 0, { flat = false } = {}) {
        const P = [];
        for (let i = 0; i <= rings; i += 1) {
            const lat = (i / rings) * Math.PI;
            for (let s = 0; s <= sides; s += 1) {
                const lon = (s / sides) * Math.PI * 2;
                const dir = [Math.sin(lat) * Math.sin(lon), Math.cos(lat), Math.sin(lat) * Math.cos(lon)];
                const r = shape(dir);
                P.push([dir[0] * r, dir[1] * r, dir[2] * r]);
            }
        }
        const id = (i, s) => i * (sides + 1) + s;
        for (let i = 0; i < rings; i += 1) {
            for (let s = 0; s < sides; s += 1) {
                const q = [id(i + 1, s), id(i + 1, s + 1), id(i, s + 1), id(i, s)];
                const pick = i === 0 ? [q[0], q[1], q[2]] : i === rings - 1 ? [q[0], q[2], q[3]] : q;
                const pts = pick.map((k) => P[k]);
                if (flat) this.face(pts, hex, mat);
                else this.smoothFace(pts, pts.map((p) => (p[0] || p[1] || p[2] ? p : [0, 1, 0])), hex, mat);
            }
        }
        return this;
    }

    /** A bar from a to b with a square section. */
    beam(a, b, thick, hex, mat = MAT.WOOD) {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const l = Math.hypot(d[0], d[1], d[2]) || 1;
        const f = d.map((v) => v / l);
        const helper = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        let r = [f[1] * helper[2] - f[2] * helper[1], f[2] * helper[0] - f[0] * helper[2], f[0] * helper[1] - f[1] * helper[0]];
        const rl = Math.hypot(r[0], r[1], r[2]) || 1;
        r = r.map((v) => (v / rl) * thick * 0.5);
        const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
        const corner = (p, i, j) => [p[0] + r[0] * i + u[0] * j, p[1] + r[1] * i + u[1] * j, p[2] + r[2] * i + u[2] * j];
        const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
        for (let k = 0; k < 4; k += 1) {
            const [i, j] = ring[k];
            const [p, q] = ring[(k + 1) % 4];
            this.face([corner(a, i, j), corner(a, p, q), corner(b, p, q), corner(b, i, j)], hex, mat, [[0, 0], [0, thick], [l, thick], [l, 0]]);
        }
        this.face(ring.map(([i, j]) => corner(b, i, j)), hex, mat);
        this.face([...ring].reverse().map(([i, j]) => corner(a, i, j)), hex, mat);
        return this;
    }

    data() { return new Uint8Array(this.buffer, 0, this.count * VERTEX_BYTES); }
}
