// features/heroArt/element.js: <living-hero>, one Living Hero on the page. Give it `el.hero = recipe` or a
// `hero` attribute (JSON). It breathes, blinks, glances about and shows its mood by itself; `el.play('wave')`
// performs once and `el.play('power')` is its great moment.
// Only one hero at a time should live on a screen: lists use the saved portrait (student.avatar).
import { quietly } from '../../utils/runtimeMetrics.js';
import { normalizeHero, PAPER, picturesOf } from './recipe.mjs';
import { heroBook, heroFile } from './files.js';
import { auraSpins, magicHtml, paintAura } from './magic.mjs';
import { BACKS, MOODS, POWERS, sceneOf } from './catalogue.mjs';
import { bustOf, eyesOf } from '../../functions/livingHero/compose.mjs';
import { dressed } from '../../functions/livingHero/classClothes.mjs';
import { GAZE } from '../../functions/livingHero/recipe.mjs';
import { normalizeTeacher } from '../../functions/livingHero/teacher.mjs';
import css from './element.css?inline';

/** Goes up when the pictures or the painting change. */
export const ART = 12;
/** A child's hero, or a Quest Master (a teacher's own figure). */
const whole = (raw) => (raw.gm ? normalizeTeacher(raw) : normalizeHero(raw));
const waiting = new Map(); let worker = null; let composer = null; let asked = 0;
async function here(m) { composer ||= import('../../functions/livingHero/compose.mjs').then((x) => x.createComposer()); const c = await composer; return m.px ? c.flat(m.hero, m.px, m.where, m) : c.full(m.hero, m.where, m.have, m.later); }
function start() {
    if (worker !== null) return;
    try {
        if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') throw new Error('no canvas in workers');
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); if (data.error) w?.no(new Error(data.error)); else w?.ok(data.ok); };
        worker.onerror = () => { worker = false; const left = [...waiting.values()]; waiting.clear(); left.forEach((w) => here(w.message).then(w.ok, w.no)); };
    } catch { worker = false; }
}
function ask(request) {
    const names = picturesOf(request.hero, Boolean(request.px) && !request.pose); if (request.px && !request.bare) names.push(sceneOf(request.hero));
    const message = { ...request, where: { book: heroBook(), ...Object.fromEntries(names.map((n) => [n, heroFile(n)])) } };
    start(); if (!worker) return here(message);
    return new Promise((ok, no) => { const id = ++asked; waiting.set(id, { ok, no, message }); worker.postMessage({ id, ...message }); });
}
/** A finished picture as a Blob: the portrait that is saved, printed or shown in lists. */
export async function heroPicture(raw, px = 512, { frame = 'bust', bare = false, keep = false, pose = null } = {}) {
    const hero = whole(raw); const { blob } = await ask({ hero, px, frame, bare, pose, key: keep ? `${ART}|${px}|${frame}|${bare}|${JSON.stringify(hero)}${pose ? JSON.stringify(pose) : ''}` : '' }); return blob;
}

/** The moving parts of a hero (`later`: its other faces and raised arms), for a stage that draws them itself: the campfires of the Team Quest map. */
export const heroParts = async (raw, { later = false } = {}) => (await ask({ hero: whole(raw), have: [], later })).parts;

/** Everything these parts cover, in shares of the paper; null for nothing. */
function boxOf(parts) { if (!parts.length) return null; const x = Math.min(...parts.map((p) => p.x)); const y = Math.min(...parts.map((p) => p.y)); return { x: x / PAPER, y: y / PAPER, width: (Math.max(...parts.map((p) => p.x + p.w)) - x) / PAPER, height: (Math.max(...parts.map((p) => p.y + p.h)) - y) / PAPER }; }

