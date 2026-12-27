// templates/loadingSky.js
//
// The loading screen's sky follows the real one: the time of day from the
// clock and the school's sunrise and sunset, and the weather from the last
// reading this device remembers (features/skyMemory.mjs). When that reading
// is old, the screen asks for a fresh one and lets the weather roll in if it
// answers while the film is still playing.
//
// paintLoadingSky() sets data attributes on #loading-screen that
// styles/loading-sky.css reads, puts the sun, moon and stars in their places
// (ui/heavens.js), and builds the weather
// layer (rain, snow, fog, lightning). The valley and its sky are Home's own
// (ui/storyScene.js). Only transform and opacity move.

import { resolveSkyScene } from '../features/skyWeather.mjs';
import { loadingSkyPlan, rememberSkyReading } from '../features/skyMemory.mjs';
import { placeHeavens } from '../ui/heavens.js';
import { dressStoryScene, storySky } from '../ui/storyScene.js';
import { openMeteoUrl, readingFromOpenMeteo } from '../features/weatherProviders.mjs';

const LIGHTS = ['dawn', 'day', 'golden', 'twilight', 'night'];
const TONES = ['fair', 'grey', 'rain', 'storm', 'snow', 'fog', 'ice'];
const FETCH_TIMEOUT_MS = 3000;

const r1 = (n) => Math.round(n * 10) / 10;
const randomRange = (min, max) => min + Math.random() * (max - min);

function reducedMotion() {
    try {
        return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    } catch {
        return false;
    }
}

/** Dev previews: ?sky=day|golden|dawn|twilight|night and ?wx=<WMO code>. */
function previewOverride() {
    try {
        if (!document.body?.classList.contains('pv-loading')) return {};
        const params = new URLSearchParams(location.search);
        const sky = params.get('sky');
        const wx = params.get('wx');
        return {
            light: LIGHTS.includes(sky) ? sky : null,
            code: wx !== null && wx !== '' && Number.isFinite(Number(wx)) ? Number(wx) : null,
        };
    } catch {
        return {};
    }
}

/** The hour a forced light belongs to, so a preview's sun and moon stand where they should. */
const hourOf = (light, { sunrise, sunset }) => ({ dawn: sunrise + 10 * 60000, day: (sunrise + sunset) / 2, golden: sunset - 30 * 60000, twilight: sunset + 20 * 60000, night: sunset + 3 * 3600000 })[light];

function sceneFor(weather, sun, now, lite, override) {
    const scene = resolveSkyScene(weather || {}, { now, ...sun }, { lite });
    if (!override.light) return scene;
    // A forced light keeps the weather, and redoes what depends on day or night.
    const isNight = override.light === 'night' || override.light === 'twilight';
    const clearish = scene.cover < 72 && !['rain', 'storm', 'hail', 'freezing', 'drizzle'].includes(scene.condition);
    return {
        ...scene,
        now: hourOf(override.light, sun),
        light: override.light,
        isNight,
        sun: !isNight && clearish,
        moon: isNight && scene.cover < 82,
        stars: isNight && scene.cover < 80,
        shootingStars: isNight && scene.cover < 45,
    };
}

/** How the scene reads on the loading screen: light, weather tone and what shows. */
function skyAttributes(scene) {
    const light = LIGHTS.includes(scene.light) ? scene.light : 'twilight';
    const tone = TONES.includes(scene.tone) ? scene.tone : 'fair';
    return {
        lsLight: light,
        lsWx: tone,
        lsMeteors: scene.shootingStars && light !== 'dawn' ? '1' : '0',
        lsMotes: !scene.precip && (light === 'night' || light === 'twilight' || light === 'golden') ? '1' : '0',
    };
}

// ── Weather: rain, snow, fog, lightning ─────────────────────────────

// One tile of a falling layer is 1.4 screens wide and 1.5 tall (styles/loading-sky.css
// .ls-fall); its viewBox keeps that shape, so flakes stay round.
function tileWidth() {
    try {
        return Math.round(1000 * (1.4 * window.innerWidth) / (1.5 * window.innerHeight)) || 1000;
    } catch {
        return 1000;
    }
}

function streaksSvg(count, { len, width }) {
    const parts = [];
    const w = tileWidth();
    for (let i = 0; i < count; i += 1) {
        const x = randomRange(0, w);
        const y = randomRange(0, 1000);
        const l = randomRange(len[0], len[1]);
        parts.push(`<line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x)}" y2="${r1(y + l)}" opacity="${randomRange(0.45, 1).toFixed(2)}"/>`);
    }
    return `<svg viewBox="0 0 ${w} 1000" preserveAspectRatio="none" focusable="false"><g stroke-width="${width}" stroke-linecap="round" vector-effect="non-scaling-stroke">${parts.join('')}</g></svg>`;
}

