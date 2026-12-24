// ui/modals/realmRaidStrikes.js — the heroes strike Eldhorn's shield (lazy, from ui/modals/realmRaid.js).
//
// Each hero who earned stars steps up alone: their picture, their name, their move. The move is light
// drawn on one canvas, in the hero class's own shape and way of moving; the more stars that hero earned
// that day, the bigger it is. The class's pane of glass starts as it was before these strikes and fills
// with every hit, so the class sees what its stars did. A tap goes to the next hero.
//
// Light on weak laptops: the canvas runs only while something is moving, sprites are drawn once,
// `lite` keeps far fewer sparks at a lower resolution, and reduced motion (`still`) uses no canvas.
import { paneScale, coatFor } from '../../features/realmRaidArt.mjs';
import { heroPicHtml, toolSvg, turnMs, attackCall, bossReaction } from '../../features/realmRaidHeroes.mjs';
import { playRaidSfx } from '../../features/realmRaidAudio.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { fadeIn, fadeOut } from './raidMotion.js';

const TAU = Math.PI * 2;
const fmt = (n) => (Math.round((Number(n) || 0) * 2) / 2).toLocaleString('en-GB', { maximumFractionDigits: 1 });
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

// ─── Light ───────────────────────────────────────────────────────────────────

function star(points, inner) {
    let d = '';
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 ? inner : 46;
        const a = -Math.PI / 2 + (i * Math.PI) / points;
        d += `${i ? 'L' : 'M'}${50 + Math.cos(a) * r} ${50 + Math.sin(a) * r}`;
    }
    return `${d}Z`;
}

function gear() {
    let d = '';
    for (let i = 0; i < 32; i++) {
        const r = i % 4 < 2 ? 46 : 35;
        const a = (i / 32) * TAU;
        d += `${i ? 'L' : 'M'}${50 + Math.cos(a) * r} ${50 + Math.sin(a) * r}`;
    }
    return `${d}ZM66 50A16 16 0 1 0 34 50A16 16 0 1 0 66 50Z`;
}

const SHAPES = {
    shield: 'M50 5 L88 18 V50 C88 74 68 88 50 96 C32 88 12 74 12 50 V18Z M50 20 V82 M26 46 H74',
    orb: 'M50 18A32 32 0 1 1 49.9 18Z',
    sword: 'M96 50 L82 57 H34 V72 H26 V57 H8 V43 H26 V28 H34 V43 H82Z',
    gear: gear(),
    spear: 'M98 50 L68 64 L73 54 H2 V46 H73 L68 36Z',
    wind: 'M4 60 Q40 14 96 40 Q62 40 48 58 Q34 76 4 60Z',
    heart: 'M50 90 C12 60 6 42 10 28 C16 10 40 10 50 30 C60 10 84 10 90 28 C94 42 88 60 50 90Z',
    star: star(5, 20),
    spark: star(4, 9)
};
const LETTERS = ['A', 'B', 'C', 'E', 'G', 'S', 'W', '?', '!'];

/** How each hero class's light looks and flies. */
const STYLES = {
    guardian: { shape: 'shield', path: 'line', size: 74, count: [1, 2, 3, 5], hit: 'wall' },
    sage: { shape: 'orb', path: 'orbit', size: 40, count: [2, 4, 6, 14], hit: 'star', rain: 'star' },
    paladin: { shape: 'sword', path: 'line', size: 84, count: [1, 2, 3, 6], hit: 'slash', aim: true },
    artificer: { shape: 'gear', path: 'arc', size: 60, count: [1, 3, 5, 10], hit: 'sparks', spin: 9 },
    scholar: { shape: 'letter', path: 'wave', size: 46, count: [3, 6, 10, 20], hit: 'letter' },
    vanguard: { shape: 'spear', path: 'around', size: 96, count: [1, 4, 4, 12], hit: 'star', aim: true },
    nomad: { shape: 'wind', path: 'spiral', size: 62, count: [2, 3, 5, 10], hit: 'wind', aim: true },
    patron: { shape: 'heart', path: 'wave', size: 50, count: [1, 4, 7, 16], hit: 'heart', rain: 'heart' },
    adventurer: { shape: 'star', path: 'arc', size: 56, count: [1, 3, 6, 14], hit: 'star', spin: 6 }
};

