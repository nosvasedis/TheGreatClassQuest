/**
 * The travelling view of the Quest World, drawn.
 *
 * One painting and one small drawing surface: the land is a single textured sheet laid on its relief
 * (travelCamera.mjs), the road's light a ribbon, and every small moving thing (clouds, birds, sails, flags, smoke,
 * fires, leaves, the heroes round their campfires) one quad in one batch. So a frame costs about the same however alive
 * the land is. Rain, snow, fog and the light inside the Portal are one more sheet of glass before the eye.
 */
import { GLASS_FS, GLASS_VS, LAND_FS, LAND_VS, PASS_FS, PIECE_FS, PIECE_VS, ROAD_FS, ROAD_VS, SKY_FS, SKY_VS } from './travelShaders.js';
import { PAINTED } from './travelCamera.mjs';
import { PORTAL, pointAtProgress } from '../worldGeometry.mjs';

const MAX_PIECES = 1800;
const PIECE_FLOATS = 20;

export function compile(gl, vs, fs) {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const found = new Map();
    return { program, at: (name) => { if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name)); return found.get(name); } };
}

/** Soft, seamless noise, 128 × 128. */
export function noisePixels(size = 128) {
    const values = new Float32Array(size * size);
    let seed = 91; const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    [[8, 0.5], [16, 0.28], [32, 0.15], [64, 0.07]].forEach(([cells, weight]) => {
        const grid = Float32Array.from({ length: cells * cells }, rand);
        for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
            const u = (x / size) * cells; const v = (y / size) * cells; const i = Math.floor(u); const j = Math.floor(v);
            const s = (t) => t * t * (3 - 2 * t); const a = s(u - i); const b = s(v - j); const g = (p, q) => grid[(q % cells) * cells + (p % cells)];
            values[y * size + x] += weight * ((g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b);
        }
    });
    return Uint8Array.from(values, (v) => Math.max(0, Math.min(255, Math.round(((v - 0.5) * 1.5 + 0.5) * 255))));
}

