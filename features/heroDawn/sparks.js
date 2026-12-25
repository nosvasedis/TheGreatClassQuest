// The one small canvas of the Hero of the Day show: what drifts over the hill this month, the dust behind
// the crown, and the burst of the sunrise. Pictures are painted once; every frame only stamps them.

const TAU = Math.PI * 2;

function stamp(size, paint) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    paint(g, size / 2);
    return c;
}

const glowStamp = (inner, outer) => stamp(48, (g, r) => {
    const light = g.createRadialGradient(0, 0, 0, 0, 0, r);
    light.addColorStop(0, '#fffdf2'); light.addColorStop(0.16, inner); light.addColorStop(0.45, outer); light.addColorStop(1, 'rgba(255,190,80,0)');
    g.fillStyle = light;
    g.fillRect(-r, -r, r * 2, r * 2);
});
const petalStamp = (light, deep) => stamp(32, (g, r) => {
    const shade = g.createLinearGradient(-r * 0.5, -r * 0.7, r * 0.4, r * 0.8);
    shade.addColorStop(0, light); shade.addColorStop(1, deep);
    g.fillStyle = shade;
    g.beginPath(); g.moveTo(0, r * 0.85);
    g.bezierCurveTo(-r * 0.95, r * 0.1, -r * 0.55, -r * 0.85, 0, -r * 0.6);
    g.bezierCurveTo(r * 0.55, -r * 0.85, r * 0.95, r * 0.1, 0, r * 0.85);
    g.fill();
});
const leafStamp = (light, deep) => stamp(36, (g, r) => {
    const shade = g.createLinearGradient(-r * 0.6, 0, r * 0.6, 0);
    shade.addColorStop(0, light); shade.addColorStop(0.5, light); shade.addColorStop(0.52, deep); shade.addColorStop(1, deep);
    g.fillStyle = shade;
    g.beginPath(); g.moveTo(0, r * 0.9); g.quadraticCurveTo(-r * 0.9, 0, 0, -r * 0.9); g.quadraticCurveTo(r * 0.9, 0, 0, r * 0.9); g.fill();
});
const snowStamp = () => stamp(24, (g, r) => {
    const soft = g.createRadialGradient(0, 0, 0, 0, 0, r);
    soft.addColorStop(0, '#fff'); soft.addColorStop(0.5, 'rgba(255,255,255,.85)'); soft.addColorStop(1, 'rgba(230,240,255,0)');
    g.fillStyle = soft;
    g.fillRect(-r, -r, r * 2, r * 2);
});

export function createSparks(canvas, { drift, lite }) {
    const g = canvas.getContext('2d');
    const gold = glowStamp('rgba(255,226,140,.95)', 'rgba(255,186,70,.35)');
    const confetti = [petalStamp('#fff3c0', '#f0a62a'), petalStamp('#ffd9e8', '#e2558f'), petalStamp('#cfe9ff', '#4b8fe0'), petalStamp('#e6dbff', '#8a63dd')];
    const drifting = {
        snow: [snowStamp()],
        petal: [petalStamp('#fff0f6', '#f59cc0'), petalStamp('#ffe3ee', '#ee86b2')],
        leaf: [leafStamp('#f7b445', '#c9621f'), leafStamp('#eec95a', '#b98722')],
        firefly: [gold]
    }[drift];
    const most = lite ? 70 : 190;
    let w = 0;
    let h = 0;
    let bits = [];
    let floaters = [];

    function resize(width, height) {
        w = width; h = height;
        canvas.width = Math.round(w); canvas.height = Math.round(h);
        const count = Math.round((lite ? 12 : 30) * Math.min(1, w / 1000 + 0.35));
        floaters = Array.from({ length: count }, () => ({
            x: Math.random() * w, y: Math.random() * h, s: 0.45 + Math.random() * 0.75, p: Math.random() * TAU,
            spin: (Math.random() - 0.5) * 1.6, art: drifting[Math.floor(Math.random() * drifting.length)]
        }));
    }

    function add(bit) { if (bits.length < most) bits.push(bit); }

    return {
        resize,
        /** Dust from a moving light. */
        trail(x, y, strength = 1, spread = 34) {
            if (Math.random() > 0.75 * strength) return;
            add({ x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread * 0.5, vx: (Math.random() - 0.5) * 26, vy: 18 + Math.random() * 34, g: 26, age: 0, life: 0.7 + Math.random() * 0.6, s: 0.25 + Math.random() * 0.5, r: 0, spin: 0, art: gold });
        },
        /** The sunrise: gold flies out, petals follow and rain down slowly. */
        burst(x, y, size = 1) {
            const count = Math.round((lite ? 26 : 84) * size);
            for (let i = 0; i < count; i += 1) {
                const flake = i % 3 !== 0;
                const a = Math.random() * TAU;
                const v = (flake ? 210 : 300) * (0.35 + Math.random()) * (0.7 + size * 0.5);
                add({
                    x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (flake ? 190 : 60), g: flake ? 150 : 90, drag: flake ? 1.5 : 2.4, age: 0,
                    life: flake ? 3 + Math.random() * 2.4 : 0.9 + Math.random() * 0.8, s: flake ? 0.45 + Math.random() * 0.45 : 0.5 + Math.random() * 0.7,
                    r: Math.random() * TAU, spin: (Math.random() - 0.5) * 7, flip: flake ? 3 + Math.random() * 5 : 0, art: flake ? confetti[i % confetti.length] : gold
                });
            }
        },
        draw(dt, t, calm = 1) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, canvas.width, canvas.height);
            for (const f of floaters) {
                const fly = drift === 'firefly';
                f.y += dt * (fly ? Math.sin(t * 0.7 + f.p) * 9 : 26 + f.s * 26);
                f.x += dt * (Math.sin(t * 0.6 + f.p) * 16 + (fly ? 0 : 9));
                if (f.y > h + 20) { f.y = -20; f.x = Math.random() * w; }
                if (f.x > w + 20) f.x = -20;
                const size = f.art.width * f.s * (fly ? 0.62 : 0.6);
                g.globalAlpha = (fly ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.4 + f.p * 3)) : 0.85) * calm;
                if (drift === 'snow' || fly) g.drawImage(f.art, f.x - size / 2, f.y - size / 2, size, size);
                else {
                    const a = f.p + t * f.spin;
                    g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), f.x, f.y);
                    g.drawImage(f.art, -size / 2, -size / 2, size, size * (0.55 + 0.45 * Math.sin(t * 1.3 + f.p)));
                    g.setTransform(1, 0, 0, 1, 0, 0);
                }
            }
            bits = bits.filter((b) => (b.age += dt) < b.life && b.y < h + 40);
            for (const b of bits) {
                const slow = Math.exp(-(b.drag || 0.4) * dt);
                b.vx *= slow; b.vy = b.vy * slow + b.g * dt;
                b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.spin * dt;
                const k = b.age / b.life;
                const size = b.art.width * b.s;
                g.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
                g.setTransform(Math.cos(b.r), Math.sin(b.r), -Math.sin(b.r), Math.cos(b.r), b.x, b.y);
                g.drawImage(b.art, -size / 2, -size / 2, size, b.flip ? size * (0.25 + 0.75 * Math.abs(Math.cos(b.age * b.flip))) : size);
            }
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.globalAlpha = 1;
        }
    };
}
