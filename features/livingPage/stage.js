// features/livingPage/stage.js: brings the picture of a diary page to life where it lies in the book. The page in view
// wakes: its things breathe, its heroes move and notice one another, the air drifts. Out of view it is a flat picture
// again and costs nothing. Today's page is drawn on the paper the first time it is seen: pencil, then colour, then life.
// A press: a thing hops and says its English name, a hero does something and shows whose they are.
import '../../styles/living_page.css';
import { howLong } from '../heroArt/element.js';
import { detectDevicePerformance } from '../../utils/devicePerformance.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { inOrder } from './director.mjs';
import { AIRS, drawAir } from './fx.mjs';
import { boxOf, closer, hasShadow, heroOf, heroStanding, LIGHT, pageFile, paintPage, paintPlace, picture, pivot, placeFile, SKY } from './painter.js';
import { nameOfThing, THINGS } from './things.mjs';

const machine = detectDevicePerformance(); const LIVE = { high: 3, mid: 2 }[machine.tier] || 1; const WAY = machine.tier === 'low' ? 0.4 : 1;
const drawn = new Set(); const after = (ms) => new Promise((ok) => { setTimeout(ok, ms); }); const any = (l) => l[Math.floor(Math.random() * l.length)];
const BACK = { wave: 'wave', cheer: 'cheer', tease: 'giggle', giggle: 'giggle', nod: 'smile', wow: 'nod', proud: 'smile', look: 'look', vow: 'nod', smile: 'smile', dance: 'cheer', hop: 'giggle', spin: 'wow' };
export const canLive = () => !machine.reducedMotion;

/** Pencil lines of a painted picture. */
function pencil(cv) {
    const w = cv.width; const h = cv.height; const src = cv.getContext('2d').getImageData(0, 0, w, h).data; const grey = new Float32Array(w * h); for (let i = 0; i < grey.length; i++) grey[i] = src[i * 4] * 0.3 + src[i * 4 + 1] * 0.55 + src[i * 4 + 2] * 0.15;
    const out = new ImageData(w, h); const o = out.data; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; const a = grey[i - w - 1]; const b = grey[i - w + 1]; const c = grey[i + w - 1]; const d = grey[i + w + 1]; const gx = b + 2 * grey[i + 1] + d - a - 2 * grey[i - 1] - c; const gy = c + 2 * grey[i + w] + d - a - 2 * grey[i - w] - b; const grain = 0.72 + 0.28 * ((x * 7 + y * 13 + ((x * y) % 5)) % 9) / 8; const k = Math.min(1, Math.max(0, (Math.abs(gx) + Math.abs(gy) - 46) / 190)) * grain; const p = i * 4; o[p] = 74; o[p + 1] = 66; o[p + 2] = 92; o[p + 3] = k * 225; }
    const made = document.createElement('canvas'); made.width = w; made.height = h; made.getContext('2d').putImageData(out, 0, 0); return made;
}
/** Where the hand is after `p` of the way: to and fro, down the paper. */
function hand(p, rows, W, H) { const at = p * rows; const row = Math.min(rows - 1, Math.floor(at)); const x = at - row; const ease = x * x * (3 - 2 * x); return [(row % 2 ? 1 - ease : ease) * W * 1.06 - W * 0.03, ((row + 0.15 + x * 0.7) / rows) * H + Math.sin(p * 90) * H * 0.012]; }

