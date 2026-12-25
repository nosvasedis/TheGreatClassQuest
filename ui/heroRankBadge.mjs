// ui/heroRankBadge.mjs: the badge of a Hero Class at its rank, one picture any screen can wear.
// The rank is seen in the setting, never as a number: bronze, silver, gold with laurel, silk and a jewel,
// then wings and a crown when the path is finished. A fulfilled Legend has the sun behind it.
// The settings are sculpted ahead of time (tools/hero-challenge-art/ranks.py -> assets/hero-ranks/, one
// strip per class); the class's sign is laid on the enamel. Styles: styles/hero_ranks.css.
import { normalizeHeroClass } from '../features/heroClassNames.mjs';
import { escapeHtml } from '../utils/html.mjs';
import { pictureRule } from './challengeIcons.mjs';
import { honourIconBody } from './honourIcons.mjs';

const SIGNS = { Guardian: '🛡️', Sage: '🔮', Paladin: '⚔️', Artificer: '⚙️', Scholar: '📜', Vanguard: '⚜️', Nomad: '👟', Patron: '💝' };

/** The class's sign. When ui/heroEmblems.mjs is in the app, this one line becomes heroEmblemSrc(cls). */
const signSrc = (cls) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${honourIconBody(SIGNS[cls])}</svg>`)}`;

export const FINISHED_TIER = 5;
export const LEGEND_TIER = 6;

/**
 * How grand the setting is: 0 (no rank yet) to 5 (path finished), 6 for a Legend. A path of three ranks
 * climbs the same stairs in bigger steps, so a finished path always has its wings.
 */
export function rankTier(level, maxLevel = 5, legend = false) {
    const at = Math.max(0, Math.floor(Number(level) || 0));
    if (legend) return LEGEND_TIER;
    if (!at) return 0;
    const most = Math.max(1, Number(maxLevel) || FINISHED_TIER);
    if (at >= most) return FINISHED_TIER;
    return Math.min(FINISHED_TIER - 1, 1 + Math.round(((at - 1) * (FINISHED_TIER - 1)) / (most - 1)));
}

/** "Protector, Guardian rank 3 of 5" */
export function rankWords({ cls, title = '', level = 0, maxLevel = 0, legend = '' }) {
    const rank = Number(level) > 0 ? `${cls} rank ${level}${maxLevel >= level ? ` of ${maxLevel}` : ''}` : `${cls}, no rank yet`;
    return [title && title !== cls ? title : '', rank, legend].filter(Boolean).join(', ');
}

/** The badge, sized by --hrb (its whole width, wings included). '' for a hero without a path. */
export function heroRankBadgeHtml({ cls, level = 0, maxLevel = 5, legend = false }, extra = '') {
    const key = normalizeHeroClass(cls);
    if (!Object.hasOwn(SIGNS, key || '')) return '';
    const slug = key.toLowerCase();
    pictureRule(`hrb__sign--${slug}`, signSrc(key));
    return `<span class="hrb hrb--${slug}${extra ? ` ${escapeHtml(extra)}` : ''}" style="--tier:${rankTier(level, maxLevel, legend)}" aria-hidden="true"><i class="hrb__sign hrb__sign--${slug}"></i></span>`;
}

export const RANK_BADGE_CLASSES = Object.keys(SIGNS);
