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
    gems: { parts: [['M28 14H72L96 42 50 94 4 42Z'], ['M28 14H72L62 42H38Z', '#ffffff99'], ['M38 42H62L50 94Z', '#ffffff55']], tones: ['#63e0d0', '#ff7aa2', '#8fa2ff', '#ffd257'], way: 'twinkle' }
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
