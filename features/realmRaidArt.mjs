/**
 * Realm Raid art: Eldhorn, the great stag, and his shield of light. Pure string builders (SVG), no DOM.
 *
 * Eldhorn is painted, not outlined: thousands of small strokes of fur over soft light, in layers
 * (antlers, body, head, eyelids) so the screens can let him breathe by moving whole pictures with
 * transforms. Every heavy layer is used as an <img> (`svgUrl`), so the browser paints it once and
 * then only moves it: kind to weak school laptops.
 *
 * The shield is a round window of stained glass around him: one pane per class, as wide as that
 * class's shard. Stars fill a pane with light from the inside out.
 */
import { escapeHtml as esc } from '../utils/html.mjs';

const f = (n) => (Math.round(n * 10) / 10).toString();

/** A small seeded random, so every drawing is the same each time. */
export function seeded(seed = 1) {
    let s = seed >>> 0 || 1;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function svgUrl(svg) {
    return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\n\s+/g, ' '))}`;
}

/** Eldhorn's three festival coats: fur from shadow to light, antlers, eyes, and the glass of his shield. */
export const COATS = Object.freeze({
    winter: {
        fur: ['#1b2d57', '#2f4a80', '#5574a8', '#8aa7cf', '#bcd2ea', '#eaf4ff'],
        face: ['#31497c', '#7f9cc6', '#dbe9f8'], muzzle: '#f4f9ff', nose: '#16213f',
        horn: ['#3d63a8', '#7fc3ee', '#eefcff'], hornGlow: '#8fe6ff', eye: '#7ff0ff', rim: '#bfeaff',
        glass: ['#38bdf8', '#818cf8', '#22d3ee', '#a78bfa', '#60a5fa', '#2dd4bf'], lead: '#0b1a3d', metal: ['#f1f9ff', '#8fb4dc', '#33558f'], light: '#d8f6ff'
    },
    carnival: {
        fur: ['#2b0f2e', '#54232f', '#8a4433', '#b96b41', '#dd9a5e', '#fbd6a0'],
        face: ['#5a2630', '#b0643f', '#f2bd84'], muzzle: '#fff0d8', nose: '#2a1220',
        horn: ['#8a4a12', '#f0ac32', '#fff3bf'], hornGlow: '#ffd061', eye: '#ffd76b', rim: '#ffc6ef',
        glass: ['#f472b6', '#fbbf24', '#a78bfa', '#fb7185', '#34d399', '#38bdf8'], lead: '#220a35', metal: ['#fff4cf', '#eab04a', '#8b4a18'], light: '#ffe9b8'
    },
    summer: {
        fur: ['#3d1c1f', '#6f3527', '#a35a31', '#cf8843', '#ecb868', '#ffe9b3'],
        face: ['#74402b', '#c68446', '#f8d48f'], muzzle: '#fff7de', nose: '#331a16',
        horn: ['#4d2f1f', '#94683c', '#e8c98a'], hornGlow: '#ffe08a', eye: '#b6f27a', rim: '#ffe2a0',
        glass: ['#fbbf24', '#84cc16', '#fb923c', '#2dd4bf', '#f87171', '#facc15'], lead: '#3a1a22', metal: ['#fff8d9', '#e0ad52', '#7a4a1f'], light: '#fff1c2'
    }
});

export function coatFor(seasonId) {
    return COATS[seasonId] || COATS.winter;
}

// ─── Brushes ─────────────────────────────────────────────────────────────────

const cubic = (p, t) => {
    const u = 1 - t;
    const at = (i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i];
    return [at(0), at(1)];
};

/** A tapered limb along a cubic curve: `side` shifts it across its own width (for light and shade). */
function limb(p, w0, w1, { side = 0, scale = 1, steps = 16 } = {}) {
    const left = [];
    const right = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const [x, y] = cubic(p, t);
        const [ax, ay] = cubic(p, Math.max(0, t - 0.02));
        const [bx, by] = cubic(p, Math.min(1, t + 0.02));
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const w = (w0 + (w1 - w0) * t ** 0.85) * (1 + 0.05 * Math.sin(t * 17));
        const c = side * w;
        const h = w * scale;
        left.push(`${f(x + nx * (c + h))},${f(y + ny * (c + h))}`);
        right.push(`${f(x + nx * (c - h))},${f(y + ny * (c - h))}`);
    }
    return `M${left.join('L')}L${right.reverse().join('L')}Z`;
}

/** One lock of fur: a curved, tapered stroke from (x, y), `len` long, leaning by `lean`. */
function lock(x, y, len, w, lean, curl) {
    const tx = x + lean * len;
    const ty = y + len;
    const mx = x + lean * len * 0.35 + curl;
    const my = y + len * 0.55;
    return `M${f(x - w)},${f(y)}Q${f(mx - w * 0.9)},${f(my)} ${f(tx)},${f(ty)}Q${f(mx + w * 0.9)},${f(my)} ${f(x + w)},${f(y)}Z`;
}

// ─── Antlers ─────────────────────────────────────────────────────────────────

/** One antler (his left, on our right): the great beam and its tines, each [curve, base width, tip width]. */
const BEAM = [[540, 306], [590, 196], [752, 262], [764, 44]];
const TINES = [
    [[[556, 268], [590, 262], [640, 252], [652, 186]], 11, 1.4],
    [[[600, 236], [646, 196], [672, 176], [664, 108]], 10, 1.2],
    [[[668, 214], [742, 214], [802, 196], [826, 122]], 11.5, 1.2],
    [[[724, 172], [716, 116], [690, 92], [700, 24]], 9, 1],
    [[[748, 128], [790, 104], [826, 78], [828, 14]], 8.5, 1],
    [[[762, 72], [752, 32], [732, 12], [738, -40]], 7, 0.8],
    [[[802, 176], [832, 172], [858, 158], [872, 118]], 5, 0.8]
];

function antlerPaths(opts) {
    return [limb(BEAM, 25, 6, { ...opts, steps: 26 }), ...TINES.map(([p, a, b]) => limb(p, a * 1.3, b * 1.3, opts))].join('');
}

/** What hangs on his antlers: frost and icicles, carnival lanterns, or leaves and blossom. */
function hornDress(seasonId, rand) {
    const spots = [[652, 190], [664, 112], [826, 126], [700, 30], [828, 18], [738, -34], [764, 50], [872, 120], [710, 214], [604, 236]];
    if (seasonId === 'winter') {
        const ice = [[690, 220], [742, 196], [780, 188], [628, 226], [740, 130], [796, 96], [590, 250]].map(([x, y]) => {
            const l = 16 + rand() * 24;
            return `<path d="M${f(x - 4)},${f(y)}L${f(x + 4)},${f(y - 1)}L${f(x + 0.6)},${f(y + l)}Z" fill="#e9fbff" opacity=".85"/>`;
        }).join('');
        const stars = spots.map(([x, y], i) => `<path d="M${x},${y - 11 - (i % 3) * 3}L${x + 2.4},${y - 2.4}L${x + 11},${y}L${x + 2.4},${y + 2.4}L${x},${y + 11}L${x - 2.4},${y + 2.4}L${x - 11},${y}L${x - 2.4},${y - 2.4}Z" fill="#fff"/><circle cx="${x}" cy="${y}" r="17" fill="url(#hg)"/>`).join('');
        return ice + stars;
    }
    if (seasonId === 'carnival') {
        const cols = ['#ff7ac2', '#ffd45e', '#8be9ff', '#b79bff', '#8ff0a4'];
        return [[646, 214, 34], [706, 218, 52], [768, 210, 32], [826, 136, 42], [734, 140, 26], [600, 246, 26]].map(([x, y, l], i) => {
            const c = cols[i % cols.length];
            const yy = y + l;
            return `<path d="M${x},${y}L${x},${yy - 13}" stroke="#7a4313" stroke-width="1.6"/><circle cx="${x}" cy="${yy}" r="30" fill="${c}" opacity=".22"/><ellipse cx="${x}" cy="${yy}" rx="11" ry="14" fill="${c}"/><ellipse cx="${x}" cy="${yy}" rx="4.6" ry="13" fill="#fffbe6" opacity=".85"/><path d="M${x - 6},${yy - 13}h12M${x - 5},${yy + 13}h10" stroke="#8a4a12" stroke-width="3"/>`;
        }).join('') + spots.slice(0, 7).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff8d6"/><circle cx="${x}" cy="${y}" r="16" fill="url(#hg)"/>`).join('');
    }
    const leaves = [];
    const greens = ['#3f7d2c', '#5c9c37', '#86bd4b', '#b8dc72'];
    [BEAM, ...TINES.map((t) => t[0])].forEach((p, k) => {
        const n = k ? 5 : 15;
        for (let i = 0; i < n; i++) {
            const [x, y] = cubic(p, 0.22 + (i / n) * 0.78);
            const a = rand() * Math.PI * 2;
            const l = 11 + rand() * 13;
            const ex = x + Math.cos(a) * l;
            const ey = y + Math.sin(a) * l;
            const ox = Math.cos(a + 1.57) * l * 0.34;
            const oy = Math.sin(a + 1.57) * l * 0.34;
            leaves.push(`<path d="M${f(x)},${f(y)}Q${f((x + ex) / 2 + ox)},${f((y + ey) / 2 + oy)} ${f(ex)},${f(ey)}Q${f((x + ex) / 2 - ox)},${f((y + ey) / 2 - oy)} ${f(x)},${f(y)}Z" fill="${greens[Math.floor(rand() * 4)]}"/>`);
        }
    });
    const flowers = [[618, 232], [690, 220], [752, 190], [664, 132], [820, 142], [736, 84], [586, 256], [796, 82]].map(([x, y], i) => {
        const c = ['#fff6e6', '#ffb3c7', '#ffd166'][i % 3];
        return Array.from({ length: 5 }, (_, k) => `<circle cx="${f(x + Math.cos(k * 1.257) * 6)}" cy="${f(y + Math.sin(k * 1.257) * 6)}" r="5" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="3.6" fill="#f59e0b"/>`;
    }).join('');
    return leaves.join('') + flowers;
}

