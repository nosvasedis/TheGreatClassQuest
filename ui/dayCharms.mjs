// The special days' own pictures, drawn for The Great Class Quest (assets/day-charms/*.svg): the
// school calendar's holidays and celebrations, birthdays, and what a day on the Quest Calendar can hold.
// The data keeps its emoji (utils/schoolCalendar.mjs, utils/calendarDay.js); every screen that shows one
// asks here for the picture, so a day looks the same wherever it appears. Each picture hangs on
// `.dc--<name>` in styles/day_charms.css, so a month full of them costs one picture each.
import { escapeHtml as esc } from '../utils/html.mjs';

if (typeof document !== 'undefined') import('../styles/day_charms.css');

const BY_GLYPH = {
    '🏛️': 'flag', '🕊️': 'dove', '🕯️': 'candle', '🎄': 'fir', '🔔': 'bell', '🎁': 'present', '🎆': 'firework', '🎉': 'popper', '🎊': 'popper',
    '💧': 'water', '📚': 'books', '🪁': 'kite', '🥚': 'egg', '🐰': 'egg', '🌿': 'branch', '🫒': 'branch', '🐣': 'chick', '🌷': 'tulip', '⛲': 'fountain',
    '🎒': 'satchel', '🌸': 'wreath', '⛪': 'church', '🌍': 'globe', '🐾': 'paw', '🍎': 'apple', '🎃': 'pumpkin', '🤝': 'kindness',
    '🦃': 'turkey', '✒️': 'quill', '🪶': 'quill', '💌': 'letter', '🗣️': 'speech', '🍖': 'skewer', '🎭': 'mask', '🥞': 'pancakes',
    '☘️': 'shamrock', '🍀': 'shamrock', '😊': 'smile', '🃏': 'jester', '📖': 'book', '🌱': 'sprout', '💐': 'bouquet', '🌳': 'tree',
    '🎓': 'graduate', '🍂': 'leaf', '🍁': 'leaf', '🍃': 'leaf', '☀️': 'sun', '🏖️': 'parasol', '⛔': 'parasol', '❄️': 'snowflake', '📅': 'calendar',
    '🎂': 'cake', '🎈': 'balloon', '📝': 'scroll', '📜': 'scroll', '⭐': 'star', '✨': 'spark', '💫': 'spark', '🏫': 'school',
    '🔑': 'key', '💎': 'key', '🔗': 'chain', '🛡️': 'shield', '✏️': 'pencil', '🎯': 'target', '🧰': 'chest', '⚔️': 'swords',
    '🦇': 'bat', '💗': 'heart', '💕': 'heart', '🌼': 'petal', '🌺': 'petal', '☁️': 'cloud', '⛺': 'tent'
};
/** Days that share an emoji with another day but have a picture of their own. */
const BY_KEY = { polytechnic: 'candle' };

export const DAY_CHARMS = [...new Set([...Object.values(BY_GLYPH), 'wand'])].sort();

/** The picture's name for an emoji (or a day's key), '' when nothing is drawn for it. */
export function dayCharmName(glyph, key = '') {
    if (Object.hasOwn(BY_KEY, key)) return BY_KEY[key];
    const text = String(glyph || '').trim();
    if (Object.hasOwn(BY_GLYPH, text)) return BY_GLYPH[text];
    // The same emoji is written with and without its "in colour" mark.
    const bare = text.replace(/\uFE0F/g, '');
    return BY_GLYPH[bare] || BY_GLYPH[`${bare}\uFE0F`] || '';
}

/** One picture by name, as tall as the words beside it unless a class says otherwise. */
export function charmPicture(name, className = '') {
    if (!DAY_CHARMS.includes(name)) throw new Error(`Unknown day charm: ${name}`);
    return `<span class="dc dc--${name}${className ? ` ${className}` : ''}" aria-hidden="true"></span>`;
}

/** The picture for a day's emoji; an emoji nobody has drawn (a class's own, say) stays as it is. */
export function dayCharmHtml(glyph, { key = '', className = '' } = {}) {
    const name = dayCharmName(glyph, key);
    return name ? charmPicture(name, className) : `<span class="${`dc-glyph ${className}`.trim()}" aria-hidden="true">${esc(glyph || '')}</span>`;
}

/** The days inside a long break that have no name of their own, so no two in a row look the same. */
const QUIET = {
    winter: ['snowflake', 'present', 'bell', 'star', 'candle', 'fir'], spring: ['tulip', 'egg', 'chick', 'petal'],
    summer: ['sun', 'parasol'], kites: ['mask', 'popper', 'kite'], break: ['parasol', 'tent', 'book', 'balloon']
};
export function quietCharmHtml(theme, dayNumber, glyph = '') {
    const set = QUIET[theme];
    return set ? charmPicture(set[dayNumber % set.length]) : dayCharmHtml(glyph);
}
