// templates/app/header.js

import { resolveSkyScene } from '../../features/skyWeather.mjs';
import { buildCloudsHtml, horizonBankHtml } from '../../features/skyWeatherArt.js';
import { starsHtml } from '../../ui/heavens.js';
import { DESKTOP_PINS, drapeHtml } from '../../ui/headerDrape.mjs';
import {
    HEADER_ICON_BOOK,
    HEADER_ICON_CHEVRON,
    HEADER_ICON_DRAGON,
    HEADER_ICON_EXIT,
    HEADER_ICON_GEAR,
    HEADER_ICON_GENERAL,
    HEADER_ICON_PROJECTOR,
    HEADER_ICON_QUILL,
    HEADER_ICON_WAND,
    HEADER_ICON_WATCH,
} from '../../ui/headerIcons.mjs';

/** Fair-weather sky painted before the first live reading arrives. */
export const DEFAULT_SKY_SCENE = resolveSkyScene({}, {});

/**
 * Two sparks that ride the thread's cut ends as it unwraps from the gem out to
 * the edges (Award sky opening) and back in again, plus the glimmer the gem
 * gives when the thread is whole again (styles/header_flourish.css).
 */
export const trimSparksHTML = `
                <span class="gcq-trim-spark gcq-trim-spark--l"></span>
                <span class="gcq-trim-spark gcq-trim-spark--r"></span>
                <span class="gcq-trim-glimmer"></span>`;

/** Soft INNER letter carve filters — must stay outside elements that mobile hides
 *  with display:none, or filter:url(#…) silently fails on the mobile chrome. */
export const svgFiltersHTML = `
    <svg class="gcq-svg-filters" width="0" height="0" aria-hidden="true" focusable="false"
         style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none">
        <defs>
            <!-- Shared gilt gradients for the trim gem and the swashes (both headers use them) -->
            <linearGradient id="gcq-gem-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#fffbe6"/>
                <stop offset="0.45" stop-color="#fcd34d"/>
                <stop offset="1" stop-color="#d97706"/>
            </linearGradient>
            <linearGradient id="gcq-swash-gold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#fff7d6" stop-opacity="0.2"/>
                <stop offset="0.35" stop-color="#fde68a"/>
                <stop offset="0.7" stop-color="#ffffff"/>
                <stop offset="1" stop-color="#fcd34d"/>
            </linearGradient>
        </defs>
    </svg>
`;

/** A far bank of cloud on the horizon, then the drape: the sky's lower edge hangs between gold stars
 *  on a gold cord (ui/headerDrape.mjs, styles/header_flourish.css). */
export const headerTrimHTML = `
            <div class="gcq-horizon" aria-hidden="true">${horizonBankHtml()}</div>
            <div class="gcq-header-trim" aria-hidden="true">
                ${drapeHtml(DESKTOP_PINS, 'gcq-header-trim__thread')}
                <span class="gcq-header-trim__bead" style="--x: 9%; --d: -0.4s"></span>
                <span class="gcq-header-trim__bead" style="--x: 28%; --d: -2.1s"></span>
                <svg class="gcq-header-trim__gem" style="--x: 50%" viewBox="0 0 96 20" focusable="false">
                    <path d="M4 10 C 16 10, 26 5, 38 9 C 30 8.5, 22 13, 4 10 Z" fill="#fff7d6"/>
                    <path d="M92 10 C 80 10, 70 5, 58 9 C 66 8.5, 74 13, 92 10 Z" fill="#fff7d6"/>
                    <circle cx="14" cy="10" r="1.3" fill="#fde68a"/>
                    <circle cx="82" cy="10" r="1.3" fill="#fde68a"/>
                    <path d="M48 1.5 L56.5 10 L48 18.5 L39.5 10 Z" fill="url(#gcq-gem-gold)" stroke="#fffdf2" stroke-width="1.4"/>
                    <path d="M48 5.5 L52.5 10 L48 14.5 L43.5 10 Z" fill="#fffdf2" opacity="0.85"/>
                </svg>
                <span class="gcq-header-trim__bead" style="--x: 72%; --d: -1.3s"></span>
                <span class="gcq-header-trim__bead" style="--x: 91%; --d: -3s"></span>
                ${trimSparksHTML}
            </div>`;

