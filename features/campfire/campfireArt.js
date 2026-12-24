// Small drawn pieces of the Hero Campfire: the flame mark, tonight's real moon and the fireflies.
// The painted night itself is nightArt.js.
import moonUrl from '../../assets/celestial/moon.jpg?url';
import { moonPhase, moonIllumination, moonPhaseName, moonShadowPath } from '../../utils/dayCycle.mjs';

export const escapeCampfire = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const flameMark = '<svg viewBox="0 0 48 64" aria-hidden="true"><path fill="#fc733e" d="M25 1C38 20 47 29 43 43 39 60 13 65 5 47-2 30 16 23 16 12c6 5 8 9 7 14C30 17 30 9 25 1Z"/><path fill="#ffc662" d="M25 20c10 13 14 20 9 29-5 10-20 9-23-1-3-11 9-17 10-23l4 10c4-5 3-9 0-15Z"/><path fill="#fff4c4" d="M24 37c4 7 10 11 5 16-5 6-13 1-11-5 1-4 5-6 6-11Z"/></svg>';
/** Tonight's real moon (same model as the Home day ring and the Award / Projector moons). */
export function campfireMoon(now = Date.now()) {
    const phase = moonPhase(now), light = moonIllumination(phase), name = moonPhaseName(phase);
    return {
        phase, light, name,
        markup: '<button type="button" class="cf-moon-wrap" data-action="moon" aria-label="Tonight’s moon: ' + escapeCampfire(name) + '" title="Tonight’s moon: ' + escapeCampfire(name) + '">' +
            '<span class="cf-moon-halo" aria-hidden="true"></span>' +
            '<span class="cf-moon gcq-moon" aria-hidden="true"><img class="gcq-moon__body" src="' + moonUrl + '" alt="" decoding="async" draggable="false">' +
            '<svg class="gcq-moon__phase" viewBox="0 0 100 100" focusable="false"><path fill-rule="evenodd" d="' + moonShadowPath(phase) + '"/></svg></span>' +
            '<span class="cf-moon-label" aria-hidden="true"><small>Tonight’s moon</small>' + escapeCampfire(name) + '</span></button>'
    };
}

/** Fireflies at the edge of the clearing (whole small elements that move; none on weak laptops). */
export const fireflyMarkup = (count = 9) => '<div class="cf-fireflies" aria-hidden="true">' + Array.from({ length: count }, (_, i) => {
    const n = seed => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
    return '<i style="--x:' + (6 + n(31) * 88).toFixed(1) + '%;--y:' + (62 + n(33) * 24).toFixed(1) + '%;--dx:' + (-40 + n(35) * 80).toFixed(0) + 'px;--dy:' + (-30 - n(37) * 40).toFixed(0) + 'px;--t:' + (7 + n(39) * 6).toFixed(1) + 's;--d:' + (-n(41) * 12).toFixed(1) + 's"></i>';
}).join('') + '</div>';

export { constellationMarkup, constellationKinds, oathStarCategory, constellationPeek } from '../campfireConstellation.mjs';
