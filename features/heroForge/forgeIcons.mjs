// features/heroForge/forgeIcons.mjs: the Hero Maker's own drawings, one for every shelf and tab, four voices and
// sixteen great moments. Shaped by light like Home's charms (features/homeCharms.mjs), never by outlines. Pure.
import { draw, glint, shade, star } from '../homeCharms.mjs';

const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const o = (x, y, r, fill, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`;
const line = (d, colour, w = 3, op = 1) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
const twice = (body) => `${body}<g transform="matrix(-1 0 0 1 64 0)">${body}</g>`;
const at = (x, y, s, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${body}</g>`;
const heart = (x, y, s, fill) => at(x, y, s, p('M0 9C-13 0 -10 -10 -4.500 -9C-1.500 -8.500 0 -5.500 0 -4.500C0 -5.500 1.500 -8.500 4.500 -9C10 -10 13 0 0 9Z', fill));
const eye = (x, iris, r = 11) => `${o(x, 33, r + 3, '{paper}', r + 5)}${o(x, 34, r - 1, iris, r + 1)}${o(x, 35, r * 0.5, '#241a4a', r * 0.56)}${o(x - r * 0.32, 30, r * 0.32, '#fff')}${o(x + r * 0.35, 39, r * 0.17, '#fff')}`;
const head = (fill = '{honey*}') => `${shade(32, 59, 19)}${o(32, 33, 25, fill, 24)}${glint(21, 18, 7, 3.500)}`;
const smile = line('M22 40C26 47 38 47 42 40', '#7a3b16', 3.200);
const dots = `${o(23, 32, 3, '#4a2412', 4)}${o(41, 32, 3, '#4a2412', 4)}`;
const locks = 'M8 34C5 14 18 4 33 5C50 4 60 16 56 36C52 30 51 25 48 21C42 26 30 27 20 21C15 25 12 29 8 34Z';
const drop = (x, y, s, fill, turn = 0) => at(x, y, s, p('M0 -12C5 -4 8 0 8 5C8 10 4 13 0 13C-4 13 -8 10 -8 5C-8 0 -5 -4 0 -12Z', fill), turn);
const flame = (x, y, s) => at(x, y, s, `${p('M0 -26C4 -14 18 -9 17 7C16 19 8 24 0 24C-9 24 -17 18 -17 6C-17 -2 -12 -6 -10 -13C-7 -10 -5 -8 -4 -6C-4 -14 -2 -20 0 -26Z', '{ember}')}${p('M1 -7C4 0 9 3 8 11C7 17 4 20 0 20C-5 20 -8 16 -8 11C-8 5 -2 2 1 -7Z', '#fff3bf')}`);
const leaf = (x, y, s, turn, fill = '{emerald}') => at(x, y, s, `${p('M0 -16C11 -9 11 7 0 16C-11 7 -11 -9 0 -16Z', fill)}${line('M0 -11V12', '#fff', 1.300, 0.55)}`, turn);
const petals = (x, y, s, fill, n = 5) => at(x, y, s, `${Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="-9" rx="6.500" ry="9" fill="${fill}" transform="rotate(${(360 / n) * i})"/>`).join('')}${o(0, 0, 5.500, '{gold*}')}`);
const wing = p('M31 40C22 42 6 38 4 22C3 14 8 10 14 13C24 17 30 28 31 40Z', '{amethyst}') + p('M31 39C26 45 14 52 11 45C8 38 20 36 31 39Z', '{rose}') + o(13, 22, 3.500, '#fff');
const note = (x, y, s, fill) => at(x, y, s, `${p('M-3 10V-14L14 -18V5H10.500V-9L0.500 -6.500V10Z', fill)}${o(-6, 11, 6.500, fill, 5)}${o(7.500, 6, 6.500, fill, 5)}`);
const bolt = (x, y, s, fill = '{gold}') => at(x, y, s, p('M4 -24L-14 4H-2L-6 24L15 -6H3L11 -24Z', fill));
const snow = (x, y, s) => at(x, y, s, `<g stroke="#5aa9e6" stroke-width="5" stroke-linecap="round">${[0, 60, 120].map((t) => `<path d="M0 -22V22M-7 -18L0 -11L7 -18M-7 18L0 11L7 18" fill="none" transform="rotate(${t})"/>`).join('')}</g><g stroke="#fff" stroke-width="2" stroke-linecap="round">${[0, 60, 120].map((t) => `<path d="M0 -22V22M-7 -18L0 -11L7 -18M-7 18L0 11L7 18" fill="none" transform="rotate(${t})"/>`).join('')}</g>`);
const bow = (r, colours, w) => colours.map((c, i) => `<path d="M${32 - r + i * w} 46A${r - i * w} ${r - i * w} 0 0 1 ${32 + r - i * w} 46" fill="none" stroke="${c}" stroke-width="${w + 0.4}"/>`).join('');

const ART = {
    // The shelves
    ready: `${shade(32, 60, 18)}${p('M14 60C13 44 20 37 32 37C44 37 51 44 50 60Z', '{sapphire}')}${p('M19 41C27 47 37 47 45 41L49 50C38 56 26 56 15 50Z', '{ruby}')}${o(32, 24, 17, '{honey*}', 16)}${o(26, 25, 2.300, '#4a2412', 3)}${o(38, 25, 2.300, '#4a2412', 3)}${line('M27 31C30 34 34 34 37 31', '#7a3b16', 2.400)}${p('M14 21C13 8 22 3 32 3C43 3 51 9 50 21C42 17 25 18 14 21Z', '{wood}')}${star(32, 47, 6.500, '{gold}')}${glint(24, 9, 5, 2)}`,
    kind: `${shade(32, 59, 21)}${twice(o(13, 26, 8, '{honey*}', 9.500) + o(24.500, 14, 7.500, '{honey*}', 9.500))}${p('M32 27C45 27 53 40 50 49C47 58 38 53 32 53C26 53 17 58 14 49C11 40 19 27 32 27Z', '{honey*}')}${glint(25, 35, 6, 3)}`,
    gear: `${shade(32, 59, 24)}${p('M8 30C8 15 16 9 32 9S56 15 56 30Z', '{wood}')}${p('M8 30H56V52C56 56 54 58 50 58H14C10 58 8 56 8 52Z', '{wood}')}${p('M8 27H56V34H8Z', '{gold}')}${p('M14 12L20 10V58H14ZM44 10L50 12V58H44Z', '{gold}')}<rect x="25.500" y="25" width="13" height="15" rx="4" fill="{gold*}"/>${o(32, 31.500, 2.500, '#6b3f1f')}${p('M31 32H33L34 37H30Z', '#6b3f1f')}${glint(26, 14, 7, 2, -8)}`,
    // Body
    trait: `${shade(32, 60, 17)}${twice(p('M12 42C4 24 8 6 15 4C22 6 30 17 31 32Z', '{ember}') + p('M15 33C11 21 13 13 16 12C20 15 24 21 25 29Z', '{rose}'))}${p('M10 40C14 28 50 28 54 40C54 52 44 59 32 59S10 52 10 40Z', '{ember}')}${glint(23, 38, 6, 2.500)}`,
    mane: `${shade(32, 60, 18)}${Array.from({ length: 12 }, (_, i) => `<ellipse cx="32" cy="10" rx="7" ry="10" fill="{ember}" transform="rotate(${i * 30} 32 33)"/>`).join('')}${o(32, 34, 17, '{honey*}')}${o(26, 33, 2.200, '#4a2412', 3)}${o(38, 33, 2.200, '#4a2412', 3)}${p('M29 38H35L32 42Z', '#7a3b16')}`,
    tail: `${shade(28, 60, 16)}${p('M20 60C6 54 3 40 12 29C21 19 27 14 24 3C45 7 60 24 55 42C51 56 34 64 20 60Z', '{ember}')}${p('M24 3C45 7 58 21 56 37C50 32 46 34 43 29C38 32 32 27 30 22C25 24 24 18 25 13C25.500 10 25 7 24 3Z', '{paper}')}${line('M14 48C13 40 19 34 25 29', '#fff1c0', 3, 0.6)}`,
    mark: `${shade(32, 59, 19)}${o(32, 33, 25, '{paper}', 24)}${p('M18 17C24 13 29 18 27 24S15 29 14 24S15 19 18 17Z', '{wood}')}${p('M42 26C48 24 53 29 51 35S40 40 38 35S38 28 42 26Z', '{wood}')}${p('M25 40C31 38 35 42 33 47S23 51 21 47S21 42 25 40Z', '{wood}')}${o(37, 15, 3.500, '{wood}')}${glint(20, 13, 6, 2.500, -34)}`,
    // Hair
    hair: `${head()}${dots}${smile}${p(locks, '{wood}')}${line('M20 14C26 9 35 8 42 11', '#ffe0b0', 3, 0.6)}`,
    hairMix: `${head()}${dots}${smile}${p(locks, '{amethyst}')}${p('M33 5C50 4 60 16 56 36C52 30 51 25 48 21C44 24 39 25 33 25Z', '{rose}')}${line('M20 14C24 11 28 9 32 9', '#fff', 3, 0.5)}`,
    beard: `${head()}${dots}${p('M8 32C10 40 20 37 32 37S54 40 56 32C59 50 46 62 32 62S5 50 8 32Z', '{wood}')}${p('M18 40C22 34 29 35 32 39C35 35 42 34 46 40C42 45 36 45 32 42C28 45 22 45 18 40Z', '#d99a5e')}${line('M28 47C30 49 34 49 36 47', '#5a2a12', 2.600)}`,
    // Eyes
    eyes: `${eye(17, '{sapphire*}')}${eye(47, '{sapphire*}')}${line('M4 20C9 13 24 12 30 19M34 19C40 12 55 13 60 20', '#4a3a86', 4)}`,
    led: `${shade(32, 57, 24)}<rect x="4" y="12" width="56" height="42" rx="16" fill="{silver}"/><rect x="9.500" y="18" width="45" height="29" rx="11" fill="{ink}"/>${o(22, 32, 7, '#a8fbff')}${o(42, 32, 7, '#a8fbff')}${o(22, 32, 3.500, '#fff')}${o(42, 32, 3.500, '#fff')}${glint(17, 15.500, 7, 1.600, -8)}`,
    iris: `${o(32, 32, 27, '{paper}')}${o(32, 32, 20, '{amethyst*}')}${star(32, 33, 12, '{gold}')}${o(23, 22, 5.500, '#fff')}${o(43, 43, 2.500, '#fff')}`,
    lash: `${line('M8 25L3 17M17 18L14 8M28 14.500V4M40 15.500L44 6M51 21L58 13', '#3a2a6e', 4)}${p('M4 38C12 18 48 14 60 34C52 54 14 56 4 38Z', '{paper}')}${o(32, 36, 14, '{emerald*}', 15)}${o(32, 37, 6.500, '#241a4a', 7.500)}${o(27, 30, 4.500, '#fff')}${line('M4 37C12 17 48 13 60 33', '#3a2a6e', 5)}`,
    // Face
    mood: `${head('{gold*}')}${line('M15 27C18 22 24 22 27 27M37 27C40 22 46 22 49 27', '#6b3410', 3.400)}${p('M17 35H47C47 47 41 52 32 52S17 47 17 35Z', '#8a2f3a')}${p('M20 35H44V38C44 40 20 40 20 38Z', '#fff')}${p('M23 48C26 43 38 43 41 48C38 52 26 52 23 48Z', '{rose}')}${o(11, 36, 4, '#ff9aa8', 3)}${o(53, 36, 4, '#ff9aa8', 3)}`,
    mouth: `${shade(32, 55, 21)}${p('M4 24C16 14 25 17 32 21C39 17 48 14 60 24C57 43 46 52 32 52S7 43 4 24Z', '{ruby}')}${p('M12 27C20 25 26 26 32 28C38 26 44 25 52 27C48 39 42 43 32 43S16 39 12 27Z', '#7a1c36')}${p('M14 27C20 25 26 26 32 28C38 26 44 25 50 27C49 31 47 33 45 34H19C17 33 15 31 14 27Z', '#fff')}${glint(19, 21, 6, 2, -14)}`,
    brow: `${o(18, 43, 9, '{paper}', 11)}${o(46, 43, 9, '{paper}', 11)}${o(18, 44, 5.500, '#3b2a66', 7)}${o(46, 44, 5.500, '#3b2a66', 7)}${o(16, 41, 2, '#fff')}${o(44, 41, 2, '#fff')}${p('M4 24C10 12 21 11 30 20C31 23 29 26 26 24C19 19 13 20 8 27C5 29 3 27 4 24Z', '{wood}')}${p('M60 15C53 5 42 7 34 17C33 20 36 22 38 20C44 14 50 14 56 19C59 20 61 18 60 15Z', '{wood}')}`,
    cheek: `${head()}${line('M17 27C19 24 23 24 25 27M39 27C41 24 45 24 47 27', '#5a2a12', 3)}${line('M27 42C30 45 34 45 37 42', '#7a3b16', 3)}${heart(15, 38, 0.85, '{ruby}')}${heart(49, 38, 0.85, '{ruby}')}`,
    face: `${shade(32, 50, 25)}${line('M24 27C28 22 36 22 40 27', '#c27d18', 4.500)}${o(17, 32, 14, '{gold*}')}${o(47, 32, 14, '{gold*}')}${o(17, 32, 10, '{sapphire}')}${o(47, 32, 10, '{sapphire}')}${glint(13, 27, 4.500, 2)}${glint(43, 27, 4.500, 2)}`,
    // Clothes
    dress: `${shade(32, 60, 18)}${p('M32 3C41 8 50 9 57 9C58 34 51 51 32 61C13 51 6 34 7 9C14 9 23 8 32 3Z', '{gold}')}${p('M32 9C39 13 46 14 51 14C51 34 46 47 32 55C18 47 13 34 13 14C18 14 25 13 32 9Z', '{sapphire}')}${p('M32 9C39 13 46 14 51 14C51 34 46 47 32 55Z', '#143a82', 'opacity=".3"')}${star(32, 31, 13, '{gold}')}${glint(20, 20, 4, 2)}`,
    outfit: `${shade(32, 59, 18)}${p('M21 7L6 18L12 32L18 28V54C18 57 20 58 22 58H42C44 58 46 57 46 54V28L52 32L58 18L43 7C40 14 24 14 21 7Z', '{ruby}')}${p('M18 41H46V47H18Z', '{gold}')}${p('M21 7C24 14 40 14 43 7L47 10C42 20 22 20 17 10Z', '{gold}')}${star(32, 31, 6.500, '{gold}')}${glint(23, 24, 2, 6, 6, 0.5)}`,
    fin: `${shade(32, 59, 15)}${p('M27 60C23 46 24 34 32 24C40 34 41 46 37 60Z', '{teal}')}${twice(p('M33 31C27 16 15 6 3 9C5 24 16 34 32 35Z', '{teal}') + line('M27 28C22 21 16 16 10 14M25 31C20 27 15 24 10 22', '#eafffb', 1.800, 0.7))}${line('M27 45C29 48 31 48 32 45C33 48 35 48 37 45M27 52C29 55 31 55 32 52C33 55 35 55 37 52', '#eafffb', 1.600, 0.7)}`,
    pattern: `${shade(32, 59, 21)}<rect x="8" y="8" width="48" height="48" rx="11" fill="{amethyst}"/>${star(21, 21, 7, '{gold}')}${star(44, 26, 5, '#fff')}${star(23, 43, 5, '#fff')}${star(43, 45, 7, '{gold}')}${glint(19, 11, 8, 1.600, -4, 0.55)}`,
    // Gear
    hat: `${shade(32, 57, 26)}${o(32, 49, 28, '{amethyst}', 8)}${p('M14 47C22 38 24 22 38 5C44 3 50 9 51 14C46 12 43 13 42 16C44 28 45 38 50 47C40 53 24 53 14 47Z', '{amethyst}')}${p('M17 41C26 47 38 47 47 40L50 47C40 53 24 53 14 47Z', '{gold}')}${star(34, 27, 6.500, '{gold}')}${glint(29, 21, 2.500, 7, 26, 0.5)}`,
    prop: `<g transform="rotate(40 32 32)">${p('M32 0L38 8V40H26V8Z', '{silver}')}${p('M32 0L38 8V40H32Z', '#6d7d96', 'opacity=".35"')}<rect x="17" y="38" width="30" height="7" rx="3.500" fill="{gold}"/><rect x="28.500" y="44" width="7" height="13" rx="3" fill="{ruby}"/>${o(32, 59, 5, '{gold*}')}</g>`,
    back: `${shade(32, 60, 22)}${p('M20 10C28 15 36 15 44 10C54 24 59 40 60 55C54 60 48 53 42 57C36 60 28 60 22 57C16 53 10 60 4 55C5 40 10 24 20 10Z', '{ruby}')}${p('M24 14C21 28 19 42 20 55M40 14C43 28 45 42 44 55', 'none', 'stroke="#5e0f2c" stroke-width="2.500" stroke-linecap="round" opacity=".4"')}${p('M18 8C26 14 38 14 46 8L48 15C38 21 26 21 16 15Z', '{gold}')}${o(32, 17, 5.500, '{sapphire*}')}`,
    wings: `${shade(32, 57, 15)}${twice(wing)}`,
    hanger: `${p('M32 4C26 4 25 11 30 14L32 16V22', 'none', 'stroke="#d9992b" stroke-width="4" stroke-linecap="round"')}${p('M32 20L60 42C63 46 61 50 56 50H8C3 50 1 46 4 42Z', '{wood}')}${p('M32 28L50 42H14Z', '#fff4d6')}`,
    // Honours
    guild: `${shade(32, 60, 24)}${p('M22 8C27 13 37 13 42 8C54 14 60 36 60 54C52 61 42 55 32 60C22 55 12 61 4 54C4 36 10 14 22 8Z', '{ruby}')}${line('M32 13V57M22 11C17 24 15 42 16 56M42 11C47 24 49 42 48 56', '#ffd79a', 2.200, 0.75)}${p('M20 9C26 17 38 17 44 9L47 13C40 24 24 24 17 13Z', '{gold}')}${o(32, 20, 7, '{gold*}')}${o(32, 20, 3.800, '{ruby*}')}`,
    charm: `${line('M10 6C10 30 22 38 32 39C42 38 54 30 54 6', '#d9992b', 4.500)}${line('M10 6C10 29 22 37 32 38', '#fff1b8', 1.500, 0.8)}${o(32, 47, 14, '{gold*}')}${heart(32, 48, 0.95, '{ruby*}')}${glint(26, 39, 4, 1.800)}`,
    relic: `${o(32, 32, 31, '{glow*}')}${shade(32, 60, 14)}${p('M18 58H46L42 52H22Z', '{gold}')}${p('M28 42H36V54H28Z', '{gold}')}${p('M13 7H51C51 32 43 45 32 45S13 32 13 7Z', '{gold}')}${line('M13 12C4 11 4 27 17 30M51 12C60 11 60 27 47 30', '#d9992b', 4)}${o(32, 7.500, 19, '#fff1b8', 3.500)}${p('M32 15L39 23L32 34L25 23Z', '{ruby*}')}`,
    // Treasures from the Market
    treasures: `${shade(32, 60, 20)}${p('M8 30H56V54C56 57 54 58 51 58H13C10 58 8 57 8 54Z', '{wood}')}${p('M8 30C8 15 18 9 32 9S56 15 56 30Z', '{ruby}')}${line('M8 31H56', '#ffc93f', 5)}${line('M17 14V57M47 14V57', '#ffc93f', 4)}${o(32, 36, 7.500, '{gold*}')}${star(32, 36, 4.200, '#fff6d8')}`,
    globe: `${shade(32, 60, 18)}${o(32, 27, 22, '{sapphire*}')}${star(32, 29, 11, '{gold}')}${p('M15 48H49L53 58H11Z', '{wood}')}${line('M15 48H49', '#ffc93f', 4)}${glint(22, 15, 7, 2.800)}`,
    locket: `${line('M10 5C11 24 22 26 32 28C42 26 53 24 54 5', '#d9992b', 4.500)}${o(32, 43, 17, '{gold*}')}${o(32, 43, 12, '#fff1d6')}${star(32, 43, 8, '{ruby}')}${glint(25, 35, 4, 1.800)}`,
    shield: `${shade(32, 60, 18)}${o(32, 32, 27, '{gold*}')}${o(32, 32, 23, '{sapphire*}')}${o(32, 32, 15.500, '{gold*}')}${o(32, 32, 12.500, '#efe6ff')}${star(32, 32, 8.500, '{ruby}')}${glint(19, 17, 6, 2.200)}`,
    // Magic
    magic: `${star(25, 34, 19, '{gold}')}${star(49, 15, 9, '{gold}')}${star(51, 47, 7, '{gold}')}${glint(19, 27, 4, 2)}${o(9, 11, 2.500, '#ffd257')}${o(35, 6, 1.800, '#ffd257')}`,
    aura: `${o(32, 32, 32, '{glow*}')}${Array.from({ length: 12 }, (_, i) => `<path d="M29.500 4H34.500L33.500 16H30.500Z" fill="{gold}" transform="rotate(${i * 30} 32 32)"/>`).join('')}${o(32, 32, 14, '{gold*}')}${glint(26, 25, 4, 2)}`,
    power: `${Array.from({ length: 10 }, (_, i) => `<path d="M32 ${i % 2 ? 9 : 1}L38 27H26Z" fill="${i % 2 ? '{rose}' : '{ember}'}" transform="rotate(${i * 36} 32 32)"/>`).join('')}${o(32, 32, 15, '{ember}')}${star(32, 32, 10, '#fff')}`,
    scene: `${o(32, 32, 28, '{sapphire*}')}${p('M5 40C14 27 22 28 28 36C34 25 46 24 59 38C55 51 45 60 32 60S9 52 5 40Z', '{emerald}')}${p('M9 48C22 41 42 42 55 47C50 55 42 60 32 60S14 56 9 48Z', '#2a9a63')}${o(45, 18, 6, '{gold*}')}${p('M12 23C12 18 19 17 21 20C25 18 29 21 27 24H13C12 24 12 24 12 23Z', '#fff')}${glint(17, 12, 6, 2.500, -36, 0.5)}`,
    voice: `${shade(32, 58, 18)}${p('M32 6C49 6 60 15 60 28S49 50 32 50C29 50 26 49.700 23 49L10 58L13 44C7 40 4 34 4 28C4 15 15 6 32 6Z', '{teal}')}${note(31, 29, 0.85, '#fff')}${glint(18, 15, 7, 2.500)}`,
    looks: `${shade(32, 60, 20)}${p('M32 4C26 4 26 12 32 13V18', 'none', 'stroke="#d9992b" stroke-width="3.500" stroke-linecap="round"')}${p('M32 17L60 33V37H4V33Z', '{gold}')}${p('M12 37H52L47 60H17Z', '{rose}')}${p('M27 37H37L40 60H24Z', '{paper}')}`,
    // Voices
    sunny: `${o(32, 32, 32, '{glow*}')}${Array.from({ length: 10 }, (_, i) => `<ellipse cx="32" cy="8" rx="4" ry="8" fill="{ember}" transform="rotate(${i * 36} 32 32)"/>`).join('')}${o(32, 32, 17, '{gold*}')}${o(26, 30, 2, '#6b3410', 3)}${o(38, 30, 2, '#6b3410', 3)}${line('M25 37C28 42 36 42 39 37', '#6b3410', 3)}`,
    indigo: `${o(32, 32, 28, '{ink*}')}${p('M40 12C26 14 20 28 26 40C31 49 42 51 50 45C40 60 14 54 11 34C10 20 24 8 40 12Z', '{gold}')}${star(43, 27, 6, '#fff')}${o(50, 38, 1.800, '#fff')}${o(35, 21, 1.500, '#fff')}`,
    flint: `${shade(32, 59, 22)}${p('M10 52L4 34L18 12L38 6L56 22L60 42L46 57Z', '{mist}')}${p('M18 12L38 6L34 26L20 32L4 34Z', '#fff', 'opacity=".42"')}${p('M34 26L56 22L60 42L42 44Z', '#5a4c96', 'opacity=".3"')}${flame(34, 35, 0.62)}`,
    reed: `${shade(32, 60, 16)}${line('M22 60C23 42 22 28 18 12M40 60C40 44 42 32 47 18', '#2f8f57', 4)}<rect x="11" y="4" width="11" height="24" rx="5.500" fill="{wood}" transform="rotate(-8 16 16)"/><rect x="42" y="10" width="11" height="22" rx="5.500" fill="{wood}" transform="rotate(12 47 21)"/>${leaf(31, 44, 1, 12)}${leaf(14, 48, 0.7, -34)}`,
    // Great moments
    'p-starburst': `${star(32, 33, 23, '{gold}')}${star(32, 33, 11, '#fff')}`, 'p-fire': flame(32, 33, 1.120), 'p-rainbow': `${bow(29, ['#ff7a8a', '#ffc04a', '#ffe98a', '#6fd99a', '#69b8ff', '#a98bff'], 3.600)}${o(10, 48, 9, '#fff', 7)}${o(54, 48, 9, '#fff', 7)}`,
    'p-vanish': `<g opacity=".45">${o(32, 24, 14, '#fff')}${p('M12 58C12 44 20 38 32 38S52 44 52 58Z', '#fff')}</g>${star(14, 15, 7, '{gold}')}${star(51, 14, 5, '{gold}')}${star(48, 44, 8, '{gold}')}`, 'p-sparks': `${bolt(20, 26, 0.7)}${bolt(44, 38, 0.85, '{sapphire}')}${star(47, 12, 6, '#fff')}${star(15, 52, 5, '#fff')}`,
    'p-phoenix': `${[0, 60, 120, 180, 240, 300].map((t) => `<g transform="rotate(${t} 32 32)">${flame(32, 11, 0.42)}</g>`).join('')}${o(32, 32, 8, '{gold*}')}`, 'p-blizzard': snow(32, 32, 1.150), 'p-splash': `${drop(32, 30, 1.500, '{sapphire}')}${drop(10, 40, 0.75, '{sapphire}', -30)}${drop(54, 40, 0.75, '{sapphire}', 30)}${glint(27, 34, 2.500, 6, 12)}`,
    'p-roar': `${p('M6 20C14 10 24 18 24 32S14 54 6 44Z', '{ember}')}${line('M32 20C38 27 38 37 32 44M41 13C51 24 51 40 41 51M50 7C64 22 64 42 50 57', '#ffe08a', 4.500)}`, 'p-hearts': `${heart(32, 36, 2.100, '{ruby*}')}${heart(12, 14, 0.8, '{rose}')}${heart(53, 13, 0.95, '{rose}')}`, 'p-bloom': `${petals(27, 36, 1.300, '{rose}')}${petals(51, 15, 0.65, '{amethyst}')}${petals(52, 51, 0.5, '#fff')}`,
    'p-leafwhirl': `${leaf(32, 14, 0.9, 40)}${leaf(49, 34, 0.9, 130, '{ember}')}${leaf(30, 50, 0.9, 220)}${leaf(14, 30, 0.9, 310, '{ember}')}`, 'p-song': `${note(26, 33, 1.300, '{amethyst}')}${note(52, 16, 0.6, '{rose}')}`, 'p-thunder': `${p('M10 34C2 32 3 19 13 19C15 8 31 6 36 14C46 10 57 18 52 27C60 31 56 38 50 38H14C12 38 11 36 10 34Z', '{mist}')}${bolt(32, 42, 0.85)}`,
    'p-butterflies': `<g transform="translate(-3 9) scale(.85)">${twice(wing)}</g><g transform="translate(36 1) scale(.42)">${twice(wing)}</g>`, 'p-confetti': `${p('M8 58L20 24L42 46Z', '{amethyst}')}${line('M14 42L26 54M18 31L36 48', '#ffd257', 3.500)}${star(46, 14, 7, '{gold}')}${o(30, 12, 3.500, '#ff7a9a')}${o(54, 32, 3.500, '#5ac8ff')}${o(43, 28, 2.500, '#6fd99a')}${line('M26 24C24 18 30 16 28 10M44 42C50 40 52 46 58 43', '#ff9ad0', 3)}`
};
const made = {};
/** The address of a drawing; '' when there is none. */
export const forgeIcon = (name) => (ART[name] ? (made[name] ||= draw(ART[name])) : '');
export const FORGE_ICON_NAMES = Object.keys(ART);