const BOX = '0 -80 1000 1080';

export function antlersSvg(seasonId) {
    const c = coatFor(seasonId);
    const dress = hornDress(seasonId, seeded(11));
    const antler = `<g filter="url(#b1)" opacity=".75"><path d="${antlerPaths({ scale: 1.5 })}" fill="${c.hornGlow}"/></g>
        <path d="${antlerPaths({})}" fill="url(#h)"/>
        <path d="${antlerPaths({ side: 0.45, scale: 0.5 })}" fill="${c.horn[0]}" opacity=".5"/>
        <path d="${antlerPaths({ side: -0.42, scale: 0.3 })}" fill="${c.horn[2]}" opacity=".9"/>
        <path d="${antlerPaths({ side: 0.06, scale: 0.08 })}" fill="${c.horn[2]}" opacity=".55"/>${dress}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}" width="1000" height="1080"><defs>
        <linearGradient id="h" gradientUnits="userSpaceOnUse" x1="560" y1="310" x2="770" y2="-20"><stop offset="0" stop-color="${c.horn[0]}"/><stop offset=".42" stop-color="${c.horn[1]}"/><stop offset="1" stop-color="${c.horn[2]}"/></linearGradient>
        <radialGradient id="hg"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${c.hornGlow}" stop-opacity=".45"/><stop offset="1" stop-color="${c.hornGlow}" stop-opacity="0"/></radialGradient>
        <filter id="b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter></defs>
        <g>${antler}</g><g transform="translate(1000 0) scale(-1 1)">${antler}</g></svg>`;
}

