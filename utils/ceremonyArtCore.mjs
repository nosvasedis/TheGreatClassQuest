// utils/ceremonyArtCore.mjs — the colour rules behind the ceremonies' painted scenery. Pure.
// The arena was rendered once as two plain-white lights (moon and torches). Each month tints
// the two lights with its own sky and fire, so twelve arenas come from one set of pictures.

/** "#ea580c" → [234, 88, 12] (short forms allowed; anything unreadable is white). */
export function hexRgb(hex) {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = [...h].map((c) => c + c).join('');
    const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0xffffff;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Blend two colours (hex); t = 0 gives a, 1 gives b. */
export function mixHex(a, b, t) {
    const [x, y] = [hexRgb(a), hexRgb(b)];
    return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** The Hero's Challenge turns every month's torches violet. */
export const VIOLET_FLAME = Object.freeze(['#7c3aed', '#c084fc', '#f5f3ff']);

/** The two light colours of the arena for a month and realm. */
export function arenaLight(theme, realm = 'ember') {
    if (realm === 'violet') return { moon: '#8a80d8', torch: '#c79bff', flame: [...VIOLET_FLAME] };
    const sky = theme?.sky || ['#0d0620', '#2a0f33', '#5a1a1f', '#7c2d12'];
    const flame = theme?.flame || ['#ea580c', '#f59e0b', '#fef3c7'];
    return {
        moon: mixHex(mixHex(sky[2], theme?.moon?.[1] || '#fbbf5a', 0.35), '#8fa3e8', 0.3),
        torch: mixHex(mixHex(mixHex(flame[0], flame[1], 0.55), flame[2], 0.3), '#000000', 0.14),
        flame: [...flame]
    };
}

/** 256 RGBA steps from cold (clear) to the white-hot heart of a flame. */
export function flameTable([outer, mid, core]) {
    const [o, m, c] = [hexRgb(outer), hexRgb(mid), hexRgb(core)];
    const table = new Uint8ClampedArray(256 * 4);
    for (let i = 0; i < 256; i += 1) {
        const h = i / 255;
        const [from, to, t] = h < 0.55 ? [o, m, h / 0.55] : [m, c, (h - 0.55) / 0.45];
        for (let k = 0; k < 3; k += 1) table[i * 4 + k] = from[k] + (to[k] - from[k]) * t;
        const a = Math.min(1, h / 0.42);
        table[i * 4 + 3] = 255 * a * a * (3 - 2 * a);
    }
    return table;
}

/** How wide the painted arena needs to be on this screen (never more than the picture has). */
export function arenaPaintWidth({ width = 1366, dpr = 1, lite = false } = {}) {
    const need = Math.ceil(Math.max(320, width) * (lite ? 1 : Math.min(1.5, dpr)));
    return Math.min(lite ? 1366 : 1920, need);
}

/** Cards in a row for a shared place: a big tie gets smaller cards in even rows, never more than three. */
export function tiedLayout(count) {
    const n = Math.max(1, Math.floor(Number(count) || 1));
    if (n <= 4) return { cols: n, rows: 1, dense: false };
    const rows = n <= 7 ? 1 : (n <= 16 ? 2 : 3);
    return { cols: Math.ceil(n / rows), rows, dense: true };
}
