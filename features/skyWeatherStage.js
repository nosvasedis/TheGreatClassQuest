/**
 * Sky weather stage: paints the current scene onto every sky surface that is
 * in the page and keeps it painted (colour-only changes never touch the DOM).
 *
 *   applySkyScene(scene)     set <html> state + rebuild any surface whose layout changed
 *   refreshSkyLight(sun)     minute tick: dawn/golden/twilight/night without a new fetch
 *   skyWeatherIsLite()       weak-device mode (fewer clouds and layers)
 *
 * No imports from utils.js, so utils can call refreshSkyLight without a cycle.
 */

import { resolveSkyScene, sceneLayoutKey } from './skyWeather.mjs';
import { buildCloudsHtml, buildWeatherFxHtml, BOLT_PATHS } from './skyWeatherArt.js';
import { moonPhase, moonShadowPath } from '../utils/dayCycle.mjs';
import { setCloudSky } from './skyClouds.js';
import { loadingSkyPlan } from './skyMemory.mjs';

let currentScene = null;
let lastReading = null;
// Until the first live reading, the sky paints the weather this device
// remembers (the same one the loading screen showed), so the app opens under
// the loading screen's sky instead of a fair one that then melts into rain.
// Dropped once a live reading arrives.
let useRemembered = true;

function rememberedReading(now = Date.now()) {
    if (!useRemembered) return null;
    try {
        return loadingSkyPlan(now).weather;
    } catch (_) {
        return null;
    }
}
let lightningTimer = null;

function detectLite() {
    try {
        const cores = Number(navigator.hardwareConcurrency) || 8;
        const memory = Number(navigator.deviceMemory) || 8;
        return cores <= 2 || memory <= 2 || (cores <= 4 && memory <= 4);
    } catch (_) {
        return false;
    }
}

const LITE = typeof navigator !== 'undefined' ? detectLite() : false;

export function skyWeatherIsLite() {
    return LITE;
}

export function getSkyScene() {
    return currentScene;
}

export function getLastSkyReading() {
    return lastReading;
}

/** Scene for a reading + sun times, with the device's lite setting (no reading yet: the remembered one). */
export function computeSkyScene(reading, sun) {
    return resolveSkyScene(reading || rememberedReading(sun?.now) || {}, sun || {}, { lite: LITE });
}

/** Cloud and weather-layer slots for each surface. Missing ones are skipped. */
const SURFACES = [
    { surface: 'header', clouds: '#award-header-atmosphere .header-sky-clouds', fx: '#award-header-atmosphere .wx-stage--header' },
    { surface: 'sky', clouds: '#award-immersive-sky .wx-clouds--sky', fx: '#award-immersive-sky .wx-stage--sky' },
    { surface: 'mobile', clouds: '.m-header .m-header__clouds', fx: '.m-header .wx-stage--mobile' },
    { surface: 'card', clouds: '.weather-card--v3 .wx-clouds--card', fx: '.weather-card--v3 .wx-stage--card' },
    { surface: 'greeting', clouds: '.greeting-sky .wx-clouds--greeting', fx: '.greeting-sky .wx-stage--greeting' },
    { surface: 'wall', clouds: '#wall-parallax-clouds', fx: '#wall-weather-fx' }
];

const FADE_MS = 4000;