// Lumi, the app's guiding star, small enough to fly over the title. Flat fills
// only (no gradient ids): the header is drawn twice (teacher and School Office)
// and one copy is always hidden, which would stop a shared gradient painting.
const HEADER_LUMI_SVG = `<svg viewBox="0 0 100 100" focusable="false" aria-hidden="true">
                                <path d="M45.4 8.7Q50 0 54.6 8.7L60.7 20.3Q65.3 29 75 30.6L87.9 32.9Q97.6 34.5 90.7 41.6L81.6 51Q74.7 58 76.1 67.8L78 80.7Q79.4 90.5 70.6 86.1L58.8 80.3Q50 76 41.2 80.3L29.4 86.1Q20.6 90.5 22 80.7L23.9 67.8Q25.3 58 18.4 51L9.3 41.6Q2.4 34.5 12.1 32.9L25 30.6Q34.7 29 39.3 20.3Z" fill="#ffd84d" stroke="#f2a516" stroke-width="3" stroke-linejoin="round"/>
                                <ellipse cx="38" cy="31" rx="11" ry="6.5" fill="#fffbe6" opacity="0.75" transform="rotate(-32 38 31)"/>
                                <ellipse cx="36" cy="63" rx="5.5" ry="3.4" fill="#ff8fa3" opacity="0.65"/>
                                <ellipse cx="64" cy="63" rx="5.5" ry="3.4" fill="#ff8fa3" opacity="0.65"/>
                                <g class="gcq-pixie__eyes"><ellipse cx="42" cy="54" rx="4.6" ry="6" fill="#2b2250"/><ellipse cx="58" cy="54" rx="4.6" ry="6" fill="#2b2250"/><circle cx="43.6" cy="51.6" r="1.8" fill="#fff"/><circle cx="59.6" cy="51.6" r="1.8" fill="#fff"/></g>
                                <path d="M45 62.5Q50 67 55 62.5" stroke="#8a3a2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
                            </svg>`;

/** Gold swash under the title, with the star Lumi lands on, and Lumi herself. */
export const titleFlourishHTML = `
                    <svg class="gcq-swash gcq-swash--title" viewBox="0 0 260 18" aria-hidden="true" focusable="false">
                        <path d="M4 11 C 46 15, 86 4, 128 9 S 206 14, 238 7" fill="none" stroke="url(#gcq-swash-gold)" stroke-width="2.6" stroke-linecap="round"/>
                        <path d="M60 13.2 C 92 15.5, 118 10.5, 150 12.4" fill="none" stroke="url(#gcq-swash-gold)" stroke-width="1" stroke-linecap="round" opacity="0.7"/>
                        <path class="gcq-swash__star" d="M249 7 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" fill="#fff7d6"/>
                    </svg>
                    <!-- Her stardust is dropped into the lane as she flies (ui/headerClock.js#startPixieDust) -->
                    <span class="gcq-pixie-lane" aria-hidden="true">
                        <span class="gcq-pixie">
                            <span class="gcq-pixie__glow"></span>
                            <span class="gcq-pixie__lumi">${HEADER_LUMI_SVG}</span>
                            <span class="gcq-pixie__spark"><svg viewBox="244 2 14 14" focusable="false" aria-hidden="true"><path d="M249 7 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" fill="#fff7d6"/></svg></span>
                        </span>
                    </span>`;

/** The two little gold stars that bracket a header pill's words. */
export const pillStarHTML = (side) => `<span class="gcq-pill-star gcq-pill-star--${side}" aria-hidden="true"></span>`;

/** Subtle drifting golden stardust motes floating across the header sky. */
export const headerMotesHTML = `
            <div class="gcq-ambient-motes" aria-hidden="true">
                <i style="--mx: 11%; --my: 24%; --ms: 7px; --md: 0s; --mt: 6.4s"></i>
                <i style="--mx: 29%; --my: 68%; --ms: 5px; --md: -1.8s; --mt: 7.2s"></i>
                <i style="--mx: 47%; --my: 22%; --ms: 8px; --md: -3.1s; --mt: 5.8s"></i>
                <i style="--mx: 56%; --my: 72%; --ms: 5px; --md: -0.9s; --mt: 6.9s"></i>
                <i style="--mx: 74%; --my: 20%; --ms: 6px; --md: -2.4s; --mt: 6.1s"></i>
                <i style="--mx: 91%; --my: 74%; --ms: 7px; --md: -4.2s; --mt: 7.5s"></i>
            </div>`;

