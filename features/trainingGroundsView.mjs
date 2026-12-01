// /features/trainingGroundsView.mjs — Training Grounds markup builders.
// Pure: no Firestore, no state. trainingGrounds.js feeds it data, and previews can too.

import { TRAINING_GAMES, knotsTied, milestoneLine, ruledOutOptions } from './trainingGroundsCore.mjs';

export function esc(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

export function knotsHtml(rounds) {
    const into = knotsTied(rounds);
    return [0, 1].map((i) => `<span class="sw-knot${i < into ? ' is-tied' : ''}"></span>`).join('');
}

export function milestoneHtml(gameKey, rounds, { countedToday = false } = {}) {
    const today = countedToday
        ? '<span class="tg-milestone__today"><i class="fas fa-check" aria-hidden="true"></i> Today’s round is won. More rounds today are practice.</span>'
        : '';
    return `<span class="sw-milestone__star" aria-hidden="true"><i class="fas fa-star"></i></span>
        <span class="sw-milestone__knots" aria-hidden="true">${knotsHtml(rounds)}</span>
        <span class="sw-milestone__text">${milestoneLine(gameKey, rounds)}</span>${today}`;
}

function cta(label, action, { icon = 'fa-play', tone = '', disabled = false, extra = '' } = {}) {
    return `<button type="button" class="tg-cta${tone ? ` tg-cta--${tone}` : ''}" data-tg-action="${action}"${disabled ? ' disabled' : ''}${extra}>
        <i class="fas ${icon}" aria-hidden="true"></i><span>${label}</span></button>`;
}

function ghost(label, action, icon = 'fa-rotate', extra = '') {
    return `<button type="button" class="tg-ghost" data-tg-action="${action}"${extra}><i class="fas ${icon}" aria-hidden="true"></i><span>${label}</span></button>`;
}

function chips(items) {
    return `<div class="tg-chips">${items.map((t) => `<span class="tg-chip">${t}</span>`).join('')}</div>`;
}

export function noClassHtml(gameKey) {
    const game = TRAINING_GAMES[gameKey];
    return `<div class="tg-empty">
        <span class="tg-empty__emblem" aria-hidden="true">${game.emoji}</span>
        <p class="tg-empty__title">Choose a class from the header to open ${esc(game.name)}.</p>
        <p class="tg-empty__sub">Each class keeps its own ${game.keepsake === 'vault' ? 'vault' : game.keepsake === 'map' ? 'map' : 'banner'} and its own Star knots.</p>
    </div>`;
}

/** Shown for a moment while the league's content chest loads. */
export function loadingStageHtml(gameKey) {
    const game = TRAINING_GAMES[gameKey];
    return `<div class="tg-empty tg-empty--loading" role="status">
        <span class="tg-empty__emblem" aria-hidden="true">${game.emoji}</span>
        <p class="tg-empty__title">Unpacking the training chest…</p>
    </div>`;
}

// ─── Art ─────────────────────────────────────────────────────────────────────

const RUNE_PATHS = [
    'M0,-7 L0,7 M0,-7 L5,-3 M0,-1 L5,3',
    'M-3,7 L-3,-7 L3,-3 L3,7',
    'M-2,-7 L-2,7 M-2,-4 L3,0 L-2,4',
    'M0,-7 L0,7 M0,-7 L4,-3 M0,-3 L4,1',
    'M-3,7 L-3,-7 L3,-4 L-3,-1 L3,7',
    'M3,-7 L-3,0 L3,7',
    'M-4,-7 L4,7 M4,-7 L-4,7',
    'M-2,7 L-2,-7 L3,-4 L-2,-1'
];

let svgSeq = 0;
function uid(prefix) {
    svgSeq = (svgSeq + 1) % 1e6;
    return `${prefix}${svgSeq}`;
}

/** The dragon's vault door: eight runes round the rim, one lit per sealed round. */
export function vaultSvg(lit = 0, { newest = -1, open = false, label = 'Vault door' } = {}) {
    const id = uid('tgv');
    const runes = RUNE_PATHS.map((d, i) => {
        const a = (-90 + i * 45) * Math.PI / 180;
        const x = (120 + Math.cos(a) * 93).toFixed(1);
        const y = (120 + Math.sin(a) * 93).toFixed(1);
        const on = i < lit;
        return `<g class="tg-rune${on ? ' is-lit' : ''}${i === newest ? ' is-new' : ''}" transform="translate(${x} ${y})">
            <circle r="14" class="tg-rune__socket"/>
            <path d="${d}" class="tg-rune__glyph"/>
        </g>`;
    }).join('');
    const bolts = [0, 90, 180, 270].map((deg) => {
        const a = deg * Math.PI / 180;
        return `<circle cx="${(120 + Math.cos(a) * 64).toFixed(1)}" cy="${(120 + Math.sin(a) * 64).toFixed(1)}" r="4.5" fill="url(#${id}b)"/>`;
    }).join('');
    return `<svg class="tg-vault${open ? ' is-open' : ''}" viewBox="0 0 240 240" role="img" aria-label="${esc(label)}: ${lit} of 8 runes lit">
        <defs>
            <radialGradient id="${id}r" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#7c3a12"/><stop offset="0.7" stop-color="#3b1708"/><stop offset="1" stop-color="#1c0a03"/></radialGradient>
            <radialGradient id="${id}d" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#a16207"/><stop offset="0.55" stop-color="#6b3410"/><stop offset="1" stop-color="#2a1006"/></radialGradient>
            <radialGradient id="${id}e" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#fff7c2"/><stop offset="0.35" stop-color="#fbbf24"/><stop offset="0.8" stop-color="#d97706"/><stop offset="1" stop-color="#7c2d12"/></radialGradient>
            <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#92400e"/></linearGradient>
            <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="0.5" stop-color="#d4a017"/><stop offset="1" stop-color="#7c4a03"/></linearGradient>
        </defs>
        <circle cx="120" cy="120" r="116" fill="url(#${id}r)" stroke="url(#${id}g)" stroke-width="4"/>
        <circle cx="120" cy="120" r="106" fill="none" stroke="rgba(253,230,138,0.25)" stroke-width="1.5" stroke-dasharray="2 5"/>
        ${runes}
        <circle cx="120" cy="120" r="76" fill="url(#${id}d)" stroke="url(#${id}g)" stroke-width="3"/>
        <circle cx="120" cy="120" r="64" fill="none" stroke="rgba(253,230,138,0.45)" stroke-width="1.5" stroke-dasharray="6 4"/>
        ${bolts}
        <g class="tg-eye">
            <ellipse cx="120" cy="120" rx="34" ry="20" fill="#1c0a03"/>
            <ellipse cx="120" cy="120" rx="30" ry="17" fill="url(#${id}e)"/>
            <ellipse class="tg-eye__pupil" cx="120" cy="120" rx="4.2" ry="15" fill="#120601"/>
            <circle cx="111" cy="113" r="3.2" fill="#fff" opacity="0.85"/>
            ${open ? '' : '<path class="tg-eye__lid" d="M84,121 C96,96 144,96 156,121 C144,110 96,110 84,121 Z" fill="#5b230b" stroke="#f59e0b" stroke-width="1.6" stroke-linejoin="round"/>'}
        </g>
    </svg>`;
}

const MAP_CELLS = [[0, 0], [120, 0], [240, 0], [0, 120], [120, 120], [240, 120]];

function mapPieceArt(i, x, y) {
    const ink = '#6b4423';
    const g = (body) => `<g transform="translate(${x} ${y})">${body}</g>`;
    switch (i) {
        case 0: // mountains
            return g(`<path d="M8,96 L38,40 L54,62 L74,24 L112,96 Z" fill="#b8a07a" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
                <path d="M68,35 L74,24 L80,36 L76,34 L72,38 Z M33,49 L38,40 L43,50 Z" fill="#fffaf0" stroke="${ink}" stroke-width="1.2"/>
                <path d="M20,104 q10,-6 20,0 t20,0 t20,0 t20,0" fill="none" stroke="#7c9a5a" stroke-width="2"/>`);
        case 1: // forest
            return g(`${[[22, 70], [46, 52], [70, 74], [92, 48], [34, 96], [80, 100], [58, 30]].map(([cx, cy]) =>
                `<path d="M${cx},${cy - 20} L${cx + 12},${cy + 4} L${cx - 12},${cy + 4} Z" fill="#7c9a5a" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${cx},${cy + 4} v6" stroke="${ink}" stroke-width="2"/>`).join('')}`);
        case 2: // castle
            return g(`<path d="M30,98 V54 h10 v-8 h8 v8 h8 v-8 h8 v8 h8 v-8 h8 v8 h10 V98 Z" fill="#cbb38a" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
                <path d="M52,98 v-18 a8,8 0 0 1 16,0 v18" fill="#8a6a43" stroke="${ink}" stroke-width="1.6"/>
                <path d="M60,46 V22 l14,6 l-14,6" fill="#be123c" stroke="${ink}" stroke-width="1.4"/>
                <path d="M18,108 h84" stroke="${ink}" stroke-width="1.5" stroke-dasharray="4 3"/>`);
        case 3: // sea and island
            return g(`<rect x="4" y="4" width="112" height="112" rx="6" fill="#a8c5c9" opacity="0.55"/>
                <path d="M34,74 q14,-26 34,-14 q20,8 18,24 q-20,12 -52,-10 Z" fill="#d9c08c" stroke="${ink}" stroke-width="1.8"/>
                <path d="M58,58 v-16 M58,42 q-10,-2 -14,6 M58,42 q10,-2 14,6 M58,42 q-4,-8 -12,-8 M58,42 q4,-8 12,-8" stroke="#4d7c3a" stroke-width="2" fill="none" stroke-linecap="round"/>
                <path d="M12,24 q6,-4 12,0 t12,0 M76,98 q6,-4 12,0 t12,0 M14,98 q6,-4 12,0" fill="none" stroke="#3f6f7a" stroke-width="1.6"/>`);
        case 4: // river and bridge
            return g(`<path d="M10,10 C40,30 20,60 52,70 S88,96 110,112" fill="none" stroke="#8fb3c0" stroke-width="16" stroke-linecap="round"/>
                <path d="M10,10 C40,30 20,60 52,70 S88,96 110,112" fill="none" stroke="${ink}" stroke-width="1.2" stroke-dasharray="3 4"/>
                <path d="M36,52 l26,20" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><path d="M36,52 l26,20" stroke="#cbb38a" stroke-width="4" stroke-linecap="round"/>
                <circle cx="88" cy="30" r="10" fill="#7c9a5a" stroke="${ink}" stroke-width="1.5"/><circle cx="24" cy="98" r="8" fill="#7c9a5a" stroke="${ink}" stroke-width="1.5"/>`);
        default: // the X
            return g(`<path d="M20,90 q20,-30 50,-20 q30,10 34,-30" fill="none" stroke="#be123c" stroke-width="2.4" stroke-dasharray="5 5" stroke-linecap="round"/>
                <path d="M88,24 l20,20 M108,24 l-20,20" stroke="#be123c" stroke-width="5" stroke-linecap="round"/>
                <g transform="translate(30 40)"><circle r="14" fill="#fffaf0" stroke="${ink}" stroke-width="1.5"/><path d="M0,-12 L3,0 L0,12 L-3,0 Z" fill="${ink}"/><path d="M-12,0 L0,-3 L12,0 L0,3 Z" fill="#a8896a"/></g>`);
    }
}

/** The torn treasure map: six pieces, one restored per riddle solved. */
export function mapSvg(restored = 0, { newest = -1, name = '', label = 'Treasure map' } = {}) {
    const id = uid('tgm');
    const complete = restored >= 6;
    const cells = MAP_CELLS.map(([x, y], i) => {
        const on = i < restored;
        if (on) {
            return `<g class="tg-mappiece is-restored${i === newest ? ' is-new' : ''}" style="--i:${i}">
                <rect x="${x + 3}" y="${y + 3}" width="114" height="114" rx="4" fill="url(#${id}p)"/>
                ${mapPieceArt(i, x, y)}
            </g>`;
        }
        return `<g class="tg-mappiece is-torn">
            <rect x="${x + 6}" y="${y + 6}" width="108" height="108" rx="10" fill="rgba(30,20,10,0.55)" stroke="rgba(253,230,138,0.45)" stroke-width="1.6" stroke-dasharray="7 6"/>
            <text x="${x + 60}" y="${y + 72}" text-anchor="middle" class="tg-mappiece__q">?</text>
        </g>`;
    }).join('');
    return `<svg class="tg-map${complete ? ' is-complete' : ''}" viewBox="-8 -8 376 256" role="img" aria-label="${esc(label)}: ${restored} of 6 pieces restored">
        <defs>
            <linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf0d4"/><stop offset="0.6" stop-color="#f1dcaa"/><stop offset="1" stop-color="#e2c486"/></linearGradient>
            <radialGradient id="${id}v" cx="50%" cy="50%" r="70%"><stop offset="0.6" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(107,68,35,0.35)"/></radialGradient>
        </defs>
        <path d="M-4,4 L20,-4 L60,0 L110,-5 L170,1 L230,-4 L300,2 L366,-3 L362,40 L367,110 L361,170 L366,244 L300,240 L220,246 L150,240 L80,245 L20,240 L-5,244 L1,180 L-4,120 L2,60 Z" fill="rgba(60,38,18,0.55)"/>
        ${cells}
        <rect x="0" y="0" width="360" height="240" fill="url(#${id}v)" pointer-events="none"/>
        ${complete ? `<g class="tg-map__seal"><circle cx="330" cy="212" r="20" fill="#be123c" stroke="#7f1d1d" stroke-width="2"/><path d="M322,212 l6,6 l12,-12" fill="none" stroke="#fff1f2" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}
        ${name ? `<text x="180" y="-14" text-anchor="middle" class="tg-map__name">${esc(name)}</text>` : ''}
    </svg>`;
}

const SIGILS = [
    '<circle r="4.5"/><path d="M0,-9v3M0,6v3M-9,0h3M6,0h3M-6.4,-6.4l2.1,2.1M4.3,4.3l2.1,2.1M-6.4,6.4l2.1,-2.1M4.3,-4.3l2.1,-2.1" fill="none"/>',
    '<path d="M3,-8 a8,8 0 1 0 0,16 a6.5,6.5 0 1 1 0,-16 z"/>',
    '<path d="M0,-9 L2.6,-2.8 L9,-2.8 L3.9,1.2 L5.8,8 L0,4 L-5.8,8 L-3.9,1.2 L-9,-2.8 L-2.6,-2.8 Z"/>',
    '<path d="M0,9 C-9,2 -7,-7 0,-9 C7,-7 9,2 0,9 Z M0,9 V-6" />',
    '<path d="M-8,5 L-9,-5 L-4,-1 L0,-8 L4,-1 L9,-5 L8,5 Z M-8,7 h16"/>',
    '<path d="M0,8 C-12,0 -7,-10 0,-4 C7,-10 12,0 0,8 Z"/>'
];

/** The council table seen from above: six candles round the rim, the Speaking Stone in the middle. */
export function tableSvg(lit = 0, { newest = -1, speaking = false, label = 'Round Table' } = {}) {
    const id = uid('tgt');
    const candles = Array.from({ length: 6 }, (_, i) => {
        const a = (-90 + i * 60) * Math.PI / 180;
        const x = (150 + Math.cos(a) * 112).toFixed(1);
        const y = (150 + Math.sin(a) * 112).toFixed(1);
        const on = i < lit;
        return `<g class="tg-candle${on ? ' is-lit' : ''}${i === newest ? ' is-new' : ''}" transform="translate(${x} ${y})" style="--i:${i}">
            <circle r="17" fill="rgba(2,44,34,0.55)"/>
            <circle r="11" fill="url(#${id}w)" stroke="#a16207" stroke-width="1.5"/>
            <g class="tg-candle__flame"><circle r="16" fill="url(#${id}h)"/><path d="M0,-11 C5,-4 4,2 0,4 C-4,2 -5,-4 0,-11 Z" fill="url(#${id}f)"/></g>
            <circle class="tg-candle__wick" r="1.8" fill="#3f2a14"/>
        </g>`;
    }).join('');
    return `<svg class="tg-table${speaking ? ' is-speaking' : ''}" viewBox="0 0 300 300" role="img" aria-label="${esc(label)}: ${lit} of 6 candles lit">
        <defs>
            <radialGradient id="${id}t" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#a86b32"/><stop offset="0.6" stop-color="#7a4a1e"/><stop offset="1" stop-color="#4a2a0e"/></radialGradient>
            <radialGradient id="${id}s" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#d1fae5"/><stop offset="0.45" stop-color="#34d399"/><stop offset="1" stop-color="#065f46"/></radialGradient>
            <radialGradient id="${id}h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(253,224,71,0.75)"/><stop offset="1" stop-color="rgba(253,224,71,0)"/></radialGradient>
            <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7c2"/><stop offset="0.5" stop-color="#fbbf24"/><stop offset="1" stop-color="#ea580c"/></linearGradient>
            <radialGradient id="${id}w" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fffbeb"/><stop offset="1" stop-color="#e7d3a3"/></radialGradient>
            <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="0.5" stop-color="#d4a017"/><stop offset="1" stop-color="#7c4a03"/></linearGradient>
        </defs>
        <circle cx="150" cy="150" r="98" fill="url(#${id}t)" stroke="url(#${id}g)" stroke-width="4"/>
        <circle cx="150" cy="150" r="86" fill="none" stroke="rgba(253,230,138,0.35)" stroke-width="1.5"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M150,150 L${(150 + Math.cos((-60 + i * 60) * Math.PI / 180) * 86).toFixed(1)},${(150 + Math.sin((-60 + i * 60) * Math.PI / 180) * 86).toFixed(1)}" stroke="rgba(30,15,5,0.35)" stroke-width="1.2"/>`).join('')}
        <circle cx="150" cy="150" r="40" fill="rgba(30,15,5,0.35)" stroke="rgba(253,230,138,0.5)" stroke-width="1.5"/>
        <g class="tg-stone"><circle class="tg-stone__halo" cx="150" cy="150" r="30" fill="rgba(52,211,153,0.25)"/>
            <path d="M150,124 C168,126 176,140 174,154 C172,168 160,176 148,175 C134,174 125,164 126,150 C127,136 136,123 150,124 Z" fill="url(#${id}s)" stroke="#022c22" stroke-width="2"/>
            <path d="M140,140 q6,-8 16,-6" stroke="rgba(255,255,255,0.75)" stroke-width="3" fill="none" stroke-linecap="round"/></g>
        ${candles}
    </svg>`;
}

/** The council banner: one sigil sewn on for every honoured council. */
export function bannerSvg(sigils = 0, { newest = -1, name = '' } = {}) {
    const id = uid('tgb');
    const slots = Array.from({ length: 6 }, (_, i) => {
        const x = i % 2 === 0 ? 42 : 78;
        const y = 44 + Math.floor(i / 2) * 34;
        const on = i < sigils;
        return `<g class="tg-sigil${on ? ' is-on' : ''}${i === newest ? ' is-new' : ''}" transform="translate(${x} ${y})">
            <circle r="13" fill="${on ? 'rgba(253,230,138,0.18)' : 'rgba(255,255,255,0.06)'}" stroke="${on ? '#fcd34d' : 'rgba(253,230,138,0.3)'}" stroke-width="1.2" stroke-dasharray="${on ? '0' : '3 3'}"/>
            ${on ? `<g class="tg-sigil__mark" fill="#fcd34d" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${SIGILS[i]}</g>` : ''}
        </g>`;
    }).join('');
    return `<svg class="tg-banner" viewBox="0 0 120 180" role="img" aria-label="Council banner${name ? `: ${esc(name)}` : ''}, ${sigils} of 6 sigils">
        <defs><linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#065f46"/><stop offset="0.5" stop-color="#059669"/><stop offset="1" stop-color="#064e3b"/></linearGradient></defs>
        <rect x="8" y="12" width="104" height="7" rx="3.5" fill="#7a4a1e"/><circle cx="8" cy="15.5" r="5" fill="#d4a017"/><circle cx="112" cy="15.5" r="5" fill="#d4a017"/>
        <path d="M18,19 H102 V160 L60,140 L18,160 Z" fill="url(#${id}c)" stroke="#fcd34d" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M24,25 H96 V152 L60,133 L24,152 Z" fill="none" stroke="rgba(253,230,138,0.45)" stroke-width="1" stroke-dasharray="3 3"/>
        ${slots}
    </svg>`;
}

// ─── The Vanishing Hoard ─────────────────────────────────────────────────────

function treasureHtml(t, i, { flip = false, answer = false } = {}) {
    if (t.gap) return `<div class="tg-treasure tg-treasure--gap" style="--i:${i}" aria-label="An empty space"><span class="tg-treasure__smoke" aria-hidden="true"></span><span class="tg-treasure__q">?</span></div>`;
    const art = t.emoji ? `<span class="tg-treasure__art" aria-hidden="true">${t.emoji}</span>` : '<span class="tg-treasure__art tg-treasure__art--gem" aria-hidden="true"><i class="fas fa-gem"></i></span>';
    return `<div class="tg-treasure${flip ? ' is-flipping' : ''}${answer ? ' is-answer' : ''}" style="--i:${i}">${art}<span class="tg-treasure__word">${esc(t.word)}</span></div>`;
}

const HOARD_COPY = {
    vanish: {
        watch: 'The dragon is asleep. Watch the hoard!',
        card: 'Stolen treasure',
        ask: (n) => `The dragon stole ${n === 1 ? 'one treasure' : `${n} treasures`}! What is missing?`,
        reveal: 'Turn the cards over. Did the class name every stolen treasure?',
        missed: 'Missed'
    },
    intruder: {
        watch: 'Watch the hoard! Something may sneak in…',
        card: 'Intruder',
        ask: (n) => `${n === 1 ? 'Something has' : `${n} things have`} sneaked into the hoard! What is new?`,
        reveal: 'Turn the cards over. Did the class spot every intruder?',
        missed: 'Not spotted'
    },
    moved: {
        watch: 'Watch where every treasure sits!',
        card: 'Moved treasure',
        ask: (n) => `The dragon swapped ${n === 2 ? 'two treasures' : `${n} treasures`}! What moved?`,
        reveal: 'Turn the cards over. Did the class name every treasure that moved?',
        missed: 'Missed'
    }
};

function hoardCopy(mode) {
    return HOARD_COPY[mode] || HOARD_COPY.vanish;
}

function modeBadge(v) {
    const m = (v.modes || []).find((x) => x.id === (v.hoard?.mode || v.mode));
    return m ? `<span class="tg-mode-badge"><i class="fas ${m.icon}" aria-hidden="true"></i> ${esc(m.label)}</span>` : '';
}

export function hoardStageHtml(v) {
    const s = v.settings || {};
    switch (v.phase) {
        case 'watch': {
            const copy = hoardCopy(v.hoard.mode);
            return `<div class="tg-play tg-play--watch">
                <div class="tg-play__head">
                    <div class="tg-timer" style="--secs:${v.seconds || s.watchSeconds}s" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="tg-timer__run" cx="22" cy="22" r="19"/></svg><span data-tg-countdown>${v.seconds || s.watchSeconds}</span></div>
                    <div><p class="tg-play__title">${copy.watch}</p><p class="tg-play__sub">Silent eyes only. Remember every treasure${v.hoard.mode === 'moved' ? ' and where it sits' : ''}. ${modeBadge(v)}</p></div>
                </div>
                <div class="tg-hoard-grid" style="--cols:${gridCols(v.hoard.treasures.length)}">${v.hoard.treasures.map((t, i) => treasureHtml(t, i)).join('')}</div>
                <div class="tg-play__foot">${ghost('The class is ready', 'hoard-sweep', 'fa-forward')}</div>
            </div>`;
        }
        case 'sweep':
            return `<div class="tg-play tg-play--sweep">
                <div class="tg-hoard-grid" style="--cols:${gridCols(v.hoard.treasures.length)}">${v.hoard.treasures.map((t, i) => treasureHtml(t, i)).join('')}</div>
                <div class="tg-wing" aria-hidden="true"><span class="tg-wing__shape"></span></div>
                <p class="tg-whoosh" aria-live="polite">Whoosh!</p>
            </div>`;
        case 'recall':
        case 'reveal': {
            const copy = hoardCopy(v.hoard.mode);
            const byId = new Map((v.hoard.all || v.hoard.treasures).map((t) => [t.id, t]));
            const answers = (v.hoard.answerIds || v.hoard.vanishIds).map((id) => byId.get(id)).filter(Boolean);
            const marks = v.marks || {};
            const flippedIds = v.phase === 'reveal' ? (v.flipped || []) : [];
            const cards = answers.map((t, i) => {
                const mark = marks[t.id];
                const flipped = flippedIds.includes(t.id);
                if (!flipped) {
                    return `<button type="button" class="tg-stolen" style="--i:${i}" ${v.phase === 'reveal' ? `data-tg-action="hoard-flip" data-id="${t.id}"` : 'disabled'} aria-label="${copy.card} ${i + 1}">
                        <span class="tg-stolen__seal" aria-hidden="true"><i class="fas fa-dragon"></i></span><span class="tg-stolen__n">${i + 1}</span></button>`;
                }
                return `<div class="tg-stolen is-flipped${mark ? ` is-${mark}` : ''}" style="--i:${i}">
                    ${treasureHtml(t, i)}
                    ${mark ? `<span class="tg-stolen__verdict">${mark === 'found' ? '<i class="fas fa-check"></i> Named!' : `<i class="fas fa-xmark"></i> ${copy.missed}`}</span>`
                        : `<span class="tg-stolen__ask"><button type="button" class="tg-mark tg-mark--yes" data-tg-action="hoard-mark" data-id="${t.id}" data-mark="found"><i class="fas fa-check"></i> We said it</button>
                           <button type="button" class="tg-mark tg-mark--no" data-tg-action="hoard-mark" data-id="${t.id}" data-mark="missed"><i class="fas fa-xmark"></i> ${copy.missed}</button></span>`}
                </div>`;
            }).join('');
            const frames = v.frames || [];
            const sub = v.phase === 'recall'
                ? (s.shuffle ? 'The dragon shuffled the hoard too. Talk together, then agree.' : 'Talk together and agree on your answer.')
                : copy.reveal;
            return `<div class="tg-play tg-play--recall tg-play--${esc(v.hoard.mode)}">
                <p class="tg-play__title">${copy.ask(answers.length)}</p>
                <p class="tg-play__sub">${sub}</p>
                <div class="tg-hoard-grid tg-hoard-grid--after" style="--cols:${gridCols(v.hoard.after.length)}">${v.hoard.after.map((t, i) => treasureHtml(t, i, { answer: flippedIds.includes(t.id) && v.hoard.mode !== 'vanish' })).join('')}</div>
                <div class="tg-stolen-row">${cards}</div>
                ${v.phase === 'recall' ? `${chips(frames.map(esc))}<div class="tg-play__foot">${cta('Check our answers', 'hoard-check', { icon: 'fa-dragon', extra: ' data-remote="Check our answers" data-remote-primary' })}</div>` : ''}
            </div>`;
        }
        case 'result': {
            const ok = v.result?.success;
            const copy = hoardCopy(v.hoard?.mode);
            const done = { vanish: 'Every stolen treasure was named.', intruder: 'Every intruder was caught.', moved: 'Every moved treasure was spotted.' }[v.hoard?.mode] || 'Every treasure was named.';
            return `<div class="tg-play tg-play--result ${ok ? 'is-win' : 'is-lose'}">
                <div class="tg-result-art">${vaultSvg(v.lit, { newest: ok ? v.lit - 1 : -1, open: ok })}</div>
                <div class="tg-result-copy">
                    <p class="tg-result__kicker">${ok ? 'Hoard sealed' : 'The dragon wins this time'}</p>
                    <p class="tg-result__title">${ok ? (v.result.keepsakeDone ? `${esc(v.result.keepsakeDone.name)} is complete!` : 'A new rune glows on the vault!') : 'The dragon keeps its treasure.'}</p>
                    <p class="tg-result__sub">${resultNote(v.result, ok ? done : `${copy.missed}: ${esc(v.result.missed.join(', '))}. Try a fresh hoard!`)}</p>
                    <div class="tg-play__foot">${cta(ok ? 'Back to the vault' : 'Try a new hoard', ok ? 'hoard-home' : 'hoard-start', { icon: ok ? 'fa-dungeon' : 'fa-rotate' })}</div>
                </div>
            </div>`;
        }
        default: {
            const theme = (v.themes || []).find((t) => t.id === v.themeId);
            const mode = (v.modes || []).find((m) => m.id === v.mode);
            return `<div class="tg-home">
                <div class="tg-home__art">${vaultSvg(v.lit, { label: v.vaultName })}</div>
                <div class="tg-home__copy">
                    <p class="tg-home__kicker">Vault ${v.vaultNo} · ${esc(v.vaultName)}</p>
                    <p class="tg-home__title">${v.lit} of 8 runes lit</p>
                    <p class="tg-home__sub">Each hoard you seal lights a rune. Light all eight to seal the vault for the shelf.</p>
                    ${chips([
                        `<span aria-hidden="true">${theme ? theme.icon : '🎲'}</span> ${theme ? esc(theme.name) : 'Mixed treasure'}`,
                        `<i class="fas ${mode ? mode.icon : 'fa-dice'}"></i> ${mode ? esc(mode.label) : 'Dragon’s choice'}`,
                        `<i class="fas fa-gem"></i> ${s.count} treasures`,
                        `<i class="fas fa-hourglass-half"></i> ${s.watchSeconds}s to watch`,
                        ...(s.shuffle ? ['<i class="fas fa-shuffle"></i> the hoard shuffles'] : [])
                    ])}
                    <div class="tg-play__foot">${cta('Gather the hoard', 'hoard-start', { icon: 'fa-gem', extra: ' data-remote="Gather the hoard" data-remote-primary' })}</div>
                </div>
            </div>`;
        }
    }
}

function gridCols(n) {
    if (n <= 4) return n;
    if (n <= 6) return 3;
    if (n <= 8) return 4;
    if (n <= 10) return 5;
    return 6;
}

function resultNote(result, line) {
    if (!result) return line;
    let extra = '';
    if (result.success && result.counted) extra = result.starMoment ? ' Two rounds won: a Star moment!' : ' A knot is tied toward the next Star.';
    else if (result.success && !result.counted) extra = ' Practice round: today’s knot was already tied.';
    return line + extra;
}

// ─── The Torn Map ────────────────────────────────────────────────────────────

function optionCards(riddle, { out = [], ruled = [], interactive = false, correct = -1 } = {}) {
    return `<div class="tg-options" style="--n:${riddle.options.length}">${riddle.options.map((o, i) => {
        const gone = out.includes(i) || ruled.includes(i);
        const state = i === correct ? ' is-correct' : out.includes(i) ? ' is-out' : ruled.includes(i) ? ' is-ruled' : '';
        const tag = interactive && !gone ? 'button' : 'div';
        return `<${tag}${tag === 'button' ? ` type="button" data-tg-action="map-choose" data-i="${i}" data-remote="${esc(o.word)}"` : ''} class="tg-option${state}" style="--i:${i}">
            <span class="tg-option__art" aria-hidden="true">${o.emoji}</span><span class="tg-option__word">${esc(o.word)}</span></${tag}>`;
    }).join('')}</div>`;
}

function stepTrail(v) {
    const total = v.adventure?.riddles?.length || 6;
    const at = Math.min(v.restored || 0, total - 1);
    return `<span class="tg-trail" aria-label="Step ${at + 1} of ${total}">${Array.from({ length: total }, (_, i) =>
        `<span class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"></span>`).join('')}</span>`;
}

function beatHtml(v) {
    if (v.fromReserve) {
        return '<p class="tg-beat tg-beat--side"><i class="fas fa-signs-post" aria-hidden="true"></i> The story path is blocked, so the class takes a side path.</p>';
    }
    const intro = (v.restored || 0) === 0 && v.adventure?.intro ? `<p class="tg-beat tg-beat--intro">${esc(v.adventure.intro)}</p>` : '';
    return `${intro}${v.riddle?.beat ? `<p class="tg-beat"><i class="fas fa-feather" aria-hidden="true"></i> ${esc(v.riddle.beat)}</p>` : ''}`;
}

function scrapBody(c, { big = false } = {}) {
    const pic = c.pic ? `<span class="tg-scrap__pic${big ? ' tg-scrap__pic--big' : ''}" aria-hidden="true">${c.pic}</span>` : '';
    return `${pic}<span class="tg-scrap__text">${esc(c.text)}</span>`;
}

export function mapStageHtml(v) {
    const r = v.riddle;
    switch (v.phase) {
        case 'riddle':
            return `<div class="tg-play tg-play--riddle">
                <p class="tg-riddle__kicker"><i class="fas fa-scroll" aria-hidden="true"></i> ${esc(v.mapName || 'The riddle on the map')} ${stepTrail(v)}</p>
                ${beatHtml(v)}
                <p class="tg-riddle__ask">${esc(r.ask)}</p>
                ${optionCards(r)}
                <p class="tg-play__sub">Every group gets one scrap of the map. Only together can you rule out the wrong answers.</p>
                <div class="tg-play__foot">${cta('Deal the scraps', 'map-deal', { icon: 'fa-hand-holding', extra: ' data-remote="Deal the scraps" data-remote-primary' })}</div>
            </div>`;
        case 'deal': {
            const i = v.dealIndex || 0;
            const shown = Boolean(v.dealShown);
            const last = i >= r.clues.length - 1;
            return `<div class="tg-play tg-play--deal">
                <p class="tg-riddle__ask tg-riddle__ask--small">${esc(r.ask)}</p>
                <div class="tg-scrap-stage">
                    <div class="tg-scrap tg-scrap--big${shown ? ' is-shown' : ''}" style="--r:${(i % 2 ? 1.6 : -1.4)}deg">
                        <span class="tg-scrap__group">Group ${i + 1}</span>
                        ${shown ? `<p class="tg-scrap__body">${scrapBody(r.clues[i], { big: true })}</p>` : `<p class="tg-scrap__cover"><i class="fas fa-eye-slash" aria-hidden="true"></i> Group ${i + 1}, come and look. Everyone else, eyes closed!</p>`}
                    </div>
                    <div class="tg-scrap-dots" aria-hidden="true">${r.clues.map((_, k) => `<span class="${k < i ? 'is-done' : k === i ? 'is-now' : ''}"></span>`).join('')}</div>
                </div>
                <div class="tg-play__foot">${shown
                    ? cta(last ? 'Hide it and pool the clues' : 'Hide it, next group', last ? 'map-pool' : 'map-next-scrap', { icon: last ? 'fa-people-group' : 'fa-arrow-right' })
                    : cta(`Show Group ${i + 1}’s scrap`, 'map-show-scrap', { icon: 'fa-eye' })}</div>
            </div>`;
        }
        case 'pool': {
            const ruled = ruledOutOptions(r, v.ruled || []);
            return `<div class="tg-play tg-play--pool">
                <p class="tg-riddle__ask">${esc(r.ask)}</p>
                ${optionCards(r, { out: v.out || [], ruled, interactive: true })}
                ${v.wrongNote ? `<p class="tg-pool__note" role="status"><i class="fas fa-wind" aria-hidden="true"></i> ${esc(v.wrongNote)}</p>` : '<p class="tg-play__sub">Each group reads its scrap aloud. Cross out what it rules out, then tap the class’s answer.</p>'}
                <div class="tg-scrap-row">${r.clues.map((c, k) => {
                    const open = (v.openScraps || []).includes(k);
                    const crossed = (v.ruled || []).includes(k);
                    return `<div class="tg-scrap tg-scrap--slot${open ? ' is-shown' : ''}${crossed ? ' is-crossed' : ''}" style="--r:${(k % 2 ? 1.2 : -1.2)}deg">
                        <button type="button" class="tg-scrap__toggle" data-tg-action="map-toggle-scrap" data-i="${k}" aria-pressed="${open}">
                            <span class="tg-scrap__group">Group ${k + 1}</span>
                            ${open ? scrapBody(c) : '<span class="tg-scrap__cover"><i class="fas fa-scroll"></i> Tap to show</span>'}
                        </button>
                        ${open ? `<button type="button" class="tg-scrap__rule" data-tg-action="map-ruleout" data-i="${k}" aria-pressed="${crossed}"><i class="fas ${crossed ? 'fa-rotate-left' : 'fa-xmark'}" aria-hidden="true"></i> ${crossed ? 'Undo' : 'Cross it out'}</button>` : ''}
                    </div>`;
                }).join('')}</div>
                ${chips((v.frames || []).map(esc))}
            </div>`;
        }
        case 'solved': {
            const ok = v.result?.success !== false;
            const done = v.result?.keepsakeDone;
            return `<div class="tg-play tg-play--result ${ok ? 'is-win' : 'is-lose'}">
                <div class="tg-result-art tg-result-art--map">${mapSvg(v.restored, { newest: ok ? v.restored - 1 : -1 })}</div>
                <div class="tg-result-copy">
                    <p class="tg-result__kicker">${ok ? `Riddle solved: ${esc(r.options[r.answer].word)}` : 'The map stays torn'}</p>
                    <p class="tg-result__title">${ok ? (done ? `${esc(done.name)} is whole again!` : 'A piece of the map is back!') : `It was the ${esc(r.options[r.answer].word)}.`}</p>
                    ${ok && done && v.finale ? `<p class="tg-beat tg-beat--finale"><i class="fas fa-crown" aria-hidden="true"></i> ${esc(v.finale)}</p>` : ''}
                    <p class="tg-result__sub">${resultNote(v.result, ok ? ((v.attempts || 1) === 1 ? 'Solved on the first try. Every scrap mattered.' : 'Solved on the second try. Good thinking together.') : 'Read every scrap aloud before you choose. The next try takes a side path.')}</p>
                    <div class="tg-play__foot">${cta(ok ? 'Back to the map' : 'Try again', ok ? 'map-home' : 'map-start', { icon: ok ? 'fa-map' : 'fa-scroll' })}</div>
                </div>
            </div>`;
        }
        default:
            return `<div class="tg-home tg-home--map">
                <div class="tg-home__art tg-home__art--map">${mapSvg(v.restored, { label: v.mapName })}</div>
                <div class="tg-home__copy">
                    <p class="tg-home__kicker">Map ${v.mapNo} · ${esc(v.mapName)}</p>
                    <p class="tg-home__title">${v.restored} of 6 pieces restored</p>
                    <p class="tg-home__sub">${v.adventureIntro && !v.restored ? esc(v.adventureIntro) : 'Solve the next riddle together to bring back a piece. Six riddles tell the whole adventure.'}</p>
                    ${chips([`<i class="fas fa-people-group"></i> ${v.scraps} groups, one scrap each`, `<i class="fas fa-list-check"></i> ${v.scraps + 1} answers to choose from`, '<i class="fas fa-hand-pointer"></i> Two tries to find it'])}
                    <div class="tg-play__foot">${cta(v.restored ? 'Continue the adventure' : 'Unroll the first riddle', 'map-start', { icon: 'fa-scroll', extra: ' data-remote="Unroll a riddle" data-remote-primary' })}</div>
                </div>
            </div>`;
    }
}

// ─── The Round Table ─────────────────────────────────────────────────────────

function framesBlock(frames) {
    const f = frames || { speak: [], echo: [], kind: [] };
    const row = (icon, title, items) => `<div class="tg-frames__row"><span class="tg-frames__label"><i class="fas ${icon}" aria-hidden="true"></i> ${title}</span>${items.map((t) => `<span class="tg-chip">${esc(t)}</span>`).join('')}</div>`;
    return `<div class="tg-frames">${row('fa-comment', 'Say', f.speak)}${row('fa-repeat', 'Echo', f.echo)}${row('fa-heart', 'Kindly', f.kind)}</div>`;
}

function choicesHtml(q, { big = false } = {}) {
    if (!q?.choices?.length) return '';
    return `<div class="tg-choices${big ? ' tg-choices--big' : ''}" style="--n:${q.choices.length}">${q.choices.map(([emoji, label], i) =>
        `<span class="tg-choice" style="--i:${i}"><span class="tg-choice__art" aria-hidden="true">${emoji}</span><span class="tg-choice__label">${esc(label)}</span></span>`).join('')}</div>`;
}

function kindChip(v) {
    const meta = v.kindMeta?.[v.question?.kind];
    return meta ? `<span class="tg-mode-badge"><i class="fas ${meta.icon}" aria-hidden="true"></i> ${esc(meta.label)}</span>` : '';
}

function kindFilter(v) {
    const kinds = v.kinds || [];
    if (kinds.length < 2) return '';
    const btn = (id, label, icon) => `<button type="button" class="tg-kind${(v.kind || 'any') === id ? ' is-on' : ''}" data-tg-action="council-kind" data-kind="${id}" aria-pressed="${(v.kind || 'any') === id}"><i class="fas ${icon}" aria-hidden="true"></i> ${esc(label)}</button>`;
    return `<div class="tg-kinds" role="group" aria-label="Question type">${btn('any', 'Any', 'fa-shuffle')}${kinds.map((k) => btn(k, v.kindMeta[k].label, v.kindMeta[k].icon)).join('')}</div>`;
}

function helpersHtml(q) {
    const words = q?.words?.length ? `<div class="tg-qwords"><span class="tg-frames__label"><i class="fas fa-key" aria-hidden="true"></i> Useful words</span>${q.words.map((w) => `<span class="tg-chip tg-chip--word">${esc(w)}</span>`).join('')}</div>` : '';
    const think = q?.think?.length ? `<ul class="tg-think">${q.think.map((t) => `<li><i class="fas fa-lightbulb" aria-hidden="true"></i> ${esc(t)}</li>`).join('')}</ul>` : '';
    return words + think;
}

function voteHtml(v) {
    const opts = v.voteOptions || [];
    const counts = v.votes || {};
    return `<div class="tg-play tg-play--vote">
        <p class="tg-riddle__kicker"><i class="fas fa-hand" aria-hidden="true"></i> The Kingdom Vote</p>
        <p class="tg-council__q tg-council__q--small">${esc(v.question.text)}</p>
        <p class="tg-play__sub">Hands up for each answer. Every vote counts the same, and every choice is respected.</p>
        <div class="tg-vote" style="--n:${opts.length}">${opts.map((o, i) => `<div class="tg-vote__opt" style="--i:${i}">
            <span class="tg-vote__art" aria-hidden="true">${o.emoji}</span>
            <span class="tg-vote__label">${esc(o.label)}</span>
            <span class="tg-vote__count"><button type="button" class="tg-step" data-tg-action="council-vote-step" data-i="${i}" data-d="-1" aria-label="One fewer vote for ${esc(o.label)}"${(counts[i] || 0) <= 0 ? ' disabled' : ''}><i class="fas fa-minus"></i></button>
                <strong>${counts[i] || 0}</strong>
                <button type="button" class="tg-step" data-tg-action="council-vote-step" data-i="${i}" data-d="1" aria-label="One more vote for ${esc(o.label)}"><i class="fas fa-plus"></i></button></span>
        </div>`).join('')}</div>
        <div class="tg-play__foot">${cta('Record the vote', 'council-vote-done', { icon: 'fa-check' })}</div>
    </div>`;
}

export function councilStageHtml(v) {
    const pictureFirst = v.league === 'prejunior';
    switch (v.phase) {
        case 'question':
            return `<div class="tg-play tg-play--question${pictureFirst ? ' is-picture-first' : ''}">
                <p class="tg-riddle__kicker"><i class="fas fa-crown" aria-hidden="true"></i> The kingdom asks the council ${kindChip(v)}</p>
                <p class="tg-council__q">${esc(v.question.text)}</p>
                ${choicesHtml(v.question, { big: pictureFirst })}
                ${helpersHtml(v.question)}
                ${framesBlock(v.frames)}
                ${kindFilter(v)}
                <div class="tg-speakers">
                    <span>Speakers</span>
                    <button type="button" class="tg-step" data-tg-action="council-speakers" data-d="-1" aria-label="Fewer speakers"${v.speakers <= 2 ? ' disabled' : ''}><i class="fas fa-minus"></i></button>
                    <strong>${v.speakers}</strong>
                    <button type="button" class="tg-step" data-tg-action="council-speakers" data-d="1" aria-label="More speakers"${v.speakers >= 12 ? ' disabled' : ''}><i class="fas fa-plus"></i></button>
                </div>
                <div class="tg-play__foot">${ghost('Another question', 'council-another', 'fa-shuffle')}${cta('Pass the stone to the first speaker', 'council-begin', { icon: 'fa-gem', extra: ' data-remote="Pass the stone" data-remote-primary' })}</div>
            </div>`;
        case 'speaking': {
            const k = v.speaker;
            const last = k >= v.speakers;
            const needsEcho = k > 1;
            const echoed = (v.echoed || []).includes(k);
            return `<div class="tg-play tg-play--speaking">
                <p class="tg-council__q tg-council__q--small">${esc(v.question.text)}</p>
                ${choicesHtml(v.question)}
                <div class="tg-speaker">
                    <div class="tg-speaker__stone">
                        <div class="tg-timer tg-timer--stone" style="--secs:${v.seconds}s" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="tg-timer__run" cx="22" cy="22" r="19"/></svg></div>
                        <span class="tg-speaker__gem" aria-hidden="true"></span>
                    </div>
                    <div class="tg-speaker__copy">
                        <p class="tg-speaker__n">Speaker ${k} <small>of ${v.speakers}</small></p>
                        <p class="tg-speaker__rule">${needsEcho ? `<i class="fas fa-repeat" aria-hidden="true"></i> First, echo one thing Speaker ${k - 1} said.` : '<i class="fas fa-comment" aria-hidden="true"></i> Share your idea. Everyone else listens.'}</p>
                    </div>
                </div>
                <div class="tg-council-ctrls">
                    ${needsEcho ? `<button type="button" class="tg-toggle${echoed ? ' is-on' : ''}" data-tg-action="council-echo" aria-pressed="${echoed}"><i class="fas fa-repeat"></i> ${echoed ? 'Echoed!' : 'They echoed'}</button>` : ''}
                    <button type="button" class="tg-toggle tg-toggle--warn" data-tg-action="council-interrupt"><i class="fas fa-hand"></i> Interrupted${v.interruptions ? ` <b>${v.interruptions}</b>` : ''}</button>
                </div>
                <div class="tg-council-tally">${Array.from({ length: v.speakers }, (_, i) => `<span class="${i + 1 < k ? 'is-done' : i + 1 === k ? 'is-now' : ''}${(v.echoed || []).includes(i + 1) ? ' is-echo' : ''}"></span>`).join('')}</div>
                <div class="tg-play__foot">${cta(last ? 'Close the council' : 'Pass the stone', last ? 'council-close' : 'council-pass', { icon: last ? 'fa-gavel' : 'fa-arrow-right', extra: ` data-remote="${last ? 'Close the council' : 'Pass the stone'}" data-remote-primary` })}</div>
            </div>`;
        }
        case 'vote':
            return voteHtml(v);
        case 'verdict': {
            const vd = v.verdict;
            return `<div class="tg-play tg-play--verdict">
                <p class="tg-riddle__kicker"><i class="fas fa-scale-balanced" aria-hidden="true"></i> How did the council go?</p>
                <div class="tg-verdict">
                    <div class="tg-verdict__item${vd.echoedAll ? ' is-good' : ''}"><strong>${v.echoes}/${vd.needed}</strong><span>speakers echoed</span></div>
                    <div class="tg-verdict__item${vd.peaceful ? ' is-good' : ''}"><strong>${v.interruptions}</strong><span>interruptions</span></div>
                    <div class="tg-verdict__item is-good"><strong>${v.speakers}</strong><span>voices heard</span></div>
                </div>
                ${v.voteLine ? `<p class="tg-vote__result"><i class="fas fa-hand" aria-hidden="true"></i> The Kingdom voted: ${esc(v.voteLine)}</p>` : ''}
                <p class="tg-play__sub">${vd.honoured ? 'Every voice was echoed and nobody interrupted. This council looks honoured.' : 'Some rules slipped. You decide: was it still a council of respect?'}</p>
                <div class="tg-play__foot">${(v.voteOptions || []).length ? ghost(v.voteLine ? 'Vote again' : 'Hold a Kingdom Vote', 'council-vote', 'fa-hand') : ''}${ghost('Hold it again next lesson', 'council-fail', 'fa-clock-rotate-left')}${cta('The council was honoured', 'council-honour', { icon: 'fa-fire-flame-curved', tone: vd.honoured ? '' : 'soft' })}</div>
            </div>`;
        }
        case 'result': {
            const ok = v.result?.success;
            return `<div class="tg-play tg-play--result ${ok ? 'is-win' : 'is-lose'}">
                <div class="tg-result-art">${tableSvg(v.lit, { newest: ok ? v.lit - 1 : -1 })}</div>
                <div class="tg-result-copy">
                    <p class="tg-result__kicker">${ok ? 'Council honoured' : 'The council will meet again'}</p>
                    <p class="tg-result__title">${ok ? (v.result.keepsakeDone ? `${esc(v.result.keepsakeDone.name)} is raised!` : 'A new candle is lit!') : 'Next lesson, the stone passes again.'}</p>
                    <p class="tg-result__sub">${resultNote(v.result, ok ? 'Listening, waiting and kind words: that is respect.' : 'Respect takes practice. Every council makes it stronger.')}</p>
                    <div class="tg-play__foot">${cta('Back to the table', 'council-home', { icon: 'fa-chess-rook' })}</div>
                </div>
            </div>`;
        }
        default:
            return `<div class="tg-home tg-home--council">
                <div class="tg-home__art">${tableSvg(v.lit, { label: v.bannerName })}</div>
                <div class="tg-home__copy">
                    <p class="tg-home__kicker">Council ${v.bannerNo} · ${esc(v.bannerName)}</p>
                    <p class="tg-home__title">${v.lit} of 6 candles lit</p>
                    <ul class="tg-rules">
                        <li><i class="fas fa-gem" aria-hidden="true"></i> Only the one holding the Speaking Stone speaks.</li>
                        <li><i class="fas fa-repeat" aria-hidden="true"></i> The Echo Rule: first say one thing the last speaker said.</li>
                        <li><i class="fas fa-hand" aria-hidden="true"></i> Nobody interrupts. Wait for the stone.</li>
                    </ul>
                    <div class="tg-play__foot">${cta('Call the council', 'council-start', { icon: 'fa-bell', extra: ' data-remote="Call the council" data-remote-primary' })}</div>
                </div>
            </div>`;
    }
}

// ─── Desk: controls, guide and shelf ─────────────────────────────────────────

const STEPS = {
    hoard: [
        { phases: ['vault'], title: 'Gather the hoard', hint: 'Choose a treasure chest and a round type, or let the dragon choose. Treasures match the class’s league; this lesson’s words can join them.' },
        { phases: ['watch', 'sweep', 'recall'], title: 'Watch, then remember', hint: 'Silent watching while the dragon sleeps. Then the class agrees what vanished, what sneaked in, or what moved.' },
        { phases: ['reveal', 'result'], title: 'Check the vault', hint: 'Turn each card. All named means the hoard is sealed.' }
    ],
    map: [
        { phases: ['map', 'riddle'], title: 'Unroll a riddle', hint: 'Read the story line aloud, then the question and the possible answers. Six riddles tell one adventure.' },
        { phases: ['deal'], title: 'Deal the scraps', hint: 'Each group sees only its own scrap. You can print them as cards instead.' },
        { phases: ['pool', 'solved'], title: 'Pool the clues', hint: 'Groups read their scraps aloud. Cross out each scrap once the class agrees what it rules out.' }
    ],
    council: [
        { phases: ['table', 'question'], title: 'Bring a question', hint: 'A question with no right answer, matched to the league. Choose a type, or take any.' },
        { phases: ['speaking'], title: 'Pass the Speaking Stone', hint: 'Each speaker echoes the last one before sharing. Tap when they do.' },
        { phases: ['verdict', 'vote', 'result'], title: 'Honour the council', hint: 'Hold a Kingdom Vote if you like. You have the last word on whether the council kept the rules.' }
    ]
};

function hoardPickers(v) {
    const themes = v.themes || [];
    const modes = v.modes || [];
    const modeBtn = (id, label, icon) => `<button type="button" class="tg-kind${(v.mode || 'auto') === id ? ' is-on' : ''}" data-tg-action="hoard-mode" data-mode="${id}" aria-pressed="${(v.mode || 'auto') === id}"><i class="fas ${icon}" aria-hidden="true"></i> ${esc(label)}</button>`;
    return `<div class="tg-gm__pickers">
        <label class="tg-gm__pick"><span><i class="fas fa-box-open" aria-hidden="true"></i> Treasure chest</span>
            <select class="tg-select" data-tg-input="hoard-theme" aria-label="Treasure chest">
                <option value=""${v.themeId ? '' : ' selected'}>🎲 Mixed treasure</option>
                ${themes.map((t) => `<option value="${esc(t.id)}"${t.id === v.themeId ? ' selected' : ''}>${t.icon} ${esc(t.name)}</option>`).join('')}
            </select></label>
        <div class="tg-kinds" role="group" aria-label="Round type">${modeBtn('auto', 'Dragon’s choice', 'fa-dice')}${modes.map((m) => modeBtn(m.id, m.label, m.icon)).join('')}</div>
    </div>`;
}

/** The Game Master bar under the board: where the round is, what to do now, and the tools for it. */
export function controlsHtml(gameKey, v) {
    const steps = STEPS[gameKey];
    const at = Math.max(0, steps.findIndex((s) => s.phases.includes(v.phase)));
    const busy = !['vault', 'map', 'table', 'result', 'solved'].includes(v.phase);
    const tools = [];
    let drawer = '';
    if (gameKey === 'hoard' && v.phase === 'vault') {
        tools.push(`<label class="tg-switch"><input type="checkbox" data-tg-input="hoard-use-words"${v.useWords ? ' checked' : ''}><span></span> Use this lesson’s words</label>`);
        drawer = `${hoardPickers(v)}<div class="tg-gm__drawer${v.useWords ? '' : ' hidden'}" data-tg-words-drawer>
            <textarea data-tg-input="hoard-words" class="tg-textarea" rows="2" placeholder="castle, lantern, brave…" aria-label="Lesson words, separated by commas">${esc(v.wordsText || '')}</textarea>
            <p class="tg-gm__note">Separate words with commas. They join the hoard as treasures.</p>
        </div>`;
    }
    if (gameKey === 'map' && v.phase === 'riddle') tools.push(ghost('Take a side path', 'map-another', 'fa-signs-post'));
    if (gameKey === 'map' && v.riddle && ['riddle', 'deal', 'pool'].includes(v.phase)) tools.push(ghost('Print the scraps', 'map-print', 'fa-print'));
    if (busy) tools.push(ghost('Stop this round', `${gameKey}-abandon`, 'fa-xmark'));
    const stepper = steps.map((s, i) => {
        const state = i < at ? ' is-done' : i === at ? ' is-now' : '';
        return `<li class="tg-gm__step${state}"${i === at ? ' aria-current="step"' : ''}>
            <span class="tg-gm__n" aria-hidden="true">${i < at ? '<i class="fas fa-check"></i>' : i + 1}</span>
            <span class="tg-gm__title">${s.title}</span>
        </li>`;
    }).join('');
    return `<div class="tg-gm__row">
            <span class="tg-gm__label"><i class="fas fa-chess-king" aria-hidden="true"></i> Game Master</span>
            <ol class="tg-gm__steps">${stepper}</ol>
            ${tools.length ? `<div class="tg-gm__tools">${tools.join('')}</div>` : ''}
        </div>
        <p class="tg-gm__hint"><i class="fas fa-circle-info" aria-hidden="true"></i> ${steps[at].hint}</p>
        ${drawer}`;
}

/** Shown in the Game Master bar before a class is chosen. */
export function controlsNoClassHtml() {
    return `<div class="tg-gm__row">
            <span class="tg-gm__label"><i class="fas fa-chess-king" aria-hidden="true"></i> Game Master</span>
            <p class="tg-gm__hint tg-gm__hint--solo"><i class="fas fa-hand-pointer" aria-hidden="true"></i> Choose a class from the header to begin.</p>
        </div>`;
}

/** The last few rounds this class played. */
export function logHtml(log = [], hasClass = true) {
    if (!hasClass) return '<p class="tg-recent__empty">Choose a class to see its rounds.</p>';
    const rows = (log || []).slice(0, 5).map((e) => `<li class="tg-log__row${e.ok ? ' is-ok' : ''}${e.ok && e.counted ? ' is-knot' : ''}">
        <span class="tg-log__icon" aria-hidden="true"><i class="fas ${e.ok ? (e.counted ? 'fa-star' : 'fa-check') : 'fa-wind'}"></i></span>
        <span class="tg-log__what"><strong>${e.ok ? (e.counted ? 'Won · knot tied' : 'Won · practice') : 'Not this time'}</strong>${e.note ? `<em>${esc(e.note)}</em>` : ''}</span>
        <span class="tg-log__date">${esc(e.date || '')}</span></li>`).join('');
    return rows
        ? `<ul class="tg-log">${rows}</ul>`
        : '<p class="tg-recent__empty">No rounds yet. The first win ties a knot toward the next star.</p>';
}

export function shelfHtml(gameKey, shelf = [], hasClass = true) {
    const label = { hoard: 'vaults', map: 'maps', council: 'banners' }[gameKey];
    if (!hasClass) return `<p class="sw-shelf__empty">Choose a class to see its ${label}.</p>`;
    if (!shelf.length) {
        const first = { hoard: 'Light all eight runes to seal the first vault.', map: 'Restore all six pieces to finish the first map.', council: 'Light all six candles to raise the first banner.' }[gameKey];
        return `<div class="tg-shelf-empty"><span aria-hidden="true">${TRAINING_GAMES[gameKey].emoji}</span><p>No ${label} yet. ${first}</p></div>`;
    }
    const items = [...shelf].reverse().map((k, i) => {
        const art = gameKey === 'hoard' ? vaultSvg(8, { label: k.name }) : gameKey === 'map' ? mapSvg(6, { label: k.name }) : bannerSvg(6, { name: k.name });
        const detail = gameKey === 'hoard'
            ? (k.pieces || []).map((p) => p.emoji || '💎').slice(0, 8).join(' ')
            : gameKey === 'map'
                ? (k.pieces || []).map((p) => p.emoji || '').slice(0, 6).join(' ')
                : `${(k.pieces || []).length} councils`;
        return `<figure class="tg-keepsake tg-keepsake--${gameKey}" style="--i:${i}" title="${esc((k.pieces || []).map((p) => p.note || p.word || '').filter(Boolean).join(' · '))}">
            <div class="tg-keepsake__art">${art}</div>
            <figcaption><strong>${esc(k.name)}</strong><span>${esc(detail)}</span><small>${esc(k.finished || '')}</small></figcaption>
        </figure>`;
    }).join('');
    return `<div class="sw-shelf__books tg-shelf">${items}</div>`;
}

/** Printable scrap cards for The Torn Map. */
export function printableScrapsHtml(riddle, className = '', { mapName = '' } = {}) {
    return `<!doctype html><html><head><meta charset="utf-8"><title>Torn Map scraps</title>
    <style>
        body{font-family:Georgia,serif;margin:24px;color:#3b2412}
        h1{font-size:18px;margin:0 0 4px} p.q{font-size:22px;margin:0 0 18px}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
        .scrap{border:2px dashed #a16207;border-radius:14px;padding:22px 20px;min-height:120px;background:#fdf5e2;page-break-inside:avoid}
        .scrap b{display:block;font-family:sans-serif;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#a16207;margin-bottom:10px}
        .scrap span{font-size:24px;line-height:1.35}
        .scrap i{display:block;font-style:normal;font-size:56px;line-height:1.1;margin-bottom:8px}
        p.beat{font-style:italic;font-size:17px;margin:0 0 8px;color:#6b4423}
        .opts{margin-top:22px;font-size:18px}
    </style></head><body>
    <h1>The Torn Map${mapName ? ` · ${esc(mapName)}` : ''}${className ? ` · ${esc(className)}` : ''}</h1>
    ${riddle.beat ? `<p class="beat">${esc(riddle.beat)}</p>` : ''}
    <p class="q">${esc(riddle.ask)}</p>
    <div class="grid">${riddle.clues.map((c, i) => `<div class="scrap"><b>Group ${i + 1}</b>${c.pic ? `<i>${c.pic}</i>` : ''}<span>${esc(c.text ?? c)}</span></div>`).join('')}</div>
    <p class="opts">Answers: ${riddle.options.map((o) => `${o.emoji} ${esc(o.word)}`).join(' · ')}</p>
    <script>window.onload=()=>window.print()</script></body></html>`;
}

// ─── How to play (the small ? on each game) ──────────────────────────────────

const HOW_TO = {
    story: {
        goal: 'Write one storybook together, a sentence at a time.',
        steps: [
            { scene: '🔤 ✨', title: 'Pick the Word of the Day', line: 'Choose a word and lock it in. Every new sentence must use it.' },
            { scene: '🙋 💬', title: 'Say the next sentence', line: 'One hero says what happens next in the story, using the word.' },
            { scene: '✍️ 🎨', title: 'Add the page', line: 'Type it in with Continue. Stuck? Draw a Twist card. On Elite, a picture is painted for the page.' },
            { scene: '📖 👀', title: 'Reveal and talk', line: 'Show the page to the class and talk about the three questions.' }
        ],
        win: 'Every second page you add is a star moment.',
        keepsake: { art: '📚', line: 'Press The End and the book goes to the Archive. You can print it or hear it read aloud.' },
        tip: 'A new book? Draw a Story Spark (a hero, a place and a problem) for the first page. Lock the word before anyone writes, and let a different hero own each sentence.'
    },
    hoard: {
        goal: 'Remember the dragon’s treasure, then spot what changed.',
        steps: [
            { scene: '🤫 👀 💎', title: 'Watch in silence', line: 'Look at every treasure while the timer runs. No talking!' },
            { scene: '🐉 💨', title: 'Whoosh!', line: 'The dragon’s wing sweeps past. It steals treasure, slips a new one in, or swaps two around.' },
            { scene: '🧠 🗣️', title: 'What changed?', line: 'Talk together and agree. Use the sentence starters to say it in English.' },
            { scene: '🃏 ✅', title: 'Turn the cards', line: 'Name every treasure the dragon touched and the hoard is sealed.' }
        ],
        win: 'Name everything the dragon changed to light a rune on the vault.',
        keepsake: { art: 'vault', line: 'Eight runes seal the vault. Then a new, harder vault opens.' },
        tip: 'Pick a treasure chest that matches your unit (the farm, the kitchen, space…) or turn on “Use this lesson’s words”. Three round types: What vanished?, Who sneaked in? and, from Junior B, What moved? As the vault fills, the hoard grows.'
    },
    map: {
        goal: 'Every group holds one clue. Only together can you find the answer.',
        steps: [
            { scene: '📜 ❓', title: 'Read the riddle', line: 'Read the story line aloud. Everyone sees the question and the possible answers.' },
            { scene: '🤐 🧩', title: 'Get your scrap', line: 'Each group secretly reads its own clue. Keep it in your group!' },
            { scene: '🗣️ 🤝', title: 'Share the clues', line: '“Our clue says… So it isn’t the…” Each clue rules out one answer.' },
            { scene: '👉 🗺️', title: 'Choose together', line: 'Pick the one answer left. You have two tries.' }
        ],
        win: 'The right answer brings back a piece of the map.',
        keepsake: { art: 'map', line: 'Six riddles tell one adventure and restore the whole map. It goes to the Map Chest.' },
        tip: 'Ask one speaker per group to share the clue, then tap Cross it out. A lost riddle is not wasted: the next try takes a side path. For Pre-Junior, every scrap has a picture to read aloud. Prefer cards? Print the scraps.'
    },
    council: {
        goal: 'Share your ideas, listen well, and let every voice be heard.',
        steps: [
            { scene: '👑 ❓', title: 'Hear the question', line: 'Would you rather, a dilemma, a royal decree… There is no wrong answer.' },
            { scene: '💎 ✋', title: 'Hold the Speaking Stone', line: 'Only the hero holding the stone speaks. Everyone else listens.' },
            { scene: '🔁 💬', title: 'Echo, then share', line: 'First say one thing the last speaker said. Then give your idea.' },
            { scene: '🤫 ➡️', title: 'No interrupting', line: 'Wait for the stone. When you finish, pass it on.' }
        ],
        win: 'Everyone echoed and nobody interrupted? A candle is lit.',
        keepsake: { art: 'table', line: 'Six candles make a banner for the Hall of Banners.' },
        tip: 'A real object makes a great Speaking Stone. Tap Echoed! for each echo and Interrupted if someone speaks out of turn. End with a Kingdom Vote if you like. You always have the last word.'
    }
};

function keepsakeArt(art) {
    if (art === 'vault') return vaultSvg(3, { label: 'A vault with three runes lit' });
    if (art === 'map') return mapSvg(3, { label: 'A map with three pieces back' });
    if (art === 'table') return tableSvg(3, { label: 'The Round Table with three candles lit' });
    return `<span class="tg-howto__book" aria-hidden="true">${art}</span>`;
}

/** The how-to-play card for one game. forClass is the line about this class's league, if known. */
export function howToHtml(gameKey, { forClass = '' } = {}) {
    const game = TRAINING_GAMES[gameKey];
    const how = HOW_TO[gameKey];
    if (!game || !how) return '';
    const steps = how.steps.map((s, i) => `
        <li class="tg-howto__step" style="--i:${i}">
            <span class="tg-howto__n" aria-hidden="true">${i + 1}</span>
            <span class="tg-howto__scene" aria-hidden="true">${s.scene}</span>
            <strong class="tg-howto__step-title">${s.title}</strong>
            <span class="tg-howto__step-line">${s.line}</span>
        </li>`).join('');
    return `<div class="tg-howto tg-howto--${gameKey}" role="dialog" aria-modal="true" aria-labelledby="tg-howto-title" data-tg-howto>
        <div class="tg-howto__backdrop" data-tg-howto-close></div>
        <article class="tg-howto__card">
            <button type="button" class="tg-howto__x" data-tg-howto-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            <header class="tg-howto__head">
                <span class="tg-howto__medal" aria-hidden="true"><i class="fas ${game.icon}"></i></span>
                <div>
                    <p class="tg-howto__kicker">How to play · ${game.skillLabel}</p>
                    <h2 id="tg-howto-title" class="tg-howto__title">${game.name}</h2>
                    <p class="tg-howto__goal">${how.goal}</p>
                </div>
            </header>
            <ol class="tg-howto__steps">${steps}</ol>
            <section class="tg-howto__reward">
                <div class="tg-howto__keepsake">${keepsakeArt(how.keepsake.art)}</div>
                <div class="tg-howto__reward-copy">
                    <p class="tg-howto__win"><i class="fas fa-trophy" aria-hidden="true"></i> ${how.win}</p>
                    <p class="tg-howto__keepsake-line">${how.keepsake.line}</p>
                    <p class="tg-howto__star">
                        <span class="tg-howto__knots" aria-hidden="true"><span class="sw-knot is-tied"></span><span class="sw-knot is-tied"></span></span>
                        <span>${gameKey === 'story' ? 'Two pages' : 'Two rounds won, on two lessons'} = <strong>+0.5 ${game.skillLabel} stars</strong> for the whole class. Vanguards earn extra Gold.</span>
                    </p>
                </div>
            </section>
            <aside class="tg-howto__tip">
                <span class="tg-howto__tip-label"><i class="fas fa-chalkboard-user" aria-hidden="true"></i> For the teacher</span>
                <span>${how.tip}${forClass ? ` <em>${esc(forClass)}</em>` : ''}</span>
            </aside>
            <footer class="tg-howto__foot">
                <button type="button" class="tg-cta" data-tg-howto-close><i class="fas fa-play" aria-hidden="true"></i><span>Let’s play!</span></button>
            </footer>
        </article>
    </div>`;
}


// ─── The four places (scenery behind each board) ─────────────────────────────
// Decoration only (aria-hidden, no pointer events). Injected once per stage by
// features/trainingGrounds.js so the startup template stays small.

function stalactites(seed = 0, depth = 1) {
    // A ragged cave roof across the top of the lair: long and short teeth, never in step.
    const teeth = [];
    let x = -10 * seed;
    let i = seed;
    while (x < 1200) {
        const w = 28 + ((i * 37) % 46);
        const h = (14 + ((i * 53) % 9) * 5 + (i % 4 === 0 ? 22 : 0)) * depth;
        teeth.push(`L${(x + w * 0.42).toFixed(1)},${10 + (i % 3) * 3} L${(x + w * 0.55).toFixed(1)},${h.toFixed(1)} L${(x + w * 0.68).toFixed(1)},${8 + (i % 2) * 4}`);
        x += w;
        i += 1;
    }
    return `M0,0 L0,8 ${teeth.join(' ')} L1200,8 L1200,0 Z`;
}

function coinPile(side) {
    const coins = [[46, 70], [70, 58], [96, 50], [122, 46], [150, 50], [176, 58], [202, 70], [84, 76], [134, 66], [168, 78], [110, 84], [60, 88], [196, 90]]
        .map(([cx, cy], i) => `<ellipse cx="${cx}" cy="${cy}" rx="11" ry="4" fill="url(#tgsc${side})" stroke="#92400e" stroke-width="1" transform="rotate(${(i % 3 - 1) * 9} ${cx} ${cy})"/>`).join('');
    const sparkles = [[78, 40], [150, 30], [200, 56]].map(([x, y], i) =>
        `<path class="tg-scene__twinkle" style="--d:${i * 1.3}s" d="M${x},${y - 7} L${x + 1.6},${y - 1.6} L${x + 7},${y} L${x + 1.6},${y + 1.6} L${x},${y + 7} L${x - 1.6},${y + 1.6} L${x - 7},${y} L${x - 1.6},${y - 1.6} Z" fill="#fff7d6"/>`).join('');
    return `<svg class="tg-scene__pile tg-scene__pile--${side}" viewBox="0 0 260 110" preserveAspectRatio="xMidYMax meet">
        <defs>
            <linearGradient id="tgsm${side}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="0.35" stop-color="#f59e0b"/><stop offset="1" stop-color="#7c2d12"/></linearGradient>
            <linearGradient id="tgsc${side}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#e3a008"/></linearGradient>
        </defs>
        <path d="M0,110 C26,70 78,44 130,42 C182,44 234,70 260,110 Z" fill="url(#tgsm${side})"/>
        ${coins}
        <circle cx="${side === 'l' ? 120 : 140}" cy="36" r="9" fill="url(#tgsc${side})" stroke="#92400e" stroke-width="1.2"/>
        <path d="M${side === 'l' ? 176 : 70},64 l9,-11 l9,11 l-9,9 z" fill="${side === 'l' ? '#e11d48' : '#0ea5e9'}" stroke="#fff" stroke-width="1" opacity="0.95"/>
        ${sparkles}
    </svg>`;
}

function compassRose() {
    const points = Array.from({ length: 16 }, (_, i) => {
        const a = (i * 22.5 - 90) * Math.PI / 180;
        const long = i % 4 === 0 ? 92 : i % 2 === 0 ? 64 : 44;
        const w = i % 4 === 0 ? 11 : 7;
        const x = Math.cos(a) * long;
        const y = Math.sin(a) * long;
        const lx = Math.cos(a + Math.PI / 2) * w;
        const ly = Math.sin(a + Math.PI / 2) * w;
        return `<path d="M${x.toFixed(1)},${y.toFixed(1)} L${lx.toFixed(1)},${ly.toFixed(1)} L0,0 Z" fill="currentColor" opacity="${i % 4 === 0 ? 0.95 : 0.6}"/><path d="M${x.toFixed(1)},${y.toFixed(1)} L${(-lx).toFixed(1)},${(-ly).toFixed(1)} L0,0 Z" fill="currentColor" opacity="${i % 4 === 0 ? 0.55 : 0.3}"/>`;
    }).join('');
    const ticks = Array.from({ length: 72 }, (_, i) => {
        const a = (i * 5) * Math.PI / 180;
        const r1 = i % 6 === 0 ? 100 : 104;
        return `<path d="M${(Math.cos(a) * r1).toFixed(1)},${(Math.sin(a) * r1).toFixed(1)} L${(Math.cos(a) * 109).toFixed(1)},${(Math.sin(a) * 109).toFixed(1)}"/>`;
    }).join('');
    return `<svg class="tg-scene__rose" viewBox="-120 -130 240 250">
        <g fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.8"><circle r="110"/><circle r="99"/><circle r="70" stroke-dasharray="3 4"/>${ticks}</g>
        ${points}
        <circle r="6" fill="currentColor"/>
        <text y="-114" text-anchor="middle" font-size="18" font-family="Georgia, serif" font-weight="700" fill="currentColor">N</text>
    </svg>`;
}

function councilWindow() {
    return `<svg class="tg-scene__window" viewBox="0 0 200 250">
        <defs>
            <radialGradient id="tgwglow" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fef3c7" stop-opacity="0.9"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
            <linearGradient id="tgwray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7" stop-opacity="0.5"/><stop offset="1" stop-color="#fef3c7" stop-opacity="0"/></linearGradient>
        </defs>
        <circle cx="100" cy="90" r="96" fill="url(#tgwglow)" opacity="0.5"/>
        <path d="M30,250 V96 C30,40 62,12 100,6 C138,12 170,40 170,96 V250 Z" fill="#0b2f25" stroke="#c9a24a" stroke-width="5"/>
        <g opacity="0.92">
            <path d="M40,240 V98 C40,50 66,24 100,17 V240 Z" fill="#059669"/>
            <path d="M160,240 V98 C160,50 134,24 100,17 V240 Z" fill="#10b981"/>
            <path d="M40,150 H160 V200 H40 Z" fill="#b45309" opacity="0.85"/>
            <path d="M40,200 H160 V240 H40 Z" fill="#1d4ed8" opacity="0.7"/>
            <circle cx="100" cy="88" r="30" fill="#fbbf24"/>
            <path d="M100,64 L106,82 L124,82 L110,93 L115,111 L100,100 L85,111 L90,93 L76,82 L94,82 Z" fill="#fff7d6"/>
        </g>
        <g fill="none" stroke="#1a120a" stroke-width="3" opacity="0.85">
            <path d="M100,17 V240 M40,150 H160 M40,200 H160"/><circle cx="100" cy="88" r="30"/>
            <path d="M40,98 C40,50 66,24 100,17 C134,24 160,50 160,98"/>
        </g>
    </svg>`;
}

function councilBanner(side) {
    return `<svg class="tg-scene__flag tg-scene__flag--${side}" viewBox="0 0 70 200">
        <defs><linearGradient id="tgfb${side}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#064e3b"/><stop offset="0.5" stop-color="#059669"/><stop offset="1" stop-color="#064e3b"/></linearGradient></defs>
        <rect x="2" y="6" width="66" height="7" rx="3.5" fill="#c9a24a"/><circle cx="4" cy="9.5" r="5" fill="#fcd34d"/><circle cx="66" cy="9.5" r="5" fill="#fcd34d"/>
        <path class="tg-scene__cloth" d="M8,13 H62 V186 L35,166 L8,186 Z" fill="url(#tgfb${side})" stroke="#fcd34d" stroke-width="2"/>
        <path d="M14,20 H56 V178 L35,160 L14,178 Z" fill="none" stroke="rgba(253,230,138,0.5)" stroke-width="1" stroke-dasharray="3 3"/>
        <g transform="translate(35 70)" fill="#fcd34d"><path d="M0,-18 L14,-12 V2 C14,12 7,18 0,22 C-7,18 -14,12 -14,2 V-12 Z" opacity="0.95"/><path d="M0,-6 C-6,-12 -12,-4 0,6 C12,-4 6,-12 0,-6 Z" fill="#065f46"/></g>
    </svg>`;
}

/** The scenery for one game's board. */
export function sceneHtml(gameKey) {
    if (gameKey === 'hoard') {
        return `<div class="tg-scene tg-scene--hoard" aria-hidden="true">
            <span class="tg-scene__lava"></span>
            <svg class="tg-scene__roof" viewBox="0 0 1200 80" preserveAspectRatio="none"><path class="tg-scene__roof-back" d="${stalactites(5, 1.35)}"/><path d="${stalactites()}"/></svg>
            ${coinPile('l')}${coinPile('r')}
        </div>`;
    }
    if (gameKey === 'map') {
        return `<div class="tg-scene tg-scene--map" aria-hidden="true">
            <span class="tg-scene__grid"></span>
            ${compassRose()}
            <svg class="tg-scene__route" viewBox="0 0 300 120"><path d="M8,100 C60,96 70,40 120,48 S190,104 236,60 S270,24 286,20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="7 7" stroke-linecap="round"/><path d="M276,10 l16,16 M292,10 l-16,16" stroke="#fb7185" stroke-width="4" stroke-linecap="round"/></svg>
            <svg class="tg-scene__waves" viewBox="0 0 200 40"><path d="M4,14 q10,-8 20,0 t20,0 M70,30 q10,-8 20,0 t20,0 M140,12 q10,-8 20,0 t20,0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <span class="tg-scene__corner tg-scene__corner--tl"></span><span class="tg-scene__corner tg-scene__corner--tr"></span>
            <span class="tg-scene__corner tg-scene__corner--bl"></span><span class="tg-scene__corner tg-scene__corner--br"></span>
        </div>`;
    }
    if (gameKey === 'council') {
        return `<div class="tg-scene tg-scene--council" aria-hidden="true">
            <span class="tg-scene__stones"></span>
            <span class="tg-scene__rays"></span>
            ${councilWindow()}
            ${councilBanner('l')}${councilBanner('r')}
            <span class="tg-scene__hearth"></span>
        </div>`;
    }
    if (gameKey === 'story') {
        return `<div class="tg-scene tg-scene--story" aria-hidden="true">
            <span class="tg-scene__beam"></span>
            <span class="tg-scene__warp"></span>
            <svg class="tg-scene__thread" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0,24 C150,4 250,38 400,22 S650,6 800,22 S1050,38 1200,16" fill="none" stroke="#fcd34d" stroke-width="2.4" vector-effect="non-scaling-stroke"/><path d="M0,28 C170,12 260,40 420,28 S660,12 820,28 S1060,40 1200,22" fill="none" stroke="#f472b6" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity="0.8"/></svg>
            <span class="tg-scene__weft"></span>
        </div>`;
    }
    return '';
}
