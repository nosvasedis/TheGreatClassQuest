// ui/modals/satchelArt.mjs — the Satchel's own drawings: the open bag, the three charm-set gems
// and the small icons on its pockets. Same light as Home's charms (features/homeCharms.mjs):
// gradients, a bright upper-left edge and a soft shade, never outlines. Pure: no state, no DOM.
import { charmSrc, draw, glint, shade, star } from '../../features/homeCharms.mjs';

const BODIES = {
    relic: `${shade(32, 60, 16)}<path d="M26 6H38V20C49 24 54 32 54 41C54 52 45 59 32 59S10 52 10 41C10 32 15 24 26 20Z" fill="#e9f4ff" opacity=".95"/><path d="M14 36C22 31 28 41 36 37C42 34 47 34 50.500 36C52 49 44 56 32 56S12 49 14 36Z" fill="{amethyst}"/><path d="M14 36C22 31 28 41 36 37C42 34 47 34 50.500 36C46 41 40 40 35 42C28 45 20 42 14 36Z" fill="#f3e8ff" opacity=".55"/>${star(33, 47, 5.5, '{gold}')}<circle cx="23" cy="48" r="2" fill="#fff" opacity=".7"/><circle cx="43" cy="45" r="1.6" fill="#fff" opacity=".7"/><rect x="24" y="3" width="16" height="8" rx="3.500" fill="{gold}"/>${glint(18, 32, 2.600, 6, 34, 0.850)}`,
    seal: `${shade(32, 59, 18)}<path d="M32 5C37 5 38 9 43 9S52 12 53 17S59 25 58 31S59 41 54 45S48 55 42 55S36 60 31 58S20 58 16 54S7 47 7 41S3 30 7 25S10 14 16 12S26 5 32 5Z" fill="{ruby*}"/><circle cx="32" cy="32" r="17.500" fill="#7d1533" opacity=".34"/><circle cx="32" cy="33" r="16.500" fill="{ruby*}"/>${star(32, 33, 10.5, '#ffdbe0', 'opacity=".9"')}${glint(20, 16, 6, 2.600, -36, 0.600)}`,
    bolt: `<circle cx="32" cy="32" r="27" fill="{ember*}"/><path d="M36 11L18 36H30L27 53L46 27H34Z" fill="{paper}"/>`,
    cross: `<path d="M18 13L32 27L46 13L51 18L37 32L51 46L46 51L32 37L18 51L13 46L27 32L13 18Z" fill="{wood}"/>`,
    common: `<path d="M20 8H44L56 20V44L44 56H20L8 44V20Z" fill="{emerald}"/><path d="M20 8H44L39 19H25ZM8 20L20 8L25 19L19 25Z" fill="#fff" opacity=".42"/><path d="M56 20V44L45 39V25ZM44 56H20L25 45H39ZM56 44L44 56L39 45L45 39Z" fill="#0b4a2a" opacity=".26"/><path d="M25 19H39L45 25V39L39 45H25L19 39V25Z" fill="{emerald*}"/>${glint(27, 25, 5.500, 2.300, -38, 0.850)}`,
    rare: `<path d="M16 9H48L60 25L32 58L4 25Z" fill="{sapphire}"/><path d="M16 9L22 25H4ZM16 9H32L22 25Z" fill="#fff" opacity=".45"/><path d="M48 9L42 25H60ZM42 25H60L32 58Z" fill="#0d2d66" opacity=".28"/><path d="M22 25H42L32 58Z" fill="#cfe6ff" opacity=".34"/><path d="M32 9L42 25H22Z" fill="#fff" opacity=".22"/>${glint(20, 16, 5, 2, -8, 0.850)}`,
    legendary: `${star(32, 34, 28, '{gold}')}<path d="M32 6L39.500 24.500L32 34ZM58.500 25.500L45.500 38.500L32 34ZM48.500 56.500L32 47.500V34ZM15.500 56.500L18.500 38.500L32 34ZM5.500 25.500L24.500 24.500L32 34Z" fill="#a85f0a" opacity=".22"/><circle cx="32" cy="34" r="8.500" fill="{ruby*}"/>${glint(29, 30.500, 3, 1.600, -30, 0.900)}${glint(26, 20, 5, 2, -62, 0.700)}`
};

const drawn = new Map();

/** The picture of one of the Satchel's icons (its own, else one of Home's charms). */
export function satchelIcon(name, cls = '') {
    if (!drawn.has(name)) drawn.set(name, BODIES[name] ? draw(BODIES[name]) : charmSrc(name));
    return `<img class="sat-icon${cls ? ` ${cls}` : ''}" src="${drawn.get(name)}" alt="" draggable="false">`;
}