function flakesSvg(count, { r }) {
    const parts = [];
    const w = tileWidth();
    for (let i = 0; i < count; i += 1) {
        parts.push(`<circle cx="${r1(randomRange(0, w))}" cy="${r1(randomRange(0, 1000))}" r="${r1(randomRange(r[0], r[1]))}" opacity="${randomRange(0.55, 1).toFixed(2)}"/>`);
    }
    return `<svg viewBox="0 0 ${w} 1000" preserveAspectRatio="none" focusable="false">${parts.join('')}</svg>`;
}

/** One falling layer: the same tile twice, one above the other, sliding down a tile per loop. */
function fallLayer(className, tile) {
    return `<div class="ls-fall ${className}"><div class="ls-fall__run">${tile}${tile}</div></div>`;
}

function weatherHTML(scene, { mobile, lowPower }) {
    const scale = (mobile ? 0.55 : 1) * (lowPower ? 0.5 : 1);
    const heavy = scene.intensity === 'heavy';
    const light = scene.intensity === 'light';
    const parts = [];
    if (scene.precip === 'rain' || scene.precip === 'drizzle' || scene.precip === 'sleet' || scene.precip === 'hail') {
        const drizzle = scene.precip === 'drizzle';
        const n = Math.round((drizzle ? 90 : heavy ? 230 : light ? 100 : 160) * scale);
        const len = drizzle ? [10, 18] : [22, 40];
        parts.push(fallLayer(`ls-rain${drizzle ? ' ls-rain--drizzle' : ''}`, streaksSvg(n, { len, width: drizzle ? 1 : 1.4 })));
        if (scene.precip === 'sleet' || scene.precip === 'hail') {
            parts.push(fallLayer('ls-snow ls-snow--sleet', flakesSvg(Math.round(50 * scale), { r: [1.4, 2.6] })));
        }
    }
    if (scene.precip === 'snow') {
        const n = heavy ? 140 : light ? 60 : 100;
        parts.push(fallLayer('ls-snow ls-snow--far', flakesSvg(Math.round(n * scale), { r: [1.2, 2.2] })));
        parts.push(fallLayer('ls-snow ls-snow--near', flakesSvg(Math.round(n * 0.45 * scale), { r: [2.2, 3.8] })));
    }
    if (scene.fog) {
        parts.push('<div class="ls-fog ls-fog--far"></div>');
        if (!lowPower) parts.push('<div class="ls-fog ls-fog--near"></div>');
    }
    if (scene.lightning && !reducedMotion()) parts.push('<div class="ls-flash"></div>');
    return parts.join('');
}

// ── Painting ────────────────────────────────────────────────────────

let _sun = null;
let _fetchToken = 0;

function applyScene(screen, scene, opts, { rollIn = false } = {}) {
    const attrs = skyAttributes(scene);
    Object.assign(screen.dataset, attrs);
    // The valley and its sky wear the same light (ui/storyScene.js).
    if (rollIn || !document.documentElement.dataset.wxLight) {
        storySky({ light: attrs.lsLight, tone: attrs.lsWx, isNight: scene.isNight });
        dressStoryScene(screen);
    }
    placeHeavens({ root: screen, scene, now: scene.now });
    const slant = Math.max(-24, Math.min(24, Number(scene.wind?.slant) || 0));
    screen.style.setProperty('--ls-slant', `${scene.precip === 'snow' ? Math.round(slant / 3) : slant}deg`);

    const weather = screen.querySelector('.ls-weather');
    if (weather) {
        weather.innerHTML = weatherHTML(scene, opts);
        weather.classList.toggle('is-rolling-in', rollIn);
    }
}

async function fetchWeather(place) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        const response = await fetch(openMeteoUrl({ ...place, timezone: 'auto' }), { signal: controller.signal });
        if (!response.ok) return null;
        return readingFromOpenMeteo(await response.json());
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Paint the sky for right now. opts: { mobile, lowPower }.
 * Returns the light ('dawn' | 'day' | 'golden' | 'twilight' | 'night').
 */
export function paintLoadingSky(screen, opts = {}) {
    if (!screen) return 'twilight';
    const now = Date.now();
    const override = previewOverride();
    const plan = loadingSkyPlan(now);
    _sun = plan.sun;
    const weather = override.code !== null && override.code !== undefined ? { code: override.code } : plan.weather;
    const scene = sceneFor(weather, plan.sun, now, Boolean(opts.lowPower), override);
    applyScene(screen, scene, opts);

    // No fresh reading: ask, and let the weather roll in if it answers in time.
    const token = ++_fetchToken;
    if (!weather && plan.place && typeof fetch === 'function') {
        fetchWeather(plan.place).then((reading) => {
            if (!reading || token !== _fetchToken) return;
            rememberSkyReading({ ...reading, location: plan.place });
            if (screen.classList.contains('hidden') || screen.classList.contains('loading-screen-exit')) return;
            const fresh = sceneFor(reading, _sun, Date.now(), Boolean(opts.lowPower), override);
            applyScene(screen, fresh, opts, { rollIn: true });
        });
    }
    return scene.light;
}