// ─── Body: neck, mane and shoulders ──────────────────────────────────────────

/** Half width of his neck and shoulders at a height. */
function girth(y) {
    const marks = [[430, 92], [520, 108], [600, 160], [640, 202], [720, 268], [840, 328], [1000, 362]];
    if (y <= 430) return 92;
    const i = marks.findIndex(([at]) => at >= y);
    if (i < 1) return 362;
    const [y0, w0] = marks[i - 1];
    const [y1, w1] = marks[i];
    return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
}

export function bodySvg(seasonId) {
    const c = coatFor(seasonId);
    const rand = seeded(7);
    const rows = [];
    // From the ground up, so each row of fur lies over the one below it.
    for (let y = 975; y >= 440; y -= 19) {
        const tones = [[], [], [], [], [], []];
        const half = girth(y);
        for (let x = -half; x <= half; x += 13) {
            const u = Math.abs(x) / half;
            const jx = x + (rand() - 0.5) * 14;
            // Lit in the middle of the chest, rim light on the very edge, shade between.
            const lit = 4.1 - u * 4 + (rand() - 0.5) * 2.1 - Math.max(0, (y - 700) / 210);
            const tone = u > 0.93 ? 3 : Math.max(0, Math.min(5, Math.round(lit)));
            const len = 50 + rand() * 38 + (1 - u) * 14;
            tones[tone].push(lock(500 + jx, y + (rand() - 0.5) * 12, len, 5 + rand() * 4.2, (x / half) * 0.55 + (rand() - 0.5) * 0.18, (rand() - 0.5) * 14));
        }
        tones.forEach((list, i) => { if (list.length) rows.push(`<path d="${list.join('')}" fill="${c.fur[i]}" opacity="${i === 5 ? 0.8 : 0.94}"/>`); });
    }
    const sil = `M408,430C398,520 372,570 300,640C214,724 156,840 138,1000L862,1000C844,840 786,724 700,640C628,570 602,520 592,430Z`;
    const dress = seasonId === 'carnival' ? ruff(c, rand) : seasonId === 'summer' ? garland(rand) : frostCape(rand);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}" width="1000" height="1080"><defs>
        <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.fur[2]}"/><stop offset="1" stop-color="${c.fur[0]}"/></linearGradient>
        <radialGradient id="s" gradientUnits="userSpaceOnUse" cx="500" cy="560" r="150"><stop offset="0" stop-color="${c.fur[0]}" stop-opacity=".85"/><stop offset="1" stop-color="${c.fur[0]}" stop-opacity="0"/></radialGradient>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <mask id="m" maskUnits="userSpaceOnUse" x="0" y="-80" width="1000" height="1080"><rect x="0" y="-80" width="1000" height="1080" fill="url(#fade)"/></mask>
        <filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter></defs>
        <g mask="url(#m)"><path d="${sil}" fill="${c.rim}" opacity=".55" filter="url(#g)"/><path d="${sil}" fill="url(#b)"/>${rows.join('')}
        <circle cx="500" cy="560" r="150" fill="url(#s)"/>${dress}</g></svg>`;
}

function frostCape(rand) {
    const white = [];
    const pale = [];
    for (let i = 0; i < 190; i++) {
        const side = i % 2 ? 1 : -1;
        const y = 560 + (i / 190) * 400 + rand() * 14;
        const half = girth(y);
        const inset = rand() * rand() * 70;
        (rand() > 0.45 ? white : pale).push(lock(500 + side * (half - inset - 6), y, 22 + rand() * 30, 3 + rand() * 4, side * (0.42 + rand() * 0.3), 0));
    }
    return `<path d="${pale.join('')}" fill="#bfe0f7" opacity=".75"/><path d="${white.join('')}" fill="#fff" opacity=".85"/>`;
}

function ruff(c, rand) {
    let out = '';
    const cols = [['#5b1a78', '#8b3bb0'], ['#b32b7e', '#f06ab4'], ['#c98a1e', '#ffd86b']];
    cols.forEach(([deep, bright], layer) => {
        const n = 15;
        for (let i = 0; i < n; i++) {
            const a = Math.PI * (0.06 + 0.88 * (i / (n - 1)));
            const R = 236 - layer * 48;
            const cx = 500 - Math.cos(a) * R * 0.86;
            const cy = 566 + Math.sin(a) * R * 0.62;
            const ang = (Math.atan2(cy - 560, cx - 500) * 180) / Math.PI - 90;
            out += `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(ang)})"><path d="M-22,-46Q-30,6 0,34Q30,6 22,-46Z" fill="${deep}"/><path d="M-13,-44Q-18,2 0,24Q10,2 6,-44Z" fill="${bright}" opacity=".9"/>${layer === 2 ? `<circle cy="38" r="8.5" fill="#ffe28a"/><circle cx="-2.4" cy="35.6" r="3" fill="#fffbe8"/>` : ''}</g>`;
        }
    });
    return out + Array.from({ length: 10 }, () => `<circle cx="${f(330 + rand() * 340)}" cy="${f(640 + rand() * 90)}" r="${f(1.5 + rand() * 2)}" fill="${c.light}"/>`).join('');
}

