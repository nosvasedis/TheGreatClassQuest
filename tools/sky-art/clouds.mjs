/**
 * The cloud family, as recipes: every cloud is a heap of round heads (x, y, z, radius, in cloud
 * heights) that tools/sky-art/render.mjs turns into a real volume. No DOM and no graphics here.
 * How many each family has is written to features/skyCloudFiles.mjs by the renderer.
 */
function dice(seed) {
    let a = seed >>> 0;
    const roll = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return (lo = 0, hi = 1) => lo + (hi - lo) * roll();
}

/**
 * One round heap, `a` wide to each side and `h` high: a full heart, a ring of heads over its shoulders
 * and lower heads in front, so it reads as a rounded pile and never as a cone.
 */
function heap(r, x, h, a, puffs, { heads = 7, front = 4 } = {}) {
    const core = Math.min(h * 0.46, a * 0.72);
    puffs.push([x + r(-0.06, 0.06) * a, h - core * 1.12, -0.04, core]);
    puffs.push([x - a * 0.42, h * 0.32, -0.02, Math.min(h * 0.34, a * 0.5)], [x + a * 0.42, h * 0.32, -0.02, Math.min(h * 0.34, a * 0.5)]);
    for (let i = 0; i < heads; i += 1) {
        const t = Math.PI * ((i + 0.5 + r(-0.28, 0.28)) / heads);
        const size = h * r(0.17, 0.3) * (0.75 + 0.35 * Math.sin(t));
        puffs.push([x + Math.cos(t) * a * r(0.68, 0.84), Math.max(size * 0.6, h * 0.24 + Math.sin(t) * h * r(0.5, 0.62) - size * 0.2), r(-0.1, 0.12), size]);
    }
    for (let i = 0; i < front; i += 1) puffs.push([x + a * (((i + r(0.2, 0.8)) / front) * 1.5 - 0.75), h * r(0.2, 0.5), r(0.12, 0.24), h * r(0.16, 0.26)]);
}

/** Small heads along the foot, so a cloud ends in soft rolls and not in a wedge. */
function foot(r, x0, x1, puffs, size = 0.15) {
    for (let x = x0; x <= x1; x += size * r(0.95, 1.4)) puffs.push([x, size * 0.7, r(-0.1, 0.16), size * r(0.8, 1.15)]);
}

/** Moves and scales the heads so the whole cloud, noise included, stands free of the picture's edges. */
function fit(puffs, { side = 0.13, top = 0.13 } = {}) {
    const k = (1 - top) / Math.max(...puffs.map(([, y, , s]) => y + s));
    const all = puffs.map(([x, y, z, s]) => [x * k, y * k, z * k, s * k]);
    const x0 = Math.min(...all.map(([x, , , s]) => x - s)) - side;
    const w = Math.max(...all.map(([x, , , s]) => x + s)) + side - x0;
    return { w, p: all.map(([x, y, z, s]) => [x - x0, y, z, s]) };
}

