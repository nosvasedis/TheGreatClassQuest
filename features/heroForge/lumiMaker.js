// features/heroForge/lumiMaker.js: Lumi in the Hero Maker. She hovers beside the hero, and whatever the child changes
// she flies to and covers in stardust, wherever on the hero it is. One canvas for the dust, one drawing for her; when
// she is home and the dust has settled nothing runs. With reduced motion she only looks on.
import { lumiHerald } from '../../ui/heraldLumi.mjs';
import { hermiteAt } from '../../ui/lumiFlight.mjs';

const COLOURS = ['#fff7cf', '#ffd65c', '#ffffff', '#cdbcff', '#ffb8de'];
/** A four-pointed star with a soft light around it, drawn once for every colour. */
function star(colour) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d'); const light = g.createRadialGradient(24, 24, 0, 24, 24, 22); light.addColorStop(0, colour); light.addColorStop(0.35, `${colour}66`); light.addColorStop(1, `${colour}00`); g.fillStyle = light; g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#fffdf2'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4.5 : 19; const a = (i * Math.PI) / 4; g[i ? 'lineTo' : 'moveTo'](24 + Math.sin(a) * r, 24 - Math.cos(a) * r); } g.closePath(); g.fill(); return cv;
}
/** @param {HTMLElement} stage the window the hero stands in  @param {{ lite?: boolean, calm?: () => boolean }} o */
export function createLumi(stage, { lite = false, calm = () => false } = {}) {
    const canvas = document.createElement('canvas'); canvas.className = 'hfg-dust'; const el = document.createElement('span'); el.className = 'hfg-lumi'; el.innerHTML = `<span class="hfg-lumi__body">${lumiHerald('smile', 'maker')}</span>`; for (const x of [canvas, el]) x.setAttribute('aria-hidden', 'true'); stage.append(canvas, el);
    const g = canvas.getContext('2d'); const stars = COLOURS.map(star); const most = lite ? 45 : 150; let dust = []; let keys = null; let began = 0; let last = 0; let frame = 0; let at = null; let area = null; let owed = 0; let face = 'smile'; let faceEnd = 0; let W = 0; let H = 0;
    const home = () => ({ x: W * 0.86, y: H * 0.15 }); const put = () => { el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%) rotate(${(at.tilt || 0).toFixed(1)}deg)`; };
    function measure() { W = stage.clientWidth; H = stage.clientHeight; const k = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5); canvas.width = Math.max(1, Math.round(W * k)); canvas.height = Math.max(1, Math.round(H * k)); g.setTransform(k, 0, 0, k, 0, 0); if (!keys) { at = home(); put(); } }
    const watch = new ResizeObserver(measure); watch.observe(stage); measure();
    function look(name, ms = 0) { clearTimeout(faceEnd); if (face !== name) { face = name; el.firstElementChild.innerHTML = lumiHerald(name, 'maker'); } if (ms) faceEnd = setTimeout(() => look('smile'), ms); }
    function sprinkle(x, y, wide, tall, n) {
        for (let i = 0; i < n && dust.length < most; i++) { const a = Math.random() * 6.283; const r = Math.sqrt(Math.random()); dust.push({ x: x + Math.cos(a) * r * wide, y: y + Math.sin(a) * r * tall, vx: (Math.random() - 0.5) * 46, vy: -8 + Math.random() * 42, born: last, long: 620 + Math.random() * 760, size: 7 + Math.random() * 15, turn: Math.random() * 3, pic: stars[Math.floor(Math.random() * stars.length)] }); }
    }
    function tick(now) {
        const dt = Math.min(48, now - last) / 1000; last = now; g.clearRect(0, 0, W, H);
        if (keys) {
            const t = now - began; const end = keys.at(-1).t; const p = hermiteAt(keys, Math.min(t, end)); const vx = dt ? (p.x - at.x) / dt : 0; at = { x: p.x, y: p.y, tilt: (at.tilt || 0) * 0.8 + Math.max(-26, Math.min(26, vx * 0.05)) * 0.2 }; put(); owed += dt * (lite ? 34 : 105);
            const n = Math.floor(owed); owed -= n; sprinkle(at.x, at.y + 8, 9, 9, Math.ceil(n * 0.4)); if (area && t > area.from && t < area.to) sprinkle(area.x, area.y, area.w / 2, area.h / 2, Math.ceil(n * 0.9));
            if (t >= end) { keys = null; area = null; at = home(); put(); el.classList.remove('is-out'); }
        }
        dust = dust.filter((d) => now - d.born < d.long);
        for (const d of dust) { const life = (now - d.born) / d.long; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 26 * dt; const s = d.size * Math.sin(Math.PI * Math.min(1, life * 1.15 + 0.08)); if (s <= 0) continue; g.globalAlpha = life < 0.7 ? 1 : (1 - life) / 0.3; g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); g.translate(d.x, d.y); g.rotate(d.turn + life * 1.2); g.drawImage(d.pic, -s, -s, s * 2, s * 2); }
        g.globalAlpha = 1; g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); frame = keys || dust.length ? requestAnimationFrame(tick) : 0; if (!frame) g.clearRect(0, 0, W, H);
    }
    /** Off along these points, from wherever she is now, and home again. Each point: [x, y, ms after the one before]. */
    function fly(points) {
        const all = [{ x: at.x, y: at.y, t: 0 }]; for (const [x, y, ms] of [...points, [home().x, home().y, 430]]) all.push({ x, y, t: all.at(-1).t + ms });
        keys = all.map((p, i) => { const a = all[i - 1]; const b = all[i + 1]; return { ...p, s: 1, vx: a && b ? (b.x - a.x) / (b.t - a.t) : 0, vy: a && b ? (b.y - a.y) / (b.t - a.t) : 0 }; }); el.classList.add('is-out'); began = performance.now(); if (!frame) { last = began; frame = requestAnimationFrame(tick); } return keys;
    }
    /** Round and round something, from its top to its feet. */
    function around({ x, y, w, h }, turns, ms) { const n = Math.round(turns * 6); return Array.from({ length: n + 1 }, (_, i) => { const a = -0.6 + (i / 6) * Math.PI * 2; return [x + Math.cos(a) * w * 0.5, y - h * 0.4 + (h * 0.75 * i) / n + Math.sin(a) * h * 0.07, i ? ms / n : 260]; }); }
    const inside = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2, w: Math.max(b.width, 44), h: Math.max(b.height, 36) });
    return {
        /** Stardust over one part. box: { x, y, width, height } in the pixels of the stage. */
        dust(box) {
            if (calm() || !W) return; const b = inside(box); const big = b.h > H * 0.45; const way = big ? around(b, 1.5, 900) : [[b.x - b.w * 0.55, b.y - b.h * 0.45, 250], [b.x, b.y - b.h * 0.1, 130], [b.x + b.w * 0.55, b.y + b.h * 0.3, 150], [b.x, b.y + b.h * 0.45, 150]];
            const path = fly(way); area = { ...b, from: 150, to: path.at(-2).t + 60 };
        },
        /** The great moment: twice round the whole hero, and joy. */
        celebrate(box) { look('cheer', 3400); if (calm() || !W) return; const b = inside(box); const path = fly(around(b, 2.5, 1700)); area = { ...b, from: 200, to: path.at(-2).t + 200 }; },
        look, end() { cancelAnimationFrame(frame); clearTimeout(faceEnd); watch.disconnect(); }
    };
}
