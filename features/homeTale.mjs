// The greeting card of a special day on Home ("Merry Christmas to every hero…"): enamel in the day's
// own colours with soft hills and the day's little pictures along its foot, its charm in a gold ring, and the way back
// to lessons on a gilt ticket. Pure markup; styled in styles/home_village.css (.hv-tale).
import { escapeHtml as esc } from '../utils/html.mjs';
import { charmPicture, dayCharmHtml, dayCharmName } from '../ui/dayCharms.mjs';

const LOOKS = {
    winter: 'snow', spring: 'meadow', flowers: 'meadow', kites: 'meadow', holiday: 'meadow', local: 'meadow', camp: 'meadow',
    summer: 'sea', dove: 'sea', national: 'sea', weekend: 'dusk', sealed: 'dusk', remembrance: 'quiet', celebration: 'party', letters: 'party'
};

/** Which of the six cards a day's scene gets. */
export const taleLook = (scene) => LOOKS[scene] || 'party';

/** The first sentence is the greeting; what follows is said more quietly. */
export function splitTale(words = '') {
    // The day's own picture is on the card, so an emoji inside the words would only say it twice.
    const text = String(words).replace(/\s*\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}]*/gu, '').trim();
    const end = text.match(/^.*?[.!?…]["”’]?(?=\s+\S)/);
    return end ? { lead: end[0], more: text.slice(end[0].length).trim() } : { lead: text, more: '' };
}

// The app's own day pictures that stand on the hills beside the words, tallest in the middle.
const COMPANY = {
    winter: ['bell', 'present', 'snowflake', 'candle'], spring: ['tulip', 'egg', 'chick', 'petal'], flowers: ['tulip', 'petal', 'bouquet'], kites: ['kite', 'balloon', 'petal'],
    summer: ['parasol', 'sun', 'cloud'], dove: ['dove', 'sun', 'cloud'], national: ['branch', 'flag', 'dove'], weekend: ['book', 'tent', 'star', 'balloon'],
    holiday: ['tulip', 'balloon', 'tree', 'star'], local: ['bell', 'church', 'star'], camp: ['tree', 'tent', 'star'], sealed: ['key', 'scroll', 'star'],
    remembrance: ['branch'], letters: ['quill', 'books', 'star'], celebration: ['popper', 'star', 'balloon', 'spark']
};
const AIRY = new Set(['snowflake', 'star', 'spark', 'sun', 'cloud', 'dove', 'kite', 'balloon']);

/** Up to three pictures for the day, never the one already in the card's ring. */
export function taleCompany(scene, icon) {
    const own = dayCharmName(icon);
    return (COMPANY[scene] || COMPANY.celebration).filter((name) => name !== own).slice(0, 3);
}

const LAND = `<svg class="hv-tale__land" viewBox="0 0 400 100" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path class="t-far" d="M120 100C176 62 226 50 276 58S360 40 400 46V100Z"/><path class="t-near" d="M40 100C130 84 196 74 256 78S356 64 400 68V100Z"/><path class="t-lap" d="M170 100C240 88 330 82 400 88V100Z"/></svg>`;

/** The card, or nothing on a day without words. */
export function dayTaleHtml(day) {
    if (!day || !(day.words || day.next)) return '';
    const look = taleLook(day.scene);
    const { lead, more } = splitTale(day.words);
    return `<div class="hv-tale" data-look="${look}" data-morph-key="tale">${LAND}<span class="hv-tale__company" aria-hidden="true">${taleCompany(day.scene, day.icon).map((name) => charmPicture(name, AIRY.has(name) ? 'is-airy' : '')).join('')}</span><span class="hv-tale__icon" aria-hidden="true">${dayCharmHtml(day.icon)}</span><div class="hv-tale__words">${lead ? `<p class="hv-tale__lead">${esc(lead)}</p>` : ''}${more ? `<p class="hv-tale__more">${esc(more)}</p>` : ''}${day.next ? `<p class="hv-tale__next">${esc(day.next.label)}: <b>${esc(day.next.when)}</b></p>` : ''}</div></div>`;
}
