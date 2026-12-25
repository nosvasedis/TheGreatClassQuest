// The award sparks, painted once.
// A burst used to be dozens of little elements, each its own moving layer. Here a whole ring of
// sparks is painted into one small picture while the page is idle; a celebration then moves two or
// three pictures instead of forty, so it looks the same on a weak laptop as on a strong one.
// Used by ui/awardFx.js. Until the pictures are ready the flying stars and rings play alone.

import { quietly } from '../utils/runtimeMetrics.js';
import { VIRTUE_JOBS } from './awardVirtueFx.js';
import { WAVE_JOBS } from './awardWave.js';

const TONES = {
    sky: ['#ffffff', '#7dd3fc', '#38bdf8'],
    violet: ['#ffffff', '#e879f9', '#a78bfa'],
    gold: ['#fffbeb', '#fde047', '#fb923c'],
    teamwork: ['#ffffff', '#c4b5fd', '#8b5cf6'],
    creativity: ['#ffffff', '#f9a8d4', '#ec4899'],
    respect: ['#ffffff', '#6ee7b7', '#10b981'],
    focus: ['#fffbeb', '#fcd34d', '#f59e0b']
};

const STAR_POINTS = Array.from({ length: 10 }, (_, i) => {
    const a = (-90 + i * 36) * Math.PI / 180;
    const r = i % 2 ? 0.47 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r];
});

function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}

function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function glowDot(g, x, y, r, color) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, '#ffffff');
    fill.addColorStop(0.22, '#ffffff');
    fill.addColorStop(0.4, color);
    fill.addColorStop(1, rgba(color, 0));
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
}

function starPath(g, x, y, r, turn = 0) {
    g.beginPath();
    STAR_POINTS.forEach(([px, py], i) => {
        const cx = x + (px * Math.cos(turn) - py * Math.sin(turn)) * r;
        const cy = y + (px * Math.sin(turn) + py * Math.cos(turn)) * r;
        if (i) g.lineTo(cx, cy); else g.moveTo(cx, cy);
    });
    g.closePath();
}

function paintStar(g, x, y, r, [light, mid, deep], turn = 0) {
    const fill = g.createLinearGradient(x - r * 0.4, y - r, x + r * 0.4, y + r);
    fill.addColorStop(0, light);
    fill.addColorStop(0.5, mid);
    fill.addColorStop(1, deep);
    starPath(g, x, y, r, turn);
    g.fillStyle = fill;
    g.lineJoin = 'round';
    g.lineWidth = Math.max(1, r * 0.14);
    g.strokeStyle = rgba(deep, 0.9);
    g.fill();
    g.stroke();
}

/** A ring of sparks thrown outward, each with a short streak pointing back to the middle. */
function paintDust(tone) {
    const c = canvas(340, 340);
    const g = c.getContext('2d');
    const colors = TONES[tone];
    const count = 26;
    for (let i = 0; i < count; i += 1) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.2;
        const d = 62 + Math.random() * 92;
        const x = 170 + Math.cos(a) * d;
        const y = 170 + Math.sin(a) * d;
        const color = colors[1 + (i % 2)];
        const streak = g.createLinearGradient(170 + Math.cos(a) * d * 0.62, 170 + Math.sin(a) * d * 0.62, x, y);
        streak.addColorStop(0, rgba(color, 0));
        streak.addColorStop(1, rgba(color, 0.75));
        g.strokeStyle = streak;
        g.lineWidth = 2.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(170 + Math.cos(a) * d * 0.62, 170 + Math.sin(a) * d * 0.62);
        g.lineTo(x, y);
        g.stroke();
        glowDot(g, x, y, 5 + Math.random() * 7, color);
    }
    return c;
}

/** A wider, looser ring of little stars. */
function paintTwinkles(tone) {
    const c = canvas(380, 380);
    const g = c.getContext('2d');
    for (let i = 0; i < 13; i += 1) {
        const a = (Math.PI * 2 * i) / 13 + Math.random() * 0.3;
        const d = 88 + (i % 3) * 30 + Math.random() * 16;
        paintStar(g, 190 + Math.cos(a) * d, 190 + Math.sin(a) * d, 7 + Math.random() * 7, TONES[tone], Math.random() * 1.2);
    }
    return c;
}

