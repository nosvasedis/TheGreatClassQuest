// features/portalStage/portalPicture.js
// The Crystal Portal, close up: the floating isle and crystals of the Team Quest map
// (questWorld/land/landModels.mjs) with the map's stone ring carved finer, drawn once, large and
// sharp, for the scenes that play before it. One small WebGL picture per light and month, kept as an address for <img>;
// nothing here runs per frame. No graphics card: portalPicture() rejects and the stage keeps
// its plain drawn ring.

import { MAT, Mesh, seeded, shade } from '../questWorld/land/meshKit.mjs';
import { crystal, floatingRock, stairStep } from '../questWorld/land/landModels.mjs';
import { lookOf } from '../questWorld/monthLook.mjs';
import { GATE, STAGE_CAMERA } from './portalStageCore.mjs';

const FLOATS = 7; // position, normal, colour+material, uv: 28 bytes a vertex (meshKit.mjs)

const hex = (value) => [1, 3, 5].map((i) => (parseInt(value.slice(i, i + 2), 16) / 255) ** 2.2);
const times = (c, k) => c.map((v) => v * k);
/** Sun, sky and ground light for each part of the day, and how much the crystals shine. */
const LIGHT = {
    dawn: { dir: [-0.7, 0.5, 0.52], sun: times(hex('#ffb78c'), 2.0), sky: times(hex('#b9c0f0'), 0.72), low: times(hex('#c98f9a'), 0.4), glow: 0.35 },
    day: { dir: [-0.5, 0.7, 0.52], sun: times(hex('#fff0d2'), 2.1), sky: times(hex('#a9cbf5'), 0.78), low: times(hex('#b3a4c8'), 0.42), glow: 0.22 },
    golden: { dir: [0.72, 0.46, 0.52], sun: times(hex('#ffb46a'), 2.2), sky: times(hex('#b3b6ec'), 0.62), low: times(hex('#c98a7c'), 0.42), glow: 0.35 },
    twilight: { dir: [0.6, 0.52, 0.6], sun: times(hex('#dd8fc0'), 1.15), sky: times(hex('#8a8be0'), 0.66), low: times(hex('#6a5a9a'), 0.36), glow: 0.6 },
    night: { dir: [-0.46, 0.66, 0.6], sun: times(hex('#a9bcff'), 1.0), sky: times(hex('#6f78d0'), 0.62), low: times(hex('#4a3f8c'), 0.34), glow: 0.8 }
};

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec2 uv;
uniform mat4 view; uniform mat4 sunView; out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vUv; out vec4 vS; flat out int vM;
void main(){ vP=p; vN=n; vC=c.rgb; vUv=uv; vM=int(c.a*255.0+0.5); vS=sunView*vec4(p,1.0); gl_Position=view*vec4(p,1.0); }`;
const SHADE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vUv; in vec4 vS; flat in int vM; out vec4 o;
uniform vec3 eye; uniform vec3 dir; uniform vec3 sun; uniform vec3 sky; uniform vec3 low; uniform float glow; uniform vec3 gate; uniform sampler2DShadow dark;
float h(vec3 p){ p=fract(p*0.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*0.5+noise(p*2.1)*0.3+noise(p*4.3)*0.2; }
void main(){
 vec3 n=normalize(vN); vec3 v=normalize(eye-vP); if(dot(n,v)<0.0) n=-n;
 vec3 base=pow(vC,vec3(2.2)); vec3 s=vS.xyz/vS.w*0.5+0.5; float lit=0.0;
 for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) lit+=texture(dark,vec3(s.xy+vec2(i,j)*0.0011,s.z-0.0022));
 lit/=9.0; float d=max(dot(n,dir),0.0)*lit; vec3 shine=vec3(0.0);
 if(vM==${MAT.STONE}){ float g=fbm(vP*2.6); base*=0.72+0.5*g; base*=0.9+0.16*noise(vP*14.0); }
 else if(vM==${MAT.ROCK}){ base*=0.6+0.75*fbm(vP*vec3(1.4,2.6,1.4)); }
 else if(vM==${MAT.LEAF}){ base=mix(base,vec3(dot(base,vec3(0.3,0.6,0.1))),0.14)*(0.66+0.46*fbm(vP*3.4)); base*=0.86+0.26*noise(vP*vec3(16.0,5.0,16.0)); }
 else if(vM==${MAT.CRYSTAL}){ float rim=pow(1.0-abs(dot(n,v)),2.4); vec3 r=reflect(-dir,n); float sp=pow(max(dot(r,v),0.0),26.0);
   base=mix(base,base*base*1.6,0.35); shine=base*(0.28+glow*0.85)*(0.55+0.45*smoothstep(-2.0,6.0,vP.y))+vec3(0.75,0.7,1.0)*rim*(0.3+glow*0.3)+vec3(1.0)*sp*0.9*lit; }
 else if(vM==${MAT.CLOTH}){ base*=0.86+0.22*fbm(vP*vec3(5.0,1.2,5.0)); }
 else if(vM==${MAT.LAMP}){ shine=vec3(0.75,1.5,1.7); base*=0.2; }
 else if(vM==${MAT.METAL}){ vec3 r=reflect(-dir,n); shine=base*pow(max(dot(r,v),0.0),8.0)*1.4*lit; }
 else if(vM==${MAT.GLOW}){ shine=base*(0.75+glow*0.5); base*=0.4; }
 float hemi=n.y*0.5+0.5; float sunk=smoothstep(-9.0,1.2,vP.y)*0.55+0.45;
 vec3 col=base*(sun*d+mix(low,sky,hemi)*sunk)+shine;
 // The gate's own light falls on the stones and the ground around it.
 vec3 g=gate-vP; float gd=length(g); col+=base*vec3(0.45,0.5,1.0)*glow*2.2*max(dot(n,g/gd)*0.7+0.3,0.0)/(1.0+gd*gd*0.12);
 col=col/(col*0.32+0.86); o=vec4(pow(clamp(col,0.0,1.0),vec3(1.0/2.2)),1.0);
}`;
const DARK = '#version 300 es\nprecision mediump float; void main(){}';