const sprites = new Map();
/** A shape of light, drawn once per colour. */
function sprite(shape, color) {
    const key = `${shape}|${color}`;
    if (sprites.has(key)) return sprites.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (shape === 'glow') {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, '#ffffff');
        r.addColorStop(0.18, color);
        r.addColorStop(1, 'transparent');
        g.globalAlpha = 0.9;
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
    } else {
        g.shadowColor = color;
        g.shadowBlur = 16;
        const fill = g.createLinearGradient(0, 20, 0, 108);
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(1, color);
        g.fillStyle = fill;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 3;
        if (shape.length <= 1) {
            g.font = `400 84px ${getComputedStyle(document.documentElement).getPropertyValue('--gcq-font-title') || 'sans-serif'}`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(shape, 64, 68);
        } else {
            g.translate(14, 14);
            const p = new Path2D(SHAPES[shape] || SHAPES.star);
            g.fill(p, 'evenodd');
            g.stroke(p);
        }
    }
    sprites.set(key, c);
    return c;
}

const shapeOf = (name, k) => (name === 'letter' ? LETTERS[k % LETTERS.length] : name);

/** The canvas: sparks, flying shapes and rings. It sleeps whenever nothing is alive. */
function createLight(canvas, { lite = false } = {}) {
    const g = canvas.getContext('2d');
    const scale = lite ? 0.75 : Math.min(1.5, window.devicePixelRatio || 1);
    const budget = lite ? 90 : 420;
    let list = [];
    let frame = 0;
    let last = 0;
    let w = 0;
    let h = 0;
    const fit = () => {
        const box = canvas.getBoundingClientRect();
        if (Math.abs(box.width - w) < 1 && Math.abs(box.height - h) < 1) return;
        w = box.width;
        h = box.height;
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
    };
    const draw = (img, x, y, size, alpha, rot = 0, sx = 1) => {
        if (alpha <= 0 || size <= 0) return;
        g.globalAlpha = Math.min(1, alpha);
        g.setTransform(scale, 0, 0, scale, x * scale, y * scale);
        if (rot) g.rotate(rot);
        g.drawImage(img, (-size * sx) / 2, -size / 2, size * sx, size);
    };
    const step = (now) => {
        const raw = (now - last) / 1000;
        if (lite && raw < 0.03) { frame = requestAnimationFrame(step); return; }
        const dt = Math.min(0.05, raw);
        last = now;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, canvas.width, canvas.height);
        g.globalCompositeOperation = 'lighter';
        const next = [];
        for (const p of list) {
            p.wait -= dt;
            if (p.wait > 0) { next.push(p); continue; }
            p.age += dt;
            const t = p.age / p.life;
            if (t >= 1) { p.end?.(); continue; }
            next.push(p);
            if (p.kind === 'ring') {
                g.setTransform(scale, 0, 0, scale, p.x * scale, p.y * scale);
                g.globalAlpha = (1 - t) * p.alpha;
                g.strokeStyle = p.color;
                g.lineWidth = Math.max(1, p.width * (1 - t));
                g.beginPath();
                g.arc(0, 0, p.size * (0.15 + 0.85 * (1 - (1 - t) ** 3)), 0, TAU);
                g.stroke();
            } else if (p.kind === 'slash') {
                draw(p.img, p.x, p.y, p.size * 0.16 * (1 - t), 1 - t * t, p.rot, 7 * Math.min(1, t * 5));
            } else if (p.kind === 'shot') {
                const [x, y, a] = p.path(t);
                const grow = Math.min(1, t * 6);
                draw(sprite('glow', p.color), x, y, p.size * 2.1 * grow, 0.75);
                draw(p.img, x, y, p.size * grow, 1, p.aim ? a : p.spin * p.age);
                p.trail += dt * (lite ? 26 : 90);
                while (p.trail > 1) { p.trail--; spark(x + rand(-5, 5), y + rand(-5, 5), p.color, { v: 26, life: 0.5, size: p.size * 0.34 }); }
            } else {
                p.vy += p.g * dt;
                const drag = 1 - Math.min(1, p.drag * dt);
                p.vx *= drag;
                p.vy *= drag;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.rot += p.spin * dt;
                draw(p.img, p.x, p.y, p.size * (p.grow ? 0.3 + t * p.grow : 1 - t * 0.6), p.alpha * (1 - t * t), p.rot);
            }
        }
        list = next; // (sparks added while reading `list` were read too)
        if (list.length) frame = requestAnimationFrame(step);
        else { frame = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); }
    };
    const add = (p, always = false) => {
        if (!always && list.length >= budget) return;
        list.push({ age: 0, wait: 0, alpha: 1, rot: 0, spin: 0, ...p });
        if (!frame) { fit(); last = performance.now(); frame = requestAnimationFrame(step); }
    };
    function spark(x, y, color, { v = 200, life = 0.8, size = 14, g: pull = 0, shape = 'glow', wait = 0, angle = rand(0, TAU), drag = 1.6, spin = 0 } = {}) {
        const speed = v * rand(0.35, 1);
        add({ kind: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, g: pull, drag, life: life * rand(0.6, 1), size: size * rand(0.6, 1.2), img: sprite(shape, color), wait, spin });
    }
    return {
        lite, spark,
        get size() { fit(); return { w, h }; },
        ring: (x, y, color, size, { width = 10, life = 0.7, wait = 0, alpha = 0.9 } = {}) => add({ kind: 'ring', x, y, color, size, width, life, wait, alpha }, true),
        flash: (x, y, color, size, { life = 0.35, wait = 0 } = {}) => add({ kind: 'spark', x, y, vx: 0, vy: 0, g: 0, drag: 0, life, size, grow: 1.1, img: sprite('glow', color), wait }, true),
        slash: (x, y, color, size, rot, wait = 0) => add({ kind: 'slash', x, y, life: 0.42, size, rot, img: sprite('glow', color), wait }, true),
        shot: (path, { color, shape, size, life, wait = 0, aim = false, spin = 0, end }) => add({ kind: 'shot', path, color, img: sprite(shape, color), size, life, wait, aim, spin, trail: 0, end }, true),
        /** Sparks drawn in from all around: a move being gathered. */
        gather(x, y, color, seconds, count, radius) {
            for (let i = 0; i < (lite ? count / 4 : count); i++) {
                const a = rand(0, TAU);
                const r = radius * rand(0.5, 1);
                const life = rand(0.35, 0.6);
                add({ kind: 'spark', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: (-Math.cos(a) * r) / life, vy: (-Math.sin(a) * r) / life, g: 0, drag: 0, life, size: rand(10, 24), img: sprite('glow', color), wait: rand(0, Math.max(0.05, seconds - life)) });
            }
        },
        stop() { cancelAnimationFrame(frame); frame = 0; list = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); }
    };
}

