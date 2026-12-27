/**
 * Small storybook drawings for the Class Chronicle and the Hero's Chronicle, one 48x48 box each.
 * They use the light-and-shade gradients of ui/deskIcons.mjs (call ensureDeskIcons() once), so
 * there is no outline and no icon font.
 *
 *   growIcon('water')               a drawing by its own name
 *   growIcon('fa-hand-holding-heart') the names stored in the note themes, techniques and signals
 *                                   (features/*.mjs) keep working: ALIAS points each at a drawing
 */
const f = (name) => `fill="url(#dk-${name})"`;
const paper = `${f('paper')} stroke="#c9a565" stroke-width=".8"`;
const ground = (cx = 24, rx = 14, cy = 43.4) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="2.5" fill="#2b1a4a" opacity=".15"/>`;
const glow = (d, o = 0.55) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
const line = (d, c, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const tube = (d, g, w) => `<path d="${d}" fill="none" stroke="url(#dk-${g})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const STAR = 'M24 5.500l5.4 11.2 12.3 1.6-9 8.5 2.2 12.200L24 33.1 13.1 39l2.2-12.2-9-8.5 12.3-1.600z';
const child = (cx, cy, r, hair, shirt) => `<path d="M${cx - r * 1.7} ${cy + r * 3.2}q0-${r * 2.2} ${r * 1.7}-${r * 2.2}t${r * 1.7} ${r * 2.2}z" ${f(shirt)}/><circle cx="${cx}" cy="${cy}" r="${r}" ${f('skin')}/><path d="M${cx - r * 1.050} ${cy}q0-${r * 1.2} ${r * 1.050}-${r * 1.2}t${r * 1.050} ${r * 1.2}q-${r * 0.9}-${r * 0.7}-${r * 1.050}-${r * 0.7}t-${r * 1.050} ${r * 0.7}z" ${f(hair)}/>`;
const puff = (g, dy = 0) => `<path transform="translate(0 ${dy})" d="M13 31a8 8 0 0 1 .6-16A11 11 0 0 1 34.5 13 9 9 0 0 1 35 31z" ${f(g)}/><path transform="translate(0 ${dy})" d="M12 19.500a5 5 0 0 1 4-2.5 8 8 0 0 1 9-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>`;

