// ui/cloudSignsView.mjs
// Pure: the gentle signs that rise from behind a dock cloud when something waits in its tab.
// No badge, no ribbon, no words on the cloud: one small thing stands there and lights it, and the
// cloud's own tip says what it is. Shown by ui/cloudSigns.js, styled in styles/cloud_signs.css.
// A new reminder = its place in cloudSignOrder.mjs, its picture and words here, its light in the
// stylesheet, and one setCloudSign call from whoever knows the facts (features/dockReminders.js).
import { draw, star, glint } from '../features/homeCharms.mjs';

const petal = (turn, fill) => `<path transform="rotate(${turn} 32 29)" d="M32 29C22 21 22 7 32 4C42 7 42 21 32 29Z" fill="${fill}"/>`;
const TURNS = [0, 60, 120, 180, 240, 300];

/** The Growth Festival's flower, open, on two leaves that vanish behind the cloud. */
const FLOWER = `<path d="M30 34H34V64H30Z" fill="{emerald}"/><path d="M32 60C18 60 9 53 7 43C20 42 31 48 32 60Z" fill="{emerald}"/><path d="M32 60C46 60 55 53 57 43C44 42 33 48 32 60Z" fill="{emerald}"/>`
    + TURNS.map((t) => petal(t + 30, '#c9588a')).join('')
    + TURNS.map((t) => petal(t, '{rose}')).join('')
    + `<circle cx="32" cy="29" r="8" fill="{gold*}"/>${glint(29, 26, 2.8, 1.6, -30, 0.8)}${glint(28, 11, 1.7, 4.4, 8, 0.5)}${glint(16, 20, 1.7, 4, -52, 0.42)}`;

/** A star that has just come down, its tail of light still behind it. */
const FALLEN_STAR = `<linearGradient id="tail" gradientUnits="userSpaceOnUse" x1="28" y1="40" x2="62" y2="2"><stop offset="0" stop-color="#ffc63a"/><stop offset=".6" stop-color="#ffb84f" stop-opacity=".8"/><stop offset="1" stop-color="#a98bff" stop-opacity=".1"/></linearGradient>`
    + `<path d="M12 33C24 20 42 9 63 1C54 20 46 36 37 52Z" fill="url(#tail)" opacity=".7"/><path d="M19 33C31 22 45 11 62 2C52 18 43 32 33 46Z" fill="url(#tail)"/>`
    + `<g transform="rotate(-14 25 42)">${star(25, 42, 19.5, '#fff1b3')}${star(25, 42, 18, '{gold}')}<path d="M25 24L29.300 35.900L25 42ZM42.100 36.400L31 44.900L25 42ZM35.600 56.600L25 49.500V42ZM14.400 56.600L18.500 44.900L25 42ZM7.900 36.400L20.700 35.900L25 42Z" fill="#a85f0a" opacity=".12"/>${glint(19, 36, 4, 2, -35, 0.85)}</g>`
    + `${star(50, 27, 2.6, '#fff3c4')}${star(41, 8, 2, '#ffe394')}`;

/** A day's treasure chest, its lid open and the gold's light coming out. */
const CHEST = `<path d="M10 24C10 2 54 2 54 24Z" fill="{wood}"/><path d="M15 24C16 9 48 9 49 24Z" fill="#4a2510"/><path d="M10 24C10 2 54 2 54 24H49.500C49 7.500 15 7.500 14.500 24Z" fill="{gold}"/>`
    + `<path d="M6 30C14 8 50 8 58 30Z" fill="{glow}" opacity=".6"/><circle cx="20" cy="28" r="6.500" fill="{gold*}"/><circle cx="44" cy="28" r="6.500" fill="{gold*}"/><circle cx="32" cy="23.500" r="8" fill="{gold*}"/>${star(32, 23.5, 3.8, '#fff6d0')}<path d="M36 33L40 25H47L50 32L43 39Z" fill="{ruby}"/><circle cx="27" cy="31" r="5.500" fill="{gold*}"/>`
    + `<path d="M8 32H56V56C56 59 54 61 51 61H13C10 61 8 59 8 56Z" fill="{wood}"/><path d="M8 32H56V38H8Z" fill="{gold}"/><path d="M15 38H21V61H15ZM43 38H49V61H43Z" fill="{gold}"/><circle cx="32" cy="41" r="6" fill="{gold*}"/>${glint(17, 25, 2.4, 1.3)}${glint(13, 34, 4, 1, 0, 0.6)}`;

