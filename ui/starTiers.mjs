// The three sizes of an award, drawn as one star growing up: Spark (1) catches light, Shine (2) is two
// stars dancing round each other on a ribbon of light, Supernova (3) is a great star in a burst with two
// small ones circling it. Exactly one, two or three gold stars in each, so they can be counted from the
// back of the room. Pure. For the size of ONE award; plain totals keep the simple star.
// Each light is coloured outside and cream inside, so it reads on its own coloured button and on paper.
// Flat fills, no ids: the same icon is on a page many times. Movement: styles/star_tiers.css (gcq-st-*).

const points = (x, y, r, inner, tips, turn = 0) => `M${Array.from({ length: tips * 2 }, (_, i) => {
    const a = -Math.PI / 2 + turn + (i * Math.PI) / tips;
    const d = i % 2 ? r * inner : r;
    return `${(x + Math.cos(a) * d).toFixed(2)} ${(y + Math.sin(a) * d).toFixed(2)}`;
}).join('L')}Z`;

/** One gold star: warm shade behind it, lit from the upper left. */
const goldStar = (x, y, r) => {
    const at = (k, d) => { const a = -Math.PI / 2 + (k * Math.PI) / 5; return `${(x + Math.cos(a) * d).toFixed(2)} ${(y + Math.sin(a) * d).toFixed(2)}`; };
    const edge = (r * 0.2).toFixed(2);
    const shade = [1, 3, 5, 7, 9].map((k) => `M${x} ${y}L${at(k - 1, r * 0.98)}L${at(k, r * 0.52)}Z`).join('');
    return `<path d="${points(x, y + r * 0.1, r, 0.52, 5)}" fill="#c2610a" stroke="#c2610a" stroke-width="${(r * 0.34).toFixed(2)}" stroke-linejoin="round"/>`
        + `<path d="${points(x, y, r, 0.52, 5)}" fill="#ffd43b" stroke="#ffd43b" stroke-width="${edge}" stroke-linejoin="round"/>`
        + `<path d="${shade}" fill="#f59f00" opacity=".55"/>`
        + `<ellipse cx="${(x - r * 0.2).toFixed(2)}" cy="${(y - r * 0.3).toFixed(2)}" rx="${(r * 0.2).toFixed(2)}" ry="${(r * 0.13).toFixed(2)}" transform="rotate(-38 ${(x - r * 0.2).toFixed(2)} ${(y - r * 0.3).toFixed(2)})" fill="#fffbe6"/>`;
};

/** A ribbon of light that starts at a star and thins out behind it, a third of the way round. */
const tail = (from, width, color) => {
    const R = 11.4;
    const n = 12;
    const edge = (side) => Array.from({ length: n + 1 }, (_, i) => {
        const a = from + (i / n) * 2.15;
        const d = R + side * width * (1 - i / n) ** 0.8;
        return `${(16 + Math.cos(a) * d).toFixed(2)} ${(16 + Math.sin(a) * d).toFixed(2)}`;
    });
    return `<path d="M${[...edge(1), ...edge(-1).reverse()].join('L')}Z" fill="${color}"/>`;
};
const SHINE_AT = -0.72;

const BODIES = {
    1: `
        <g class="gcq-st-flare"><path d="${points(16, 16, 13, 0.5, 4, Math.PI / 4)}" fill="#38bdf8"/><path d="${points(16, 16, 16.4, 0.42, 4)}" fill="#7dd3fc"/><path d="${points(16, 16, 13.4, 0.46, 4)}" fill="#e6f7ff"/></g>
        <g class="gcq-st-star">${goldStar(16, 16.2, 9)}</g>
        <g class="gcq-st-chip"><path d="${points(26.6, 5.4, 4, 0.36, 4)}" fill="#38bdf8"/><path d="${points(26.6, 5.4, 2.2, 0.42, 4)}" fill="#f0faff"/></g>`,
    2: `
        <g class="gcq-st-dance">
            ${[0, Math.PI].map((half) => tail(SHINE_AT + half, 3.8, '#a78bfa') + tail(SHINE_AT + half, 2.3, '#ddd0ff') + tail(SHINE_AT + half, 0.9, '#fff')).join('')}
            <g class="gcq-st-partner">${goldStar(23.2, 9.7, 7.3)}</g><g class="gcq-st-partner">${goldStar(8.8, 22, 7.3)}</g>
        </g>
        <g class="gcq-st-meet"><path d="${points(16, 16, 9, 0.24, 4)}" fill="#fff"/></g>`,
    3: `
        <g class="gcq-st-rays"><path d="${points(16, 15, 16.6, 0.66, 12)}" fill="#ff8a3d"/><path d="${points(16, 15, 14.2, 0.72, 12, Math.PI / 12)}" fill="#ffc053"/><path d="${points(16, 15, 12.6, 0.74, 12)}" fill="#fff3bf"/></g>
        <g class="gcq-st-heart">${goldStar(16, 13.4, 9.6)}</g>
        <g class="gcq-st-orbit"><g class="gcq-st-moon">${goldStar(5.6, 25.6, 4.6)}</g><g class="gcq-st-moon">${goldStar(26.4, 25.6, 4.6)}</g></g>`
};
export const STAR_TIER_BODIES = Object.freeze(Object.fromEntries(Object.entries(BODIES).map(([tier, body]) => [tier, body.replace(/\s*\n\s*/g, '')])));

/** Does an award of `n` stars have its own drawing? (Halves and sums above three do not.) */
export const isStarTier = (n) => Object.hasOwn(STAR_TIER_BODIES, String(n));

/** The icon of a 1, 2 or 3 star award as an `<i>`, sized by the text around it; anything else gets `fallback` (HTML). */
export function starTierHtml(n, fallback = '') {
    if (!isStarTier(n)) return fallback;
    return `<i class="gcq-ti" data-tier="${n}" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" focusable="false">${STAR_TIER_BODIES[n]}</svg></i>`;
}
