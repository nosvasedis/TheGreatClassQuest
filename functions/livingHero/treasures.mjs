// functions/livingHero/treasures.mjs: how a hero shows the treasures a child bought in the Mystic Market. Pure; the
// browser and the server read the same file.
//
// The Market invents new treasures every month, so nothing here knows what a treasure is. Three holders are ours and
// always the same (tools/hero-forge/treasures.py): a snow globe beside the hero, a locket and a round shield. Whatever
// picture the Market painted lies behind their glass. `behindGlass` reads each picture: where the thing is, how large
// it is and what stands behind it. A plain background becomes the light in the glass; a busy one stays as it is.

/** The holders. seat: the open middle on the paper (x, y, rx, ry), printed by the workshop; light: the glass from top to bottom. */
export const HOLDERS = {
    globe: { name: 'Snow globe', picture: 'treasure_globe', seat: [253.9, 898.8, 101, 103.9], light: ['#e4f3ff', '#a9cdf8'], ball: true },
    locket: { name: 'Locket', picture: 'treasure_locket', seat: [575.9, 771.2, 33, 34], light: ['#fff6e2', '#ffd9a8'] },
    shield: { name: 'Shield', picture: 'treasure_shield', seat: [769.1, 761.9, 72, 74], light: ['#f4ecff', '#c9b6f3'] }
};
export const HOLDER_IDS = Object.keys(HOLDERS);
const PICTURE = 'pic|';
/** The name a treasure's picture has among the pictures of a hero, and its address again ('' for every other picture). */
export const pictureName = (url) => PICTURE + url;
export const pictureUrl = (name) => (String(name).startsWith(PICTURE) ? name.slice(PICTURE.length) : '');