/** The way one shot flies from the hero to the glass: t 0..1 → [x, y, angle]. */
function pathFor(kind, from, to, k, n, unit) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const side = n > 1 ? (k / (n - 1)) * 2 - 1 : 0;
    const at = {
        line: (t) => { const e = t ** 1.7; const s = side * 46 * unit * Math.sin(Math.PI * e); return [from.x + dx * e + nx * s, from.y + dy * e + ny * s]; },
        arc: (t) => { const e = t ** 1.25; return [from.x + dx * e, from.y + dy * e - Math.sin(Math.PI * e) * (120 + 70 * side) * unit]; },
        wave: (t) => { const e = t ** 1.2; const s = Math.sin(e * 9 + k * 1.1) * 40 * unit * Math.sin(Math.PI * e); return [from.x + dx * e + nx * s, from.y + dy * e + ny * s]; },
        orbit: (t) => {
            const a = (k / n) * TAU + t * 7;
            const e = t < 0.42 ? 0 : ((t - 0.42) / 0.58) ** 1.6;
            const r = (64 + 12 * n * 0.3) * unit * (1 - e);
            return [from.x + dx * e + Math.cos(a) * r, from.y + dy * e + Math.sin(a) * r * 0.8];
        },
        around: (t) => { const a = Math.PI + (k / Math.max(1, n)) * TAU; const r = 330 * unit * (1 - t ** 2.2); return n === 1 ? at.line(t) : [to.x + Math.cos(a) * r, to.y + Math.sin(a) * r]; },
        spiral: (t) => {
            const e = Math.min(1, t * 2.2);
            const a0 = Math.atan2(from.y - to.y, from.x - to.x);
            const r = lerp(len, 0, t ** 1.1);
            const a = a0 + (t * 6.5 + side * 0.5) * e;
            return [to.x + Math.cos(a) * r, to.y + Math.sin(a) * r * 0.72];
        },
        rain: (t) => { const x = to.x + side * 210 * unit; return [lerp(x + 60 * unit, to.x + side * 60 * unit, t), lerp(to.y - 460 * unit, to.y, t ** 1.6)]; }
    };
    const fn = at[kind] || at.line;
    return (t) => {
        const [x, y] = fn(t);
        const [x2, y2] = fn(Math.min(1, t + 0.02));
        return [x, y, Math.atan2(y2 - y, x2 - x)];
    };
}