const ART = {
    up: `${ground()}<rect x="7" y="29" width="8" height="13" rx="2.5" ${f('teal')}/><rect x="19" y="22" width="8" height="20" rx="2.5" ${f('teal')}/><rect x="31" y="15" width="8" height="27" rx="2.5" ${f('teal')}/>${tube('M7 19L20 11 38 5', 'sun', 4)}<path d="M33 2l9 1.5-5 8z" ${f('sun')}/>`,
    down: `${ground()}<rect x="7" y="15" width="8" height="27" rx="2.5" ${f('sky')}/><rect x="19" y="24" width="8" height="18" rx="2.5" ${f('sky')}/><rect x="31" y="32" width="8" height="10" rx="2.5" ${f('sky')}/>${tube('M8 6l13 8 16 10', 'red', 4)}<path d="M41 17l1 11-10-2z" ${f('red')}/>`,
    bag: `${ground()}<path d="M17 12a7 7 0 0 1 14 0" fill="none" stroke="#1f4ea8" stroke-width="3"/><path d="M10 22c0-8 5-12 14-12s14 4 14 12v17a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" ${f('blue')}/><rect x="14" y="27" width="20" height="13" rx="3.5" ${f('sun')}/><path d="M14 31h20" stroke="#a86207" stroke-width="1.4" opacity=".6"/>${glow('M14 20c1-5 4-7 8-7-3 2-4 4-5 8z')}`,
    battery: `${ground()}<rect x="5" y="14" width="34" height="21" rx="6" ${f('steel')}/><rect x="39" y="20" width="5" height="9" rx="2" ${f('steel')}/><rect x="9" y="18" width="26" height="13" rx="3" fill="#53607c" opacity=".55"/><rect x="9" y="18" width="8" height="13" rx="3" ${f('red')}/>${glow('M9 16h26a3 3 0 0 1 2 1H7a3 3 0 0 1 2-1z', 0.8)}`,
    moon: `<path d="M31 6a19 19 0 1 0 11 27A16 16 0 0 1 31 6z" ${f('sun')}/>${glow('M15 13a16 16 0 0 0-4 20 19 19 0 0 1 8-22z', 0.5)}<path transform="translate(35 15) scale(.2) translate(-24 -23)" d="${STAR}" ${f('paper')}/>`,
    bolt: `${ground(23, 9)}<path d="M29 3L10 26h11l-4 18 21-25H26z" ${f('sun')}/>${glow('M27 7L14 24h5z', 0.6)}`,
    book: `${ground(24, 18)}<path d="M4 12c8-3 15-2 20 2v27c-5-4-12-5-20-2z" ${paper}/><path d="M44 12c-8-3-15-2-20 2v27c5-4 12-5 20-2z" ${paper}/><path d="M24 14v27c-2-1.7-4-2.7-6.5-3.200V11.200c2.5.4 4.7 1.3 6.5 2.800z" fill="#b98a4a" opacity=".28"/>${line('M9 18c4-.8 7-.4 10 .8M9 24c4-.8 7-.4 10 .8M39 18c-4-.8-7-.4-10 .8M39 24c-4-.8-7-.4-10 .8', '#b98f55', 1.7)}<path d="M31 11h6v13l-3-3-3 3z" ${f('red')}/>`,
    box: `${ground(24, 17)}<rect x="8" y="18" width="32" height="24" rx="3" ${f('wood')}/><rect x="5" y="10" width="38" height="10" rx="3" ${f('gold')}/><rect x="17" y="25" width="14" height="6" rx="3" ${f('paper')}/>${glow('M8 12h32v2H8z', 0.55)}`,
    target: `${ground()}<circle cx="22" cy="24" r="18" ${f('red')}/><circle cx="22" cy="24" r="12.5" ${f('paper')}/><circle cx="22" cy="24" r="7" ${f('red')}/>${tube('M22 24L37 10', 'wood', 3)}<path d="M35 12l1-7 5-3 1 5 5 1-4 5z" ${f('sun')}/>`,
    calendar: `${ground()}<rect x="7" y="8" width="34" height="34" rx="6" ${paper}/><path d="M7 14a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v6H7z" ${f('rose')}/>${tube('M16 5v7M32 5v7', 'steel', 3.5)}<circle cx="16" cy="27" r="2.6" ${f('sky')}/><circle cx="24" cy="27" r="2.6" ${f('sky')}/><circle cx="32" cy="27" r="2.6" ${f('sun')}/><circle cx="16" cy="35" r="2.6" ${f('sky')}/><circle cx="24" cy="35" r="2.6" ${f('green')}/>`,
    board: `${ground(24, 18)}<rect x="4" y="6" width="40" height="28" rx="4" ${f('wood')}/><rect x="7.5" y="9.5" width="33" height="21" rx="2" ${f('teal')}/>${line('M13 16h13M13 22h20', '#eafff6', 2.2, 0.9)}<path d="M17 34h4l-3 9h-4zM27 34h4l3 9h-4z" ${f('wood')}/>`,
    clipboard: `${ground()}<rect x="8" y="8" width="32" height="35" rx="5" ${f('wood')}/><rect x="12" y="13" width="24" height="26" rx="2" ${paper}/><rect x="17" y="4" width="14" height="9" rx="4" ${f('steel')}/>${line('M15.5 21l2 2 3.5-4M15.5 31l2 2 3.5-4', '#23713a', 2.2)}${line('M25 21.500h8M25 31.500h8', '#b98f55', 2)}`,
    clock: `${ground()}<circle cx="24" cy="24" r="18" ${f('gold')}/><circle cx="24" cy="24" r="14" ${f('paper')}/>${line('M24 15v9l6 4', '#3c4596', 2.8)}<circle cx="24" cy="24" r="2.2" ${f('red')}/>${glow('M11 19a14 14 0 0 1 9-8l-1-2.500a17 17 0 0 0-10 9z', 0.6)}`,
    cloud: `${ground(24, 14, 41)}${puff('sky', 5)}`,
    rain: `${puff('steel', -2)}${tube('M16 34l-2 6M25 34l-2 8M34 34l-2 6', 'blue', 3.6)}`,
    speech: `${ground(20, 12)}<path d="M10 7h22a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H20l-9 9v-9h-1a7 7 0 0 1-7-7V14a7 7 0 0 1 7-7z" ${f('blue')}/><circle cx="13" cy="19" r="2.5" fill="#fff"/><circle cx="21" cy="19" r="2.5" fill="#fff"/><circle cx="29" cy="19" r="2.5" fill="#fff"/><path d="M37 22a6 6 0 0 1 8 5v5a6 6 0 0 1-5 6v5l-6-5h-5a6 6 0 0 1-5-4h8a5 5 0 0 0 5-5z" ${f('sun')}/>${glow('M10 9.500h22a5 5 0 0 1 4 2H6a5 5 0 0 1 4-2z', 0.45)}`,
    crown: `${ground(24, 15)}<path d="M5 15l10 8 9-15 9 15 10-8-4 24H9z" ${f('gold')}/><path d="M9 35h30l-.8 5H9.800z" ${f('red')}/><circle cx="5.5" cy="14" r="3" ${f('sun')}/><circle cx="24" cy="7" r="3" ${f('sun')}/><circle cx="42.5" cy="14" r="3" ${f('sun')}/><circle cx="24" cy="29" r="3" ${f('blue')}/>`,
    path: `${ground()}${tube('M11 34C11 18 24 30 24 19S37 22 37 11', 'sky', 4)}<circle cx="11" cy="35" r="6" ${f('green')}/><circle cx="24" cy="22" r="5" ${f('sun')}/><circle cx="37" cy="11" r="6.5" ${f('red')}/>`,
    door: `${ground()}<path d="M10 42V12a8 8 0 0 1 8-8h12a8 8 0 0 1 8 8v30z" ${f('wood')}/><path d="M14 42V13a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v29z" ${f('sun')}/><path d="M14 42V13a5 5 0 0 1 5-5l10 6v32z" ${f('teal')}/><circle cx="25" cy="29" r="1.8" ${f('gold')}/>`,
    envelope: `${ground(24, 17)}<path d="M6 19L24 6l18 13v20a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" ${f('gold')}/><path d="M11 13h26v18H11z" ${paper}/>${line('M16 18h16M16 23h11', '#b98f55', 2)}<path d="M6 20l18 13 18-13v19a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" ${f('sun')}/>${line('M8 40l12-10M40 40L28 30', '#a86207', 1.4, 0.5)}`,
    eye: `<path d="M3 24C9 14 16 10 24 10s15 4 21 14c-6 10-13 14-21 14S9 34 3 24z" ${f('paper')} stroke="#c9b48a" stroke-width=".8"/><circle cx="24" cy="24" r="10.5" ${f('teal')}/><circle cx="24" cy="24" r="5" fill="#1c2a4a"/><circle cx="20.5" cy="20" r="2.8" fill="#fff"/>`,
    fire: `${ground(24, 11)}<path d="M25 3c2 8 13 12 13 25 0 9-6 15-14 15S10 37 10 28c0-6 3-9 5-13 1 4 3 5 5 5 2-6 1-11 5-17z" ${f('red')}/><path d="M25 18c1 5 7 7 7 14 0 6-3.5 9-8 9s-8-3-8-8c0-4 2-5 3-8 1 2 2 3 3 3 1-4 1-7 3-10z" ${f('sun')}/>`,
    flag: `${ground(16, 9)}${tube('M11 5l.6 38', 'wood', 3.6)}<path d="M13 7c9-5 15 4 27 0-3 6-3 11 0 18-12 4-18-5-27 0z" ${f('red')}/>${glow('M13 9c9-4 15 4 24 1l-1 3c-9 2-15-5-23-1z', 0.45)}`,
    letters: `${ground(24, 17)}<rect x="4" y="13" width="24" height="26" rx="6" ${f('blue')}/><rect x="23" y="7" width="21" height="23" rx="6" ${f('sun')}/>${line('M10.5 33L16 19l5.5 14M12.5 28.500h7', '#fff', 3)}${line('M30 12v13M30 18.500c2-3 8-3 8 1.500s-6 5-8 2', '#7a4304', 2.7)}`,
    hand: `${ground()}<path d="M15 26V11a3 3 0 0 1 6 0v10V7a3 3 0 0 1 6 0v14-11a3 3 0 0 1 6 0v13-7a2.7 2.7 0 0 1 5.5 0v14c0 8-5 13-12 13-6 0-9-2-12-7L8 27c-1.5-3 2-5 4-3z" ${f('skin')}/>${line('M21 21v3M27 21v3M33 22v2', '#c27f52', 1.5, 0.7)}<path d="M17 36h19l-1 7H19z" ${f('violet')}/>`,
    water: `${ground(22, 14)}<path d="M9 20h22v19a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z" ${f('teal')}/><path d="M12 20c0-12 16-12 16 0" fill="none" stroke="url(#dk-teal)" stroke-width="3.4"/><path d="M30 35L39 16l4 2-9 21z" ${f('teal')}/><path d="M36 14l11 5-2 3-11-5z" ${f('gold')}/>${glow('M12 22h4v17h-2a2 2 0 0 1-2-2z', 0.5)}<circle cx="44" cy="28" r="1.7" ${f('blue')}/><circle cx="41" cy="33" r="1.7" ${f('blue')}/><circle cx="46" cy="35" r="1.7" ${f('blue')}/>`,
    heart: `${ground(24, 10)}<path d="M24 41C10 31 5 24 5 16.500A9.5 9.5 0 0 1 24 13a9.5 9.5 0 0 1 19 3.500C43 24 38 31 24 41z" ${f('rose')}/><path d="M10 18c0-4 2-6 5-6.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>`,
    sparkles: `<path d="M20 5c2 11 5 14 15 16-10 2-13 5-15 17-2-12-5-15-15-17C15 19 18 16 20 5z" ${f('sun')}/><path d="M38 3c.8 5 2 6 7 7-5 1-6.2 2-7 7-.8-5-2-6-7-7 5-1 6.2-2 7-7z" ${f('violet')}/><path d="M37 30c.8 5 2 6.5 7 7.5-5 1-6.2 2-7 7-.8-5-2-6-7-7 5-1 6.2-2.5 7-7.500z" ${f('rose')}/>`,
    people: `${ground(24, 18)}${child(15, 17, 7, 'wood', 'blue')}${child(34, 20, 6.3, 'gold', 'rose')}`,
    group: `${ground(24, 19)}${child(11, 19, 5.5, 'gold', 'teal')}${child(37, 19, 5.5, 'wood', 'rose')}${child(24, 17, 7, 'clay', 'violet')}`,
    one: `${ground()}${child(24, 15, 9, 'wood', 'blue')}`,
    ears: `${ground()}<path d="M9 28V23a15 15 0 0 1 30 0v5" fill="none" stroke="url(#dk-night)" stroke-width="4.5"/><rect x="5" y="24" width="11" height="17" rx="5" ${f('violet')}/><rect x="32" y="24" width="11" height="17" rx="5" ${f('violet')}/>${glow('M8 28c0-1.5 1-2 2-2v12c-1 0-2-1-2-2z', 0.6)}${glow('M35 28c0-1.5 1-2 2-2v12c-1 0-2-1-2-2z', 0.6)}`,
    house: `${ground(24, 17)}<path d="M9 21L24 9l15 12v18a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" ${paper}/><path d="M4.5 23L22 7.500a3 3 0 0 1 4 0L43.5 23l-3 3L24 12 7.5 26z" ${f('red')}/><path d="M20 42V32a4 4 0 0 1 8 0v10z" ${f('wood')}/><rect x="31" y="27" width="5" height="6" rx="1" ${f('sun')}/>`,
    leaf: `<path d="M42 5C20 5 7 14 7 29c0 8 5 12 11 12C34 41 41 26 42 5z" ${f('green')}/>${line('M5 44C13 31 22 21 34 13', '#eaffd0', 2.4, 0.85)}${line('M15 31v-9M22 24v-8M18 28h9M25 21h9', '#eaffd0', 1.6, 0.6)}`,
    bulb: `<path d="M24 3a14 14 0 0 1 8 25.500c-1.5 1.2-2 2.5-2 4.500H18c0-2-.5-3.3-2-4.500A14 14 0 0 1 24 3z" ${f('sun')}/><rect x="17.5" y="33" width="13" height="4.5" rx="2.2" ${f('steel')}/><rect x="19" y="38.5" width="10" height="4.5" rx="2.2" ${f('steel')}/>${glow('M15 16a9 9 0 0 1 7-8c-3 3-4 6-4 10z', 0.8)}${line('M20 19l4 4 4-4M24 23v9', '#c57a0c', 1.8, 0.8)}`,
    glass: `${ground(28, 12)}${tube('M29 29l12 12', 'wood', 7)}<circle cx="19" cy="19" r="15" ${f('gold')}/><circle cx="19" cy="19" r="11" ${f('sky')}/>${glow('M11 18a8 8 0 0 1 7-7c-3 2-4 4-4 8z', 0.9)}`,
    mask: `${ground(24, 14)}<path d="M8 9c10 4 22 4 32 0 2 18-4 33-16 33S6 27 8 9z" ${f('violet')}/>${line('M15 21q3-3 6 0M27 21q3-3 6 0', '#fff', 2.8)}<path d="M15 28q9 6 18 0-2 9-9 9t-9-9z" fill="#fff"/>${glow('M10 12c4 1.5 8 2.5 11 2.5-5 1-9 .5-11-.5z', 0.6)}`,
    medal: `${ground(24, 11)}<path d="M13 4h9l5 16h-8zM35 4h-9l-5 16h8z" ${f('blue')}/><circle cx="24" cy="29" r="13" ${f('gold')}/><path transform="translate(24 29) scale(.42) translate(-24 -23)" d="${STAR}" ${f('paper')}/>`,
    mountain: `${ground(24, 20, 41)}<circle cx="35" cy="12" r="6" ${f('sun')}/><path d="M16 11L2 40h30z" ${f('night')}/><path d="M32 20L18 40h28z" ${f('blue')}/><path d="M16 11l-5 10 4-2 3 4 3-2z" fill="#fff"/><path d="M32 20l-4 6 4-1 4 3z" fill="#fff" opacity=".9"/>`,
    palette: `${ground()}<path d="M24 6c12 0 20 7 20 16 0 7-5 9-10 8-4-1-6 2-4 5 2 4-1 7-6 7C12 42 4 34 4 24S12 6 24 6z" ${f('wood')}/><circle cx="14" cy="22" r="3.8" ${f('red')}/><circle cx="21" cy="14" r="3.8" ${f('sun')}/><circle cx="31" cy="14" r="3.8" ${f('green')}/><circle cx="36" cy="22" r="3.5" ${f('blue')}/><circle cx="15" cy="32" r="3.5" ${f('violet')}/>`,
    quill: `${ground(20, 12)}<path d="M41 4C28 6 17 15 13 30l-3 11 4-7c9 0 15-3 18-9l-5 .5c4-2 7-4.5 9-9l-4 .5C37 13 40 9 41 4z" ${f('blue')}/>${line('M38 8C28 14 19 22 11.5 38', '#fff', 1.7, 0.85)}<path d="M8 44l2.2-9 4 1.700z" ${f('gold')}/>`,
    apart: `${ground(24, 19)}${child(10, 17, 6, 'wood', 'red')}${child(38, 17, 6, 'gold', 'blue')}${line('M24 9v30', '#8494ae', 2.4).replace('/>', ' stroke-dasharray="1 6"/>')}`,
    shoe: `${ground(24, 18, 40)}<path d="M5 15c5 3 9 2 12-2l11 11c3 3 7 4 12 4 3 0 4 2 4 5v4H5z" ${f('red')}/><path d="M4 34h40v2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" ${f('paper')} stroke="#c9b48a" stroke-width=".6"/>${line('M19 19l4-3M23 23l4-3M27 26l3-3', '#fff', 2)}`,
    repeat: `${tube('M9 26a15 15 0 0 1 26-11', 'teal', 5)}<path d="M39 6l1 13-12-3z" ${f('teal')}/>${tube('M39 22a15 15 0 0 1-26 11', 'sun', 5)}<path d="M9 42L8 29l12 3z" ${f('sun')}/>`,
    rocket: `<path d="M12 30c-5 2-6 8-6 12 4 0 10-1 12-6z" ${f('sun')}/><path d="M13 21l-8 5 7 4zM27 35l-5 8-4-7z" ${f('blue')}/><path d="M42 5c-15 0-24 9-30 23l8 8C34 30 43 21 42 5z" ${f('red')}/><path d="M42 5c-5 0-9 1-12.5 2.800L39.5 17.500C41.5 14 42.2 10 42 5z" ${f('paper')}/><circle cx="28" cy="20" r="4.5" ${f('sky')}/>`,
    lantern: `${ground(24, 11, 45)}${tube('M24 3a3.500 3.500 0 1 1-.1 0', 'gold', 2.4)}<path d="M24 9c3 0 5 4 13 8 1.600 1 1 3-1 3H12c-2 0-2.600-2-1-3 8-4 10-8 13-8z" ${f('gold')}/><path d="M14 20h20c5 6 5 13 0 19H14c-5-6-5-13 0-19z" ${f('sun')}/><path d="M24 24c4 4 5 6 5 8.500a5 5 0 0 1-10 0C19 30 20 28 24 24z" ${f('red')}/><path d="M24 29c2 2 2.300 3 2.300 4.200a2.300 2.300 0 0 1-4.600 0C21.700 32 22 31 24 29z" fill="#fff3b8"/><path d="M14 20c-5 6-5 13 0 19h3c-4-6-4-13 0-19zM34 20c5 6 5 13 0 19h-3c4-6 4-13 0-19zM13 38h22l-2.500 5h-17z" ${f('gold')}/>`,
    sprout: `${ground(24, 13)}<path d="M11 42c1-7 6-10 13-10s12 3 13 10z" ${f('wood')}/>${tube('M23.5 35C25 28 23 23 24.5 16', 'green', 3.4)}<path d="M24 21C12 22 7 16 6 7c11-1 18 4 18 14z" ${f('green')}/><path d="M24 17c0-8 6-13 18-12 0 9-6 15-18 15z" ${f('green')}/>${line('M11 11c5 2 9 5 12 9M37 9c-5 2-9 4-12 8', '#eaffd0', 1.5, 0.7)}`,
    sign: `${ground(24, 9)}${tube('M24 5l.6 38', 'wood', 4)}<path d="M9 9h26l6 5-6 5H9z" ${f('gold')}/><path d="M39 23H15l-6 5 6 5h24z" ${f('teal')}/>${glow('M9 10h25l2 1.800H9z', 0.5)}`,
    star: `${ground(24, 11)}<path d="${STAR}" ${f('sun')}/>${glow('M24 5.500l5.4 11.2-5.4 6.3-5.4-6.300z', 0.5)}`,
    sun: `${tube('M24 3v5M24 40v5M3 24h5M40 24h5M9 9l3.5 3.500M35.5 35.500L39 39M39 9l-3.5 3.500M12.5 35.500L9 39', 'gold', 3.8)}<circle cx="24" cy="24" r="12" ${f('sun')}/>${glow('M15 21a9 9 0 0 1 8-7c-3 2-5 4-5 8z', 0.75)}`,
    scale: `${ground(24, 11)}${tube('M24 8l.6 33', 'gold', 3.4)}${tube('M9 13q15-1.5 30 0', 'gold', 3.2)}<path d="M9 14L3 28h12zM39 14l-6 14h12z" fill="none" stroke="#c57a0c" stroke-width="1.2"/><path d="M2 28h14a7 6 0 0 1-14 0zM32 28h14a7 6 0 0 1-14 0z" ${f('sun')}/><rect x="15" y="39" width="18" height="4" rx="2" ${f('gold')}/>`,
    buoy: `${ground()}<circle cx="24" cy="24" r="14" fill="none" stroke="url(#dk-paper)" stroke-width="9"/><g fill="none" stroke="url(#dk-red)" stroke-width="9"><path d="M17 11.900a14 14 0 0 1 14 0M36.1 17a14 14 0 0 1 0 14M31 36.100a14 14 0 0 1-14 0M11.9 31a14 14 0 0 1 0-14"/></g>`,
    horn: `${ground(22, 13)}<path d="M6 19h9l19-11v32L15 30H6a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z" ${f('sun')}/><path d="M12 30h8l2 11h-7z" ${f('gold')}/><ellipse cx="34" cy="24" rx="4.5" ry="16" ${f('red')}/>${line('M42 17q3 7 0 14', '#e0484a', 3)}`,
    layers: `${ground()}<path d="M24 24l19 8-19 9-19-9z" ${f('green')}/><path d="M24 15l19 8-19 9-19-9z" ${f('sun')}/><path d="M24 6l19 8-19 9L5 14z" ${f('blue')}/>`,
    pages: `${ground()}<rect x="7" y="5" width="25" height="32" rx="4" ${f('sky')}/><rect x="15" y="11" width="26" height="32" rx="4" ${paper}/>${line('M20 20h16M20 26h16M20 32h10', '#b98f55', 2)}`,
    send: `<path d="M44 4L3 21l13 6z" ${f('sky')}/><path d="M44 4L16 27l3 15 7-10z" ${f('blue')}/><path d="M44 4L22 29.5 36 38z" ${f('paper')}/>`,
    orb: `${ground(24, 12)}<path d="M13 37h22l3 6H10z" ${f('gold')}/><circle cx="24" cy="21" r="17" ${f('violet')}/><path d="M13 26c4-5 8 2 12-3s7-2 11 1a13 13 0 0 1-23 2z" fill="#ff9fe0" opacity=".5"/><path d="M13 18a11 11 0 0 1 9-9" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/><path transform="translate(28 18) scale(.18) translate(-24 -23)" d="${STAR}" fill="#fff"/>`,
    bookmark: `${ground(24, 11)}<path d="M12 5h24a2 2 0 0 1 2 2v36L24 33 10 43V7a2 2 0 0 1 2-2z" ${f('gold')}/>${glow('M14 7h5v27l-5 4z', 0.45)}`,
    cap: `${ground()}<path d="M12 21v11c5 6 19 6 24 0V21z" ${f('blue')}/><path d="M24 7l22 10-22 11L2 17z" ${f('night')}/>${line('M24 17l16 4v12', '#f8c63c', 2)}<circle cx="40" cy="35" r="3" ${f('gold')}/>`,
    tool: `<path d="M6 38L29 15l5 5-23 23a3.5 3.5 0 0 1-5-5z" ${f('violet')}/><path d="M29 15l3-3 5 5-3 3z" ${f('paper')}/><path transform="translate(37 10) scale(.36) translate(-24 -23)" d="${STAR}" ${f('sun')}/><path transform="translate(18 10) scale(.16) translate(-24 -23)" d="${STAR}" ${f('rose')}/>`
};