function prefersReducedMotion() {
    return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Swap a surface's clouds or weather layer. A surface on screen cross-fades:
 * whatever is there now fades out in place (never moved, so its clouds keep
 * drifting) while the new layer fades in on top, then the old one is dropped.
 * Hidden or freshly rendered surfaces just swap.
 */
function paint(el, key, build) {
    if (!el || el.dataset.wxKey === key) return;
    const live = [...el.children].filter((child) => !child.classList.contains('wx-fading-out'));
    const fade = !!el.dataset.wxKey && live.length > 0 && isShown(el) && !prefersReducedMotion()
        && !document.documentElement.classList.contains('wx-instant');
    el.dataset.wxKey = key;
    if (!fade) {
        el.innerHTML = build();
        return;
    }
    live.forEach((child) => child.classList.add('wx-fading-out'));
    const html = build();
    if (html) {
        const layer = document.createElement('div');
        layer.className = 'wx-layer';
        layer.innerHTML = html;
        el.appendChild(layer);
    }
    setTimeout(() => live.forEach((child) => child.remove()), FADE_MS + 200);
}

/** (Re)paint one surface. Safe to call for freshly rendered markup (e.g. the Home card). */
export function paintSkySurface(surface, root = document) {
    const scene = currentScene;
    const slot = SURFACES.find((s) => s.surface === surface);
    if (!scene || !slot) return;
    const key = sceneLayoutKey(scene, surface);
    root.querySelectorAll(slot.clouds).forEach((el) => paint(el, `c:${key}`, () => buildCloudsHtml(scene, surface)));
    root.querySelectorAll(slot.fx).forEach((el) => paint(el, `f:${key}`, () => buildWeatherFxHtml(scene, surface)));
}

function setHtmlState(scene) {
    const html = document.documentElement;
    const d = html.dataset;
    d.wx = scene.condition;
    d.wxTone = scene.tone;
    d.wxInt = scene.intensity || 'normal';
    d.wxLight = scene.light;
    d.wxNight = scene.isNight ? '1' : '0';
    d.wxWind = scene.wind.level;
    d.wxDir = scene.wind.dir < 0 ? 'w' : 'e';
    d.wxSun = scene.sun ? '1' : '0';
    d.wxMoon = scene.moon ? '1' : '0';
    d.wxStars = !scene.stars ? '0' : scene.shootingStars ? '1' : 'dim';
    d.wxLite = LITE ? '1' : '0';
    html.style.setProperty('--wx-slant', `${scene.wind.slant}deg`);
    html.style.setProperty('--wx-wind', String(scene.wind.factor));
}

/** Shade the Award and Projector moons to tonight's real phase. */
function paintMoonPhase(now = Date.now()) {
    const d = moonShadowPath(moonPhase(now));
    document.querySelectorAll('.gcq-moon__phase path').forEach((path) => {
        if (path.getAttribute('d') !== d) path.setAttribute('d', d);
    });
}

/**
 * While the loading screen still hides the app, the sky behind it is set at
 * once (no melt, no cloud cross-fade): when the screen lifts, the app is
 * already under the right light and weather, never easing into it.
 */
export function skyIsCovered() {
    const screen = document.getElementById('loading-screen');
    return !!screen && !screen.classList.contains('hidden') && !screen.classList.contains('loading-revealing')
        && !screen.classList.contains('opacity-0')
        // Melting into Home (templates/loading.js): Home's own valley already shows through.
        && !(screen.classList.contains('loading-into-home') && screen.classList.contains('loading-screen-exit'));
}

let instantRelease = 0;
function holdSkyInstant() {
    const html = document.documentElement;
    html.classList.add('wx-instant');
    if (instantRelease) cancelAnimationFrame(instantRelease);
    // Two frames: the new colours are styled (and so settled) before the melt returns.
    instantRelease = requestAnimationFrame(() => {
        instantRelease = requestAnimationFrame(() => {
            instantRelease = 0;
            html.classList.remove('wx-instant');
        });
    });
}

/** Long enough for the slowest piece of styles/nightfall.css to finish. */
export const NIGHTFALL_MS = 9000;
let nightfallTimer = 0;

/**
 * Night is falling (or day is breaking) in front of the teacher: `html.is-nightfall` lets every
 * piece with a night look melt with the sky, then goes, so hovers and presses are quick again.
 */
function beginNightfall() {
    const html = document.documentElement;
    clearTimeout(nightfallTimer);
    html.classList.add('is-nightfall');
    nightfallTimer = setTimeout(() => html.classList.remove('is-nightfall'), NIGHTFALL_MS);
}

export function applySkyScene(scene) {
    if (!scene || typeof document === 'undefined') return;
    const turned = !!currentScene && currentScene.isNight !== scene.isNight;
    currentScene = scene;
    if (skyIsCovered()) holdSkyInstant();
    else if (turned) beginNightfall();
    setHtmlState(scene);
    setCloudSky(scene);
    paintMoonPhase(scene.now);
    for (const { surface } of SURFACES) paintSkySurface(surface);
    setLightning(scene.lightning);
    // Lets open views (the Home weather card) follow the sky in place, with no re-render.
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('gcq:sky-scene', { detail: { scene, reading: lastReading } }));
}

/** Paint a reading (live weather) with the given sun times. */
export function applySkyReading(reading, sun, { reset = false } = {}) {
    if (reset) lastReading = null;
    if (reading) lastReading = reading;
    if (reading) useRemembered = false;
    applySkyScene(computeSkyScene(lastReading, sun));
    return currentScene;
}

/**
 * Minute tick from utils.updateDateTime: moves the sky through dawn, golden
 * hour, twilight and night using the last reading, no network needed.
 */
export function refreshSkyLight(sun) {
    if (typeof document === 'undefined') return;
    const next = computeSkyScene(lastReading, sun);
    if (currentScene
        && next.light === currentScene.light
        && next.isNight === currentScene.isNight
        && sceneLayoutKey(next, 'header') === sceneLayoutKey(currentScene, 'header')) {
        return;
    }
    applySkyScene(next);
}

/* ---------------- Lightning ---------------- */

function isShown(el) {
    return !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
}

function strike() {
    lightningTimer = null;
    if (!currentScene?.lightning) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!document.hidden && !reduce) {
        const x = 12 + Math.random() * 72;
        const s = 0.8 + Math.random() * 0.45;
        const path = BOLT_PATHS[Math.floor(Math.random() * BOLT_PATHS.length)];
        document.querySelectorAll('[data-wx-lightning]').forEach((zone) => {
            if (!isShown(zone)) return;
            zone.style.setProperty('--bolt-x', `${x}%`);
            zone.style.setProperty('--bolt-s', s.toFixed(2));
            zone.querySelectorAll('.wx-bolt path').forEach((p) => p.setAttribute('d', path));
            zone.classList.remove('is-striking');
            // Restart the one-shot animation.
            void zone.offsetWidth;
            zone.classList.add('is-striking');
        });
    }
    lightningTimer = setTimeout(strike, 6500 + Math.random() * 10000);
}

function setLightning(on) {
    if (on && !lightningTimer) {
        lightningTimer = setTimeout(strike, 2500 + Math.random() * 4000);
    } else if (!on && lightningTimer) {
        clearTimeout(lightningTimer);
        lightningTimer = null;
    }
}