/** What a hit looks like, in the hero class's way. */
function hitFx(light, to, style, color, power, unit) {
    const few = light.lite ? 0.3 : 1;
    light.flash(to.x, to.y, color, (150 + power * 90) * unit);
    light.ring(to.x, to.y, '#ffffff', (70 + power * 46) * unit, { width: 6 + power * 2 });
    if (power >= 2) light.ring(to.x, to.y, color, (120 + power * 70) * unit, { width: 12, wait: 0.07, life: 0.8 });
    if (style.hit === 'wall' && power >= 2) light.ring(to.x, to.y, '#ffffff', (200 + power * 80) * unit, { width: 22, wait: 0.16, life: 0.9, alpha: 0.6 });
    if (style.hit === 'slash') for (let i = 0; i < Math.min(5, power + 1); i++) light.slash(to.x, to.y, i % 2 ? color : '#ffffff', (230 + power * 60) * unit, -0.8 + i * 0.75, i * 0.06);
    for (let i = 0; i < (14 + power * 16) * few; i++) light.spark(to.x, to.y, i % 3 ? color : '#ffffff', { v: (220 + power * 110) * unit, life: 0.7 + power * 0.12, size: 12 + power * 3, g: style.hit === 'sparks' ? 520 : 90 });
    const shape = style.hit === 'slash' || style.hit === 'wall' ? 'spark' : style.hit === 'sparks' ? 'gear' : style.hit;
    for (let i = 0; i < (3 + power * 4) * few; i++) light.spark(to.x, to.y, color, { v: (190 + power * 70) * unit, life: 1.1, size: 22 + power * 5, shape: shapeOf(shape, i), g: 130, spin: rand(-5, 5) });
}

// ─── On the picture ──────────────────────────────────────────────────────────

const lights = new WeakMap();
function lightFor(root, lite) {
    const canvas = root.querySelector('.rr-fx');
    if (!canvas) return null;
    if (!lights.has(canvas)) lights.set(canvas, createLight(canvas, { lite }));
    return lights.get(canvas);
}

function centre(root, el) {
    const base = root.querySelector('.rr-fx').getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { x: box.left + box.width / 2 - base.left, y: box.top + box.height / 2 - base.top };
}

/** The middle of a class's pane of glass (or Eldhorn's heart, when it has none). */
function targetFor(root, classId) {
    const pane = root.querySelector(`.rr-worldbox [data-shard="${CSS.escape(classId)}"]`);
    const el = pane?.querySelector('.eld-pane__logo') || pane?.querySelector('.eld-pane__dark') || pane || root.querySelector('.eld-stage');
    return { ...centre(root, el), pane };
}

