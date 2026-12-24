/**
 * Small drawn flags for the cards about English-speaking countries: Windows has no flag emoji
 * (it shows two letters). Keyed by the emoji the content uses. Pure strings, simplified.
 */
const rect = (x, y, w, h, fill) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${fill}"/>`;
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const star = (x, y, r, fill = '#fff') => {
    const points = Array.from({ length: 10 }, (_, i) => {
        const a = (i * 36 - 90) * (Math.PI / 180);
        const q = i % 2 ? r * 0.45 : r;
        return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
    });
    return `<path d="M${points.join('L')}z" fill="${fill}"/>`;
};
const jack = (w, h) => `${rect(0, 0, w, h, '#1f3a93')}<g fill="none"><path d="M0 0 ${w} ${h}M${w} 0 0 ${h}" stroke="#fff" stroke-width="${h * 0.2}"/><path d="M0 0 ${w} ${h}M${w} 0 0 ${h}" stroke="#d7263d" stroke-width="${h * 0.08}"/><path d="M${w / 2} 0v${h}M0 ${h / 2}h${w}" stroke="#fff" stroke-width="${h * 0.34}"/><path d="M${w / 2} 0v${h}M0 ${h / 2}h${w}" stroke="#d7263d" stroke-width="${h * 0.2}"/></g>`;

const FLAGS = {
    '🇬🇧': jack(60, 40),
    '🇮🇪': rect(0, 0, 20, 40, '#1d9a5b') + rect(20, 0, 20, 40, '#fff') + rect(40, 0, 20, 40, '#ff8a3d'),
    '🇺🇸': Array.from({ length: 7 }, (_, i) => rect(0, i * 5.72, 60, 5.72, i % 2 ? '#fff' : '#d7263d')).join('') + rect(0, 0, 27, 22.9, '#27408b') + [[5, 5], [13.5, 5], [22, 5], [9, 11.5], [18, 11.5], [5, 18], [13.5, 18], [22, 18]].map(([x, y]) => star(x, y, 2.6)).join(''),
    '🇨🇦': rect(0, 0, 60, 40, '#fff') + rect(0, 0, 15, 40, '#e0303f') + rect(45, 0, 15, 40, '#e0303f') + '<path d="M30 7l3 6 4-2-1 8 5-4 1 3 4 0-2 4 2 2-9 6 1 3-7-1v6h-2v-6l-7 1 1-3-9-6 2-2-2-4 4 0 1-3 5 4-1-8 4 2z" fill="#e0303f"/>',
    '🇦🇺': `${rect(0, 0, 60, 40, '#1f3a93')}<svg width="30" height="20" viewBox="0 0 60 40">${jack(60, 40)}</svg>${star(15, 31, 6)}${star(45, 7, 3.4)}${star(52, 16, 3.4)}${star(38, 18, 3.4)}${star(45, 33, 3.4)}`,
    '🇳🇿': `${rect(0, 0, 60, 40, '#1f3a93')}<svg width="30" height="20" viewBox="0 0 60 40">${jack(60, 40)}</svg>${[[45, 8], [52, 17], [38, 19], [45, 32]].map(([x, y]) => star(x, y, 4.4) + star(x, y, 3, '#e0303f')).join('')}`,
    '🇿🇦': `${rect(0, 0, 60, 20, '#e0453a')}${rect(0, 20, 60, 20, '#2447a8')}<path d="M0 0 26 20 0 40M24 20h40" fill="none" stroke="#fff" stroke-width="14"/><path d="M-4-3 26 20-4 43M24 20h40" fill="none" stroke="#1d9a5b" stroke-width="8"/><path d="M0 7 17 20 0 33z" fill="#ffc83d"/><path d="M0 11 12 20 0 29z" fill="#23123f"/>`,
    '🇯🇲': `${rect(0, 0, 60, 40, '#1d9a5b')}<path d="M0 0 30 20 0 40zM60 0 30 20l30 20z" fill="#23123f"/><path d="M0 0 60 40M60 0 0 40" stroke="#ffcf4d" stroke-width="7" fill="none"/>`,
    '🇮🇳': `${rect(0, 0, 60, 13.4, '#ff9a3d')}${rect(0, 13.3, 60, 13.4, '#fff')}${rect(0, 26.6, 60, 13.4, '#1d9a5b')}<circle cx="30" cy="20" r="5" fill="none" stroke="#27408b" stroke-width="1.6"/><path d="M30 15v10M25 20h10M26.500 16.500l7 7M33.500 16.500l-7 7" stroke="#27408b" stroke-width=".8"/>`.replaceAll('.500', '.5'),
    '🇸🇬': `${rect(0, 0, 60, 20, '#e0303f')}${rect(0, 20, 60, 20, '#fff')}${circle(14, 10, 7, '#fff')}${circle(17, 10, 6.4, '#e0303f')}${[[24, 4.5], [29.5, 8.5], [27.4, 14.5], [20.6, 14.5], [18.8, 8.5]].map(([x, y]) => star(x, y, 2.2)).join('')}`
};

/** The drawn flag, or the emoji itself for a country we have not drawn. */
export function flagHtml(emoji) {
    const body = FLAGS[emoji];
    return body ? `<svg class="sc-flag" viewBox="0 0 60 40" focusable="false" aria-hidden="true">${body}</svg>` : emoji;
}
