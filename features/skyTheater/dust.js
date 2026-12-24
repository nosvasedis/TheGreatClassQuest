// features/skyTheater/dust.js — the light things a visitor leaves in the air: puffs, glints, embers,
// petals, coins. Every kind is drawn once on a small canvas and then only stamped.

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function stamp(size, draw) {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d'); g.translate(size / 2, size / 2); draw(g, size / 2); return c;
}
const soft = (r, g, b, core = 0.9) => stamp(48, (c, R) => { const f = c.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, `rgba(${r},${g},${b},${core})`); f.addColorStop(0.45, `rgba(${r},${g},${b},${core * 0.55})`); f.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = f; c.fillRect(-R, -R, R * 2, R * 2); });
/** A round puff with light on top, in the manner of the header's clouds. */
const puff = (top, low) => stamp(48, (c, R) => { const f = c.createRadialGradient(-R * 0.2, -R * 0.35, R * 0.1, 0, 0, R * 0.96); f.addColorStop(0, top); f.addColorStop(0.72, low); f.addColorStop(1, low.replace(/[\d.]+\)$/, '0)')); c.fillStyle = f; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); });
const glint = (color) => stamp(48, (c, R) => {
    const f = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.6); f.addColorStop(0, color.replace('1)', '0.5)')); f.addColorStop(1, color.replace('1)', '0)')); c.fillStyle = f; c.fillRect(-R, -R, R * 2, R * 2);
    c.fillStyle = color; c.beginPath(); for (let i = 0; i < 4; i += 1) { c.rotate(Math.PI / 2); c.moveTo(0, -R * 0.92); c.quadraticCurveTo(R * 0.09, -R * 0.09, R * 0.92, 0); c.quadraticCurveTo(R * 0.09, R * 0.09, 0, R * 0.92); c.quadraticCurveTo(-R * 0.09, R * 0.09, -R * 0.92, 0); c.quadraticCurveTo(-R * 0.09, -R * 0.09, 0, -R * 0.92); } c.fill();
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(0, 0, R * 0.16, 0, 7); c.fill();
});
const petal = (a, b) => stamp(32, (c, R) => { const f = c.createLinearGradient(-R, -R, R, R); f.addColorStop(0, a); f.addColorStop(1, b); c.fillStyle = f; c.beginPath(); c.roundRect(-R * 0.72, -R * 0.42, R * 1.44, R * 0.84, R * 0.36); c.fill(); });
const plume = (a, b) => stamp(48, (c, R) => { const f = c.createLinearGradient(0, -R, 0, R); f.addColorStop(0, a); f.addColorStop(1, b); c.fillStyle = f; c.beginPath(); c.moveTo(0, -R * 0.9); c.quadraticCurveTo(R * 0.52, -R * 0.1, 0, R * 0.78); c.quadraticCurveTo(-R * 0.4, -R * 0.1, 0, -R * 0.9); c.fill(); c.strokeStyle = b; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -R * 0.6); c.lineTo(0, R * 0.92); c.stroke(); });
const coin = () => stamp(48, (c, R) => { const f = c.createLinearGradient(-R, -R, R, R); f.addColorStop(0, '#fff3b8'); f.addColorStop(0.5, '#ffcb47'); f.addColorStop(1, '#ee9a1c'); c.fillStyle = f; c.beginPath(); c.arc(0, 0, R * 0.8, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,250,220,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * 0.56, 0, 7); c.stroke(); });

let STAMPS = null;
function stamps() {
    STAMPS ||= {
        smoke: { day: [puff('rgba(255,255,255,0.95)', 'rgba(226,236,255,0.8)')], night: [puff('rgba(226,228,255,0.8)', 'rgba(150,152,226,0.6)')] },
        stardust: { day: [glint('rgba(255,240,180,1)'), glint('rgba(255,255,255,1)'), glint('rgba(255,214,236,1)')], night: [glint('rgba(255,236,160,1)'), glint('rgba(214,204,255,1)'), glint('rgba(176,240,255,1)')] },
        comet: { day: [glint('rgba(255,236,150,1)'), glint('rgba(255,255,255,1)')], night: [glint('rgba(255,226,130,1)'), glint('rgba(255,250,224,1)')] },
        ember: { day: [soft(255, 176, 72, 1), soft(255, 224, 130, 1), soft(255, 132, 84, 0.95)], night: [soft(255, 170, 70, 1), soft(255, 226, 140, 1), soft(255, 120, 150, 0.95)] },
        confetti: { day: [petal('#ff9aab', '#ff6f86'), petal('#ffe08a', '#ffbe3d'), petal('#9fdcff', '#56b5f5'), petal('#a8ecc4', '#5fce97'), petal('#d6c2ff', '#a385f0')] },
        feather: { day: [plume('#ffffff', '#cfdcf7')], night: [plume('#eef0ff', '#aab2f0')] },
        coin: { day: [coin()] },
        snow: { day: [soft(255, 255, 255, 1)] },
        lift: { day: [glint('rgba(255,246,180,1)'), glint('rgba(200,255,232,1)')] }
    };
    return STAMPS;
}