/** Draws the page before the eyes of the class. Ready when the place is painted; the things then come up from their lines. */
async function drawIn(live, plan, stopped) {
    const flat = await paintPage(plan, { width: 720, air: false }); const W = 720; const H = 480; const place = await paintPlace(plan, W, H); if (stopped()) return; const lines = pencil(flat); const cv = live.querySelector('.lp__draw'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }; const masks = [layer(), layer()]; const mix = layer(); const tools = [...live.querySelectorAll('.lp__tool')]; live.classList.add('is-drawing');
    const PLAN = [{ from: 0, long: 1700, rows: 6, r: 62 }, { from: 1250, long: 2000, rows: 5, r: 92 }]; const been = [0, 0]; const began = performance.now();
    await new Promise((ok) => {
        const frame = (now) => {
            const t = now - began; if (stopped()) { ok(); return; }
            PLAN.forEach((s, k) => {
                const p = Math.max(0, Math.min(1, (t - s.from) / s.long)); const m = masks[k].getContext('2d'); for (let q = been[k]; q < p; q += 0.004) { const [x, y] = hand(q, s.rows, W, H); const w = m.createRadialGradient(x, y, s.r * 0.3, x, y, s.r); w.addColorStop(0, 'rgb(0 0 0 / .5)'); w.addColorStop(1, 'rgb(0 0 0 / 0)'); m.fillStyle = w; m.fillRect(x - s.r, y - s.r, s.r * 2, s.r * 2); } been[k] = p;
                const [x, y] = hand(p, s.rows, W, H); tools[k].style.transform = `translate(${(x / W) * live.clientWidth}px, ${(y / H) * live.clientHeight}px)`; tools[k].style.opacity = p > 0 && p < 1 ? 1 : 0;
            });
            const through = (im, mask) => { const q = mix.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(im, 0, 0, W, H); q.globalCompositeOperation = 'destination-in'; q.drawImage(mask, 0, 0); return mix; };
            g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.drawImage(through(place, masks[1]), 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(through(lines, masks[0]), 0, 0);
            if (t < 3300) requestAnimationFrame(frame); else ok();
        }; requestAnimationFrame(frame);
    });
}

const itemHtml = (item, i, names, mount) => {
    const b = boxOf(item); const hero = item.kind === 'hero'; const tall = (b.width / b.shape) * 1.5; const base = mount || item; const near = Math.max(0, Math.min(1.25, (base.air ? 40 : base.y) / 100 + (item.do === 'lens' ? 0.4 : 0) - 0.35)) * 1.6; const beat = mount ? mount.i : i;
    return `<div class="lp-i lp-i--${hero ? `hero is-${item.do}` : THINGS[item.t].moves}${item.dream ? ' is-dream' : ''}${base.air ? ' is-air' : ''}${hasShadow(item) ? ' has-shadow' : ''}${item.seat || mount ? ' is-seat' : ''}" data-i="${i}" ${hero ? `data-name="${names(item.id)}"` : ''} style="left:${b.left.toFixed(2)}%;top:${b.top.toFixed(2)}%;width:${b.width.toFixed(2)}%;aspect-ratio:${b.shape};--d:${near.toFixed(2)};--n:${beat};--k:${i};--t:${(3.6 + ((beat * 37) % 23) / 10).toFixed(1)}s;--lift:${((item.lift || 0) / 1.5).toFixed(2)}cqi;--foot:${((hero ? tall * 0.063 - (item.lift || 0) : tall * 0.02) / 1.5).toFixed(2)}cqi"><span class="lp-i__in"><span class="lp-i__pose"${hero ? ` style="transform-origin:50% ${pivot(item) * 100}%;transform:rotate(${item.r || 0}deg)${item.m ? ' scaleX(-1)' : ''}"` : ''}><span class="lp-i__move"></span></span></span></div>`;
};

/**
 * Raises the living picture inside `host` (an element of 3:2). names(id): what a child is called, already escaped.
 * draw: draw it on the paper first. Returns { ready, rest(on), end(), again() }.
 */
export function raisePage(host, plan, { names = () => '', draw = false, onShown } = {}) {
    let over = false; let resting = false; let raf = 0; let timer = 0; const items = inOrder(plan); items.forEach((it, i) => { it.i = i; }); const mounts = items.map((it) => (it.on === undefined ? null : items.find((o) => o.kind === 'thing' && o.t === plan.things[it.on]?.t && o.x === plan.things[it.on]?.x) || null)); mounts.forEach((m) => { if (m) m.seat = true; }); const roll = plan.cam?.r || 0; const cam = roll ? `transform:rotate(${roll}deg) scale(${closer(roll).toFixed(3)});` : ''; const { z = 1, x: atX = 50, y: atY = 50 } = plan.cam || {}; const stopped = () => over; const live = document.createElement('div'); live.className = `lp__live at-${plan.place}`; const light = LIGHT[plan.place];
    live.innerHTML = `<div class="lp__world"><span class="lp__cam" style="${cam}"><img alt="" src="${placeFile(plan)}"${plan.flip ? ' class="is-flipped"' : ''} style="left:${-(z - 1) * atX}%;top:${-(z - 1) * atY}%;width:${z * 100}%;height:${z * 100}%"></span>${SKY[plan.sky] ? `<i class="lp__sky" style="background:linear-gradient(${SKY[plan.sky]})"></i><i class="lp__sky lp__sky--air" style="background:linear-gradient(${SKY[plan.sky]})"></i>` : ''}</div><canvas class="lp__draw"></canvas><div class="lp__items" style="${cam}${light ? `--lit:${1 - light[1] * 0.75}` : ''}">${items.map((item, i) => itemHtml(item, i, names, mounts[i])).join('')}</div><canvas class="lp__air"></canvas><i class="lp__tool lp__tool--pencil"><img alt="" src="${pageFile('pencil')}"></i><i class="lp__tool lp__tool--brush"></i><span class="lp__say" hidden></span>`;
    const boxes = [...live.querySelectorAll('.lp-i')]; const alive = new Map(); const say = live.querySelector('.lp__say'); let saying = 0;

    const hop = (i) => { pose(i, 'is-hopping', 900); mounts.forEach((m, k) => { if (m && m.i === i) pose(k, 'is-hopping', 900); }); };
    const pose = (i, cls, ms) => { const b = boxes[i]; b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls); setTimeout(() => b.classList.remove(cls), ms); };
    const act = (i, what, to = 0) => { const el = alive.get(i); if (el) el.play(what, { to }); else pose(i, 'is-hopping', 900); };
    function tell(i, words) { const b = boxOf(items[i]); const hero = items[i].kind === 'hero'; say.textContent = words; say.hidden = false; say.style.left = `${Math.max(9, Math.min(91, b.left + b.width / 2))}%`; say.style.top = `${Math.max(9, b.top + (hero ? b.width * 1.5 * 0.2 : 0))}%`; say.classList.remove('is-new'); void say.offsetWidth; say.classList.add('is-new'); clearTimeout(saying); saying = setTimeout(() => { say.hidden = true; }, 2300); }

    /** The front-most item under a point given in % of the picture. */
    function under(x, y) { for (let i = items.length - 1; i >= 0; i--) { const b = boxOf(items[i]); const h = (b.width / b.shape) * 1.5; const [l, r, t, u] = items[i].kind !== 'hero' ? [0.06, 0.94, 0.04, 1] : items[i].do === 'lie' ? [0.06, 0.8, 0.28, 0.72] : [0.3, 0.7, 0.2, 0.96]; if (x > b.left + b.width * l && x < b.left + b.width * r && y > b.top + h * t && y < b.top + h * u) return i; } return -1; }
    const point = (e) => { const r = live.getBoundingClientRect(); const a = (-roll * Math.PI) / 180; const k = closer(roll); const x = (e.clientX - r.left - r.width / 2) / k; const y = (e.clientY - r.top - r.height / 2) / k; return [((x * Math.cos(a) - y * Math.sin(a)) / r.width) * 100 + 50, ((x * Math.sin(a) + y * Math.cos(a)) / r.height) * 100 + 50]; };
    live.addEventListener('click', (e) => {
        const [x, y] = point(e); const i = under(x, y); if (i < 0) return; const item = items[i];
        if (item.kind === 'hero') { act(i, any(['wave', 'cheer', 'giggle', 'proud', 'wink', 'hop', 'spin'])); if (boxes[i].dataset.name) tell(i, boxes[i].dataset.name); return; }
        const word = item.w || nameOfThing(item.t); hop(i); tell(i, word); import('../tts.js').then((m) => m.speakText(word)).catch(quietly('living page word'));
        alive.forEach((el, k) => { const to = items[k].x < item.x ? 1 : -1; el.lookAt?.(to * 0.8, item.air ? -0.7 : 0.1); });
    });
    let moved = 0; live.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || performance.now() - moved < 32) return; moved = performance.now(); const [x, y] = point(e); live.style.setProperty('--px', ((50 - x) / 50).toFixed(3)); live.style.setProperty('--py', ((50 - y) / 50).toFixed(3)); live.classList.toggle('is-over', under(x, y) >= 0); });
    live.addEventListener('pointerleave', () => { live.style.setProperty('--px', 0); live.style.setProperty('--py', 0); });

    const air = live.querySelector('.lp__air'); const g = air.getContext('2d'); let last = 0; let time = 3.4;
    function blow(now) { raf = 0; if (over || resting || !AIRS[plan.fx]) return; if (now - last > 30) { time += Math.min(0.1, (now - last) / 1000 || 0); last = now; g.clearRect(0, 0, air.width, air.height); drawAir(g, air.width, air.height, plan.fx, time, WAY); } raf = requestAnimationFrame(blow); }

    /** Every few seconds something small happens between two of them. */
    function living() {
        clearTimeout(timer); if (over || resting) return; timer = setTimeout(() => {
            const cast = items.map((item, i) => ({ item, i })).filter(({ item }) => item.kind === 'hero'); const able = cast.filter(({ i }) => alive.has(i)); const one = any(able.length && Math.random() < 0.8 ? able : cast);
            if (one) {
                const other = able.filter((o) => o !== one).sort((a, b) => Math.abs(a.item.x - one.item.x) - Math.abs(b.item.x - one.item.x))[0]; const what = Math.random() < 0.6 ? one.item.act : any(['wave', 'giggle', 'look', 'nod', 'smile', 'tease']); const to = other ? (other.item.x > one.item.x ? 1 : -1) : 0; act(one.i, what, to);
                if (other && Math.random() < 0.75) setTimeout(() => { if (!over && !resting) act(other.i, BACK[what] || 'smile', -to); }, Math.min(1500, howLong(what) * 0.6 || 900));
            } else if (items.length) hop(Math.floor(Math.random() * items.length));
            living();
        }, 3800 + Math.random() * 4200);
    }
    async function enliven() {
        const cast = items.map((item, i) => ({ item, i })).filter(({ item }) => item.kind === 'hero' && !['jump', 'float', 'fly', 'lie', 'hands', 'far'].includes(item.do)).sort((a, b) => (b.item.hero || 0) - (a.item.hero || 0) || b.item.y - a.item.y).slice(0, LIVE);
        for (const { item, i } of cast) { if (over) return; const el = document.createElement('living-hero'); if (machine.tier === 'low') el.classList.add('lh--lite'); const move = boxes[i].querySelector('.lp-i__move'); const shown = new Promise((ok) => { el.addEventListener('hero-shown', () => ok(true), { once: true }); setTimeout(() => ok(false), 8000); }); el.className += ' lp-i__alive'; move.append(el); el.hero = { ...heroOf(item), globe: undefined }; if (!(await shown)) { el.remove(); continue; } if (over) return; boxes[i].classList.add('is-alive'); alive.set(i, el); if (item.hero) act(i, item.act); }
    }
    async function begin() {
        await Promise.all([picture(placeFile(plan)), ...items.map(async (item, i) => { try { const im = await picture(item.kind === 'hero' ? await heroStanding(item) : pageFile(item.t)); im.alt = ''; im.className = 'lp-i__pic'; boxes[i].querySelector('.lp-i__move').append(im); } catch (e) { quietly('living page piece')(e); } })]);
        if (over) return false; host.append(live); air.width = Math.min(900, live.clientWidth || 600); air.height = Math.round(air.width / 1.5); void live.offsetWidth;
        if (draw) { host.classList.add('is-live'); live.classList.add('is-in'); await drawIn(live, plan, stopped); if (over) return false; }
        live.classList.add('is-in', 'is-painted', draw ? 'comes-up' : 'is-there'); host.classList.add('is-live'); onShown?.(); if (AIRS[plan.fx]) raf = requestAnimationFrame(blow); await after(draw ? 900 + items.length * 110 : 200); if (over) return false; live.classList.remove('is-drawing', 'comes-up'); live.classList.add('is-there'); await enliven(); living(); return true;
    }
    const api = {
        ready: begin().catch((e) => { quietly('living page')(e); api.end(); return false; }), live,
        rest(on) { resting = on; live.toggleAttribute('data-rest', on); if (on) { clearTimeout(timer); return; } if (!raf && live.isConnected) raf = requestAnimationFrame(blow); living(); },
        end() { over = true; clearTimeout(timer); clearTimeout(saying); cancelAnimationFrame(raf); host.classList.remove('is-live'); live.classList.remove('is-in'); setTimeout(() => live.remove(), 500); }
    }; return api;
}