/** Twelve soft rays of light. */
function paintRays() {
    const c = canvas(440, 440);
    const g = c.getContext('2d');
    g.translate(220, 220);
    for (let i = 0; i < 12; i += 1) {
        const long = i % 2 ? 176 : 216;
        const fill = g.createRadialGradient(0, 0, 24, 0, 0, long);
        fill.addColorStop(0, 'rgba(255, 247, 200, 0.9)');
        fill.addColorStop(0.45, 'rgba(253, 224, 71, 0.5)');
        fill.addColorStop(1, 'rgba(251, 146, 60, 0)');
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, long, -0.13, 0.13);
        g.closePath();
        g.fill();
        g.rotate(Math.PI / 6);
    }
    return c;
}

/** A sheet of falling stars for the supernova. */
function paintRain() {
    const c = canvas(360, 300);
    const g = c.getContext('2d');
    for (let i = 0; i < 11; i += 1) {
        const x = 24 + (i * 312) / 10 + (Math.random() - 0.5) * 18;
        const y = 24 + ((i * 7) % 11) * 24 + Math.random() * 10;
        paintStar(g, x, y, 8 + Math.random() * 8, i % 3 ? TONES.gold : ['#ffffff', '#fffbeb', '#fcd34d'], Math.random() * 1.2);
    }
    return c;
}

/** A flying star with its tail, heading right. */
function paintComet(tone) {
    const c = canvas(150, 56);
    const g = c.getContext('2d');
    const [, mid, deep] = TONES[tone];
    const tail = g.createLinearGradient(4, 0, 122, 0);
    tail.addColorStop(0, rgba(deep, 0));
    tail.addColorStop(0.65, rgba(mid, 0.55));
    tail.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
    g.fillStyle = tail;
    g.beginPath();
    g.moveTo(4, 28);
    g.quadraticCurveTo(84, 20, 122, 14);
    g.lineTo(122, 42);
    g.quadraticCurveTo(84, 36, 4, 28);
    g.fill();
    glowDot(g, 122, 28, 27, mid);
    paintStar(g, 122, 28, 18, TONES[tone], 0.35);
    return c;
}

const JOBS = [
    ['comet-sky', () => paintComet('sky')], ['comet-violet', () => paintComet('violet')], ['comet-gold', () => paintComet('gold')],
    ['dust-sky', () => paintDust('sky')], ['dust-violet', () => paintDust('violet')], ['dust-gold', () => paintDust('gold')],
    ['twinkle-violet', () => paintTwinkles('violet')], ['twinkle-gold', () => paintTwinkles('gold')],
    ['rays', paintRays], ['rain', paintRain],
    ...['teamwork', 'creativity', 'respect', 'focus'].map((v) => [`dust-${v}`, () => paintDust(v)]),
    ...VIRTUE_JOBS, ...WAVE_JOBS
];

let started = false;
const ready = new Set();

/** Is this picture painted and decoded? */
export function hasSprite(name) {
    return ready.has(name);
}

/** Paints the pictures one at a time while the page is idle, and hands each to `root` as --fx-<name>. */
export function prepareAwardSprites(root) {
    if (started || typeof document === 'undefined' || !root) return;
    started = true;
    const idle = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 180 }) : (fn) => setTimeout(fn, 60);
    const queue = [...JOBS];
    const next = () => {
        const job = queue.shift();
        if (!job) return;
        const [name, paint] = job;
        paint().toBlob((blob) => {
            if (blob) {
                const url = URL.createObjectURL(blob);
                const picture = new Image();
                picture.src = url;
                picture.decode().then(() => {
                    root.style.setProperty(`--fx-${name}`, `url("${url}")`);
                    ready.add(name);
                }).catch(quietly('ui/awardFxSprites.js'));
            }
            idle(next);
        });
    };
    idle(next);
}