function garland(rand) {
    let out = '';
    const leaf = ['#335f25', '#4f8a31', '#7db346', '#a9d163'];
    const petal = ['#fff4e3', '#ff9fb8', '#ffc94d', '#ff7f5e', '#fff4e3'];
    const at = (t) => [500 - Math.cos(Math.PI * t) * 222, 580 + Math.sin(Math.PI * t) * 148];
    for (let i = 0; i < 150; i++) {
        const [x, y] = at(0.02 + 0.96 * rand());
        const a = rand() * 6.28;
        const l = 20 + rand() * 24;
        const sx = x + (rand() - 0.5) * 34;
        const sy = y + (rand() - 0.5) * 34;
        const ex = sx + Math.cos(a) * l;
        const ey = sy + Math.sin(a) * l;
        const o = l * 0.3;
        out += `<path d="M${f(sx)},${f(sy)}Q${f((sx + ex) / 2 + Math.cos(a + 1.57) * o)},${f((sy + ey) / 2 + Math.sin(a + 1.57) * o)} ${f(ex)},${f(ey)}Q${f((sx + ex) / 2 - Math.cos(a + 1.57) * o)},${f((sy + ey) / 2 - Math.sin(a + 1.57) * o)} ${f(sx)},${f(sy)}Z" fill="${leaf[Math.floor(rand() * 4)]}"/>`;
    }
    for (let i = 0; i < 17; i++) {
        const [x, y] = at(0.05 + 0.9 * (i / 16));
        const r = 10 + (i % 3) * 4;
        const c = petal[i % petal.length];
        const oy = (i % 2 ? 9 : -8);
        for (let k = 0; k < 7; k++) out += `<ellipse cx="${f(x + Math.cos(k * 0.897) * r)}" cy="${f(y + oy + Math.sin(k * 0.897) * r)}" rx="${f(r * 0.62)}" ry="${f(r * 0.5)}" transform="rotate(${f(k * 51.4)} ${f(x + Math.cos(k * 0.897) * r)} ${f(y + oy + Math.sin(k * 0.897) * r)})" fill="${c}"/>`;
        out += `<circle cx="${f(x)}" cy="${f(y + oy)}" r="${f(r * 0.5)}" fill="#c2670c"/><circle cx="${f(x - 1)}" cy="${f(y + oy - 1.6)}" r="${f(r * 0.27)}" fill="#ffd166"/>`;
    }
    return out;
}

// ─── Head ────────────────────────────────────────────────────────────────────

const HALF_FACE = 'C540,276 572,292 583,332C592,366 590,392 577,424C566,454 557,480 552,516C549,546 545,566 534,582C524,596 512,601 500,601';
const FACE = `M500,276${HALF_FACE}C488,601 476,596 466,582C455,566 451,546 448,516C443,480 434,454 423,424C410,392 408,366 417,332C428,292 460,276 500,276Z`;

function ear(c) {
    return `<path d="M572,326C600,286 676,262 742,280C726,336 660,374 586,366Z" fill="${c.face[0]}"/>
        <path d="M574,328C604,296 670,274 730,284C694,300 634,322 584,352Z" fill="${c.face[1]}"/>
        <path d="M600,336C636,314 680,298 718,292C698,328 652,352 604,354Z" fill="${c.fur[0]}" opacity=".75"/>
        <path d="${[0, 1, 2, 3, 4, 5].map((i) => `M${600 + i * 8},${352 - i * 3}Q${632 + i * 9},${340 - i * 6} ${656 + i * 9},${318 - i * 4}Q${634 + i * 8},${346 - i * 6} ${606 + i * 8},${356 - i * 3}Z`).join('')}" fill="${c.face[2]}" opacity=".85"/>`;
}

const EYE = 'M534,417C543,399 562,392 580,398C578,414 566,426 551,427C543,427 537,424 534,417Z';