/** Plays a one-off class again from its start. */
function kick(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
}

function popNumber(root, to, words, big) {
    const el = document.createElement('span');
    el.className = `rr-pop${big ? ' is-big' : ''}`;
    el.textContent = words;
    const { width } = root.querySelector('.rr-picture').getBoundingClientRect();
    el.style.left = `${Math.min(width - 60, Math.max(60, to.x))}px`;
    el.style.top = `${Math.max(96, to.y)}px`;
    root.querySelector('.rr-battle').appendChild(el);
    setTimeout(() => el.remove(), 1500);
}

function struck(root, to, power, still) {
    kick(to.pane, 'is-hit', 800);
    if (still) return;
    kick(root.querySelector('.eld-stage__stag'), power >= 3 ? 'is-shaken' : 'is-struck', 900);
    if (power >= 3) kick(root.querySelector('.rr-worldbox'), 'is-quake', 620);
}

const unitOf = (light) => Math.max(0.5, Math.min(1.5, Math.min(light.size.h / 640, light.size.w / 900)));

/** New stars while the hall is open: a comet in the colour of what they were for, into the class's pane. */
export function liveStars(root, gains, { lite = false, still = false } = {}) {
    if (!root?.isConnected) return;
    const light = still ? null : lightFor(root, lite);
    gains.forEach(({ classId, gain, art }, i) => setTimeout(() => {
        if (!root.isConnected) return;
        const to = targetFor(root, classId);
        const land = () => {
            if (!root.isConnected) return;
            struck(root, to, 1, still);
            popNumber(root, to, `+${fmt(gain)} ★`, false);
            playRaidSfx('hit', { big: gain >= 6 });
            if (light) hitFx(light, to, STYLES[art.sprite] || STYLES.adventurer, art.color, 1, unitOf(light));
        };
        if (!light) { land(); return; }
        const { w, h } = light.size;
        const style = STYLES[art.sprite] || STYLES.adventurer;
        light.shot(pathFor('arc', { x: w / 2, y: h + 20 }, to, 0, 1, unitOf(light)), { color: art.color, shape: shapeOf(style.shape, i), size: style.size, life: 0.8, spin: style.spin || 0, aim: style.aim, end: land });
    }, i * 420));
}

/** The whole shield breaks: light bursts from every pane. */
export function shatterFx(root, view, { lite = false, still = false } = {}) {
    if (!root?.isConnected || still) return;
    const light = lightFor(root, lite);
    const { glass } = coatFor(view.raid.season.id);
    const u = unitOf(light);
    const heart = centre(root, root.querySelector('.eld-stage'));
    light.flash(heart.x, heart.y, '#ffffff', 900 * u, { life: 0.9 });
    [0, 0.12, 0.26].forEach((wait, i) => light.ring(heart.x, heart.y, i ? glass[i] : '#ffffff', (420 + i * 130) * u, { width: 26, life: 1.2, wait }));
    root.querySelectorAll('.rr-worldbox [data-shard]').forEach((pane, i) => {
        const at = targetFor(root, pane.dataset.shard);
        for (let k = 0; k < (lite ? 3 : 14); k++) light.spark(at.x, at.y, glass[i % glass.length], { v: 380 * u, life: 1.5, size: 20, shape: k % 3 ? 'glow' : 'spark', g: 180, angle: Math.atan2(at.y - heart.y, at.x - heart.x) + rand(-0.7, 0.7), spin: rand(-4, 4) });
    });
    kick(root.querySelector('.rr-worldbox'), 'is-quake', 620);
}

// ─── The strikes ─────────────────────────────────────────────────────────────

/**
 * Every hero of `battle.turns` strikes in turn. Returns { done, next, stop }: `next` lands the hero
 * on screen at once and calls the following one; `stop` ends the strikes. `onSeen(turn)` runs as each
 * hero's strike lands (or is passed over with `next`).
 */
