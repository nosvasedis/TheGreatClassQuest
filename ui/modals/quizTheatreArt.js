// /ui/modals/quizTheatreArt.js — the little theatre of the Quiz of the Week, painted once.
// Scenery, stage floor, velvet curtains, swagged valance and footlights are drawn into a few canvases when
// the stage opens (and again after a resize); the show itself then only slides and fades those pictures.
const TAU = Math.PI * 2;
/** A small steady random, so the theatre looks the same at every opening. */
function seeded(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; }

function fit(canvas, w, h, scale) {
    canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
    const g = canvas.getContext('2d'); g.scale(scale, scale);
    return g;
}
const fill = (g, stops, x0, y0, x1, y1) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => f.addColorStop(at, c)); return f; };
function glow(g, x, y, r, colour, soft = 'rgba(0,0,0,0)') {
    const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, colour); f.addColorStop(1, soft);
    g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Velvet: every column gets its shade from a few slow waves, so the folds are never a repeating stripe. */
function velvet(g, x, y, w, h, { seed = 1, folds = 9, dark = [52, 9, 38], light = [176, 38, 92] } = {}) {
    const r = seeded(seed), a = r() * TAU, b = r() * TAU, c = r() * TAU;
    for (let i = 0; i < w; i += 1) {
        const t = i / w;
        let s = 0.5 + 0.5 * Math.sin(t * folds * TAU + a + 0.9 * Math.sin(t * 3 * TAU + b));
        s = Math.pow(s, 1.5) * 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(t * folds * 2.7 * TAU + c));
        g.fillStyle = `rgb(${dark.map((d, k) => Math.round(d + (light[k] - d) * s)).join(',')})`;
        g.fillRect(x + i, y, 1.6, h);
    }
}
function fringe(g, points, u) {
    // points: [x, y] along the hem; a gold braid with a fringe hanging from it.
    g.lineWidth = Math.max(1, u * 0.13); g.lineCap = 'round';
    points.forEach(([x, y], i) => {
        g.strokeStyle = i % 3 ? '#e2a53a' : '#ffe39a';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(i * 1.7) * u * 0.08, y + u * (0.85 + 0.12 * Math.sin(i * 2.3))); g.stroke();
    });
    const braid = (width, colour) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    braid(u * 0.36, '#c4852f'); braid(u * 0.27, '#e9b04a'); braid(u * 0.13, '#fbdc8f'); braid(u * 0.05, '#fff6d6');
}

