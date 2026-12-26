/**
 * Draws the Quest World once, as a finished picture (WebGL2, no libraries).
 *
 * `createLandRenderer()` owns a small off-screen canvas; `renderLand` returns a
 * canvas-ready bitmap of the land for a season and a light, `renderInk` the
 * same land as a pen drawing, `renderSprite` one of the pieces that move
 * (clouds, islets, the balloon, the dragon). Nothing here runs per frame: each
 * picture is made once, then cached by worldPainter.js.
 */

import { CAMERA, FOCAL, LAND } from './landform.mjs';
import { buildLandPlan } from './landPlan.mjs';
import { MAT, Mesh, VERTEX_BYTES, seeded } from './meshKit.mjs';
import { CAMP_SPRITES, SPRITES, cloudPuffs } from './landSprites.mjs';
import { SKY_SPRITES } from './skySprites.mjs';
import { AETHER_FS, RIVER_POINTS } from './skyShaders.js';
import { RINGED_WORLD, SKY_LIGHTS, riverPoints } from '../skyScape.mjs';
import {
    AO_FS, AURORA_FS, BLUR_FS, CLOUD_FS, FINISH_FS, INK_FS, LIGHT_FS, MATERIAL_FS, MATERIAL_VS, MAX_LAMPS, RELIEF_FS, SCREEN_VS, SHADOW_FS
} from './landShaders.js';

const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
const scale = (c, k) => c.map((v) => v * k);
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };

/** The light of each part of the day: where the sun stands and what it and the sky give. */
export const LIGHTS = Object.freeze({
    dawn: { dir: [-0.86, 0.42, 0.34], sun: scale(lin('#ffb27d'), 2.3), sky: scale(lin('#b9c3ec'), 0.62), bounce: scale(lin('#c98f86'), 0.32), haze: lin('#f3cdbd'), top: lin('#8fa9dd'), low: lin('#ffd2b0'), lamps: 0.35, deep: '#25618c', shallow: '#62bcc4' },
    day: { dir: [-0.52, 0.74, 0.46], sun: scale(lin('#fff0d2'), 2.55), sky: scale(lin('#a9cbf5'), 0.70), bounce: scale(lin('#b9a97c'), 0.34), haze: lin('#cfe3f5'), top: lin('#4f9fe6'), low: lin('#cdeaff'), lamps: 0, deep: '#0f5c9a', shallow: '#45c3cf' },
    golden: { dir: [0.80, 0.50, 0.42], sun: scale(lin('#ffbd7a'), 2.6), sky: scale(lin('#b4bfe8'), 0.74), bounce: scale(lin('#d09a70'), 0.48), haze: lin('#ffcf9d'), top: lin('#6d8fd0'), low: lin('#ffc88f'), lamps: 0.45, deep: '#1f527f', shallow: '#5aa9ad' },
    twilight: { dir: [0.80, 0.42, 0.42], sun: scale(lin('#d983a8'), 0.85), sky: scale(lin('#7f86cf'), 0.52), bounce: scale(lin('#6a5a8a'), 0.26), haze: lin('#a58fc4'), top: lin('#4b56a0'), low: lin('#d99ab4'), lamps: 0.85, deep: '#2a4168', shallow: '#53739b' },
    night: { dir: [-0.46, 0.74, 0.48], sun: scale(lin('#a5bcf2'), 0.7), sky: scale(lin('#6a7cbc'), 0.46), bounce: scale(lin('#2c3560'), 0.22), haze: scale(lin('#5a6db0'), 0.62), top: scale(lin('#26357c'), 0.8), low: scale(lin('#4e62ab'), 0.8), lamps: 1, deep: '#15294f', shallow: '#2f547c' }
});
/** Under cloud the sun spreads out: softer shadows, more of the light from the sky. */
const overcast = (light) => {
    const mean = (light.sun[0] + light.sun[1] + light.sun[2]) / 3;
    return {
        ...light,
        sun: light.sun.map((v) => (v * 0.4 + mean * 0.6) * 0.42),
        sky: light.sky.map((v) => { const m = (light.sky[0] + light.sky[1] + light.sky[2]) / 3; return (v * 0.55 + m * 0.45) * 1.62; }),
        soft: 0.0085,
        lamps: Math.min(1, light.lamps + 0.12)
    };
};

