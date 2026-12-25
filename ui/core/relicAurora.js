// ui/core/relicAurora.js — <relic-aurora family="purse">: the live aurora behind a Legendary Artifact.
// One small WebGL picture is painted about 30 times a second for each relic family on screen and copied
// behind its relics; nothing runs when none is in view. The element comes with a still aurora inside, and
// that one stays when the computer is weak, prefers no motion, has no WebGL, or turns out to be too slow.
import { AURORA, AURORA_GLSL } from '../../features/relicAuroraCore.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';

const SIZE = 224;
const FRAME_MS = 32;
/** Slower than this for most of WATCHED frames and the live light rests until the app is opened again. */
const SLOW_MS = 42;
const WATCHED = 80;

const inView = new Set();
let gl = null;
let sky = null;
let spots = null;
let resting = false;
let running = 0;
let painted = 0;
let before = 0;
let gaps = [];

const calm = () => {
    if (document.documentElement.dataset.wxLite === '1' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    try { return detectLowPowerTier(); } catch { return false; }
};

function openSky() {
    if (gl) return true;
    sky = document.createElement('canvas');
    sky.width = sky.height = SIZE;
    gl = sky.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    sky.addEventListener('webglcontextlost', rest);
    const program = gl.createProgram();
    const add = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); };
    add(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 p; void main() { p = a; gl_Position = vec4(a, 0., 1.); }');
    add(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 p; uniform float t; uniform vec3 A, B; ${AURORA_GLSL} void main() { vec4 c = aurora(p, t, A, B); gl_FragColor = vec4(c.rgb * c.a, c.a); }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    spots = { t: gl.getUniformLocation(program, 't'), A: gl.getUniformLocation(program, 'A'), B: gl.getUniformLocation(program, 'B') };
    return true;
}

/** The still aurora takes over everywhere. */
function rest() {
    resting = true;
    cancelAnimationFrame(running);
    running = 0;
    inView.forEach((el) => el.still());
    inView.clear();
}

function frame(now) {
    running = 0;
    if (!inView.size || resting) return;
    running = requestAnimationFrame(frame);
    if (before) gaps.push(now - before);
    before = now;
    if (gaps.length >= WATCHED) {
        const middle = gaps.sort((a, b) => a - b)[WATCHED >> 1];
        gaps = [];
        if (middle > SLOW_MS) { rest(); return; }
    }
    if (now - painted < FRAME_MS - 6) return;
    painted = now;
    const families = new Map();
    inView.forEach((el) => families.set(el.family, [...(families.get(el.family) || []), el]));
    families.forEach((list, family) => {
        const [a, b] = AURORA[family];
        gl.uniform1f(spots.t, now / 1000);
        gl.uniform3fv(spots.A, a);
        gl.uniform3fv(spots.B, b);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        list.forEach((el) => el.show(sky));
    });
}

function wake() {
    if (running || resting || !inView.size) return;
    before = 0;
    gaps = [];
    running = requestAnimationFrame(frame);
}

const watcher = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting && target.isConnected && !resting) inView.add(target);
        else inView.delete(target);
    });
    if (inView.size && !openSky()) { rest(); return; }
    wake();
}) : null;

// A hidden tab stops its frames by itself; its long pause must not count as slowness.
document.addEventListener('visibilitychange', () => { before = 0; gaps = []; });

class RelicAurora extends HTMLElement {
    get family() { const f = this.getAttribute('family'); return AURORA[f] ? f : 'retired'; }

    connectedCallback() {
        this.still();
        if (!resting && watcher && !calm()) watcher.observe(this);
    }

    disconnectedCallback() {
        watcher?.unobserve(this);
        inView.delete(this);
    }

    show(picture) {
        if (!this.pen) {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = SIZE;
            this.pen = canvas.getContext('2d');
            this.append(canvas);
            this.classList.add('is-live');
        }
        this.pen.clearRect(0, 0, SIZE, SIZE);
        this.pen.drawImage(picture, 0, 0);
    }

    still() {
        this.querySelector('canvas')?.remove();
        this.pen = null;
        this.classList.remove('is-live');
    }
}

if (!customElements.get('relic-aurora')) customElements.define('relic-aurora', RelicAurora);
