/**
 * Draws a class's campfire seen close up: the real sky, the painted clearing (land/campPlan.mjs), the living heroes,
 * the fire and everything that glows, the leaves before the eye, and the weather. A drawing surface of its own over the
 * travelling map, clear where nothing is, so the map can rest beneath it. Everything is one quad in one batch per sheet.
 */
import { compile, noisePixels } from './travelView.js';
import { GLASS_FS, GLASS_VS, PIECE_FS, PIECE_VS, SKY_FS, SKY_VS } from './travelShaders.js';

/** The sheets of pictures, each on its own unit of the graphics card. */
export const SHEET = Object.freeze({ back: 0, front: 1, air: 2, heroes: 4, signs: 5 });
const MAX = 1400; const FLOATS = 20;
/** The clearing opens like an eye out of the map, with the fire's light on its rim. */
const IRIS_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uIris; uniform vec2 uSize; uniform float uRim,uT; uniform sampler2D uNoise;
void main(){ vec2 px=(vP*vec2(.5,-.5)+.5)*uSize; vec2 d=px-uIris.xy; float a=atan(d.y,d.x); float wob=(texture(uNoise,vec2(cos(a),sin(a))*.21+uT*.03).r-.5)*.34; float r=length(d)/max(1.,uIris.z*(1.+wob)); float w=uIris.w;
  if(uRim<.5){ o=vec4(0.,0.,0.,smoothstep(1.,1.-w,r)); return; }
  float k=exp(-pow((r-1.+w*.55)/(w*.6),2.))*uRim; vec3 c=mix(vec3(1.,.52,.16),vec3(1.,.92,.62),k); o=vec4(c*k,k*.35); }`;

export function createCampView({ canvas, look }) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    const sky = compile(gl, SKY_VS, SKY_FS); const piece = compile(gl, PIECE_VS, PIECE_FS); const glass = compile(gl, GLASS_VS, GLASS_FS); const iris = compile(gl, GLASS_VS, IRIS_FS);
    const textures = new Map();
    const hang = (unit, fill, mips = true, wrap = gl.CLAMP_TO_EDGE) => {
        gl.deleteTexture(textures.get(unit) || null); const t = gl.createTexture(); textures.set(unit, t);
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit !== 3); fill(); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    };
    const picture = (unit, source) => hang(unit, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); hang(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, noisePixels()), true, gl.REPEAT);
    Object.values(SHEET).forEach((unit) => hang(unit, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)), false));

    const pieces = new Float32Array(MAX * FLOATS); const small = gl.createVertexArray(); gl.bindVertexArray(small);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, pieces, gl.DYNAMIC_DRAW);
    [0, 1, 2, 3, 4].forEach((k) => { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); });
    const empty = gl.createVertexArray(); let count = 0; let batches = []; const plain = [1, 1, 1];

    return {
        /** The clearing and the leaves before it. */
        clearing({ back, front }) { picture(SHEET.back, back); picture(SHEET.front, front); },
        hang: picture,
        openHeroes(w, h) { hang(SHEET.heroes, () => gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, w, h)); },
        layHero(source, x, y) { gl.activeTexture(gl.TEXTURE0 + SHEET.heroes); gl.bindTexture(gl.TEXTURE_2D, textures.get(SHEET.heroes)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); },
        /** One thing in screen pixels. `sheet`: whose picture it is; what only glows needs none. */
        add({ x, y, w, h, turn = 0, kind = 3, part = [0, 0, 1, 1], tint = [1, 1, 1, 1], plane = [1, 0, 0, 1], seed = 0, sheet = null }) {
            if (count >= MAX || tint[3] <= 0.004) return;
            const last = batches.at(-1);
            if (!last || (sheet !== null && last.sheet !== null && last.sheet !== sheet)) batches.push({ sheet, from: count }); else if (last.sheet === null) last.sheet = sheet;
            const o = count * FLOATS; pieces[o] = x; pieces[o + 1] = y; pieces[o + 2] = 0; pieces[o + 3] = seed; pieces[o + 4] = w; pieces[o + 5] = h; pieces[o + 6] = turn; pieces[o + 7] = kind;
            pieces.set(part, o + 8); pieces.set(tint, o + 12); pieces.set(plane, o + 16); count += 1;
        },
        /** `f` = { width, height, scale, x, y }: where the picture's corner lies. `eye` = [x, y, radius, soft edge] while it opens. */
        draw(f, { t, sharp = 1, lite = false, calm = false, gust = [t, 1], weather = true, eye = null, pieces: lay }) {
            const w = Math.round(f.width * sharp); const h = Math.round(f.height * sharp); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
            gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); count = 0; batches = []; lay();
            const mid = [(f.width / 2 - f.x) / f.scale - 800, 450 - (f.height / 2 - f.y) / f.scale];
            const set = (p) => { gl.useProgram(p.program); gl.uniform3f(p.at('uEye'), 0, 0, 0); gl.uniform2fv(p.at('uMiddle'), mid); gl.uniform3f(p.at('uFrame'), f.scale, f.width, f.height); gl.uniform1i(p.at('uNoise'), 3); gl.uniform1f(p.at('uT'), t); };
            set(sky); gl.uniform1f(sky.at('uNight'), look.night); gl.uniform3fv(sky.at('uTop'), look.top); gl.uniform3fv(sky.at('uLow'), look.low); gl.uniform3fv(sky.at('uSunHue'), look.sunHue); gl.uniform4f(sky.at('uSun'), look.sun[0], look.sun[1] + 40, look.sun[2] * 1.6, look.sun[3]);
            gl.uniform4f(sky.at('uMoon'), look.moon[0], look.moon[1] + 70, look.moon[2] * 1.5, look.moon[3]); gl.uniform1f(sky.at('uStars'), look.stars); gl.uniform1f(sky.at('uCover'), look.cover); gl.uniform1f(sky.at('uFlash'), 0); gl.uniform4f(sky.at('uBolt'), 0, 0, 0, 0);
            gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.bindVertexArray(small); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pieces, 0, count * FLOATS);
            set(piece); gl.uniform3fv(piece.at('uAir'), plain); gl.uniform2fv(piece.at('uGust'), gust); gl.uniform1f(piece.at('uFlash'), 0);
            batches.forEach((b, i) => {
                const many = (batches[i + 1]?.from ?? count) - b.from; gl.uniform1i(piece.at('uAtlas'), b.sheet ?? 0); gl.uniform1i(piece.at('uHeroes'), b.sheet ?? 0);
                [0, 1, 2, 3, 4].forEach((k) => gl.vertexAttribPointer(k, 4, gl.FLOAT, false, FLOATS * 4, (b.from * FLOATS + k * 4) * 4)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many);
            });
            gl.bindVertexArray(empty);
            if (weather && !calm && (look.rain > 0.01 || look.snow > 0.01 || look.fog > 0.01)) {
                set(glass); gl.uniform1f(glass.at('uFlash'), 0); gl.uniform1f(glass.at('uNight'), look.night); gl.uniform1f(glass.at('uLite'), lite ? 1 : 0); gl.uniform4f(glass.at('uFall'), look.rain * 0.8, look.snow * 0.8, look.fog * 0.6, look.slant);
                gl.uniform3fv(glass.at('uMist'), look.mist); gl.uniform2f(glass.at('uDrift'), 0, 0); gl.uniform4f(glass.at('uBow'), 0, 0, 1, 0); gl.uniform4f(glass.at('uDusk'), 0, 0, 1, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
            if (eye) {
                gl.useProgram(iris.program); gl.uniform1i(iris.at('uNoise'), 3); gl.uniform1f(iris.at('uT'), t); gl.uniform2f(iris.at('uSize'), f.width, f.height); gl.uniform4fv(iris.at('uIris'), eye);
                gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); gl.uniform1f(iris.at('uRim'), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(iris.at('uRim'), 0.9); gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
            gl.bindVertexArray(null);
        },
        get count() { return count; },
        destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
}
