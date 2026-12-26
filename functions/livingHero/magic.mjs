// functions/livingHero/magic.mjs: the living magic round a hero and the glow behind them, as shapes and places. Pure:
// the page moves them with CSS, the portrait paints them once.

const ROUND = 'M50 50m-40 0a40 40 0 1 0 80 0a40 40 0 1 0-80 0';
const DOT = 'M50 50m-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0';
/** parts: [path, its own colour (or nothing: the tone), 'line' width]. way: how it moves (element.css, .mg-…). */
export const MAGIC = {
    stars: { parts: [['M50 4 62 36 96 38 69 59 79 92 50 73 21 92 31 59 4 38 38 36Z']], tones: ['#ffd257', '#fff1b8', '#ffbf2e'], way: 'twinkle' },
    fireflies: { parts: [[DOT]], tones: ['#fff3a0', '#ffe066', '#d9ff8a'], way: 'wander', glow: true },
    butterflies: { wing: 'M48 52C40 20 14 8 6 22 0 36 14 52 34 54 16 58 12 78 24 86 38 92 48 74 48 58Z', body: 'M47 36h6v38q-3 6-6 0Z', tones: ['#ff9d5c', '#8fd0ff', '#f58ac0', '#ffd257', '#b9adff'], way: 'flutter', size: 1.7, few: 6 },
    planets: { parts: [[ROUND], ['M50 10a40 40 0 0 1 0 80C68 76 68 24 50 10Z', '#00000026'], ['M4 62C20 78 82 52 97 36 94 56 30 84 4 62Z', '#ffffffb8']], tones: ['#ff9d5c', '#8fd0ff', '#c9a2ff', '#ffe08a'], way: 'orbit', size: 1.25, count: 4 },
    comets: { parts: [[DOT]], tones: ['#ffd257'], way: 'trail', glow: true, runs: ['#ffd257', '#fff1b8'] },
    rainbow: { parts: [[DOT]], tones: ['#ff8fb4', '#ffb35c', '#ffe36e', '#9be27a', '#7fd0ff', '#b9a2ff'], way: 'trail', glow: true, runs: ['many', 'many'] },
    petals: { parts: [['M50 6C78 22 86 58 50 94 14 58 22 22 50 6Z']], tones: ['#ffb3cd', '#ff8fb4', '#ffd9e6'], way: 'fall' },
    leaves: { parts: [['M50 4C84 26 86 66 53 88L55 98H45L47 88C14 66 16 26 50 4Z'], ['M48.500 22h3V88h-3Z', '#00000022']], tones: ['#8fcf5a', '#f0a13a', '#e8762e', '#c5d65a'], way: 'fall' },
    feathers: { parts: [['M70 4C96 30 70 74 34 82L24 98 18 94 28 78C20 46 40 12 70 4Z'], ['M66 16 70 18 34 82 30 80Z', '#00000020']], tones: ['#ffffff', '#ffe9c4', '#dfe9ff'], way: 'fall', size: 1.25 },
    bubbles: { parts: [['M50 50m-42 0a42 42 0 1 0 84 0a42 42 0 1 0-84 0']], tones: ['#ffffff'], way: 'rise', hollow: true },
    snow: { parts: [['M46 6h8v18l12-9 5 6-17 13v11l10-6 3-21 8 1-2 15 15-9 4 7-15 8 14 6-3 7-20-8-10 6 10 6 20-8 3 7-14 6 15 8-4 7-15-9 2 15-8 1-3-21-10-6v11l17 13-5 6-12-9v18h-8V76l-12 9-5-6 17-13V55l-10 6-3 21-8-1 2-15-15 9-4-7 15-8-14-6 3-7 20 8 10-6-10-6-20 8-3-7 14-6-15-8 4-7 15 9-2-15 8-1 3 21 10 6V34L29 21l5-6 12 9Z']], tones: ['#ffffff', '#dff0ff'], way: 'fall' },
    embers: { parts: [['M50 6C58 32 84 44 76 70 71 88 58 95 50 95 34 95 22 82 24 66 27 48 46 40 50 6Z']], tones: ['#ffb52e', '#ff7a2e', '#ffe08a'], way: 'rise', glow: true },
    hearts: { parts: [['M50 90C10 60 4 40 10 25 18 6 42 8 50 28 58 8 82 6 90 25 96 40 90 60 50 90Z']], tones: ['#ff7aa2', '#ffb3cd', '#ff5c8a'], way: 'rise' },
    notes: { parts: [['M38 14 82 4V68a15 13 0 1 1-9-12V28L47 34V78a15 13 0 1 1-9-12Z']], tones: ['#ffffff', '#ffe08a', '#ffb3cd', '#bfe6ff'], way: 'rise' },
    letters: { kinds: [[['M14 90 50 10 86 90M28 62H72', '', 15]], [['M24 10V90H52C88 90 88 50 54 49 82 47 80 10 50 10Z', '', 15]], [['M84 24C64 2 18 6 18 50S64 98 84 76', '', 15]], [['M82 10H22V90H82M22 50H70', '', 15]]], tones: ['#ffe08a', '#ffffff', '#ffb3cd', '#bfe6ff'], way: 'rise', size: 0.95 },
    bolts: { parts: [['M60 2 16 56H44L34 98 84 40H54Z']], tones: ['#ffe36e', '#9fe8ff'], way: 'twinkle', glow: true },
    moons: { parts: [['M64 8A44 44 0 1 0 92 70 36 36 0 0 1 64 8Z']], tones: ['#ffe9a0', '#fff6d6', '#dfe6ff'], way: 'twinkle' },
    clovers: { parts: [['M50 50C20 52 6 34 18 20 32 8 48 24 50 50 52 24 68 8 82 20 94 34 80 52 50 50 80 48 94 66 82 80 68 92 52 76 50 50 48 76 32 92 18 80 6 66 20 48 50 50Z'], ['M49 52 56 98 48 98Z']], tones: ['#6fbf4a', '#9bd46a'], way: 'fall' },
    gems: { parts: [['M28 14H72L96 42 50 94 4 42Z'], ['M28 14H72L62 42H38Z', '#ffffff99'], ['M38 42H62L50 94Z', '#ffffff55']], tones: ['#63e0d0', '#ff7aa2', '#8fa2ff', '#ffd257'], way: 'twinkle' },
    // Out of the Mystic Market (boutique.mjs): one for every collection.
    paperplanes: { parts: [['M4 44 96 6 66 90 46 62Z'], ['M96 6 46 62 42 92 34 56Z', '#7f8fc466'], ['M96 6 34 56 4 44Z', '#ffffffb0']], tones: ['#ffffff', '#bfe0ff', '#ffe08a', '#ffc2d2'], way: 'wander', size: 1.35 },
    acorns: { parts: [['M22 44C22 74 38 90 50 97 62 90 78 74 78 44Z'], ['M12 46C10 22 34 14 50 14S90 22 88 46C70 54 30 54 12 46Z', '#7a4a28'], ['M46 16C44 8 48 3 56 2L60 8C54 9 53 12 54 16Z', '#5f3a20'], ['M30 52C31 66 36 76 42 82 37 72 36 62 37 53Z', '#ffffff66']], tones: ['#d99a4e', '#e8b05e', '#c98438'], way: 'fall', size: 1.1 },
    raindrops: { parts: [['M50 4C62 30 80 46 80 66A30 30 0 0 1 20 66C20 46 38 30 50 4Z'], ['M32 62C32 54 36 48 41 42 40 52 40 64 48 76 38 76 32 70 32 62Z', '#ffffffa0']], tones: ['#5ab4f0', '#8fd4ff', '#3f94e0'], way: 'fall' },
    snowmen: { parts: [['M50 50C72 50 86 62 86 76 86 92 70 97 50 97S14 92 14 76C14 62 28 50 50 50Z', '#e6f1ff'], ['M50 20A20 20 0 1 1 49.900 20Z'], ['M34 24H66V18H58V4H42V18H34Z', '#3f3a5c'], ['M50 40 70 45 50 48Z', '#f58a2a'], ['M41 35a3 3 0 1 0 .1 0ZM59 35a3 3 0 1 0 .1 0ZM50 66a3.500 3.500 0 1 0 .1 0ZM50 79a3.500 3.500 0 1 0 .1 0Z', '#3f3a5c'], ['M30 52C42 60 58 60 70 52L72 60C58 68 42 68 28 60Z', '#dc4540']], tones: ['#ffffff'], way: 'fall', size: 1.5, few: 7 },
    crystals: { parts: [['M50 2 70 34 60 96H40L30 34Z'], ['M50 2V96H40L30 34Z', '#ffffff80'], ['M22 46 34 60 32 94H20L10 62Z', '#bfe6ff'], ['M78 46 90 62 80 94H68L66 60Z', '#8fc8f4']], tones: ['#8fd4ff', '#b9c8ff', '#d6f2ff'], way: 'twinkle', glow: true, size: 1.2 },
    almond: { parts: [0, 72, 144, 216, 288].map((a) => { const t = (n, r) => { const w = ((a + n) * Math.PI) / 180; return `${(50 + Math.sin(w) * r).toFixed(1)} ${(50 - Math.cos(w) * r).toFixed(1)}`; }; return [`M50 50C${t(-52, 34)} ${t(-34, 54)} ${t(-8, 46)}L${t(0, 40)} ${t(8, 46)}C${t(34, 54)} ${t(52, 34)} 50 50Z`]; }).concat([['M50 40a10 10 0 1 0 .1 0Z', '#e8638f'], ['M50 45a5 5 0 1 0 .1 0Z', '#ffd257']]), tones: ['#ffc4d8', '#ffe2ec', '#ffa8c4'], way: 'fall', size: 1.2 },
    swallows: { parts: [['M50 40C62 22 80 14 98 16 84 26 74 38 66 52 62 60 58 66 60 84L50 70 40 84C42 66 38 60 34 52 26 38 16 26 2 16 20 14 38 22 50 40Z'], ['M50 34a9 11 0 1 0 .1 0Z', '#33406e'], ['M44 56C48 60 52 60 56 56L54 68H46Z', '#ffffffd0'], ['M46 38C48 42 52 42 54 38L52 46H48Z', '#dc6a4a']], tones: ['#4a5fa8', '#3f4f94', '#5f78c4'], way: 'wander', size: 1.5, few: 7 },
    bees: { parts: [['M44 36C28 6 8 14 14 30 18 42 34 44 46 42Z', '#ffffffc8'], ['M56 36C62 4 84 6 82 24 80 38 66 44 54 42Z', '#e4f4ffc8'], ['M50 36C74 36 88 48 88 62S74 88 50 88 14 76 14 62 26 36 50 36Z'], ['M38 38C32 50 32 74 38 86L48 88C42 74 42 50 48 36ZM60 37C56 50 56 74 60 87L70 84C66 72 66 52 70 40Z', '#3a2f33'], ['M22 54a4.500 4.500 0 1 0 .1 0Z', '#3a2f33'], ['M88 58 98 62 88 67Z', '#3a2f33']], tones: ['#ffc62e', '#ffd65c'], way: 'wander', size: 1.25, few: 7 },
    olive: { parts: [['M50 8C52 40 52 70 48 96', '#7a6a3a', 5], ['M50 30C34 32 20 24 14 8 32 6 46 14 50 30ZM51 46C68 48 82 38 88 22 70 20 56 30 51 46ZM50 64C34 66 20 58 12 44 30 40 44 48 50 64Z'], ['M62 58C72 58 78 68 76 78 74 86 62 88 57 80 52 72 54 60 62 58Z', '#5f6f2e'], ['M62 63C58 66 58 74 61 77Z', '#ffffff80']], tones: ['#9cb86a', '#b4c98a', '#86a552'], way: 'fall', size: 1.3 },
    seashells: { parts: [['M50 92 38 84C14 74 4 54 8 34 14 14 34 6 50 6S86 14 92 34C96 54 86 74 62 84Z'], ['M50 86 26 20 32 17ZM50 86 47 8H53ZM50 86 68 17 74 20ZM50 86 10 42 13 36ZM50 86 87 36 90 42Z', '#c85f6a50'], ['M38 82H62L66 94H34Z', '#ffffff90']], tones: ['#ffc2b0', '#ffe0c4', '#d8c4ff', '#ffb0c4'], way: 'rise', size: 1.15 },
    ghosts: { parts: [['M50 5C76 5 86 26 86 50V92C78 98 72 86 62 90S44 98 38 90 20 98 14 92V50C14 26 24 5 50 5Z'], ['M37 38a6 9 0 1 0 .1 0ZM63 38a6 9 0 1 0 .1 0Z', '#4a3a7a'], ['M44 62C46 72 54 72 56 62Z', '#4a3a7a'], ['M26 58a6 4 0 1 0 .1 0ZM74 58a6 4 0 1 0 .1 0Z', '#ffb0c8']], tones: ['#ffffff', '#e8e0ff'], way: 'wander', size: 1.5, few: 7 },
    gifts: { parts: [['M12 40H88V92H12Z'], ['M8 26H92V44H8Z'], ['M12 44H88V49H12Z', '#00000022'], ['M42 26H58V92H42Z', '#fff1b8'], ['M50 26C30 26 20 14 30 6 40 0 50 14 50 26ZM50 26C70 26 80 14 70 6 60 0 50 14 50 26Z', '#ffd257']], tones: ['#dc4540', '#3fa45a', '#4f94e0', '#a86ae0'], way: 'fall', size: 1.2 },
    fireworks: { parts: Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const at = (r) => `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`; return [`M${at(i % 2 ? 18 : 14)}L${at(i % 2 ? 34 : 46)}`, '', i % 2 ? 5 : 6.5]; }).concat([['M50 44a6 6 0 1 0 .1 0Z', '#ffffff']]), tones: ['#ffd257', '#ff7aa2', '#7fd0ff', '#b9a2ff', '#9be27a'], way: 'twinkle', glow: true, size: 1.7 },
    confetti: { kinds: [[['M20 34 64 18 80 60 36 78Z']], [['M50 26a24 24 0 1 0 .1 0Z']], [['M22 20C54 24 30 48 58 52S52 78 80 82', '', 13]], [['M50 12 88 78H12Z']]], tones: ['#ff6a9a', '#ffc42e', '#4fb0e0', '#8ed85f', '#a86ae0'], way: 'fall', size: 0.95 },
    eggs: { parts: [['M50 4C70 4 86 38 86 60 86 84 70 96 50 96S14 84 14 60C14 38 30 4 50 4Z'], ['M16 48 28 40 39 50 50 40 61 50 72 40 84 48 85 60 72 53 61 63 50 53 39 63 28 53 15 60Z', '#ffffffe0'], ['M30 74a5 5 0 1 0 .1 0ZM50 78a5 5 0 1 0 .1 0ZM70 74a5 5 0 1 0 .1 0Z', '#ffe08a']], tones: ['#e23b3f', '#f79ab8', '#7fc4e8', '#a8d66a', '#b79af0'], way: 'fall', size: 1.05 },
    ladybirds: { parts: [['M50 6C60 6 66 12 66 22H34C34 12 40 6 50 6Z', '#33283a'], ['M50 18C76 18 90 38 90 60S72 96 50 96 10 82 10 60 24 18 50 18Z'], ['M48 18H52V96H48Z', '#33283a'], ['M30 38a8 8 0 1 0 .1 0ZM70 38a8 8 0 1 0 .1 0ZM26 62a8 8 0 1 0 .1 0ZM74 62a8 8 0 1 0 .1 0ZM40 76a6 6 0 1 0 .1 0ZM60 76a6 6 0 1 0 .1 0Z', '#33283a']], tones: ['#e23b3f', '#f0562e'], way: 'wander', size: 1.0 },
    caps: { parts: [['M24 46V72C34 84 66 84 76 72V46Z', '#26347a'], ['M50 16 98 40 50 64 2 40Z'], ['M50 40C66 42 80 44 84 50V74', '#ffc93f', 4.500], ['M79 72H89L91 90H77Z', '#ffc93f']], tones: ['#4458b8', '#3a4aa4'], way: 'fall', size: 1.5, few: 8 }
};
/** Places round the hero, in percent of the picture; the size too. Never over the face. */
export const MAGIC_SPOTS = [[12, 30, 6.5], [87, 24, 7.5], [8, 58, 5], [93, 52, 5.5], [22, 12, 5], [76, 9, 5.5], [16, 80, 6], [86, 78, 6.5], [33, 5, 3.6], [96, 36, 3.8]];
const RINGS = [[14, 66, 6], [88, 60, 7], [26, 22, 4.6], [78, 16, 5.4]];
/** The path the comets and planets run on: a flat ring round the hero, x and y half sizes in percent. */
export const ORBIT = { x: 43, y: 11, at: 60 };