/** The mirrored floating date line — matches the title's scale & gold swash for symmetrical balance. */
export const headerDateHTML = (idAttr = '') => `
                <div class="gcq-date-wrap relative z-[4]">
                    <div ${idAttr} class="gcq-header-date font-title relative z-[4] text-right text-xl text-white sm:text-3xl" style="word-spacing: 0.04em;" data-text="">
                    </div>
                    <svg class="gcq-swash gcq-swash--date" viewBox="0 0 260 18" aria-hidden="true" focusable="false">
                        <path d="M256 11 C 214 15, 174 4, 132 9 S 54 14, 22 7" fill="none" stroke="url(#gcq-swash-gold)" stroke-width="2.6" stroke-linecap="round"/>
                        <path d="M200 13.2 C 168 15.5, 142 10.5, 110 12.4" fill="none" stroke="url(#gcq-swash-gold)" stroke-width="1" stroke-linecap="round" opacity="0.7"/>
                        <path class="gcq-swash__star" d="M11 7 l-2 -5 l-2 5 l-5 2 l5 2 l2 5 l2 -5 l5 -2 z" fill="#fff7d6"/>
                    </svg>
                    <span class="gcq-twinkle gcq-twinkle--date" aria-hidden="true"></span>
                </div>`;

/** The enchanted floating clock with our unique Sun-Arc Minute Dial (seconds shown poetically
 *  by a living golden star gliding along 12 five-second ticks, driven by ui/headerClock.js). */
export const headerTimeHTML = (idAttr = '') => `
                    <div class="gcq-time-wrap relative shrink-0" style="--sec-s: 0; --sec-p: 0;">
                        <span class="gcq-time-halo" aria-hidden="true"></span>
                        <div ${idAttr} class="gcq-header-time text-xl font-bold leading-none text-white sm:text-3xl sm:leading-9 md:text-4xl md:leading-10" data-text=""></div>
                        <div class="gcq-sunarc" aria-hidden="true">
                            <svg class="gcq-sunarc__svg" viewBox="0 0 120 15" focusable="false">
                                <!-- Faint horizon track -->
                                <path class="gcq-sunarc__track" d="M8 4 Q60 15 112 4" fill="none" stroke="rgba(255,250,232,0.34)" stroke-width="1.35" stroke-linecap="round"/>
                                <!-- Glowing gold trail that fills from :00 to :59 -->
                                <path class="gcq-sunarc__fill" d="M8 4 Q60 15 112 4" pathLength="60" fill="none" stroke="url(#gcq-swash-gold)" stroke-width="2" stroke-linecap="round"/>
                                <!-- 12 pinpoint ticks every 5 seconds (:30 center is a tiny diamond) -->
                                <g class="gcq-sunarc__ticks" fill="rgba(255,251,235,0.62)">
                                    <circle cx="8" cy="4" r="1.15"/>
                                    <circle cx="16.7" cy="5.7" r="0.7"/>
                                    <circle cx="25.3" cy="7.1" r="0.7"/>
                                    <circle cx="34" cy="8.1" r="0.9"/>
                                    <circle cx="42.7" cy="8.9" r="0.7"/>
                                    <circle cx="51.3" cy="9.4" r="0.7"/>
                                    <path d="M60 7.2l1.8 2.3-1.8 2.3-1.8-2.3L60 7.2Z" fill="#fff3c4"/>
                                    <circle cx="68.7" cy="9.4" r="0.7"/>
                                    <circle cx="77.3" cy="8.9" r="0.7"/>
                                    <circle cx="86" cy="8.1" r="0.9"/>
                                    <circle cx="94.7" cy="7.1" r="0.7"/>
                                    <circle cx="103.3" cy="5.7" r="0.7"/>
                                    <circle cx="112" cy="4" r="1.15"/>
                                </g>
                                <!-- The golden star-seed: drawn around 0,0 inside the picture, so it stays on the curve at any width -->
                                <path class="gcq-sunarc__star" d="M0 -4.4 1 -1 4.4 0 1 1 0 4.4 -1 1 -4.4 0 -1 -1Z" fill="#fff8db"/>
                            </svg>
                            <!-- Chime burst at the right horn when the minute turns (:00) -->
                            <span class="gcq-sunarc__chime"></span>
                        </div>
                    </div>`;