function eye(c) {
    return `<path d="M524,426C534,390 566,380 590,392C588,420 568,440 546,438C534,437 527,433 524,426Z" fill="${c.fur[0]}" opacity=".8"/>
        <circle cx="557" cy="411" r="30" fill="url(#eg)"/>
        <path d="${EYE}" fill="#0a1020"/>
        <ellipse cx="557.5" cy="410.5" rx="12.4" ry="13" fill="${c.eye}"/><ellipse cx="557.5" cy="411" rx="8.4" ry="9.4" fill="#fff" opacity=".35"/>
        <ellipse cx="557.5" cy="411" rx="6.4" ry="6.8" fill="#0a1020"/>
        <circle cx="553" cy="408" r="3.2" fill="#fff"/><circle cx="562" cy="416" r="1.8" fill="#fff" opacity=".8"/>
        <path d="M526,418C534,388 566,376 592,390L586,404C566,399 546,406 530,420Z" fill="${c.face[0]}"/>
        <path d="M530,420C546,406 566,399 587,404" stroke="${c.fur[0]}" stroke-width="5.4" fill="none" stroke-linecap="round"/>
        <path d="M522,400C540,376 570,369 594,382" stroke="${c.face[2]}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>`;
}

function brow(seasonId, c) {
    if (seasonId === 'winter') return `<circle cx="500" cy="342" r="40" fill="url(#eg)"/><path d="M500,306L513,340L500,378L487,340Z" fill="#dff9ff"/><path d="M500,306L513,340L500,344Z" fill="#fff"/><path d="M500,378L487,340L500,344Z" fill="#6cc9ee"/>`;
    if (seasonId === 'carnival') return '';
    return `<circle cx="500" cy="340" r="40" fill="url(#eg)"/>${Array.from({ length: 12 }, (_, i) => `<path d="M500,340m-3.4,-14L500,${i % 2 ? 308 : 300}L503.4,326Z" transform="rotate(${i * 30} 500 340)" fill="${c.horn[2]}"/>`).join('')}<circle cx="500" cy="340" r="12" fill="#ffd166"/><circle cx="497" cy="337" r="5" fill="#fff7d6"/>`;
}

/** The Carnival mask: gold and violet around his eyes, a jewel and plumes on the brow. */
function mask() {
    const half = 'M500,372C520,366 552,362 604,350C612,384 604,428 572,444C544,456 520,440 508,420C504,414 502,412 500,412Z';
    const side = `<path fill-rule="evenodd" d="${half}${EYE}" fill="url(#mk)"/><path d="${half}" fill="none" stroke="#ffe08a" stroke-width="4"/><path d="M596,360C592,392 588,418 570,434" stroke="#fff3c4" stroke-width="2" fill="none" opacity=".7"/><path d="${EYE}" fill="none" stroke="#ffe08a" stroke-width="3"/><circle cx="592" cy="372" r="4" fill="#ff8fd0"/><circle cx="588" cy="390" r="3" fill="#8be9ff"/>`;
    const plumes = [-38, -20, 0, 20, 38].map((a, i) => `<g transform="rotate(${a} 500 372)"><path d="M500,366C482,330 484,292 500,262C516,292 518,330 500,366Z" fill="${['#8b3bb0', '#ef5fae', '#ffc845', '#ef5fae', '#8b3bb0'][i]}"/><path d="M500,362L500,280" stroke="#fff6d5" stroke-width="1.8" opacity=".7"/></g>`).join('');
    return `${plumes}${side}<g transform="translate(1000 0) scale(-1 1)">${side}</g><path d="M500,358L515,376L500,398L485,376Z" fill="#ff5fae" stroke="#ffe08a" stroke-width="4"/><path d="M500,362L509,376L500,378Z" fill="#fff" opacity=".7"/>`;
}

function headDefs(c) {
    return `<linearGradient id="fc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.face[1]}"/><stop offset=".55" stop-color="${c.face[1]}"/><stop offset="1" stop-color="${c.face[2]}"/></linearGradient>
        <radialGradient id="eg"><stop offset="0" stop-color="${c.eye}" stop-opacity=".85"/><stop offset="1" stop-color="${c.eye}" stop-opacity="0"/></radialGradient>
        <linearGradient id="mk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a2ba6"/><stop offset=".5" stop-color="#c23c9a"/><stop offset="1" stop-color="#5a1a86"/></linearGradient>
        <clipPath id="fcl"><path d="${FACE}"/></clipPath>
        <filter id="s1" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
        <filter id="s2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>`;
}