export function playStrikes({ root, view, classId, battle, lite = false, still = false, onSeen = () => {} }) {
    const picture = root.querySelector('.rr-picture');
    const stage = root.querySelector('.rr-battle');
    const light = still ? null : lightFor(root, lite);
    const row = view.rows.find((r) => r.classId === classId) || { stars: 0, share: 0 };
    const { status } = view;
    const turns = battle.turns;
    const pace = turns.length > 16 ? 0.62 : turns.length > 9 ? 0.8 : 1;
    let left = turns.reduce((sum, t) => sum + t.stars, 0);
    let stopped = false;
    let passed = false;
    let wake = null;
    let timer = 0;
    const hero = (id) => root.querySelector(`.rr-hero[data-hero="${CSS.escape(id)}"]`);
    const wait = (ms) => new Promise((resolve) => {
        if (stopped || passed) { resolve(); return; }
        wake = () => { clearTimeout(timer); wake = null; resolve(); };
        timer = setTimeout(wake, ms);
    });

    /** The glass, the class's card and the one big number, as they were with `left` stars still to land. */
    const showLeft = () => {
        const stars = Math.max(0, row.stars - left);
        const pct = row.share ? Math.min(1, stars / row.share) : 0;
        targetFor(root, classId).pane?.querySelectorAll('.eld-pane__lit').forEach((el) => el.style.setProperty('--k', paneScale(pct).toFixed(4)));
        root.querySelector('.rr-who__glass i')?.style.setProperty('--p', pct.toFixed(4));
        const mine = root.querySelector('.rr-who__num b');
        if (mine) mine.textContent = fmt(stars);
        const core = root.querySelector('[data-rr-left]');
        if (core) core.textContent = `${fmt(Math.min(status.hp, Math.max(0, status.hp - status.dealt) + left))} ★`;
    };

    const fire = (turn, from, to, life) => {
        const style = STYLES[turn.art.sprite] || STYLES.adventurer;
        const u = unitOf(light);
        const count = Math.max(1, Math.round(style.count[turn.tier - 1] * (lite && turn.tier > 2 ? 0.5 : 1)));
        for (let k = 0; k < count; k++) {
            const rain = style.rain && turn.tier >= 3 && k % 2;
            const late = count > 1 ? (k / count) * (turn.tier === 4 ? 0.9 : 0.34) : 0;
            light.shot(pathFor(rain ? 'rain' : style.path, from, to, k, count, u), {
                color: turn.art.color, shape: shapeOf(rain ? style.rain : style.shape, k), size: style.size * u * (turn.tier === 4 ? 1.25 : 0.85 + turn.tier * 0.1),
                life, wait: late, aim: style.aim, spin: style.spin || 0,
                end: k ? () => { light.flash(to.x, to.y, turn.art.color, 130 * u); for (let i = 0; i < 5; i++) light.spark(to.x, to.y, turn.art.color, { v: 240 * u, g: 120 }); } : undefined
            });
        }
    };

    const land = (turn, to, k) => {
        left = Math.max(0, left - turn.stars);
        showLeft();
        onSeen(turn);
        const style = STYLES[turn.art.sprite] || STYLES.adventurer;
        if (light && !stopped) hitFx(light, to, style, turn.art.color, turn.tier, unitOf(light));
        struck(root, to, turn.tier, still);
        popNumber(root, to, `+${fmt(turn.stars)} ★`, turn.tier === 4);
        const say = root.querySelector('.rr-say');
        if (say) {
            say.innerHTML = `<b>${esc(view.raid.season.guardian)}</b>${esc(bossReaction(turn.tier, battle.tier, k))}`;
            fadeIn(say, { y: still ? 0 : 6, ms: 280 });
        }
        if (turn.tier >= 3) playRaidSfx('react', { tier: turn.tier });
        const card = hero(turn.studentId);
        card?.classList.add('is-done');
        kick(card, 'is-pulse', 700);
    };

    /** Something of the last hero's leaves while the next one comes in. */
    const leave = (selector) => stage.querySelectorAll(selector).forEach((el) => (still ? el.remove() : fadeOut(el, 280)));

    const take = async (turn, k) => {
        passed = false;
        const ms = still ? 1500 : turnMs(turn.tier) * pace;
        const { art } = turn;
        const ult = turn.ultimate && !still;
        leave('.rr-stand');
        stage.insertAdjacentHTML('afterbegin', `<div class="rr-stand${turn.ultimate ? ' is-ult' : ''}" style="--art:${art.color};--art-deep:${art.deep};--enter:${still ? 0 : 380}ms">
            <span class="rr-stand__pic">${heroPicHtml(turn)}</span>
            <svg class="rr-stand__tool" viewBox="-4 -4 48 108" aria-hidden="true">${toolSvg(art.sprite, art.color, art.deep)}</svg>
            <p><b>${esc(turn.name)}</b><em>${esc(turn.move)}!</em>${turn.ultimate ? `<small>${esc(attackCall(turn, battle.tier))}</small>` : ''}</p>
        </div>`);
        stage.querySelector('.rr-count').textContent = `${k + 1} / ${turns.length}`;
        picture.classList.toggle('is-ult', ult);
        root.querySelectorAll('.rr-hero.is-up').forEach((el) => el.classList.remove('is-up'));
        const card = hero(turn.studentId);
        card?.classList.add('is-up');
        card?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        const to = targetFor(root, classId);
        if (still) {
            playRaidSfx('move', { sprite: art.sprite, tier: turn.tier, hit: 0.3, pace: 1 });
            await wait(420);
            if (!stopped) land(turn, to, k);
            await wait(ms - 420);
            return;
        }
        await wait(400);
        const from = centre(root, stage.querySelector('.rr-stand__pic') || stage);
        const u = unitOf(light);
        if (ult && !passed && !stopped) {
            playRaidSfx('ultimate', { sprite: art.sprite });
            light.gather(from.x, from.y, art.color, 1.25, 120, 330 * u);
            light.ring(from.x, from.y, art.color, 210 * u, { life: 1.2, width: 14 });
            await wait(1300 * pace);
        }
        const fly = (turn.tier === 4 ? 900 : 620 + turn.tier * 60) * pace;
        if (!passed && !stopped) {
            light.flash(from.x, from.y, art.color, 240 * u);
            playRaidSfx('move', { sprite: art.sprite, tier: turn.tier, hit: fly / 1000, pace: 1 });
            fire(turn, from, to, fly / 1000);
            kick(stage.querySelector('.rr-stand'), 'is-cast', 500);
            await wait(fly);
        }
        if (stopped) return;
        land(turn, to, k);
        await wait(Math.max(900, ms - 400 - fly - (ult ? 1300 * pace : 0)));
    };

    const run = async () => {
        stage.innerHTML = `<div class="rr-turnbar"><span class="rr-count"></span><span>Tap for the next hero</span><button type="button" data-rr-battle-stop>Skip all</button></div>`;
        root.classList.add('is-striking');
        showLeft();
        playRaidSfx('rally', { tier: battle.tier });
        await wait(500);
        for (let k = 0; k < turns.length && !stopped; k++) await take(turns[k], k);
        if (stopped) return;
        passed = false;
        picture.classList.remove('is-ult');
        leave('.rr-stand');
        root.querySelectorAll('.rr-hero.is-up').forEach((el) => el.classList.remove('is-up'));
        stage.insertAdjacentHTML('beforeend', `<p class="rr-total"><b>${esc(battle.totalLine)}</b><small>${esc(battle.sub)}</small></p>`);
        playRaidSfx('combo', { big: turns.some((t) => t.tier >= 3), tier: battle.tier });
        await wait(2400);
    };
    const tidy = () => {
        clearTimeout(timer);
        leave('.rr-stand, .rr-turnbar, .rr-total, .rr-pop');
        picture.classList.remove('is-ult');
        root.classList.remove('is-striking');
        root.querySelectorAll('.rr-hero').forEach((el) => el.classList.remove('is-up', 'is-done', 'is-pulse'));
        left = 0;
        showLeft();
    };
    return {
        done: run().finally(tidy),
        next() { passed = true; wake?.(); },
        stop() { stopped = true; light?.stop(); wake?.(); }
    };
}