// ── A little matrix algebra (column-major) ────────────────────────────────
const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
};
const invert = (m) => {
    const a = Array.from({ length: 4 }, (_, r) => [0, 1, 2, 3].map((c) => m[c * 4 + r]).concat([0, 1, 2, 3].map((c) => (c === r ? 1 : 0))));
    for (let i = 0; i < 4; i += 1) {
        let p = i;
        for (let r = i + 1; r < 4; r += 1) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
        [a[i], a[p]] = [a[p], a[i]];
        const d = a[i][i];
        a[i] = a[i].map((v) => v / d);
        for (let r = 0; r < 4; r += 1) if (r !== i) { const f = a[r][i]; a[r] = a[r].map((v, k) => v - f * a[i][k]); }
    }
    const o = new Float32Array(16);
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 4; c += 1) o[c * 4 + r] = a[r][4 + c];
    return o;
};
const lookFrom = (eye, forward, up) => {
    const right = norm([forward[1] * up[2] - forward[2] * up[1], forward[2] * up[0] - forward[0] * up[2], forward[0] * up[1] - forward[1] * up[0]]);
    const u = [right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]];
    const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
    return new Float32Array([right[0], u[0], -forward[0], 0, right[1], u[1], -forward[1], 0, right[2], u[2], -forward[2], 0, -dot(right), -dot(u), dot(forward), 1]);
};
const perspective = (near, far) => {
    const f = FOCAL / 450;
    return new Float32Array([f * (900 / 1600), 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
};
const box = (l, r, b, t, n, f) => new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
const MIRROR = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export function createLandRenderer({ canvas = null, marks = null } = {}) {
    const surface = canvas || (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(16, 16) : document.createElement('canvas'));
    const gl = surface.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const empty = gl.createVertexArray();
    // Dev only: how long each step takes, with the graphics card made to finish it.
    const mark = (name) => {
        if (!marks) return;
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        const now = performance.now();
        marks.push(`${name} ${Math.round(now - (marks.at || now))}`);
        marks.at = now;
    };

    const program = (vs, fs) => {
        const p = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, source]) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, source);
            gl.compileShader(s);
            gl.attachShader(p, s);
            p.parts = [...(p.parts || []), s];
        });
        gl.linkProgram(p);
        const uniforms = new Map();
        p.u = (name) => {
            if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(p, name));
            return uniforms.get(name);
        };
        p.check = () => {
            if (p.checked) return p;
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Quest World shader: ${p.parts.map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`);
            p.checked = true;
            return p;
        };
        return p;
    };
    // Compiled together, checked on first use, so the driver can work in parallel.
    const programs = {
        material: program(MATERIAL_VS, MATERIAL_FS), shadow: program(MATERIAL_VS, SHADOW_FS), ao: program(SCREEN_VS, AO_FS),
        blur: program(SCREEN_VS, BLUR_FS), light: program(SCREEN_VS, LIGHT_FS), ink: program(SCREEN_VS, INK_FS),
        finish: program(SCREEN_VS, FINISH_FS), aether: program(SCREEN_VS, AETHER_FS), cloud: program(SCREEN_VS, CLOUD_FS), aurora: program(SCREEN_VS, AURORA_FS), relief: program(SCREEN_VS, RELIEF_FS)
    };
    let noise = null;
    const use = (name) => {
        const p = programs[name].check();
        gl.useProgram(p);
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, noise);
        gl.uniform1i(p.u('uNoise'), 7);
        return p;
    };

    const texture = (w, h, internal, format, type, { filter = gl.LINEAR, data = null, compare = false } = {}) => {
        const t = gl.createTexture();
        // On the noise's own unit (`use` puts it back): left on unit 0, a target would be read while it is drawn on, and the first picture came out empty.
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (compare) {
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
        }
        t.size = [w, h];
        return t;
    };
    const rgba = (w, h, options) => texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, options);
    const depthMap = (w, h, options) => texture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, { filter: gl.NEAREST, ...options });
    noise = (() => {
        // 256 × 256 random numbers; alpha repeats red a slab further on, for noise in depth.
        const rand = seeded(77);
        const data = new Uint8Array(256 * 256 * 4);
        for (let i = 0; i < 65536; i += 1) for (let k = 0; k < 3; k += 1) data[i * 4 + k] = Math.floor(rand() * 256);
        for (let y = 0; y < 256; y += 1) for (let x = 0; x < 256; x += 1) data[(y * 256 + x) * 4 + 3] = data[(((y + 17) & 255) * 256 + ((x + 37) & 255)) * 4];
        return rgba(256, 256, { data, filter: gl.NEAREST });
    })();
    const target = (colours, depth = null) => {
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        colours.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
        if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
        gl.drawBuffers(colours.length ? colours.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]);
        f.size = (colours[0] || depth).size;
        return f;
    };
    const into = (f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, f.size[0], f.size[1]); };
    const bindTexture = (p, name, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(name), unit); };
    const screen = () => { gl.bindVertexArray(empty); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const free = (list) => list.forEach((o) => { if (o instanceof WebGLTexture) gl.deleteTexture(o); else gl.deleteFramebuffer(o); });

    const attributes = () => {
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, VERTEX_BYTES, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, VERTEX_BYTES, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, VERTEX_BYTES, 16);
        gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, VERTEX_BYTES, 20);
    };
    const buffer = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
    const upload = ({ bytes, count, index = null, instances = null }) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        buffer(gl.ARRAY_BUFFER, bytes);
        attributes();
        if (index) buffer(gl.ELEMENT_ARRAY_BUFFER, index);
        if (instances) {
            buffer(gl.ARRAY_BUFFER, instances);
            [4, 5].forEach((slot, i) => { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(slot, 1); });
        }
        gl.bindVertexArray(null);
        return { vao, count: index ? index.length : count, indexed: Boolean(index), copies: instances ? instances.length / 8 : 0 };
    };
    const draw = (p, piece) => {
        gl.bindVertexArray(piece.vao);
        gl.uniform1i(p.u('uPlanted'), piece.copies ? 1 : 0);
        if (piece.indexed) gl.drawElements(gl.TRIANGLES, piece.count, gl.UNSIGNED_INT, 0);
        else if (piece.copies) gl.drawArraysInstanced(gl.TRIANGLES, 0, piece.count, piece.copies);
        else gl.drawArrays(gl.TRIANGLES, 0, piece.count);
    };

    const landRect = [LAND.x0 - 0.25, LAND.z0 - 0.25, 1 / (LAND.x1 - LAND.x0 + 0.5), 1 / (LAND.z1 - LAND.z0 + 0.5)];
    const seasons = new Map();
    const getSeason = (season) => {
        if (seasons.has(season)) return seasons.get(season);
        const plan = buildLandPlan(season);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        const pieces = [
            upload({ bytes: plan.ground.vertices, index: plan.ground.index }),
            ...plan.meshes.map((m) => upload({ bytes: m.data(), count: m.count })),
            ...plan.plants.map((bed) => upload({ bytes: bed.mesh.data(), count: bed.mesh.count, instances: bed.instances }))
        ];
        const entry = {
            pieces,
            maps: rgba(plan.field.nx, plan.field.nz, { data: plan.maps.data }),
            look: plan.look,
            lamps: plan.lamps.slice(0, MAX_LAMPS)
        };
        seasons.set(season, entry);
        return entry;
    };

    const setLight = (p, light, scene) => {
        gl.uniform3fv(p.u('uSunDir'), norm(light.dir));
        [['uSun', light.sun], ['uSkyLight', light.sky], ['uBounce', light.bounce], ['uHaze', light.haze], ['uSkyTop', light.top], ['uSkyLow', light.low], ['uDeep', lin(light.deep)], ['uShallow', lin(light.shallow)]]
            .forEach(([name, value]) => gl.uniform3fv(p.u(name), value));
        gl.uniform1f(p.u('uSoft'), light.soft || 0.0011);
        gl.uniform1f(p.u('uLamps'), light.lamps);
        gl.uniform1f(p.u('uNight'), light.name === 'night' ? 1 : light.name === 'twilight' ? 0.5 : 0);
        gl.uniform1f(p.u('uSheen'), 1);
        gl.uniform1f(p.u('uFar'), 1);
        gl.uniform1f(p.u('uSnow'), scene.look.snow);
        const lamps = new Float32Array(MAX_LAMPS * 4);
        scene.lamps.forEach((at, i) => lamps.set([at[0], at[1], at[2], 1], i * 4));
        gl.uniform4fv(p.u('uLamp'), lamps);
        gl.uniform1i(p.u('uLampCount'), scene.lamps.length);
    };

    const materials = (scene, view, f, { mirror = false, sprite = false } = {}) => {
        into(f);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const p = use('material');
        gl.uniformMatrix4fv(p.u('uView'), false, view);
        gl.uniform4fv(p.u('uLand'), landRect);
        gl.uniform1f(p.u('uSnow'), sprite && !scene.look.snow ? 0 : scene.look.snow);
        gl.uniform1f(p.u('uPeaks'), sprite ? 0 : scene.look.peaks || 0);
        gl.uniform3fv(p.u('uGrass'), scene.look.grass.flatMap(lin));
        gl.uniform1f(p.u('uDry'), scene.look.dry);
        gl.uniform1i(p.u('uMirror'), mirror ? 1 : 0);
        gl.uniform1i(p.u('uSprite'), sprite ? 1 : 0);
        if (scene.maps) bindTexture(p, 'uMaps', 0, scene.maps);
        scene.pieces.forEach((piece) => draw(p, piece));
    };

    const sunMap = (scene, light, size, frame) => {
        const depth = depthMap(size, size, { filter: gl.LINEAR, compare: true });
        const f = target([], depth);
        const dir = norm(light.dir);
        const eye = frame.centre.map((v, i) => v + dir[i] * 120);
        const view = mul(box(-frame.w, frame.w, -frame.h, frame.h, 10, 240), lookFrom(eye, dir.map((v) => -v), [0, 1, 0]));
        into(f);
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        const p = use('shadow');
        gl.uniformMatrix4fv(p.u('uView'), false, view);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.2, 2);
        scene.pieces.forEach((piece) => draw(p, piece));
        gl.disable(gl.POLYGON_OFFSET_FILL);
        return { depth, view, f };
    };

    /** Materials, contact shadow and light at `w` × `h`; returns the lit texture and its parts. */
    const compose = (scene, light, w, h, view, { sun, mirror = null, isMirror = false, sprite = false, eye = CAMERA.eye, tile = null }) => {
        const colour = rgba(w, h, { filter: gl.NEAREST }); const normal = rgba(w, h, { filter: gl.NEAREST }); const depth = depthMap(w, h);
        const g = target([colour, normal], depth);
        materials(scene, view, g, { mirror: isMirror, sprite });
        mark('materials');
        const unview = invert(view);
        const aw = Math.max(2, Math.round(w / 2)); const ah = Math.max(2, Math.round(h / 2));
        const raw = rgba(aw, ah); const ao = rgba(aw, ah);
        const rawF = target([raw]); const aoF = target([ao]);
        into(rawF);
        let p = use('ao');
        bindTexture(p, 'uDepth', 0, depth); bindTexture(p, 'uNormal', 1, normal);
        gl.uniformMatrix4fv(p.u('uView'), false, view); gl.uniformMatrix4fv(p.u('uUnview'), false, unview);
        screen();
        into(aoF);
        p = use('blur');
        bindTexture(p, 'uFrom', 0, raw); gl.uniform2f(p.u('uStep'), 1 / aw, 1 / ah);
        screen();
        mark('contact');
        const lit = rgba(w, h); const litF = target([lit]);
        const parts = { colour, normal, depth, ao, unview, lit, scrap: [colour, normal, depth, g, raw, ao, rawF, aoF, litF] };
        if (!light) return parts;
        into(litF);
        p = use('light');
        [['uColour', colour], ['uNormal', normal], ['uDepth', depth], ['uAo', ao], ['uMaps', scene.maps || ao], ['uMirror', mirror || ao], ['uShadow', sun.depth]].forEach(([name, t], i) => bindTexture(p, name, i, t));
        gl.uniformMatrix4fv(p.u('uUnview'), false, unview); gl.uniformMatrix4fv(p.u('uSunView'), false, sun.view);
        gl.uniform3fv(p.u('uEye'), eye); gl.uniform4fv(p.u('uLand'), landRect);
        gl.uniform1i(p.u('uIsMirror'), isMirror ? 1 : 0); gl.uniform1i(p.u('uSprite'), sprite ? 1 : 0);
        gl.uniform4fv(p.u('uTile'), tile || [0, 0, 1600, 900]);
        setLight(p, light, scene);
        screen();
        return parts;
    };

    const show = (w, h) => { surface.width = w; surface.height = h; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); };
    /** The finished frame as something a 2D canvas (and a blob) can take. */
    const take = () => {
        if (surface.transferToImageBitmap) return surface.transferToImageBitmap();
        const copy = document.createElement('canvas');
        copy.width = surface.width; copy.height = surface.height;
        copy.getContext('2d').drawImage(surface, 0, 0);
        return copy;
    };
    const finish = (lit, w, h, { glow = 0, crisp = 0.35 } = {}) => {
        const small = rgba(Math.round(w / 6), Math.round(h / 6)); const soft = rgba(Math.round(w / 6), Math.round(h / 6));
        const a = target([small]); const b = target([soft]);
        let p = use('blur');
        into(a); bindTexture(p, 'uFrom', 0, lit); gl.uniform2f(p.u('uStep'), 1.5 / small.size[0], 1.5 / small.size[1]); screen();
        into(b); bindTexture(p, 'uFrom', 0, small); gl.uniform2f(p.u('uStep'), 2 / small.size[0], 2 / small.size[1]); screen();
        show(w, h);
        p = use('finish');
        bindTexture(p, 'uFrom', 0, lit); bindTexture(p, 'uBloom', 1, soft);
        gl.uniform2f(p.u('uPx'), 1 / w, 1 / h); gl.uniform1f(p.u('uGlow'), glow); gl.uniform1f(p.u('uCrisp'), crisp);
        screen();
        free([small, soft, a, b]);
        return take();
    };

    const eyeView = (() => {
        const proj = perspective(40, 320);
        const cam = lookFrom(CAMERA.eye, CAMERA.forward, CAMERA.up);
        return { view: mul(proj, cam), mirror: mul(mul(proj, cam), MIRROR) };
    })();
    /** The drawing size: twice the shown size where the graphics card allows it. */
    const over = (width, detail) => Math.min(maxSize, 4096, Math.round(width * detail / 16) * 16);

    /** The view through one window of the map (x, y, w, h in map units), which may reach past its edges. */
    const throughWindow = (view, [x, y, w, h]) => mul(new Float32Array([1600 / w, 0, 0, 0, 0, 900 / h, 0, 0, 0, 0, 1, 0, (2 * (800 - x)) / w - 1, 1 - (2 * (450 - y)) / h, 0, 1]), view);

    return {
        gl,
        /**
         * The land for travelling through (travel/): one window of the map, finely painted in tiles, and what stands
         * where: `relief` holds, for a coarse picture of the same window, each spot's distance from the eye (0 = open
         * sky) and its material. `onTile` gets each tile as it is done. The graphics card is shared with the page: after
         * every tile the painter waits until it is really done and rests a moment, so nothing on the screen stands still.
         */
        async renderTravel({ season = 'october', light = 'day', soft = false, window: frame, width = 4096, columns = 4, rows = 4, detail = 1.5, shadow = 4096, reliefWidth = 1024 }, onTile) {
            const scene = getSeason(season);
            const base = { name: light, ...(LIGHTS[light] || LIGHTS.day) };
            const lit = soft ? overcast(base) : base;
            const [fx, fy, fw, fh] = frame;
            const height = Math.round((width * fh) / fw);
            const sun = sunMap(scene, lit, Math.min(maxSize, shadow), { centre: [0, 8, 8], w: 112, h: 72 });
            const rest = async () => {
                const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
                for (let n = 0; n < 400 && !gl.isContextLost(); n += 1) { await new Promise((done) => { setTimeout(done, 12); }); if (gl.getSyncParameter(mark, gl.SYNC_STATUS) === gl.SIGNALED) break; }
                gl.deleteSync(mark);
            };
            await rest();
            // Each tile is painted a little larger than it is, so that glow and contact shadow run on over the joins.
            const lap = 48;
            const span = width / columns; const rise = Math.ceil(height / rows);
            for (let index = 0; index < columns * rows; index += 1) {
                const i = index % columns; const j = Math.floor(index / columns); const y = j * rise; const tall = Math.min(rise, height - y);
                const pw = span + lap * 2; const ph = tall + lap * 2;
                const tile = [fx + ((i * span - lap) * fw) / width, fy + ((y - lap) * fh) / height, (pw * fw) / width, (ph * fh) / height];
                const fine = Math.min(detail, maxSize / pw, maxSize / ph);
                const W = Math.round(pw * fine); const H = Math.round(ph * fine);
                const mirror = compose(scene, lit, Math.round(W / 3), Math.round(H / 3), throughWindow(eyeView.mirror, tile), { sun, isMirror: true, eye: [CAMERA.eye[0], -CAMERA.eye[1], CAMERA.eye[2]], tile });
                const main = compose(scene, lit, W, H, throughWindow(eyeView.view, tile), { sun, mirror: mirror.lit, tile });
                const picture = finish(main.lit, pw, ph, { glow: 0.12 + lit.lamps * 0.5 });
                free([...mirror.scrap, mirror.lit, ...main.scrap, main.lit]);
                onTile({ picture, index, x: i * span, y, width: span, lap, height: tall });
                await rest();
            }
            free([sun.depth, sun.f]);

            const rw = reliefWidth; const rh = Math.round((rw * fh) / fw);
            const colour = rgba(rw, rh, { filter: gl.NEAREST }); const normal = rgba(rw, rh, { filter: gl.NEAREST }); const depth = depthMap(rw, rh);
            const g = target([colour, normal], depth);
            materials(scene, throughWindow(eyeView.view, frame), g);
            const out = rgba(rw, rh); const f = target([out]);
            into(f);
            const p = use('relief');
            bindTexture(p, 'uColour', 0, colour); bindTexture(p, 'uDepth', 1, depth);
            gl.uniform2f(p.u('uRange'), 40, 320);
            screen();
            const data = new Uint8Array(rw * rh * 4);
            gl.readPixels(0, 0, rw, rh, gl.RGBA, gl.UNSIGNED_BYTE, data);
            free([colour, normal, depth, g, out, f]);
            return { relief: { data, width: rw, height: rh }, width, height };
        },
        renderLand({ season = 'october', light = 'day', soft = false, width = 1600, detail = 2, shadow = 4096 } = {}) {
            mark('·');
            const scene = getSeason(season);
            mark('land');
            const base = { name: light, ...(LIGHTS[light] || LIGHTS.day) };
            const lit = soft ? overcast(base) : base;
            const W = over(width, detail); const H = Math.round((W * 9) / 16);
            const sun = sunMap(scene, lit, Math.min(maxSize, shadow), { centre: [0, 8, 8], w: 104, h: 62 });
            mark('sun');
            const mw = Math.round(W / 2 / 16) * 16;
            const mirror = compose(scene, lit, mw, Math.round((mw * 9) / 16), eyeView.mirror, { sun, isMirror: true, eye: [CAMERA.eye[0], -CAMERA.eye[1], CAMERA.eye[2]] });
            mark('mirror');
            const main = compose(scene, lit, W, H, eyeView.view, { sun, mirror: mirror.lit });
            mark('light');
            const picture = finish(main.lit, width, Math.round((width * 9) / 16), { glow: 0.12 + lit.lamps * 0.5 });
            mark('finish');
            free([sun.depth, sun.f, ...mirror.scrap, mirror.lit, ...main.scrap, main.lit]);
            return picture;
        },
        renderInk({ season = 'october', width = 1600, detail = 1.5 } = {}) {
            const scene = getSeason(season);
            const W = over(width, detail); const H = Math.round((W * 9) / 16);
            const parts = compose(scene, null, W, H, eyeView.view, {});
            const ink = rgba(W, H); const f = target([ink]);
            into(f);
            const p = use('ink');
            [['uColour', parts.colour], ['uNormal', parts.normal], ['uDepth', parts.depth], ['uAo', parts.ao], ['uMaps', scene.maps]].forEach(([name, t], i) => bindTexture(p, name, i, t));
            gl.uniform4fv(p.u('uLand'), landRect);
            gl.uniform2f(p.u('uPx'), 1 / W, 1 / H); gl.uniform1f(p.u('uScale'), W / 1600);
            gl.uniform3fv(p.u('uSunDir'), norm(LIGHTS.day.dir)); gl.uniformMatrix4fv(p.u('uUnview'), false, parts.unview);
            screen();
            const picture = finish(ink, width, Math.round((width * 9) / 16), { crisp: 0 });
            free([...parts.scrap, parts.lit, ink, f]);
            return picture;
        },
        /**
         * Another land than the Team Quest map, through its own camera (tools/home-art). `plan` has the shape of
         * buildLandPlan(); `sprite` leaves out the ground's maps, the far ranges and the haze.
         */
        renderPlan(plan, { eye, forward, fov = 24, shift = 0, light = 'day', soft = false, width = 1600, height = 900, detail = 2, shadow = 4096, sprite = false, sun: at = { centre: [0, 8, 8], w: 104, h: 62 }, lights = {}, glow = null }) {
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            const scene = {
                pieces: [
                    ...(plan.ground ? [upload({ bytes: plan.ground.vertices, index: plan.ground.index })] : []),
                    ...plan.meshes.map((m) => upload({ bytes: m.data(), count: m.count })),
                    ...(plan.plants || []).map((bed) => upload({ bytes: bed.mesh.data(), count: bed.mesh.count, instances: bed.instances }))
                ],
                maps: plan.maps ? rgba(plan.field.nx, plan.field.nz, { data: plan.maps.data }) : null,
                look: plan.look,
                lamps: (plan.lamps || []).slice(0, MAX_LAMPS)
            };
            const own = LIGHTS[light] || LIGHTS.day; const lit = { name: light, ...own, ...(typeof lights === 'function' ? lights(own) : lights) };
            const shone = soft ? overcast(lit) : lit;
            const W = over(width, detail); const H = Math.round((W * height) / width);
            const f = 1 / Math.tan((fov * Math.PI) / 360); const near = 10; const far = 420;
            // `shift` slides the window up or down without tilting the camera, so two pictures can carry one land on.
            const proj = new Float32Array([(f * height) / width, 0, 0, 0, 0, f, 0, 0, 0, f * shift, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
            const view = mul(proj, lookFrom(eye, norm(forward), [0, 1, 0]));
            const sun = sunMap(scene, shone, Math.min(maxSize, shadow), at);
            let mirror = null;
            if (!sprite) {
                const mw = Math.round(W / 2 / 16) * 16;
                mirror = compose(scene, shone, mw, Math.round((mw * height) / width), mul(view, MIRROR), { sun, isMirror: true, eye: [eye[0], -eye[1], eye[2]] });
            }
            const main = compose(scene, shone, W, H, view, { sun, mirror: mirror?.lit, sprite, eye });
            const picture = finish(main.lit, width, height, { glow: glow ?? 0.12 + shone.lamps * 0.5 });
            free([sun.depth, sun.f, ...(mirror ? [...mirror.scrap, mirror.lit] : []), ...main.scrap, main.lit]);
            return picture;
        },
        /** One moving piece on clear ground (landSprites.mjs). */
        renderSprite(name, { season = 'october' } = {}) {
            if (name === 'sky-aurora') {
                show(1600, 900);
                use('aurora');
                screen();
                return take();
            }
            if (name.startsWith('sky-aether-')) {
                const light = SKY_LIGHTS[name.slice(11)];
                show(1600, 900);
                const p = use('aether');
                const hue = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
                [['uTop', light.top], ['uMid', light.mid], ['uLow', light.low], ['uGlow', light.glow], ['uVeilA', light.veilA], ['uVeilB', light.veilB]].forEach(([u, hex]) => gl.uniform3fv(p.u(u), hue(hex)));
                gl.uniform1f(p.u('uNight'), light.night);
                gl.uniform2fv(p.u('uWay'), riverPoints(RIVER_POINTS).flat());
                gl.uniform4f(p.u('uWorld'), RINGED_WORLD.x, RINGED_WORLD.y, RINGED_WORLD.r, light.world);
                screen();
                return take();
            }
            const spec = SPRITES[name] || SKY_SPRITES[name] || CAMP_SPRITES[name];
            const { w, h } = spec;
            if (spec.cloud) {
                const big = rgba(w * 2, h * 2); const f = target([big]);
                into(f);
                const p = use('cloud');
                gl.uniform1f(p.u('uSeed'), spec.cloud.seed); gl.uniform4fv(p.u('uPuff'), cloudPuffs(spec.cloud));
                screen();
                const picture = finish(big, w, h, { crisp: 0 });
                free([big, f]);
                return picture;
            }
            const { look } = getSeason(season);
            const m = new Mesh(20000);
            spec.model(m, look);
            const piece = upload({ bytes: m.data(), count: m.count });
            const scene = { pieces: [piece], look: spec.snow === false ? { ...look, snow: 0 } : look, lamps: [] };
            const half = spec.half; const tall = (half * h) / w;
            const forward = norm(spec.look || [0, -0.35, -1]);
            const eye = forward.map((v, i) => (spec.centre || [0, 0, 0])[i] - v * 60);
            const view = mul(box(-half, half, -tall, tall, 1, 140), lookFrom(eye, forward, [0, 1, 0]));
            const light = { name: 'day', ...LIGHTS.day, lamps: spec.lamps || 0, sky: scale(LIGHTS.day.sky, 1.5), bounce: scale(LIGHTS.day.bounce, 2.6) };
            const sun = sunMap(scene, light, 1024, { centre: spec.centre || [0, 0, 0], w: half * 1.6, h: half * 1.6 });
            const parts = compose(scene, light, w * 2, h * 2, view, { sun, sprite: true, eye });
            const picture = finish(parts.lit, w, h, { crisp: 0.2 });
            free([sun.depth, sun.f, ...parts.scrap, parts.lit]);
            return picture;
        },
        /** Compiles every shader now; `true` once they are all ready. */
        ready() { Object.values(programs).forEach((p) => p.check()); return true; },
        destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
}
export { MAT };