const safePicture = (url) => { const u = String(url ?? '').trim(); return /^(https:\/\/|http:\/\/localhost[:/])[^\s"'<>\\]+$/i.test(u) && u.length <= 800 ? u : ''; };
/** What a recipe may keep of a treasure: { id, pic }, or null. */
export function heldTreasure(raw) { const id = typeof raw?.id === 'string' ? raw.id.trim().slice(0, 120) : ''; const pic = safePicture(raw?.pic); return id && pic ? { id, pic } : null; }

/** The child's treasures that can be shown, newest first, each once: [{ id, name, pic }]. Relics, keepsakes and things without a picture are not among them. */
export function treasuresOf(inventory) {
    const seen = new Map();
    for (const item of [...(Array.isArray(inventory) ? inventory : [])].reverse()) {
        if (!item || String(item.id || '').startsWith('leg_') || ['ember_oath', 'ember_path'].includes(item.source) || item.kind === 'familiar') continue;
        const held = heldTreasure({ id: String(item.id || ''), pic: item.image }); if (held && !seen.has(held.id)) seen.set(held.id, { ...held, name: String(item.name || 'Treasure').slice(0, 60) });
    }
    return [...seen.values()];
}
/** The hero with only treasures from the child's own Satchel, in the picture the Satchel has. What the saved hero already shows stays. */
export function withOwnTreasures(hero, inventory, kept = null) {
    if (!HOLDER_IDS.some((at) => hero[at])) return hero; const mine = treasuresOf(inventory); const out = { ...hero };
    for (const at of HOLDER_IDS) {
        if (!hero[at]) continue; const id = hero[at].id; const own = mine.find((t) => t.id === id) || HOLDER_IDS.map((k) => kept?.[k]).find((t) => t?.id === id);
        const held = heldTreasure(own); if (held) out[at] = held; else delete out[at];
    }
    return out;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
/**
 * Reads a square picture (n x n, RGBA) and gives its plain background the light of the glass, in place.
 * The background is what reaches the edge of the picture without a step in colour, so white paint inside the thing stays white.
 * @returns {{ plain: boolean, cx: number, cy: number, r: number }} the middle and the reach of the thing, as shares of the picture
 */
export function behindGlass(data, n, light) {
    const at = (x, y) => (y * n + x) * 4; const all = { plain: false, cx: 0.5, cy: 0.5, r: 0.5 };
    // What stands behind the thing: the colours along the four edges, carried across the picture.
    const m = Math.max(2, Math.round(n / 40));
    const side = (get) => { const line = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < m; j++) s += data[get(i, j) + c]; line[i * 3 + c] = s / m; } const out = new Float32Array(n * 3); const w = Math.round(n / 10); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { let s = 0; let k = 0; for (let d = -w; d <= w; d++) { const q = i + d; if (q < 0 || q >= n) continue; s += line[q * 3 + c]; k++; } out[i * 3 + c] = s / k; } let rough = 0; for (let i = 0; i < n; i++) rough += Math.abs(line[i * 3] - out[i * 3]) + Math.abs(line[i * 3 + 1] - out[i * 3 + 1]) + Math.abs(line[i * 3 + 2] - out[i * 3 + 2]); return { out, rough: rough / n }; };
    const T = side((i, j) => at(i, j)); const B = side((i, j) => at(i, n - 1 - j)); const L = side((i, j) => at(j, i)); const R = side((i, j) => at(n - 1 - j, i));
    if ([T, B, L, R].filter((s) => s.rough > 16).length > 1) return all;
    const back = new Float32Array(n * n * 3); const far = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const w = [1 / (y + 4), 1 / (n - y + 3), 1 / (x + 4), 1 / (n - x + 3)]; const sum = w[0] + w[1] + w[2] + w[3]; const p = y * n + x; let d = 0;
        for (let c = 0; c < 3; c++) { const v = (T.out[x * 3 + c] * w[0] + B.out[x * 3 + c] * w[1] + L.out[y * 3 + c] * w[2] + R.out[y * 3 + c] * w[3]) / sum; back[p * 3 + c] = v; d += Math.abs(data[p * 4 + c] - v); }
        far[p] = d;
    }
    // Spread from the edges as long as the colour stays near and changes slowly.
    const open = new Uint8Array(n * n); const queue = new Int32Array(n * n); let head = 0; let tail = 0; const enter = (p) => { if (!open[p] && far[p] < 96) { open[p] = 1; queue[tail++] = p; } };
    for (let i = 0; i < n; i++) { enter(i); enter((n - 1) * n + i); enter(i * n); enter(i * n + n - 1); }
    const near = (p, q) => Math.abs(data[p * 4] - data[q * 4]) + Math.abs(data[p * 4 + 1] - data[q * 4 + 1]) + Math.abs(data[p * 4 + 2] - data[q * 4 + 2]) < 26;
    while (head < tail) { const p = queue[head++]; const x = p % n; if (x && near(p, p - 1)) enter(p - 1); if (x < n - 1 && near(p, p + 1)) enter(p + 1); if (p >= n && near(p, p - n)) enter(p - n); if (p < n * (n - 1) && near(p, p + n)) enter(p + n); }
    // The thing is what is left; single specks do not count.
    let x0 = n; let x1 = 0; let y0 = n; let y1 = 0; let count = 0; const rows = new Int32Array(n); const cols = new Int32Array(n);
    for (let p = 0; p < n * n; p++) if (!open[p]) { rows[(p / n) | 0]++; cols[p % n]++; count++; }
    const few = n * 0.02; for (let i = 0; i < n; i++) { if (rows[i] > few) { y0 = Math.min(y0, i); y1 = Math.max(y1, i); } if (cols[i] > few) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); } }
    const share = count / (n * n); if (share < 0.02 || share > 0.93 || x1 <= x0 || y1 <= y0) return all;
    const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2; let reach = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!open[y * n + x]) reach = Math.max(reach, Math.hypot(x - cx, y - cy)); reach = Math.min(reach, Math.hypot(x1 - x0, y1 - y0) / 2);
    // Its background takes the light of the glass and keeps its own shadows; the change is soft at the outline.
    const [a, b] = light.map(rgb); const blur = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; let k = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i; const Y = y + j; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; s += open[Y * n + X]; k++; } blur[y * n + x] = s / k; }
    for (let p = 0; p < n * n; p++) {
        const mix = blur[p]; if (!mix) continue; const t = ((p / n) | 0) / n; const q = p * 4; const was = lum(back[p * 3], back[p * 3 + 1], back[p * 3 + 2]) + 6; const shade = Math.min(1.12, Math.max(0.35, (lum(data[q], data[q + 1], data[q + 2]) + 6) / was));
        for (let c = 0; c < 3; c++) data[q + c] += (Math.min(255, (a[c] + (b[c] - a[c]) * t) * shade) - data[q + c]) * mix;
    }
    return { plain: true, cx: (cx + 0.5) / n, cy: (cy + 0.5) / n, r: Math.min(0.72, reach / n) };
}
/** How the picture lies in a round window of radius 1: { size, x, y } of the whole picture. A plain one is moved and sized until its thing fills the glass. */
export function layInGlass({ plain, cx, cy, r }) { const size = plain ? Math.min(3.2, 0.87 / Math.max(r, 0.01)) : 2; return { size, x: -cx * size, y: -cy * size }; }