/** Fortune's Wheel, small: eight fates in a gold rim with its pointer. */
const FATES = ['{amethyst}', '{honey}', '{teal}', '{rose}', '{sapphire}', '{gold}', '{emerald}', '{ruby}'];
const WHEEL = `<circle cx="32" cy="34" r="28" fill="{gold*}"/><circle cx="32" cy="34" r="23.500" fill="#5c2f0c" opacity=".5"/>`
    + FATES.map((fill, i) => `<path transform="rotate(${i * 45} 32 34)" d="M32 34L23.600 13.700A22 22 0 0 1 40.400 13.700Z" fill="${fill}"/>`).join('')
    + Array.from({ length: 8 }, (_, i) => `<circle transform="rotate(${i * 45 + 22.5} 32 34)" cx="32" cy="8.700" r="1.700" fill="#fff6d0"/>`).join('')
    + `<circle cx="32" cy="34" r="7" fill="{gold*}"/>${star(32, 34, 3.6, '#fff8dc')}<path d="M25 1H39L32 15Z" fill="{ruby}"/>${glint(19, 18, 6, 2, -46, 0.5)}`;

/** The quill that waits over a blank page. */
const QUILL = `<path d="M8 40L50 34L58 62H14Z" fill="{paper}"/><path d="M8 40L50 34L51 37.500L9 43.500Z" fill="#fff" opacity=".7"/>`
    + `<path d="M55 1C35 5 24 19 21 40L26 42C44 36 56 22 55 1Z" fill="{sapphire}"/><path d="M55 1C49 19 38 33 26 42C44 36 56 22 55 1Z" fill="#17396f" opacity=".34"/><path d="M52 6C40 17 29 32 22.500 49" fill="none" stroke="#e9f4ff" stroke-width="1.700" stroke-linecap="round"/><path d="M21 40L26 42L20.500 53Z" fill="{gold}"/>`
    + `<path d="M29 19L36 20M26 27L32 28" stroke="#d3ebff" stroke-width="1.300" stroke-linecap="round" opacity=".7"/>${glint(38, 11, 6, 1.8, -42, 0.5)}`;

/** A test paper, curled at the top, its seal still unbroken. */
const PAPER = `<path d="M13 10H49V64H13Z" fill="{paper}"/><path d="M45 10H49V64H45Z" fill="#caa566" opacity=".45"/><path d="M11 9C11 5 14 3 18 3H52C48 4 47 7 48 10C49 14 46 16 43 16H17C13 16 11 13 11 9Z" fill="#fffdf6"/><path d="M11 9C11 13 13 16 17 16H43C46 16 49 14 48 10C42 12.500 20 13 11 9Z" fill="#c9a263" opacity=".6"/>`
    + `<path d="M19 24H33M19 30H30M19 36H33M19 42H28" stroke="#b29a70" stroke-width="2" stroke-linecap="round"/><path d="M36 33L35 48L40.500 44L46 48L45 33Z" fill="{ruby}"/><circle cx="40.500" cy="29" r="7.500" fill="{ruby*}"/>${star(40.5, 29, 3.4, '#ffe2e2')}${glint(21, 6.500, 6, 1.3, 0, 0.9)}`;

/** The Festival Stall's awning with its lanterns. */
const STRIPES = [0, 1, 2, 3, 4, 5];
const AWNING = `<path d="M11 24H14.500V64H11ZM49.500 24H53V64H49.500Z" fill="{wood}"/><path d="M14 30H50V64H14Z" fill="#5b2c2f" opacity=".28"/>`
    + STRIPES.map((i) => { const a = 15 + i * 5.667; const b = 4 + i * 9.333; const fill = i % 2 ? '{paper}' : '{ruby}'; return `<path d="M${a.toFixed(1)} 8H${(a + 5.7).toFixed(1)}L${(b + 9.35).toFixed(1)} 27A4.670 5.500 0 0 1 ${b.toFixed(1)} 27Z" fill="${fill}"/>`; }).join('')
    + `<path d="M14 5.500H50L51 9.500H13Z" fill="{gold}"/><path d="M6 24.500H58L58.700 27H5.300Z" fill="#6b1030" opacity=".16"/><circle cx="23" cy="42" r="10" fill="{glow*}"/><circle cx="41" cy="45" r="11" fill="{glow*}"/><path d="M23 31V37M41 31V39" stroke="#8a5a1c" stroke-width="1.400"/><ellipse cx="23" cy="41" rx="4.500" ry="5" fill="{ember*}"/><ellipse cx="41" cy="44" rx="5" ry="5.500" fill="{ember*}"/>${star(32, 4, 4.4, '{gold}')}${glint(18, 13, 4, 1.3, -62, 0.5)}`;

