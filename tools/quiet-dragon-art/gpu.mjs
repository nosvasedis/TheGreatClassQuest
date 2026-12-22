// tools/quiet-dragon-art/gpu.mjs — draws a full-screen shader offline in headless Chromium and saves pictures.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(`${root}package.json`)('playwright');

export async function openStudio() {
    const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog'] });
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() !== 'log' && !/GPU stall/.test(m.text())) console.log('[studio]', m.text().slice(0, 1500)); });
    await page.evaluate(() => {
        const vs = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
        const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { antialias: false, premultipliedAlpha: false }); gl.getExtension('EXT_color_buffer_float');
        console.log(gl.getParameter(gl.VERSION)); const programs = {};
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const TILE = 400; const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TILE, TILE, 0, gl.RGBA, gl.FLOAT, null); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, TILE, TILE);
        window.compile = (name, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); programs[name] = p; };
        /** Renders w×h with aa² samples; returns { x, y, w, h, webp } cropped to what was painted. */
        window.draw = async ({ program, w, h, aa, u, crop = true, quality = 0.88, type = 'image/webp', outW = w }) => {
            const p = programs[program]; gl.useProgram(p); const L = (n) => gl.getUniformLocation(p, n);
            for (const [k, x] of Object.entries(u.i || {})) gl.uniform1i(L(k), x); for (const [k, x] of Object.entries(u.f || {})) gl.uniform1f(L(k), x); for (const [k, x] of Object.entries(u.v4 || {})) gl.uniform4fv(L(k), x); for (const [k, x] of Object.entries(u.v3 || {})) gl.uniform3fv(L(k), x); for (const [k, x] of Object.entries(u.m3 || {})) gl.uniformMatrix3fv(L(k), false, x);
            gl.uniform2f(L('uRes'), w, h); const out = new Uint8ClampedArray(w * h * 4); const px = new Float32Array(TILE * TILE * 4); let x0 = w; let y0 = h; let x1 = 0; let y1 = 0;
            for (let ty = 0; ty < h; ty += TILE) for (let tx = 0; tx < w; tx += TILE) {
                gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const acc = new Float32Array(TILE * TILE * 4);
                for (let s = 0; s < aa * aa; s++) { gl.uniform4f(L('uTile'), tx, ty, 0, 0); gl.uniform2f(L('uJitter'), ((s % aa) + 0.5) / aa - 0.5, (Math.floor(s / aa) + 0.5) / aa - 0.5); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, TILE, TILE, gl.RGBA, gl.FLOAT, px); for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; acc[i] += px[i] * a; acc[i + 1] += px[i + 1] * a; acc[i + 2] += px[i + 2] * a; acc[i + 3] += a; } }
                for (let y = 0; y < TILE && ty + y < h; y++) for (let x = 0; x < TILE && tx + x < w; x++) { const i = (y * TILE + x) * 4; const a = acc[i + 3]; if (a <= 0) continue; const X = tx + x; const Y = h - 1 - (ty + y); const o = (Y * w + X) * 4; out[o] = 255 * acc[i] / a; out[o + 1] = 255 * acc[i + 1] / a; out[o + 2] = 255 * acc[i + 2] / a; out[o + 3] = 255 * a / (aa * aa); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
            }
            if (!crop) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; } if (x1 < x0) return null;
            x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w - 1, x1 + 2); y1 = Math.min(h - 1, y1 + 2);
            const full = new OffscreenCanvas(w, h); full.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0); const k = outW / w; const cw = x1 - x0 + 1; const ch = y1 - y0 + 1; const cv = new OffscreenCanvas(Math.round(cw * k), Math.round(ch * k)); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(full, x0, y0, cw, ch, 0, 0, cv.width, cv.height);
            const b = new Uint8Array(await (await cv.convertToBlob({ type, quality })).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
            return { x: x0 / w, y: y0 / h, w: cw / w, h: ch / h, data: btoa(s) };
        };
    });
    return { compile: (n, s) => page.evaluate(([a, b]) => window.compile(a, b), [n, s]), draw: async (o) => { const r = await page.evaluate((x) => window.draw(x), o); return r && { ...r, data: Buffer.from(r.data, 'base64') }; }, close: () => browser.close() };
}