export function headSvg(seasonId) {
    const c = coatFor(seasonId);
    const rand = seeded(23);
    // Short fur: strokes that follow the face down and out from the brow.
    const furs = [[], [], []];
    for (let i = 0; i < 520; i++) {
        const y = 282 + rand() * 270;
        const w = y < 330 ? 60 : y < 420 ? 80 : Math.max(44, 80 - (y - 420) * 0.33);
        const x = (rand() * 2 - 1) * w;
        const u = Math.abs(x) / w;
        const tone = u < 0.3 ? 2 : u < 0.72 ? 1 : 0;
        furs[rand() < 0.2 ? Math.min(2, tone + 1) : tone].push(lock(500 + x, y, 9 + rand() * 11, 1 + rand() * 1.1, (x / w) * 0.4, 0));
    }
    const tuft = Array.from({ length: 26 }, (_, i) => lock(462 + i * 3, 272 + Math.abs(i - 13) * 0.9, 30 + rand() * 26, 4.4, (i - 13) * 0.035, (rand() - 0.5) * 8)).join('');
    const cheek = (s) => Array.from({ length: 16 }, (_, i) => lock(500 + s * (80 - i * 2.1), 408 + i * 9, 30 + rand() * 18, 5, s * 0.5, s * 4)).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}" width="1000" height="1080"><defs>${headDefs(c)}</defs>
        <path d="${FACE}" fill="${c.fur[0]}" opacity=".6" filter="url(#s1)" transform="translate(0 16)"/>
        ${ear(c)}<g transform="translate(1000 0) scale(-1 1)">${ear(c)}</g>
        <path d="${cheek(1)}${cheek(-1)}" fill="${c.fur[3]}"/>
        <path d="${FACE}" fill="url(#fc)"/>
        <g clip-path="url(#fcl)">
            <path d="M396,270L446,270C424,340 436,420 462,500C472,540 470,580 474,610L396,610Z M604,270L554,270C576,340 564,420 538,500C528,540 530,580 526,610L604,610Z" fill="${c.face[0]}" opacity=".85" filter="url(#s1)"/>
            <path d="M500,300C518,340 516,420 521,500C524,528 519,540 500,542C481,540 476,528 479,500C484,420 482,340 500,300Z" fill="${c.face[2]}" opacity=".95" filter="url(#s2)"/>
            <path d="${furs[0].join('')}" fill="${c.fur[2]}" opacity=".55"/><path d="${furs[1].join('')}" fill="${c.fur[3]}" opacity=".6"/><path d="${furs[2].join('')}" fill="${c.fur[5]}" opacity=".6"/>
            <ellipse cx="500" cy="566" rx="60" ry="40" fill="${c.muzzle}" opacity=".95" filter="url(#s2)"/>
        </g>
        <path d="${tuft}" fill="${c.fur[4]}"/>
        ${eye(c)}<g transform="translate(1000 0) scale(-1 1)">${eye(c)}</g>
        ${seasonId === 'carnival' ? mask() : brow(seasonId, c)}
        <path d="M500,530C520,530 534,536 533,546C531,560 514,568 500,570C486,568 469,560 467,546C466,536 480,530 500,530Z" fill="${c.nose}"/>
        <path d="M484,535C492,532 508,532 516,535C510,540 490,540 484,535Z" fill="#fff" opacity=".5"/>
        <path d="M479,549C484,545 490,549 489,556M521,549C516,545 510,549 511,556" stroke="#000" stroke-opacity=".6" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M500,570L500,581M500,581C490,589 479,587 473,579M500,581C510,589 521,587 527,579" stroke="${c.nose}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
        ${seasonId === 'winter' ? `<path d="${Array.from({ length: 12 }, (_, i) => lock(480 + i * 3.6, 594, 26 + (6 - Math.abs(i - 5.5)) * 7, 3.4, (i - 5.5) * 0.03, 0)).join('')}" fill="${c.fur[5]}"/>` : ''}
        </svg>`;
}

/** His closed eyes, laid over the head when he bows (or blinks). */
export function lidsSvg(seasonId) {
    const c = coatFor(seasonId);
    const lid = `<path d="M527,424C536,393 566,383 588,392C587,416 568,435 547,434C536,433 530,430 527,424Z" fill="${c.face[1]}"/><path d="M530,398C544,382 570,378 588,390C584,400 560,398 530,408Z" fill="${c.face[2]}" opacity=".7"/><path d="M532,417C545,429 566,425 581,403" stroke="${c.nose}" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M548,425l-1,7M560,423l2,7M571,416l5,6" stroke="${c.nose}" stroke-width="2.6" stroke-linecap="round"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}" width="1000" height="1080">${lid}<g transform="translate(1000 0) scale(-1 1)">${lid}</g></svg>`;
}

/** The Legendary crown: seven stars of light above his brow. */
export function crownSvg() {
    const star = (x, y, r) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.44 : r; return `${i ? 'L' : 'M'}${f(x + Math.cos(a) * q)},${f(y + Math.sin(a) * q)}`; }).join('')}Z" fill="url(#cg)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 2)}" fill="url(#cs)"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX}" width="1000" height="1080"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffb627"/></linearGradient><radialGradient id="cs"><stop offset="0" stop-color="#ffe89a" stop-opacity=".7"/><stop offset="1" stop-color="#ffe89a" stop-opacity="0"/></radialGradient></defs>${Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.14 + 0.12 * i); return star(500 - Math.cos(a) * 112, 268 - Math.sin(a) * 92, i === 3 ? 27 : 18 + (i % 2) * 2); }).join('')}</svg>`;
}

const urls = new Map();
function layerUrl(name, seasonId) {
    const key = `${name}|${seasonId}`;
    if (!urls.has(key)) {
        const draw = { antlers: antlersSvg, body: bodySvg, head: headSvg, lids: lidsSvg, crown: crownSvg }[name];
        urls.set(key, svgUrl(draw(seasonId)));
    }
    return urls.get(key);
}

