// tools/familiar-art/studio.mjs — draws one layer of a creature offline in headless Chromium. Each layer comes
// back as three pictures, so the app can paint it in any child's colours: the light that falls on it, how
// much of each colour every spot takes, and what never changes (nose, gold, sparkle).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');

export async function openStudio() {
    const browser = await chromium.launch({ args: [`--use-angle=${process.env.ANGLE || 'vulkan'}`, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog'] });
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() !== 'log' && !/GPU stall/.test(m.text())) console.log('[studio]', m.text().slice(0, 1500)); });
    await page.evaluate(() => {
        const vs = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
        const gl = document.createElement('canvas').getContext('webgl2', { antialias: false });
        gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const TILE = 256; const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        for (let i = 0; i < 3; i++) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TILE, TILE, 0, gl.RGBA, gl.FLOAT, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); }
        gl.drawBuffers([0, 1, 2].map((i) => gl.COLOR_ATTACHMENT0 + i)); gl.viewport(0, 0, TILE, TILE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        const programs = {}; const layers = new Map(); const px = new Float32Array(TILE * TILE * 4);
        window.compile = (name, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(sh); const line = +(/ERROR: \d+:(\d+)/.exec(log)?.[1] || 0); throw new Error(`${log.slice(0, 600)}\n>> ${s.split('\n')[line - 1]?.slice(0, 700)}`); } gl.attachShader(p, sh); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); programs[name] = p; };
        /** Paints w×h with aa² samples and keeps the cropped result under `key`. Returns its place, or null when nothing shows. */
        window.draw = ({ key, program, w, h, aa, u, box }) => {
            const p = programs[program]; gl.useProgram(p); const L = (n) => gl.getUniformLocation(p, n);
            for (const [k, x] of Object.entries(u.i || {})) if (L(k)) gl.uniform1i(L(k), x); for (const [k, x] of Object.entries(u.f || {})) gl.uniform1f(L(k), x);
            // A quick small look first, so only the squares with something in them are painted properly.
            const K = 8; const sw = Math.ceil(w / K); const sh = Math.ceil(h / K);
            gl.uniform2f(L('uRes'), w / K, h / K); gl.uniform1f(L('uUnit'), u.f.uUnit / K); gl.uniform4f(L('uTile'), 0, 0, 0, 0); gl.uniform2f(L('uJitter'), 0, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, sw, sh); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
            gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, sw, sh, gl.RGBA, gl.FLOAT, px); let bx0 = sw; let by0 = sh; let bx1 = -1; let by1 = -1;
            for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (px[(y * sw + x) * 4 + 3] > 0) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
            if (bx1 < 0) return null; let X0 = Math.max(0, (bx0 - 2) * K); let Y0 = Math.max(0, (by0 - 2) * K); let X1 = Math.min(w, (bx1 + 3) * K); let Y1 = Math.min(h, (by1 + 3) * K);
            if (box) { X0 = box[0]; X1 = box[0] + box[2]; Y0 = h - box[1] - box[3]; Y1 = h - box[1]; }
            gl.uniform1f(L('uUnit'), u.f.uUnit); gl.uniform2f(L('uRes'), w, h); gl.enable(gl.SCISSOR_TEST);
            const sum = [0, 1, 2].map(() => new Float32Array(w * h * 4)); let x0 = w; let y0 = h; let x1 = -1; let y1 = -1;
            for (let ty = Y0; ty < Y1; ty += TILE) for (let tx = X0; tx < X1; tx += TILE) {
                gl.scissor(0, 0, TILE, TILE);
                gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(L('uTile'), tx, ty, 0, 0); gl.scissor(0, 0, Math.min(TILE, X1 - tx), Math.min(TILE, Y1 - ty));
                for (let s = 0; s < aa * aa; s++) { gl.uniform2f(L('uJitter'), ((s % aa) + 0.5) / aa - 0.5, (Math.floor(s / aa) + 0.5) / aa - 0.5); gl.drawArrays(gl.TRIANGLES, 0, 3); if (s % 2) gl.flush(); }
                for (let i = 0; i < 3; i++) {
                    gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.readPixels(0, 0, TILE, TILE, gl.RGBA, gl.FLOAT, px);
                    for (let y = 0; y < TILE && ty + y < h; y++) for (let x = 0; x < TILE && tx + x < w; x++) { const o = ((h - 1 - ty - y) * w + tx + x) * 4; const q = (y * TILE + x) * 4; for (let c = 0; c < 4; c++) sum[i][o + c] = px[q + c] / (aa * aa); if (!i && px[q + 3] > 0.01 * aa * aa) { const X = tx + x; const Y = h - 1 - ty - y; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
                }
            }
            gl.disable(gl.SCISSOR_TEST); if (x1 < x0) return null;
            x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1); if (box) { x0 = box[0]; y0 = box[1]; x1 = x0 + box[2] - 1; y1 = y0 + box[3] - 1; }
            const cw = x1 - x0 + 1; const ch = y1 - y0 + 1; const out = [0, 1, 2].map(() => new Uint8ClampedArray(cw * ch * 4));
            for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
                const o = ((y + y0) * w + x + x0) * 4; const q = (y * cw + x) * 4; const a = sum[0][o + 3]; const ws = sum[1][o + 3];
                for (let c = 0; c < 3; c++) { out[0][q + c] = a ? 255 * Math.sqrt(sum[0][o + c] / a / 1.8) : 0; out[1][q + c] = ws > 1e-5 ? 255 * sum[1][o + c] / ws : (c ? 0 : 255); out[2][q + c] = a ? 255 * Math.sqrt(Math.min(1, sum[2][o + c] / a)) : 0; }
                out[0][q + 3] = 255 * a; out[1][q + 3] = 255; out[2][q + 3] = 255;
            }
            layers.set(key, { w: cw, h: ch, out }); return { x: x0, y: y0, w: cw, h: ch };
        };
        /** A whole picture in one go (the places the familiars live in). */
        window.scene = async ({ program, w, h, aa, u, quality }) => {
            const p = programs[program]; gl.useProgram(p); const L = (n) => gl.getUniformLocation(p, n); for (const [k, x] of Object.entries(u.i)) if (L(k)) gl.uniform1i(L(k), x); for (const [k, x] of Object.entries(u.f)) gl.uniform1f(L(k), x); gl.uniform2f(L('uRes'), w, h);
            const out = new ImageData(w, h); const S = 128; const part = new Float32Array(S * S * 4); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, S, S); gl.clearColor(0, 0, 0, 0); gl.readBuffer(gl.COLOR_ATTACHMENT0);
            for (let ty = 0; ty < h; ty += S) for (let tx = 0; tx < w; tx += S) { gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(L('uTile'), tx, ty, 0, 0); for (let i = 0; i < aa * aa; i++) { gl.uniform2f(L('uJitter'), ((i % aa) + 0.5) / aa - 0.5, (Math.floor(i / aa) + 0.5) / aa - 0.5); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
                gl.readPixels(0, 0, S, S, gl.RGBA, gl.FLOAT, part); for (let y = 0; y < Math.min(S, h - ty); y++) for (let x = 0; x < Math.min(S, w - tx); x++) { const a = (y * S + x) * 4; const b = ((h - 1 - ty - y) * w + tx + x) * 4; for (let c = 0; c < 3; c++) out.data[b + c] = part[a + 3] ? (part[a + c] / part[a + 3]) * 255 + Math.random() * 0.8 : 0; out.data[b + 3] = (part[a + 3] / (aa * aa)) * 255; } }
            gl.disable(gl.SCISSOR_TEST); const cv = new OffscreenCanvas(w, h); cv.getContext('2d').putImageData(out, 0, 0); const b = new Uint8Array(await (await cv.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let s = ''; for (let j = 0; j < b.length; j += 32768) s += String.fromCharCode(...b.subarray(j, j + 32768)); return btoa(s);
        };
        /** Three marks (drawn over the same box) as the red, green and blue of one picture. */
        window.merge = ({ key, from, w, h }) => { const out = new Uint8ClampedArray(w * h * 4); from.forEach((k, c) => { const l = k && layers.get(k); if (l) for (let i = 0; i < w * h; i++) out[i * 4 + c] = (l.out[0][i * 4] * l.out[0][i * 4 + 3]) / 255; }); for (let i = 0; i < w * h; i++) out[i * 4 + 3] = 255; layers.set(key, { w, h, mask: true, out: [out] }); };
        /** Where the rig's own places are on the picture plane. */
        window.pins = ({ program, u }) => { const p = programs[program]; gl.useProgram(p); const L = (n) => gl.getUniformLocation(p, n); for (const [k, x] of Object.entries(u.i)) if (L(k)) gl.uniform1i(L(k), x); for (const [k, x] of Object.entries(u.f)) gl.uniform1f(L(k), x); gl.uniform1i(L('uWear'), -1); gl.uniform4f(L('uTile'), 0, 0, 0, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 8, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, 8, 1, gl.RGBA, gl.FLOAT, px); return Object.fromEntries(['neck', 'top', 'tail', 'wingN', 'wingF', 'eyes', 'hipF', 'hipB'].map((n, i) => [n, [px[i * 4], px[i * 4 + 1]]])); };
        /** One file: the light, the colours and the unchanging part under each other; marks sit in the light's band. */
        window.sheet = async ({ keys, width, scales, quality }) => {
            const items = keys.map((k) => ({ k, l: layers.get(k), s: scales[k] || 1 })).filter((x) => x.l).map((x) => ({ ...x, W: Math.max(2, Math.round(x.l.w * x.s)), H: Math.max(2, Math.round(x.l.h * x.s)) }));
            const place = (list, W) => { let x = 0; let y = 0; let row = 0; for (const it of [...list].sort((a, b) => b.H - a.H)) { if (x + it.W > W) { x = 0; y += row + 2; row = 0; } it.x = x; it.y = y; x += it.W + 2; row = Math.max(row, it.H); } return y + row; };
            width = Math.max(width, ...items.map((it) => it.W)); const skins = items.filter((it) => !it.l.mask); const masks = items.filter((it) => it.l.mask); const band = place(skins, width) + 2; const deep = masks.length ? place(masks, width) : 0;
            const H = band * 3 + deep; const cv = new OffscreenCanvas(width, H); const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#f00'; g.fillRect(0, band, width, band); g.fillStyle = '#000'; g.fillRect(0, band * 2, width, H - band * 2);
            const put = (out, it, y) => { const c = new OffscreenCanvas(it.l.w, it.l.h); c.getContext('2d').putImageData(new ImageData(out, it.l.w, it.l.h), 0, 0); g.drawImage(c, it.x, y, it.W, it.H); };
            for (const it of skins) for (let i = 0; i < 3; i++) put(it.l.out[i], it, it.y + band * i); for (const it of masks) put(it.l.out[0], it, it.y + band * 3);
            const b = new Uint8Array(await (await cv.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let s = ''; for (let j = 0; j < b.length; j += 32768) s += String.fromCharCode(...b.subarray(j, j + 32768));
            return { file: btoa(s), w: width, h: band, at: Object.fromEntries(items.map((it) => [it.k, [it.x, it.l.mask ? it.y + band * 3 : it.y, it.W, it.H]])) };
        };
        /** Paints layers (bottom first) in the given colours, for the contact sheets. */
        window.proof = async ({ w, h, list }) => {
            const cv = new OffscreenCanvas(w, h); const g = cv.getContext('2d'); const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
            for (const { key, x, y, tint, mask } of list) { const l = layers.get(key); if (!l) continue; const T = tint.map(lin); const im = new ImageData(l.w, l.h);
                for (let i = 0; i < l.w * l.h * 4; i += 4) { const W = [l.out[1][i] / 255, l.out[1][i + 1] / 255, l.out[1][i + 2] / 255]; W.push(Math.max(0, 1 - W[0] - W[1] - W[2])); const c = [0, 1, 2].map((k) => { const L = (l.out[0][i + k] / 255) ** 2 * 1.8; const F = (l.out[2][i + k] / 255) ** 2; return (W[0] * T[0][k] + W[1] * T[1][k] + W[2] * T[2][k] + W[3] * T[3][k]) * L + F; });
                    const m = 1.06 / (1 + Math.max(...c) * 0.16); const d = c.map((v) => Math.min(1, v * m) ** (1 / 2.2)); const gr = d[0] * 0.3 + d[1] * 0.59 + d[2] * 0.11; for (let k = 0; k < 3; k++) im.data[i + k] = 255 * (gr + (d[k] - gr) * 1.12); im.data[i + 3] = mask ? l.out[0][i + 3] * (l.out[0][i] / 255) ** 1 : l.out[0][i + 3]; }
                const c = new OffscreenCanvas(l.w, l.h); c.getContext('2d').putImageData(im, 0, 0); g.drawImage(c, x, y); }
            const b = new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let j = 0; j < b.length; j += 32768) s += String.fromCharCode(...b.subarray(j, j + 32768)); return btoa(s);
        };
        window.forget = () => layers.clear();
    });
    const call = (name) => (arg) => page.evaluate(([n, a]) => window[n](a), [name, arg]);
    return { compile: (n, s) => page.evaluate(([a, b]) => window.compile(a, b), [n, s]), draw: call('draw'), sheet: call('sheet'), scene: call('scene'), merge: call('merge'), pins: call('pins'), forget: call('forget'), proof: async (a) => Buffer.from(await call('proof')(a), 'base64'), close: () => browser.close() };
}