const spark = (x, y, r, o = 1) => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="#fff6cf" opacity="${o}"/>`;

const BAG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 280"><defs>
<linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0a566"/><stop offset=".5" stop-color="#a8652f"/><stop offset="1" stop-color="#6a3615"/></linearGradient>
<radialGradient id="b" cx=".34" cy=".12" r="1.05"><stop offset="0" stop-color="#eab274"/><stop offset=".42" stop-color="#bb7437"/><stop offset=".8" stop-color="#8a4a1e"/><stop offset="1" stop-color="#6a3414"/></radialGradient>
<linearGradient id="i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2c10"/><stop offset="1" stop-color="#d98f3c"/></linearGradient>
<linearGradient id="f" x1=".2" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#f0be84"/><stop offset=".55" stop-color="#c17d40"/><stop offset="1" stop-color="#94521f"/></linearGradient>
<radialGradient id="g" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#fff3bd" stop-opacity=".98"/><stop offset=".4" stop-color="#ffd76a" stop-opacity=".62"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
<radialGradient id="c" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#fff6cf"/><stop offset=".5" stop-color="#f9cd52"/><stop offset="1" stop-color="#b8721a"/></radialGradient>
<linearGradient id="s" x1=".1" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#d3ebff"/><stop offset=".5" stop-color="#4d97e4"/><stop offset="1" stop-color="#22539c"/></linearGradient>
<linearGradient id="e" x1=".1" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#d8fbe4"/><stop offset=".5" stop-color="#41b87b"/><stop offset="1" stop-color="#17683f"/></linearGradient>
<linearGradient id="r" x1=".1" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#ffd2d4"/><stop offset=".5" stop-color="#e24d61"/><stop offset="1" stop-color="#8a1b38"/></linearGradient>
<radialGradient id="o"><stop offset="0" stop-color="#1d0d2e" stop-opacity=".42"/><stop offset="1" stop-color="#1d0d2e" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="160" cy="262" rx="140" ry="16" fill="url(#o)"/>
<path d="M66 128C60 26 260 26 254 128" fill="none" stroke="url(#h)" stroke-width="17" stroke-linecap="round"/><path d="M68 122C68 34 238 28 249 108" fill="none" stroke="#ffdfb0" stroke-width="2.600" opacity=".6" stroke-linecap="round"/>
<path d="M42 118C42 98 58 88 80 88H240C262 88 278 98 278 118L270 146H50Z" fill="url(#i)"/>
<ellipse cx="160" cy="92" rx="140" ry="86" fill="url(#g)"/>
<!--t--><path d="M88 122L104 84L132 78L146 100L128 138Z" fill="url(#s)"/><path d="M104 84L132 78L120 102Z" fill="#fff" opacity=".45"/><path d="M146 100L128 138L120 102Z" fill="#12326b" opacity=".25"/>
<path d="M206 76L236 90L240 122L214 142L190 118L192 88Z" fill="url(#e)"/><path d="M206 76L192 88L212 102Z" fill="#fff" opacity=".5"/><path d="M240 122L214 142L212 102Z" fill="#0b4a2a" opacity=".25"/>
<path d="M163 42L174 68L202 70L180 88L188 116L163 101L139 116L146 88L125 70L152 68Z" fill="url(#c)" stroke="url(#c)" stroke-width="6" stroke-linejoin="round"/><ellipse cx="152" cy="74" rx="8" ry="3.600" transform="rotate(-38 152 74)" fill="#fff" opacity=".75"/>
<circle cx="84" cy="128" r="17" fill="url(#c)"/><circle cx="84" cy="128" r="11" fill="none" stroke="#c27d18" stroke-width="2" opacity=".55"/><circle cx="248" cy="130" r="15" fill="url(#c)"/><circle cx="118" cy="136" r="15" fill="url(#c)"/><path d="M150 112L172 108L182 126L166 144L146 134Z" fill="url(#r)"/><path d="M150 112L172 108L162 122Z" fill="#fff" opacity=".45"/><!--/t-->
<path d="M36 134C36 128 42 125 50 127C110 141 210 141 270 127C278 125 284 128 284 134L276 236C275 252 264 260 248 260H72C56 260 45 252 44 236Z" fill="url(#b)"/>
<path d="M38 136C40 129 46 128 52 130C112 144 208 144 268 130C274 128 280 129 282 135C214 156 106 156 38 136Z" fill="#ffe2b4" opacity=".5"/>
<path d="M50 200C52 240 56 250 74 253H246C264 250 268 240 270 200C262 232 230 240 160 240S58 232 50 200Z" fill="#4a210a" opacity=".22"/>
<path d="M104 150C140 156 180 156 216 150L212 196C211 210 200 218 186 218H134C120 218 109 210 108 196Z" fill="url(#f)"/><path d="M107 154C142 160 178 160 213 154" fill="none" stroke="#fff0d2" stroke-width="2.400" opacity=".65" stroke-linecap="round"/>
<circle cx="160" cy="188" r="16" fill="#5a2a0c" opacity=".25"/><circle cx="160" cy="185" r="15" fill="url(#c)"/><path d="M160 175.500L163 182L170 182.700L164.600 187.200L166.300 194L160 190.300L153.700 194L155.400 187.200L150 182.700L157 182Z" fill="#a8640f" opacity=".7"/>
${spark(66, 62, 9)}${spark(262, 56, 11)}${spark(226, 30, 6, 0.9)}${spark(104, 34, 7, 0.9)}</svg>`;

const bagSrc = (svg) => `data:image/svg+xml,${encodeURIComponent(svg.replace(/\n/g, ''))}`;
const BAG_SRC = bagSrc(BAG);
const EMPTY_BAG_SRC = bagSrc(BAG.replace(/<!--t-->[^]*<!--\/t-->/, ''));

/** The open bag, light and treasures rising from it (or nothing in it yet). One picture, one layer. */
export function satchelBagHtml(cls = '', { empty = false } = {}) {
    return `<img class="sat-bag${cls ? ` ${cls}` : ''}" src="${empty ? EMPTY_BAG_SRC : BAG_SRC}" alt="" draggable="false">`;
}