/** Eldhorn in his layers. Moods: proud, brace, strain, bow (head down, eyes closed). */
export function eldhornHtml(seasonId, { mood = 'proud', crown = false, title = 'Eldhorn' } = {}) {
    const img = (name, cls) => `<img class="eld-stag__${cls}" src="${layerUrl(name, seasonId)}" alt="" draggable="false">`;
    return `<div class="eld-stag eld-stag--${esc(mood)}${crown ? ' has-crown' : ''}" role="img" aria-label="${esc(title)}">
        ${img('body', 'body')}<div class="eld-stag__headbox">${img('antlers', 'antlers')}${img('head', 'head')}${img('lids', 'lids')}${crown ? img('crown', 'crown') : ''}</div>
    </div>`;
}

// ─── The shield of light ─────────────────────────────────────────────────────

const R_IN = 500;
const R_OUT = 612;
const C0 = 650;
/** The panes run clockwise from the lower left to the lower right; the count sits in the gap below. */
const GAP = 78;
const rad = (deg) => (deg * Math.PI) / 180;
const pt = (r, deg) => [C0 + Math.cos(rad(deg)) * r, C0 + Math.sin(rad(deg)) * r];

function ringSector(r0, r1, a0, a1) {
    const [x0, y0] = pt(r1, a0);
    const [x1, y1] = pt(r1, a1);
    const [x2, y2] = pt(r0, a1);
    const [x3, y3] = pt(r0, a0);
    const big = a1 - a0 > 180 ? 1 : 0;
    return `M${f(x0)},${f(y0)}A${r1},${r1} 0 ${big} 1 ${f(x1)},${f(y1)}L${f(x2)},${f(y2)}A${r0},${r0} 0 ${big} 0 ${f(x3)},${f(y3)}Z`;
}

/**
 * Where each class's pane sits: [{ ...row, a0, a1, mid }] in degrees. A pane is as wide as the
 * class's shard, but never so thin that its emblem would not fit.
 */
export function shieldPanes(rows = []) {
    const list = rows.filter((r) => r.share > 0);
    if (!list.length) return [];
    const total = list.reduce((sum, r) => sum + r.share, 0);
    const span = 360 - GAP;
    const floor = Math.min(0.62, list.length * 0.035);
    let a = 90 + GAP / 2;
    return list.map((row) => {
        const width = span * (floor / list.length + (1 - floor) * (row.share / total));
        const pane = { ...row, a0: a, a1: a + width, mid: a + width / 2 };
        a += width;
        return pane;
    });
}

/** How far the light has filled a pane, as a scale of the full wedge (nothing 0, whole pane 1). */
export function paneScale(pct) {
    const p = Math.max(0, Math.min(1, Number(pct) || 0));
    return p <= 0 ? 0 : (R_IN + (R_OUT - R_IN) * (0.08 + 0.92 * p)) / R_OUT;
}

/** How cracked the shield looks: 0 whole, 1 to 3 as more of it is gone. */
export function crackStage(pct, broken = false) {
    return broken ? 0 : pct >= 0.75 ? 3 : pct >= 0.4 ? 2 : pct >= 0.15 ? 1 : 0;
}

function cracks(rand, count, r0, r1) {
    return Array.from({ length: count }, (_, i) => {
        let a = (i / count) * 360 + rand() * 24;
        let r = r1;
        let [x, y] = pt(r, a);
        let d = `M${f(x)},${f(y)}`;
        let side = '';
        while (r > r0) {
            r -= 26 + rand() * 40;
            a += (rand() - 0.5) * 13;
            [x, y] = pt(r, a);
            d += `L${f(x)},${f(y)}`;
            if (rand() > 0.55) {
                const [bx, by] = pt(r - 20 - rand() * 40, a + (rand() - 0.5) * 24);
                side += `M${f(x)},${f(y)}L${f(bx)},${f(by)}`;
            }
        }
        return d + side;
    }).join('');
}

/**
 * The shield: the glass dome and its ring of panes (viewBox 1300 × 1300; Eldhorn stands inside).
 * `button` makes each pane pressable (the hall picks a class with it).
 */