const svgUrl = (inner, defs = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${defs}</defs>${inner}</svg>`)}")`.replace(/"/g, '&quot;');
const lit = (tone) => `<linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="${tone}"/></linearGradient>`;
const drawn = (parts) => parts.map(([d, own, line]) => (line ? `<path d="${d}" fill="none" stroke="url(#g)" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="${own || 'url(#g)'}"/>`)).join('');
function file(m, i, tone = m.tones[i % m.tones.length]) {
    if (m.hollow) return svgUrl(`${drawn(m.parts)}<path d="M24 38Q30 20 47 18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`, '<radialGradient id="g"><stop offset=".62" stop-color="#fff" stop-opacity=".06"/><stop offset=".95" stop-color="#d9f4ff" stop-opacity=".75"/></radialGradient>');
    return svgUrl(drawn(m.kinds ? m.kinds[i % m.kinds.length] : m.parts), lit(tone));
}
/** One picture of a magic, for bursts and small buttons. */
export const magicPicture = (id, i = 0) => { const m = MAGIC[id]; return m.wing ? svgUrl(`<path d="${m.wing}" fill="url(#g)"/><path d="${m.wing}" fill="url(#g)" transform="matrix(-1 0 0 1 100 0)"/><path d="${m.body}" fill="#4a2d5c"/>`, lit(m.tones[i % m.tones.length])) : file(m, i); };
/** The magic as moving pieces. In front of the hero go only the halves of the rings that pass there (`front`). */
export function magicHtml(id, front = false) {
    const m = MAGIC[id]; if (!m) return ''; const f = front ? ' is-front' : '';
    if (m.way === 'orbit') return Array.from({ length: m.count }, (_, i) => `<i class="mo${f}" style="--i:${i};--n:${m.count};--s:${5.5 * m.size - (i % 2) * 2.2}%"><b><u style="background-image:${file(m, i)}"></u></b></i>`).join('');
    if (m.way === 'trail') return m.runs.map((tone, r) => Array.from({ length: 11 }, (_, i) => `<i class="mo mo-trail${r ? ' mo-back' : ''}${f}" style="--i:${i};--r:${r};--s:${(4.6 - i * 0.34).toFixed(2)}%;--o:${(1 - i * 0.082).toFixed(2)}"><b><u class="mg-glow" style="background-image:${file(m, i, tone === 'many' ? m.tones[Math.floor(i / 2) % m.tones.length] : tone)}"></u></b></i>`).join('')).join('');
    if (front) return '';
    return MAGIC_SPOTS.slice(0, m.few || 10).map(([x, y, s0], i) => { const s = s0 * (m.size || 1); const box = `left:${(x - s / 2).toFixed(2)}%;top:${(y - s / 2).toFixed(2)}%;width:${s.toFixed(2)}%;height:${s.toFixed(2)}%;--i:${i}`; if (m.wing) { const half = svgUrl(`<path d="${m.wing}" fill="url(#g)"/>`, lit(m.tones[i % m.tones.length])); return `<i class="mg mg-flutter" style="${box}"><b style="background-image:${half}"></b><b style="background-image:${half}"></b></i>`; } return `<i class="mg mg-${m.way}${m.glow ? ' mg-glow' : ''}" style="${box};background-image:${file(m, i)}"></i>`; }).join('');
}
function put(g, Shape, m, i, x, y, k, turn) {
    const tone = m.tones[i % m.tones.length]; g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); g.translate(-50, -50);
    if (m.glow) { const r = g.createRadialGradient(50, 50, 0, 50, 50, 110); r.addColorStop(0, `${tone}aa`); r.addColorStop(1, `${tone}00`); g.fillStyle = r; g.fillRect(-60, -60, 220, 220); }
    let ink; if (m.hollow) { ink = g.createRadialGradient(50, 50, 10, 50, 50, 42); ink.addColorStop(0.5, '#ffffff10'); ink.addColorStop(1, '#d9f4ffc0'); } else { ink = g.createLinearGradient(0, 0, 0, 60); ink.addColorStop(0, '#ffffff'); ink.addColorStop(1, tone); }
    if (m.wing) { const wing = new Shape(m.wing); g.fillStyle = ink; g.fill(wing); g.save(); g.translate(100, 0); g.scale(-1, 1); g.fill(wing); g.restore(); g.fillStyle = '#4a2d5c'; g.fill(new Shape(m.body)); }
    else for (const [d, own, line] of m.kinds ? m.kinds[i % m.kinds.length] : m.parts) { const shape = new Shape(d); if (line) { g.strokeStyle = ink; g.lineWidth = line; g.lineCap = g.lineJoin = 'round'; g.stroke(shape); } else { g.fillStyle = own || ink; g.fill(shape); } }
    g.restore();
}
export function paintMagic(g, id, px, Shape = globalThis.Path2D) {
    const m = MAGIC[id]; if (!m) return; const unit = px / 10000;
    if (m.way === 'trail') { m.runs.forEach((tone, r) => { for (let i = 11; i >= 0; i--) { const a = (r ? 5.9 : 2.75) + i * 0.085 * (r ? -1 : 1); const one = { ...m, tones: [tone === 'many' ? m.tones[Math.floor(i / 2) % m.tones.length] : tone] }; g.globalAlpha = 1 - i * 0.075; put(g, Shape, one, 0, ((50 + Math.cos(a) * ORBIT.x) / 100) * px, ((50 + r * 8 + Math.sin(a) * 26) / 100) * px, (8 - i * 0.5) * unit, 0); } }); g.globalAlpha = 1; return; }
    (m.way === 'orbit' ? RINGS : MAGIC_SPOTS.slice(0, m.few || 10)).forEach(([x, y, s], i) => put(g, Shape, m, i, (x / 100) * px, (y / 100) * px, s * (m.size || 1) * unit * 1.05, ((i * 47) % 60 - 30) * (Math.PI / 180) * (m.way === 'fall' ? 1 : 0.3)));
}

// ─── The glow behind the hero ────────────────────────────────────────────────
const TAU = Math.PI * 2;
/** ring: [picture, how many, distance, size]; distances of 1 = the edge of the glow. */
const AURA = {
    sun: { light: '#ffe9a0', rays: ['#ffd257', 16], spin: true }, moon: { light: '#cfd8ff', bands: [['#eef2ff', 0.74, 0.035], ['#b9c4ff', 0.84, 0.012]], ring: ['moons', 1, 0.79, 0.2] }, stars: { light: '#fff1b8', ring: ['stars', 12, 0.8, 0.15], spin: true },
    rainbow: { light: '#ffffff', bands: [['#ff8fa8', 0.93, 0.045], ['#ffb76e', 0.875, 0.045], ['#ffe58a', 0.82, 0.045], ['#a6e08a', 0.765, 0.045], ['#8fd0ff', 0.71, 0.045], ['#bda8ff', 0.655, 0.045]] },
    flame: { light: '#ffb35c', ring: ['embers', 18, 0.8, 0.24], out: true, spin: true }, frost: { light: '#dff3ff', petals: ['#c3e8ff', 8], spin: true }, leaves: { light: '#e4f5b8', ring: ['leaves', 20, 0.79, 0.19], lean: 1.2, spin: true }, hearts: { light: '#ffd3e0', ring: ['hearts', 12, 0.8, 0.15], out: true, spin: true },
    spell: { light: '#d9ccff', bands: [['#fff3c4', 0.93, 0.014], ['#ffd987', 0.89, 0.006], ['#ffd987', 0.67, 0.008]], ring: ['stars', 8, 0.78, 0.1], web: '#ffe6a8', spin: true }, galaxy: { light: '#b8a0ff', arms: ['#8fd0ff', '#ff9ad8', '#fff1b8'], spin: true }
};
export const auraSpins = (id) => Boolean(AURA[id]?.spin);
/** at: where its middle is and how far it reaches, as shares of the picture. */
export function paintAura(g, id, px, Shape = globalThis.Path2D, [cx, cy, reach] = [0.5, 0.5, 0.5]) {
    const a = AURA[id]; if (!a) return; const R = reach * px; g.save(); g.translate(cx * px, cy * px);
    const l = g.createRadialGradient(0, 0, 0, 0, 0, R); l.addColorStop(0, `${a.light}e6`); l.addColorStop(0.55, `${a.light}8c`); l.addColorStop(1, `${a.light}00`); g.fillStyle = l; g.fillRect(-R, -R, R * 2, R * 2);
    if (a.rays) { const [c, n] = a.rays; for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); const q = R * (i % 2 ? 0.82 : 1); const f = g.createLinearGradient(0, 0, 0, -q); f.addColorStop(0.3, `${c}d0`); f.addColorStop(1, `${c}00`); g.fillStyle = f; g.beginPath(); g.moveTo(-R * 0.045, 0); g.lineTo(-R * 0.1, -q); g.lineTo(R * 0.1, -q); g.lineTo(R * 0.045, 0); g.fill(); g.restore(); } }
    if (a.petals) { const [c, n] = a.petals; for (let i = 0; i < n * 2; i++) { g.save(); g.rotate((i / n / 2) * TAU); const q = R * (i % 2 ? 0.74 : 0.95); const w = R * (i % 2 ? 0.06 : 0.1); g.globalAlpha = i % 2 ? 0.7 : 0.9; const f = g.createLinearGradient(0, -R * 0.3, 0, -q); f.addColorStop(0, `${c}20`); f.addColorStop(0.7, c); f.addColorStop(1, '#ffffff'); g.fillStyle = f; g.beginPath(); g.moveTo(0, -R * 0.25); g.lineTo(-w, -q * 0.76); g.lineTo(0, -q); g.lineTo(w, -q * 0.76); g.fill(); g.restore(); } }
    for (const [c, r, w] of a.bands || []) { g.strokeStyle = c; g.globalAlpha = 0.85; g.lineWidth = w * R; g.beginPath(); g.arc(0, 0, r * R, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (a.web) { g.strokeStyle = a.web; g.globalAlpha = 0.7; g.lineWidth = R * 0.008; for (const s of [0, 1]) { g.beginPath(); for (let i = 0; i < 4; i++) { const t = ((i * 3 + s * 1.5) / 12) * TAU + (s ? TAU / 8 - (1.5 / 12) * TAU : 0); const x = Math.cos(t) * R * 0.89; const y = Math.sin(t) * R * 0.89; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.stroke(); } g.globalAlpha = 1; }
    if (a.arms) { for (let s = 0; s < 3; s++) for (let i = 0; i < 46; i++) { const t = (s / 3) * TAU + i * 0.062; const r = R * (0.36 + i * 0.0125); const q = R * (0.012 + 0.02 * Math.abs(Math.sin(i * 1.7))); g.globalAlpha = 0.95 - i * 0.012; g.fillStyle = i % 5 === 0 ? '#ffffff' : a.arms[(i + s) % 3]; g.beginPath(); g.arc(Math.cos(t) * r + Math.sin(i * 5) * R * 0.025, Math.sin(t) * r + Math.cos(i * 7) * R * 0.025, q, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (a.ring) { const [what, n, r, size] = a.ring; const m = { ...MAGIC[what], glow: false }; for (let i = 0; i < n; i++) { const t = (i / n) * TAU - Math.PI / 2 + (n === 1 ? 0.75 : 0); put(g, Shape, m, i, Math.cos(t) * r * R, Math.sin(t) * r * R, (size * R * (n > 8 && i % 2 ? 0.8 : 1)) / 100, (a.out ? t + Math.PI / 2 : n === 1 ? 0 : t) + (a.lean || 0)); } }
    g.restore();
}