export function createTravelView({ canvas, picture, relief, atlas, look, skyWay }) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    const land = compile(gl, LAND_VS, LAND_FS); const sky = compile(gl, SKY_VS, SKY_FS);
    const road = compile(gl, ROAD_VS, ROAD_FS); const piece = compile(gl, PIECE_VS, PIECE_FS);
    const glass = compile(gl, GLASS_VS, GLASS_FS); const tunnel = compile(gl, GLASS_VS, PASS_FS);

    const texture = (unit, fill, { mips = false, repeat = false } = {}) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        fill();
        if (mips) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        return t;
    };
    let gone = false;
    /** A big picture goes to the graphics card a strip per frame, so that nothing on the page stops for it. Null if the view closed meanwhile. */
    const inStrips = async (source) => {
        const { width, height } = source; const rows = Math.max(64, Math.round(640000 / width)); let t = null;
        for (let y = 0; y < height; y += rows) {
            const strip = await createImageBitmap(source, 0, y, width, Math.min(rows, height - y));
            await new Promise((done) => { setTimeout(done, 12); });
            if (gone || gl.isContextLost()) { strip.close(); return null; }
            if (!t) t = texture(7, () => gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(width, height))), gl.RGBA8, width, height));
            gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, strip); strip.close();
        }
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.bindTexture(gl.TEXTURE_2D, null);
        return t;
    };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const paint = (source) => () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    let landTexture = texture(0, paint(picture), { mips: true }); let nextTexture = null; let skyTexture = null; let heroTexture = null;
    texture(2, paint(atlas), { mips: true });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, relief.width, relief.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, relief.moves));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, noisePixels()), { mips: true, repeat: true });

    const buffer = (kind, data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
    const slot = (index, size, stride, offset, each = 0) => { gl.enableVertexAttribArray(index); gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4); gl.vertexAttribDivisor(index, each); };

    // ── The sheet ──
    const W = relief.columns + 1; const H = relief.rows + 1;
    const stops = Array.from({ length: 101 }, (_, p) => ({ p, ...pointAtProgress(p) }));
    const spots = new Float32Array(W * H * 4);
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
        const x = PAINTED[0] + (i / relief.columns) * PAINTED[2]; const y = PAINTED[1] + (j / relief.rows) * PAINTED[3];
        // How far along the road this land lies: the stretches near it, the nearest counting most.
        let sum = 0; let weight = 0;
        for (const s of stops) { const k = 1 / (1 + ((s.x - x) ** 2 + ((s.y - y) * 1.35) ** 2) / 900) ** 2.4; sum += k * s.p; weight += k; }
        // The Portal is the goal: its light is seen from everywhere, however far the road still is.
        const goal = Math.min(1, Math.max(0, (Math.hypot(x - PORTAL.x - 6, (y - PORTAL.y - 40) * 0.9) - 105) / 75));
        spots.set([x, y, relief.depth[j * W + i], (sum / weight) * goal], (j * W + i) * 4);
    }
    const index = new Uint32Array(relief.columns * relief.rows * 6);
    let n = 0;
    for (let j = 0; j < relief.rows; j += 1) for (let i = 0; i < relief.columns; i += 1) { const a = j * W + i; index.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], n); n += 6; }
    const sheet = gl.createVertexArray(); gl.bindVertexArray(sheet);
    buffer(gl.ARRAY_BUFFER, spots); slot(0, 4, 4, 0); buffer(gl.ELEMENT_ARRAY_BUFFER, index);

    // ── The road ──
    const layRibbon = (from, to, half, pointAt, depthAt) => {
        const ribbon = []; let length = 0; let before = null;
        for (let i = 0; i <= 520; i += 1) {
            const p = from + (i / 520) * (to - from); const at = pointAt(p);
            if (before) length += Math.hypot(at.x - before.x, at.y - before.y);
            before = at;
            const d = depthAt(at.x, at.y);
            [-1, 1].forEach((side) => ribbon.push(at.x + at.normalX * half * side, at.y + at.normalY * half * side, d, p, side, length));
        }
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        buffer(gl.ARRAY_BUFFER, new Float32Array(ribbon)); slot(0, 4, 6, 0); slot(1, 2, 6, 4);
        return { vao, count: ribbon.length / 6 };
    };
    const ways = { land: layRibbon(0, 100, 9.5, pointAtProgress, relief.at), sky: skyWay && layRibbon(100, 200, 13, skyWay.pointAt, () => skyWay.depth) };

    // ── The small pieces ──
    const pieces = new Float32Array(MAX_PIECES * PIECE_FLOATS);
    const small = gl.createVertexArray(); gl.bindVertexArray(small);
    const pieceBuffer = buffer(gl.ARRAY_BUFFER, pieces, gl.DYNAMIC_DRAW);
    const point = (from) => { gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuffer); [0, 1, 2, 3, 4].forEach((k) => slot(k, 4, PIECE_FLOATS, from * PIECE_FLOATS + k * 4, 1)); };
    const empty = gl.createVertexArray();

    let count = 0;
    /** One small thing. `depth` 0 = drawn straight on the glass, in screen pixels. */
    const add = ({ x, y, depth, w, h, turn = 0, kind = 0, part = [0, 0, 1, 1], tint = [1, 1, 1, 1], plane = [1, 0, 0, 1], seed = 0 }) => {
        if (count >= MAX_PIECES || tint[3] <= 0.004) return;
        const o = count * PIECE_FLOATS;
        pieces[o] = x; pieces[o + 1] = y; pieces[o + 2] = depth; pieces[o + 3] = seed; pieces[o + 4] = w; pieces[o + 5] = h; pieces[o + 6] = turn; pieces[o + 7] = kind;
        pieces.set(part, o + 8); pieces.set(tint, o + 12); pieces.set(plane, o + 16);
        count += 1;
    };
    const set = (p, l) => {
        gl.useProgram(p.program);
        gl.uniform3fv(p.at('uEye'), l.eye); gl.uniform2fv(p.at('uMiddle'), l.middle); gl.uniform3f(p.at('uFrame'), l.scale, l.width, l.height);
    };

    return {
        gl, add,
        /** The Crystal Sky's pictures (travelSky.js), once they are ready. */
        async hangSky(source) { const t = await inStrips(source); if (!t) return false; gl.deleteTexture(skyTexture); skyTexture = t; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); return true; },
        /** The same land in another light: it waits beside the one that hangs (`mix` 0–1 in draw) … */
        async ready(source) { const t = await inStrips(source); if (!t) return false; gl.deleteTexture(nextTexture); nextTexture = t; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); return true; },
        /** … and takes its place. */
        change() { if (!nextTexture) return; gl.deleteTexture(landTexture); landTexture = nextTexture; nextTexture = null; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, landTexture); },
        /** The sheet the heroes' pictures lie on, and one hero's own place on it. */
        openHeroes(width, height) { gl.deleteTexture(heroTexture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); heroTexture = texture(6, () => gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, width, height), { mips: true }); },
        layHero(source, x, y) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, heroTexture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); },
        /** `behind()` and `before()` add the pieces that pass behind and in front of the land. */
        draw(l, { t, place = 'land', reached = 100, road: shown = 1, calm = false, sharp = 1, lite = false, mix = 0, gust = [t, 1], flash = 0, bolt = null, drift = [0, 0], dusk = null, lit = null, pass = null, behind, before: inFront }) {
            const w = Math.round(l.width * sharp); const h = Math.round(l.height * sharp);
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
            gl.viewport(0, 0, w, h);
            count = 0; behind?.(); const split = count; inFront?.();
            gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pieces, 0, count * PIECE_FLOATS);
            gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
            const inSky = place === 'sky';
            set(sky, l);
            gl.uniform1i(sky.at('uNoise'), 3); gl.uniform1f(sky.at('uT'), t); gl.uniform1f(sky.at('uNight'), look.night);
            gl.uniform3fv(sky.at('uTop'), look.top); gl.uniform3fv(sky.at('uLow'), look.low); gl.uniform3fv(sky.at('uSunHue'), look.sunHue); gl.uniform4fv(sky.at('uSun'), look.sun);
            gl.uniform4fv(sky.at('uMoon'), look.moon); gl.uniform1f(sky.at('uStars'), look.stars); gl.uniform1f(sky.at('uCover'), look.cover); gl.uniform1f(sky.at('uFlash'), flash); gl.uniform4f(sky.at('uBolt'), ...(bolt || [0, 0, 0, 0]));
            gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            const some = (from, many) => {
                if (!many) return;
                set(piece, l); gl.uniform1i(piece.at('uAtlas'), inSky ? 4 : 2); gl.uniform3fv(piece.at('uAir'), inSky ? look.skyAir : look.air); gl.uniform1f(piece.at('uT'), t); gl.uniform2fv(piece.at('uGust'), gust); gl.uniform1f(piece.at('uFlash'), flash); gl.uniform1i(piece.at('uHeroes'), heroTexture ? 6 : 2); gl.uniform1i(piece.at('uNoise'), 3);
                gl.bindVertexArray(small); point(from); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many);
            };
            some(0, split);
            if (!inSky) {
                gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
                set(land, l);
                gl.uniform1i(land.at('uLand'), 0); gl.uniform1i(land.at('uNext'), nextTexture ? 5 : 0); gl.uniform1f(land.at('uMix'), nextTexture ? mix : 0); gl.uniform2fv(land.at('uGust'), gust);
                gl.uniform1f(land.at('uWet'), look.rain); gl.uniform1f(land.at('uFlash'), flash); gl.uniform2f(land.at('uGrade'), look.saturate, look.bright); gl.uniform4fv(land.at('uWash'), look.wash); gl.uniform1i(land.at('uMoves'), 1); gl.uniform1i(land.at('uNoise'), 3);
                gl.uniform4fv(land.at('uPainted'), PAINTED); gl.uniform1f(land.at('uT'), t); gl.uniform1f(land.at('uReached'), reached); gl.uniform1f(land.at('uShade'), look.shade); gl.uniform1f(land.at('uNight'), look.night);
                gl.uniform1f(land.at('uCalm'), calm ? 1 : 0); gl.uniform3fv(land.at('uSunHue'), look.sunHue); gl.uniform3fv(land.at('uMist'), look.mist);
                gl.bindVertexArray(sheet); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
                gl.disable(gl.DEPTH_TEST);
            }
            if (shown > 0) {
                set(road, l);
                gl.uniform1f(road.at('uT'), t); gl.uniform1f(road.at('uReached'), reached); gl.uniform1f(road.at('uNight'), look.night); gl.uniform1f(road.at('uShow'), shown); gl.uniform3f(road.at('uLit'), ...(lit || [0, 0, 0]));
                gl.bindVertexArray(ways[place].vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, ways[place].count);
            }
            some(split, count - split);
            // Up in the Crystal Sky the weather lies far below.
            const falls = !inSky && !calm && (look.rain > 0.01 || look.snow > 0.01 || look.fog > 0.01 || look.bow > 0.01);
            if (falls || dusk) {
                set(glass, l);
                gl.uniform1i(glass.at('uNoise'), 3); gl.uniform1f(glass.at('uT'), t); gl.uniform1f(glass.at('uFlash'), flash); gl.uniform1f(glass.at('uNight'), look.night); gl.uniform1f(glass.at('uLite'), lite ? 1 : 0);
                gl.uniform4f(glass.at('uFall'), falls ? look.rain : 0, falls ? look.snow : 0, falls ? look.fog : 0, look.slant); gl.uniform3fv(glass.at('uMist'), look.mist); gl.uniform2fv(glass.at('uDrift'), drift);
                gl.uniform4f(glass.at('uBow'), 860, 640, 560, falls ? look.bow : 0); gl.uniform4f(glass.at('uDusk'), ...(dusk || [0, 0, 1, 0]));
                gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
            if (pass) {
                set(tunnel, l);
                gl.uniform1i(tunnel.at('uNoise'), 3); gl.uniform1f(tunnel.at('uT'), t); gl.uniform1f(tunnel.at('uLite'), lite ? 1 : 0); gl.uniform4f(tunnel.at('uGo'), ...pass);
                gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
            gl.bindVertexArray(null);
        },
        destroy() { gone = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
}
