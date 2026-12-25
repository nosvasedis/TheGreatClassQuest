// ui/core/marketGuideView.mjs — "How treasures work" in the Mystic Market: pure markup.
// The controller (marketGuide.js) passes in the live numbers for this league and shopper.
// Looks like the Market itself: a wooden sign over a parchment ledger with two bookmarks.
import { escapeShopHtml, charmGemsMarkup } from './marketView.mjs';
import { marketIcon } from '../../features/marketIcons.mjs';
import { CHARM_SETS, CHILD_TIER_LIMITS } from '../../features/treasureCharmsCore.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';

const TIERS = [
    { id: 'common', label: 'Common', price: '10–18' },
    { id: 'rare', label: 'Rare', price: '35–50' },
    { id: 'legendary', label: 'Legendary', price: '80–120' }
];

export const MARKET_GUIDE_TABS = [
    { id: 'sets', label: 'Charm sets', icon: 'pouch' },
    { id: 'fair', label: 'Fair stall', icon: 'stall' }
];

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function journeyHtml() {
    const stops = [
        { art: marketIcon('bag'), title: 'Buy a treasure', text: 'It stays in the Satchel.' },
        { art: marketIcon('box'), title: 'Fill a set', text: 'Collect treasures of one rarity.' },
        { art: GOLD_COIN_HTML, title: 'Get the Gold', text: 'Every full set pays at once.' }
    ];
    return `
        <ol class="mg-road" aria-label="How it works">
            ${stops.map((stop, i) => `
                <li class="mg-road__stop">
                    <span class="mg-road__coin" aria-hidden="true"><span>${stop.art}</span><i>${i + 1}</i></span>
                    <span class="mg-road__words"><b>${stop.title}</b><span>${stop.text}</span></span>
                </li>`).join('')}
        </ol>`;
}

/** One rarity's set: coin slots that fill as treasures are collected (the shopper's own when known). */
function setCardHtml(tier, set) {
    const { need, gold } = CHARM_SETS[tier.id];
    const filled = set ? set.inSet : 0;
    const slots = Array.from({ length: need }, (_, i) => `<i class="mg-slot${i < filled ? ' is-filled' : ''}"></i>`).join('');
    const status = !set
        ? `${need} ${tier.label} treasures fill it`
        : `${set.filled ? `<b>${plural(set.filled, 'set')} filled</b> · ` : ''}${set.toNext} more to fill ${set.filled ? 'the next' : 'it'}`;
    return `
        <div class="mg-set mg-set--${tier.id}">
            <div class="mg-set__head">
                <span class="mm-charm__gems mg-gems" aria-hidden="true">${charmGemsMarkup(tier.id)}</span>
                <b>${tier.label}</b>
                <span class="mg-set__price">${tier.price} Gold each</span>
            </div>
            <div class="mg-set__slots"><span class="mg-set__row" aria-hidden="true">${slots}</span><b class="mg-set__pay">+${gold}${GOLD_COIN_HTML}<span class="sr-only"> Gold</span></b></div>
            <p class="mg-set__status">${status}</p>
        </div>`;
}

/**
 * Who shares this stall. `children`/`classCount` are the heroes the stall is sized for;
 * `leagueChildren`/`leagueClassCount` are the whole league across the school (shown when
 * they differ, so a teacher with part of a league sees both numbers).
 */
function fairBoardHtml({ league, children, classCount, leagueChildren, leagueClassCount, copies }) {
    const name = escapeShopHtml(league || 'This league');
    const copyTile = (tier) => {
        const n = copies[tier.id];
        return `
            <div class="mg-copy mg-copy--${tier.id}">
                <span class="mm-charm__gems mg-gems" aria-hidden="true">${charmGemsMarkup(tier.id)}</span>
                <b>${n || '–'}</b>
                <span>${tier.label}<br>${n === 1 ? 'copy' : 'copies'} each</span>
            </div>`;
    };
    const wider = leagueClassCount > classCount;
    return `
        <div class="mg-board">
            <div class="mg-board__league">
                <span class="mg-board__kicker">${name} stall</span>
                <div class="mg-board__stats">
                    <div class="mg-stat"><b>${children || '–'}</b><span>heroes</span></div>
                    <div class="mg-stat"><b>${classCount || '–'}</b><span>${classCount === 1 ? 'class' : 'classes'}</span></div>
                </div>
                ${wider ? `<p class="mg-board__note">The whole league has ${plural(leagueChildren, 'hero', 'heroes')} in ${plural(leagueClassCount, 'class', 'classes')}.</p>` : ''}
            </div>
            <div class="mg-board__copies">${TIERS.map(copyTile).join('')}</div>
        </div>`;
}

