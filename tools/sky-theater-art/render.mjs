// tools/sky-theater-art/render.mjs — sculpts the Sky Theater's visitors offline and packs each loop
// into a sheet: assets/sky-theater/<name>-day.webp and <name>-night.webp. The size of every sheet is
// written to features/skyTheater/sheets.mjs. Needs a graphics card.
//   node tools/sky-theater-art/render.mjs [name …]      no name = everybody
//   node tools/sky-theater-art/render.mjs --look=<file.png> [name …]   four frames each, one picture, nothing saved
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HEAD, TAIL } from './kit.mjs';
import { CAST } from './cast.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');
const OUT = `${root}assets/sky-theater/`;
const SHEETS = `${root}features/skyTheater/sheets.mjs`;
const UNIT = 76; // pixels per unit of clay; the biggest header needs about 60
const COLS = 6;

const args = process.argv.slice(2);
const look = args.find((a) => a.startsWith('--look='))?.slice(7);
const names = args.filter((a) => !a.startsWith('--'));
const wanted = names.length ? names : Object.keys(CAST);
const rad = (d) => (d * Math.PI) / 180;

// The ufo's dome is glass: a sheen laid over whatever is inside.
const withGlass = (glsl) => (glsl.includes('GLASS') ? TAIL.replace('if (!hit) { o = vec4(0); return; }', `
  float gt = 0.; bool gh = false; for (int i = 0; i < 90; i++) { float d = glass(VIEW * (ro + rd * gt)); if (d < .001) { gh = true; break; } gt += d * .7; if (gt > 6.) break; }
  vec4 pane = vec4(0); if (gh && (!hit || gt < t)) { vec3 q = VIEW * (ro + rd * gt); vec2 e = vec2(.002, 0); vec3 gn = normalize(vec3(glass(q + e.xyy) - glass(q - e.xyy), glass(q + e.yxy) - glass(q - e.yxy), glass(q + e.yyx) - glass(q - e.yyx))) * VIEW; float f = pow(1. - max(gn.z, 0.), 2.); float gl = smoothstep(.93, .97, dot(gn, normalize(vec3(-.5, .55, .7)))); pane = vec4(mix(vec3(.72, .92, 1.), vec3(1), max(gl, f * .6)), .16 + .6 * f + .75 * gl); }
  if (!hit) { o = vec4(pane.rgb, min(1., pane.a)); return; }`).replace('o = vec4(col, 1.);', 'o = vec4(mix(col, pane.rgb, min(1., pane.a)), 1.);') : TAIL);

