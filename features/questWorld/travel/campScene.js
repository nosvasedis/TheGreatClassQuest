/**
 * A class's campfire, seen as if one stood beside it. Pressing "My class", a class on the map or the Party Book brings
 * you here: the clearing opens out of the map like an eye, and round the fire the class's own Living Heroes talk, sing,
 * show what their Hero Class can do and answer a hand. Children without a hero yet hang as paper lanterns on the string
 * of lights. campPlay.mjs decides what happens, campPose.mjs how a hero moves, campView.js draws, campHeroes.js cuts out.
 */
import '../../../styles/quest_camp.css';
import { classIconBody } from '../../../ui/classIcons/index.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { escapeHtml as esc } from '../../../utils/html.mjs';
import { quietly } from '../../../utils/runtimeMetrics.js';
import { CAMP_FIRE, campGround, campLamps, campRealm, campSpot } from '../land/campPlan.mjs';
import { campPageHtml } from './campPage.mjs';
import { cutCampHero } from './campHeroes.js';
import { CLASS_WAYS, GUILD_COLOURS, createCampPlay, seatsFor } from './campPlay.mjs';
import { poseCamp } from './campPose.mjs';
import { SHEET, createCampView } from './campView.js';
import { getCampPainting } from './travelPainting.js';
import { packSheet } from './travelPieces.js';
import { buttonFace } from './travelShell.mjs';
import { travelLoop, travelSound } from './travelSounds.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const mod = (v, n) => ((v % n) + n) % n;
const hue = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const scatter = (i, n = 1) => mod(Math.sin(i * 127.1 + n * 311.7) * 43758.5453, 1);
const seedOf = (id) => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };
/** How tall a hero's paper is, in the clearing's own units. */
const PAPER_HIGH = 4.3;
const GUILDS = { dragon_flame: 'dragonflame', grizzly_might: 'grizzlymight', owl_wisdom: 'owlwisdom', phoenix_rising: 'phoenixrising' };
const CRESTS = import.meta.glob('../../../assets/{dragonflame,grizzlymight,owlwisdom,phoenixrising}.webp', { eager: true, query: '?url', import: 'default' });
/** What a hero talks about, as a small picture over its head: the app's own drawn icons (ui/classIcons). */
const SIGNS = { star: '⭐', sun: '☀️', moon: '🌙', heart: '💝', note: '🎵', castle: '🏰', cake: '🎂', dragon: '🐉', tent: '⛺', book: '📖', crown: '👑', tree: '🌳', shield: '🛡️', gear: '⚙️', flag: '🏆', compass: '🧭' };
const IN_MS = 1050; const OUT_MS = 780; const TURN_MS = 420;