const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const looking = (eye, at) => {
    const f = norm(at.map((v, i) => v - eye[i])); const r = norm(cross(f, [0, 1, 0])); const u = cross(r, f);
    return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
};
const lens = (fov, aspect, near, far) => { const f = 1 / Math.tan(fov / 2); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]); };
const flat = (s, near, far) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);

function program(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([kind, source]) => {
        const s = gl.createShader(kind);
        gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    });
    gl.linkProgram(p);
    return p;
}

const AMETHYST = ['#a06be8', '#8a55dc', '#c08bff', '#7446c9', '#e29bf2', '#6f8df0'];
const STONES = 15;

/** The ring of the gate: carved stones, a jewelled keystone at every third, one of them at the very top. */
function ring(m) {
    const wedge = (a, b, inner, outer, front, back, hex) => {
        const q = (angle, r, z) => [Math.sin(angle) * r, Math.cos(angle) * r, z];
        const along = 3; // each stone is a little curved
        for (let k = 0; k < along; k += 1) {
            const c = a + ((b - a) * k) / along; const d = a + ((b - a) * (k + 1)) / along;
            m.face([q(c, inner, front), q(d, inner, front), q(d, outer, front), q(c, outer, front)].reverse(), hex, MAT.STONE);
            m.face([q(c, outer, front), q(d, outer, front), q(d, outer, back), q(c, outer, back)], hex, MAT.STONE);
            m.face([q(c, inner, back), q(d, inner, back), q(d, inner, front), q(c, inner, front)], shade(hex, 0.82), MAT.STONE);
        }
        m.face([q(a, inner, front), q(a, outer, front), q(a, outer, back), q(a, inner, back)], shade(hex, 0.9), MAT.STONE);
        m.face([q(b, inner, back), q(b, outer, back), q(b, outer, front), q(b, inner, front)], shade(hex, 0.9), MAT.STONE);
    };
    const R = GATE.r;
    m.at({ x: GATE.x, y: GATE.y, z: GATE.z }, () => {
        const turn = (Math.PI * 2) / STONES;
        for (let i = 0; i < STONES; i += 1) {
            const mid = i * turn; const key = i % 3 === 0;
            const [a, b] = [mid - turn * 0.475, mid + turn * 0.475];
            const hex = key ? '#efe5f4' : ['#c9bdda', '#bdb1d0', '#d2c7e0'][i % 3];
            const outer = R * (key ? 1.4 : 1.31);
            wedge(a, b, R, outer, 0.42, -0.6, hex);
            // A raised panel on the face of the stone, so its edge catches the light.
            wedge(a + turn * 0.1, b - turn * 0.1, R * 1.05, outer - R * 0.05, 0.56, 0.4, shade(hex, 1.05));
            if (key) m.at({ x: Math.sin(mid) * R * 1.21, y: Math.cos(mid) * R * 1.21, z: 0.56, rz: -mid }, () => m.lathe([[0.3, -0.42], [0.3, 0.1], [0, 0.42]], 4, '#8fe6ff', MAT.GLOW, { flat: true }));
        }
        m.at({ rx: Math.PI / 2 }, () => m.lathe([[R * 1.02, -0.2], [R * 1.02, -0.18], [0, -0.17]], 48, '#3f3aa8', MAT.GLOW));
    });
}

