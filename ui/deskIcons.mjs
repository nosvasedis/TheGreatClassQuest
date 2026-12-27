/**
 * Small storybook drawings for Settings and the student screens: shapes made by light (a lit side,
 * a shaded side, a soft shadow on the ground), never by a dark outline. One 48x48 box each.
 *
 *   deskIcon('classes')            -> <svg class="dk-ico">
 *   deskIcon('key', 'my-class')    -> with an extra class
 *
 * The colours live in one hidden sheet of gradients (`deskIconDefs`), put into the page once by
 * `ensureDeskIcons()`; the drawings only point at it, so a list of forty rows stays light.
 */
const G = {
    gold: ['#fff3bd', '#f8c63c', '#c57a0c'],
    sun: ['#fff8d6', '#ffd84f', '#ec9f13'],
    red: ['#ff9a8c', '#e0484a', '#98203a'],
    rose: ['#ffc2d6', '#ef6594', '#b0275f'],
    blue: ['#a9ddff', '#3f90e6', '#1f4ea8'],
    sky: ['#d9f4ff', '#7fcbf2', '#3b8ecb'],
    teal: ['#aef3dd', '#27b394', '#0b6b63'],
    green: ['#c6f29a', '#58b545', '#23713a'],
    violet: ['#dcc6ff', '#8f62e4', '#5230a4'],
    wood: ['#e0a666', '#a9672f', '#6b3a17'],
    paper: ['#ffffff', '#fdf3dc', '#e6cfa2'],
    steel: ['#ffffff', '#cfd9e8', '#8494ae'],
    night: ['#6b7bd0', '#3c4596', '#232660'],
    clay: ['#f7b48b', '#d9743f', '#96401d'],
    skin: ['#ffe5cb', '#f6c39a', '#d99467'],
};
const f = (name) => `fill="url(#dk-${name})"${name === 'paper' ? ' stroke="#c9a565" stroke-width=".8"' : ''}`;
const shine = (d, o = 0.6) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
const ground = (cx = 24, rx = 15, cy = 43.4) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="2.6" fill="#2b1a4a" opacity=".16"/>`;
const line = (d, c, w = 1.4, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const STAR = 'M24 5.5l5.4 11.2 12.3 1.6-9 8.5 2.2 12.2L24 33.1 13.1 39l2.2-12.2-9-8.5 12.3-1.6z';
const star = (x, y, s, g = 'sun') => `<path transform="translate(${x} ${y}) scale(${s}) translate(-24 -23)" d="${STAR}" ${f(g)}/>`;
const head = (cx, cy, r, hair, shirt) => `<path d="M${cx - r * 1.75} ${cy + r * 3.1}c0-${r * 1.7} ${r * 0.8}-${r * 2.2} ${r * 1.75}-${r * 2.2}s${r * 1.75} ${r * 0.5} ${r * 1.75} ${r * 2.2}z" ${f(shirt)}/><circle cx="${cx}" cy="${cy}" r="${r}" ${f('skin')}/><path d="M${cx - r * 1.05} ${cy + r * 0.1}c-${r * 0.2}-${r * 1.5} ${r * 0.6}-${r * 1.4} ${r * 1.05}-${r * 1.4}s${r * 1.25}-${r * 0.1} ${r * 1.05} ${r * 1.4}c-${r * 0.3}-${r * 0.6}-${r * 0.6}-${r * 0.7}-${r * 1.05}-${r * 0.7}s-${r * 0.75} ${r * 0.1}-${r * 1.05} ${r * 0.7}z" ${f(hair)}/>`;

const ART = {
    // Settings pages
    classes: `${ground()}<path d="M5 13c7-3 14-2 19 2v26c-5-4-12-5-19-2z" ${f('paper')}/><path d="M43 13c-7-3-14-2-19 2v26c5-4 12-5 19-2z" ${f('paper')}/><path d="M24 15v26c-1.8-1.5-4-2.5-6-3V12.5c2.200.4 4.200 1.200 6 2.500z" fill="#b98a4a" opacity=".28"/>${line('M9 19c3.500-.8 7-.4 10.500 1M9 24c3.500-.8 7-.4 10.500 1M9 29c3.500-.8 7-.4 10.500 1', '#c9a468', 1.5)}<path d="M29 9l10-3.500v17l-5-2.800-5 6z" ${f('red')}/>${star(34, 14, 0.15)}`,
    planning: `${ground()}<rect x="7" y="9" width="34" height="33" rx="5" ${f('paper')}/><path d="M7 14a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v6H7z" ${f('violet')}/><path d="M9 14a3.500 3.500 0 0 1 3.500-3.500h23A3.500 3.500 0 0 1 39 14z" fill="#fff" opacity=".3"/><rect x="14" y="5" width="4" height="9" rx="2" ${f('steel')}/><rect x="30" y="5" width="4" height="9" rx="2" ${f('steel')}/>${star(24, 31, 0.44)}<path d="M41 32v5a5 5 0 0 1-5 5h-6z" fill="#d9bd87"/>`,
    grading: `${ground()}<path d="M10 9c0-2.500 2-4 4-4h23c-2 0-3.500 1.500-3.500 4v29c0 3-2 5-4.500 5H14c-2.500 0-4-2-4-4.500z" ${f('paper')}/><path d="M37 5c2.200 0 4 1.800 4 4.500v3h-7.500V9C33.500 6.500 35 5 37 5z" ${f('clay')}/>${line('M15 14h13M15 20h9', '#c9a468', 1.800)}<circle cx="24" cy="31" r="8" ${f('green')}/><path d="M17.500 28a7 7 0 0 1 12-2.500c-4-1-8.500-.4-12 2.500z" fill="#fff" opacity=".45"/>${line('M20.200 31.200l2.800 2.900 5-6', '#fff', 2.600)}`,
    manage: `${ground()}<path d="${STAR}" ${f('sun')}/>${shine('M24 5.500l5.400 11.200-5.400 6.300-5.400-6.300z', 0.45)}<g transform="rotate(-38 30 30)"><rect x="19" y="25.500" width="23" height="9.500" rx="4.700" ${f('skin')}/><rect x="26.500" y="25.500" width="8" height="9.500" fill="#fff" opacity=".55"/><g fill="#c27b4c"><circle cx="29" cy="28.700" r=".8"/><circle cx="32" cy="28.700" r=".8"/><circle cx="29" cy="31.800" r=".8"/><circle cx="32" cy="31.800" r=".8"/></g></g>`,
    access: `${ground()}<path d="M8 22L24 8l16 14v17a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" ${f('paper')}/><path d="M4.500 23.500L22 7.300a3 3 0 0 1 4 0l17.500 16.200-3 3L24 11.700 7.500 26.500z" ${f('red')}/><path d="M34 9h4v8l-4-3.600z" ${f('clay')}/><circle cx="24" cy="25" r="5.200" ${f('gold')}/><circle cx="24" cy="25" r="2" fill="#7a4308"/><path d="M22.400 29.500h3.200V40h-1.800v-2h-2.300v-2.200h.9z" ${f('gold')}/>`,
    quiz: `${ground()}<path d="M12 9H6c0 8 3 12 8 13zM36 9h6c0 8-3 12-8 13z" ${f('gold')}/><path d="M12 6h24c0 13-4 21-12 21S12 19 12 6z" ${f('sun')}/>${shine('M15 8h4c0 7 1 12 3 16-4.500-2-7-8-7-16z', 0.65)}<path d="M21.500 26h5l1 8h-7z" ${f('gold')}/><rect x="14" y="34" width="20" height="8" rx="2.500" ${f('wood')}/><path d="M21.300 13.300c0-1.900 1.300-2.900 2.900-2.900s2.900 1 2.900 2.600c0 2-2.600 2.200-2.600 4.400" fill="none" stroke="#a45c06" stroke-width="1.900" stroke-linecap="round"/><circle cx="24.500" cy="20.400" r="1.200" fill="#a45c06"/>`,
    market: `${ground()}<rect x="8" y="20" width="32" height="22" rx="2.500" ${f('wood')}/><path d="M12 23h24v10H12z" fill="#3d1f0c" opacity=".55"/><circle cx="18" cy="30" r="3.600" ${f('rose')}/><path d="M27 24.500l4 3.500-4 5.500-4-5.500z" ${f('blue')}/><rect x="6" y="33" width="36" height="4" rx="1.500" fill="#eab676"/><path d="M8 7h32l4 12a4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0z" ${f('red')}/><path d="M14.400 7h6.400L20 19a4 4 0 0 1-8 0zM27.200 7h6.400L36 19a4 4 0 0 1-8 0z" ${f('paper')}/>${shine('M8 7h32l1 3H7z', 0.3)}`,
    profile: `${ground()}<path d="M18 3h12l-3 9h-6z" ${f('blue')}/><rect x="9" y="10" width="30" height="32" rx="6" ${f('paper')}/><rect x="20" y="8" width="8" height="5" rx="2.200" ${f('gold')}/>${head(24, 22, 5, 'wood', 'blue')}`,
    lock: `<path d="M15 22v-7a9 9 0 0 1 18 0v7" fill="none" stroke="#8494ae" stroke-width="5"/><rect x="9" y="20" width="30" height="23" rx="7" ${f('gold')}/><path d="M13 23h22a4 4 0 0 1 2 1.500c-8 2-18 2-26 0a4 4 0 0 1 2-1.500z" fill="#fff" opacity=".55"/><circle cx="24" cy="30" r="3.600" fill="#7a4208"/><rect x="22.400" y="31" width="3.200" height="7" rx="1.600" fill="#7a4208"/>`,
    // Student tools
    students: `${ground(24, 19)}${head(12.500, 19, 5, 'wood', 'rose')}${head(35.500, 19, 5, 'gold', 'teal')}${head(24, 22, 6.400, 'clay', 'violet')}`,
    chronicle: `${ground()}<path d="M10 9a4 4 0 0 1 4-4h22a2 2 0 0 1 2 2v33a2 2 0 0 1-2 2H14a4 4 0 0 1-4-4z" ${f('teal')}/><path d="M12 37.500a3 3 0 0 1 3-3h23V40a2 2 0 0 1-2 2H14.500a2.500 2.500 0 0 1-2.500-2.500z" ${f('paper')}/><path d="M10 9a4 4 0 0 1 4-4h2v29.500c-3 0-6 1-6 3.500z" fill="#063d3a" opacity=".3"/><path d="M27 27c-5-3.500-7.500-6-7.500-9a4 4 0 0 1 7.500-2 4 4 0 0 1 7.500 2c0 3-2.500 5.500-7.500 9z" ${f('gold')}/>`,
    parents: `${ground()}<circle cx="16" cy="17" r="11" ${f('gold')}/><circle cx="16" cy="17" r="5" fill="#8a4d08"/><circle cx="16" cy="16.300" r="4.600" fill="#5c3104"/><path d="M22 21.500l3.500-3.500L42 34.500V41h-6v-4h-4v-4.200h-3.500z" ${f('gold')}/>${shine('M7.500 14A9 9 0 0 1 19 8c-5 .5-8.500 2.500-11.500 6z', 0.75)}`,
    portrait: `${ground()}<rect x="7" y="5" width="34" height="37" rx="5" ${f('gold')}/><rect x="11.500" y="9.500" width="25" height="28" rx="2.500" ${f('sky')}/><path d="M11.500 32c5-5 8-4 12-1s8 0 13-4v8a2.500 2.500 0 0 1-2.500 2.500H14a2.500 2.500 0 0 1-2.500-2.500z" ${f('green')}/>${head(24, 20, 5.400, 'clay', 'violet')}`,
    certificate: `${ground()}<path d="M16 27l-4 15 6-2.500 3.500 4.500L25 30zM32 27l4 15-6-2.500-3.500 4.500L23 30z" ${f('blue')}/><path d="M24 3.500l4 3 5-.6 1.900 4.600 4.600 1.900-.6 5 3 4-3 4 .6 5-4.600 1.900-1.900 4.600-5-.6-4 3-4-3-5 .6-1.900-4.600-4.600-1.900.6-5-3-4 3-4-.6-5 4.600-1.900L15 5.900l5 .6z" transform="translate(2.400 1.500) scale(.9)" ${f('gold')}/><circle cx="24" cy="20.500" r="9.500" ${f('paper')}/>${star(24, 20.500, 0.34)}`,
    edit: `${ground(20, 12)}<path d="M40 4C27 6 17 15 13 30l-3 11 4-7c9 0 15-3 18-9l-5 .5c4-2 7-4.500 8.500-9l-4 .5C36 13 39 9 40 4z" ${f('sky')}/>${line('M38 7C28 13 19 22 11.500 38', '#fff', 1.600, 0.85)}<path d="M9 43l1.600-8 3.600 1.500z" ${f('gold')}/>`,
    remove: `${ground()}<path d="M12 15h24l-2.200 24a4 4 0 0 1-4 3.500H18.200a4 4 0 0 1-4-3.500z" ${f('steel')}/>${line('M19 20l1 17M24 20v17M29 20l-1 17', '#7d8ba6', 2)}<rect x="8" y="9.500" width="32" height="6" rx="3" ${f('steel')}/><path d="M19 9.500a5 4.500 0 0 1 10 0" fill="none" stroke="#a7b4c9" stroke-width="2.600"/>`,
    guild: `${ground()}<path d="M24 4c6 3 11 4 16 4 0 17-4 28-16 35C12 36 8 25 8 8c5 0 10-1 16-4z" ${f('gold')}/><path d="M24 9c4 2 8 3 11.500 3.200C35 25 32 33 24 38c-8-5-11-13-11.500-25.800C16 12 20 11 24 9z" ${f('red')}/><path d="M24 9v29c-8-5-11-13-11.500-25.800C16 12 20 11 24 9z" fill="#fff" opacity=".22"/>${star(24, 23, 0.4)}`,
    hero: `${ground()}<path d="M8 34c6 4 26 4 32 0l2 4c-6 6-30 6-36 0z" ${f('violet')}/><path d="M12 34C15 18 20 9 31 5c-1 5 0 9 2 13 2 5 3 10 3.500 16-7 2.500-18 2.500-24.500 0z" ${f('violet')}/><path d="M12.400 31.500c7 3 17 3 23.900 0l.4 3.500c-7 2.800-18 2.800-25 0z" ${f('gold')}/>${shine('M16 28c1.500-8 5-15 11-19.500-4 6-6.500 12-7.500 20z', 0.35)}${star(25, 23, 0.2)}`,
    skills: `${ground()}<path d="M21.500 42c1-6 1-10-.5-14h6c-1.500 4-1.500 8-.5 14z" ${f('wood')}/><circle cx="14" cy="21" r="9" ${f('green')}/><circle cx="34" cy="21" r="9" ${f('green')}/><circle cx="24" cy="14" r="10.500" ${f('green')}/><circle cx="14.500" cy="21" r="3" ${f('sun')}/><circle cx="24.500" cy="12" r="3.200" ${f('rose')}/><circle cx="34" cy="21.500" r="3" ${f('sky')}/>`,
    greenhouse: `${ground()}<path d="M24 3a3.500 3.500 0 1 1-.1 0" fill="none" stroke="url(#dk-gold)" stroke-width="2.4"/><path d="M24 9c3 0 5 4 13 8 1.600 1 1 3-1 3H12c-2 0-2.600-2-1-3 8-4 10-8 13-8z" ${f('gold')}/><path d="M14 20h20c5 6 5 13 0 19H14c-5-6-5-13 0-19z" ${f('sun')}/><path d="M24 24c4 4 5 6 5 8.500a5 5 0 0 1-10 0C19 30 20 28 24 24z" ${f('red')}/><path d="M24 29c2 2 2.300 3 2.300 4.200a2.300 2.300 0 0 1-4.600 0C21.700 32 22 31 24 29z" fill="#fff3b8"/><path d="M14 20c-5 6-5 13 0 19h3c-4-6-4-13 0-19zM34 20c5 6 5 13 0 19h-3c4-6 4-13 0-19zM13 38h22l-2.500 5h-17z" ${f('gold')}/>`, // the Class Chronicle's lantern
    report: `${ground()}<path d="M11 8c0-2 1.500-3.500 3.500-3.500H36c-2 0-3 1.500-3 3.500v31c0 2.500-2 4-4 4H14.500C12 43 11 41 11 39z" ${f('paper')}/><path d="M36 4.500c2 0 3.500 1.500 3.500 4V12H33V8c0-2 1-3.500 3-3.500z" ${f('gold')}/><rect x="15" y="27" width="3.600" height="10" rx="1.200" ${f('teal')}/><rect x="20.500" y="22" width="3.600" height="15" rx="1.200" ${f('blue')}/><rect x="26" y="17" width="3.600" height="20" rx="1.200" ${f('violet')}/>${line('M15 11h13M15 15.500h7', '#c9a468', 1.700)}`,
    oaths: `${ground()}<path d="M17 9a7 6 0 0 1 14 0" fill="none" stroke="#c57a0c" stroke-width="2.600"/><path d="M14 13l4-4.500h12l4 4.500z" ${f('gold')}/><rect x="13" y="13" width="22" height="24" rx="4" ${f('night')}/><rect x="15.500" y="15" width="17" height="20" rx="3" fill="#ffb743" opacity=".55"/><path d="M24 17c5 5 6 8 6 11a6 6 0 0 1-12 0c0-2 1-4 2.500-5 .3 1.500 1 2 1.700 2.300C22 22 22.500 19.500 24 17z" ${f('sun')}/><rect x="11.500" y="36" width="25" height="6" rx="2.500" ${f('gold')}/>`,
    move: `${ground()}<path d="M22 6h4.500v37H22z" ${f('wood')}/><path d="M9 10h25l6 5.500-6 5.500H9a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z" ${f('teal')}/><path d="M39 24H15l-6 5 6 5h24a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2z" ${f('gold')}/>${shine('M9 11h24l2 1.800H8z', 0.45)}`,
    folio: `${ground()}<path d="M6 13a3 3 0 0 1 3-3h10l4 4h16a3 3 0 0 1 3 3v3H6z" ${f('clay')}/><path d="M11 13h26v18H11z" ${f('paper')}/>${line('M15 18h16M15 22h11', '#c9a468', 1.600)}<path d="M4.500 22h39L40 39.500a3 3 0 0 1-3 2.500H11a3 3 0 0 1-3-2.500z" ${f('gold')}/>`,
    gold: `${ground(24, 17)}<ellipse cx="17" cy="37" rx="12" ry="5.500" ${f('gold')}/><ellipse cx="17" cy="33.500" rx="12" ry="5.500" ${f('sun')}/><ellipse cx="17" cy="30" rx="12" ry="5.500" ${f('gold')}/><ellipse cx="17" cy="27" rx="12" ry="5.500" ${f('sun')}/><circle cx="31" cy="17" r="12" ${f('gold')}/><circle cx="31" cy="17" r="8.800" ${f('sun')}/>${star(31, 17, 0.27, 'gold')}`,
    familiar: `${ground()}<path d="M24 5c9 0 14 12 14 21 0 10-6 16-14 16s-14-6-14-16C10 17 15 5 24 5z" ${f('teal')}/><path d="M18 10c-4 4-5.500 9-5.500 14 2.500-7 5-11 9.500-15.500z" fill="#fff" opacity=".6"/><circle cx="19" cy="27" r="3" ${f('gold')}/><circle cx="30" cy="21" r="3.600" ${f('gold')}/><circle cx="28.500" cy="34" r="2.500" ${f('gold')}/>`,
    birthday: `${ground(24, 18)}<path d="M8 27a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v12a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" ${f('rose')}/><path d="M8 27a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v3c-3 0-3 3-5.500 3S31 30 28 30s-2.500 4-5 4-2.500-4-5-4-2.500 3-5 3-2.500-3-5-3z" ${f('paper')}/><rect x="22" y="13" width="4" height="10.500" rx="1.500" ${f('blue')}/><path d="M24 4c3 3 3.500 4.500 3.500 6a3.500 3.500 0 0 1-7 0c0-1.500 1-3.500 3.500-6z" ${f('sun')}/>`,
    waiting: `${ground()}<path d="M12 5h24v4H12zM12 39h24v4H12z" ${f('wood')}/><path d="M14.500 9h19c0 8-3 11-7 15 4 4 7 7 7 15h-19c0-8 3-11 7-15-4-4-7-7-7-15z" ${f('sky')}/><path d="M18 14.500h12c-1 3.500-3 5.500-6 8.500-3-3-5-5-6-8.500zM16.500 38c1-5 4-6.500 7.500-8 3.500 1.500 6.500 3 7.500 8z" ${f('sun')}/>`,
};

export const DESK_ICON_NAMES = Object.keys(ART);

export function deskIcon(name, extra = '') {
    const art = ART[name];
    if (!art) return '';
    return `<svg class="dk-ico${extra ? ` ${extra}` : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${art}</svg>`;
}

/** The gradients every drawing points at. */
export function deskIconDefs() {
    return `<svg id="dk-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs>${Object.entries(G).map(([name, [a, b, c]]) =>
        `<linearGradient id="dk-${name}" x1=".18" y1="0" x2=".72" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".46" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs></svg>`;
}

export function ensureDeskIcons() {
    if (typeof document === 'undefined' || document.getElementById('dk-defs')) return;
    document.body.insertAdjacentHTML('beforeend', deskIconDefs());
}

/** Draws the icon into every empty [data-dk-icon] seat inside `root`. */
export function fillDeskIcons(root) {
    ensureDeskIcons();
    root?.querySelectorAll('[data-dk-icon]:empty').forEach((seat) => { seat.innerHTML = deskIcon(seat.dataset.dkIcon); });
}