// ── In the diary: the page in view lives, one at a time ──
const seen = new Map(); let eye = null; let now = null; let settle = 0;
function choose() {
    clearTimeout(settle); settle = setTimeout(() => {
        for (const [el] of seen) if (!el.isConnected) { eye.unobserve(el); seen.delete(el); }
        const best = [...seen].filter(([, s]) => s.share > 0.45).sort((a, b) => b[1].share - a[1].share)[0]; const el = document.hidden ? null : best?.[0]; if (now && (now.el !== el || !now.el.isConnected)) { now.page.end(); now = null; }
        if (el && !now) { const { log, names, fresh } = seen.get(el); const draw = fresh && !drawn.has(log.id) && machine.tier !== 'low'; drawn.add(log.id); now = { el, page: raisePage(el, log.livingPage, { names, draw }) }; }
    }, 220);
}
/** Watches the pictures of `root`: every [data-lp] whose diary page has a plan. info(id) → { log, names, fresh }. */
export function watchLivingPages(root, info) {
    if (!canLive() || typeof IntersectionObserver === 'undefined') return;
    eye ??= new IntersectionObserver((entries) => { entries.forEach((e) => { const s = seen.get(e.target); if (s) s.share = e.intersectionRatio; }); choose(); }, { threshold: [0, 0.3, 0.46, 0.7, 1] });
    if (!root.dataset.lpBound) { root.dataset.lpBound = '1'; document.addEventListener('visibilitychange', choose); }
    root.querySelectorAll('[data-lp]').forEach((el) => { const known = info(el.dataset.lp); if (!known?.log?.livingPage) return; const s = seen.get(el); if (s) Object.assign(s, known); else { seen.set(el, { ...known, share: 0 }); eye.observe(el); } }); choose();
}
/** Draws the page again from the first line. */
export function drawAgain(el) { const s = seen.get(el); if (!s || !canLive()) return; now?.page.end(); now = { el, page: raisePage(el, s.log.livingPage, { names: s.names, draw: true }) }; }
/** While a window lies over the book its picture rests. */
export const restPages = (on) => now?.page.rest(on);
