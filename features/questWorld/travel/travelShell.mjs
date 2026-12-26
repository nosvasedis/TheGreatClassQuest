/** The travelling map's page: the drawing, the scroll it opens from, and what lies on top of it. Pure markup. */
import { SCROLL_TRIMMINGS } from '../../questArt/questCrests.mjs';
import { mapTitleHtml } from '../../questArt/mapTitle.mjs';
import { crystalSkyInkSvg } from '../crystalSky.mjs';
import { cordSvg } from '../scrollCord.mjs';
import { propImg } from '../worldArt.mjs';

const svg = (body) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
export const TRAVEL_ICONS = Object.freeze({
    whole: svg('<path d="M2 26 12 9l5 8 4-6 9 15z" fill="#e9a94a"/><path d="m12 9 3.4 5.4-2.3 1.2-1.5-1.4-2.6 1.6z" fill="#fff6e2"/><path d="M2 26q7-5 14-1t14 1v3H2z" fill="#79b356"/>'),
    travel: svg('<path d="M2 29q3-13 14-13T30 5v24z" fill="#79b356"/><path d="M9 29q1-6 9-8t8-7q0-4-5-5l1.5-2.6Q30 8 29.500 14t-8 10q-5 2-5 5z" fill="#ffe1a0"/><circle cx="9" cy="8" r="4" fill="#ffd24d"/>'),
    near: svg('<path d="M2 27h28v2H2z" fill="#79b356"/><path d="M14 6 4 27h20z" fill="#d9503f"/><path d="M14 6 9.500 27h9z" fill="#fff1cf"/><path d="m14 13-3 14h6z" fill="#6a3d1e"/><path d="M26 27q-4-3-.5-8 1 3 3 4t-.5 4z" fill="#ffb236"/>'),
    race: svg('<path d="M5 4h2.600v25H5z" fill="#ffe1a0"/><path d="M7.600 5q6-3 10 0t10 0v13q-6 3-10 0t-10 0z" fill="#fff6e2"/><path d="M7.600 5q3-1.500 5-1.200V11H7.600zM17.600 5q3 2 5 1.700V13q-3 0-5-1.500zM12.600 11q2.500 0 5 1.500V18q-2.500-1.600-5-1.200zM22.600 13q2.500 0 5-1v6q-2.500 1.300-5 1.300z" fill="#4a3020"/>'),
    sky: svg('<path d="M16 3a13 13 0 1 0 0 26 13 13 0 0 0 0-26" fill="#6d5bd0"/><path d="M16 6a10 10 0 0 0-9 14q4-3 8-1t10-1A10 10 0 0 0 16 6" fill="#a99bf5"/><path d="M5 21q2-4 6-3 2-3 6-1 3-2 6 1 4 0 4 3-4 8-11 8T5 21" fill="#fff6e8"/><path d="m17 7 1.500 3.500L22 12l-3.500 1.500L17 17l-1.500-3.500L12 12l3.500-1.500z" fill="#ffe07a"/>'),
    land: svg('<path d="M3 25 12 9l5 8 4-5 8 13z" fill="#e9a94a"/><path d="M3 25q7-5 13-1t13 1v3H3z" fill="#79b356"/><path d="M16 2v7m-3-3 3 3.500L19 6" fill="none" stroke="#fff6e2" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'),
    book: svg('<path d="M3 7q7-3 13 1 6-4 13-1v19q-7-3-13 1-6-4-13-1z" fill="#b5532f"/><path d="M5 6q6-2 11 2v16q-5-4-11-2z" fill="#fff6e2"/><path d="M27 6q-6-2-11 2v16q5-4 11-2z" fill="#fbe5b8"/><path d="M8 11q3-.6 5 .8M8 15q3-.6 5 .8" fill="none" stroke="#d2a76a" stroke-width="1.600" stroke-linecap="round"/><path d="m21.500 10 1.200 2.500 2.700.3-2 1.900.6 2.700-2.500-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.3z" fill="#f0a93a"/>'),
    fill: svg('<path d="M4 13V4h9l-3 3 4 4-3 3-4-4zM28 13V4h-9l3 3-4 4 3 3 4-4zM4 19v9h9l-3-3 4-4-3-3-4 4zM28 19v9h-9l3-3-4-4 3-3 4 4z" fill="#ffe1a0"/>'),
    small: svg('<path d="M14 14V5l-3 3-4-4-3 3 4 4-3 3zM18 14V5l3 3 4-4 3 3-4 4 3 3zM14 18v9l-3-3-4 4-3-3 4-4-3-3zM18 18v9l3-3 4 4 3-3-4-4 3-3z" fill="#ffe1a0"/>')
});
const button = (attrs, icon, word, extra = '') => `<button type="button" class="tv-btn${extra}" ${attrs}>${TRAVEL_ICONS[icon]}<span>${word}</span></button>`;

