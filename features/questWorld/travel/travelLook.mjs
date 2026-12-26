/**
 * The air of the travelling view: its colours for each part of the day, what the real weather does to them, and where
 * the sun and moon stand. One look is alive: it eases towards whatever the sky outside is doing (`easeLook`). Pure.
 * Colours are 0–1; the sun and the moon stand at a spot of the map.
 */
import { landGrade } from '../worldGeometry.mjs';

const hue = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const look = (v) => Object.freeze({ ...v, top: hue(v.top), low: hue(v.low), sunHue: hue(v.sunHue), mist: hue(v.mist), cloud: hue(v.cloud), air: hue(v.air), skyAir: hue(v.skyAir) });
export const TRAVEL_LOOKS = Object.freeze({
    dawn: look({ top: '#7f9fdc', low: '#ffd9bd', sunHue: '#ffc08a', mist: '#f0d3cc', cloud: '#fff0e8', air: '#fff0e6', skyAir: '#fff0ea', sun: [130, 150, 34, 1], shade: 0.22, night: 0 }),
    day: look({ top: '#4a99e6', low: '#d3ecff', sunHue: '#fff0c8', mist: '#dbe8f3', cloud: '#ffffff', air: '#ffffff', skyAir: '#ffffff', sun: [520, -20, 32, 0.8], shade: 0.32, night: 0 }),
    golden: look({ top: '#6f8fd3', low: '#ffd39c', sunHue: '#ffb861', mist: '#f6d7b0', cloud: '#fff0dc', air: '#fff2dd', skyAir: '#fff0e2', sun: [1175, 118, 38, 1], shade: 0.26, night: 0 }),
    twilight: look({ top: '#39408c', low: '#e09bb4', sunHue: '#e88aa8', mist: '#9c86ba', cloud: '#cda6cc', air: '#b9a3cf', skyAir: '#d6c2ec', sun: [1240, 225, 0, 0.8], shade: 0.14, night: 0.55 }),
    night: look({ top: '#141f56', low: '#4c5da6', sunHue: '#9db4ee', mist: '#4c5c98', cloud: '#7f8fc8', air: '#8292c8', skyAir: '#b3b6ea', sun: [430, 6, 0, 0.7], shade: 0.16, night: 1 })
});

/** How much of the sky's blue each kind of weather takes away. */
const GREY = { fair: 0, grey: 0.5, rain: 0.66, storm: 0.84, snow: 0.5, fog: 0.72, ice: 0.42 };
const DARKER = { rain: 0.86, storm: 0.6 };
const FALL = { light: 0.38, moderate: 0.66, heavy: 1 };
const luminance = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** Where the sun or the moon stands: it rises on the left of the map and sets on the right. */
export const bodyAt = (progress) => [120 + progress * 1330, 176 - Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI) * 164];

/**
 * The look of a moment. `scene` is the app's own sky (features/skyWeather.mjs#resolveSkyScene);
 * `span` is { isDay, progress } and `phase` the moon's age, both from the real clock (utils/dayCycle.mjs).
 */
export function lookFor(scene = {}, span = { isDay: true, progress: 0.4 }, phase = 0.5) {
    const light = TRAVEL_LOOKS[scene.light] ? scene.light : 'day';
    const tone = scene.tone in GREY ? scene.tone : 'fair';
    const base = TRAVEL_LOOKS[light]; const grade = landGrade(light, tone);
    const cover = Math.min(1, Math.max(0, (Number(scene.cover) || 0) / 100));
    const grey = tone === 'fair' ? Math.max(0, cover - 0.35) * 0.3 : GREY[tone];
    const drain = (c) => { const l = luminance(c) * (DARKER[tone] || 1); return mix(c, [l * 0.95, l * 0.985, l * 1.05], grey); };
    const at = bodyAt(span.progress);
    // Before sunrise and after sunset the glow stays where the sun is about to be.
    const low = light === 'twilight' || (light === 'dawn' && !span.isDay);
    const fall = FALL[scene.intensity] || 0.5;
    const wet = scene.precip === 'drizzle' ? 0.3 : ['rain', 'sleet', 'hail'].includes(scene.precip) ? fall : 0;
    return {
        light, soft: grade.soft,
        top: drain(base.top), low: drain(base.low), sunHue: mix(base.sunHue, drain(base.sunHue), 0.6), mist: drain(base.mist), cloud: drain(base.cloud),
        air: mix(base.air, drain(base.air), 0.5), skyAir: [...base.skyAir],
        sun: [...(low ? base.sun.slice(0, 2) : at), scene.sun && span.isDay ? base.sun[2] || 34 : 0, base.sun[3] * (1 - grey * 0.75)],
        moon: [...(span.isDay ? [430, 6] : at), scene.moon && !span.isDay ? 27 : 0, phase],
        shade: base.shade * (1 - grey) * (0.35 + cover), night: base.night,
        stars: base.night * (scene.stars === false ? 0 : 1 - cover * 0.8), cover,
        rain: wet, snow: scene.precip === 'snow' ? fall : 0, fog: scene.fog || scene.condition === 'fog' ? 0.75 : tone === 'storm' ? 0.18 : wet * 0.22,
        bow: scene.rainbow ? 1 : 0, wind: 0.35 + Math.min(1.5, (Number(scene.wind?.factor) || 1) * 0.65), slant: Math.max(-0.9, Math.min(0.9, (scene.wind?.dir || 1) * (0.1 + (Number(scene.wind?.factor) || 1) * 0.13))),
        saturate: grade.saturate, bright: grade.brightness, wash: [...(grade.weather ? hue(grade.weather) : [1, 1, 1]), grade.weatherAlpha]
    };
}

/** Moves the living look a share `k` of the way towards `to`; its arrays stay the same ones, so everybody who holds it sees it change. */
export function easeLook(live, to, k = 1) {
    let left = 0;
    Object.entries(to).forEach(([name, value]) => {
        if (Array.isArray(value)) {
            live[name] ||= [...value];
            // The sun does not slide across the whole sky when evening falls: it is simply there.
            const jump = (name === 'sun' || name === 'moon') && Math.abs(live[name][0] - value[0]) > 200;
            value.forEach((v, i) => { left = Math.max(left, Math.abs(v - live[name][i]) / (name === 'sun' || name === 'moon' ? 100 : 1)); live[name][i] += (v - live[name][i]) * (jump && i < 2 ? 1 : k); });
        } else if (typeof value === 'number') {
            if (typeof live[name] !== 'number') live[name] = value;
            left = Math.max(left, Math.abs(value - live[name])); live[name] += (value - live[name]) * k;
        } else live[name] = value;
    });
    return left;
}
