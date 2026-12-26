// templates/app/screens/wallpaper.js

import moonUrl from '../../../assets/celestial/moon.jpg?url';
import { villageLandHtml } from '../../../features/homeVillage.mjs';
import { TOWER_TOP, DIAL_PAINT, gearSvg } from '../../../ui/wallpaperScene.mjs';
import { wallIcon } from '../../../ui/wallpaperIcons.mjs';

export function celestialMoonHTML() {
    // The dark side is painted over the photo in the real phase (features/skyWeatherStage.js).
    return `<img class="gcq-moon__body" src="${moonUrl}" alt="" decoding="async" draggable="false" /><svg class="gcq-moon__phase" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d=""/></svg>`;
}

const dialTicks = Array.from({ length: 12 }, (_, i) => `<line x1="100" y1="17" x2="100" y2="${i % 3 ? 26 : 24}" transform="rotate(${i * 30} 100 100)" />`).join('');
const dialNumbers = Array.from({ length: 12 }, (_, i) => {
    const angle = ((i + 1) * Math.PI) / 6;
    const main = (i + 1) % 3 === 0;
    return `<text x="${(100 + 62 * Math.sin(angle)).toFixed(1)}" y="${(100 - 62 * Math.cos(angle)).toFixed(1)}" class="clock-number${main ? ' clock-number--main' : ''}" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`;
}).join('');

// The styled tip is the only tooltip: a native `title` would pop up a second one beside it.
const remoteButton = (action, icon, label, name, attrs = '', key = '') => `<button type="button" data-wall-action="${action}" aria-label="${name}"${attrs}>${wallIcon(icon)}<span class="wall-remote__tip" aria-hidden="true">${label}${key && ` (${key})`}</span></button>`;

