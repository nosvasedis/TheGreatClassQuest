// features/homeHouse/folkView.js: draws the children in their room. One sheet with every hero cut into its moving parts
// (campHeroes.js), one with the things they play with, everything as small squares in one go. Clear where nobody is.
import { compile, noisePixels } from '../questWorld/travel/travelView.js';
import { PIECE_FS, PIECE_VS } from '../questWorld/travel/travelShaders.js';
import { pageFile } from '../livingPage/pictureFiles.js';

const FLOATS = 20; const MAX = 900; const CELL = 204;
export const HEROES = 4; export const THINGS = 5;
const NAMES = ['football', 'balloon', 'plane', 'book', 'cookie', 'gift', 'butterfly', 'guitar', 'drum', 'rocket', 'teddy', 'kite', 'apple', 'orange', 'strawberry', 'trophy', 'paints', 'notes', 'heart', 'star', 'moon', 'bulb', 'crown', 'flower'];

/** The things' sheet: { canvas, parts: { name: { part, shape } } }. Made once. */
let sheet = null;
const thingsSheet = () => (sheet ||= (async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: CELL * 5, height: CELL * 5 }); const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high'; const parts = {};
    await Promise.all(NAMES.map(async (name, i) => {
        const src = pageFile(name); if (!src) return; const img = new Image(); img.src = src; try { await img.decode(); } catch { return; }
        const k = (CELL - 8) / Math.max(img.naturalWidth, img.naturalHeight); const w = img.naturalWidth * k; const h = img.naturalHeight * k; const x = (i % 5) * CELL + 4; const y = Math.floor(i / 5) * CELL + 4;
        ctx.drawImage(img, x, y, w, h); parts[name] = { part: [x / canvas.width, y / canvas.height, (x + w) / canvas.width, (y + h) / canvas.height], shape: w / h };
    }));
    return { canvas, parts };
})());

/** One for all classes, made while Home rests; `sheet(many, cell)` gives it a new class. Throws where WebGL2 is missing. */
export function createFolkView(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) throw new Error('WebGL2 is not available');
    const piece = compile(gl, PIECE_VS, PIECE_FS); const textures = new Map();
    const hang = (unit, fill, mips, wrap = gl.CLAMP_TO_EDGE) => {
        const t = gl.createTexture(); textures.set(unit, t); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit !== 3); fill(); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    };
    let cell = [1, 1]; let cols = 1; let wide = 1; let high = 1;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); hang(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, noisePixels()), true, gl.REPEAT);
    hang(HEROES, () => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1), false); hang(THINGS, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)), false);
    let things = {}; let gone = false; let stale = false;
    void thingsSheet().then((made) => { if (gone) return; gl.deleteTexture(textures.get(THINGS)); hang(THINGS, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, made.canvas), true); things = made.parts; });
    const data = new Float32Array(MAX * FLOATS); const array = gl.createVertexArray(); gl.bindVertexArray(array); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); [0, 1, 2, 3, 4].forEach((k) => { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); let count = 0; let batches = [];
    const api = {
        canvas,
        /** `many` heroes, each cut into a cell of `size` = [w, h] pixels. */
        sheet(many, size) {
            cell = size; cols = many > 8 ? 3 : 2; wide = cols * cell[0]; high = Math.ceil(many / cols) * cell[1]; if (Math.max(wide, high) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw new Error('The class does not fit on one sheet');
            gl.deleteTexture(textures.get(HEROES)); hang(HEROES, () => gl.texStorage2D(gl.TEXTURE_2D, 3, gl.RGBA8, wide, high), false); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); stale = false; api.clear();
        },
        clear() { gl.clear(gl.COLOR_BUFFER_BIT); },
        /** Puts the n-th hero's cut pictures on the sheet and says where each part now is. */
        lay(n, made) {
            const x = (n % cols) * cell[0]; const y = Math.floor(n / cols) * cell[1]; gl.activeTexture(gl.TEXTURE0 + HEROES); gl.bindTexture(gl.TEXTURE_2D, textures.get(HEROES)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, made.canvas); stale = true;
            return Object.fromEntries(Object.entries(made.spots).map(([name, [u, v, w, h, ...at]]) => [name, { part: [(x + u) / wide, (y + v) / high, (x + u + w) / wide, (y + v + h) / high], at }]));
        },
        /** One square, in the scene's pixels. kind: 3 a picture, 2 a soft glow or shadow, 5 a sparkle. */
        add({ x, y, w, h, turn = 0, kind = 3, part = [0, 0, 1, 1], tint = [1, 1, 1, 1], plane = [1, 0, 0, 1], seed = 0, from = null }) {
            if (count >= MAX || tint[3] <= 0.004) return; const last = batches.at(-1);
            if (!last || (from !== null && last.from !== null && last.from !== from)) batches.push({ from, at: count }); else if (last.from === null) last.from = from;
            const o = count * FLOATS; data[o] = x; data[o + 1] = y; data[o + 2] = 0; data[o + 3] = seed; data[o + 4] = w; data[o + 5] = h; data[o + 6] = turn; data[o + 7] = kind; data.set(part, o + 8); data.set(tint, o + 12); data.set(plane, o + 16); count += 1;
        },
        /** One of the things by its name, `h` high. */
        thing(name, { x, y, h, turn = 0, tint, plane }) { const t = things[name]; if (t) api.add({ x, y, w: h * Math.min(1.3, t.shape), h: h * Math.min(1.3, t.shape) / t.shape, turn, tint, plane, part: t.part, from: THINGS }); },
        draw(width, height, sharp, t, lay) {
            const w = Math.round(width * sharp); const h = Math.round(height * sharp); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
            if (stale) { stale = false; gl.activeTexture(gl.TEXTURE0 + HEROES); gl.bindTexture(gl.TEXTURE_2D, textures.get(HEROES)); gl.generateMipmap(gl.TEXTURE_2D); }
            count = 0; batches = []; lay(api); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); if (!count) return;
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * FLOATS); gl.useProgram(piece.program); const u = (n) => piece.at(n);
            gl.uniform3f(u('uEye'), 0, 0, 0); gl.uniform2f(u('uMiddle'), 0, 0); gl.uniform3f(u('uFrame'), 1, width, height); gl.uniform1i(u('uNoise'), 3); gl.uniform1f(u('uT'), t); gl.uniform3f(u('uAir'), 1, 1, 1); gl.uniform2f(u('uGust'), t, 1); gl.uniform1f(u('uFlash'), 0);
            batches.forEach((b, i) => { const n = (batches[i + 1]?.at ?? count) - b.at; const unit = b.from ?? THINGS; gl.uniform1i(u('uAtlas'), unit); gl.uniform1i(u('uHeroes'), unit); [0, 1, 2, 3, 4].forEach((k) => gl.vertexAttribPointer(k, 4, gl.FLOAT, false, FLOATS * 4, (b.at * FLOATS + k * 4) * 4)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); });
        },
        destroy() { gone = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
    return api;
}
