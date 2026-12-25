// Award Stars tab: one hero's star cloud.
// Pure markup, no app state: ui/tabs/award.js feeds it from the class, and the guidebook
// capture (docs/product/guidebook/capture/fill-classroom.js) draws the same cloud from fake data.
// Styles: styles/award_stars.css. Effects: ui/awardFx.js.
//
// Hooks other code relies on (keep them): .student-cloud-card[data-studentid], .reason-btn[data-reason],
// .star-award-btn[data-stars], .star-selector-container, .post-award-undo-btn, .boon-btn[data-receiver-id],
// .absence-controls [data-action], #today-stars-<id>, #monthly-stars-<id>, #total-stars-<id> (each absent while sealed),
// #student-gold-display-<id>, .enlargeable-avatar.
import { charmHtml } from '../ui/awardCharms.mjs';
import { escapeHtml as esc } from '../utils/html.mjs';
import { GOLD_COIN_HTML } from '../utils/goldCoin.js';
import { powerIconHtml } from '../ui/powerIcons.mjs';
import { starTierHtml } from '../ui/starTiers.mjs';

/** The four life skills a teacher can name on a cloud, in button order. */
export const AWARD_VIRTUES = [
    { key: 'teamwork', name: 'Teamwork', icon: 'fa-users', hint: 'Helping, pairing, listening' },
    { key: 'creativity', name: 'Creativity', icon: 'fa-lightbulb', hint: 'A new idea, playful English' },
    { key: 'respect', name: 'Respect', icon: 'fa-hands-helping', hint: 'Kindness and care for the room' },
    { key: 'focus', name: 'Focus', icon: 'fa-brain', hint: 'Effort and sticking with it' }
];

const VIRTUE_NAMES = Object.fromEntries(AWARD_VIRTUES.map((v) => [v.key, v.name]));

/** Star buttons, smallest to grandest. */
export const AWARD_STAR_TIERS = [
    { stars: 1, name: 'Spark', label: 'Award 1 star' },
    { stars: 2, name: 'Shine', label: 'Award 2 stars' },
    { stars: 3, name: 'Supernova', label: 'Award 3 stars' }
];

/**
 * Cloud silhouettes, drawn on a 400 x 440 board: one body plus puffs (cx, cy, r).
 * Every shape keeps a central dome near (200, 92) so the portrait always sits on cloud;
 * the ten differ in their edges: crowns, towers, scallops, billows, drifts and domes.
 */
export const AWARD_CLOUD_SHAPES = {
    a: {
        body: [26, 104, 348, 290, 86],
        puffs: [[112, 124, 66], [200, 94, 84], [292, 116, 68], [44, 218, 50], [48, 306, 46], [356, 208, 48], [352, 300, 44], [104, 384, 50], [186, 398, 48], [268, 394, 50], [334, 366, 42]],
        glints: [[64, 150], [338, 158], [300, 400]]
    },
    b: {
        body: [30, 108, 340, 288, 90],
        puffs: [[98, 132, 60], [200, 92, 86], [296, 108, 72], [352, 160, 40], [40, 236, 52], [360, 262, 48], [58, 330, 44], [120, 392, 46], [206, 402, 52], [290, 388, 48], [344, 346, 40]],
        glints: [[52, 176], [352, 212], [96, 404]]
    },
    c: {
        body: [24, 112, 352, 282, 80],
        puffs: [[120, 118, 72], [200, 92, 80], [284, 124, 62], [48, 190, 44], [38, 270, 48], [350, 196, 52], [362, 286, 42], [84, 372, 46], [164, 396, 52], [248, 400, 46], [322, 378, 50]],
        glints: [[74, 142], [330, 150], [206, 420]]
    },
    d: {
        body: [28, 100, 344, 294, 88],
        puffs: [[104, 118, 62], [200, 90, 86], [300, 124, 64], [36, 208, 42], [46, 290, 52], [364, 226, 46], [354, 318, 44], [94, 390, 44], [172, 400, 50], [254, 396, 52], [330, 380, 42]],
        glints: [[58, 158], [346, 178], [150, 414]]
    },
    // Twin: two big round bumps side by side.
    e: {
        body: [30, 108, 340, 288, 96],
        puffs: [[140, 108, 82], [262, 98, 90], [48, 236, 58], [352, 228, 62], [50, 322, 50], [352, 318, 52], [118, 382, 56], [232, 392, 62], [322, 374, 48]],
        glints: [[72, 120], [350, 130], [180, 430]]
    },
    // Tower: one tall bump rising over small shoulders.
    f: {
        body: [30, 112, 340, 284, 92],
        puffs: [[200, 80, 98], [96, 152, 58], [308, 142, 62], [362, 212, 40], [38, 252, 52], [362, 280, 50], [96, 380, 54], [200, 398, 60], [304, 382, 54]],
        glints: [[110, 80], [344, 158], [40, 340]]
    },
    // Flat-bottomed: bumps on top, a long smooth base.
    g: {
        body: [30, 124, 340, 282, 120],
        puffs: [[178, 94, 90], [292, 128, 66], [86, 152, 58], [40, 248, 56], [360, 242, 56], [74, 344, 62], [326, 344, 62]],
        glints: [[76, 110], [354, 166], [330, 410]]
    },
    // Billow: a few huge, soft puffs.
    h: {
        body: [36, 112, 328, 276, 110],
        puffs: [[200, 90, 84], [106, 130, 74], [298, 124, 78], [44, 262, 64], [360, 252, 62], [128, 384, 66], [272, 388, 64], [200, 400, 50]],
        glints: [[50, 158], [366, 172], [200, 418]]
    },
    // Side puff: a little knob of cloud on one side, like a breath of wind.
    i: {
        body: [36, 108, 334, 288, 92],
        puffs: [[210, 90, 86], [120, 134, 60], [302, 128, 66], [20, 236, 32], [56, 258, 48], [362, 250, 56], [58, 330, 46], [354, 330, 46], [116, 386, 52], [214, 398, 58], [306, 382, 52]],
        glints: [[16, 196], [356, 160], [120, 70]]
    },
    // Dome: one great round top over a rounded belly.
    j: {
        body: [30, 112, 340, 284, 100],
        puffs: [[200, 86, 104], [84, 152, 54], [316, 152, 54], [40, 242, 50], [360, 242, 50], [52, 322, 48], [348, 322, 48], [128, 388, 56], [272, 388, 56], [200, 402, 48]],
        glints: [[110, 66], [300, 70], [40, 300]]
    }
};

export const AWARD_CLOUD_KEYS = Object.keys(AWARD_CLOUD_SHAPES);

/** Soft per-cloud tints for ordinary clouds (heroes, prodigies, birthdays and the absent keep theirs). */
export const AWARD_CLOUD_HUES = ['snow', 'lilac', 'aqua', 'dawn', 'mist'];