export const headerHTML = `
    <header class="gcq-sky-header relative z-[1] flex w-full items-center justify-between gap-3 bg-transparent p-4 shadow-none overflow-visible">
            <div class="header-night-stars absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">${starsHtml()}</div>
            <div class="header-sky-clouds wx-clouds absolute inset-0 z-[1] overflow-hidden pointer-events-none" aria-hidden="true">${buildCloudsHtml(DEFAULT_SKY_SCENE, 'header')}</div>
            <div class="wx-stage wx-stage--header" aria-hidden="true"></div>
            <div class="sky-theater-sky absolute inset-0 z-[2] overflow-hidden pointer-events-none" aria-hidden="true"></div>
${headerMotesHTML}
${headerTrimHTML}

            <div class="z-10 min-w-0 flex flex-1 flex-col justify-between">
                <div class="gcq-title-wrap">
                    <h1 id="main-app-title" class="font-title text-2xl text-white sm:text-4xl"
                        data-text="The Great Class Quest">The Great Class Quest</h1>
${titleFlourishHTML}
                </div>
                <div id="header-quote-container"
                    class="gcq-header-pill gcq-quote hidden self-start md:inline-flex items-center rounded-full mt-2">
                    ${pillStarHTML('l')}
                    <span class="gcq-quote__track">
                        <p id="header-quote-text" class="gcq-quote__text">Loading wisdom...</p>
                        <i class="gcq-quote__inkspark" aria-hidden="true"></i>
                        <span class="gcq-quote__writer" aria-hidden="true">${HEADER_ICON_QUILL}</span>
                    </span>
                    ${pillStarHTML('r')}
                </div>
            </div>

            <div class="z-10 ml-auto flex shrink-0 flex-col justify-between items-end font-title date-time-hover-group relative">
${headerDateHTML('id="current-date"')}

                <div class="relative z-[4] mt-2 flex items-center gap-2 sm:gap-4">
                    <div
                        class="gcq-header-controls gcq-header-pill flex items-center gap-1 rounded-full p-1 overflow-visible">
                        <div id="gcq-update-ready-mount" data-gcq-update-mount class="gcq-update-mount hidden shrink-0" aria-live="polite"></div>
                        <div id="header-class-selector-wrap" class="relative z-20 flex items-center overflow-visible">
                            <button type="button" id="header-class-selector-btn"
                                class="gcq-hbtn hover:bg-white/40 text-white max-w-[9.5rem] sm:max-w-[13rem] h-7 sm:h-8 pl-2 pr-2 sm:pl-3 sm:pr-2 rounded-full bubbly-button transition-colors duration-300 flex items-center gap-1.5 border border-white/30 font-title leading-none"
                                title="Choose class" aria-expanded="false" aria-haspopup="dialog" aria-controls="header-class-selector-panel">
                                <span id="header-class-selector-logo" class="leading-none shrink-0" aria-hidden="true">${HEADER_ICON_GENERAL}</span>
                                <span id="header-class-selector-text" class="truncate text-left font-bold leading-none">Class…</span>
                                ${HEADER_ICON_CHEVRON}
                                <span id="header-class-follow-badge" class="gcq-cd-follow-badge hidden" aria-hidden="true">${HEADER_ICON_WATCH}</span>
                            </button>
                            <div id="header-class-selector-panel" class="csky hidden" role="dialog" aria-label="Choose a class" data-gtip-off></div>
                        </div>
                        <button id="app-info-btn"
                            class="gcq-hbtn hover:bg-white/40 text-white h-7 w-7 rounded-full bubbly-button transition-colors duration-300 flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="The Adventurer's Guide" aria-label="Open The Adventurer's Guide">
                            ${HEADER_ICON_BOOK}
                        </button>
                        <button id="quiet-dragon-btn" type="button"
                            class="gcq-hbtn hover:bg-white/40 text-white h-7 w-7 rounded-full bubbly-button transition-colors duration-300 flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="The Quiet Dragon (Q)" aria-label="Open The Quiet Dragon" aria-keyshortcuts="Q">
                            ${HEADER_ICON_DRAGON}
                        </button>
                        <button id="quest-remote-btn" type="button"
                            class="gcq-hbtn hidden hover:bg-white/40 text-white h-7 w-7 rounded-full bubbly-button transition-colors duration-300 flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="Quest Remote: your phone runs the projector" aria-label="Quest Remote" aria-pressed="false">
                            ${HEADER_ICON_WAND}
                        </button>
                        <button id="projector-mode-btn"
                            class="gcq-hbtn hover:bg-white/40 text-white h-7 w-7 rounded-full bubbly-button transition-colors duration-300 flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="Projector Mode" aria-label="Toggle Projector Mode">
                            ${HEADER_ICON_PROJECTOR}
                        </button>
                        <button id="header-settings-btn"
                            class="gcq-hbtn hover:bg-white/40 text-white h-7 w-7 rounded-full bubbly-button transition-colors duration-300 flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="Settings" aria-label="Settings">
                            ${HEADER_ICON_GEAR}
                        </button>
                        <button id="logout-btn"
                            class="gcq-hbtn gcq-hbtn--danger bg-red-500/80 hover:bg-red-500 text-white h-7 w-7 rounded-full bubbly-button flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="Logout" aria-label="Logout">
                            ${HEADER_ICON_EXIT}
                        </button>
                    </div>
${headerTimeHTML('id="current-time"')}
                </div>
            </div>
        </header>
`;