export const wallpaperHTML = `
    <div id="dynamic-wallpaper-screen"
        class="hidden fixed inset-0 z-[100] overflow-hidden transition-colors duration-[3000ms] ease-in-out flex flex-col items-center justify-center font-sans">

        <!-- The sky itself: the shared live palette (styles/sky_weather.css), melting between
             dawn, day, golden hour, twilight and night, and greying with the weather. -->
        <div id="wall-sky" class="wall-sky" aria-hidden="true"></div>

        <!-- Starfield (night only) -->
        <div id="wall-stars" class="absolute inset-0 pointer-events-none z-[1] overflow-hidden opacity-0 transition-opacity duration-[3000ms]"></div>

        <!-- Celestial bodies -->
        <div class="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
            <div id="wall-sunlight" class="wall-sun" aria-hidden="true">
                <span class="wall-sun__halo"></span>
                <span class="wall-sun__disc"></span>
            </div>

            <div id="wall-moon"
                class="gcq-moon absolute transition-all duration-[3000ms] ease-in-out"
                style="top: 110%; right: 10%;">
                ${celestialMoonHTML()}
            </div>
        </div>

        <!-- Storybook clouds and weather layers (features/skyWeatherStage.js paints them from the live sky) -->
        <div id="wall-parallax-clouds" class="wx-clouds absolute inset-0 pointer-events-none z-[3] overflow-hidden" aria-hidden="true"></div>
        <div id="wall-weather-fx" class="wx-stage wx-stage--wall absolute inset-0 pointer-events-none z-[5] overflow-hidden" aria-hidden="true"></div>

        <!-- The land beyond the village's woods, painted for the month and the hour (features/homeScene.js keeps it in step) -->
        <div id="wall-horizon" class="wall-horizon" aria-hidden="true">${villageLandHtml('', '', 'realm')}</div>

        <!-- The clock tower: a window onto today's sky, the time, the dial with the lesson on its rim, the class's banner -->
        <div id="wall-center-hub" class="z-20 text-center relative wall-center-hub sky-hub sky-tower">
            <div class="sky-tower__stone" aria-hidden="true">${villageLandHtml('', '', 'tower')}</div>
            <div class="sky-tower__roof" aria-hidden="true">
                ${TOWER_TOP}
                <span id="wall-sunrise" class="sky-hub__dayarc-label sky-hub__dayarc-label--rise"></span>
                <span id="wall-sunset" class="sky-hub__dayarc-label sky-hub__dayarc-label--set"></span>
            </div>

            <div class="sky-tower__plate">
                <h1 id="wall-time" class="sky-hub__time font-title">12:00</h1>
                <h2 id="wall-date" class="sky-hub__date font-title">Monday, January 1st</h2>
            </div>

            <div class="sky-tower__works">
                ${gearSvg(10, 'sky-gear--left')}${gearSvg(8, 'sky-gear--small')}${gearSvg(12, 'sky-gear--right')}
                <div id="wall-analogue-clock" class="wall-analogue-clock sky-hub__dial mx-auto">
                    <svg id="wall-clock-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                        ${DIAL_PAINT}
                        <circle cx="100" cy="100" r="98" class="clock-outer-ring" />
                        <g class="clock-lesson" aria-hidden="true">
                            <path id="wall-lesson-track" class="clock-lesson__track" d="" />
                            <path id="wall-lesson-done" class="clock-lesson__done" d="" />
                        </g>
                        <circle cx="100" cy="100" r="87" class="clock-face" />
                        <circle cx="100" cy="100" r="87" fill="url(#dial-deep)" />
                        <g class="clock-ticks-major">${dialTicks}</g>
                        <g class="clock-ticks-minor" id="clock-minor-ticks"></g>
                        ${dialNumbers}
                        <line id="wall-clock-hour" x1="100" y1="106" x2="100" y2="60" class="clock-hand-hour" stroke-linecap="round" />
                        <line id="wall-clock-minute" x1="100" y1="108" x2="100" y2="31" class="clock-hand-minute" stroke-linecap="round" />
                        <line id="wall-clock-second" x1="100" y1="114" x2="100" y2="22" class="clock-hand-second" stroke-linecap="round" />
                        <circle cx="100" cy="100" r="7" class="clock-center-cap" />
                        <circle cx="100" cy="100" r="3" class="clock-center-dot" />
                    </svg>
                </div>
            </div>
            <p id="wall-lesson-caption" class="sky-hub__lesson" aria-live="polite"></p>

            <div id="wall-class-badge" class="sky-hub__banner">
                <h3 id="wall-class-name" class="sky-hub__class font-title">Class Name</h3>
                <p id="wall-class-level" class="sky-hub__league">Level</p>
            </div>
        </div>

        <!-- Dims the realm while a card is brought closer -->
        <div id="wall-veil" class="wall-veil" aria-hidden="true"></div>

        <!-- The next card gets ready here, out of sight -->
        <div id="wall-wings" class="wall-wings" aria-hidden="true" inert></div>

        <div id="wall-floating-area" class="absolute inset-0 pointer-events-none z-30"></div>

        <div id="wall-quote-container"
            class="absolute bottom-8 left-0 right-0 text-center z-40 transition-opacity duration-1000 opacity-0 px-4">
            <div class="wall-ribbon">
                <p id="wall-quote-text" class="wall-ribbon__text font-title">Loading wisdom...</p>
            </div>
        </div>

        <!-- Projector remote: fades away when the mouse rests, wakes on movement or a key -->
        <div id="wall-remote" class="wall-remote" role="toolbar" aria-label="Projector controls">
            ${remoteButton('prev', 'back', 'Back', 'Previous card', '', '←')}
            ${remoteButton('pause', 'pin', 'Pin', 'Pin this card', ' aria-pressed="false"', 'Space')}
            ${remoteButton('next', 'next', 'Next', 'Next card', '', '→')}
            ${remoteButton('closer', 'closer', 'Closer', 'Bring the card closer', ' aria-pressed="false"', 'E')}
            <span class="wall-remote__sep" aria-hidden="true"></span>
            ${remoteButton('timer', 'timer', 'Hourglass', 'Class hourglass', ' aria-expanded="false" aria-controls="wall-timer-tray"', 'T')}
            ${remoteButton('dragon', 'dragon', 'Quiet Dragon', 'The Quiet Dragon', '', 'Q')}
            ${remoteButton('wand', 'wand', 'Quest Remote', 'Quest Remote: your phone runs this screen', ' class="hidden" aria-pressed="false"', 'W')}
            ${remoteButton('rescue', 'rescue', 'The Great Rescue', 'The Great Rescue', ' class="hidden"')}
            <span class="wall-remote__sep" aria-hidden="true"></span>
            ${remoteButton('deck', 'deck', 'Cards', 'Choose the cards', '', 'D')}
            ${remoteButton('fullscreen', 'fullscreen', 'Full screen', 'Full screen', '', 'F')}
            <button type="button" id="exit-wallpaper-btn" class="wall-remote__exit" aria-label="Leave Projector Mode">${wallIcon('leave')}<span class="wall-remote__tip" aria-hidden="true">Leave (Esc)</span></button>
        </div>

        <div id="wall-timer-tray" class="wall-tray" role="group" aria-label="Start the class hourglass" hidden></div>

        <div id="wall-deck-panel" class="wall-deck-panel hidden"></div>
    </div>
`;