export function shieldSvg(seasonId, rows = [], { pct = 0, broken = false, focusId = '', id = 'eld', showLogos = true, button = false } = {}) {
    const c = coatFor(seasonId);
    const panes = shieldPanes(rows);
    const rand = seeded(5);
    const step = panes.length > 1 ? 0.55 : 0;
    const glass = panes.map((p, i) => {
        const col = c.glass[i % c.glass.length];
        const a0 = p.a0 + step;
        const a1 = p.a1 - step;
        const arc = rad(p.a1 - p.a0) * 556;
        const size = Math.max(26, Math.min(68, arc * 0.6));
        const [lx, ly] = pt(556, p.mid);
        const [w0x, w0y] = pt(R_OUT, a0);
        const [w1x, w1y] = pt(R_OUT, a1);
        const big = a1 - a0 > 180 ? 1 : 0;
        const wedge = `M${C0},${C0}L${f(w0x)},${f(w0y)}A${R_OUT},${R_OUT} 0 ${big} 1 ${f(w1x)},${f(w1y)}Z`;
        const lit = Math.min(1, p.pct || 0);
        const drift = `--tx:${f(Math.cos(rad(p.mid)) * (34 + (i % 3) * 16))}px;--ty:${f(Math.sin(rad(p.mid)) * (34 + (i % 3) * 16))}px;--tr:${(i % 2 ? 1 : -1) * (3 + (i % 3) * 2)}deg`;
        const label = `${p.name || 'A class'}: ${Math.round(lit * 100)}% of its shard`;
        return `<g class="eld-pane${p.classId === focusId ? ' is-focus' : ''}${p.valor ? ' is-full' : ''}" data-shard="${esc(p.classId)}" style="--glass:${col};--i:${i};${drift}"${button ? ` role="button" tabindex="-1" aria-label="${esc(label)}"` : ''}>
            ${button ? `<title>${esc(label)}</title>` : ''}<path class="eld-pane__dark" d="${ringSector(R_IN, R_OUT, a0, a1)}" fill="${col}"/>
            <g clip-path="url(#${id}ring)"><path class="eld-pane__lit" d="${wedge}" fill="${col}" style="--k:${paneScale(lit).toFixed(4)}"/><path class="eld-pane__lit eld-pane__lit--core" d="${wedge}" fill="url(#${id}lit)" style="--k:${paneScale(lit).toFixed(4)}"/></g>
            <path class="eld-pane__facet" d="${ringSector(R_IN + 8, R_IN + 44, a0 + (a1 - a0) * 0.08, a0 + (a1 - a0) * 0.46)}"/>
            <path class="eld-pane__edge" d="${ringSector(R_IN, R_OUT, a0, a1)}"/>
            ${showLogos ? `<text class="eld-pane__logo" x="${f(lx)}" y="${f(ly + size * 0.35)}" font-size="${f(size)}" text-anchor="middle">${esc(p.logo || '')}</text>` : ''}
        </g>`;
    }).join('');
    const web = Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(R_IN - 6, i * 15); const [x2, y2] = pt(330 + (i % 2) * 70, i * 15); return `M${f(x)},${f(y)}L${f(x2)},${f(y2)}`; }).join('');
    const [ga, gb] = [90 + GAP / 2, 90 - GAP / 2 + 360];
    return `<svg class="eld-shield${broken ? ' is-broken' : ''}" data-cracks="${crackStage(pct, broken)}" viewBox="0 0 1300 1300" aria-hidden="${button ? 'false' : 'true'}">
        <defs>
            <clipPath id="${id}ring"><path clip-rule="evenodd" d="M${C0 - R_OUT},${C0}a${R_OUT},${R_OUT} 0 1 0 ${R_OUT * 2},0a${R_OUT},${R_OUT} 0 1 0 ${-R_OUT * 2},0ZM${C0 - R_IN},${C0}a${R_IN},${R_IN} 0 1 0 ${R_IN * 2},0a${R_IN},${R_IN} 0 1 0 ${-R_IN * 2},0Z"/></clipPath>
            <radialGradient id="${id}lit" gradientUnits="userSpaceOnUse" cx="${C0}" cy="${C0}" r="${R_OUT}"><stop offset=".81" stop-color="#fff" stop-opacity=".95"/><stop offset=".9" stop-color="${c.light}" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></radialGradient>
            <radialGradient id="${id}dome" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="${c.light}" stop-opacity="0"/><stop offset=".86" stop-color="${c.light}" stop-opacity=".1"/><stop offset="1" stop-color="${c.light}" stop-opacity=".42"/></radialGradient>
            <linearGradient id="${id}metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.metal[0]}"/><stop offset=".45" stop-color="${c.metal[1]}"/><stop offset="1" stop-color="${c.metal[2]}"/></linearGradient>
        </defs>
        <g class="eld-shield__dome"><circle cx="${C0}" cy="${C0}" r="${R_IN}" fill="url(#${id}dome)"/><path d="${web}" stroke="${c.light}" stroke-width="2" opacity=".2"/><path d="M212,${C0 + 20}A440,440 0 0 1 420,274C300,370 246,500 236,${C0 + 20}Z" fill="#fff" opacity=".13"/></g>
        <g class="eld-shield__cracks" stroke="#fff" fill="none" stroke-linejoin="bevel"><path class="eld-crack eld-crack--1" d="${cracks(rand, 5, 410, R_IN)}" stroke-width="4"/><path class="eld-crack eld-crack--2" d="${cracks(rand, 8, 310, R_IN)}" stroke-width="5"/><path class="eld-crack eld-crack--3" d="${cracks(rand, 11, 170, R_IN)}" stroke-width="6"/></g>
        <g class="eld-shield__rim" fill="none"><path d="${arc(R_IN - 7, ga, gb)}" stroke="url(#${id}metal)" stroke-width="13"/><path d="${arc(R_OUT + 9, ga, gb)}" stroke="url(#${id}metal)" stroke-width="18"/><path d="${arc(R_OUT + 13, ga, gb)}" stroke="#fff" stroke-width="2.5" opacity=".6"/></g>
        ${glass}
    </svg>`;
}

function arc(r, a0, a1) {
    const [x0, y0] = pt(r, a0);
    const [x1, y1] = pt(r, a1);
    return `M${f(x0)},${f(y0)}A${r},${r} 0 1 1 ${f(x1)},${f(y1)}`;
}