const FACE = ['eyes', 'lids', 'brows', 'mouth', 'blink', 'joy', 'wow', 'fierce', 'tender'];
const HEAD = ['ears', 'head', ...FACE, 'front'];
/** How long each performance takes. The face each of them wears is in element.css. */
const LONG = { wave: 2300, cheer: 2100, hop: 900, nod: 1000, wow: 1300, proud: 1700, shy: 1700, giggle: 1500, dance: 2600, roar: 1900, spin: 1500, vanish: 2600, wink: 900, look: 3600, stare: 2800, glare: 2600, smile: 1700, tease: 2300, huff: 2100, vow: 2000, sigh: 2100 };
/** 'wow>cheer' is one act after the other. */
export const howLong = (acts) => String(acts).split('>').reduce((t, a) => t + (a === 'power' ? 2600 : LONG[a] || 0), 0);
/** Performances of the eyes and the head: [when, how far aside, up or down]. */
const GAZES = { look: [[0, -1, -0.2], [1150, -0.7, 0.3], [1700, 1, -0.2], [2750, 0.2, -0.6]], stare: [[0, -0.18, 0]], glare: [[0, -0.8, 0.1], [900, 0.8, 0.1], [1850, -0.15, 0.1]], tease: [[0, 1, 0], [1500, 0.8, 0], [1900, 0, 0]], huff: [[0, 1, -0.1], [900, -0.75, -0.25], [1650, 0.7, 0]], vow: [[0, 0.9, -0.1], [1000, 0, 0]], sigh: [[0, 0, 0.9], [1400, 0.2, 0.2]] };
/** Acts that are about somebody: they turn to the side where that one stands. */
const ABOUT = new Set(['tease', 'huff', 'vow', 'stare', 'glare', 'look', 'nod', 'wink', 'giggle', 'smile']);
export const PLAYS = Object.keys(LONG);
const pct = (v) => `${((v / PAPER) * 100).toFixed(3)}%`; const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let sheet = null; let count = 0;
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class LivingHero extends Base {
    static observedAttributes = ['hero'];
    connectedCallback() {
        if (!this.shadowRoot) {
            const root = this.attachShadow({ mode: 'open' }); if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(css); } root.adoptedStyleSheets = [sheet]; this.who = `h${++count}`; this.shown = {}; this.gaze = { x: 0, y: 0, tx: 0, ty: 0 };
            const p = (n) => `<div class="p m-${n === 'sleeve' ? 'hold' : n}" data-p="${n}"></div>`;
            root.innerHTML = `<div class="scene"></div><div class="aura"></div><div class="magic"></div><div class="stage"><i class="shade"></i><div class="rig">${p('wings')}${p('back')}<div class="up">${p('tail')}<div class="p sway">${p('hairBack')}</div>${p('body')}${p('sleeve')}${p('armL')}${p('armR')}${p('upL')}${p('upR')}${p('top')}<div class="p sway"><div class="p look">${HEAD.map(p).join('')}</div></div>${p('hold')}<div class="p turnL">${p('foreL')}</div><div class="p turnR">${p('foreR')}</div></div><i class="puff"></i><i class="puff puff--2"></i></div><div class="p m-relic" data-p="relic"></div>${p('globe')}</div><div class="magic magic--front"></div><div class="burst"></div>`;
            this.box = root.querySelector('.stage'); this.setAttribute('role', 'img');
            // Out of sight, out of work.
            this.eye = new IntersectionObserver(([e]) => { this.toggleAttribute('resting', !e.isIntersecting); this.idle(); });
        }
        this.eye.observe(this); if (this.want) this.paint(); else if (this.hasAttribute('hero')) this.attributeChangedCallback();
    }
    disconnectedCallback() { this.eye?.disconnect(); clearTimeout(this.after); clearTimeout(this.mind); (this.gazes || []).forEach(clearTimeout); cancelAnimationFrame(this.turning); this.turning = 0; }
    attributeChangedCallback() { try { this.hero = JSON.parse(this.getAttribute('hero') || 'null'); } catch { /* not a hero */ } }
    get hero() { return this.want; }
    set hero(raw) { if (!raw) return; this.want = whole(raw); if (this.isConnected && this.shadowRoot) this.paint(); }
    paint() {
        const hero = this.want; const { aura, back, prop, outfit } = dressed(hero); const root = this.shadowRoot; const seen = this.shown; this.setAttribute('aria-label', this.getAttribute('label') || 'A hero');
        if (this.hasAttribute('scene') && seen.scene !== sceneOf(hero)) { seen.scene = sceneOf(hero); const im = new Image(); im.src = heroFile(sceneOf(hero)); im.alt = ''; im.decode().catch(() => {}).then(() => { if (seen.scene !== sceneOf(hero)) return; const box = root.querySelector('.scene'); im.className = 'in'; box.append(im); setTimeout(() => [...box.children].forEach((c) => c !== im && c.remove()), 520); }); }
        if (seen.magic !== hero.magic) { seen.magic = hero.magic; const [back, front] = root.querySelectorAll('.magic'); back.innerHTML = magicHtml(hero.magic); front.innerHTML = magicHtml(hero.magic, true); }
        if (seen.aura !== aura) { seen.aura = aura; const box = root.querySelector('.aura'); box.replaceChildren(); if (aura !== 'none') { const cv = document.createElement('canvas'); cv.width = cv.height = 560; paintAura(cv.getContext('2d'), aura, 560); cv.className = auraSpins(aura) ? 'spins' : ''; box.append(cv); } }
        this.ready = this.fill(hero, false).then((ok) => { if (!ok) return; const mood = MOODS[hero.mood];
            this.box.className = `stage in k-${hero.kind} o-${outfit} t-${mood.pace} f-${hero.mood}${BACKS[back]?.flaps ? ' flaps' : ''}${prop || hero.shield ? ' holds' : ''}${hero.gm ? ' grown' : ''}`; this.toggleAttribute('grown', Boolean(hero.gm)); this.look(mood.look || [0, 0], true); this.idle(); this.dispatchEvent(new CustomEvent('hero-shown')); });
        // The other faces and the raised arms come after the hero is on the page.
        this.able = this.ready.then(() => (this.want === hero ? this.fill(hero, true) : false)).catch(quietly('living hero')); this.ready = this.ready.catch(quietly('living hero'));
    }
    async fill(hero, later) {
        const root = this.shadowRoot; const at = later ? 'later' : 'rest'; const had = this.shown[at] || {}; const made = await ask({ who: this.who + at, hero, later, have: Object.values(had) }); if (!made || this.want !== hero) return false; const keys = {}; if (!later) { this.bust = bustOf(made.parts); this.changed = boxOf(made.parts.filter((p) => p.bitmap)); }
        for (const part of made.parts) {
            keys[part.name] = part.key; if (part.name === 'iris') { if (part.bitmap) this.iris = part; continue; } if (!part.bitmap) continue; if (part.name === 'eyes') this.white = part;
            const slot = root.querySelector(`[data-p="${part.name}"]`); const cv = document.createElement('canvas'); cv.width = part.bitmap.width; cv.height = part.bitmap.height; cv.style.cssText = `left:${pct(part.x)};top:${pct(part.y)};width:${pct(part.w)};height:${pct(part.h)}`;
            if (part.name === 'eyes') cv.getContext('2d').drawImage(part.bitmap, 0, 0); else { const g = cv.getContext('bitmaprenderer'); if (g) g.transferFromImageBitmap(part.bitmap); else cv.getContext('2d').drawImage(part.bitmap, 0, 0); }
            // In the Hero Maker (`melts`) a new part grows out of the light over the old one.
            const old = slot.lastElementChild; if (later || part.name === 'eyes' || !this.hasAttribute('melts') || still()) { slot.replaceChildren(cv); continue; }
            slot.replaceChildren(...(old ? [old, cv] : [cv])); cv.animate(this.classList.contains('lh--lite') ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, filter: 'brightness(1.9)' }, { opacity: 1, filter: 'brightness(1.5)', offset: 0.45 }, { opacity: 1, filter: 'brightness(1)' }], { duration: 560, easing: 'ease-out' }).finished.then(() => { if (cv.isConnected && old) old.remove(); }, () => {});
        }
        for (const n of Object.keys(had)) if (!keys[n]) { if (n === 'iris') this.iris = null; root.querySelector(`[data-p="${n}"]`)?.replaceChildren(); } this.shown[at] = keys; if (!later) this.drawEyes(); return true;
    }
    drawEyes() { const cv = this.shadowRoot.querySelector('[data-p="eyes"] canvas'); if (cv && this.white && this.iris) eyesOf(null, this.white, this.iris, 1, this.gaze.x * GAZE[0], this.gaze.y * GAZE[1], cv); }
    /** Turns the eyes: x and y from -1 to 1. They get there in a few small steps, as eyes do. */
    look([x, y], at = false) {
        const g = this.gaze; g.tx = Math.max(-1, Math.min(1, x)); g.ty = Math.max(-1, Math.min(1, y)); if (at || still()) { g.x = g.tx; g.y = g.ty; this.drawEyes(); return; } if (this.turning) return;
        const step = () => { g.x += (g.tx - g.x) * 0.34; g.y += (g.ty - g.y) * 0.34; const near = Math.abs(g.tx - g.x) + Math.abs(g.ty - g.y) < 0.03; if (near) { g.x = g.tx; g.y = g.ty; } this.drawEyes(); this.turning = near ? 0 : requestAnimationFrame(step); }; this.turning = requestAnimationFrame(step);
    }
    /** A mind of its own: now and then a glance, a raised brow or a small smile, in the pace of its mood. */
    idle() {
        clearTimeout(this.mind); if (this.hasAttribute('resting') || this.hasAttribute('asleep') || !this.want || still() || !this.isConnected) return; const mood = MOODS[this.want.mood]; const slow = { lively: 1, steady: 1.5, slow: 2 }[mood.pace] * (this.classList.contains('lh--lite') ? 1.8 : 1);
        this.mind = setTimeout(() => {
            if (!this.hasAttribute('act') && !this.held) { const home = mood.look || [0, 0]; const r = Math.random(); const flick = (n, ms) => { this.setAttribute('idle', n); setTimeout(() => this.removeAttribute('idle'), ms); };
                if (r < 0.62) { const to = [home[0] * 0.4 + Math.random() * 1.8 - 0.9, home[1] * 0.4 + Math.random() * 1.1 - 0.6]; this.look(to); if (r > 0.3) this.turn(to[0] * 0.8, to[1] * 0.6); setTimeout(() => { if (!this.held && !this.hasAttribute('act')) { this.look(home); this.turn(0, 0); } }, 800 + Math.random() * 1100); if (r < 0.2) flick('brows', 900); } else if (r < 0.8) flick('brows', 1000); else flick('smile', 1300); }
            this.idle();
        }, (1400 + Math.random() * 2600) * slow);
    }
    /**
     * One of PLAYS, 'power' (the hero's own great moment), or some of them in a row: 'wow>cheer'. A new wish replaces the
     * old one; the hero then rests again. `to`: -1 or 1, the side of the one it is about; `up`: how much higher (-) or lower.
     */
    play(acts, { to = 0, up = 0 } = {}) {
        if (still() || this.hasAttribute('asleep')) return; let [act, ...then] = String(acts).split('>'); const first = act; const power = act === 'power' ? this.want.power : ''; if (power) act = POWERS[power].act; if (!LONG[act]) return; const wish = (this.wish = (this.wish || 0) + 1);
        void this.able?.then(() => {
            if (wish !== this.wish || !this.isConnected) return; clearTimeout(this.after); this.removeAttribute('act'); this.removeAttribute('idle'); void this.offsetWidth; this.style.setProperty('--lh-long', `${LONG[act]}ms`); this.setAttribute('act', act); this.style.setProperty('--lh-to', to || 1); (this.gazes || []).forEach(clearTimeout);
            const mild = to && ABOUT.has(first) && !GAZES[act]; this.look(mild ? [to * 0.8, up] : [0, 0]); this.turn(mild ? to * 0.6 : 0, 0); this.gazes = (GAZES[act] || []).map(([at, x, y]) => setTimeout(() => { const way = to ? (act === 'stare' || act === 'glare' ? Math.abs(x) : x) * to : x; this.look([way, y + (x ? up : 0)]); this.turn(way, y); }, at));
            this.after = setTimeout(() => { if (then.length) { this.play(then.join('>'), { to, up }); return; } this.removeAttribute('act'); this.look(MOODS[this.want.mood].look || [0, 0]); this.turn(0, 0); }, LONG[act]);
            if (power) import('./powers.js').then(({ burst }) => { if (wish === this.wish) burst(this.shadowRoot.querySelector('.burst'), power, { kind: this.want.kind, lite: this.classList.contains('lh--lite') }); }).catch(quietly('hero power'));
        });
    }
    /** The head follows the eyes: x and y from -1 to 1. */
    turn(x, y) { this.style.setProperty('--lh-x', x.toFixed(2)); this.style.setProperty('--lh-y', y.toFixed(2)); }
    /** Turns the head and the eyes a little towards a point: x and y from -1 to 1. Without a point the hero looks its own way again. */
    lookAt(x, y = 0) {
        const own = x === undefined; clearTimeout(this.letGo); this.held = !own; if (!own) this.letGo = setTimeout(() => this.lookAt(), 2600);
        this.turn(own ? 0 : Math.max(-1, Math.min(1, x)), own ? 0 : Math.max(-1, Math.min(1, y))); if (!this.hasAttribute('act') && this.want) this.look(own ? MOODS[this.want.mood].look || [0, 0] : [x * 1.5, y * 1.5]);
    }
}
if (typeof customElements !== 'undefined' && !customElements.get('living-hero')) customElements.define('living-hero', LivingHero);