const pictureOf = (body, px) => new Promise((resolve) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32">${body}</svg>`)}`; });
let signsReady = null;
/** Every sign twice: in a speech bubble, and bare; and the sparks a story draws over the fire. */
function paintSigns() {
    signsReady ||= (async () => {
        const sheet = packSheet(1024, 1024); const { lay } = sheet; const embers = {};
        const bubble = (ctx, x, y, w, h) => { const g = ctx.createLinearGradient(0, y, 0, y + h * 0.84); g.addColorStop(0, '#fffefa'); g.addColorStop(1, '#fdeccb'); ctx.save(); ctx.shadowColor = 'rgba(50,24,6,.34)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.43, w * 0.43, h * 0.37, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + w * 0.4, y + h * 0.75); ctx.quadraticCurveTo(x + w * 0.47, y + h * 0.88, x + w * 0.5, y + h * 0.95); ctx.quadraticCurveTo(x + w * 0.53, y + h * 0.88, x + w * 0.62, y + h * 0.74); ctx.fill(); ctx.restore(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.43, w * 0.43, h * 0.37, 0, 0, Math.PI * 2); ctx.fill(); };
        for (const [name, icon] of Object.entries(SIGNS)) {
            const body = classIconBody(icon); const img = body && await pictureOf(body, 96); if (!img) continue;
            lay(`say-${name}`, 112, 112, (ctx, x, y, w, h) => { bubble(ctx, x, y, w, h); ctx.drawImage(img, x + w * 0.24, y + h * 0.17, w * 0.52, h * 0.52); }); lay(name, 64, 64, (ctx, x, y, w, h) => ctx.drawImage(img, x, y, w, h));
            const c = document.createElement('canvas'); c.width = c.height = 34; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 1, 1, 32, 32); const { data } = x.getImageData(0, 0, 34, 34); const on = (i, j) => data[(j * 34 + i) * 4 + 3] > 120; const rim = []; const inner = [];
            for (let j = 1; j < 33; j += 1) for (let i = 1; i < 33; i += 1) if (on(i, j)) (on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1) ? inner : rim).push([i / 33 - 0.5, j / 33 - 0.5]);
            const some = (list, n) => list.filter((_, i) => Math.floor((i * n) / list.length) !== Math.floor(((i - 1) * n) / list.length)); embers[name] = [...some(rim, 64), ...some(inner, 18)];
        }
        for (const [guild, file] of Object.entries(GUILDS)) { const img = new Image(); img.src = CRESTS[`../../../assets/${file}.webp`]; try { await img.decode(); } catch { continue; } lay(`say-${guild}`, 112, 112, (ctx, x, y, w, h) => { bubble(ctx, x, y, w, h); const k = Math.min((w * 0.62) / img.naturalWidth, (h * 0.6) / img.naturalHeight); ctx.drawImage(img, x + w / 2 - (img.naturalWidth * k) / 2, y + h * 0.43 - (img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k); }); }
        lay('sleep', 64, 64, (ctx, x, y) => { ctx.fillStyle = '#eaf0ff'; ctx.strokeStyle = 'rgba(70,80,150,.55)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.font = "700 46px 'Fredoka', sans-serif"; ctx.textAlign = 'center'; ctx.strokeText('z', x + 32, y + 46); ctx.fillText('z', x + 32, y + 46); });
        lay('logo', 192, 192, () => {});
        return { ...sheet, embers };
    })();
    return signsReady;
}
async function layLogo(sheet, logo) {
    const [u, v, p, q] = sheet.parts.logo; const { width, height } = sheet.canvas; const at = [u * width, v * height, (p - u) * width, (q - v) * height]; const ctx = sheet.canvas.getContext('2d'); ctx.clearRect(...at);
    const body = classIconBody(logo); const img = body && await pictureOf(body, 192); if (img) ctx.drawImage(img, ...at); else { ctx.font = `${Math.round(at[2] * 0.72)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(logo, at[0] + at[2] / 2, at[1] + at[3] * 0.54); }
}

/**
 * `map` = { spotOf(party) → [x, y] of its camp on the screen, view: { width, height, top, foot }, season(), light(), air() → the map's sheet of small pictures };
 * `book(party)` opens its Party Book beside the fire; `left(party)` once the map lies open again; `wake()` asks for frames.
 */
export function mountCamp({ root, look, map, book, left, wake, lite = () => false, calm = () => false, quiet = () => false }) {
    const el = document.createElement('section'); el.className = 'tv-camp'; el.hidden = true; el.dataset.ownSound = ''; el.setAttribute('aria-label', 'Campfire');
    el.innerHTML = `<div class="tv-camp__friends"></div><button type="button" class="tv-camp__fire" aria-label="The campfire"></button><div class="tv-camp__kids"></div><div class="tv-camp__magic" aria-hidden="true"></div><header class="tv-camp__sign"></header>
        <nav class="tv-camp__do"><button type="button" class="tv-btn tv-btn--place" data-camp-back>${buttonFace('whole', 'Back to the map')}</button><button type="button" class="tv-btn tv-btn--place" data-camp-book aria-pressed="false">${buttonFace('book', 'Party Book')}</button></nav>`;
    root.querySelector('[data-map-popover]').before(el);
    const $ = (s) => el.querySelector(s); const kidLayer = $('.tv-camp__kids'); const friendLayer = $('.tv-camp__friends'); const fireEl = $('.tv-camp__fire'); const magic = $('.tv-camp__magic'); const signEl = $('.tv-camp__sign');
    let canvas = null; let view = null; let broken = false; let state = 'off'; let party = null; let kids = []; let friends = []; let play = null; let signs = null; let air = null; let realm = 'bronze'; let lamps = null; let ground = () => 0;
    let since = 0; let from = 0; let eyeK = 0; let clock = 0; let dock = 0; let docked = false; let lean = [0, 0]; let hand = [0, 0]; let asked = 0; let painted = ''; let fade = null; let beatNow = ''; let crackle = null; let cell = [0, 0]; let slots = 0; const laid = new Map(); let doing = null; let turning = null;
    const jobFor = (p) => ({ season: map.season(), realm: campRealm(p.up ? 100 : p.at, p.up), cloth: p.cloth || 0, light: map.light().light, soft: Boolean(map.light().soft), width: lite() ? 1280 : 2048 });
    const stamp = (job) => JSON.stringify(job);

    function openView() {
        if (view || broken) return Boolean(view);
        try { canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); el.prepend(canvas); view = createCampView({ canvas, look }); } catch (error) { quietly('camp view')(error); canvas?.remove(); broken = true; return false; }
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!view) return; shut(); sleep(); });
        cell = lite() ? [512, 256] : [1024, 512]; slots = lite() ? 8 : 16; view.openHeroes(cell[0] * 2, cell[1] * (slots / 2)); return true;
    }
    /** The children of a class: those with a hero stand at the fire, the others are lanterns above it. */
    function gather(p) {
        const all = p.heroes || []; const now = all.slice(0, slots); kids = now.map((h) => ({ id: h.id, name: h.name, raw: h.hero, seed: seedOf(h.id), calling: h.hero.calling || '', guild: h.hero.house || '', mood: h.hero.mood || 'happy', power: h.hero.power || '', holds: Boolean(h.hero.prop || h.hero.shield), colour: CLASS_WAYS[h.hero.calling]?.colour || GUILD_COLOURS[h.hero.house] || '#ffd76a' }));
        // The same children always keep the same places.
        const across = (seats) => seats.sort((a, b) => a[0] - b[0]); const beside = across(seatsFor(kids.length, 4.2, 6)); kids.sort((a, b) => a.seed - b.seed); across(seatsFor(kids.length)).forEach(([x, z], n) => { Object.assign(kids[n], { x, z, beside: beside[n] }); });
        friends = [...(p.friends || []), ...all.slice(slots)]; play = createCampPlay({ kids, seed: 1 + Math.floor(seedOf(p.key) * 90) + new Date().getDate(), cold: map.season() === 'december' || map.season() === 'january' || realm === 'silver', late: look.night > 0.5 });
        kidLayer.innerHTML = kids.map((k, i) => `<button type="button" class="tv-camp__kid" data-kid="${i}" aria-label="${esc(k.name)}"><span>${esc(String(k.name || '').split(' ')[0])}</span></button>`).join(''); kids.forEach((k, i) => { k.el = kidLayer.children[i]; });
        friendLayer.innerHTML = friends.map((f, i) => `<span class="tv-camp__friend" style="--late:${(-seedOf(f.id) * 5).toFixed(2)}s">${f.avatar ? `<img src="${esc(f.avatar)}" alt="" draggable="false">` : `<b>${esc(String(f.name || '?')[0])}</b>`}<small>${esc(String(f.name || '').split(' ')[0])}</small></span>`).join(''); friends = friends.map((f, i) => ({ ...f, el: friendLayer.children[i] }));
    }
    async function cut(list, mineNow) {
        for (const kid of list) {
            if (mineNow !== asked || !view) return;
            try {
                const key = JSON.stringify(kid.raw); let slot = laid.get(key); const made = await cutCampHero(kid.raw, cell); if (mineNow !== asked || !view) return;
                if (slot === undefined) { const used = new Set(kids.map((k) => laid.get(JSON.stringify(k.raw))).filter((n) => n !== undefined)); slot = Array.from({ length: slots }, (_, i) => i).find((i) => !used.has(i)); laid.forEach((n, k) => { if (n === slot) laid.delete(k); }); laid.set(key, slot); view.layHero(made.canvas, (slot % 2) * cell[0], Math.floor(slot / 2) * cell[1]); }
                const W = cell[0] * 2; const H = cell[1] * (slots / 2); const [ox, oy] = [(slot % 2) * cell[0], Math.floor(slot / 2) * cell[1]];
                kid.spots = Object.fromEntries(Object.entries(made.spots).map(([n, [u, v, w, h, ...at]]) => [n, { part: [(ox + u) / W, (oy + v) / H, (ox + u + w) / W, (oy + v + h) / H], at }])); kid.top = made.top; kid.born = clock; wake();
            } catch (error) { quietly('camp heroes')(error); }
            await new Promise((r) => { setTimeout(r, 8); });
        }
    }
    function writeSign(p) {
        const { model } = p.item;
        const place = model && !quiet() ? `<b class="tv-camp__rank" data-rank="${model.rankPosition}"><span class="sr-only">${esc(model.rankWord)}. </span><span aria-hidden="true">${model.rankPosition}</span></b>` : '';
        signEl.innerHTML = `<span class="tv-camp__logo">${classLogoHtml(p.logo)}${place}</span><h2 tabindex="-1">${esc(p.name)}</h2><p>${esc(model?.placeLabel || '')}</p>${model ? `<strong>${esc(model.sign.big)} <small>${esc(model.sign.small)}</small></strong>` : ''}`;
        el.setAttribute('aria-label', `${p.name} at their campfire`);
    }
    /** Everything the clearing needs, before it is shown. */
    async function ready(p, mineNow) {
        const job = jobFor(p); const [picture, sheet] = await Promise.all([getCampPainting(job), paintSigns()]); if (mineNow !== asked || !view) return false;
        await layLogo(sheet, p.logo); if (mineNow !== asked || !view) return false;
        // What stands now stays until the eye has closed on it.
        if (turning) await turning; if (mineNow !== asked || !view) return false;
        party = p; realm = job.realm; ground = campGround(realm); lamps = campLamps(realm); signs = sheet; view.clearing(picture); picture.back.close?.(); picture.front.close?.(); view.hang(SHEET.signs, sheet.canvas); painted = stamp(job); fade = null;
        const small = map.air(); if (small && small !== air) { air = small; view.hang(SHEET.air, small.canvas); }
        gather(p); writeSign(p); const first = cut(kids, mineNow);
        await Promise.race([first, new Promise((r) => { setTimeout(r, 1500); })]); return mineNow === asked && Boolean(view);
    }
    /** Resolves with true once the clearing begins to open (false: something else was pressed meanwhile, or it cannot be shown). */
    async function open(p, { withBook = false } = {}) {
        if (!openView()) return false;
        if (party?.key === p.key && ['opening', 'open', 'waiting'].includes(state)) { if (withBook) showBook(true); return true; }
        const mineNow = ++asked; const was = state; docked = withBook;
        if (was === 'open' || was === 'opening') { state = 'turning'; since = 0; turning = new Promise((r) => { doing = r; }); wake(); } else { state = 'waiting'; root.classList.add('is-camp-near'); }
        let good = false; try { good = await ready(p, mineNow); } catch (error) { quietly('camp')(error); if (mineNow === asked) shut(); return false; }
        if (!good) return false;
        el.hidden = false; root.classList.add('is-camp'); state = 'opening'; since = 0; eyeK = 0; clock = 0; beatNow = ''; if (was !== 'open') dock = withBook ? 1 : 0; el.classList.add('is-in');
        crackle ||= calm() ? null : travelLoop('crackle', 0.9); travelSound('flare'); if (withBook) book(p); if (document.activeElement === document.body || root.contains(document.activeElement)) signEl.querySelector('h2').focus({ preventScroll: true }); wake(); return true;
    }
    function hush() { crackle?.(1.2); crackle = null; import('../../heroArt/voice.js').then((m) => m.hushHero()).catch(() => {}); }
    /** Back to the map, the way one came. */
    function close() {
        if (state === 'off' || state === 'closing') return; asked += 1; hush();
        if (state === 'waiting') { shut(); return; }
        const p = party; state = 'closing'; since = 0; from = eyeK; el.classList.remove('is-in'); root.classList.remove('is-camp', 'is-camp-near'); left(p); wake();
    }
    /** Gone at once. */
    function shut() { asked += 1; hush(); state = 'off'; eyeK = 0; docked = false; dock = 0; doing?.(); doing = null; turning = null; el.hidden = true; el.classList.remove('is-in'); root.classList.remove('is-camp', 'is-camp-near'); magic.replaceChildren(); }
    function sleep() { if (state !== 'off') shut(); view?.destroy(); view = null; canvas?.remove(); canvas = null; laid.clear(); air = null; party = null; painted = ''; }
    function showBook(on) { docked = on; $('[data-camp-book]').setAttribute('aria-pressed', String(on)); if (on && party) book(party); wake(); }

    // ── A hand ────────────────────────────────────────────────────────────
    let words = 0;
    const say = (kid, text) => { clearTimeout(words); kidLayer.querySelectorAll('.is-saying').forEach((b) => { b.classList.remove('is-saying'); b.firstChild.textContent = String(kids[b.dataset.kid]?.name || '').split(' ')[0]; }); if (!text) return; kid.el.classList.add('is-saying'); kid.el.firstChild.textContent = text; words = setTimeout(() => say(kid, ''), 9000); };
    el.addEventListener('click', (e) => {
        e.stopPropagation(); if (state !== 'open' && state !== 'opening') return;
        if (e.target.closest('[data-camp-back]')) { close(); return; }
        if (e.target.closest('[data-camp-book]')) { showBook(!docked); return; }
        if (e.target.closest('.tv-camp__fire')) { play?.feed(clock); travelSound('flare'); wake(); return; }
        const kid = kids[e.target.closest('[data-kid]')?.dataset.kid]; if (!kid) return;
        play?.press(kid.id, clock); travelSound('hop'); wake();
        const place = () => { const s = kid.at; if (!s) return; Object.assign(magic.style, { width: `${s.h}px`, height: `${s.h}px`, transform: `translate(${(s.x - s.h / 2).toFixed(1)}px, ${(s.y - s.h * 0.98).toFixed(1)}px)` }); };
        if (!calm()) setTimeout(() => { if (state !== 'open' && state !== 'opening') return; place(); import('../../heroArt/powers.js').then((m) => m.burst(magic, kid.power, { lite: lite() })).catch(quietly('camp power')); }, 430);
        import('../../heroArt/voice.js').then(({ cheerFor }) => cheerFor(kid.raw, { greet: true, say: (text) => { if (state === 'open') say(kid, text); } })).catch(quietly('camp voice'));
    });
    el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const box = el.getBoundingClientRect(); hand = [((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1]; });
    el.addEventListener('pointerleave', () => { hand = [0, 0]; });

    // ── The frame ─────────────────────────────────────────────────────────
    function framing() {
        const { width: W, height: H, top, foot } = map.view; const free = Math.max(240, H - top - foot); const d = ease(dock); const drift = calm() ? 0 : Math.sin(clock * 0.13) * 0.006;
        // As near as the class allows: every child whole between the drapery and the clouds, and the outermost still in the picture.
        const out = Math.max(...kids.map((k) => Math.abs(k.x)), 3); const wide = Math.max(W / 1600, Math.min((free * (friends.length ? 0.7 : 0.78)) / (PAPER_HIGH * CAMP_FIRE.size), (W * 0.5 - 178) / ((out + 0.9) * CAMP_FIRE.size)));
        // With the book open the fire moves to its left, and the picture still reaches the right edge.
        const aside = 0.31; const base = wide + (Math.max((W * (1 - aside)) / 800, wide) - wide) * d;
        const scale = base * (1.018 + drift + (1 - ease(clamp(eyeK))) * 0.16); const fx = W * (0.5 - (0.5 - aside) * d) - lean[0] * 9; const low = Math.max(H - foot - free * 0.035 - 692 * scale, H - 893 * scale); const y = Math.min(-6, low) - lean[1] * 4;
        const x = clamp(fx - CAMP_FIRE.x * scale, W - 1600 * scale, 0); return { width: W, height: H, scale, x, y };
    }
    function layScene(f, t, now, f2) {
        const { add } = view; const S = f.scale; const X = (x) => f.x + x * S; const Y = (y) => f.y + y * S; const spot = (x, y, z) => { const p = campSpot(x, y, z); return { x: X(p.x), y: Y(p.y), u: p.size * S }; };
        const night = look.night; const still = calm(); const few = lite() ? 0.5 : 1; const flick = still ? 0.8 : 0.8 + 0.12 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 23.7 + 1); const flare = f2.fire.flare; const inSky = realm === 'sky';
        const glow = (x, y, w, h, tint, cover = 0) => add({ x, y, w, h, kind: 2, tint, seed: cover }); const star = (x, y, w, tint, turn = 0) => add({ x, y, w, h: w, kind: 5, tint, turn, seed: 0.4 });
        const airy = (name, x, y, w, extra = {}) => { const part = air?.parts[name]; if (part) add({ x, y, w, h: w / air.shape[name], part, sheet: SHEET.air, ...extra }); }; const sign = (name, x, y, w, extra = {}) => { const part = signs?.parts[name]; if (part) add({ x, y, w, h: w, part, sheet: SHEET.signs, ...extra }); };
        const shine = look.air;
        // The sky: clouds, birds, and now and then something to point at.
        const clouds = inSky ? [[0, 90, 330, 7, 0.95], [1, 210, 460, 5, 0.9], [2, 330, 620, 9, 0.95], [3, 150, 300, 11, 0.8], [0, 430, 760, 6, 1], [1, 470, 700, 8, 1]] : [[0, 70, 330, 6, 0.85], [2, 135, 420, 4, 0.7], [1, 30, 280, 8, 0.8]];
        clouds.forEach(([k, y, w, speed, a], i) => airy(`cloud-${k}`, X(mod(i * 431 + t * speed, 2400) - 400), Y(y), w * S, { tint: [...look.cloud.map((v, n) => v * (0.55 + 0.45 * shine[n])), a * (inSky ? 1 : 0.9)] }));
        const whole = [X(800), Y(450)]; add({ x: whole[0], y: whole[1], w: 1600 * S, h: 900 * S, sheet: SHEET.back }); if (fade) add({ x: whole[0], y: whole[1], w: 1600 * S, h: 900 * S, sheet: SHEET.back + 6, tint: [1, 1, 1, clamp((now - fade.at) / 1800)] });
        if (inSky) [[2, 800, 905, 1100, 5], [0, 240, 880, 700, 8], [1, 1400, 890, 760, 6]].forEach(([k, x, y, w, speed], i) => airy(`cloud-${k}`, X(x + Math.sin(t * 0.06 * speed + i) * 40), Y(y), w * S, { tint: [...look.cloud.map((v, n) => v * (0.6 + 0.4 * shine[n])), 0.96] }));
        // Something to point at, passing between the drapery and their heads.
        const strip = map.view.top + 22 * S; const wonder = f2.bits.find((b) => b.kind === 'wonder');
        if (wonder) { const k = wonder.s / 7; const way = wonder.way; if (night > 0.5) { const q = clamp((wonder.s - 1.1) / 1.5); if (q > 0 && q < 1) { const x = way * (q * 1.1 - 0.6) * f.width; const y = strip + 78 * S * q * q; const a = Math.sin(q * Math.PI); for (let i = 0; i < 16; i += 1) glow(f.width / 2 + x - way * i * 13 * S, y - i * 13 * 0.24 * q * S, (15 - i * 0.7) * S, (13 - i * 0.6) * S, [0.8, 0.9, 1, a * (1 - i / 16) * 0.8]); star(f.width / 2 + x, y, 74 * S, [1, 0.97, 0.8, a]); } } else { const name = inSky || party.at >= 60 ? (mod(Math.floor(t / 1.1), 2) ? 'dragon-up' : 'dragon-down') : (mod(Math.floor(t / 0.9), 2) ? 'geese-up' : 'geese-down'); const part = air?.parts[name]; if (part) airy(name, f.width / 2 + way * (k * 2 - 1) * (f.width / 2 + 150 * S), strip + 34 * S + Math.sin(k * 5) * 18 * S, 200 * S, { part: way > 0 ? [part[2], part[1], part[0], part[3]] : part, tint: [...shine, 1] }); } }
        // The class's own sign on its banner; every light on its string.
        const lit = night * 0.55 + 0.45; sign('logo', X(lamps.banner.x), Y(lamps.banner.y), 62 * S, { turn: Math.sin(t * 0.9) * 0.02, tint: [...shine.map((v) => 0.25 + v * 0.75), 1] });
        lamps.bulbs.forEach((b, i) => { const a = (0.10 + night * 0.62) * (0.75 + 0.25 * Math.sin(t * 1.4 + i * 1.9)); glow(X(b.x), Y(b.y), 58 * S * lit, 58 * S * lit, [...b.tint, a]); if (night > 0.3) glow(X(b.x), Y(b.y), 17 * S, 17 * S, [1, 0.97, 0.86, night * 0.8]); });
        lamps.lamps.forEach((b, i) => glow(X(b.x), Y(b.y), 230 * S, 230 * S, [1, 0.72, 0.32, (0.07 + night * 0.5) * (0.92 + 0.08 * Math.sin(t * 3 + i))])); glow(X(lamps.tent.x), Y(lamps.tent.y), 200 * S, 170 * S, [1, 0.7, 0.36, 0.05 + night * 0.42]);
        // The fire's light on everything.
        const fire = spot(0, 0.12, 0); const heat = (0.17 + night * 0.34) * flick * (1 + flare * 0.8); glow(fire.x, fire.y + 0.2 * fire.u, 17 * fire.u, 5.4 * fire.u, [1, 0.5, 0.17, heat]); glow(fire.x, fire.y - 1.4 * fire.u, 11 * fire.u, 9 * fire.u, [1, 0.45, 0.15, heat * 0.62]);
        // The heroes, far ones first, the fire among them.
        const d = ease(dock); const people = f2.kids.map((k, i) => { const kid = kids[i]; const sx = kid.x + (kid.beside[0] - kid.x) * d; const sz = kid.z + (kid.beside[1] - kid.z) * d; const x = sx + k.dx * (1 - d * 0.6); return { k, kid, i, x, z: sz, p: spot(x, ground(x, sz), sz) }; }).sort((a, b) => a.z - b.z);
        const body = ({ k, kid, x, z, p }) => {
            const born = kid.spots ? (still ? 1 : clamp((clock - kid.born) * 2.4)) : 0; const size = PAPER_HIGH * p.u; kid.at = { x: p.x, y: p.y, h: size }; if (!born) return;
            const h = size * (1 - (1 - born) ** 3 * (1 - born * 0.6)); const near = clamp(1 - Math.hypot(x, z) / 11); const w = near * (0.22 + night * 0.62) * (0.84 + flick * 0.16); const warm = [1.12, 0.9, 0.7]; const tint = [...shine.map((v, n) => v + (warm[n] - v) * w), 1]; const hop = k.steps ? Math.abs(Math.sin(t * 11)) * 0.035 * h : 0;
            // Their shadows fall away from the fire.
            const away = Math.sign(x) * near * 0.12 * h; glow(p.x + away, p.y + 0.004 * h, 0.5 * h, 0.13 * h, [0.03, 0.02, 0.07, 0.5], 1); if (night > 0.3) glow(p.x + away * 2.4, p.y + 0.012 * h, 0.8 * h, 0.12 * h, [0.02, 0.02, 0.08, 0.3 * near], 1);
            poseCamp({ t, seed: kid.seed, acts: k.acts, face: k.face, gaze: k.gaze, talk: k.talk, holds: Boolean(kid.spots.hold), wings: !kid.spots.foreL, still }).forEach(([name, m]) => { const s = kid.spots[name] || (name.startsWith('f-') && kid.spots['f-rest']); if (!s) return; const [px, py, pw, ph] = s.at; const cx = px + pw / 2; const cy = py + ph / 2; add({ x: p.x + (m[0] * cx + m[2] * cy + m[4] - 0.5) * h, y: p.y - hop + (m[1] * cx + m[3] * cy + m[5] - 0.94) * h, w: pw * h, h: ph * h, part: s.part, plane: [m[0], m[1], m[2], m[3]], tint, sheet: SHEET.heroes }); });
        };
        people.filter((o) => o.z < 0).forEach(body);
        const tall = (3.1 + 0.16 * Math.sin(t * 3.1) + flare * 2.4) * fire.u; const wide = (2.5 + flare * 0.9) * fire.u;
        for (let i = 0; i < 4 * few; i += 1) { const k = mod(t * 0.13 + i / (4 * few), 1); airy('puff', fire.x + Math.sin(t * 0.5 + i * 2) * 14 * S + look.slant * 90 * k * S, fire.y - tall * 0.8 - k * 230 * S, (40 + k * 120) * S, { turn: k * 1.6 + i, tint: [0.62 + shine[0] * 0.3, 0.6 + shine[1] * 0.3, 0.62 + shine[2] * 0.3, Math.min(1, k * 5) * (1 - k) * 0.2] }); }
        add({ x: fire.x - 0.2 * fire.u, y: fire.y + 0.25 * fire.u - tall * 0.42, w: wide * 0.86, h: tall * 0.84, kind: 7, seed: 0.31, tint: [1, 0.86, 0.8, 0.85] }); add({ x: fire.x, y: fire.y + 0.34 * fire.u - tall / 2, w: wide, h: tall, kind: 7, seed: 0.77 }); add({ x: fire.x + 0.32 * fire.u, y: fire.y + 0.38 * fire.u - tall * 0.3, w: wide * 0.62, h: tall * 0.6, kind: 7, seed: 0.12 }); glow(fire.x, fire.y - 0.5 * fire.u, 3.1 * fire.u, 3 * fire.u, [1, 0.74, 0.3, 0.3 * flick]);
        for (let i = 0; i < Math.ceil((22 + flare * 60) * few); i += 1) { const k = mod(t * (0.24 + scatter(i, 3) * 0.2) + scatter(i), 1); const x = fire.x + (scatter(i, 2) - 0.5) * fire.u * (0.9 + k * (2.2 + flare * 4)) + Math.sin(t * 2 + i) * 6 * S; const z = (0.09 + 0.09 * scatter(i, 4)) * fire.u * (1 - k * 0.5); glow(x, fire.y - fire.u * (0.7 + k * (4.6 + flare * 3)), z, z, [1, 0.72 - k * 0.3, 0.26, Math.sin(k * Math.PI) * (0.7 + night * 0.3)], 0.2); }
        people.filter((o) => o.z >= 0).forEach(body);
        // A story draws itself in sparks.
        const { ember } = f2.fire; if (ember && ember.k > 0 && signs?.embers[ember.name]) { const wide_ = 2.75 * fire.u; const c = { x: fire.x, y: Math.max(map.view.top + wide_ * 0.62, fire.y - 4.6 * fire.u), u: fire.u }; glow(c.x, c.y, wide_ * 1.7, wide_ * 1.6, [1, 0.5, 0.18, 0.2 * ember.k]); sign(ember.name, c.x + Math.sin(t * 1.3) * 3 * S, c.y + Math.cos(t * 1.7) * 3 * S, wide_ * 0.98, { tint: [1, 0.74 + night * 0.06, 0.42 + night * 0.1, ease(clamp(ember.k * 1.6 - 0.6)) * (0.8 + 0.12 * Math.sin(t * 6))] }); signs.embers[ember.name].forEach(([x, y], i) => { const k = ease(clamp(ember.k * 1.5 - scatter(i) * 0.5)); if (k <= 0) return; const a = scatter(i, 5) * 6.28; const px = c.x + (x * k + Math.cos(a) * (1 - k) * 0.4) * wide_ + Math.sin(t * 2.2 + i) * 1.4 * S; const py = c.y + (y * k + (1 - k) * 0.9) * wide_ + Math.cos(t * 1.9 + i * 2) * 1.4 * S; const z = (0.17 + 0.07 * Math.sin(t * 5 + i * 1.7)) * c.u; glow(px, py, z, z, [1, 0.72, 0.28, k * 0.95], 0.35); }); }
        f2.bits.forEach((b) => bit(b, { t, S, add, glow, star, sign, airy, spot, few, fire }));
        // What they talk about.
        people.forEach(({ k, kid }) => { if (!k.sign || !kid.at || !kid.spots) return; const { name, s, long } = k.sign; const pop = Math.min(1, s / 0.28) * clamp((long - s) / 0.22); const y = kid.at.y - (0.95 - (kid.top || 0.1)) * kid.at.h; if (name === 'sleep') { [0, 1, 2].forEach((i) => { const q = mod(s / long + i / 3, 1); sign('sleep', kid.at.x + (18 + q * 34) * S, y - q * 62 * S, (15 + q * 17) * S, { tint: [1, 1, 1, Math.sin(q * Math.PI) * 0.9] }); }); return; } const w = 78 * S * (pop + 0.16 * Math.sin(pop * Math.PI)); sign(`say-${name}`, kid.at.x + kid.at.h * 0.27, Math.max(map.view.top + 34 * S, y - 2 * S) + Math.sin(t * 2.4 + kid.seed * 9) * 2 * S, w, { tint: [1, 1, 1, Math.min(1, pop * 1.6)] }); });
        // The air before the eye.
        if (air && air.air !== 'none' && !still) for (let i = 0; i < 9 * few; i += 1) { const k = mod(t * (0.05 + scatter(i) * 0.04) + scatter(i, 7), 1); const x = mod(scatter(i, 2) * 1700 + t * (14 + 20 * scatter(i, 3)) * Math.sign(look.slant || 1), 1700) - 50; airy(`${air.air}-${i % 3}`, X(x + Math.sin(t + i) * 30), Y(k * 900), (15 + 12 * scatter(i, 5)) * S, { turn: t * (0.6 + scatter(i, 4)) + i, plane: [1, 0, 0, Math.cos(t * 1.7 + i)], tint: [...shine, Math.sin(k * Math.PI)] }); }
        if (night > 0.4 && !still) for (let i = 0; i < 16 * few; i += 1) { const x = scatter(i, 2) * 1600 + Math.sin(t * 0.3 + i * 3) * 70; const y = 420 + scatter(i, 3) * 340 + Math.cos(t * 0.41 + i) * 30; const a = Math.max(0, Math.sin(t * (0.7 + scatter(i)) + i * 5)) ** 3; glow(X(x), Y(y), 15 * S, 15 * S, [0.86, 1, 0.45, a * night * 0.9]); }
        const F = S * 1.05; add({ x: X(800) - lean[0] * 16, y: Y(450) + 8 * S - lean[1] * 7 + (1 - ease(clamp(eyeK))) * 90, w: 1600 * F, h: 900 * F, sheet: SHEET.front });
    }
    /** The effects of what they do. */
    function bit(b, { t, S, add, glow, star, sign, airy, spot, few, fire }) {
        if (b.kind === 'clash') { const p = spot(b.x, 2.7, b.z); const k = b.s / 1.1; add({ x: p.x, y: p.y, w: (20 + 130 * k) * S, h: (20 + 130 * k) * S, kind: 6, tint: [1, 0.92, 0.6, 0.8 * (1 - k)], seed: 0.4 }); for (let i = 0; i < 9; i += 1) { const a = i * 0.698 + 0.3; star(p.x + Math.cos(a) * (12 + 62 * k) * S, p.y + Math.sin(a) * (12 + 62 * k) * S, 26 * S * (1 - k * 0.6), [1, 0.88, 0.45, 1 - k], a); } return; }
        const at = kids[b.kid]?.at; if (!at) return; const { x, y, h } = at; const tint = b.colour ? hue(b.colour) : [1, 0.86, 0.45]; const fade_ = b.long ? Math.min(1, b.s * 3) * clamp((b.long - b.s) * 2.2) : 1; const mid = y - h * 0.42;
        if (b.kind === 'notes') { for (let i = 0; i < 3; i += 1) { const k = mod(b.s / 3.2 + i / 3 + b.seed, 1); sign('note', x + Math.sin(k * 6 + i * 2) * 20 * S + (i - 1) * 16 * S, y - h * 0.82 - k * 120 * S, (18 + 12 * k) * S, { turn: Math.sin(t * 2 + i) * 0.25, tint: [1, 1, 1, Math.sin(k * Math.PI) * Math.min(1, b.s) * clamp(10.4 - b.s)] }); } return; }
        if (b.kind === 'stick') { const { side, k, done } = b; const hx = x + side * h * 0.17; const hy = y - h * 0.3; const reach = Math.max(0.4 * fire.u, Math.abs(fire.x - hx) - 0.62 * fire.u); const tx = hx + side * reach * k; const ty = hy + (fire.y - 1.15 * fire.u - hy) * k + Math.sin(t * 2 + b.kid) * 2; const long = Math.hypot(tx - hx, ty - hy); add({ x: (hx + tx) / 2, y: (hy + ty) / 2, w: long, h: 5 * S, turn: Math.atan2(ty - hy, tx - hx), kind: 4, tint: [0.42, 0.26, 0.13, 1] }); const toast = [1 - done * 0.12, 0.97 - done * 0.3, 0.92 - done * 0.5]; glow(tx, ty, 34 * S, 30 * S, [toast[0] * 0.78, toast[1] * 0.72, toast[2] * 0.68, 1], 1); glow(tx - 1.5 * S, ty - 2.5 * S, 24 * S, 20 * S, [...toast, 1], 1); return; }
        glow(x, mid, h * 1.35, h * 1.35, [...tint, (0.09 + look.night * 0.08) * fade_]);
        const many = (n) => Math.ceil(n * few);
        if (b.kind === 'shield') { for (let i = 0; i < 2; i += 1) { const q = mod(b.s * 0.7 + i * 0.5, 1); add({ x, y: mid, w: h * (0.5 + 0.75 * q), h: h * (0.5 + 0.75 * q), kind: 6, tint: [...tint, (1 - q) * 0.75 * fade_], seed: 0.3 }); } for (let i = 0; i < many(10); i += 1) { const a = i * 0.628 + b.s * 1.1; star(x + Math.cos(a) * h * 0.5, mid + Math.sin(a) * h * 0.46, 20 * S, [...tint, 0.9 * fade_], a); } }
        else if (b.kind === 'orbit') for (let i = 0; i < many(16); i += 1) { const a = i * 0.785 + b.s * (1.7 + (i % 2) * 0.5); const r = h * (0.36 + 0.09 * (i % 3)); const size = (i < 8 ? 24 : 12) * S; glow(x + Math.cos(a) * r, mid + Math.sin(a) * r * 0.42 - (i % 3) * 16 * S, size, size, [...tint.map((v) => 0.4 + v * 0.6), fade_], 0.35); if (i < 5) star(x + Math.cos(a) * r, mid + Math.sin(a) * r * 0.42 - (i % 3) * 16 * S, 26 * S, [1, 0.95, 1, fade_], a); }
        else if (b.kind === 'beam') { glow(x, y - h * 1.1, h * 0.55, h * 3.2, [...tint, 0.26 * fade_]); glow(x, y, h * 1.1, h * 0.24, [...tint, 0.8 * fade_]); for (let i = 0; i < many(18); i += 1) { const k = mod(b.s * 0.5 + scatter(i), 1); star(x + (scatter(i, 2) - 0.5) * h * 0.6, y - k * h * 1.4, (11 + 12 * scatter(i, 3)) * S, [1, 0.94, 0.7, Math.sin(k * Math.PI) * fade_], i); } }
        else if (b.kind === 'pages') for (let i = 0; i < many(13); i += 1) { const k = mod(b.s * 0.3 + i / 13, 1); const a = i * 2.4 + b.s * 1.5; add({ x: x + Math.cos(a) * h * (0.2 + 0.3 * k), y: y - h * (0.2 + k * 0.95), w: 23 * S, h: 29 * S, kind: 4, turn: Math.sin(a) * 0.5, plane: [Math.cos(a * 1.3), 0, 0, 1], tint: [1, 0.98, 0.9, Math.sin(k * Math.PI) * fade_] }); }
        else if (b.kind === 'whirl') for (let i = 0; i < many(26); i += 1) { const a = i * 0.483 + b.s * 5.4; const r = h * (0.28 + 0.24 * mod(i / 26 + b.s * 0.12, 1)); add({ x: x + Math.cos(a) * r, y: mid + Math.sin(a) * r * 0.5 + (scatter(i) - 0.5) * h * 0.5, w: 58 * S, h: 9 * S, kind: 2, turn: Math.atan2(Math.cos(a) * 0.5, -Math.sin(a)), tint: [...tint, 0.8 * fade_], seed: 0.25 }); }
        else if (b.kind === 'leaves') for (let i = 0; i < many(20); i += 1) { const a = i * 1.7 + b.s * 2; const k = mod(b.s * 0.32 + i / 20, 1); const px = x + Math.cos(a) * h * (0.2 + 0.36 * k); const py = y - k * h * 1.1; if (air?.parts['leaf-0'] || air?.parts['petal-0']) airy(`${air.parts['leaf-0'] ? 'leaf' : 'petal'}-${i % 3}`, px, py, 22 * S, { turn: a, tint: [1, 1, 1, Math.sin(k * Math.PI) * fade_] }); else star(px, py, 20 * S, [...tint, Math.sin(k * Math.PI) * fade_], a); }
        else if (b.kind === 'hearts') for (let i = 0; i < many(12); i += 1) { const k = mod(b.s * 0.42 + i / 12, 1); sign('heart', x + Math.sin(i * 2.4 + k * 3) * h * (0.16 + 0.34 * k), y - h * (0.35 + k * 0.85), (15 + 15 * scatter(i, 3)) * S, { tint: [1, 1, 1, Math.sin(k * Math.PI) * fade_] }); }
        else for (let i = 0; i < many(b.kind === 'fountain' ? 20 : 26); i += 1) { const k = mod(b.s * 0.75 + scatter(i, 6), 1); const side = scatter(i) * 2 - 1; const px = x + side * h * 0.62 * k; const py = y - h * 0.55 - (1.5 * k - 1.5 * k * k) * h * (0.9 + 0.5 * scatter(i, 2)); star(px, py, (13 + 15 * scatter(i, 3)) * S, [...tint.map((v) => 0.25 + v * 0.75), (1 - k) * fade_], i + t); }
    }
    function placeHands(f) {
        const S = f.scale; const p = campSpot(0, 0.9, 0); Object.assign(fireEl.style, { transform: `translate(${(f.x + p.x * S).toFixed(1)}px, ${(f.y + p.y * S).toFixed(1)}px)`, width: `${Math.round(150 * S)}px`, height: `${Math.round(190 * S)}px` });
        kids.forEach((k) => { if (!k.at || !k.el) return; const w = Math.round(k.at.h * 0.42); if (k.wide !== w) { k.wide = w; k.el.style.width = `${w}px`; k.el.style.height = `${Math.round(k.at.h * (0.96 - (k.top || 0.1)))}px`; k.el.style.zIndex = String(Math.round(k.at.y)); } k.el.style.transform = `translate(${k.at.x.toFixed(1)}px, ${k.at.y.toFixed(1)}px)`; });
        if (!friends.length) return;
        // Nobody has made a hero yet: their portraits stand round the fire themselves.
        const alone = !kids.length; friendLayer.classList.toggle('is-round', alone);
        if (alone) { const seats = seatsFor(Math.min(16, friends.length)).sort((a, b) => a[1] - b[1]); friends.forEach((o, i) => { const [x, z] = seats[i] || [0, 0]; o.el.hidden = !seats[i]; if (!seats[i]) return; const q = campSpot(x, ground(x, z), z); const px = Math.round(q.size * S * 1.7); if (o.px !== px) { o.px = px; o.el.style.setProperty('--size', `${px}px`); o.el.style.zIndex = String(Math.round(q.y)); } o.el.style.transform = `translate(${(f.x + q.x * S).toFixed(1)}px, ${(f.y + q.y * S - px * 1.75).toFixed(1)}px)`; }); return; }
        // The lanterns share the string, clear of the class's sign and of the badge in the middle of the drapery.
        const gap = 46; const [l, m, r] = [signEl.offsetLeft + signEl.offsetWidth + 14, f.width / 2, Math.min(f.width * (1 - 0.43 * ease(dock)), f.x + 1440 * S) - 24]; const room = Math.max(80, m - gap - l) + (r - m - gap); const each = room / friends.length; const size = Math.round(clamp(each * 0.86, 22, clamp((48 - 17 * ease(dock)) * S, 36, 62)));
        if (friendLayer.dataset.size !== String(size)) { friendLayer.dataset.size = String(size); friendLayer.style.setProperty('--size', `${size}px`); friendLayer.classList.toggle('is-many', each < 56); }
        friends.forEach((o, i) => { let x = l + each * (i + 0.5); if (x > m - gap) x += gap * 2; const line = lamps.bulbs.reduce((a, b) => (Math.abs(f.x + b.x * S - x) < Math.abs(f.x + a.x * S - x) ? b : a)); o.el.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(map.view.top + 6 + (i % 2) * 7, f.y + line.y * S).toFixed(1)}px)`; });
    }
    /** One frame, from the map's own clock. `dt` seconds. */
    function frame(now, dt, { sharp = 1, gust } = {}) {
        if (state === 'off' || state === 'waiting' || !view || !party) return;
        if (!calm()) clock += dt; since += dt * 1000; const ms = calm() ? 1 : 0;
        if (state === 'opening') { eyeK = ms || clamp(since / IN_MS); if (eyeK >= 1) { state = 'open'; root.classList.add('is-camp-open'); } } else root.classList.toggle('is-camp-open', state === 'open');
        if (state === 'closing') { eyeK = ms ? 0 : from * (1 - clamp(since / OUT_MS)); if (eyeK <= 0) { state = 'off'; el.hidden = true; magic.replaceChildren(); return; } }
        if (state === 'turning') { eyeK = ms ? 0 : 1 - clamp(since / TURN_MS); if (eyeK <= 0 && doing) { doing(); doing = null; turning = null; } }
        const k = 1 - Math.exp(-dt * 3.2); dock = calm() ? Number(docked) : clamp(dock + Math.sign(Number(docked) - dock) * Math.min(Math.abs(Number(docked) - dock), dt / 0.75)); lean = lean.map((v, i) => v + ((calm() || lite() ? 0 : hand[i]) - v) * k);
        const f = framing(); const story = play.at(calm() ? 0 : clock); if (calm()) { story.kids.forEach((one) => { one.acts = []; one.face = 'joy'; one.sign = null; one.dx = 0; one.gaze = [0, 0]; }); story.bits = []; }
        if (story.beat !== beatNow) { beatNow = story.beat; const heard = { ripple: 'camp-cheer', guild: 'camp-cheer', song: 'camp-song', tale: 'camp-tale', show: 'camp-show' }[beatNow]; if (heard && state !== 'closing' && clock > 0.2) travelSound(heard); if (beatNow === 'five') travelSound('camp-five', { wait: 1350 }); }
        const reach = Math.hypot(f.width, f.height); const e = state === 'closing' ? eyeK ** 1.5 : ease(eyeK); const home = state === 'turning' || !map.spotOf(party) ? [f.x + CAMP_FIRE.x * f.scale, f.y + 560 * f.scale] : map.spotOf(party); const eye = eyeK < 1 ? [home[0], home[1], 6 + e * reach * 1.32, 0.34] : null;
        view.draw(f, { t: clock, sharp, lite: lite(), calm: calm(), gust, weather: realm !== 'sky', eye, pieces: () => layScene(f, clock, now, story) }); placeHands(f);
        if (fade && now - fade.at > 1850) { view.clearing(fade.picture); fade.picture.back.close?.(); fade.picture.front.close?.(); fade = null; }
    }
    /** The light outside has changed: the clearing is painted in it, and it comes over the old one. */
    async function relight() {
        if (state !== 'open' || !party || fade) return; const job = jobFor(party); const mark = stamp(job); if (mark === painted) return; painted = mark; const mineNow = asked;
        try { const picture = await getCampPainting(job); if (mineNow !== asked || !view || state !== 'open') { picture.back.close?.(); picture.front.close?.(); return; } view.hang(SHEET.back + 6, picture.back); fade = { at: performance.now(), picture }; wake(); } catch (error) { quietly('camp light')(error); }
    }

    /** Its page is laid once where nobody sees it, so that its pictures are ready when it opens. */
    async function drawPage(p) {
        const page = document.createElement('div'); page.className = 'tv-camp__ahead'; page.setAttribute('aria-hidden', 'true'); page.inert = true; page.innerHTML = campPageHtml(p.item.model, { many: true, quiet: quiet(), cloth: p.cloth || 0 }); root.append(page);
        await Promise.all([...page.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))); await new Promise((r) => { setTimeout(r, 400); }); page.remove();
    }

    return {
        open, close, shut, sleep, frame, relight, showBook,
        /** Fresh standings: the same class, perhaps with new heroes, stars or place. */
        renew(parties) { if (state === 'off' || !party) return; const p = parties.find((one) => one.key === party.key); if (!p) { shut(); return; } const same = JSON.stringify((p.heroes || []).map((h) => [h.id, h.hero])) === JSON.stringify((party.heroes || []).map((h) => [h.id, h.hero])); party = p; writeSign(p); if (!same && lamps) { gather(p); void cut(kids, asked); } },
        /** Painted ahead, while nothing else is going on. */
        async warm(p) { if (broken || !p) return; try { const picture = await getCampPainting(jobFor(p)); picture.back.close?.(); picture.front.close?.(); await paintSigns(); await drawPage(p); for (const h of (p.heroes || []).slice(0, lite() ? 8 : 16)) { if (state !== 'off') return; await cutCampHero(h.hero, lite() ? [512, 256] : [1024, 512]); await new Promise((r) => { setTimeout(r, 90); }); } } catch (error) { quietly('camp warm')(error); } },
        get active() { return state !== 'off'; }, get covers() { return state === 'open'; }, get moving() { return ['opening', 'closing', 'turning'].includes(state) || Boolean(fade) || Math.abs(Number(docked) - dock) > 0.001; }, get party() { return state === 'off' ? null : party; }, get docked() { return docked; },
        get debug() { return { state, beat: beatNow, clock, kids, pieces: view?.count, play }; }, set clock(v) { clock = v; },
        destroy() { sleep(); el.remove(); }
    };
}
