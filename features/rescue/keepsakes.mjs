// features/rescue/keepsakes.mjs — what a finished Rescue leaves standing in the Home village. Pure markup.
// Styles: styles/rescue_home.css. Pictures: tools/rescue-art/keepsake.py.
import { escapeHtml as esc } from '../../utils/html.mjs';
import { getSeason } from './rescueDates.mjs';

const ART = {
    'winter-won': new URL('../../assets/rescue/keepsakes/winter-won.webp', import.meta.url).href,
    'winter-lost': new URL('../../assets/rescue/keepsakes/winter-lost.webp', import.meta.url).href,
    'carnival-won': new URL('../../assets/rescue/keepsakes/carnival-won.webp', import.meta.url).href,
    'carnival-lost': new URL('../../assets/rescue/keepsakes/carnival-lost.webp', import.meta.url).href,
    'summer-won': new URL('../../assets/rescue/keepsakes/summer-won.webp', import.meta.url).href,
    'summer-lost': new URL('../../assets/rescue/keepsakes/summer-lost.webp', import.meta.url).href
};
/** `kept` = rescueCore.mjs#keepsakesOf. Each keepsake opens its Rescue again. */
export function keepsakesMarkup(kept, view = 'wide') {
    if (!kept.length) return '';
    return `<div class="hv-box hk" data-morph-key="keepsakes" data-view="${view}">${kept.map(({ rescueId, season, outcome, names }) => {
        const { name, won, lost } = getSeason(season);
        const words = outcome === 'won' ? (names.length ? `Saved by ${names.join(', ')}` : won) : `${lost}. We try again next time.`;
        return `<button type="button" class="hk__one hk__one--${season} is-${outcome}" data-home-rescue="${esc(rescueId)}" aria-label="${esc(`${name}. ${words}`)}">
            <img src="${ART[`${season}-${outcome}`]}" alt="" decoding="async" draggable="false"><span class="hk__tip" aria-hidden="true"><b>${esc(name)}</b><small>${esc(words)}</small></span></button>`;
    }).join('')}</div>`;
}
