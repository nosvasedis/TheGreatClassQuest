/**
 * The Sky Cards' storybook things, drawn in code. Pure strings: no state, no DOM.
 *
 *   FAMILY_ART[family]   { emblem, topper, feet }: the family's crest (also its deck in the
 *                        card cabinet), what stands on the signboard, what sits at its foot
 *   CARD_BOARD           the carved signboard every card's title is written on
 *
 * Each family's colours are in styles/wallpaper_cards.css.
 */

const WALL_INK = '#23123f';
const S = `stroke="${WALL_INK}" stroke-linejoin="round" stroke-linecap="round"`;
const GOLD = '#ffcf4d';
const GOLD_LOW = '#e39a1c';

const n = (v) => Math.round(v * 10) / 10;

// ─── Cards ──────────────────────────────────────────────────────────────────

const BOARD_PATH = 'M10 24H118C134 24 134 5 152 5H308C326 5 326 24 342 24H450Q450 33 457 35V77Q450 79 450 88H10Q10 79 3 77V35Q10 33 10 24Z';

/** The carved signboard a card's title is written on: stretched to the title, strokes keep their width. */
export const CARD_BOARD = `<svg class="sky-card__wood" viewBox="0 0 460 92" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path class="sky-card__wood-edge" d="${BOARD_PATH}"/><path class="sky-card__wood-face" d="${BOARD_PATH}"/><path class="sky-card__wood-shine" d="M16 31H122C140 31 140 12 154 12H306C320 12 320 31 338 31H444"/><path class="sky-card__wood-rim" d="${BOARD_PATH}"/></svg>`;

const emblem = (body) => `<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><g ${S} stroke-width="3.200">${body}</g></svg>`;
// Toppers stand on the board's two shoulders (y 78 is the shoulder); the crest sits between them.
const topper = (body) => `<svg class="sky-card__topper" viewBox="0 0 460 84" focusable="false" aria-hidden="true"><g ${S} stroke-width="3">${body}</g></svg>`;
const both = (body) => `<g>${body}</g><g transform="matrix(-1 0 0 1 460 0)">${body}</g>`;
const feet = (body) => `<svg class="sky-card__feet" viewBox="0 0 460 60" focusable="false" aria-hidden="true"><g ${S} stroke-width="3">${body}</g></svg>`;

const star = (x, y, r, fill = GOLD) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
        const a = (i * 36 - 90) * (Math.PI / 180);
        const q = i % 2 ? r * 0.46 : r;
        d += `${i ? 'L' : 'M'}${n(x + q * Math.cos(a))} ${n(y + q * Math.sin(a))}`;
    }
    return `<path d="${d}Z" fill="${fill}"/>`;
};
const flower = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${n(8 * Math.cos((a - 90) / 57.3))}" cy="${n(8 * Math.sin((a - 90) / 57.3))}" r="6" fill="${fill}"/>`).join('')}<circle r="5" fill="${GOLD}"/></g>`;
const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-34 0c-14 0-16-18-2-20 0-16 22-20 28-8 8-14 30-8 28 8 16-2 18 20 2 20z" fill="#fff"/>`;
const leaf = (x, y, a, fill = '#4fae5a') => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0c-9-7-9-21 0-30 9 9 9 23 0 30zM0-2v-18" fill="${fill}"/>`;

