// ui/heavens.js: the sun, the moon and the stars of the painted valley's sky.
// The loading screens (templates/loadingLand.js) and Home (features/homeGreetingScene.js) each hold a copy, and the
// header holds the strip of stars above Home. Every copy is the same drawing in the same place of the screen, so when
// the loading screen melts, its sun, moon and stars simply stay. They stand where they really are (features/heavensPlan.mjs)
// and move on with the clock. Styles: styles/heavens.css. Only translate and opacity move.
import { heavensAt } from '../features/heavensPlan.mjs';
import { resolveSkyScene } from '../features/skyWeather.mjs';
import { loadingSkyPlan } from '../features/skyMemory.mjs';
import { moonLitPath, moonPhase } from '../utils/dayCycle.mjs';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';

const TICK_MS = 15000;
const r1 = (n) => Math.round(n * 10) / 10;

// ── The stars: one fixed field, the same on every visit and in every copy ──

const TINTS = ['#ffffff', '#ffffff', '#fff7d6', '#e0e7ff', '#fde68a'];

function seeded(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function starLayer(name, seed, count, [least, most], glow = false) {
    const random = seeded(seed);
    const parts = [];
    for (let i = 0; i < count; i += 1) {
        const x = r1(random() * 1600);
        const y = r1(random() ** 1.5 * 720); // most stand high up, fewer towards the hills
        const r = least + random() * (most - least);
        const fill = TINTS[Math.floor(random() * TINTS.length)];
        if (glow) {
            const s = r1(r * 3.4);
            const c = r1(r * 0.35);
            parts.push(`<circle cx="${x}" cy="${y}" r="${r1(r * 2.6)}" fill="${fill}" opacity=".18"/><path d="M${x} ${y}m0 ${-s}q${c} ${r1(s - c)} ${s} ${s}q${r1(c - s)} ${c} ${-s} ${s}q${-c} ${r1(c - s)} ${-s} ${-s}q${r1(s - c)} ${-c} ${s} ${-s}z" fill="${fill}"/>`);
        } else parts.push(`<circle cx="${x}" cy="${y}" r="${r1(r)}" fill="${fill}"/>`);
    }
    return `<svg class="gcq-stars__${name}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" focusable="false">${parts.join('')}</svg>`;
}

let field = '';
/** The star field. It is laid out by the whole screen, so a strip of it (the header) shows the same stars. */
export function starsHtml() {
    if (!field) {
        const lite = detectLowPowerTier();
        const n = lite ? 0.6 : 1;
        field = `<div class="gcq-stars${lite ? ' is-lite' : ''}">${starLayer('far', 11, Math.round(110 * n), [0.9, 1.7])}${starLayer('near', 23, Math.round(46 * n), [1.6, 2.6])}${starLayer('bright', 37, Math.round(12 * n), [2.2, 3.4], true)}</div>`;
    }
    return field;
}

// ── The sun and the moon ──

let moons = 0;
function moonSvg() {
    const id = `gcq-hm-${moons += 1}`; // its own gradient: one inside a hidden copy would not paint
    return `<svg viewBox="0 0 100 100" focusable="false"><defs><radialGradient id="${id}" cx=".36" cy=".34" r=".72"><stop offset="0" stop-color="#fffef6"/><stop offset=".68" stop-color="#fdf1c2"/><stop offset="1" stop-color="#efd48c"/></radialGradient><clipPath id="${id}-lit"><path data-moon-lit d=""/></clipPath></defs>
        <circle cx="50" cy="50" r="49" fill="#dfe6ff" opacity=".07"/>
        <g clip-path="url(#${id}-lit)"><circle cx="50" cy="50" r="50" fill="url(#${id})"/><g fill="#dcbd6e" opacity=".3"><circle cx="30" cy="36" r="9"/><circle cx="22" cy="60" r="5.5"/><circle cx="42" cy="72" r="7"/><circle cx="66" cy="30" r="6"/><circle cx="74" cy="58" r="8.5"/><circle cx="55" cy="50" r="4"/></g></g></svg>`;
}

/** One copy of the whole sky; it stays unseen until `placeHeavens` has put everything in its place. */
export const heavensHtml = () => `<div class="gcq-heavens" aria-hidden="true">${starsHtml()}<div class="gcq-heavens__way" data-body="sun"><i class="gcq-heavens__sun"></i></div><div class="gcq-heavens__way" data-body="moon"><span class="gcq-heavens__moon">${moonSvg()}</span></div></div>`;

let appScene = null; // the app's own sky, once it runs: every copy follows it
let shift = 0; // a preview's clock may run at another hour
let ticking = 0;

/** Before that: the weather this device remembers, as the loading screen paints it. */
function rememberedScene(now) {
    const plan = loadingSkyPlan(now);
    return resolveSkyScene(plan.weather || {}, { now, ...plan.sun });
}

function put(root, { sun, moon, stars }, lit) {
    const first = !root.dataset.stars;
    // The first time it is simply there; from then on it glides.
    if (first) root.classList.add('is-first');
    root.dataset.stars = stars;
    [['sun', sun], ['moon', moon]].forEach(([name, body]) => {
        const way = root.querySelector(`[data-body="${name}"]`);
        if (!way) return;
        way.style.setProperty('--x', body.x.toFixed(5));
        way.style.setProperty('--up', body.up.toFixed(5));
        way.classList.toggle('is-out', body.shown);
    });
    root.querySelectorAll('[data-moon-lit]').forEach((path) => { if (path.getAttribute('d') !== lit) path.setAttribute('d', lit); });
    if (first) {
        void getComputedStyle(root.lastElementChild).translate;
        root.classList.remove('is-first');
    }
}

/**
 * Puts the sun, the moon and the stars of every copy (or only `root`) where they are now. `scene`: the loading
 * screen's own weather (else the app's sky, or what this device remembers); `now`: a preview's clock.
 */
export function placeHeavens({ root = document, scene = null, now = 0 } = {}) {
    if (typeof document === 'undefined') return;
    if (now) shift = Number(now) - Date.now();
    const at = Date.now() + shift;
    const copies = [...root.querySelectorAll('.gcq-heavens')];
    if (!copies.length) return;
    const sky = heavensAt(at, { place: loadingSkyPlan(at).place, scene: scene || appScene || rememberedScene(at) });
    const lit = moonLitPath(moonPhase(at), 50, 50, 50);
    copies.forEach((copy) => put(copy, sky, lit));
    if (!ticking) {
        ticking = setInterval(() => { if (!document.hidden) placeHeavens(); }, TICK_MS);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) placeHeavens(); });
    }
}

/** All copies twinkle as one: called as the loading screen begins to melt into the next. */
export function alignHeavens() {
    placeHeavens();
    document.querySelectorAll('.gcq-stars svg').forEach((svg) => svg.getAnimations?.().forEach((a) => { if (a.playState === 'running') a.startTime = 0; }));
}

if (typeof window !== 'undefined') {
    window.addEventListener('gcq:sky-scene', ({ detail }) => { appScene = detail.scene; placeHeavens({ now: appScene.now }); });
}