/** Stars can be fractional (Welcome Back, peer boons); show at most one decimal. */
export function formatAwardStars(value) {
    const n = Math.round((Number(value) || 0) * 10) / 10;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function safeIdPart(value) {
    return String(value ?? '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'hero';
}

function cloudShapesSvg(shape) {
    const [x, y, w, h, rx] = shape.body;
    const puffs = shape.puffs.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('');
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>${puffs}`;
}

function nameSizeClass(name) {
    const length = String(name || '').length;
    return length > 22 ? ' aw-card__name--xlong' : length > 17 ? ' aw-card__name--long' : '';
}

function sparkPath(cx, cy, s) {
    const k = s * 0.28;
    return `M${cx} ${cy - s}Q${cx + k} ${cy - k} ${cx + s} ${cy}Q${cx + k} ${cy + k} ${cx} ${cy + s}Q${cx - k} ${cy + k} ${cx - s} ${cy}Q${cx - k} ${cy - k} ${cx} ${cy - s}Z`;
}

/**
 * The cloud art: a faint shadow, a rim, then every puff lit on its own like a real cumulus
 * (one shared gradient sized to each puff's own box: bright at the upper left, shaded underneath),
 * a calm heart in the middle for the words to rest on, a sheen along the top puffs and a few glints.
 * Drawn once and never animated from inside, so it rasterises once per card. The picked
 * virtue's light is a separate layer (.aw-cloud__aura) that only fades.
 */
export function buildAwardCloudSvg(cloudKey, uid) {
    const shape = AWARD_CLOUD_SHAPES[cloudKey] || AWARD_CLOUD_SHAPES.a;
    const id = `awc-${safeIdPart(uid)}`;
    const topPuffs = shape.puffs.filter(([, cy]) => cy < 140);
    const sheen = topPuffs.map(([cx, cy, r]) => {
        const a = r * 0.76;
        return `<path d="M${(cx - a).toFixed(1)} ${(cy - r * 0.16).toFixed(1)}A${a.toFixed(1)} ${a.toFixed(1)} 0 0 1 ${(cx - a * 0.1).toFixed(1)} ${(cy - r * 0.76).toFixed(1)}"/>`;
    }).join('');
    const glints = shape.glints.map(([cx, cy], i) => `<path d="${sparkPath(cx, cy, i === 1 ? 9 : 7)}"/>`).join('');
    const [x, y, w, h, rx] = shape.body;
    // Lowest puffs first, so each higher one rests on the one below it.
    const puffs = [...shape.puffs].sort((a, b) => b[1] - a[1])
        .map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('');
    return `<svg class="aw-cloud__art" viewBox="0 0 400 440" preserveAspectRatio="none" aria-hidden="true" focusable="false">`
        + `<defs><g id="${id}-s">${cloudShapesSvg(shape)}</g>`
        + `<linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="430">`
        + `<stop offset="0" style="stop-color:var(--awc-top)"/><stop offset="0.6" style="stop-color:var(--awc-mid)"/><stop offset="1" style="stop-color:var(--awc-bot)"/></linearGradient>`
        + `<radialGradient id="${id}-p" cx="0.42" cy="0.36" r="0.68" fx="0.34" fy="0.24">`
        + `<stop offset="0" style="stop-color:var(--awc-top)"/><stop offset="0.52" style="stop-color:var(--awc-mid)"/><stop offset="0.82" style="stop-color:var(--awc-bot)"/><stop offset="1" style="stop-color:var(--awc-belly)"/></radialGradient>`
        + `<radialGradient id="${id}-h"><stop offset="0.62" style="stop-color:var(--awc-heart)"/><stop offset="1" style="stop-color:var(--awc-heart);stop-opacity:0"/></radialGradient></defs>`
        + `<use href="#${id}-s" class="aw-cloud__shadow" transform="translate(5 22)"/>`
        + `<use href="#${id}-s" class="aw-cloud__rim"/>`
        + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#${id}-g)"/>`
        + `<g fill="url(#${id}-p)">${puffs}</g>`
        + `<ellipse cx="200" cy="262" rx="196" ry="158" fill="url(#${id}-h)"/>`
        + `<g class="aw-cloud__sheen">${sheen}</g>`
        + `<g class="aw-cloud__rain"><path d="M124 420c6 8 6 15 0 15s-6-7 0-15ZM176 428c6 8 6 15 0 15s-6-7 0-15ZM229 425c6 8 6 15 0 15s-6-7 0-15ZM280 420c6 8 6 15 0 15s-6-7 0-15Z"/></g>`
        + `<g class="aw-cloud__glints">${glints}</g>`
        + `</svg>`;
}

/*
 * Prodigy laurel: one drawn sprig that grows from under the portrait round its left side,
 * ending before the level-up badge. The guild badge keeps the lower right and the purse the
 * upper right, so the sprig never crosses either. It sits behind the portrait ring.
 * Board: 128 x 128, portrait centre at 64,64 (1 unit = 1px at the 5.2rem portrait).
 */
const PRODIGY_LAUREL_SVG = (() => {
    const cx = 64; const cy = 64; const R = 50;
    const from = 96; const to = 198; // degrees, clockwise from 3 o'clock: 6 o'clock round to 9:30
    const rad = (d) => (d * Math.PI) / 180;
    const pt = (deg, r = R) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
    const f = (n) => n.toFixed(1);
    const [sx, sy] = pt(from); const [ex, ey] = pt(to);
    const stem = `<path class="aw-laurel__stem" d="M${f(sx)} ${f(sy)}A${R} ${R} 0 0 1 ${f(ex)} ${f(ey)}"/>`;
    const leaf = (deg, tilt, len, cls) => {
        const [x, y] = pt(deg);
        const rot = deg + 90 + tilt;
        const w = len * 0.46;
        return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">`
            + `<path class="aw-laurel__leaf ${cls}" d="M0 0Q${f(len * 0.45)} ${f(-w)} ${f(len)} 0Z"/>`
            + `<path class="aw-laurel__leaf ${cls} aw-laurel__leaf--shade" d="M0 0Q${f(len * 0.45)} ${f(w)} ${f(len)} 0Z"/></g>`;
    };
    const leaves = [];
    const steps = 8;
    for (let i = 0; i < steps; i += 1) {
        const deg = from + 6 + i * ((to - from - 14) / (steps - 1));
        const len = 11 + i * 0.5;
        leaves.push(leaf(deg, -42, len, 'aw-laurel__leaf--out'));
        leaves.push(leaf(deg + 4, 38, len - 2, 'aw-laurel__leaf--in'));
    }
    leaves.push(leaf(to - 2, 0, 12, 'aw-laurel__leaf--tip'));
    const berries = [0.22, 0.5, 0.78].map((t) => {
        const [x, y] = pt(from + t * (to - from), R + 4.5);
        return `<circle class="aw-laurel__berry" cx="${f(x)}" cy="${f(y)}" r="2.3"/>`;
    }).join('');
    const [kx, ky] = pt(from - 4, R - 4);
    const knot = `<g class="aw-laurel__knot" transform="translate(${f(kx)} ${f(ky)})"><path d="M0 0l-5 6 3 0 1 3zM0 0l4 6-3 0-1 3z"/><circle r="3.4"/></g>`;
    return `<svg class="aw-portrait__laurel" viewBox="0 0 128 128" aria-hidden="true" focusable="false">${stem}${leaves.join('')}${berries}${knot}</svg>`;
})();

/*
 * Rising Star: a little comet climbing the portrait's left side, its trail of beads
 * rising from under the portrait to a gold star at nine o'clock (below the level-up badge).
 * Never shares a cloud with the Prodigy laurel: the ceremony never crowns both.
 * Board: 128 x 128 like the laurel, portrait centre at 64,64.
 */
const RISING_STAR_SVG = (() => {
    const cx = 64; const cy = 64; const R = 52;
    const rad = (d) => (d * Math.PI) / 180;
    const pt = (deg, r = R) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
    const f = (n) => n.toFixed(1);
    const from = 112; const to = 176; // 7 o'clock up to 9 o'clock
    const [sx, sy] = pt(from); const [ex, ey] = pt(to - 6);
    const trail = `<path class="aw-rise__trail" pathLength="100" d="M${f(sx)} ${f(sy)}A${R} ${R} 0 0 1 ${f(ex)} ${f(ey)}"/>`;
    const beads = [];
    const n = 7;
    for (let i = 0; i < n; i += 1) {
        const t = i / (n - 1);
        const [x, y] = pt(from + 4 + t * (to - from - 14), R + (i % 2 ? 3.2 : -3.2));
        beads.push(`<circle class="aw-rise__bead" style="--b:${i}" cx="${f(x)}" cy="${f(y)}" r="${f(1.1 + t * 2)}"/>`);
    }
    const [hx, hy] = pt(to);
    const star = (r) => {
        const pts = [];
        for (let k = 0; k < 10; k += 1) {
            const a = rad(-90 + k * 36);
            const rr = k % 2 ? r * 0.46 : r;
            pts.push(`${f(rr * Math.cos(a))} ${f(rr * Math.sin(a))}`);
        }
        return `M${pts.join('L')}Z`;
    };
    const head = `<g class="aw-rise__head" transform="translate(${f(hx)} ${f(hy)})">`
        + `<circle class="aw-rise__glow" r="13"/>`
        + `<g class="aw-rise__spin"><path class="aw-rise__star" d="${star(13)}"/>`
        + `<path class="aw-rise__core" d="${star(5.6)}"/></g>`
        + `<path class="aw-rise__glint" d="M0 -18v6M0 12v6M-18 0h6M12 0h6"/></g>`;
    return `<svg class="aw-portrait__rising" viewBox="0 0 128 128" aria-hidden="true" focusable="false">${trail}${beads.join('')}${head}</svg>`;
})();

/* Hero of the Day crown: a small drawn gold crown resting on the portrait ring. */
const HERO_CROWN_SVG = '<svg class="aw-portrait__crown" viewBox="0 0 40 30" aria-hidden="true" focusable="false">'
    + '<path class="aw-crown__body" d="M5 23L3 7l9 7 8-11 8 11 9-7-2 16z"/>'
    + '<path class="aw-crown__band" d="M5 22h30v5.5H5z"/>'
    + '<circle class="aw-crown__tip" cx="3" cy="7" r="2.6"/><circle class="aw-crown__tip" cx="20" cy="3" r="2.8"/><circle class="aw-crown__tip" cx="37" cy="7" r="2.6"/>'
    + '<circle class="aw-crown__gem aw-crown__gem--ruby" cx="20" cy="24.8" r="2.2"/>'
    + '<circle class="aw-crown__gem aw-crown__gem--sky" cx="11.5" cy="24.8" r="1.6"/><circle class="aw-crown__gem aw-crown__gem--sky" cx="28.5" cy="24.8" r="1.6"/>'
    + '<path class="aw-crown__shine" d="M9 19l1.5-6M20 16v-7"/>'
    + '</svg>';

function portraitHtml(view) {
    const initial = esc((view.initial || view.name || '?').charAt(0));
    const face = view.avatar
        ? `<img src="${esc(view.avatar)}" alt="${esc(view.name)}" loading="lazy" decoding="async" class="aw-portrait__img enlargeable-avatar">`
        : `<div class="aw-portrait__img aw-portrait__img--initial enlargeable-avatar">${initial}</div>`;
    const guild = view.guild?.name
        ? (view.guild.emblemUrl
            ? `<img class="aw-portrait__guild" src="${esc(view.guild.emblemUrl)}" alt="${esc(view.guild.name)}" title="${esc(view.guild.name)}" style="--guild:${esc(view.guild.color || '#6366f1')}">`
            : `<span class="aw-portrait__guild aw-portrait__guild--initial" title="${esc(view.guild.name)}" style="--guild:${esc(view.guild.color || '#6366f1')}">${esc(view.guild.name.charAt(0))}</span>`)
        : '';
    const levelUp = view.levelUp
        ? `<span class="aw-portrait__levelup" title="Level up! Choose a skill in the Skill Tree" aria-label="Level up ready"><i class="aw-charm aw-charm--up" aria-hidden="true"></i></span>`
        : '';
    const crown = view.honours?.heroOfDay
        ? HERO_CROWN_SVG
        : '';
    const laurel = view.honours?.prodigy ? PRODIGY_LAUREL_SVG : (view.honours?.risingStar ? RISING_STAR_SVG : '');
    const aura = view.heroClass?.aura ? ` style="--aura:${esc(view.heroClass.aura)}"` : '';
    return `<div class="aw-portrait"${aura}>${laurel}<span class="aw-portrait__ring" aria-hidden="true"></span>${face}${guild}${levelUp}${crown}</div>`;
}

function purseHtml(view) {
    return `<div class="aw-purse" title="${esc(view.firstName || view.name)}'s Gold">`
        + `<span class="aw-purse__coin" aria-hidden="true">${GOLD_COIN_HTML}</span>`
        + `<span class="aw-purse__value" id="student-gold-display-${esc(view.id)}">${esc(view.gold ?? 0)}</span>`
        + `<span class="sr-only"> Gold</span></div>`;
}

function familiarHtml(view) {
    return view.familiarHtml ? `<div class="aw-familiar" title="Familiar">${view.familiarHtml}</div>` : '';
}

function heroRibbonHtml(view) {
    if (!view.heroClass?.title) return '';
    return `<span class="aw-ribbon" style="--aura:${esc(view.heroClass.aura || '#7c3aed')}" title="Hero Path rank">`
        + `${view.heroClass.icon ? `<span class="aw-ribbon__icon" aria-hidden="true">${esc(view.heroClass.icon)}</span>` : ''}`
        + `<span class="aw-ribbon__text">${esc(view.heroClass.title)}</span></span>`;
}

/** Small honours under the name: Hero of the Day, last month's Prodigy and Rising Star, special days, a welcome back. */
export function buildAwardHonoursHtml(honours = {}) {
    const chips = [];
    if (honours.heroOfDay) {
        chips.push(`<span class="aw-honour aw-honour--hero" title="Hero of the Day: the first award today carries +1 bonus star"><i class="aw-charm aw-charm--crown" aria-hidden="true"></i>Hero of the Day${honours.heroBonusReady ? '<b class="aw-honour__bonus">+1</b>' : ''}</span>`);
    }
    if (honours.prodigy) {
        const epithet = honours.coProdigy ? 'Co-Prodigy' : 'Prodigy of the Month';
        chips.push(`<span class="aw-honour aw-honour--prodigy" title="${esc(honours.prodigyMonth ? `${honours.prodigyMonth}'s ${epithet}` : epithet)}"><i class="aw-charm aw-charm--laurel" aria-hidden="true"></i>${epithet}</span>`);
    }
    if (honours.risingStar) {
        chips.push(`<span class="aw-honour aw-honour--rising" title="${esc(honours.risingStarMonth ? `${honours.risingStarMonth}'s Rising Star: the biggest climb of the month` : 'Rising Star: the biggest climb of the month')}"><i class="aw-charm aw-charm--comet" aria-hidden="true"></i>Rising Star</span>`);
    }
    if (honours.occasion === 'birthday') {
        chips.push('<span class="aw-honour aw-honour--party" title="Birthday today: the first star opens a +2.5 bonus"><i class="aw-charm aw-charm--cake" aria-hidden="true"></i>Birthday!</span>');
    } else if (honours.occasion === 'nameday') {
        chips.push('<span class="aw-honour aw-honour--party" title="Name day today: the first star opens a +1.5 bonus"><i class="aw-charm aw-charm--gift" aria-hidden="true"></i>Name Day!</span>');
    }
    if (honours.welcomedBack) {
        chips.push('<span class="aw-honour aw-honour--welcome" title="Welcomed back today"><i class="aw-charm aw-charm--sun" aria-hidden="true"></i>Welcomed back</span>');
    }
    return chips.join('');
}

/** Today, Month and Total each open their own star card (ui/awardRollTip.js builds it on hover). */
function tallyTipAttrs(view, kind) {
    const label = { today: 'Stars today', month: 'Stars this month', total: 'Stars all year' }[kind]
        + ((kind === 'month' && view.monthSealed) || (kind === 'total' && view.totalSealed) ? ': sealed until the Ceremony' : '');
    return `data-tip-build="star-${kind}" data-ledger-student="${esc(view.id)}" tabindex="0" aria-label="${esc(label)}"`;
}

/**
 * On the class's last lesson of the month the Month chip (and the Total chip,
 * when a year total is only this month's stars) carries a wax seal instead of
 * its count, and no id, so live score updates never write one in.
 */
function sealableTallyHtml(view, kind) {
    const { sealed, icon, label, value } = kind === 'month'
        ? { sealed: view.monthSealed, icon: 'month', label: 'Month', value: view.month }
        : { sealed: view.totalSealed, icon: 'total', label: 'Total', value: view.total };
    const sigil = charmHtml(icon, 'aw-tally__sigil');
    if (sealed) {
        return `<div class="aw-tally__item aw-tally__item--${kind} is-sealed" ${tallyTipAttrs(view, kind)}>${sigil}`
            + `<span class="aw-tally__value aw-tally__seal" aria-hidden="true"><i class="aw-charm aw-charm--crown" aria-hidden="true"></i></span>`
            + `<span class="aw-tally__label">Sealed</span></div>`;
    }
    const elId = kind === 'month' ? 'monthly-stars' : 'total-stars';
    return `<div class="aw-tally__item aw-tally__item--${kind}" ${tallyTipAttrs(view, kind)}>${sigil}`
        + `<span class="aw-tally__value font-title" id="${elId}-${esc(view.id)}">${esc(formatAwardStars(value))}</span>`
        + `<span class="aw-tally__label">${label}</span></div>`;
}

function tallyHtml(view) {
    const id = esc(view.id);
    const today = Number(view.today) || 0;
    const pips = [1, 2, 3].map((n) => `<i class="aw-tally__pip${today >= n ? ' is-lit' : ''}" aria-hidden="true"></i>`).join('');
    return `<div class="award-counters-row aw-tally" role="group" aria-label="Stars">`
        + `<div class="aw-tally__item aw-tally__item--today" ${tallyTipAttrs(view, 'today')}>`
        + charmHtml('today', 'aw-tally__sigil')
        + `<span class="aw-tally__value font-title" id="today-stars-${id}">${esc(formatAwardStars(today))}</span>`
        + `<span class="aw-tally__label">Today</span><span class="aw-tally__pips">${pips}</span></div>`
        + sealableTallyHtml(view, 'month')
        + sealableTallyHtml(view, 'total')
        + `</div>`;
}

export function buildAwardVirtuesHtml(view) {
    const locked = Boolean(view.locked);
    const bonusReason = view.bonusReason || null;
    const buttons = AWARD_VIRTUES.map((v) => {
        const awarded = locked && view.todayReason === v.key;
        const bonus = bonusReason === v.key ? '<b class="aw-virtue__bonus" title="Bonus Day: +1 star for this virtue">+1</b>' : '';
        const earned = awarded ? `<b class="aw-virtue__earned" aria-hidden="true">${'★'.repeat(Math.max(1, Math.min(3, Math.round(Number(view.today) || 1))))}</b>` : '';
        return `<button type="button" class="reason-btn aw-virtue aw-virtue--${v.key}${awarded ? ' is-awarded' : ''}" data-reason="${v.key}" title="${esc(v.name)}: ${esc(v.hint)}" aria-pressed="false"${locked ? ' tabindex="-1"' : ''}>`
            + `<span class="aw-virtue__gem" aria-hidden="true">${powerIconHtml(v.key)}</span>`
            + `<span class="aw-virtue__label">${esc(v.name)}</span>${bonus}${earned}</button>`;
    }).join('');
    return `<div class="reason-selector aw-virtues${locked ? ' is-locked' : ''}" role="group" aria-label="Choose a virtue">${buttons}</div>`;
}

function starsHtml() {
    const buttons = AWARD_STAR_TIERS.map((t) => {
        return `<button type="button" data-stars="${t.stars}" class="star-award-btn aw-star aw-star--${t.stars}" aria-label="${esc(t.label)}" title="${esc(t.name)}: ${t.stars} star${t.stars === 1 ? '' : 's'}">`
            + `<span class="aw-star__glow" aria-hidden="true"></span><span class="aw-star__face"><span class="aw-star__icons">${starTierHtml(t.stars)}</span>`
            + `<span class="aw-star__name">${esc(t.name)}</span></span></button>`;
    }).join('');
    return `<div class="aw-stage">`
        + `<div class="star-selector-container aw-stars" role="group" aria-label="How many stars">${buttons}</div>`
        + `</div>`;
}

/** The star buttons, or today's award once the cloud is sealed. */
export function buildAwardFinaleHtml(view) {
    return view.locked ? sealHtml(view) : starsHtml();
}

/**
 * Today's award as a gold medal plate over the virtues and star buttons: the virtue's gem,
 * the stars, and what they were for. Big enough to read from the back of the room.
 */
function sealHtml(view) {
    const virtue = AWARD_VIRTUES.find((v) => v.key === view.todayReason);
    const stars = formatAwardStars(view.today);
    const whole = Math.round(Number(view.today) || 0);
    const row = starTierHtml(stars) ? `<span class="aw-seal__tier" aria-hidden="true">${starTierHtml(stars)}</span>` : whole >= 1 && whole <= 5 && String(whole) === stars
        ? `<span class="aw-seal__row${whole > 3 ? ' is-many' : ''}" aria-hidden="true">${Array.from({ length: whole }, (_, i) => `<i style="--s:${i}"></i>`).join('')}</span>`
        : '<span class="aw-seal__row" aria-hidden="true"><i style="--s:0"></i></span>';
    return `<div class="aw-seal${virtue ? ` aw-seal--${virtue.key}` : ''}">`
        + `<span class="aw-seal__gem" aria-hidden="true">${powerIconHtml(virtue?.key, 'fa-star')}</span>`
        + `<span class="aw-seal__words">${row}<span class="aw-seal__line"><span class="aw-seal__stars">+${esc(stars)}</span> `
        + `<span class="aw-seal__text">for ${esc(virtue?.name || 'today')}</span></span></span></div>`;
}

/** The sleepy moon on an away desk: a crescent, drifting z's and a few drops. */
function awayDreamHtml() {
    return '<span class="aw-desk__sky" aria-hidden="true"><i class="aw-desk__twinkle"></i><i class="aw-desk__shoot"></i></span>'
        + `<span class="aw-desk__dream" aria-hidden="true">${charmHtml('moon', 'aw-desk__moon')}${charmHtml('cloud', 'aw-desk__pillow')}`
        + '<span class="aw-desk__z">z</span><span class="aw-desk__z aw-desk__z--b">z</span><span class="aw-desk__z aw-desk__z--c">Z</span></span>';
}

/**
 * The attendance corner (present cloud) or the welcome desk (absent cloud).
 * mode: 'absent-offer' (can be marked absent), 'returning' (was away last lesson),
 * 'away-today' (marked absent today), 'away-no-lesson' (absent, no lesson today), 'none'.
 */
export function buildAwardAttendanceHtml(mode, firstName = '') {
    const who = esc(firstName || 'this hero');
    if (mode === 'absent-offer') {
        return `<button type="button" class="aw-att aw-att--away" data-action="mark-absent" title="Mark ${who} absent today" aria-label="Mark ${who} absent today">`
            + `<span class="aw-att__night" aria-hidden="true">${charmHtml('moon', 'aw-att__moon')}${charmHtml('cloud', 'aw-att__cloud')}</span><span class="aw-att__tip">Absent</span></button>`;
    }
    if (mode === 'returning') {
        return '<div class="aw-desk aw-desk--returning"><span class="aw-desk__sky" aria-hidden="true"><i class="aw-desk__drift"></i><i class="aw-desk__drift aw-desk__drift--b"></i></span>'
            + `<p class="aw-desk__title">${charmHtml('moon')} Away last lesson</p>`
            + `<button type="button" class="aw-desk__welcome" data-action="welcome-back" title="Welcome Back Bonus: stars for coming back">`
            + `<span class="aw-desk__glow" aria-hidden="true"></span>${charmHtml('sun', 'aw-desk__sun')}<span class="aw-desk__welcome-text">Welcome back!</span><span class="aw-desk__welcome-gift">+${charmHtml('star')}</span></button>`
            + `<div class="aw-desk__row"><button type="button" class="aw-desk__btn aw-desk__btn--present" data-action="mark-present" title="Mark present without a bonus">${charmHtml('sun')} Present</button>`
            + `<button type="button" class="aw-desk__btn aw-desk__btn--away" data-action="mark-absent" title="Still away today">${charmHtml('moon')} Away today</button></div></div>`;
    }
    if (mode === 'away-today') {
        return `<div class="aw-desk aw-desk--away">${awayDreamHtml()}`
            + `<div class="aw-desk__head"><p class="aw-desk__title">Away today</p>`
            + `<p class="aw-desk__note">${who}'s seat stays warm.</p></div>`
            + `<button type="button" class="aw-desk__arrive" data-action="mark-present" title="Undo: mark ${who} present" aria-label="${who} is here after all: mark present">`
            + `<span class="aw-desk__dawn" aria-hidden="true">${charmHtml('sun', 'aw-desk__dawn-sun')}${charmHtml('cloud', 'aw-desk__dawn-cloud')}</span>`
            + `<span class="aw-desk__arrive-text">Here after all!</span><span class="aw-desk__arrive-tag">Undo</span></button>`
            + `<p class="aw-desk__next">${charmHtml('suncloud')} Welcome back waits next lesson</p></div>`;
    }
    if (mode === 'away-no-lesson') {
        return `<div class="aw-desk aw-desk--away aw-desk--quiet">${awayDreamHtml()}`
            + `<div class="aw-desk__head"><p class="aw-desk__title">Away last lesson</p>`
            + `<p class="aw-desk__note">Welcome them back on their next lesson day.</p></div></div>`;
    }
    return '';
}

/** Which attendance controls a cloud shows. */
export function resolveAwardAttendanceMode({ isVisuallyAbsent, isMarkedAbsentToday, classHasLessonToday, isCardLocked }) {
    if (isVisuallyAbsent) {
        if (isMarkedAbsentToday) return 'away-today';
        return classHasLessonToday ? 'returning' : 'away-no-lesson';
    }
    return !isCardLocked && classHasLessonToday ? 'absent-offer' : 'none';
}

export function buildAwardBoonButtonHtml(receiverId, { eligible, dailyLimitReached = false } = {}) {
    const title = eligible
        ? "Hero's Boon: a classmate gifts +½ star"
        : (dailyLimitReached ? 'Daily boon limit reached (4 today)' : "Not eligible for a Hero's Boon right now");
    return `<button type="button" class="boon-btn aw-boon ${eligible ? 'aw-boon--ready' : 'aw-boon--resting'}" data-receiver-id="${esc(receiverId)}" title="${esc(title)}" aria-label="${esc(title)}"${eligible ? '' : ' aria-disabled="true"'}>`
        + charmHtml(eligible ? 'heart' : 'heart-rest', 'aw-boon__heart')
        + `${eligible ? '<span class="aw-boon__tag" aria-hidden="true">+½</span>' : ''}</button>`;
}

/**
 * One hero's cloud.
 * view: { id, name, firstName, avatar, guild {name, emblemUrl, color}, heroClass {title, icon, aura},
 *   levelUp, gold, today, month, total, todayReason, locked, attendanceMode, isAbsent,
 *   boon {eligible, dailyLimitReached}, honours {...}, bonusReason, familiarHtml, cloud, floatDelay }
 */
export function buildAwardCloudCardHtml(view) {
    const id = String(view.id);
    const locked = Boolean(view.locked);
    const isAbsent = Boolean(view.isAbsent);
    const honours = view.honours || {};
    const mode = view.attendanceMode || 'none';
    const cardClasses = [
        'student-cloud-card', 'aw-card',
        isAbsent ? 'is-absent' : '',
        locked ? 'is-locked' : '',
        honours.heroOfDay ? 'aw-card--hero' : '',
        honours.prodigy ? 'aw-card--prodigy' : '',
        honours.risingStar ? 'aw-card--rising' : '',
        honours.occasion ? 'aw-card--party' : '',
        honours.occasion ? `aw-card--${honours.occasion === 'nameday' ? 'nameday' : 'birthday'}` : ''
    ].filter(Boolean).join(' ');
    const deskOpen = isAbsent && mode !== 'none';
    const cornerAttendance = mode === 'absent-offer' ? buildAwardAttendanceHtml(mode, view.firstName) : '';
    const desk = deskOpen ? buildAwardAttendanceHtml(mode, view.firstName) : '';
    const honoursHtml = buildAwardHonoursHtml(honours);
    const float = Number.isFinite(view.floatDelay) ? view.floatDelay : 0;

    // Only the clouds a teacher can see on arrival rise into place; the rest are simply there.
    return `<div class="award-card-mount">`
        + `<article class="${cardClasses}" data-studentid="${esc(id)}" data-cloud="${esc(view.cloud || 'a')}" data-hue="${esc(AWARD_CLOUD_HUES.includes(view.hue) ? view.hue : 'snow')}"${locked && view.todayReason ? ` data-awarded="${esc(view.todayReason)}"` : ''} style="--aw-float-delay:-${float}ms" aria-label="${esc(view.name)}">`
        + `<div class="aw-card__lift">`
        + `<div class="aw-cloud" aria-hidden="true"><span class="aw-cloud__halo"></span>${buildAwardCloudSvg(view.cloud, id)}<span class="aw-cloud__aura"></span></div>`
        + `<div class="aw-card__corner aw-card__corner--left">${buildAwardBoonButtonHtml(id, view.boon || {})}</div>`
        + `<div class="aw-card__corner aw-card__corner--right"><div class="absence-controls">${cornerAttendance}</div>`
        + `<button type="button" id="post-award-undo-${esc(id)}" class="post-award-undo-btn aw-undo${locked ? '' : ' hidden'}" title="Undo today's award" aria-label="Undo today's award"><i class="aw-charm aw-charm--undo" aria-hidden="true"></i><span class="aw-undo__tip">Undo</span></button></div>`
        + `<header class="aw-card__head">${familiarHtml(view)}${portraitHtml(view)}${purseHtml(view)}</header>`
        + `<div class="card-content-wrapper aw-card__body">`
        + `<div class="aw-card__nameplate">${heroRibbonHtml(view)}<h3 class="aw-card__name font-title${nameSizeClass(view.name)}">${esc(view.name)}</h3>`
        + `<div class="aw-card__honours">${honoursHtml}</div></div>`
        + tallyHtml(view)
        + `<div class="aw-card__desk">${desk}</div>`
        + `<div class="aw-card__play">${buildAwardVirtuesHtml(view)}`
        + `<div class="aw-card__finale">${buildAwardFinaleHtml(view)}</div></div>`
        + `</div></div></article></div>`;
}

/** Which lane of the star roll a hero sits in today. */
export function resolveAwardRollStatus({ starsToday = 0, isMarkedAbsentToday = false, attendanceMode = 'none' } = {}) {
    if (isMarkedAbsentToday) return 'away';
    if ((Number(starsToday) || 0) > 0) return 'shining';
    return attendanceMode === 'returning' ? 'returning' : 'waiting';
}

/** What the roll's own tooltip says about one hero: a title line and a note. */
function rollTip(hero) {
    const stars = formatAwardStars(hero.stars);
    switch (hero.status) {
        case 'shining': return { note: `${stars} star${Number(hero.stars) === 1 ? '' : 's'} today` };
        case 'away': return { note: 'Away today' };
        case 'returning': return { note: 'Back from an absence', hint: 'Tap to welcome them back' };
        default: return { note: 'Still waiting for a star', hint: 'Tap to find their cloud' };
    }
}

/** The constellation's gentle zigzag: how far each star sits above or below the line, in px. */
const SKY_WAVE = [3, -5, 5, -2, 6, -6, 1, 5, -4, 2, -6, 4];
export function constellationPitch(count) {
    if (count <= 10) return 58;
    if (count <= 14) return 48;
    if (count <= 18) return 38;
    if (count <= 24) return 30;
    return count <= 30 ? 26 : 21;
}

/** One hero's own star: gold when shining, an open star while waiting, a little rain cloud when away. */
function rollBeadHtml(hero, index, { pitch, linked, last }) {
    const status = hero.status;
    const tip = rollTip(hero);
    const said = [hero.name, tip.note, tip.hint].filter(Boolean).join('. ');
    const dy = SKY_WAVE[index % SKY_WAVE.length];
    const next = SKY_WAVE[(index + 1) % SKY_WAVE.length] - dy;
    const len = Math.hypot(pitch, next);
    const link = last ? '' : `<span class="aw-roll__link" aria-hidden="true" style="width:${len.toFixed(1)}px;transform:rotate(${(Math.atan2(next, pitch) * 180 / Math.PI).toFixed(1)}deg)"></span>`;
    const attrs = `class="aw-roll__bead is-${esc(status)}${linked ? ' is-linked' : ''}" style="--i:${index};--dy:${dy}px" data-roll-id="${esc(hero.id)}"`
        + ` data-tip-name="${esc(hero.name)}" data-tip-note="${esc(tip.note)}"${tip.hint ? ` data-tip-hint="${esc(tip.hint)}"` : ''}`
        + `${hero.avatar ? ` data-tip-avatar="${esc(hero.avatar)}"` : ''} aria-label="${esc(said)}"`;
    const star = '<span class="aw-roll__star" aria-hidden="true"></span>';
    if (status === 'waiting' || status === 'returning') {
        return `<button type="button" ${attrs} data-roll-student="${esc(hero.id)}">${link}${star}</button>`;
    }
    if (status === 'away') {
        return `<span ${attrs} role="img">${link}<i class="aw-charm aw-charm--raincloud aw-roll__cloud" aria-hidden="true"></i></span>`;
    }
    return `<span ${attrs} role="img">${link}${star}</span>`;
}

/**
 * The class's constellation on the star board: how many heroes in the room shine, today's stars,
 * and a star per hero, always in the same place (by name), so the class sees its own sky fill up.
 * Neighbours who both shine are joined by a line of light; when everyone shines it is whole.
 * heroes: [{ id, name, avatar, status: 'shining'|'waiting'|'returning'|'away', stars }]
 * Away heroes never count as waiting, and the class total is the heroes in the room.
 */
export function buildAwardSkySummaryHtml({ heroes = [], starsToday = 0, modifier = null, lessonHtml = '' } = {}) {
    const sorted = [...heroes].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')) || String(a.id).localeCompare(String(b.id)));
    const away = sorted.filter((h) => h.status === 'away').length;
    const shining = sorted.filter((h) => h.status === 'shining').length;
    const here = sorted.length - away;
    const waiting = here - shining;
    const allShining = here > 0 && waiting === 0;
    const nobodyHere = sorted.length > 0 && here === 0;
    const pitch = constellationPitch(sorted.length);
    // A line of light passes over an away hero's rain cloud, so an absence never breaks the picture.
    const glows = (h) => Boolean(h) && (h.status === 'shining' || (h.status === 'away' && shining > 0));

    const mod = modifier?.type === 'double'
        ? '<span class="aw-roll__mod aw-roll__mod--double" data-tip-name="2× Star Day" data-tip-note="Every award counts twice today"><i class="aw-charm aw-charm--bolt" aria-hidden="true"></i>2× Star Day</span>'
        : modifier?.type === 'reason' && VIRTUE_NAMES[modifier.reason]
            ? `<span class="aw-roll__mod" data-tip-name="${esc(VIRTUE_NAMES[modifier.reason])} Bonus Day" data-tip-note="${esc(VIRTUE_NAMES[modifier.reason])} awards get +1 star today">${powerIconHtml(modifier.reason)}${esc(VIRTUE_NAMES[modifier.reason])} +1</span>`
            : '';
    const count = nobodyHere
        ? '<span class="aw-roll__count" role="status">Everyone is away today</span>'
        : `<span class="aw-roll__count" role="status"><b>${shining}</b> of ${here} shining</span>`;
    const notes = [
        allShining ? '<span class="aw-roll__note aw-roll__note--full"><i class="aw-charm aw-charm--sun" aria-hidden="true"></i>Everyone shines!</span>' : '',
        !allShining && waiting > 0 ? `<span class="aw-roll__note aw-roll__note--waiting">${waiting} waiting</span>` : '',
        away > 0 ? `<span class="aw-roll__note aw-roll__note--away"><i class="aw-charm aw-charm--raincloud" aria-hidden="true"></i>${away} away</span>` : ''
    ].filter(Boolean).join('');
    const beads = sorted.map((hero, i) => rollBeadHtml(hero, i, {
        pitch, last: i === sorted.length - 1, linked: glows(hero) && glows(sorted[i + 1])
    })).join('');

    return `<div class="aw-roll${allShining ? ' is-complete' : ''}${nobodyHere ? ' is-empty' : ''}" style="--pitch:${pitch}px">`
        + `<div class="aw-roll__facts">${count}`
        + `<span class="aw-roll__stars"><b>${esc(formatAwardStars(starsToday))}</b><i class="aw-charm aw-charm--star" aria-hidden="true"></i>today</span>`
        + `<span class="aw-roll__notes">${notes}</span>${mod}${lessonHtml}</div>`
        + `<div class="aw-roll__beads" role="group" aria-label="One star for each hero">${beads}</div>`
        + `</div>`;
}

// ───────────────────────── The star ledger (a cloud's tooltip) ─────────────────────────

const LEDGER_VIRTUE_COLORS = { teamwork: '#7c3aed', creativity: '#db2777', respect: '#059669', focus: '#d97706' };

/** Award log reasons as people say them, for the ledger's "other stars" lines. */
export const AWARD_REASON_NAMES = {
    teamwork: 'Teamwork', creativity: 'Creativity', respect: 'Respect', focus: 'Focus',
    welcome_back: 'Welcome Back', story_weaver: 'Story Weavers', vanishing_hoard: 'Vanishing Hoard', torn_map: 'Torn Map',
    round_table: 'Round Table', scholar_s_bonus: 'Scholar\u2019s Bonus', teacher_boon: 'Teacher Boon', peer_boon: 'Hero\u2019s Boon',
    pathfinder_map: 'Pathfinder\u2019s Map', quiz_of_the_week: 'Quiz of the Week', wheel_fortune: 'Fortune\u2019s Wheel',
    wheel_curse: 'Fortune\u2019s Wheel', excellence: 'Excellence', special_quest: 'Special Quest', quiet_dragon: 'The Quiet Dragon',
    showdown: 'Showdown Arena', ember_oath: 'Ember Oath kept', correction: 'Correction'
};

function ledgerHead(data, kicker) {
    const first = String(data.name || '?');
    const face = data.avatar
        ? `<img class="aw-roll-tip__face" src="${esc(data.avatar)}" alt="">`
        : `<span class="aw-roll-tip__face aw-roll-tip__face--initial">${esc(first.charAt(0))}</span>`;
    return `<span class="aw-ledger-tip__head" data-initial="${esc(first.charAt(0))}">${face}<span class="aw-roll-tip__text"><b>${esc(first)}</b>`
        + `<span class="aw-ledger-tip__kicker">${esc(kicker)}</span></span></span>`;
}

function reasonChips(reasons = []) {
    return reasons.map((r) => {
        const virtue = AWARD_VIRTUES.find((v) => v.key === r.reason);
        const color = virtue ? LEDGER_VIRTUE_COLORS[virtue.key] : '#6366f1';
        return `<span class="aw-ledger-tip__chip" style="--v:${color}">${powerIconHtml(virtue?.key, 'fa-star')}`
            + `${esc(AWARD_REASON_NAMES[r.reason] || r.reason)}<b>+${esc(formatAwardStars(r.stars))}</b></span>`;
    }).join('');
}

function bigStars(n, cls = '') {
    return `<span class="aw-ledger-tip__big ${cls}"><b>${esc(formatAwardStars(n))}</b><i class="aw-charm aw-charm--star" aria-hidden="true"></i></span>`;
}

/**
 * Today's card (the Today chip).
 * data: { name, avatar, status, today: {stars, reasons: [{reason, stars}]},
 *   lastLesson: { date, away, stars, reasons, loading } | null }
 */
export function buildAwardTodayTipHtml(data = {}) {
    const todayStars = Number(data.today?.stars) || 0;
    let todayHtml;
    if (data.status === 'away') {
        todayHtml = '<span class="aw-ledger-tip__status is-away"><i class="aw-charm aw-charm--raincloud" aria-hidden="true"></i>Away today</span>';
    } else if (todayStars > 0) {
        todayHtml = `<span class="aw-ledger-tip__row">${bigStars(todayStars, 'is-gold')}<span class="aw-ledger-tip__chips">${reasonChips(data.today.reasons)}</span></span>`;
    } else if (data.status === 'returning') {
        todayHtml = '<span class="aw-ledger-tip__status"><i class="aw-charm aw-charm--suncloud" aria-hidden="true"></i>Back from an absence: welcome them!</span>';
    } else {
        todayHtml = '<span class="aw-ledger-tip__status"><i class="aw-charm aw-charm--hourglass" aria-hidden="true"></i>No star yet today</span>';
    }
    const last = data.lastLesson;
    let lastHtml = '';
    if (last) {
        const when = `<span class="aw-ledger-tip__section">Last lesson · ${esc(last.date)}</span>`;
        if (last.loading) lastHtml = `${when}<span class="aw-ledger-tip__status is-soft"><i class="aw-charm aw-charm--feather" aria-hidden="true"></i>Opening the log…</span>`;
        else if (last.away) lastHtml = `${when}<span class="aw-ledger-tip__status is-away"><i class="aw-charm aw-charm--raincloud" aria-hidden="true"></i>Away that day</span>`;
        else if (Number(last.stars) > 0) lastHtml = `${when}<span class="aw-ledger-tip__row">${bigStars(last.stars)}<span class="aw-ledger-tip__chips">${reasonChips(last.reasons)}</span></span>`;
        else lastHtml = `${when}<span class="aw-ledger-tip__status is-soft"><i class="aw-charm aw-charm--cloud" aria-hidden="true"></i>No stars that lesson</span>`;
    }
    return `<span class="aw-ledger-tip">${ledgerHead(data, "Today's stars")}`
        + `<span class="aw-ledger-tip__section">Today</span>${todayHtml}${lastHtml}</span>`;
}

/**
 * This month's card (the Month chip).
 * data: { name, avatar, month, rank: {place, of}, virtues, other, games }
 *   or, on the class's last lesson of the month, { name, avatar, sealed: true, monthName }
 */
export function buildAwardMonthTipHtml(data = {}) {
    if (data.sealed) {
        const month = data.monthName ? esc(data.monthName) : 'this month';
        return `<span class="aw-ledger-tip">${ledgerHead(data, 'This month')}`
            + `<span class="aw-ledger-tip__status is-sealed"><i class="aw-charm aw-charm--crown" aria-hidden="true"></i>Sealed until the Ceremony</span>`
            + `<span class="aw-ledger-tip__foot">Every star of ${month} is counted. Who wears the crown is revealed next lesson!</span>`
            + `</span>`;
    }
    const virtues = data.virtues || {};
    const top = Math.max(1, ...AWARD_VIRTUES.map((v) => Number(virtues[v.key]) || 0));
    const bars = AWARD_VIRTUES.map((v) => {
        const n = Number(virtues[v.key]) || 0;
        return `<span class="aw-ledger-tip__virtue${n ? '' : ' is-empty'}" style="--v:${LEDGER_VIRTUE_COLORS[v.key]};--w:${Math.round((n / top) * 100)}%">`
            + `${powerIconHtml(v.key)}<span class="aw-ledger-tip__vname">${esc(v.name)}</span>`
            + `<span class="aw-ledger-tip__bar"><span></span></span><b>${esc(formatAwardStars(n))}</b></span>`;
    }).join('');
    const favourite = AWARD_VIRTUES.reduce((best, v) => ((Number(virtues[v.key]) || 0) > (Number(virtues[best?.key]) || 0) ? v : best), null);
    const line = (list, cls, title) => (list && list.length
        ? `<span class="aw-ledger-tip__extra ${cls}"><span class="aw-ledger-tip__extra-title">${title}</span>`
            + list.map((x) => `<span>${esc(AWARD_REASON_NAMES[x.reason] || x.reason)} <b>${Number(x.stars) > 0 ? '+' : ''}${esc(formatAwardStars(x.stars))}</b></span>`).join('')
            + '</span>'
        : '');
    const rank = data.rank?.place ? `<span class="aw-ledger-tip__rank"><i class="aw-charm aw-charm--podium" aria-hidden="true"></i>#${data.rank.place} of ${data.rank.of} in class</span>` : '';
    return `<span class="aw-ledger-tip">${ledgerHead(data, 'This month')}`
        + `<span class="aw-ledger-tip__row">${bigStars(data.month, 'is-moon')}${rank}</span>`
        + `<span class="aw-ledger-tip__section">By virtue</span><span class="aw-ledger-tip__virtues">${bars}</span>`
        + line(data.other, 'is-other', 'Other stars')
        + line(data.games, 'is-games', 'Game bonuses (month and total only)')
        + (favourite ? `<span class="aw-ledger-tip__foot"><i class="aw-charm aw-charm--heart" aria-hidden="true"></i>Strongest virtue: <b>${esc(favourite.name)}</b></span>` : '')
        + `</span>`;
}

/**
 * The whole year's card (the Total chip).
 * data: { name, avatar, total, month, rank: {place, of}, gold, heroTitle, crowns }
 * month: null while the month's stars are sealed (the class's last lesson of the month)
 * total: null while the year total is sealed too (it would give the month away)
 */
export function buildAwardTotalTipHtml(data = {}) {
    const totalSealed = data.total == null;
    const total = Number(data.total) || 0;
    const sealed = data.month == null;
    const month = Number(data.month) || 0;
    const share = total > 0 && !sealed ? Math.min(100, Math.round((month / total) * 100)) : 0;
    const rank = data.rank?.place ? `<span class="aw-ledger-tip__rank is-night"><i class="aw-charm aw-charm--podium" aria-hidden="true"></i>#${data.rank.place} of ${data.rank.of} in class</span>` : '';
    const facts = [
        totalSealed ? '' : sealed
            ? '<span class="aw-ledger-tip__fact"><i class="aw-charm aw-charm--crown" aria-hidden="true"></i>This month sealed until the Ceremony</span>'
            : `<span class="aw-ledger-tip__fact"><i class="aw-charm aw-charm--moon" aria-hidden="true"></i><b>${esc(formatAwardStars(month))}</b> earned this month</span>`,
        data.gold != null ? `<span class="aw-ledger-tip__fact">${GOLD_COIN_HTML}<b>${esc(formatAwardStars(data.gold))}</b> Gold in the purse</span>` : '',
        data.heroTitle ? `<span class="aw-ledger-tip__fact"><i class="aw-charm aw-charm--shield" aria-hidden="true"></i>${esc(data.heroTitle)}</span>` : ''
    ].filter(Boolean).join('');
    return `<span class="aw-ledger-tip">${ledgerHead(data, 'All year')}`
        + (totalSealed
            ? '<span class="aw-ledger-tip__status is-sealed"><i class="aw-charm aw-charm--crown" aria-hidden="true"></i>Sealed until the Ceremony</span>'
            : `<span class="aw-ledger-tip__row">${bigStars(total, 'is-night')}${rank}</span>`)
        + (sealed ? '' : `<span class="aw-ledger-tip__share" style="--w:${share}%"><span></span></span>`)
        + `<span class="aw-ledger-tip__facts">${facts}</span></span>`;
}
