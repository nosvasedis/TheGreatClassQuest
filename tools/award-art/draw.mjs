// tools/award-art/draw.mjs — the storybook hand over the sculpted cloud. Runs inside the tool's page
// (render.mjs sends it there), so it uses nothing from outside itself.
// Puffs are laid one over another from the back, like the clouds between tabs (ui/tabCloud.js): each hides
// what lies behind its outer side, keeps a lit crown with a bright edge, drops a soft shade on the one behind
// and gets a brush line that swells low and thins out in the sun. The sculpture is the paper grain within.

/** @returns the masks as PNG data in base64: { body, light, shade, pearl, ink } */
export async function drawCloud({ shape, texture, seed, scale, board }) {
    const W = board.w * scale; const H = board.h * scale; const TAU = Math.PI * 2;
    const sheet = () => {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.setTransform(scale, 0, 0, scale, board.x * scale, board.y * scale); g.lineCap = 'round'; g.lineJoin = 'round';
        return g;
    };
    const dice = (n) => { const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453; return v - Math.floor(v); };
    const middle = { x: 200, y: 250 };
    const [bx, by, bw, bh, br] = shape.body;

    // ── The puffs: the ten drawn shapes, with small ones peeping out of some of the valleys ──
    const main = shape.puffs.map(([x, y, r], i) => ({ x, y, r, n: i, out: Math.atan2(y - middle.y, x - middle.x) }));
    const round = [...main].sort((a, b) => a.out - b.out);
    const small = [];
    round.forEach((a, i) => {
        const b = round[(i + 1) % round.length];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d < Math.abs(a.r - b.r) + 4 || dice(i + 60) < 0.36) return;
        const along = Math.min(d, (a.r * a.r - b.r * b.r + d * d) / (2 * d));
        const off = Math.sqrt(Math.max(0, a.r * a.r - along * along));
        const ux = (b.x - a.x) / d; const uy = (b.y - a.y) / d;
        const spots = [1, -1].map((s) => ({ x: a.x + ux * along - uy * off * s, y: a.y + uy * along + ux * off * s }));
        const at = spots.sort((p, q) => Math.hypot(q.x - middle.x, q.y - middle.y) - Math.hypot(p.x - middle.x, p.y - middle.y))[0];
        const r = Math.min(a.r, b.r) * (0.36 + dice(i + 20) * 0.16);
        const out = Math.atan2(at.y - middle.y, at.x - middle.x);
        small.push({ x: at.x - Math.cos(out) * r * 0.35, y: at.y - Math.sin(out) * r * 0.35, r, n: 40 + i, out });
    });
    const crown = main.filter((p) => p.y < 130).sort((a, b) => b.r - a.r)[0];
    const depth = (p) => (p === crown ? 150 : p.y);
    const puffs = [...small, ...main.sort((a, b) => depth(a) - depth(b))];
    // A drawn round is never quite a circle.
    const edge = (p, a, grow = 0) => {
        const r = p.r * (1 + 0.022 * Math.sin(2 * a + p.n * 1.9) + 0.014 * Math.sin(3 * a + p.n * 4.1)) + grow;
        return [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r];
    };
    const trace = (g, p, grow = 0) => {
        g.beginPath();
        for (let i = 0; i <= 72; i += 1) g.lineTo(...edge(p, (i / 72) * TAU, grow));
        g.closePath();
    };
    const slab = (g) => { g.beginPath(); g.roundRect(bx + 10, by + 10, bw - 20, bh - 22, br); };

    const body = sheet(); const light = sheet(); const shade = sheet(); const ink = sheet(); const bright = sheet();
    body.fillStyle = '#fff'; slab(body); body.fill();

    /** A brush stroke through points: wide in its middle, nothing at its ends. */
    const brush = (g, points, width, alpha) => {
        const left = []; const right = [];
        points.forEach(([x, y, w = 1], i) => {
            const [ax, ay] = points[Math.max(0, i - 1)]; const [cx, cy] = points[Math.min(points.length - 1, i + 1)];
            const l = Math.hypot(cx - ax, cy - ay) || 1; const half = (width * w * Math.sin((Math.PI * i) / (points.length - 1)) ** 0.55) / 2;
            left.push([x - ((cy - ay) / l) * half, y + ((cx - ax) / l) * half]); right.unshift([x + ((cy - ay) / l) * half, y - ((cx - ax) / l) * half]);
        });
        g.globalAlpha = alpha; g.fillStyle = '#fff'; g.beginPath();
        [...left, ...right].forEach((q) => g.lineTo(...q)); g.closePath(); g.fill(); g.globalAlpha = 1;
    };

    for (const p of puffs) {
        const ox = Math.cos(p.out); const oy = Math.sin(p.out);
        // The shade it drops on the cloud behind it.
        const halo = shade.createRadialGradient(p.x, p.y, p.r * 0.8, p.x, p.y, p.r * 1.3);
        halo.addColorStop(0, 'rgba(255,255,255,.62)'); halo.addColorStop(0.4, 'rgba(255,255,255,.4)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
        shade.fillStyle = halo; trace(shade, p, p.r * 0.3); shade.fill();
        body.fillStyle = '#fff'; trace(body, p); body.fill();
        // It covers what lies behind its outer side, and melts into the cloud on its inner side.
        const cover = (g) => {
            const m = g.createLinearGradient(p.x + ox * p.r * 0.35, p.y + oy * p.r * 0.35, p.x - ox * p.r * 0.75, p.y - oy * p.r * 0.75);
            m.addColorStop(0, '#fff'); m.addColorStop(1, 'rgba(255,255,255,0)');
            g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = m; trace(g, p); g.fill(); g.restore();
        };
        [light, bright, shade, ink].forEach(cover);
        // Lit on its crown, darker at its foot.
        light.save(); trace(light, p); light.clip();
        const lit = light.createRadialGradient(p.x + p.r * 0.22, p.y - p.r * 0.5, p.r * 0.08, p.x + p.r * 0.1, p.y - p.r * 0.3, p.r * 1.05);
        lit.addColorStop(0, 'rgba(255,255,255,.95)'); lit.addColorStop(0.5, 'rgba(255,255,255,.6)'); lit.addColorStop(1, 'rgba(255,255,255,0)');
        light.fillStyle = lit; light.fillRect(p.x - p.r * 1.1, p.y - p.r * 1.1, p.r * 2.2, p.r * 2.2); light.restore();
        shade.save(); trace(shade, p); shade.clip();
        const low = Math.max(0, oy);
        const foot = shade.createRadialGradient(p.x + p.r * 0.12, p.y - p.r * 0.34, p.r * 0.72, p.x + p.r * 0.12, p.y - p.r * 0.34, p.r * 1.4);
        foot.addColorStop(0, 'rgba(255,255,255,0)'); foot.addColorStop(1, `rgba(255,255,255,${0.3 + low * 0.5})`);
        shade.fillStyle = foot; shade.fillRect(p.x - p.r * 1.1, p.y - p.r * 1.1, p.r * 2.2, p.r * 2.2); shade.restore();
        // The brush line round its outer side, and the bright edge just inside it.
        const reach = p.r > 60 ? 1.95 : 2.15;
        const arc = (from, to, grow, weigh) => Array.from({ length: 61 }, (_, i) => {
            const a = from + ((to - from) * i) / 60;
            return [...edge(p, a, grow), weigh(a)];
        });
        brush(ink, arc(p.out - reach, p.out + reach, -1.1, (a) => 0.5 + 0.95 * Math.max(0, Math.sin(a - 0.35)) ** 1.2), 4, 1);
        brush(bright, arc(p.out - reach * 0.86, p.out + reach * 0.86, -4.6, (a) => 0.35 + 0.8 * Math.max(0, -Math.sin(a + 0.5))), 4.2, 0.95);
    }

    // ── Curls: a few puffs carry the storybook swirl, well away from the words ──
    const curled = main.filter((p) => p !== crown && p.r >= 42 && (Math.abs(p.x - 200) > 118 || p.y > 372));
    curled.filter((p, i) => (i + Math.floor(seed)) % 2 === 0).slice(0, 5).forEach((p) => {
        const turn = p.x < 200 ? 1 : -1; const from = p.out + turn * 0.9; const size = p.r * 0.6;
        const curl = (dx, dy) => Array.from({ length: 70 }, (_, i) => {
            const t = i / 69; const a = from - turn * t * 5.6; const r = size * (1 - t * 0.78);
            return [p.x + Math.cos(p.out) * p.r * 0.18 + Math.cos(a) * r + dx, p.y + Math.sin(p.out) * p.r * 0.18 + Math.sin(a) * r + dy, 1 - t * 0.3];
        });
        brush(ink, curl(0, 0), 3.1, 0.62);
        brush(bright, curl(0.6, 2.6), 3, 0.8);
    });

    const px = (g) => g.getImageData(0, 0, W, H).data;
    // ── The sculpture's own light and folds, as grain under the drawing ──
    const paper = new Image(); paper.src = `data:image/png;base64,${texture}`; await paper.decode();
    const grain = document.createElement('canvas'); grain.width = W; grain.height = H;
    const gg = grain.getContext('2d', { willReadFrequently: true }); gg.imageSmoothingQuality = 'high';
    // Its ragged edge is filled out from within, so the drawn outline never meets a hole.
    for (const spread of [26, 14, 7]) { gg.filter = `blur(${spread}px)`; for (let i = 0; i < 6; i += 1) gg.drawImage(paper, 0, 0, W, H); }
    gg.filter = 'blur(5px)'; for (let i = 0; i < 3; i += 1) gg.drawImage(paper, 0, 0, W, H); // brushed, not marbled
    gg.filter = 'none'; gg.globalAlpha = 0.25; gg.drawImage(paper, 0, 0, W, H);
    // What the brush line must close wherever the body itself is the edge, a little fuller below.
    const within = document.createElement('canvas'); within.width = W; within.height = H;
    const wg = within.getContext('2d', { willReadFrequently: true }); wg.drawImage(body.canvas, 0, 0); wg.globalCompositeOperation = 'destination-in';
    for (let i = 0; i < 12; i += 1) wg.drawImage(body.canvas, Math.cos((i / 12) * TAU) * 1.25 * scale, (Math.sin((i / 12) * TAU) * 1.25 - 0.45) * scale);
    const N = px(wg);
    const T = px(gg); const B = px(body); const L = px(light); const E = px(bright); const D = px(shade); const I = px(ink);
    const step = (lo, hi, v) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
    const out = { body: [], light: [], shade: [], pearl: [], ink: [] };
    for (const k of Object.keys(out)) out[k] = new ImageData(W, H);
    for (let y = 0, i = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, i += 4) {
        const a = B[i + 3] / 255; if (!a) continue;
        const r = T[i] / 255; const g = T[i + 1] / 255; const b = T[i + 2] / 255;
        const sun = step(0.42, 0.96, r); const fold = 1 - step(0.2, 0.82, r * 0.45 + b * 0.55);
        // Calm where the words are.
        const calm = 1 - step(0.5, 1.02, Math.hypot((x / scale - board.x - 200) / 176, (y / scale - board.y - 258) / 150));
        const lamp = L[i + 3] / 255; const rim = E[i + 3] / 255; const dusk = D[i + 3] / 255; const line = I[i + 3] / 255; const rimLine = (B[i + 3] - N[i + 3]) / 255;
        const put = (k, v) => { const d = out[k].data; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, Math.max(0, v))); };
        put('body', a);
        put('light', a * Math.max(rim * 0.72, lamp * 0.4 + sun * 0.74 * (1 - dusk * 0.55)) * (1 - calm * 0.4));
        put('shade', a * Math.min(1, dusk * 0.6 + fold * 0.72) * (1 - calm * 0.85));
        put('pearl', a * step(0.25, 0.85, g) * (1 - step(0.3, 0.8, r)) * (1 - lamp * 0.6));
        // In the sun the line pales; in the folds it is full.
        put('ink', a * (0.95 - 0.38 * sun) * Math.max(line * (1 - calm * 0.9), rimLine));
    }
    const png = {};
    for (const k of Object.keys(out)) {
        const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(out[k], 0, 0);
        png[k] = c.toDataURL('image/png').split(',')[1];
    }
    return png;
}