export const FAMILY_ART = Object.freeze({
    heroes: {
        emblem: emblem(`<path d="M20 8h24v18c0 10-6 15-12 15s-12-5-12-15z" fill="${GOLD}"/><path d="M20 13H9c0 11 5 16 12 17M44 13h11c0 11-5 16-12 17" fill="none"/><path d="M28 41h8v8h-8z" fill="${GOLD_LOW}"/><path d="M19 49h26v8H19z" fill="#8a4bd8"/>${star(32, 23, 8, '#fff')}`),
        topper: topper(both(`${[[52, 82, -58], [72, 74, -44], [92, 64, -30], [110, 50, -14]].map(([x, y, a]) => leaf(x, y, a, '#f3bd3c')).join('')}<path d="M40 82c34-2 60-18 74-44" fill="none"/>`)),
        feet: feet(both('<path d="M14 2c-6 26-6 40 0 56h44c-2-20-8-38-20-56z" fill="#8d2ed0"/><path d="M22 6c-3 18-3 34 0 48M34 10c5 14 8 28 9 44" fill="none" opacity=".45"/><path d="M12 50h48v8H12z" fill="#ffcf4d"/>'))
    },
    quest: {
        emblem: emblem('<path d="M7 14l16-6 18 6 16-6v42l-16 6-18-6-16 6z" fill="#fbe3ad"/><path d="M23 8v42M41 14v42" fill="none" opacity=".5"/><path d="M14 40c6-10 14 2 20-8" fill="none" stroke-dasharray="1 7" stroke="#b1432f" stroke-width="4"/><path d="M45 20c-6 0-9 5-9 9 0 6 9 14 9 14s9-8 9-14c0-4-3-9-9-9z" fill="#ff5a5f"/><circle cx="45" cy="29" r="3" fill="#fff"/>'),
        topper: topper(both('<path d="M58 80V18" fill="none" stroke-width="5"/><path d="M58 20h44l-9 12 9 12H58z" fill="#ff6a4d"/><path d="M26 80l20-32 20 32z" fill="#3fa36b"/><path d="M46 48v32" fill="none" opacity=".5"/><circle cx="58" cy="16" r="5" fill="#ffcf4d"/>')),
        feet: feet(both('<path d="M4 56c0-14 16-18 22-10 6-10 24-8 26 10z" fill="#8f7bb0"/><path d="M62 56v-24" fill="none" stroke-width="5"/><path d="M46 14h34l9 9-9 9H46z" fill="#e0a052"/>'))
    },
    time: {
        emblem: emblem('<circle cx="32" cy="34" r="22" fill="#fff6e2"/><path d="M32 34V20M32 34l10 6" fill="none" stroke-width="4"/><path d="M14 12 6 20M50 12l8 8" fill="none" stroke-width="6"/><circle cx="32" cy="34" r="3" fill="#e11d48"/><path d="M32 12V6" fill="none"/>'),
        topper: topper(both('<path d="M38 80h50v-9H38zM38 33h50v-9H38z" fill="#c9772c"/><path d="M45 71c0-12 12-14 15-19-3-5-15-7-15-19h36c0 12-12 14-15 19 3 5 15 7 15 19z" fill="#e6f5ff"/><path d="M50 71c2-8 9-9 13-13 4 4 11 5 13 13z" fill="#ffb638"/><path d="M54 38h18c-2 5-6 7-9 11-3-4-7-6-9-11z" fill="#ffb638"/>')),
        feet: feet(both(`<path d="M10 56h54V26H10z" fill="#fff6e2"/><path d="M10 26h54v11H10z" fill="#e11d48"/><path d="M22 21v9M52 21v9" fill="none" stroke-width="4"/>${star(37, 47, 7)}`))
    },
    words: {
        emblem: emblem('<path d="M32 16C24 9 14 9 6 12v38c8-3 18-3 26 4 8-7 18-7 26-4V12c-8-3-18-3-26 4z" fill="#fffaf0"/><path d="M32 16v38" fill="none"/><path d="M13 22c5-1 9 0 12 2M13 31c5-1 9 0 12 2M39 24c3-2 7-3 12-2M39 33c3-2 7-3 12-2" fill="none" stroke="#0d9488"/>'),
        topper: topper('<path d="M34 80v-16h84v16z" fill="#e6504f"/><path d="M42 64V50h70v14z" fill="#ffc83d"/><path d="M50 80V64M100 64V50" fill="none"/><path d="M48 50V38h54v12z" fill="#4c7df0"/><path d="M350 80c-5-24 6-32 6-32h28s11 8 6 32z" fill="#3b3f8f"/><path d="M356 48h28v-8h-28z" fill="#ffcf4d"/><path d="M374 40c4-20 20-34 42-36-2 18-14 34-36 38z" fill="#fff"/><path d="M372 46c8-16 20-28 34-36" fill="none"/>'),
        feet: feet('<path d="M6 56V44c60-8 130-8 224 0 94-8 164-8 224 0v12c-60-8-130-8-224 0-94-8-164-8-224 0z" fill="#0f766e"/><path d="M14 44c60-8 122-8 216 2 94-10 156-10 216-2M14 38c60-8 122-8 216 2 94-10 156-10 216-2" fill="none" stroke-width="2" opacity=".55"/><path d="M382 30h20v28l-10-8-10 8z" fill="#ff5a5f"/>')
    },
    puzzles: {
        emblem: emblem('<path d="M10 18h14c-4-10 16-10 12 0h14v13c10-4 10 16 0 12v13H36c4-10-16-10-12 0H10V43c10 4 10-16 0-12z" fill="#ff8ad8"/><circle cx="31" cy="36" r="4" fill="#fff"/>'),
        topper: topper('<path d="M38 80V44h16c-4-14 18-14 14 0h16v13c13-4 13 14 0 11v12z" fill="#4cc3ff"/><path d="M92 80V56h12c-3-10 14-10 11 0h10v24z" fill="#ffd23f"/><path d="M376 80V44h16c-4-14 18-14 14 0h16v36z" fill="#7ddf64"/><path d="M336 80V58h11c-3-10 13-10 10 0h11v22z" fill="#ff7a59"/>'),
        feet: feet(both('<path d="M8 56V26h13c-4-11 14-11 11 0h14v10c11-3 11 12 0 9v11z" fill="#ffd23f"/><path d="M58 56V38h9c-3-9 11-9 9 0h9v18z" fill="#4cc3ff"/>'))
    },
    wonders: {
        emblem: emblem('<path d="M32 44 20 60M32 44l12 16M32 44v16" fill="none" stroke-width="4"/><path d="M8 34 42 12l10 15-36 20z" fill="#8f7bff"/><path d="M42 12l8-5 11 17-8 5z" fill="#ffcf4d"/><path d="M8 34l-3 4 6 10 5-1z" fill="#5a3fd6"/>'),
        topper: topper(`<path d="M70 80 54 80l16-28 16 28zM70 52v28" fill="#b4763a"/><path d="M34 54 96 24l10 17-62 28z" fill="#6f5bf0"/><path d="M96 24l12-6 11 19-12 5z" fill="#ffcf4d"/><circle cx="384" cy="48" r="25" fill="#ff9d5c"/><path d="M362 38c14 6 30 6 45 0M360 54c16 7 32 7 48 0" fill="none" opacity=".45"/><path d="M352 60c-22 14-10 20 20 8s62-34 48-38c-5-1-10 0-16 2" fill="none" stroke="#ffe08a" stroke-width="6"/><path d="M352 60c-22 14-10 20 20 8s62-34 48-38c-5-1-10 0-16 2" fill="none" stroke-width="2" opacity=".5"/>${star(140, 34, 9)}${star(326, 34, 8)}`),
        feet: feet(`${star(28, 26, 15)}${star(62, 44, 9, '#fff')}${star(432, 26, 15)}${star(398, 44, 9, '#fff')}`)
    },
    heart: {
        emblem: emblem('<path d="M32 56S8 42 8 24C8 10 26 8 32 20 38 8 56 10 56 24c0 18-24 32-24 32z" fill="#ff7d9c"/><path d="M17 24c0-5 3-8 7-8" fill="none" stroke="#fff"/><path d="M32 20c0-8 6-14 14-14-1 9-6 14-14 14z" fill="#58c46a"/>'),
        topper: topper(both(`${leaf(56, 82, -36)}${leaf(78, 80, -8, '#74cc66')}${leaf(98, 82, 26)}${flower(50, 62, 1.15, '#ff8fb0')}${flower(100, 52, 1.35, '#fff')}`)),
        feet: feet(both(`<path d="M2 56c0-18 18-22 24-12 6-14 26-12 28 0 12-6 22 2 22 12z" fill="#4fae5a"/>${flower(20, 40, 0.95, '#ffd84a')}${flower(48, 44, 0.85, '#ff8fb0')}`))
    },
    sky: {
        emblem: emblem('<circle cx="24" cy="24" r="12" fill="#ffd23f"/><path d="M24 5v3M5 24h3M10 10l3 3M38 10l-3 3" fill="none"/><path d="M20 54c-14 0-14-18-1-18 2-14 24-14 26 0 14-2 14 18 0 18z" fill="#fff"/>'),
        topper: topper(`<circle cx="66" cy="50" r="19" fill="#ffd23f"/><path d="M66 22v-6M38 50h-6M47 31l-5-5M86 31l4-5" fill="none"/>${cloud(94, 80, 1.05)}${cloud(382, 80, 1.3)}<path d="M330 40c6-7 11-7 15 0 5-7 10-7 15 0" fill="none"/>`),
        feet: feet(`${cloud(48, 56, 1.15)}${cloud(116, 58, 0.7)}${cloud(414, 56, 1.15)}`)
    },
    realm: {
        emblem: emblem('<path d="M8 56V24h9v7h6v-7h18v7h6v-7h9v32z" fill="#c3b0e6"/><path d="M23 24v-9h18v9z" fill="#c3b0e6"/><path d="M26 56V44c0-9 12-9 12 0v12z" fill="#5b2a8c"/><path d="M32 15V3l13 4-13 5" fill="#ff5a5f"/>'),
        topper: topper(both('<path d="M34 80V44h10v9h9v-9h12v9h9v-9h10v36z" fill="#b9a4e0"/><path d="M59 44V10" fill="none"/><path d="M59 12l34 9-34 10z" fill="#ff5a5f"/><path d="M53 80V68c0-8 12-8 12 0v12z" fill="#5b2a8c"/><path d="M84 80V60h34v20z" fill="#cdbcec"/>')),
        feet: feet(both('<path d="M4 56V20h9v8h8v-8h10v8h8v-8h9v36z" fill="#b9a4e0"/><path d="M4 42h44M20 42v14M34 28v14" fill="none" opacity=".45"/>'))
    }
});

export const familyArt = (family) => FAMILY_ART[family] || FAMILY_ART.realm;