const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog'] });
const page = await browser.newPage();
await page.evaluate(() => {
    const c = new OffscreenCanvas(8, 8);
    const gl = c.getContext('webgl2', { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const SS = 4;
    window.sculpt = async ({ fs, n, turn, view, night, unit, cols, pick, type }) => {
        const p = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, fs]]) {
            const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
            gl.attachShader(p, sh);
        }
        gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        gl.useProgram(p);
        const U = (k) => gl.getUniformLocation(p, k);
        const h = Math.round(view[2] * 2 * unit); const w = Math.round(h * 1.35);
        c.width = w * SS; c.height = h * SS; gl.viewport(0, 0, c.width, c.height);
        gl.uniform2f(U('uRes'), c.width, c.height); gl.uniform3f(U('uView'), ...view); gl.uniform2f(U('uTurn'), ...turn); gl.uniform1f(U('uNight'), night ? 1 : 0);
        const frames = []; let x0 = w; let y0 = h; let x1 = 0; let y1 = 0;
        for (const i of pick || Array.from({ length: n }, (_, k) => k)) {
            gl.uniform1f(U('uT'), i / n); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
            const half = new OffscreenCanvas(w * 2, h * 2); const hg = half.getContext('2d'); hg.imageSmoothingQuality = 'high'; hg.drawImage(c, 0, 0, w * 2, h * 2);
            const f = new OffscreenCanvas(w, h); const g = f.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(half, 0, 0, w, h);
            const d = g.getImageData(0, 0, w, h).data;
            for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (d[(y * w + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            frames.push(f);
        }
        const clipped = x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1;
        x0 -= 1; y0 -= 1; const fw = x1 - x0 + 2; const fh = y1 - y0 + 2;
        const cs = Math.min(cols, frames.length);
        const sheet = new OffscreenCanvas(cs * fw, Math.ceil(frames.length / cs) * fh); const g = sheet.getContext('2d');
        frames.forEach((f, i) => g.drawImage(f, x0, y0, fw, fh, (i % cs) * fw, Math.floor(i / cs) * fh, fw, fh));
        const bytes = new Uint8Array(await (await sheet.convertToBlob({ type, quality: 0.84 })).arrayBuffer());
        let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
        // Where the model's own centre lies inside the frame, in pixels.
        return { data: btoa(s), clipped, fw, fh, ox: w / 2 - view[0] * unit - x0, oy: h / 2 + view[1] * unit - y0 };
    };
});

const paint = (name, night, extra = {}) => {
    const v = CAST[name];
    return page.evaluate((o) => window.sculpt(o), { fs: HEAD + v.glsl + withGlass(v.glsl), n: v.n, turn: v.turn.map(rad), view: v.view, night, unit: UNIT, cols: COLS, type: 'image/webp', ...extra });
};

try {
    if (look) {
        const cells = [];
        for (const name of wanted) {
            try { for (const night of [false, true]) { const n = CAST[name].n; const r = await paint(name, night, { unit: 100, pick: night ? [0, Math.round(n / 2)] : [0, Math.round(n / 4), Math.round((n * 3) / 4)], type: 'image/png' }); if (r.clipped) console.log(name, 'touches the edge of its frame'); cells.push([name, night, r.data]); } } catch (e) { console.log(name, String(e.message).slice(0, 900)); }
        }
        await page.setViewportSize({ width: 1500, height: 400 });
        await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:3fr 2fr 3fr 2fr;font:12px sans-serif">${cells.map(([n, night, d]) => `<div style="background:linear-gradient(90deg,${night ? '#1e1b4b,#3d3a92' : '#89e7fe,#7ab4ff'});padding:4px"><img style="height:150px;max-width:100%;object-fit:contain" src="data:image/png;base64,${d}"><br>${n}</div>`).join('')}</body>`);
        await page.screenshot({ path: look, fullPage: true });
    } else {
        mkdirSync(OUT, { recursive: true });
        let sheets = {};
        try { sheets = JSON.parse(readFileSync(SHEETS, 'utf8').match(/SHEETS = (\{[\s\S]*?\n\});/)[1]); } catch { /* first run */ }
        for (const name of wanted) {
            const row = {};
            for (const night of [false, true]) {
                const r = await paint(name, night); const bytes = Buffer.from(r.data, 'base64'); const key = night ? 'night' : 'day';
                if (r.clipped) console.log(name, 'touches the edge of its frame');
                writeFileSync(`${OUT}${name}-${key}.webp`, bytes); row[key] = [r.fw, r.fh, r.ox, r.oy].map((x) => +x.toFixed(1));
                console.log(name, key, `${(bytes.length / 1024).toFixed(0)} KB`);
            }
            sheets[name] = { n: CAST[name].n, cols: Math.min(COLS, CAST[name].n), ...row };
        }
        const rows = Object.keys(CAST).filter((k) => sheets[k]).map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(sheets[k])}`).join(',\n');
        writeFileSync(SHEETS, `// features/skyTheater/sheets.mjs — written by tools/sky-theater-art/render.mjs; do not edit by hand.\n// n frames in rows of cols; day / night: [frame width, frame height, centre x, centre y] in pixels.\nexport const UNIT = ${UNIT};\nexport const SHEETS = {\n${rows}\n};\n`);
    }
} finally { await browser.close(); }
