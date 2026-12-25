// Home's small drawings: the charms on the round buttons, the school's jewels and the cards.
// Everything is shaped by light (gradients, a bright upper-left edge, a soft shade below), never
// by outlines. Each charm is its own picture (a data address), so its gradients never mix with
// another's. Pure: no app state, no DOM.

const GRADIENTS = {
    gold: ['#fff6cf', '#f9cd52', '#c27d18'],
    honey: ['#ffe9a3', '#f2a72e', '#b0620f'],
    ruby: ['#ffc4c6', '#e24d61', '#98203e'],
    rose: ['#ffdbe6', '#ee7ba0', '#b03f6c'],
    sapphire: ['#d3ebff', '#4d97e4', '#22539c'],
    emerald: ['#cdf8dc', '#41b87b', '#17683f'],
    amethyst: ['#eaddff', '#946fe4', '#50309c'],
    teal: ['#c9f7f1', '#33aea6', '#126663'],
    wood: ['#e9bd88', '#ab703d', '#6b3f1f'],
    paper: ['#fffefa', '#fbeed0', '#dfc38e'],
    silver: ['#ffffff', '#d3dce9', '#8696ae'],
    stone: ['#fffaf0', '#e9dcc6', '#b7a184'],
    ember: ['#fff7c9', '#ffc04a', '#ef7a1e'],
    ink: ['#8d79c9', '#54408f', '#33245f'],
    glow: ['#fff3bf', '#ffdf86', '#ffd97000']
};

/** Fills are written as {gold} or {gold*}: a slanting light, or (with the star) a round one. */
export function draw(body) {
    const defs = [];
    const seen = new Set();
    const filled = body.replace(/\{(\w+)(\*?)\}/g, (_, name, round) => {
        const id = name + (round ? 'R' : '');
        if (!seen.has(id)) {
            seen.add(id);
            const [a, b, c] = GRADIENTS[name];
            const stops = `<stop offset="0" stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>`;
            defs.push(round
                ? `<radialGradient id="${id}" ${name === 'glow' ? 'r=".5"' : 'cx=".36" cy=".28" r=".78"'}>${stops}</radialGradient>`
                : `<linearGradient id="${id}" x1=".2" y1="0" x2=".75" y2="1">${stops}</linearGradient>`);
        }
        return `url(#${id})`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${defs.join('')}</defs>${filled}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}`;
}

export const star = (x, y, r, fill, extra = '') => {
    const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5; const d = i % 2 ? r * 0.5 : r; return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`; });
    return `<path d="M${pts.join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="${(r * 0.22).toFixed(1)}" stroke-linejoin="round" ${extra}/>`;
};
export const glint = (x, y, rx, ry, turn = -28, o = 0.7) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="#fff" opacity="${o}"/>`;
export const shade = (cx, cy, rx, ry = 3) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2a1540" opacity=".2"/>`;
const shield = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14C5 -10 10 -9 14 -9C15 4 11 13 0 18C-11 13 -15 4 -14 -9C-10 -9 -5 -10 0 -14Z" fill="${fill}"/>`;
const sword = (turn) => `<g transform="rotate(${turn} 32 32)"><path d="M32 5L36 11V41H28V11Z" fill="{silver}"/><path d="M32 5L36 11V41H32Z" fill="#6d7d96" opacity=".35"/><rect x="21" y="40" width="22" height="5" rx="2.5" fill="{gold}"/><rect x="29.4" y="45" width="5.2" height="10" rx="2" fill="{wood}"/><circle cx="32" cy="57" r="3.4" fill="{ruby*}"/></g>`;