const FAMILIES = {
    /** Small fair-weather puffs. */
    puff: [4, (r) => {
        const p = []; const lean = r() > 0.5 ? 1 : -1;
        heap(r, 0, r(0.74, 0.86), r(0.56, 0.68), p, { heads: 6, front: 3 });
        heap(r, lean * r(0.5, 0.62), r(0.4, 0.54), 0.36, p, { heads: 4, front: 2 });
        if (r() > 0.4) heap(r, -lean * r(0.52, 0.6), r(0.3, 0.42), 0.28, p, { heads: 3, front: 1 });
        return fit(p);
    }],
    /** Broad, friendly heaps with two to four domes. */
    cumulus: [5, (r, i) => {
        const p = []; const n = [3, 4, 2, 3, 4][i]; const tall = [1, 2, 0, 2, 1][i];
        for (let k = 0; k < n; k += 1) heap(r, k * 0.52 + r(-0.06, 0.06), k === tall ? 0.87 : Math.abs(k - tall) === 1 ? r(0.52, 0.7) : r(0.34, 0.46), k === tall ? r(0.52, 0.62) : r(0.36, 0.48), p, { heads: 6 });
        foot(r, -0.3, (n - 1) * 0.52 + 0.3, p);
        return fit(p);
    }],
    /** Two clouds grown together, one clearly taller. */
    twin: [3, (r, i) => {
        const p = []; const left = i % 2 === 0; const gap = r(1.05, 1.25);
        heap(r, 0, left ? 0.87 : 0.58, left ? 0.6 : 0.5, p, { heads: 8, front: 5 }); heap(r, gap, left ? 0.56 : 0.87, left ? 0.5 : 0.6, p, { heads: 8, front: 5 });
        heap(r, gap / 2, r(0.32, 0.42), 0.34, p, { heads: 4, front: 2 });
        foot(r, -0.42, gap + 0.42, p, 0.13);
        return fit(p);
    }],
    /** Long, low rolling banks. */
    long: [4, (r, i) => {
        const p = []; const n = 6 + (i % 2);
        for (let k = 0; k < n; k += 1) { const end = k === 0 || k === n - 1; heap(r, k * 0.55 + r(-0.1, 0.1), end ? r(0.3, 0.42) : r(0.5, 0.88), end ? 0.4 : r(0.4, 0.58), p, { heads: 5, front: 3 }); }
        foot(r, -0.45, (n - 1) * 0.55 + 0.45, p, 0.13);
        return { ...fit(p), soft: 0.5 };
    }],
    /** Towers that climb, with a cauliflower head. */
    tower: [3, (r, i) => {
        const p = []; const lean = [0.1, -0.12, 0.04][i];
        for (let k = 0; k < 5; k += 1) { const y = 0.2 + k * 0.145; const s = 0.21 + (k === 4 ? 0.02 : 0); p.push([lean * k * 0.5 + r(-0.05, 0.05), y, -0.02, s]); for (const side of [-1, 1]) p.push([lean * k * 0.5 + side * r(0.15, 0.24), y + r(-0.05, 0.05), r(-0.04, 0.16), r(0.1, 0.17)]); }
        for (let k = 0; k < 7; k += 1) { const t = Math.PI * (k + 0.5) / 7; p.push([lean * 2 + Math.cos(t) * 0.24, 0.72 + Math.sin(t) * 0.17, r(-0.04, 0.14), r(0.08, 0.125)]); }
        heap(r, -0.4, r(0.4, 0.56), 0.27, p, { heads: 5, front: 3 }); heap(r, 0.4, r(0.32, 0.5), 0.27, p, { heads: 5, front: 3 }); heap(r, i === 1 ? 0.66 : -0.68, r(0.2, 0.28), 0.2, p, { heads: 3, front: 1 });
        return { ...fit(p, { side: 0.09, top: 0.09 }), grain: 1.35 };
    }],
    /** Storm heads: a broad wall of cloud whose top the wind sweeps out to one side. */
    anvil: [3, (r, i) => {
        const p = []; const reach = [1, 0.8, 1.15][i];
        for (let k = 0; k < 7; k += 1) {
            const t = k / 6; const y = 0.16 + t * 0.6; const half = 0.52 - 0.16 * Math.sin(t * Math.PI * 0.8) + 0.12 * t * t;
            for (let x = -half; x <= half + 0.01; x += half / 2.5) p.push([x + t * 0.14 + r(-0.04, 0.04), y + r(-0.03, 0.03), r(-0.08, 0.16), r(0.11, 0.17)]);
        }
        for (let k = 0; k <= 15; k += 1) { const t = k / 15; const s = 0.15 * Math.pow(Math.sin(Math.PI * (0.16 + t * 0.74)), 0.6); p.push([-0.72 + t * (reach + 0.62), 0.94 - s + r(-0.006, 0.006), r(-0.1, 0.12), s]); }
        for (let k = 0; k < 7; k += 1) p.push([0.42 + k * 0.09, 0.68 + k * 0.022, r(-0.05, 0.1), 0.14 - k * 0.011], [-0.36 - k * 0.04, 0.68 + k * 0.022, r(-0.05, 0.1), 0.11 - k * 0.008]);
        heap(r, -0.62, r(0.4, 0.52), 0.3, p, { heads: 5, front: 3 }); heap(r, 0.62, r(0.28, 0.4), 0.3, p, { heads: 5, front: 3 });
        return { ...fit(p, { side: 0.08, top: 0.08 }), grain: 1.35 };
    }],
    /** Torn scraps that run under rain. */
    fractus: [4, (r) => {
        const p = []; let y = r(0.4, 0.55); const n = 13;
        for (let k = 0; k < n; k += 1) { y = Math.min(0.62, Math.max(0.36, y + r(-0.09, 0.09))); const thick = Math.sin(Math.PI * (k + 0.7) / (n + 0.4)); p.push([k * 0.17, y, r(-0.08, 0.08), 0.09 + r(0.07, 0.16) * thick]); }
        const f = fit([...p, [n * 0.085, 0.5, 0, 0.4]], { side: 0.3, top: 0.28 });
        return { w: f.w, p: f.p.slice(0, -1).map(([x, y, z, s]) => [x, y + 0.09, z, s]), torn: 1 };
    }],
    /** High, thin feathers of ice. */
    wisp: [4, (r, i) => ({ w: [3.6, 3, 4, 3.4][i], p: [[2, 0.5, 0, 0.4]], wisp: 1, bend: [0.7, -0.5, 0.35, -0.8][i] })]
};

export function cloudRecipes() {
    return Object.entries(FAMILIES).flatMap(([family, [count, make]], f) => Array.from({ length: count }, (_, i) => {
        const seed = 911 * (f + 1) + 37 * i;
        return { name: `${family}-${i}`, family, seed: (seed % 97) + 0.37, soft: 0, grain: 1, torn: 0, wisp: 0, bend: 0, ...make(dice(seed), i) };
    }));
}