/** The isle with its gate, and the lit path that leads the class up to it. */
function model(month) {
    const m = new Mesh(16384);
    floatingRock(m, { r: 7.7, deep: 10.4, seed: 4, crystals: 15, grass: lookOf(month).isle });
    const rand = seeded(77);
    [[-5.4, -1.6, 7, 1.15], [5.5, -1.7, 8, 1.3], [-4.2, -4, 5, 1.6], [4, -4.2, 6, 1.75], [6.8, 1.2, 5, 0.7], [-6.9, 1.1, 5, 0.65], [-7.4, -3.2, 3, 0.95], [7.6, -3, 3, 0.9]].forEach(([x, z, n, big]) => {
        for (let i = 0; i < n; i += 1) {
            m.at({ x: x + (rand() - 0.5) * 2.2, z: z + (rand() - 0.5) * 1.8, y: 0.1 }, () => crystal(m, (0.35 + rand() * 0.5) * big, (1.8 + rand() * 3.4) * big, AMETHYST[Math.floor(rand() * 6)], { rz: (x > 0 ? -1 : 1) * (0.06 + rand() * 0.42), rx: (rand() - 0.6) * 0.4 }));
        }
    });
    m.at({ x: GATE.x, z: GATE.z + 0.2 }, () => [[4.1, 0.62], [3.5, 0.9], [2.9, 1.18]].forEach(([r, y]) => {
        m.lathe([[r, 0.1], [r, y - 0.07], [r - 0.07, y]], 40, '#d6cce2', MAT.STONE);
        m.lathe([[r - 0.07, y], [0, y + 0.01]], 40, '#c3b8d6', MAT.STONE);
    }));
    ring(m);
    for (let i = 0; i < 9; i += 1) m.at({ y: i < 3 ? 0.78 - i * 0.12 : 0.42 - (i - 3) * 0.6, z: 4.3 + i * 1.3 }, () => stairStep(m, { w: 2.7 + i * 0.1, i }));
    return m;
}

/** The Guardian of the Portal: a hooded keeper of stone and crystal, about 7 units tall, staff in hand. */
function keeper() {
    const m = new Mesh(8192);
    const [robe, cloak, gold, night] = ['#5b3bb8', '#7c55dc', '#f0bf55', '#120a2e'];
    m.lathe([[2.15, 0], [1.95, 0.5], [1.5, 2.1], [1.12, 3.7]], 11, robe, MAT.CLOTH, { flat: true, colours: [shade(robe, 0.8), robe, shade(robe, 1.12)] });
    m.lathe([[2.2, 0], [2.2, 0.16], [2.0, 0.3]], 11, gold, MAT.METAL, { flat: true });
    m.at({ z: 0.34 }, () => m.face([[-0.5, 0.3, 1.78], [0.5, 0.3, 1.78], [0.34, 3.5, 0.98], [-0.34, 3.5, 0.98]], '#cdbdf5', MAT.CLOTH));
    m.lathe([[1.98, 2.75], [1.66, 3.5], [0.82, 4.35]], 11, cloak, MAT.CLOTH, { flat: true, phase: 0.28, colours: [cloak, shade(cloak, 1.14)] });
    m.lathe([[2.02, 2.66], [2.04, 2.84], [1.94, 2.9]], 11, gold, MAT.METAL, { flat: true, phase: 0.28 });
    [-1, 1].forEach((k) => {
        m.at({ x: k * 1.5, y: 3.62, z: 0.1, rz: -k * 0.45 }, () => m.ball(4, 7, (d) => 0.72 + (d[1] > 0 ? 0.08 : -0.1), '#c3b8d6', MAT.STONE, { flat: true }));
        m.at({ x: k * 1.62, y: 4.05, z: 0, rz: -k * 0.5 }, () => crystal(m, 0.2, 1, '#a06be8'));
        m.beam([k * 1.6, 3.3, 0.35], [k * 1.98, 2.25, 1.35], 0.84, shade(robe, 1.08), MAT.CLOTH);
        m.at({ x: k * 2.05, y: 2.12, z: 1.52 }, () => m.ball(4, 7, () => 0.4, '#d6cce2', MAT.STONE, { flat: true }));
    });
    m.at({ y: 5.05, z: 0.05 }, () => {
        m.ball(7, 10, (d) => 1.12 + (d[1] > 0.55 ? (d[1] - 0.55) * 0.95 : 0) - (d[2] > 0.72 ? 0.34 : 0), cloak, MAT.CLOTH, { flat: true });
        m.at({ z: 0.42, y: -0.06, sx: 0.72, sy: 0.86, sz: 0.55 }, () => m.ball(8, 14, () => 1, night, MAT.PLAIN));
        for (let i = 0; i < 14; i += 1) {
            const q = (k, r, z) => { const a = (k / 14) * Math.PI * 2; return [Math.sin(a) * r * 0.86, Math.cos(a) * r * 1.03 - 0.05, z]; };
            m.face([q(i, 0.82, 0.86), q(i, 0.98, 0.72), q(i + 1, 0.98, 0.72), q(i + 1, 0.82, 0.86)], gold, MAT.METAL);
        }
        [-1, 1].forEach((k) => m.at({ x: k * 0.27, y: 0.05, z: 0.93, rz: k * 0.18, sx: 1.25, sy: 0.72 }, () => m.ball(5, 10, () => 0.16, '#a8f4ff', MAT.LAMP)));
        [[0, 1.42, 0.24, 1.25, '#c08bff'], [-0.42, 1.2, 0.17, 0.85, '#8a55dc'], [0.42, 1.2, 0.17, 0.85, '#8a55dc']].forEach(([x, y, r, h, c]) => m.at({ x, y, z: 0.1, rz: -x * 0.7 }, () => crystal(m, r, h, c)));
    });
    m.at({ x: 2.2, z: 1.66 }, () => {
        m.lathe([[0.12, 0], [0.1, 5.7]], 7, '#8a5d35', MAT.WOOD, { flat: true });
        m.lathe([[0.2, 5.4], [0.34, 5.8], [0.2, 6.0]], 8, gold, MAT.METAL, { flat: true });
        m.at({ y: 6.05 }, () => crystal(m, 0.36, 1.5, '#8fe6ff'));
        [-1, 1].forEach((k) => m.at({ x: k * 0.3, y: 5.9, rz: -k * 0.5 }, () => crystal(m, 0.13, 0.7, '#c08bff')));
    });
    return m;
}

