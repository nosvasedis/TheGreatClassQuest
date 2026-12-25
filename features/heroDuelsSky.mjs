// features/heroDuelsSky.mjs — where everything stands in Hero Duels' sky (ui/modals/heroDuels.js).
// One unit `u` is a hundredth of the window's width, or less when the window is low, so the whole
// scene keeps its proportions on every projector. x is a percentage of the width; the rest is in u.
// Pure: no DOM.

const round = (v, d = 2) => Number(v.toFixed(d));

/** The duellists' isles: { x, k } each; k is the isle's size (1 = 25u wide). `boards`: team boards stand at the sides. */
export function isleSpots(n, { boards = false } = {}) {
    const count = Math.max(1, Math.min(6, n));
    const edge = !boards ? (count > 3 ? 8 : 5) : count === 2 ? 9 : 13;
    const lane = (100 - edge * 2) / count;
    const k = round(Math.min(1.08, (lane * 1.05) / 25), 3);
    return Array.from({ length: count }, (_, i) => ({ x: round(edge + lane * (i + 0.5)), k }));
}

/** How far up its way to the golden line an isle has flown (0 to 1). Without a target the leader is always short of the top. */
export function riseOf(score, { target = 0, top = 0 } = {}) {
    const s = Math.max(0, Number(score) || 0);
    if (target > 0) return round(Math.min(1.04, s / target), 3);
    return round(s / Math.max(6, top * 1.12), 3);
}

/** The gap between two isles where the golden line carries its star. */
export function starSpot(spots) {
    if (spots.length < 2) return 50;
    const i = Math.floor(spots.length / 2) - 1;
    return round((spots[i].x + spots[i + 1].x) / 2);
}

/** The class on its cloud: how wide each hero's place is, and how high the cloud must be. */
export function classCloud(count) {
    const n = Math.max(1, count);
    const rows = n <= 12 ? 1 : n <= 28 ? 2 : 3;
    const cell = round(Math.min(rows === 1 ? 7.4 : 6.6, 92 / Math.ceil(n / rows)));
    const high = round(cell * 1.24);
    return { rows, cols: Math.ceil(n / rows), cell, high: round(rows * high + 4.4) };
}

/** `m` heroes standing together on an isle `wide` u across: rows, and the size of one place. */
export function packHeroes(m, wide, high = 14.5) {
    let best = { rows: 1, cell: 0 };
    for (let rows = 1; rows <= 5; rows += 1) {
        const cell = Math.min(6.4, wide / Math.ceil(Math.max(1, m) / rows), high / (rows * 1.2));
        if (cell > best.cell + 0.05) best = { rows, cell: round(cell) };
    }
    return best;
}

/** Setup's isles, one for each big team (or one for the whole class). */
export function fleetSpots(teams) {
    const n = Math.max(1, Math.min(6, teams));
    const lane = n === 1 ? 56 : 97 / n;
    const left = (100 - lane * n) / 2;
    return Array.from({ length: n }, (_, i) => ({ x: round(left + lane * (i + 0.5)), wide: round(Math.min(n === 1 ? 40 : 33, lane * 0.98)), crew: round(n === 1 ? 76 : lane * 0.95) }));
}

/** How far an isle's rock reaches to each side at a height of `at` u (it narrows to a point below). */
const rockHalf = (k, at) => {
    const wide = 25 * k;
    const up = (at - (20.5 - 0.87 * wide)) / wide;
    return Math.min(0.43, Math.max(0.04, 0.04 + 0.72 * up)) * wide + 0.4;
};

/** The watching class, on the clouds between the isles (never behind one): [{ x, row }], and one face's size in u. */
export function crowdSpots(count, spots) {
    if (!count) return { size: 0, places: [] };
    const gapsAt = (height) => {
        const gaps = [];
        let from = 1;
        for (const s of [...spots, null]) {
            const to = s ? s.x - rockHalf(s.k, height) : 99;
            if (to - from > 2.4) gaps.push({ from, to });
            if (s) from = s.x + rockHalf(s.k, height);
        }
        return gaps;
    };
    // The biggest faces that seat everybody, in as few rows as that takes.
    for (let size = 4.4; size >= 1.8; size = round(size - 0.2, 1)) {
        for (let rows = 1; rows <= 4 && rows * size * 0.82 <= 11.5; rows += 1) {
            const seats = gapsAt(8.6 + rows * size * 0.82).map((g) => ({ ...g, cols: Math.floor((g.to - g.from) / size), n: 0 }));
            if (seats.reduce((sum, g) => sum + g.cols * rows, 0) < count) continue;
            for (let i = 0; i < count; i += 1) seats.filter((g) => g.n < g.cols * rows).sort((a, b) => a.n / a.cols - b.n / b.cols)[0].n += 1;
            const places = [];
            for (const g of seats) {
                for (let row = 0, left = g.n; left > 0; row += 1) {
                    const n = Math.min(left, Math.ceil(g.n / rows));
                    for (let i = 0; i < n; i += 1) places.push({ x: round((g.from + g.to) / 2 + (i - (n - 1) / 2) * size), row });
                    left -= n;
                }
            }
            return { size, places };
        }
    }
    return { size: 0, places: [] };
}
