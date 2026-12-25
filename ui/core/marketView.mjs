// ui/core/marketView.mjs — pure markup for the Mystic Market storefront shelves.
// Shared by ui/core/shop.js and the guidebook capture (no Firebase / state imports).
import { shopItemStock } from '../../utils/shopRestock.js';
import { buildFamiliarEggSvg, describeFamiliar, getFamiliarPresets } from '../../features/familiarForge.mjs';
import { CHARM_SET_SIZE, charmFor, charmText, treasureTierLabel } from '../../features/treasureCharmsCore.mjs';
import { legendaryArtSvg } from '../../features/legendaryArt.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { closedStallSvg, emptyShelfSvg, marketBoardSvg, marketRoomHtml } from '../../features/marketScene.mjs';
import { marketIcon, nestArt, satchelArt, soldSealArt } from '../../features/marketIcons.mjs';
import { monthSprigSvg } from '../../features/questArt/mapTitle.mjs';

/**
 * Hangs the drawn parts of the storefront: the carved board, this month's sprig, the wall behind
 * the counter and the pictures for quiet moments. Redraws only when the month changes.
 */
export function dressMarketFront({ date = new Date(), monthLabel = '', collection } = {}) {
    const sign = document.querySelector('#shop-tab .mm-facade');
    const scene = document.getElementById('shop-scene');
    if (!sign || !scene) return;
    // The template only marks where an icon goes (data-mk), so the drawings stay out of the first paint.
    document.querySelectorAll('#shop-tab [data-mk]').forEach((spot) => { spot.outerHTML = marketIcon(spot.dataset.mk); });
    const month = String(date.getMonth());
    if (scene.dataset.month !== month) {
        scene.dataset.month = month;
        scene.innerHTML = marketRoomHtml({ date });
        if (!sign.querySelector('.qh__board')) sign.insertAdjacentHTML('afterbegin', marketBoardSvg());
        document.getElementById('shop-satchel-art').innerHTML = satchelArt();
        document.getElementById('shop-sign-emblem').innerHTML = monthSprigSvg(date);
        document.getElementById('shop-empty-icon').innerHTML = emptyShelfSvg();
    }
    // No collection given (the wares are still loading): leave what the board already says.
    if (collection === undefined && document.getElementById('shop-sign-collection')?.textContent) return;
    const name = monthLabel || date.toLocaleString('en-US', { month: 'long' });
    const write = (id, text) => { const el = document.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
    write('shop-sign-label', collection ? name : 'This month');
    write('shop-sign-collection', collection || name);
}

export { closedStallSvg, marketIcon };

const YOUNG_LEAGUES = ['Pre-Junior', 'Junior A', 'Junior B'];

const TIER_GEMS = { common: 1, rare: 2, legendary: 3 };

/** Rarity as one to three small gems: easier to read across a room than a word. */
export function charmGemsMarkup(tier) {
    const lit = TIER_GEMS[tier] || 1;
    return [1, 2, 3].map((n) => `<i class="mm-charm__gem${n <= lit ? ' is-lit' : ''}"></i>`).join('');
}

/**
 * The privilege a stall treasure carries: a little hanging charm tag under its blurb.
 * The seal's rim and the gems show the rarity; the words say what it lets the hero do.
 */
export function shopCharmMarkup(item) {
    const charm = charmFor(item);
    const words = charmText(charm, { young: YOUNG_LEAGUES.includes(String(item?.league || '')) });
    const tierLabel = treasureTierLabel(charm.tier);
    const setSize = CHARM_SET_SIZE[charm.tier];
    return `
                <div class="mm-charm mm-charm--${charm.tier}" title="${escapeShopHtml(`${charm.title}: ${words} Collect ${setSize} ${tierLabel.toLowerCase()} treasures to wake one ${tierLabel.toLowerCase()} charm, then use it from the Satchel; the treasure stays.`)}">
                    <span class="mm-charm__seal" aria-hidden="true"><span class="mm-charm__icon">${escapeShopHtml(charm.icon)}</span></span>
                    <span class="mm-charm__body">
                        <b class="mm-charm__title">${escapeShopHtml(charm.title)}</b>
                        <span class="mm-charm__text">${escapeShopHtml(words)}</span>
                        <span class="mm-charm__kicker"><span class="mm-charm__gems" role="img" aria-label="${tierLabel}">${charmGemsMarkup(charm.tier)}</span><span class="mm-charm__set">Set of ${setSize}</span></span>
                    </span>
                </div>`;
}

/** The class's egg, drawn by the Familiar Forge in its signature colours. */
function familiarEggArt(typeId) {
    const preset = getFamiliarPresets(typeId)[0];
    if (!preset) return '🥚';
    return buildFamiliarEggSvg(describeFamiliar(typeId, { v: 1, preset: preset.id, seed: 7 }), { progress: 0 }).replace('class="fc ', 'class="fc fc--chip ');
}

export function escapeShopHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * A treasure's picture filling its whole niche. The picture is square and the niche is wide, so
 * the picture's own outermost pixels are stretched out to the sides (--pic, market_wares.css):
 * each row goes on in exactly its own colour, whatever background the picture came with.
 */
export function wareSceneMarkup(src) {
    // Percent-encoded, so nothing in an address can end the url() or the style attribute.
    const pic = String(src).replace(/["'()\\\s<>]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
    return `<span class="mm-ware__scene" style="--pic:url('${escapeShopHtml(pic)}')"><img src="${escapeShopHtml(src)}" alt="" loading="lazy" decoding="async" class="mm-ware__img"></span>`;
}

/** The price label on the shelf's edge, big enough for the back of the class. */
export function shopPriceMarkupPlain(basePrice) {
    return `
        <span class="mm-tag__price"><span class="shop-price-value">${basePrice}</span><span class="shop-price-coin" aria-hidden="true">${GOLD_COIN_HTML}</span></span>
        <span class="sr-only">gold</span>`;
}

export function shopPriceMarkupDiscount(basePrice, finalPrice) {
    return `
        <span class="mm-tag__was shop-price-was"><span class="sr-only">was </span>${basePrice}</span>
        <span class="mm-tag__price mm-tag__price--sale"><span class="shop-price-now">${finalPrice}</span><span class="shop-price-coin" aria-hidden="true">${GOLD_COIN_HTML}</span></span>
        <span class="sr-only">gold, your price</span>`;
}

export function shopBuyBtnClass(isFamiliar, variant) {
    const base = 'shop-buy-btn shop-buy-btn--premium';
    const fam = isFamiliar ? ' shop-buy-btn--familiar' : '';
    return `${base}${fam} shop-buy-btn--${variant}`;
}

export const BUY_BTN_ICONS = {
    waiting: 'pick',
    cta: 'bag',
    muted: 'jar',
    success: 'check',
    danger: 'hourglass'
};

export function shopBuyBtnInner(variant, label) {
    // A label about Gold ends with the coin, so it reads at a glance.
    const coin = variant === 'cta' || variant === 'muted' ? GOLD_COIN_HTML : '';
    return `${marketIcon(BUY_BTN_ICONS[variant] || 'tag')}<span>${escapeShopHtml(label)}</span>${coin}`;
}

export function shopCopiesLabel(item) {
    const stock = shopItemStock(item);
    if (stock <= 1) return 'Only 1';
    return `${stock} left`;
}

/** The lit niche with the ware in it, then the shelf's edge with its price and copies left. */
function wareStage({ id, price, art, stock = '' }) {
    return `
            <div class="shop-item-stage mm-ware__display">
                <span class="mm-ware__sale" aria-hidden="true"></span>
                <div class="mm-ware__item">${art}</div>
                <span class="mm-ware__stamp" aria-hidden="true">${soldSealArt()}</span>
            </div>
            <div class="mm-ware__ledge">
                <div class="shop-price-display mm-tag" data-item-id="${escapeShopHtml(id)}" data-base-price="${Number(price) || 0}">
                    ${shopPriceMarkupPlain(price)}
                </div>
                ${stock}
            </div>`;
}

/**
 * One ware on a shelf: lit niche, shelf edge with the price, then a paper label with name, blurb and till button.
 * kind: 'legendary' | 'seasonal' | 'festival'
 */
export function renderShopItemCard(item, kind = 'seasonal') {
    const isLegendary = kind === 'legendary';
    const stock = isLegendary ? 0 : shopItemStock(item);
    const copies = isLegendary
        ? ''
        : `<span class="shop-item-stock mm-sticker${stock <= 1 ? ' mm-sticker--last' : ''}" data-item-id="${escapeShopHtml(item.id)}">${shopCopiesLabel(item)}</span>`;

    const imageHtml = item.image
        ? wareSceneMarkup(item.image)
        : `<span class="mm-ware__emoji" aria-hidden="true">${item.icon || '📦'}</span>`;

    return `
        <article class="shop-item-card mm-ware mm-ware--${kind}" data-kind="${kind}" data-item-id="${escapeShopHtml(item.id)}"
            data-name="${escapeShopHtml(item.name)}" data-price="${Number(item.price) || 0}" data-state="waiting">
            ${wareStage({ id: item.id, price: item.price, art: imageHtml, stock: copies })}
            <div class="shop-item-body mm-ware__body">
                <h3 class="font-title mm-ware__name">${escapeShopHtml(item.name)}</h3>
                <p class="mm-ware__desc">${escapeShopHtml(item.description)}</p>
                ${isLegendary ? '' : shopCharmMarkup(item)}
                <div class="shop-item-footer mm-ware__footer">
                    <button type="button" class="${shopBuyBtnClass(false, 'waiting')}"
                            data-id="${escapeShopHtml(item.id)}" data-type="${isLegendary ? 'legendary' : 'seasonal'}" disabled
                            title="Choose a student from the Shopper menu above">
                        ${shopBuyBtnInner('waiting', 'Pick a shopper')}
                    </button>
                </div>
            </div>
        </article>
    `;
}

/**
 * One Legendary relic on the shelf: its forms sit as little chips under the name, and the
 * chosen form fills the display niche, the price tag, the blurb and the till button.
 * family: { id, name, tagline }; variants: cheapest first; activeId: the chosen form.
 */
export function renderLegendaryRelicCard(family, variants, activeId = '') {
    const active = variants.find((v) => v.id === activeId) || variants[0];
    if (!active) return '';
    const art = legendaryArtSvg(active.id) || `<span class="mm-ware__emoji" aria-hidden="true">${active.icon || '📦'}</span>`;
    const forms = variants.length > 1 ? `
                <div class="mm-relic-forms" style="--forms:${variants.length}" role="radiogroup" aria-label="${escapeShopHtml(family.name)}: choose a form">
                    ${variants.map((v) => `
                    <button type="button" class="mm-relic-form${v.id === active.id ? ' is-active' : ''}" role="radio" aria-checked="${v.id === active.id}"
                        data-relic-form="${escapeShopHtml(v.id)}" title="${escapeShopHtml(`${v.name}: ${v.description}`)}">
                        <span class="mm-relic-form__art" aria-hidden="true">${legendaryArtSvg(v.id, { className: 'lg-art lg-art--chip' }) || escapeShopHtml(v.icon || '')}</span>
                        <span class="mm-relic-form__label">${escapeShopHtml(v.form || v.name)}</span>
                        <span class="mm-relic-form__price">${Number(v.price) || 0}${GOLD_COIN_HTML}</span>
                    </button>`).join('')}
                </div>` : '';
    return `
        <article class="shop-item-card mm-ware mm-ware--legendary mm-relic mm-relic--${escapeShopHtml(family.id)}" data-kind="legendary" data-family="${escapeShopHtml(family.id)}"
            data-item-id="${escapeShopHtml(active.id)}" data-name="${escapeShopHtml(active.name)}" data-price="${Number(active.price) || 0}" data-state="waiting"
            data-sort-name="${escapeShopHtml(family.name)}" data-sort-price="${Math.min(...variants.map((v) => Number(v.price) || 0))}">
            ${wareStage({ id: active.id, price: active.price, art: `<span class="mm-relic__art">${art}</span>` })}
            <div class="shop-item-body mm-ware__body">
                <p class="mm-relic__family">${escapeShopHtml(family.name)}</p>
                <h3 class="font-title mm-ware__name">${escapeShopHtml(active.name)}</h3>
                <p class="mm-ware__desc mm-relic__desc" title="${escapeShopHtml(active.description)}">${escapeShopHtml(active.blurb || active.description)}</p>
                ${forms}
                <div class="shop-item-footer mm-ware__footer">
                    <button type="button" class="${shopBuyBtnClass(false, 'waiting')}"
                            data-id="${escapeShopHtml(active.id)}" data-type="legendary" disabled
                            title="Choose a student from the Shopper menu above">
                        ${shopBuyBtnInner('waiting', 'Pick a shopper')}
                    </button>
                </div>
            </div>
        </article>`;
}

export function renderFamiliarEggCard(fType) {
    const forms = fType.levelNames.map(n => `<span>${escapeShopHtml(n)}</span>`).join(' <i class="mm-ware__step" aria-hidden="true"></i> ');
    return `
        <article class="shop-item-card shop-item-card--familiar mm-ware mm-ware--familiar" data-kind="familiar" data-item-id="${escapeShopHtml(fType.id)}"
            data-name="${escapeShopHtml(fType.name)}" data-price="${Number(fType.price) || 0}" data-state="waiting"
            style="--egg-color:${fType.eggColor};--egg-accent:${fType.eggAccent};">
            ${wareStage({ id: fType.id, price: fType.price, art: `
                    <span class="mm-ware__nest" aria-hidden="true">${nestArt()}</span>
                    <span class="mm-ware__emoji mm-ware__egg familiar-egg-wobble" aria-hidden="true">${familiarEggArt(fType.id)}</span>` })}
            <div class="shop-item-body mm-ware__body">
                <h3 class="font-title mm-ware__name">${escapeShopHtml(fType.name)}</h3>
                <p class="mm-ware__desc">${escapeShopHtml(fType.desc)}</p>
                <p class="mm-ware__flavor">${escapeShopHtml(fType.flavorHint)}</p>
                <p class="mm-ware__forms">${forms}</p>
                <div class="shop-item-footer mm-ware__footer">
                    <button type="button" class="${shopBuyBtnClass(true, 'waiting')}"
                            data-id="${escapeShopHtml(fType.id)}" data-type="familiar" data-price="${Number(fType.price) || 0}" disabled
                            title="Choose a student from the Shopper menu above">
                        ${shopBuyBtnInner('waiting', 'Pick a shopper')}
                    </button>
                </div>
            </div>
        </article>`;
}

/** A paper note on a shelf with nothing to sell yet. `busy` turns its star while the Keeper unpacks. */
export function marketNote({ icon, title, text, button = '', busy = false }) {
    return `
                <div class="mm-note${busy ? ' is-busy' : ''}">
                    <span class="mm-note__icon" aria-hidden="true">${marketIcon(icon)}</span>
                    <div class="mm-note__words"><p class="mm-note__title">${title}</p><p class="mm-note__text">${text}</p></div>
                    ${button}
                </div>`;
}

export function renderShelf(cardsHtml) {
    return `<div class="mm-shelf-grid">${cardsHtml}</div>`;
}

/**
 * One department: its carved plank, then the shelf (or a callout).
 * The plank reads in one glance: name first, the month beside it, one short line under it.
 */
export function renderMarketAisle({ id, label, icon, tone, title, month = '', desc, badge = '', action = '', before = '', body }) {
    return `
        <section class="mm-aisle mm-aisle--${tone}" data-aisle="${id}" data-label="${escapeShopHtml(label)}" data-icon="${icon}" id="shop-aisle-${id}">
            ${before}
            <header class="mm-aisle__sign">
                <span class="mm-aisle__sign-icon" aria-hidden="true">${marketIcon(icon)}</span>
                <div class="mm-aisle__words">
                    <h3 class="mm-aisle__title">${title}${month ? ` <span class="mm-aisle__month">${escapeShopHtml(month)}</span>` : ''}</h3>
                    <p class="mm-aisle__desc">${desc}</p>
                </div>
                ${badge ? `<span class="mm-aisle__badge">${badge}</span>` : ''}${action}
            </header>
            ${body}
            <p class="mm-aisle__none">Nothing here fits this purse yet. Every star brings it closer!</p>
        </section>`;
}