/** Draws a model once on a card of its own and gives the picture's address. */
function draw({ mesh, camera, light, width, heart }) {
    const height = Math.round(width / camera.aspect);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('No WebGL2');
    const L = LIGHT[light] || LIGHT.day;
    const dir = norm(L.dir);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data(), gl.STATIC_DRAW);
    const stride = FLOATS * 4;
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, stride, 12);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, stride, 16);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, stride, 20);
    [0, 1, 2, 3].forEach((i) => gl.enableVertexAttribArray(i));
    gl.enable(gl.DEPTH_TEST);

    const sunView = mul(flat(15, 1, 60), looking(dir.map((v) => v * 30), [0, 0, 0]));
    const map = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    const shadow = program(gl, VS, DARK);
    gl.useProgram(shadow);
    gl.uniformMatrix4fv(gl.getUniformLocation(shadow, 'view'), false, sunView);
    gl.viewport(0, 0, 2048, 2048);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const paint = program(gl, VS, SHADE);
    gl.useProgram(paint);
    const at = (name) => gl.getUniformLocation(paint, name);
    gl.uniformMatrix4fv(at('view'), false, mul(lens(camera.fov, camera.aspect, 1, 80), looking(camera.eye, camera.look)));
    gl.uniformMatrix4fv(at('sunView'), false, sunView);
    [['eye', camera.eye], ['dir', dir], ['sun', L.sun], ['sky', L.sky], ['low', L.low], ['gate', heart]].forEach(([name, value]) => gl.uniform3fv(at(name), value));
    gl.uniform1f(at('glow'), L.glow);
    gl.uniform1i(at('dark'), 0);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            if (blob) resolve(URL.createObjectURL(blob)); else reject(new Error('empty picture'));
        }, 'image/webp', 0.94);
    });
}

const pictures = new Map();
function once(key, paint) {
    if (!pictures.has(key)) {
        const picture = new Promise((resolve) => { resolve(paint()); });
        picture.catch(() => pictures.delete(key));
        pictures.set(key, picture);
    }
    return pictures.get(key);
}

/** The gate for a part of the day and a month, as an address for `<img>`. */
export const portalPicture = (light, month) => once(`gate|${light}|${month}`, () => draw({ mesh: model(month), camera: STAGE_CAMERA, light, width: 1600, heart: [GATE.x, GATE.y, GATE.z + 1.2] }));

const KEEPER_CAMERA = { eye: [0, 4.6, 22], look: [0, 3.85, 0], fov: 0.4, aspect: 0.74 };
/** The Guardian, lit for the same hour. */
export const guardianPicture = (light) => once(`guardian|${light}`, () => draw({ mesh: keeper(), camera: KEEPER_CAMERA, light, width: 640, heart: [0, 4, -2] }));
