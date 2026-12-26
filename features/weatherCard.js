/**
 * Home's weather plaque: the temperature and the sky in words, an illustrated
 * weather glyph with the real moon phase, and the next few hours of the school
 * day. The weather itself plays in the village's sky behind it.
 */

import { resolveSkyScene } from './skyWeather.mjs';
import { weatherGlyphSvg } from './skyWeatherArt.js';
import { moonPhase } from '../utils/dayCycle.mjs';
import { escapeHtml } from './roles/shared.js';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** "NE" style label for the direction the wind blows FROM. */
export function compassFrom(degrees) {
    if (degrees == null || degrees === '') return '';
    const d = Number(degrees);
    if (!Number.isFinite(d)) return '';
    return COMPASS[Math.round((((d % 360) + 360) % 360) / 45) % 8];
}

function metaChipsHtml(theme, reading) {
    const chips = [];
    if (theme.hi != null && theme.lo != null) {
        chips.push(`<span class="weather-chip weather-chip--temp" title="Today's high and low"><span class="weather-chip__hi"><i class="fas fa-temperature-arrow-up"></i>${theme.hi}°</span><span class="weather-chip__lo"><i class="fas fa-temperature-arrow-down"></i>${theme.lo}°</span></span>`);
    }
    const wind = reading?.windSpeed == null ? NaN : Number(reading.windSpeed);
    if (Number.isFinite(wind)) {
        const from = compassFrom(reading.windDirection);
        chips.push(`<span class="weather-chip weather-chip--wind" title="Wind${from ? ` from the ${from}` : ''}"><span class="weather-chip__icon"><i class="fas fa-wind"></i></span>${Math.round(wind)}<small>km/h</small></span>`);
    }
    return chips.join('');
}

/** The next few hours as mini glyphs ("11:00 ☁ 18°"). */
export function hoursStripHtml(reading, sun = {}) {
    const hours = (reading?.hours || []).slice(0, 4);
    if (!hours.length) return '';
    return `<div class="wx-hours" aria-label="Next hours">${hours.map((h) => {
        const t = new Date(h.time);
        const scene = resolveSkyScene({ code: h.code }, { now: t.getTime(), sunrise: sun.sunrise, sunset: sun.sunset });
        let label = `${String(t.getHours()).padStart(2, '0')}:00`;
        if (reading.timezone && reading.timezone !== 'auto') {
            try {
                label = new Intl.DateTimeFormat('en-GB', { timeZone: reading.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);
            } catch (_) { /* Invalid stored timezone: keep the usable local label. */ }
        }
        const pop = Number.isFinite(h.pop) && h.pop >= 20 ? `<span class="wx-hour__pop">${h.pop}%</span>` : '';
        const warmth = !Number.isFinite(h.temp) ? 'mild' : h.temp < 8 ? 'cold' : h.temp < 16 ? 'cool' : h.temp < 25 ? 'mild' : 'hot';
        return `<div class="wx-hour wx-hour--${warmth}${scene.isNight ? ' wx-hour--night' : ''}" title="${label}: ${Number.isFinite(h.temp) ? `${h.temp}°` : ''}"><span class="wx-hour__t">${label}</span><span class="wx-hour__g">${weatherGlyphSvg(scene, { moonPhase: moonPhase(t.getTime()) })}</span><span class="wx-hour__deg">${Number.isFinite(h.temp) ? `${h.temp}°` : '–'}</span>${pop}</div>`;
    }).join('')}</div>`;
}

/**
 * Bring an open card up to date with a new sky (new reading, or the light moving
 * into night) without re-rendering it: its clouds and weather layers are painted
 * by the sky stage, so only the words, the glyph, the chips and the hours change.
 * The glyph cross-fades.
 */
/** Short stable key for a chunk of markup, so an unchanged glyph is never swapped. */
function hashText(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}

export function refreshWeatherCardInPlace(card, theme, scene, { reading = null, sun = {}, now = new Date() } = {}) {
    if (!card || !scene) return;
    const setText = (sel, text) => {
        const el = card.querySelector(sel);
        if (el && el.textContent !== text) el.textContent = text;
    };
    setText('.weather-temp', theme.temp || '--°C');
    setText('.weather-cond', theme.weatherText || '');
    card.classList.toggle('weather-night', !!theme.isNight);
    card.classList.toggle('weather-card--offline', !!theme.offline);
    const glyphEl = card.querySelector('.weather-glyph');
    const glyph = weatherGlyphSvg(scene, { moonPhase: moonPhase(now.getTime()) });
    const glyphKey = hashText(glyph);
    if (glyphEl && glyphEl.dataset.glyphKey !== glyphKey) {
        const old = [...glyphEl.childNodes];
        const melts = glyphEl.offsetWidth > 0 && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        glyphEl.dataset.glyphKey = glyphKey;
        glyphEl.innerHTML = glyph;
        if (melts && old.some((n) => n.nodeType === 1)) {
            // The new sky comes up over the old one, which goes only once it is covered: never an empty moment between.
            const under = document.createElement('span');
            under.className = 'weather-glyph__old';
            under.append(...old.filter((n) => !n.classList?.contains('weather-glyph__old')));
            const over = [...glyphEl.children];
            glyphEl.prepend(under);
            over.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-in-out' }));
            under.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 1200, fill: 'forwards' }).finished.then(() => under.remove(), () => under.remove());
        }
    }
    const meta = card.querySelector('.weather-meta');
    const chips = metaChipsHtml(theme, reading);
    if (meta && meta.innerHTML !== chips) meta.innerHTML = chips;
    const info = card.querySelector('.weather-info');
    if (info) {
        const hours = hoursStripHtml(reading, sun);
        const old = info.querySelector('.wx-hours');
        if (old && old.outerHTML !== hours) old.outerHTML = hours;
        else if (!old && hours) info.insertAdjacentHTML('beforeend', hours);
    }
}

/**
 * The weather plaque that hangs in Home's own sky (the rain, snow and clouds themselves play
 * across the whole village, see features/homeGreetingScene.js). `theme` is the Home weather
 * theme (temp, hi/lo, text); `scene` the live sky scene; `reading` the raw reading.
 */
export function getWeatherCardHtml(theme, scene, { reading = null, sun = {}, now = new Date(), extraClass = '' } = {}) {
    const sky = scene || resolveSkyScene(reading || {}, { now: now.getTime(), ...sun });
    const glyph = weatherGlyphSvg(sky, { moonPhase: moonPhase(now.getTime()) });
    return `
            <section class="hv-weather${extraClass ? ` ${extraClass}` : ''}${theme.isNight ? ' weather-night' : ''}${theme.offline ? ' weather-card--offline' : ''}" data-home-weather aria-label="The weather outside">
                <div class="weather-glyph" data-glyph-key="${hashText(glyph)}" aria-hidden="true">${glyph}</div>
                <div class="weather-now">
                    <div class="weather-temp font-title">${escapeHtml(theme.temp || '--°C')}</div>
                    <div class="weather-cond">${escapeHtml(theme.weatherText || '')}</div>
                </div>
                <div class="weather-meta">${metaChipsHtml(theme, reading)}</div>
                <div class="weather-info">${hoursStripHtml(reading, sun)}</div>
            </section>`;
}