const ALIAS = {
    'arrow-trend-up': 'up', 'arrow-up-long': 'up', 'chart-line': 'up', 'chart-simple': 'up', 'arrow-trend-down': 'down',
    'bag-shopping': 'bag', 'battery-quarter': 'battery', bed: 'moon', 'book-open': 'book', 'book-reader': 'book', 'book-open-reader': 'book',
    'box-archive': 'box', bullseye: 'target', 'calendar-week': 'calendar', 'calendar-xmark': 'calendar', 'calendar-check': 'calendar',
    'chalkboard-user': 'board', 'clipboard-check': 'clipboard', 'list-check': 'clipboard', 'file-circle-question': 'clipboard',
    'cloud-rain': 'rain', 'comment-dots': 'speech', comments: 'speech', reply: 'speech', copy: 'pages', 'diagram-project': 'path',
    'door-open': 'door', 'door-closed': 'door', 'envelope-open-text': 'envelope', 'envelope-open': 'envelope', 'eye-slash': 'eye',
    font: 'letters', 'spell-check': 'letters', language: 'letters', 'hand-holding-droplet': 'water', water: 'water', 'hand-holding-heart': 'heart',
    'hand-sparkles': 'sparkles', 'wand-magic-sparkles': 'sparkles', 'hands-holding-child': 'people', handshake: 'people', 'user-group': 'people',
    'people-group': 'group', users: 'group', user: 'one', 'user-secret': 'mask', headphones: 'ears', 'house-chimney-crack': 'house',
    wind: 'leaf', lightbulb: 'bulb', 'magnifying-glass': 'glass', 'masks-theater': 'mask', 'ranking-star': 'medal', 'mountain-sun': 'mountain',
    'pen-nib': 'quill', 'feather-pointed': 'quill', 'people-arrows': 'apart', 'arrows-left-right': 'apart', 'person-running': 'shoe',
    'person-walking': 'shoe', seedling: 'sprout', 'signs-post': 'sign', 'scale-unbalanced': 'scale', 'scale-balanced': 'scale',
    'life-ring': 'buoy', 'universal-access': 'buoy', 'volume-high': 'horn', 'layer-group': 'layers', 'graduation-cap': 'cap'
};

