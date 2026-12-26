/** The travelling map's page: the drawing, the scroll it opens from, and what lies on top of it. Pure markup. */
import { SCROLL_TRIMMINGS } from '../../questArt/questCrests.mjs';
import { mapTitleHtml } from '../../questArt/mapTitle.mjs';
import { crystalSkyInkSvg } from '../crystalSky.mjs';
import { cordSvg } from '../scrollCord.mjs';
import { propImg } from '../worldArt.mjs';

const svg = (body) => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
const wash = (id, from, to, way = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${way}><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const line = (d, width = 3.4) => svg(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`);
/** Small pictures with their own light for the places; plain strokes in the button's colour for what a button does. */
export const TRAVEL_ICONS = Object.freeze({
    whole: svg(`<defs>${wash('tvIpeak', '#b9a6f2', '#6a59b8')}${wash('tvIfar', '#d9ccfb', '#9c8ade')}${wash('tvIhill', '#a5dc6d', '#4c9a4a')}</defs><path d="M20 30 29.500 13q1-1.600 2 0L40 28v6H20z" fill="url(#tvIfar)"/><path d="M1 32 15 8q1.300-2 2.600 0L31 32z" fill="url(#tvIpeak)"/><path d="m16.300 7.100 5.800 9.900-3.300 2-2.300-2.300-2.700 2.900-2.600-2.800L15 8q.6-.9 1.300-.9" fill="#fffaf0"/><path d="M0 32q9-8 20-3t20-1v3q0 6-6 6H6q-6 0-6-5" fill="url(#tvIhill)"/><path d="M4 33q8-5 16-1.500" fill="none" stroke="#d4f5a0" stroke-width="1.400" stroke-linecap="round" opacity=".8"/>`),
    travel: svg(`<defs>${wash('tvIland', '#a5dc6d', '#4c9a4a')}${wash('tvIroad', '#ffe9b4', '#eaa94c')}${wash('tvIflag', '#ff8a6e', '#d8433f', 'x1="0" y1="0" x2="1" y2="1"')}</defs><path d="M1 30q1-13 17-13t21 11q0 9-7 9H8q-7 0-7-7" fill="url(#tvIland)"/><path d="M10 37q0-7 9-9.500t7.500-5.500-6-4.800q10-.4 10.800 5T22 30.500 18 37z" fill="url(#tvIroad)"/><path d="M20.600 19V4.500" stroke="#8a5a2c" stroke-width="2.200" stroke-linecap="round"/><path d="M21.600 4.200q5-2 7.500.5t6 .2q.8-.2.5.7L33.500 11q-3 1.700-6-.3t-5.900.6z" fill="url(#tvIflag)"/>`),
    near: svg(`<defs>${wash('tvItent', '#ff9a72', '#d1453f')}${wash('tvIside', '#fff8e4', '#f0cf93')}<radialGradient id="tvIfire" cx="50%" cy="75%" r="70%"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#ffbe3d"/><stop offset="1" stop-color="#f0702c"/></radialGradient></defs><ellipse cx="20" cy="34" rx="19" ry="3.600" fill="#5fae52"/><path d="M15 6.500q1-1.600 2 0L31 32q.6 1.500-1 1.500H2.600q-1.700 0-1-1.500z" fill="url(#tvItent)"/><path d="M16 6 9.500 33.500h13z" fill="url(#tvIside)"/><path d="M16 17q-1.500 9-4 16.500h8Q17.500 26 16 17" fill="#7a4326"/><path d="M33 20q4.500 4.500 4.500 9t-4.600 5-4.700-4.200Q28 26.500 30.500 25q.4 1.800 1.500 2.200Q31.300 23 33 20" fill="url(#tvIfire)"/>`),
    sky: svg(`<defs><radialGradient id="tvIorb" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="#fdf3ff"/><stop offset=".35" stop-color="#c9b2ff"/><stop offset=".75" stop-color="#7d62e0"/><stop offset="1" stop-color="#4b36a8"/></radialGradient>${wash('tvIring', '#ffe9a8', '#f3a94a', 'x1="0" y1="0" x2="1" y2="0"')}${wash('tvIcloud', '#ffffff', '#dcd4ff')}</defs><circle cx="21" cy="17" r="12" fill="url(#tvIorb)"/><path d="M10.300 20.500Q2.500 25 4 27q2.400 3 17.500-4.500T37.500 9.500Q36.600 7 30.500 9.600" fill="none" stroke="url(#tvIring)" stroke-width="2.600" stroke-linecap="round"/><path d="M8 37q-6 0-6-4.500T7.500 28q1.500-4 6-3.500 2.500-3.500 7-2t4.800 4.500q3-.8 4.800 1.500 5.400-.3 5.400 4T30 37z" fill="url(#tvIcloud)"/>`),
    land: svg(`<defs>${wash('tvIcit', '#ffe2a0', '#e2953c')}${wash('tvIlaw', '#a5dc6d', '#4c9a4a')}</defs><path d="M11 27V13l2-2.500 2 2.500v4h3V8l3-4 3 4v9h3v-4l2-2.500 2 2.500v14z" fill="url(#tvIcit)"/><path d="M18.500 27v-4.500a2.500 2.500 0 0 1 5 0V27z" fill="#8a4a24"/><path d="M1 30q8-7 19-4t19 2q1 9-6 9H8q-7 0-7-7" fill="url(#tvIlaw)"/>`),
    book: svg(`<defs>${wash('tvIcover', '#f07f55', '#b23b38')}${wash('tvIleafL', '#fffdf4', '#f3dcae', 'x1="0" y1="0" x2="1" y2="0"')}${wash('tvIleafR', '#f3dcae', '#fffdf4', 'x1="0" y1="0" x2="1" y2="0"')}</defs><path d="M2.500 10q0-2 2-2h31q2 0 2 2v23q0 2-2 2h-31q-2 0-2-2z" fill="url(#tvIcover)"/><path d="M5 8.500q9-3.500 15 1.500v22.500q-6-4-15-1.500z" fill="url(#tvIleafL)"/><path d="M35 8.500q-9-3.500-15 1.500v22.500q6-4 15-1.500z" fill="url(#tvIleafR)"/><path d="M8.500 14.500q4-1 8 .8M8.500 19.500q4-1 8 .8M8.500 24.500q4-1 8 .8" fill="none" stroke="#d3a566" stroke-width="1.700" stroke-linecap="round"/><path d="m27.500 12.500 1.900 3.900 4.200.6-3 3 .7 4.200-3.800-2-3.800 2 .7-4.200-3-3 4.200-.6z" fill="#f2a72e"/>`),
    race: line('M8.500 14.500A13 13 0 1 1 7 21.500M8 6.500v8.500h8.500'),
    fill: line('M7 15V9q0-2 2-2h6M25 7h6q2 0 2 2v6M33 25v6q0 2-2 2h-6M15 33H9q-2 0-2-2v-6'),
    small: line('M15 7v6q0 2-2 2H7M33 15h-6q-2 0-2-2V7M25 33v-6q0-2 2-2h6M7 25h6q2 0 2 2v6')
});
export const buttonFace = (icon, word) => `<span class="tv-btn__icon">${TRAVEL_ICONS[icon]}</span><span class="tv-btn__word">${word}</span>`;
const button = (attrs, icon, word, extra = '') => `<button type="button" class="tv-btn${extra}" ${attrs}>${buttonFace(icon, word)}</button>`;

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
            <i class="tv__thumb" aria-hidden="true"></i>
            ${button('data-step="whole" aria-pressed="false"', 'whole', 'Whole race')}
            ${button('data-step="travel" aria-pressed="false"', 'travel', 'The road')}
            ${button('data-step="near" aria-pressed="false"', 'near', 'My class')}
        </nav>
        <div class="tv__book-side">${button('data-open-book aria-label="Open the Party Book"', 'book', 'Party Book', ' tv-btn--place')}</div>
        <div class="tv__do">
            ${button('data-sky-go data-own-sound', 'sky', 'Crystal Sky', ' tv-btn--place tv-btn--sky')}
            ${button('data-map-replay aria-label="Replay the race"', 'race', 'Replay', ' tv-btn--round')}
            ${button('data-map-fill aria-pressed="false"', 'fill', 'Fill screen', ' tv-btn--round')}
        </div>
        <div class="tv__show" aria-live="polite"></div>
        <div class="tq-popover" data-map-popover role="dialog" aria-label="Quest party details" hidden>
            <div class="tq-popover__inner" data-map-popover-body></div>
            <span class="tq-popover__arrow" aria-hidden="true"></span>
        </div>
        <div data-token-cards hidden></div>
    </div>`;
}