/**
 * @param {{ league?: string, children?: number, classCount?: number,
 *   leagueChildren?: number, leagueClassCount?: number,
 *   copies?: {common?: number|null, rare?: number|null, legendary?: number|null},
 *   shopper?: { name: string, sets: object } | null, tab?: string }} view
 */
export function renderMarketGuideHtml({
    league = '',
    children = 0,
    classCount = 0,
    leagueChildren = 0,
    leagueClassCount = 0,
    copies = {},
    shopper = null,
    tab = 'sets'
} = {}) {
    const first = shopper ? escapeShopHtml(String(shopper.name || '').trim().split(/\s+/)[0] || 'This hero') : '';
    const sets = shopper?.sets?.tiers || null;
    const limits = CHILD_TIER_LIMITS.seasonal;
    const active = MARKET_GUIDE_TABS.some((t) => t.id === tab) ? tab : 'sets';

    const tabs = MARKET_GUIDE_TABS.map((t) => `
        <button type="button" role="tab" class="mg-tab" id="mg-tab-${t.id}" data-mg-tab="${t.id}"
            aria-controls="mg-panel-${t.id}" aria-selected="${t.id === active}" tabindex="${t.id === active ? 0 : -1}">
            ${marketIcon(t.icon)}<span>${t.label}</span>
        </button>`).join('');
    const panel = (id, body) => `
        <section class="mg-panel" role="tabpanel" id="mg-panel-${id}" aria-labelledby="mg-tab-${id}"${id === active ? '' : ' hidden'}>${body}</section>`;

    const earned = shopper?.sets?.gold || 0;
    const shopperLine = shopper
        ? `<p class="mg-you"><span class="mg-you__tag">${first}</span>${earned > 0
            ? `Full sets so far: ${shopper.sets.filled}, worth ${earned} Gold.`
            : 'No full set yet. The slots below show how close it is.'}</p>`
        : '';

    const setsPanel = `
        <p class="mg-lead">Fill a <b>set</b> of one rarity and get its Gold. Then the next set begins, and the treasures stay yours.</p>
        ${shopperLine}
        <div class="mg-sets">${TIERS.map((tier) => setCardHtml(tier, sets ? sets[tier.id] : null)).join('')}</div>
        <p class="mg-small">${marketIcon('quill')}Quiz and raid prizes count too. Sets never change stars, Glory or rankings.</p>`;

    const fairPanel = `
        <p class="mg-lead">The stall is shared, so the keeper stocks it for the heroes who shop here.</p>
        ${fairBoardHtml({ league, children, classCount, leagueChildren, leagueClassCount, copies })}
        <ul class="mg-rules">
            <li><span aria-hidden="true">${marketIcon('bag')}</span><span><b>One of each treasure</b> per hero, and at most ${limits.rare} rare and ${limits.legendary} legendary from each month's stall.</span></li>
            <li><span aria-hidden="true">${marketIcon('heart')}</span><span><b>Every class gets its share</b> of each rarity, by size. In the month's last week, whatever is left is open to all.</span></li>
            <li><span aria-hidden="true">${marketIcon('hourglass')}</span><span><b>Sold out means sold out.</b> When the last copy goes, the keeper does not refill it until next month.</span></li>
        </ul>`;

    return `
        <div class="mg-sheet" role="dialog" aria-modal="true" aria-labelledby="mg-title">
            <header class="mg-sign">
                <span class="mg-sign__chain mg-sign__chain--l" aria-hidden="true"></span>
                <span class="mg-sign__chain mg-sign__chain--r" aria-hidden="true"></span>
                <div class="mg-sign__plank">
                    <span class="mg-sign__kicker">The Keeper's ledger</span>
                    <h2 id="mg-title" class="mg-sign__title">How treasures work</h2>
                </div>
                <button type="button" class="gcq-close" data-mg-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </header>
            <div class="mg-page">
                ${journeyHtml()}
                <div class="mg-tabs" role="tablist" aria-label="Treasure guide">${tabs}</div>
                <div class="mg-panels">
                    ${panel('sets', setsPanel)}
                    ${panel('fair', fairPanel)}
                </div>
                <footer class="mg-foot">
                    <button type="button" class="gcq-btn gcq-btn--gold mg-done" data-mg-close>${marketIcon('stall')}Back to the stall</button>
                </footer>
            </div>
        </div>`;
}