export const GROW_ICON_NAMES = Object.keys(ART);

/** True when a stored icon name has its own drawing (tested for every theme, technique and signal). */
export const hasGrowIcon = (name) => { const key = String(name || '').replace(/^fa-/, ''); return !!(ART[key] || ART[ALIAS[key]]); };

export function growIcon(name, extra = '') {
    const key = String(name || '').replace(/^fa-/, '');
    const art = ART[key] || ART[ALIAS[key]] || ART.sprout;
    return `<svg class="dk-ico${extra ? ` ${extra}` : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${art}</svg>`;
}

/** Plain strokes for controls (close, back, open, tick): they take the button's own colour. */
const MARKS = { back: 'M15 5l-7 7 7 7', go: 'M9 5l7 7-7 7', check: 'M5 12.500l5 5L19.5 7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', down: 'M5 9l7 7 7-7' };
export const growMark = (name) => `<svg class="gm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${MARKS[name] || MARKS.go}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Markup that cannot call growIcon itself (templates/modals/hero.js) leaves <span data-gi="quill"></span>. */
export function fillGrowIcons(root) {
    root?.querySelectorAll('[data-gi]:empty').forEach((seat) => {
        seat.setAttribute('aria-hidden', 'true');
        seat.innerHTML = growIcon(seat.dataset.gi);
    });
}