/** The painted night behind the show, and the boards the heroes stand on. */
export function paintScenery(canvas, w, h, scale = 1) {
    const g = fit(canvas, w, h, scale), r = seeded(41), u = Math.min(w / 100, h / 56), floor = h * 0.8;
    g.fillStyle = fill(g, [[0, '#120e38'], [0.38, '#2a2168'], [0.66, '#5a3a8e'], [0.8, '#a65c93']], 0, 0, 0, h); g.fillRect(0, 0, w, h);
    glow(g, w * 0.6, floor, w * 0.5, 'rgba(255,170,130,.38)', 'rgba(255,150,130,0)');
    for (let i = 0; i < 150; i += 1) {
        const x = r() * w, y = Math.pow(r(), 1.4) * h * 0.6, s = u * (0.05 + r() * 0.12);
        g.globalAlpha = 0.35 + r() * 0.65; g.fillStyle = r() > 0.75 ? '#ffe9b0' : '#e6e4ff'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
        if (i % 13 === 0) { g.globalAlpha = 0.5; g.fillRect(x - s * 5, y - s * 0.22, s * 10, s * 0.44); g.fillRect(x - s * 0.22, y - s * 5, s * 0.44, s * 10); }
    }
    g.globalAlpha = 1;
    const mx = w * 0.238, my = h * 0.225, mr = u * 3.5;
    glow(g, mx, my, mr * 4, 'rgba(255,236,190,.34)', 'rgba(255,236,190,0)');
    const ball = g.createRadialGradient(mx + mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr * 1.05); [[0, '#fffdf0'], [0.5, '#fbe8b4'], [0.85, '#dcb478'], [1, '#a97c74']].forEach(([at, c]) => ball.addColorStop(at, c)); g.fillStyle = ball; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
    [[-0.3, -0.2, 0.2], [0.28, 0.1, 0.27], [-0.1, 0.42, 0.15], [0.3, -0.45, 0.11]].forEach(([dx, dy, k]) => { const x = mx + dx * mr, y = my + dy * mr, c = g.createRadialGradient(x - k * mr * 0.3, y + k * mr * 0.3, 0, x, y, k * mr); c.addColorStop(0, 'rgba(176,128,84,.42)'); c.addColorStop(0.75, 'rgba(188,142,92,.26)'); c.addColorStop(1, 'rgba(188,142,92,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, k * mr, 0, TAU); g.fill(); });
    // Clouds: soft puffs with a lit top.
    [[0.27, 0.36, 1.2, 0.3], [0.86, 0.3, 1.5, 0.34], [0.55, 0.2, 0.9, 0.2], [0.02, 0.5, 1.3, 0.3], [0.72, 0.52, 1.7, 0.28]].forEach(([cx, cy, k, alpha]) => {
        g.save(); g.globalAlpha = alpha; g.translate(w * cx, h * cy); g.scale(k, k * 0.62);
        [[-6, 1, 3], [-2.6, -1, 4.2], [2, -0.4, 3.8], [6, 1.1, 2.8], [0, 1.6, 4.4]].forEach(([x, y, s]) => {
            g.fillStyle = fill(g, [[0, '#d6c4ff'], [1, 'rgba(120,88,176,.2)']], 0, (y - s) * u, 0, (y + s) * u); g.beginPath(); g.arc(x * u, y * u, s * u, 0, TAU); g.fill();
        }); g.restore();
    });
    const hill = (base, amp, seed, stops) => {
        const p = seeded(seed), a = p() * TAU, b = p() * TAU; g.fillStyle = fill(g, stops, 0, base - amp * 1.6, 0, floor);
        g.beginPath(); g.moveTo(0, floor + 2); for (let x = 0; x <= w; x += 6) g.lineTo(x, base - amp * (0.6 * Math.sin(x / w * 5 + a) + 0.4 * Math.sin(x / w * 11 + b))); g.lineTo(w, floor + 2); g.fill();
    };
    hill(h * 0.64, u * 3.4, 7, [[0, '#5b4a9e'], [1, '#7a4f92']]);
    // The castle of the quest on its hill, a light in every tower.
    const cx = w * 0.885, cy = h * 0.66, stone = fill(g, [[0, '#40327e'], [1, '#2f2560']], 0, cy - u * 16, 0, cy);
    const tower = (x, width, height, roof) => {
        g.fillStyle = stone; g.fillRect(cx + x * u, cy - height * u, width * u, height * u + u * 4);
        g.fillStyle = fill(g, [[0, 'rgba(255,196,226,.3)'], [0.3, 'rgba(255,196,226,.06)'], [0.6, 'rgba(18,10,54,.1)'], [1, 'rgba(18,10,54,.6)']], cx + x * u, 0, cx + (x + width) * u, 0); g.fillRect(cx + x * u, cy - height * u, width * u, height * u + u * 4); // round towers
        g.fillStyle = fill(g, [[0, '#d77ba4'], [0.35, '#a34a86'], [1, '#4d205a']], cx + (x - 0.5) * u, 0, cx + (x + width + 0.5) * u, 0); g.beginPath(); g.moveTo(cx + (x - 0.5) * u, cy - height * u); g.lineTo(cx + (x + width / 2) * u, cy - (height + roof) * u); g.lineTo(cx + (x + width + 0.5) * u, cy - height * u); g.fill();
        const wx = cx + (x + width / 2) * u, wy = cy - (height - 2.1) * u; glow(g, wx, wy, u * 2, 'rgba(255,205,110,.55)', 'rgba(255,190,90,0)');
        g.fillStyle = '#ffdf8d'; g.beginPath(); g.arc(wx, wy, u * 0.42, Math.PI, 0); g.rect(wx - u * 0.42, wy, u * 0.84, u * 0.95); g.fill();
    };
    tower(-6.4, 2.6, 7, 3.4); tower(4.2, 2.8, 8, 3.8); tower(-3.6, 7.6, 5.2, 0.1); tower(-1.6, 3.4, 12, 5);
    hill(h * 0.715, u * 2.6, 19, [[0, '#3d3780'], [1, '#54407f']]);
    for (let i = 0; i < 26; i += 1) { // round little trees on the near hills
        const x = r() * w, y = h * (0.735 + r() * 0.05), s = u * (0.9 + r() * 1.1);
        g.fillStyle = '#241d54'; g.fillRect(x - s * 0.07, y, s * 0.14, s); const leaf = g.createRadialGradient(x - s * 0.24, y - s * 0.5, 0, x, y - s * 0.1, s); [[0, '#8a7cc4'], [0.4, '#544d9a'], [1, '#231d54']].forEach(([at, c]) => leaf.addColorStop(at, c)); g.fillStyle = leaf; g.beginPath(); g.ellipse(x, y - s * 0.1, s * 0.62, s * 0.86, 0, 0, TAU); g.fill();
    }
    hill(h * 0.782, u * 1.1, 5, [[0, '#2b2662'], [1, '#231c4e']]);
    // The boards: planks meeting far behind the scenery.
    g.fillStyle = fill(g, [[0, '#5a2f2a'], [0.3, '#8a4d34'], [1, '#c07a45']], 0, floor, 0, h); g.fillRect(0, floor, w, h - floor);
    const vx = w * 0.5, vy = h * 0.34;
    for (let i = -22; i <= 22; i += 1) {
        const x0 = vx + i * w * 0.062, k = (floor - vy) / (h - vy), xt = vx + (x0 - vx) * k;
        g.strokeStyle = fill(g, [[0, 'rgba(48,18,18,.12)'], [1, 'rgba(48,18,18,.42)']], 0, floor, 0, h); g.lineWidth = u * 0.07; g.beginPath(); g.moveTo(xt, floor); g.lineTo(x0, h); g.stroke();
        g.strokeStyle = 'rgba(255,214,150,.16)'; g.beginPath(); g.moveTo(xt + u * 0.1, floor); g.lineTo(x0 + u * 0.16, h); g.stroke();
        if (i % 2) { const x1 = vx + (x0 + w * 0.062 - vx) * k; g.fillStyle = 'rgba(255,196,120,.07)'; g.beginPath(); g.moveTo(xt, floor); g.lineTo(x1, floor); g.lineTo(x0 + w * 0.062, h); g.lineTo(x0, h); g.fill(); }
        const at = floor + (h - floor) * (0.2 + r() * 0.7), kk = (at - vy) / (h - vy); g.strokeStyle = 'rgba(48,18,18,.3)'; g.beginPath(); g.moveTo(vx + (x0 - vx) * kk, at); g.lineTo(vx + (x0 + w * 0.062 - vx) * kk, at); g.stroke();
    }
    for (let i = 0; i < 240; i += 1) { // the grain of the wood runs with the planks
        const x0 = vx + (r() - 0.5) * w * 2.4, a = r(), b = Math.min(1, a + 0.1 + r() * 0.25), at = (t) => { const y = floor + (h - floor) * t, k = (y - vy) / (h - vy); return [vx + (x0 - vx) * k, y]; };
        g.strokeStyle = i % 2 ? 'rgba(70,26,20,.16)' : 'rgba(255,206,140,.12)'; g.lineWidth = u * (0.04 + a * 0.07); g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke();
    }
    glow(g, w * 0.5, h * 1.02, w * 0.42, 'rgba(255,210,140,.26)', 'rgba(255,200,130,0)');
    g.fillStyle = fill(g, [[0, 'rgba(20,8,40,.75)'], [1, 'rgba(20,8,40,0)']], 0, floor, 0, floor + u * 3); g.fillRect(0, floor, w, u * 3);
    g.fillStyle = 'rgba(255,220,160,.5)'; g.fillRect(0, h - u * 0.35, w, u * 0.35);
    const v = g.createRadialGradient(w / 2, h * 0.5, h * 0.35, w / 2, h * 0.5, w * 0.68); v.addColorStop(0, 'rgba(12,6,36,0)'); v.addColorStop(1, 'rgba(12,6,36,.62)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}

/** One half of the great curtain, from the outer edge (x = 0) to the middle. */
export function paintCurtain(canvas, w, h, u, scale = 1, seed = 3) {
    const g = fit(canvas, w, h, scale), hem = h - u * 1.4;
    velvet(g, 0, 0, w, h, { seed, folds: 8 });
    g.fillStyle = fill(g, [[0, 'rgba(18,2,24,.72)'], [0.24, 'rgba(18,2,24,.1)'], [0.62, 'rgba(255,150,190,.05)'], [1, 'rgba(18,2,24,.6)']], 0, 0, 0, h); g.fillRect(0, 0, w, h);
    glow(g, w * 0.96, h * 0.42, w * 0.95, 'rgba(255,190,190,.2)', 'rgba(255,170,190,0)');
    const points = []; for (let x = 0; x <= w; x += u * 0.24) points.push([x, hem - u * 0.55 + Math.sin(x / w * 8 * TAU) * u * 0.24]);
    // A band of gold stars above the hem.
    const r = seeded(seed + 9); g.fillStyle = 'rgba(250,206,110,.85)';
    for (let x = u * 2; x < w; x += u * 4.2) { const s = u * (0.5 + r() * 0.16), y = hem - u * 3.4 + r() * u * 0.3; g.beginPath(); for (let i = 0; i < 10; i += 1) { const a = -Math.PI / 2 + i * TAU / 10, k = i % 2 ? s * 0.44 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
    fringe(g, points, u);
    g.fillStyle = fill(g, [[0, 'rgba(12,0,18,0)'], [1, 'rgba(12,0,18,.5)']], w - u * 1.5, 0, w, 0); g.fillRect(w - u * 1.5, 0, u * 1.5, h);
}

/** The valance: a gilded beam of bulbs and five velvet swags. */
export function paintValance(canvas, w, h, u, scale = 1) {
    const g = fit(canvas, w, h, scale), beam = u * 1.7, n = Math.max(3, Math.round(w / (u * 20))), sw = w / n;
    const curve = (i, depth) => (t) => beam + depth * (1 - Math.pow(2 * t - 1, 2)) + u * 0.6;
    for (let i = 0; i < n; i += 1) {
        const y = curve(i, u * 2.7), x0 = i * sw;
        g.save(); g.beginPath(); g.moveTo(x0, 0); for (let t = 0; t <= 1.001; t += 0.05) g.lineTo(x0 + t * sw, y(t)); g.lineTo(x0 + sw, 0); g.clip();
        g.fillStyle = fill(g, [[0, '#5d1040'], [0.6, '#a82a63'], [1, '#6d1448']], 0, 0, 0, beam + u * 3.5); g.fillRect(x0, 0, sw, h);
        for (let k = 1; k < 6; k += 1) { g.strokeStyle = k % 2 ? 'rgba(40,2,28,.5)' : 'rgba(255,150,190,.26)'; g.lineWidth = u * 0.42; g.beginPath(); for (let t = 0; t <= 1.001; t += 0.05) { const yy = beam + (y(t) - beam) * k / 6; g[t ? 'lineTo' : 'moveTo'](x0 + t * sw, yy); } g.stroke(); }
        g.restore();
        const points = []; for (let t = 0; t <= 1.0001; t += (u * 0.24) / sw) points.push([x0 + t * sw, y(t) - u * 0.1]); fringe(g, points, u * 0.8);
    }
    for (let i = 0; i <= n; i += 1) { // tassels where the swags meet
        const x = i * sw, y = beam + u * 0.3;
        g.fillStyle = fill(g, [[0, '#ffe7a3'], [1, '#c07d1e']], x - u, 0, x + u, 0);
        g.beginPath(); g.arc(x, y + u * 0.5, u * 0.7, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - u * 0.5, y + u); g.lineTo(x + u * 0.5, y + u); g.lineTo(x + u * 0.85, y + u * 3.3); g.lineTo(x - u * 0.85, y + u * 3.3); g.fill();
        g.strokeStyle = 'rgba(122,70,10,.5)'; g.lineWidth = u * 0.08; for (let k = -2; k <= 2; k += 1) { g.beginPath(); g.moveTo(x + k * u * 0.18, y + u * 1.1); g.lineTo(x + k * u * 0.34, y + u * 3.2); g.stroke(); }
    }
    g.fillStyle = fill(g, [[0, '#6b3a0c'], [0.18, '#ffe9a8'], [0.42, '#e0a030'], [0.86, '#8a5010'], [1, '#4c2606']], 0, 0, 0, beam); g.fillRect(0, 0, w, beam);
    g.fillStyle = 'rgba(46,12,30,.8)'; g.fillRect(0, beam * 0.3, w, beam * 0.42);
    const count = Math.round(w / (u * 1.9));
    for (let i = 0; i < count; i += 1) { const x = (i + 0.5) * w / count, y = beam * 0.51; glow(g, x, y, u * 0.95, 'rgba(255,214,120,.6)', 'rgba(255,200,90,0)'); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x, y, u * 0.26, 0, TAU); g.fill(); }
}

/** Shell-shaped footlights along the edge of the boards. */
export function paintFootlights(canvas, w, h, u, scale = 1) {
    const g = fit(canvas, w, h, scale), n = Math.max(5, Math.round(w / (u * 8)));
    for (let i = 0; i < n; i += 1) {
        const x = (i + 0.5) * w / n, y = h;
        glow(g, x, y - u * 0.8, h * 0.95, 'rgba(255,214,130,.5)', 'rgba(255,190,100,0)');
        g.fillStyle = fill(g, [[0, '#ffe6a0'], [0.5, '#d9962c'], [1, '#70400c']], 0, y - u * 1.5, 0, y); g.beginPath(); g.arc(x, y + u * 0.2, u * 1.5, Math.PI, 0); g.fill();
        g.strokeStyle = 'rgba(122,70,14,.34)'; g.lineWidth = u * 0.12; for (let k = 1; k < 6; k += 1) { const a = Math.PI + k * Math.PI / 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * u * 1.5, y + u * 0.2 + Math.sin(a) * u * 1.5); g.stroke(); }
    }
}

let painted = '';
/** Paint the whole theatre for this stage size; does nothing when the size has not changed. */
export function dressTheatre(stage) {
    const w = stage?.clientWidth, h = stage?.clientHeight; if (!w || !h) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.25), key = [w, h, scale].join('x');
    if (painted === key && stage.dataset.dressed) return;
    painted = key; stage.dataset.dressed = '1';
    const u = Math.min(w / 100, h / 56), get = (name) => stage.querySelector('.qs-art--' + name);
    paintScenery(get('scenery'), w, h, scale);
    paintCurtain(get('curtain-l'), Math.ceil(w * 0.52), h, u, scale, 3);
    paintCurtain(get('curtain-r'), Math.ceil(w * 0.52), h, u, scale, 11);
    paintValance(get('valance'), w, Math.ceil(u * 7), u, scale);
    paintFootlights(get('footlights'), w, Math.ceil(u * 4.4), u, scale);
}
let watching = null;
/** Keep the theatre true to the window while the stage is open. */
export function keepTheatreDressed(stage) {
    stopTheatre(); dressTheatre(stage);
    let timer = 0; const onResize = () => { clearTimeout(timer); timer = setTimeout(() => dressTheatre(stage), 180); };
    window.addEventListener('resize', onResize); watching = () => { clearTimeout(timer); window.removeEventListener('resize', onResize); };
}
export function stopTheatre() { watching?.(); watching = null; }