/** speed, spread and life (s) of one speck, before the scale of the sky is applied. */
const NATURE = {
    smoke: { size: [11, 19], life: [0.9, 1.5], v: 7, rise: -4, grow: 1.1, spin: 0, a: 0.85 },
    stardust: { size: [9, 18], life: [0.7, 1.4], v: 9, fall: 12, grow: -0.7, spin: 1.2, a: 1 },
    comet: { size: [8, 18], life: [0.5, 1.2], v: 16, fall: 10, grow: -0.8, spin: 1.6, a: 1 },
    ember: { size: [5, 11], life: [0.5, 1.1], v: 12, rise: -16, grow: -0.8, spin: 0, a: 1 },
    confetti: { size: [6, 9], life: [1.3, 2.1], v: 16, fall: 34, grow: 0, spin: 7, a: 1, flip: 9 },
    feather: { size: [11, 15], life: [2, 2.8], v: 6, fall: 20, grow: 0, spin: 1.1, a: 0.95 },
    coin: { size: [8, 11], life: [1, 1.5], v: 9, fall: 62, grow: 0, spin: 0, a: 1, flip: 11 },
    snow: { size: [4, 8], life: [1.2, 2.2], v: 8, fall: 14, grow: 0, spin: 0, a: 0.9 },
    lift: { size: [10, 18], life: [1, 1.5], v: 3, rise: -44, grow: -0.4, spin: 1.4, a: 1 }
};

export function createDust({ night = false, scale = 1, limit = 90, wind = 0 } = {}) {
    let specks = [];
    /** o.push = [vx, vy] in px/s on top of the speck's own nature */
    function add(kind, x, y, { push, size = 1, back = true } = {}) {
        const n = NATURE[kind]; if (!n || specks.length >= limit) return;
        const set = stamps()[kind]; const a = rand(0, Math.PI * 2);
        specks.push({ img: pick((night && set.night) || set.day), n, x, y, back, vx: Math.cos(a) * n.v * rand(0.3, 1) + (push?.[0] || 0) + wind, vy: Math.sin(a) * n.v * rand(0.3, 1) + (push?.[1] || 0), g: (n.fall || n.rise || 0) * rand(0.7, 1.3), size: rand(...n.size) * scale * size, r: rand(0, 6), w: (n.spin || 0) * rand(-1, 1), age: 0, life: rand(...n.life), ph: rand(0, 6) });
    }
    function burst(kind, x, y, count, force = 70, aim = null) {
        for (let i = 0; i < count; i += 1) { const a = aim ? aim[0] + rand(-aim[1], aim[1]) : (i / count) * Math.PI * 2 + rand(-0.3, 0.3); const f = force * scale * rand(0.45, 1.1); add(kind, x, y, { push: [Math.cos(a) * f, Math.sin(a) * f], back: false }); }
    }
    function step(dt) {
        const drag = Math.exp(-2.4 * dt);
        for (const s of specks) { s.age += dt; s.vx *= drag; s.vy = s.vy * drag + s.g * dt * 2; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.w * dt; }
        specks = specks.filter((s) => s.age < s.life);
    }
    /** back = what lies behind the visitor, else what flew off in front of it */
    function draw(g, back) {
        for (const s of specks) {
            if (s.back !== back) continue;
            const t = s.age / s.life; const d = Math.max(0.5, s.size * (1 + s.n.grow * t));
            g.globalAlpha = s.n.a * Math.min(1, t * 9) * (t > 0.55 ? (1 - t) / 0.45 : 1);
            g.save(); g.translate(s.x, s.y); if (s.r) g.rotate(s.r); if (s.n.flip) g.scale(1, Math.cos(s.age * s.n.flip + s.ph)); g.drawImage(s.img, -d / 2, -d / 2, d, d); g.restore();
        }
        g.globalAlpha = 1;
    }
    return { add, burst, step, draw, get count() { return specks.length; } };
}
