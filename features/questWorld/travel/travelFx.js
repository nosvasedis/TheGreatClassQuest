/**
 * The short, bright moments of the travelling map: confetti, silver stars, a bronze fountain, lanterns, rings, dust.
 * Each is worked out from its own age, so nothing is remembered but where and when it began.
 */
const hue = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const set = (...list) => list.map(hue);
const GOLD = set('#ffd76a', '#ff8f7a', '#8fd3ff', '#c9a2ff', '#9be08a', '#ffffff'); const SILVER = set('#ffffff', '#dfe9f7', '#a9c8ee', '#8fd3ff');
const BRONZE = set('#ffb066', '#e0813a', '#ffd08a', '#c8642a'); const LANTERN = set('#ffd98a', '#ffc46b', '#bfe8a0'); const PORTAL = set('#ffffff', '#ffe07a', '#c9a2ff', '#8fd3ff', '#ffb3ec');
const REALM = { 0: '#9be08a', 30: '#a8dcff', 60: '#ffd45a', 85: '#d9a4ff', 100: '#c9a2ff' };
const scatter = (i, n = 1) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1;
const out = (t) => 1 - (1 - t) ** 3;

/** What each kind draws at age `t` (seconds) of its `life`; sizes and ways in map units. */
const KINDS = {
    first: { life: 3.4, draw(add, t, few) {
        const rise = Math.min(1, t * 2.4) * Math.min(1, Math.max(0, (3.4 - t) / 1.2));
        add({ dx: 0, dy: -20, w: 250, h: 250, kind: 2, tint: [1, 0.82, 0.35, 0.55 * rise] });
        for (let i = 0; i < 9; i += 1) add({ dx: 0, dy: -20, w: 5, h: 230, kind: 2, turn: (i / 9) * Math.PI + t * 0.22, tint: [1, 0.9, 0.55, 0.42 * rise] });
        for (let k = 0; k < 2; k += 1) { const r = Math.max(0, t - k * 0.32); if (r > 0 && r < 1) add({ dx: 0, dy: -14, w: 210 * out(r), h: 150 * out(r), kind: 6, tint: [1, 0.88, 0.5, 0.9 * (1 - r)] }); }
        for (let i = 0; i < few(64); i += 1) { const late = scatter(i, 4) * 0.35; const s = t - late; if (s <= 0) continue; const a = scatter(i) * Math.PI * 2; const far = 34 + scatter(i, 2) * 62; const open = out(Math.min(1, s / 0.9)); const fall = 26 * s * s * (0.35 + scatter(i, 3) * 0.3);
            add({ dx: Math.cos(a) * far * open + Math.sin(s * 3 + i) * 5, dy: -34 + Math.sin(a) * far * 0.7 * open - 26 * open + fall, w: 5.6, h: 3.6, turn: s * (3 + scatter(i, 5) * 5) + i, plane: [1, 0, 0, Math.cos(s * 7 + i)], kind: 4, tint: [...GOLD[i % GOLD.length], Math.min(1, (3.2 - t) * 1.4)] }); }
    } },
    leader: { life: 2.2, draw(add, t, few) {
        if (t < 1) add({ dx: 0, dy: -14, w: 180 * out(t), h: 130 * out(t), kind: 6, tint: [1, 0.88, 0.5, 0.8 * (1 - t)] });
        for (let i = 0; i < few(26); i += 1) { const a = scatter(i) * Math.PI * 2; const far = 26 + scatter(i, 2) * 44; const open = out(Math.min(1, t / 0.8)); add({ dx: Math.cos(a) * far * open, dy: -26 + Math.sin(a) * far * 0.7 * open - 18 * open + 13 * t * t, w: 5, h: 3.2, turn: t * 6 + i, plane: [1, 0, 0, Math.cos(t * 7 + i)], kind: 4, tint: [...GOLD[i % GOLD.length], Math.min(1, (2.2 - t) * 1.6)] }); }
    } },
    second: { life: 3.2, draw(add, t, few) {
        const rise = Math.min(1, t * 2.2) * Math.min(1, Math.max(0, (3.2 - t) / 1.2)); add({ dx: 0, dy: -18, w: 210, h: 210, kind: 2, tint: [0.7, 0.85, 1, 0.5 * rise] });
        for (let k = 0; k < 3; k += 1) { const r = (t - k * 0.26) / 1.2; if (r > 0 && r < 1) add({ dx: 0, dy: -14, w: 210 * out(r), h: 150 * out(r), kind: 6, tint: [0.85, 0.93, 1, 0.85 * (1 - r)] }); }
        for (let i = 0; i < few(34); i += 1) { const a = scatter(i) * Math.PI * 2 + t * 0.75; const far = (18 + scatter(i, 2) * 58) * out(Math.min(1, t / 1.6)); const beat = 0.6 + 0.4 * Math.sin(t * 9 + i * 2); add({ dx: Math.cos(a) * far, dy: -24 + Math.sin(a) * far * 0.72, w: 13 * beat, h: 13 * beat, turn: t + i, kind: 5, tint: [...SILVER[i % SILVER.length], rise], seed: 0.2 }); }
    } },
    third: { life: 2.8, draw(add, t, few) {
        const rise = Math.min(1, t * 2.4) * Math.min(1, Math.max(0, (2.8 - t) / 1)); add({ dx: 0, dy: -10, w: 180, h: 170, kind: 2, tint: [1, 0.62, 0.25, 0.5 * rise] });
        for (let i = 0; i < few(56); i += 1) { const life = 1.25; const s = (t - scatter(i, 6) * 1.5) / life; if (s <= 0 || s >= 1) continue; const side = scatter(i) * 2 - 1; const high = 78 + scatter(i, 2) * 44; add({ dx: side * 58 * s, dy: -8 - high * 4 * s * (1 - s), w: 7, h: 7, kind: i % 3 ? 5 : 2, turn: i, tint: [...BRONZE[i % BRONZE.length], (1 - s) * 1.1], seed: 0.3 }); }
    } },
    onward: { life: 5, draw(add, t, few) {
        for (let i = 0; i < Math.max(6, few(12)); i += 1) { const s = (t - i * 0.13) / 4.2; if (s <= 0 || s >= 1) continue; const a = Math.min(1, s * 8) * Math.min(1, (1 - s) * 3); const x = (scatter(i) * 2 - 1) * (20 + 50 * s) + Math.sin(t * 1.4 + i) * 5; const y = -12 - s * (105 + scatter(i, 2) * 60);
            add({ dx: x, dy: y, w: 34, h: 34, kind: 2, tint: [...LANTERN[i % 3], 0.5 * a] }); add({ dx: x, dy: y, w: 8.5, h: 11, kind: 2, tint: [1, 0.93, 0.7, a], seed: 0.8 }); }
    } },
    portal: { life: 1.8, draw(add, t, few) {
        for (let k = 0; k < 3; k += 1) { const r = (t - k * 0.2) / 1.1; if (r > 0 && r < 1) add({ dx: 0, dy: 0, w: 230 * out(r), h: 230 * out(r), kind: 6, tint: [...PORTAL[(k * 2 + 1) % 5], 0.9 * (1 - r)] }); }
        for (let i = 0; i < few(30); i += 1) { const a = scatter(i) * Math.PI * 2 + t * 0.8; const far = (24 + scatter(i, 2) * 84) * out(Math.min(1, t / 1.3)); add({ dx: Math.cos(a) * far, dy: Math.sin(a) * far, w: 12, h: 12, turn: t * 2 + i, kind: 5, tint: [...PORTAL[i % 5], Math.max(0, 1 - t / 1.8)], seed: 0.2 }); }
    } },
    gate: { life: 1.9, draw(add, t, few, one) {
        const c = hue(REALM[one.gate] || REALM[60]);
        for (let k = 0; k < 2; k += 1) { const r = (t - k * 0.25) / 1.3; if (r > 0 && r < 1) add({ dx: 0, dy: 0, w: 240 * out(r), h: 150 * out(r), kind: 6, tint: [...c, 0.9 * (1 - r)] }); }
        add({ dx: 0, dy: -10, w: 220, h: 170, kind: 2, tint: [...c, 0.6 * Math.sin(Math.min(1, t / 1.9) * Math.PI)] });
        for (let i = 0; i < few(18); i += 1) { const s = t / 1.9; add({ dx: (scatter(i) * 2 - 1) * 52, dy: 10 - s * (40 + scatter(i, 2) * 62), w: 9, h: 9, kind: 5, turn: i, tint: [...c, Math.sin(s * Math.PI)], seed: 0.2 }); }
    } },
    touch: { life: 0.7, draw(add, t, few) { const r = t / 0.7; add({ dx: 0, dy: 0, w: 34 * out(r), h: 24 * out(r), kind: 6, tint: [1, 0.93, 0.68, 0.8 * (1 - r)] }); for (let i = 0; i < few(7); i += 1) { const a = (i / 7) * Math.PI * 2; add({ dx: Math.cos(a) * 17 * out(r), dy: Math.sin(a) * 13 * out(r) - 5 * r, w: 6, h: 6, kind: 5, turn: i, tint: [1, 0.93, 0.68, 1 - r], seed: 0.2 }); } } },
    cheer: { life: 1.5, draw(add, t, few) { for (let i = 0; i < few(12); i += 1) { const s = t / 1.5; const a = -Math.PI * (0.15 + 0.7 * scatter(i)); const far = 14 + scatter(i, 2) * 30; add({ dx: Math.cos(a) * far * out(s), dy: -8 + Math.sin(a) * far * out(s) + 9 * s * s, w: 7, h: 7, turn: t * 3 + i, kind: 5, tint: [...GOLD[i % GOLD.length], 1 - s], seed: 0.25 }); } } }
};

export function createFx({ view, few: some = 1 }) {
    let going = [];
    const few = (n) => Math.max(3, Math.round(n * some));
    return {
        /** `kind` begins at map spot { x, y } of `place`, `depth` away; `size` 1 = as big as the map makes it. */
        burst(kind, { x, y, depth, place, size = 1, gate = 0, late = 0 }, now = performance.now()) { if (KINDS[kind]) going.push({ kind, x, y, depth, place, size, gate, from: now + late }); if (going.length > 24) going.shift(); },
        get busy() { return going.length > 0; },
        draw(place, now = performance.now()) {
            going = going.filter((one) => now - one.from < KINDS[one.kind].life * 1000);
            going.forEach((one) => {
                const t = (now - one.from) / 1000; if (t < 0 || one.place !== place) return;
                KINDS[one.kind].draw(({ dx, dy, w, h, ...rest }) => view.add({ x: one.x + dx * one.size, y: one.y + dy * one.size, depth: one.depth, w: w * one.size, h: h * one.size, ...rest }), t, few, one);
            });
        },
        clear() { going = []; }
    };
}