const BODIES = {
    sun: `${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 32 32)" d="M32 ${i % 2 ? 5 : 2}C35 9 36 13 36 17H28C28 13 29 9 32 ${i % 2 ? 5 : 2}Z" fill="${i % 2 ? '{honey}' : '{gold}'}"/>`).join('')}<circle cx="32" cy="32" r="16.5" fill="{ember*}"/><circle cx="32" cy="32" r="16.5" fill="none" stroke="#fff6d2" stroke-opacity=".55" stroke-width="1.4"/>${glint(26, 25, 6, 3.6)}`,
    star: `${shade(32, 58, 16)}${star(32, 33, 25, '{gold}')}<path d="M32 8L38 24.5L32 33ZM56 25.5L40.5 37L32 33ZM46.7 53L32 43.5V33ZM17.3 53L23 36.5L32 33ZM8 25.5L25.5 24.5L32 33Z" fill="#a85f0a" opacity=".2"/>${glint(24, 25, 5.5, 2.8, -35)}`,
    helm: `${shade(32, 59, 17)}<path d="M33 14C30 3 44 0 56 9C50 9 48 13 49 19C44 15 38 14 33 14Z" fill="{ruby}"/><path d="M13 34C13 20 21 12 32 12S51 20 51 34V48C51 54 42 58 32 58S13 54 13 48Z" fill="{silver}"/><path d="M32 12C43 12 51 20 51 34V48C51 54 42 58 32 58C41 50 43 24 32 12Z" fill="#5d6d88" opacity=".28"/><path d="M15 32C24 27 40 27 49 32L46 39C38 35.500 26 35.500 18 39Z" fill="{ink}"/><path d="M29.600 13C31 12 33 12 34.400 13L35 57H29Z" fill="{gold}"/><path d="M13 45C24 51 40 51 51 45V49.500C40 55 24 55 13 49.500Z" fill="{gold}"/>${glint(22, 21, 5, 2.800, -48)}`,
    chest: `${shade(32, 58, 25)}<path d="M12 27C12 13 52 13 52 27L49 33H15Z" fill="{wood}"/><circle cx="22" cy="26" r="5" fill="{gold*}"/><circle cx="43" cy="26" r="5" fill="{gold*}"/><circle cx="32" cy="23.500" r="6" fill="{gold*}"/><circle cx="27" cy="29" r="5" fill="{honey*}"/><circle cx="38" cy="29" r="5" fill="{gold*}"/><path d="M36 16L40 20L36 26L32 20Z" fill="{sapphire}"/><path d="M9 32H55L52 54C52 56 50 57 48 57H16C14 57 12 56 12 54Z" fill="{wood}"/><path d="M8 31.500C8 30 9 29.500 10 29.500H54C55 29.500 56 30 56 31.500V35.500H8Z" fill="{gold}"/><path d="M16.500 35.500H22L22.500 57H18.500ZM42 35.500H47.500L45.500 57H41.500Z" fill="{gold}"/><rect x="26.500" y="33" width="11" height="13" rx="3" fill="{gold}"/><circle cx="32" cy="38.500" r="2.200" fill="#6b3f1f"/><path d="M31 39H33L33.800 43H30.200Z" fill="#6b3f1f"/>`,
    calendar: `${shade(32, 58, 19)}<path d="M12 14H52V49L43 57H15C13 57 12 56 12 54Z" fill="{paper}"/><path d="M52 49H45C44 49 43 50 43 51V57Z" fill="#caa566"/><path d="M12 12C12 9.500 14 8 16 8H48C50 8 52 9.500 52 12V23H12Z" fill="{ruby}"/><rect x="19" y="4" width="5" height="11" rx="2.500" fill="{gold}"/><rect x="40" y="4" width="5" height="11" rx="2.500" fill="{gold}"/>${star(31.5, 39, 10, '{gold}')}`,
    banner: `${shade(20, 60, 9, 2.400)}<rect x="12" y="6" width="5" height="54" rx="2.500" fill="{wood}"/><circle cx="14.500" cy="6" r="4.200" fill="{gold*}"/><path d="M17 11C27 6 37 17 55 11L49 24.500L55 40C38 45 28 34 17 40Z" fill="{emerald}"/><path d="M17 32C28 27 38 38 52.500 33.500L55 40C38 45 28 34 17 40Z" fill="#0f5a37" opacity=".25"/><path d="M31 16.500H36.500V22.500H42.500V28H36.500V34H31V28H25V22.500H31Z" fill="#fffbe9"/>`,
    question: `${shade(32, 59, 19)}<path d="M13 12C13 8.500 15 6 19 6H49C50.500 6 51.500 7 51.500 8.500V50H19C15 50 13 52 13 54Z" fill="{amethyst}"/><path d="M13 54C13 51 15 49 19 49H51.500V58H19C15 58 13 57 13 54Z" fill="{paper}"/><path d="M13 12C13 8.500 15 6 19 6H20.500V49H19C15 49 13 51 13 54Z" fill="#3b2280" opacity=".4"/><circle cx="35.500" cy="27.500" r="13.500" fill="{gold*}"/><path d="M30.500 24C30.500 17.500 41 17.500 41 24C41 28 36 27.500 36 31.500" fill="none" stroke="#7a4405" stroke-width="3.600" stroke-linecap="round"/><circle cx="36" cy="36.500" r="2.200" fill="#7a4405"/>`,
    cottage: `${shade(32, 58, 23)}<path d="M13 30H51V54C51 56 50 57 48 57H16C14 57 13 56 13 54Z" fill="{paper}"/><rect x="42" y="11" width="6.500" height="14" rx="1.500" fill="{stone}"/><path d="M30 9.500C31 8.500 33 8.500 34 9.500L58 31C59 32.500 58 34 56.500 34H7.500C6 34 5 32.500 6 31Z" fill="{rose}"/><path d="M32 9L58 31C59 32.500 58 34 56.500 34H46Z" fill="#8e2f56" opacity=".25"/><path d="M32 53C22 46 21 40.500 25 38C28 36.500 31 38 32 40.500C33 38 36 36.500 39 38C43 40.500 42 46 32 53Z" fill="{ruby}"/>${glint(27, 41, 2.200, 1.300)}`,
    crown: `${shade(32, 56, 22)}<path d="M9 21L20 32L32 11L44 32L55 21L51 49H13Z" fill="{gold}" stroke="#f3c045" stroke-width="3" stroke-linejoin="round"/><path d="M32 11L44 32L55 21L51 49H32Z" fill="#a85f0a" opacity=".2"/><rect x="11" y="44" width="42" height="9.500" rx="4" fill="{honey}"/><circle cx="9" cy="19" r="4" fill="{gold*}"/><circle cx="55" cy="19" r="4" fill="{gold*}"/><circle cx="32" cy="9.500" r="4.600" fill="{gold*}"/><circle cx="32" cy="48.500" r="4" fill="{ruby*}"/><circle cx="20" cy="48.500" r="2.900" fill="{sapphire*}"/><circle cx="44" cy="48.500" r="2.900" fill="{sapphire*}"/>${glint(22, 38, 3, 1.500, 60)}`,
    flags: `${shade(32, 60, 16, 2.400)}<g transform="rotate(-20 32 58)"><rect x="29.800" y="8" width="4.400" height="50" rx="2.200" fill="{wood}"/><path d="M30 10L8 19L30 29Z" fill="{sapphire}"/></g><g transform="rotate(20 32 58)"><rect x="29.800" y="8" width="4.400" height="50" rx="2.200" fill="{wood}"/><path d="M34 10L56 19L34 29Z" fill="{ruby}"/></g>${star(32, 45, 7.5, '{gold}')}`,
    hammer: `${shade(32, 59, 17)}<g transform="rotate(42 32 32)"><rect x="29" y="22" width="6.500" height="37" rx="3" fill="{wood}"/><path d="M16 10H42C47 10 50 14 51 20H42C40 20 39 23 36 23H16C14.500 23 13.500 22 13.500 20.500V12.500C13.500 11 14.500 10 16 10Z" fill="{silver}"/><rect x="28" y="21" width="8.500" height="6" rx="2" fill="{gold}"/></g>${star(49, 47, 6.5, '{gold}')}`,
    hourglass: `${shade(32, 60, 17, 2.400)}<path d="M17 10H47C47 24 37 26 37 32S47 40 47 54H17C17 40 27 38 27 32S17 24 17 10Z" fill="#eaf5ff" opacity=".92"/><path d="M21 19H43C41 25 34.500 27 32 31C29.500 27 23 25 21 19ZM19.500 54C20.500 46 28 45 32 39C36 45 43.500 46 44.500 54Z" fill="{ember}"/><rect x="12" y="5" width="40" height="7.500" rx="3.700" fill="{gold}"/><rect x="12" y="52" width="40" height="7.500" rx="3.700" fill="{gold}"/>${glint(22.500, 17, 1.500, 4.500, 8, 0.800)}`,
    gift: `${shade(32, 59, 21)}<rect x="12" y="29" width="40" height="28" rx="4" fill="{amethyst}"/><rect x="9" y="20" width="46" height="12" rx="4" fill="{amethyst}"/><path d="M12 32H52V35H12Z" fill="#2c1766" opacity=".25"/><rect x="27.500" y="20" width="9" height="37" fill="{gold}"/><path d="M32 20C22 21 14 17 17 10C20 5 29 9 32 20C35 9 44 5 47 10C50 17 42 21 32 20Z" fill="{honey}"/><path d="M30 17.500C25 17 20.500 15 21.500 12C23 9.500 28 12.500 30 17.500ZM34 17.500C39 17 43.500 15 42.500 12C41 9.500 36 12.500 34 17.500Z" fill="#8a4a08" opacity=".5"/><circle cx="32" cy="20" r="4" fill="{gold*}"/>`,
    lantern: `<circle cx="32" cy="36" r="31" fill="{glow*}" opacity=".7"/>${shade(32, 60, 13, 2.400)}<path d="M25 12C25 3 39 3 39 12" fill="none" stroke="#d99a2e" stroke-width="3.200" stroke-linecap="round"/><path d="M19 21L26 11H38L45 21Z" fill="{gold}"/><path d="M19 23H45L42 51H22Z" fill="{ember*}"/><path d="M32 27C38 34 38.500 38 38 41C37.500 45 35 47 32 47S26.500 45 26 41C25.500 38 28.500 35 32 27Z" fill="#fff9dc"/><path d="M19 23H22L24.500 51H22ZM45 23H42L39.500 51H42Z" fill="{gold}"/><rect x="16.500" y="19.500" width="31" height="5" rx="2.500" fill="{gold}"/><rect x="19" y="50" width="26" height="7" rx="3" fill="{gold}"/>`,
    shields: `${shade(32, 58, 21)}${shield(22, 27, 1.25, '{gold}')}${shield(22, 27, 1.02, '{sapphire}')}${shield(42, 35, 1.25, '{gold}')}${shield(42, 35, 1.02, '{ruby}')}${star(42, 36, 7, '#fff4cf')}<path d="M22 18L27 27L22 36L17 27Z" fill="#eef7ff"/>`,
    dice: `${shade(32, 59, 20)}<g transform="rotate(-9 32 34)"><path d="M32 7L55 19V44L32 57L9 44V19Z" fill="{amethyst}" stroke="#7a57cc" stroke-width="3" stroke-linejoin="round"/><path d="M32 7L55 19L32 31.500L9 19Z" fill="#efe5ff" opacity=".6"/><path d="M55 19V44L32 57V31.500Z" fill="#2c1766" opacity=".35"/><g fill="{gold*}"><ellipse cx="32" cy="19" rx="5" ry="3"/><ellipse cx="16" cy="30" rx="2.800" ry="3.600"/><ellipse cx="25" cy="44" rx="2.800" ry="3.600"/><ellipse cx="43.500" cy="37.500" rx="3.400" ry="4.400"/></g></g>`,
    swords: `${shade(32, 60, 18, 2.400)}${sword(38)}${sword(-38)}`,
    faces: `${shade(32, 57, 25)}<circle cx="15" cy="25" r="8.500" fill="#f3c79f"/><path d="M6 24C5 13 25 13 24 24C20 20 11 20 6 24Z" fill="#7a4a24"/><path d="M1 55C1 32 29 32 29 55Z" fill="{teal}"/><circle cx="49" cy="25" r="8.500" fill="#e8b184"/><path d="M40 24C39 13 59 13 58 24C54 20 45 20 40 24Z" fill="#3a2415"/><path d="M35 55C35 32 63 32 63 55Z" fill="{ruby}"/><circle cx="32" cy="24" r="11" fill="#fbd7b4"/><path d="M20.500 23C18 7 46 7 43.500 23C39 17 26 16 20.500 23Z" fill="#d9912f"/><path d="M14 59C13 29 51 29 50 59Z" fill="{emerald}"/>${star(32, 49, 5.5, '{gold}')}`,
    scroll: `${shade(32, 59, 19)}<path d="M16 9H47C45 14 47 20 47 26V50H20C16 50 16 44 16 40Z" fill="{paper}"/><path d="M47 9C52 9 53 14 52 18H46.500C46 14 45.500 11 47 9Z" fill="#c9a263"/><path d="M12 47H42C41 52 43 56 47 57H18C13 57 11 52 12 47Z" fill="{paper}"/><path d="M42 47C41 52 43 56 47 57C51 57 52 51 51 47Z" fill="#c9a263"/><path d="M22 18H41M22 25H41M22 32H33" stroke="#b28a4d" stroke-width="2.400" stroke-linecap="round" opacity=".75"/><circle cx="41" cy="39" r="8.500" fill="{ruby*}"/>${star(41, 39.3, 4.4, '#ffe2df')}`,
    quill: `${shade(30, 59, 17)}<path d="M57 5C36 6 23 19 20 42L25 45C45 41 57 28 57 5Z" fill="{sapphire}"/><path d="M57 5C50 23 38 36 25 45C45 41 57 28 57 5Z" fill="#17396f" opacity=".32"/><path d="M53 10C39 22 28 34 17 54" fill="none" stroke="#fff6dd" stroke-width="2.400" stroke-linecap="round"/><path d="M17 45H37L41 55C41 57 39 58.500 37 58.500H12C10 58.500 9 57 9.500 55Z" fill="{ink}"/><rect x="14.500" y="41" width="22" height="6" rx="3" fill="{gold}"/>`,
    medal: `${shade(32, 60, 15, 2.400)}<path d="M16 4H28L36 26H26Z" fill="{sapphire}"/><path d="M48 4H36L28 26H38Z" fill="{ruby}"/><circle cx="32" cy="40" r="18.500" fill="{gold*}"/><circle cx="32" cy="40" r="13.500" fill="{honey*}"/>${star(32, 40.500, 9, '#fff3c4')}${glint(23, 31, 4, 2, -42)}`,
    target: `${shade(32, 60, 18, 2.400)}<circle cx="30" cy="35" r="23" fill="{ruby*}"/><circle cx="30" cy="35" r="17" fill="{paper*}"/><circle cx="30" cy="35" r="11" fill="{ruby*}"/><circle cx="30" cy="35" r="5" fill="{gold*}"/><path d="M30 35L52 12" stroke="#7c4b22" stroke-width="3.200" stroke-linecap="round"/><path d="M48 16L50 6L58 2L57 8L62 8L58 15Z" fill="{gold}"/>`,
    jewels: `${shade(32, 54, 24)}<g><path d="M8 32L13 24H25L30 32L19 46Z" fill="{ruby}"/><path d="M8 32H30L19 46Z" fill="#6b1030" opacity=".22"/><path d="M34 32L39 24H51L56 32L45 46Z" fill="{sapphire}"/><path d="M34 32H56L45 46Z" fill="#12326b" opacity=".25"/><path d="M19 24L25 14H39L45 24L32 41Z" fill="{gold}"/><path d="M19 24H45L32 41Z" fill="#a85f0a" opacity=".2"/></g>${glint(27, 18, 4, 1.500, -8, 0.800)}`,
    castle: `${shade(32, 59, 25)}<path d="M10 27H22V58H10ZM42 27H54V58H42Z" fill="{stone}"/><path d="M20 24H44V58H20Z" fill="{paper}"/><path d="M16 8L25 28H7ZM48 8L57 28H39Z" fill="{sapphire}"/><path d="M32 4L46 26H18Z" fill="{amethyst}"/><path d="M32 4L46 26H34Z" fill="#2c1766" opacity=".25"/><path d="M26 58V45C26 36 38 36 38 45V58Z" fill="{wood}"/><circle cx="32" cy="31.500" r="3.600" fill="{ember*}"/><rect x="13.500" y="34" width="5" height="8" rx="2.500" fill="{ember}"/><rect x="45.500" y="34" width="5" height="8" rx="2.500" fill="{ember}"/>`,
    book: `${shade(32, 57, 26)}<path d="M4 16C14 11 25 12 32 18C39 12 50 11 60 16V52C50 48 39 49 32 55C25 49 14 48 4 52Z" fill="{ruby}"/><path d="M8 13C17 9 26 11 32 17V50C26 45 17 44 8 47Z" fill="{paper}"/><path d="M56 13C47 9 38 11 32 17V50C38 45 47 44 56 47Z" fill="{paper}"/><path d="M32 17V50C29 47.500 27 46.500 25 45.500C28 37 29 26 32 17Z" fill="#a9854a" opacity=".28"/><path d="M13 21C18 19.500 22 20 26 22M13 28C18 26.500 22 27 26 29M13 35C18 33.500 22 34 26 36" stroke="#b9965b" stroke-width="2.200" stroke-linecap="round" fill="none" opacity=".7"/>${star(44, 28.500, 8, '{gold}')}<path d="M49 41L53 40V56L50 53L47 56V41.500Z" fill="{ruby}"/>`,
    heart: `${shade(32, 58, 17)}<path d="M32 57C10 42 5 30 10 20C15 11 27 11 32 21C37 11 49 11 54 20C59 30 54 42 32 57Z" fill="{rose}"/><path d="M54 20C59 30 54 42 32 57C44 43 50 32 47 15C50 16 52 17.500 54 20Z" fill="#8e2f56" opacity=".25"/>${glint(20, 23, 6, 3.400, -38)}`,
    bulb: `<circle cx="32" cy="27" r="30" fill="{glow*}" opacity=".7"/><path d="M32 6C44 6 51 15 51 25C51 35 42 38 41 46H23C22 38 13 35 13 25C13 15 20 6 32 6Z" fill="{ember*}"/><path d="M27 43L25 29L32 34L39 29L37 43" fill="none" stroke="#fffbe6" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><rect x="23" y="45" width="18" height="5.500" rx="2.700" fill="{gold}"/><rect x="25" y="51" width="14" height="5.500" rx="2.700" fill="{honey}"/>${glint(23, 17, 5, 2.800, -45)}`,
    flame: `<circle cx="32" cy="36" r="30" fill="{glow*}" opacity=".6"/>${shade(32, 60, 17, 2.400)}<path d="M33 4C35 16 50 22 50 40C50 51 42 58 32 58S14 51 14 40C14 30 21 27 23 17C28 20 30 24 30 28C34 22 34 12 33 4Z" fill="{ember}"/><path d="M33 4C35 16 50 22 50 40C50 51 42 58 32 58C45 48 42 30 33 4Z" fill="#c2371a" opacity=".45"/><path d="M32 30C35 38 42 40 42 47C42 53 37 57 32 57S22 53 22 47C22 41 29 38 32 30Z" fill="#fff3b0"/>`,
    stall: `${shade(32, 59, 24)}<rect x="11" y="24" width="4.500" height="34" rx="2" fill="{wood}"/><rect x="48.500" y="24" width="4.500" height="34" rx="2" fill="{wood}"/><rect x="9" y="40" width="46" height="17" rx="3" fill="{wood}"/><rect x="7" y="37" width="50" height="6" rx="3" fill="{gold}"/><circle cx="21" cy="32.500" r="5" fill="{ruby*}"/><path d="M32 24L37 31L32 38L27 31Z" fill="{sapphire}"/><circle cx="43" cy="32.500" r="5" fill="{emerald*}"/><path d="M12 7H52L59 22C59 27 51 27 50 22C49 27 42 27 41 22C40 27 33 27 32 22C31 27 24 27 23 22C22 27 15 27 14 22C13 27 5 27 5 22Z" fill="{rose}"/><path d="M19 7H27L23 22C22 27 15 27 14 22ZM37 7H45L50 22C49 27 42 27 41 22Z" fill="#fff6ee"/><circle cx="32" cy="6" r="3.600" fill="{gold*}"/>`,
    egg: `${shade(32, 59, 17)}<path d="M32 5C44 5 52 24 52 37C52 50 43 58 32 58S12 50 12 37C12 24 20 5 32 5Z" fill="{teal*}"/><path d="M52 37C52 50 43 58 32 58C27 58 22 56 18.500 53C36 53 47 36 41 10C48 17 52 28 52 37Z" fill="#0a4a4c" opacity=".3"/><g fill="{gold*}"><path d="M30 15L34 20L30 25L26 20ZM41 27L45 33L41 39L37 33ZM23 31L27.500 37L23 43L18.500 37ZM35 43L38.500 48L35 53L31.500 48Z"/></g>${glint(23, 19, 6, 3, -58)}`,
    compass: `${shade(32, 60, 18, 2.400)}<circle cx="32" cy="33" r="25" fill="{gold*}"/><circle cx="32" cy="33" r="19" fill="{sapphire*}"/><path d="M32 17L36.500 33H27.500Z" fill="{ruby}"/><path d="M32 49L36.500 33H27.500Z" fill="#fff8e6"/><circle cx="32" cy="33" r="3" fill="{gold*}"/>${glint(23, 23, 4, 2, -42)}`
};

/** Which charm each tool, number and virtue carries. */
const FOR = {
    'plan-today': 'calendar', 'new-class': 'banner', quiz: 'question', family: 'cottage', 'hero-archive': 'crown',
    'team-archive': 'flags', 'student-fixes': 'hammer', 'last-lessons': 'hourglass', 'teacher-boon': 'gift',
    'roll-call': 'lantern', 'team-maker': 'shields', 'fair-picker': 'dice', 'hero-duels': 'swords', roster: 'faces',
    report: 'scroll', edit: 'quill', prodigies: 'medal', bounty: 'target', 'award-stars': 'star', more: 'jewels',
    todayStars: 'sun', monthStars: 'star', heroes: 'helm', gold: 'chest',
    homework: 'scroll', log: 'book', story: 'quill', training: 'target', oaths: 'flame', seals: 'medal', dragon: 'egg', festival: 'stall', starfall: 'star',
    teamwork: 'shields', creativity: 'bulb', respect: 'heart', focus: 'compass'
};

const drawn = new Map();
/** The picture's address, or '' when there is no such charm. */
export function charmSrc(name) {
    const key = BODIES[name] ? name : FOR[name];
    if (!key) return '';
    if (!drawn.has(key)) drawn.set(key, draw(BODIES[key]));
    return drawn.get(key);
}

/** The charm as a picture; `fallback` is what stands there when nothing is drawn for that name. */
export function charmHtml(name, { fallback = '', cls = '' } = {}) {
    const src = charmSrc(name);
    return src ? `<img class="hv-charm${cls ? ` ${cls}` : ''}" src="${src}" alt="" draggable="false">` : fallback;
}

export const CHARM_NAMES = Object.keys(BODIES);