/** A traveller's pennant on the far road. */
const PENNANT = `<path d="M14.500 6H18V64H14.500Z" fill="{wood}"/><circle cx="16.200" cy="5" r="3.800" fill="{gold*}"/><path d="M18 9C29 5 38 17 59 10L48 21L58 33C40 37 30 26 18 31Z" fill="{amethyst}"/><path d="M36 13.500C43 14.500 50 13 59 10L48 21L58 33C49 35 42 33.500 36 31C39 25 39 19 36 13.500Z" fill="#33206f" opacity=".2"/><path d="M18 9C21 8 24 8.200 27 9C29 15 29 22 27 28.700C24 28.700 21 29.500 18 31Z" fill="#fff" opacity=".2"/>${star(32, 20.5, 5.4, '{gold}')}`;

export const CLOUD_SIGNS = Object.freeze({
    /** The crown is the ceremony's own sculpted one; its address comes from ui/cloudSigns.js. */
    ceremony: { charm: 'crown', picture: null },
    festival: { charm: 'sprout', picture: () => draw(FLOWER) },
    starfall: { charm: 'star', picture: () => draw(FALLEN_STAR) },
    treasure: { picture: () => draw(CHEST) },
    wheel: { picture: () => draw(WHEEL) },
    page: { picture: () => draw(QUILL) },
    paper: { picture: () => draw(PAPER) },
    stall: { picture: () => draw(AWNING) },
    race: { picture: () => draw(PENNANT) }
});

/** What stands in the tip's seal: a charm's name, or the sign's own picture. */
export const signCharm = (kind) => CLOUD_SIGNS[kind].charm || CLOUD_SIGNS[kind].picture();

const both = (names = []) => (names.length < 3 ? names.join(' and ') : 'your classes');

/** What the cloud's tip says: "Name: what waits, and where to press". */
export const signWords = {
    ceremony: ({ monthName = '' } = {}) => `Ceremony of the Month: ${monthName ? `${monthName}'s ceremony` : 'The ceremony'} is ready. Open Home to begin whenever the class is.`,
    festival: ({ monthName = '' } = {}) => `Growth Festival: ${monthName ? `${monthName}'s flowers are` : 'The flowers are'} ready to bloom. Open Home to begin whenever the class is.`,
    starfall: ({ classNames = [] } = {}) => `Starfall: Stars are waiting for ${classNames.length ? classNames.join(' and ') : 'this lesson'}. Open the Scholar's Scroll to call them down.`,
    treasure: ({ name = '' } = {}) => `Day Treasure: ${name ? name.replace(/^the /i, 'The ') : 'A treasure'} waits for the class today. Open Home and press today's special day.`,
    wheel: () => "Fortune's Wheel: This is the week's last lesson and the wheel is awake. Open the Guild Hall to spin it.",
    page: ({ classNames = [] } = {}) => `Today's page: ${classNames.length ? `${both(classNames)} crowned a hero` : 'A hero was crowned'} and the page is still blank. Open the Adventure Log to write it.`,
    paper: ({ title = '', classNames = [] } = {}) => `Marks to write: ${title ? `"${title}"` : 'A test'} has no marks yet${classNames.length ? ` for ${both(classNames)}` : ''}. Open the Scholar's Scroll when you have them.`,
    stall: ({ festivalName = '' } = {}) => `Festival Stall: ${festivalName ? `The ${festivalName.replace(/^the /i, '')} stall` : 'The stall'} packs up before the next lesson. Open the Mystic Market for a last look.`,
    /** Never who moved, nor how far: the map tells that itself. */
    race: ({ className = '', first = false } = {}) => first ? "Team Quest: This month's race is on the road. Open the map to watch it from the start." : `Team Quest: The other classes have travelled on since ${className || 'this class'} last watched. Open the map to see the race.`
};

/** The sign's markup. `src` is the picture's address (the browser half knows the built one). */
export const cloudSignHtml = (kind, src) => `<span class="cloud-sign cloud-sign--${kind}" aria-hidden="true"><span class="cloud-sign__light"></span><span class="cloud-sign__rise"><img src="${src}" alt="" draggable="false" decoding="async"><i></i><i></i></span></span>`;