export function travelShellHtml({ lite = false } = {}) {
    const fx = lite ? 'lite' : 'full';
    return `
    <div class="tv" data-living-quest-map data-travel data-fx="${fx}" data-scroll="rolled" data-place="land" role="region" aria-label="Team Quest map" tabindex="-1" style="visibility:hidden">
        <canvas class="tv__land" aria-hidden="true"></canvas>
        <div class="tv__scroll tq-living-map" data-fx="${fx}" data-scroll="rolled" aria-hidden="true">
            <div class="tq-living-map__ink" hidden>${propImg('ink')}${crystalSkyInkSvg()}</div>
            <div class="tq-unroll">
                <canvas class="tq-unroll__paper" data-quest-scroll></canvas>
                <span class="tq-unroll__side tq-unroll__side--left"></span><span class="tq-unroll__side tq-unroll__side--right"></span>
                <span class="tq-unroll__thud"><i></i><i></i><i></i><i></i><i></i><i></i></span>
                ${cordSvg()}
                <span class="tq-unroll__seal">
                    <span class="tq-unroll__seal-flash"></span>
                    <img class="tq-unroll__seal-half tq-unroll__seal-half--l" src="${SCROLL_TRIMMINGS.seal}" alt="" draggable="false" decoding="async">
                    <img class="tq-unroll__seal-half tq-unroll__seal-half--r" src="${SCROLL_TRIMMINGS.seal}" alt="" draggable="false" decoding="async">
                </span>
            </div>
        </div>
        <div class="tv__world" data-quest-world hidden><canvas class="tq-world__canvas"></canvas></div>
        <div class="tv__seals"></div>
        <div class="tv__parties" data-own-sound></div>
        <div class="tv__edges"></div>
        <span class="tv-kid" aria-hidden="true" hidden></span>
        <span class="tv-pin" aria-hidden="true" hidden></span>
        ${mapTitleHtml()}
        <nav class="tv__near" aria-label="How close">
            ${button('data-step="whole" aria-pressed="false"', 'whole', 'Whole race')}
            ${button('data-step="travel" aria-pressed="false"', 'travel', 'The road')}
            ${button('data-step="near" aria-pressed="false"', 'near', 'My class')}
        </nav>
        <div class="tv__book-side">${button('data-open-book aria-label="Open the Party Book"', 'book', 'Party Book')}</div>
        <div class="tv__do">
            ${button('data-sky-go data-own-sound', 'sky', 'Crystal Sky')}
            ${button('data-map-replay', 'race', 'Replay')}
            ${button('data-map-fill aria-pressed="false"', 'fill', 'Fill screen')}
        </div>
        <div class="tv__show" aria-live="polite"></div>
        <div class="tq-popover" data-map-popover role="dialog" aria-label="Quest party details" hidden>
            <div class="tq-popover__inner" data-map-popover-body></div>
            <span class="tq-popover__arrow" aria-hidden="true"></span>
        </div>
        <div data-token-cards hidden></div>
    </div>`;
}
