// ui/core/heroWardrobeView.mjs: the Living Heroes stall of the Mystic Market as HTML: a mirror to try things on,
// and beside it this month's collection (in a festival season the festival's own collection first). Pure.
// What is sold and what it costs: functions/livingHero/boutique.mjs. Behaviour: heroWardrobeStall.js. Styles: hero_wardrobe.css (hwb-).
import { COLLECTIONS, collectionsFor, waresOf } from '../../functions/livingHero/boutique.mjs';
import { BACKS } from '../../functions/livingHero/catalogue.mjs';
import { magicHtml } from '../../functions/livingHero/magic.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { marketIcon } from '../../features/marketIcons.mjs';
import { escapeShopHtml as esc, renderMarketAisle, shopBuyBtnClass, shopBuyBtnInner, wareStage } from './marketView.mjs';

/** Who stands in the mirror until a child with a Living Hero is at the till. */
export const MODELS = { september: 'fox', october: 'cat', november: 'robot', december: 'owl', january: 'princess', february: 'dog', march: 'panda', april: 'explorer', may: 'prince', june: 'robot', halloween: 'owl', christmas: 'cat', newyear: 'dog', carnival: 'panda', easter: 'fox', mayday: 'princess', endofyear: 'robot' };
const KIND = { outfit: 'Clothes', hat: 'Hat', face: 'For the face', back: 'For the back', prop: 'To hold', magic: 'Magic' };
export const kindOfWare = (w) => (w.slot === 'back' && (BACKS[w.value]?.flaps || /wings/i.test(w.name)) ? 'Wings' : KIND[w.slot]);

/** A thing on its own. sheets = { hat: { url, names } } out of the heroes' picture book; magic is drawn on a small night sky. */
export function warePicture(w, sheets = {}) {
    if (w.slot === 'magic') return `<span class="hwb-pic hwb-pic--magic">${magicHtml(w.value)}</span>`;
    const s = sheets[w.slot === 'outfit' ? 'body' : w.slot]; const i = s ? s.names.indexOf(w.value) : -1; if (i < 0) return `<span class="hwb-pic">${marketIcon('hanger')}</span>`;
    return `<span class="hwb-pic" style="background-image:url('${s.url}');background-size:${s.names.length * 100}% 100%;background-position:${((i / Math.max(1, s.names.length - 1)) * 100).toFixed(3)}% 0"></span>`;
}

function wareCard(w, sheets) {
    const art = `<span class="hwb-art" aria-hidden="true">${warePicture(w, sheets)}</span>`;
    return `<article class="shop-item-card mm-ware mm-ware--wardrobe" data-kind="wardrobe" data-item-id="${esc(w.id)}" data-name="${esc(w.name)}" data-price="${w.price}" data-state="waiting">
        ${wareStage({ id: w.id, price: w.price, art, stock: `<span class="hwb-kind">${kindOfWare(w)}</span>` })}
        <button type="button" class="hwb-try" data-hwb-try="${esc(w.id)}" aria-pressed="false" aria-label="Try on: ${esc(w.name)}"><span class="hwb-try__word">${marketIcon('hanger')}<span>Try on</span></span></button>
        <div class="shop-item-body mm-ware__body"><h3 class="font-title mm-ware__name">${esc(w.name)}</h3>
            <div class="shop-item-footer mm-ware__footer"><button type="button" class="${shopBuyBtnClass(false, 'waiting')}" data-id="${esc(w.id)}" data-type="wardrobe" data-price="${w.price}" disabled title="Choose a student from the Shopper menu above">${shopBuyBtnInner('waiting', 'Pick a shopper')}</button></div>
        </div></article>`;
}

/** The words of the set button. q: quoteFor('set:…'); gold: null when nobody is at the till. */
export function setButton(q, gold) {
    if (!q.wares.length) return { html: `${marketIcon('check')}<span>The whole set is yours</span>`, off: true, state: 'owned' };
    const all = q.wares.length === waresOf(q.collection).length; const words = all ? 'Whole set' : `The other ${q.wares.length === 1 ? 'one' : q.wares.length}`; const was = q.price < q.base ? `<s>${q.base}</s>` : '';
    const price = `<span class="hwb-set__price">${was}<b>${q.price}</b>${GOLD_COIN_HTML}</span>`;
    if (gold === null) return { html: `<span>${words}</span>${price}`, off: true, state: 'waiting' };
    if (gold < q.price) return { html: `<span>${words}</span>${price}<small>Need ${q.price - gold} more</small>`, off: true, state: 'short' };
    return { html: `${marketIcon('bag')}<span>${words}</span>${price}`, off: false, state: 'cta' };
}

function rack(id, sheets, when) {
    const c = COLLECTIONS[id]; const wares = waresOf(id);
    return `<section class="hwb-rack${c.festival ? ' hwb-rack--festival' : ''}" data-hwb-rack="${id}">
        <header class="hwb-rack__head"><div class="hwb-rack__words"><p class="hwb-rack__when">${esc(when)}</p><h4 class="hwb-rack__name">${esc(c.name)}</h4><p class="hwb-rack__line">${esc(c.line)}</p></div>
            <div class="hwb-rack__do"><button type="button" class="hwb-pill" data-hwb-all="${id}" aria-pressed="false">${marketIcon('hanger')}<span>Try it all on</span></button><button type="button" class="hwb-set" data-hwb-set="${id}" data-state="waiting" disabled></button></div></header>
        <div class="hwb-rail" data-count="${wares.length}">${wares.map((w) => wareCard(w, sheets)).join('')}</div></section>`;
}

/** o = { month: 1 to 12, monthLabel, festival: '' or its id, festivalName, sheets }. Empty in the summer. */
export function wardrobeAisle({ month, monthLabel = '', festival = '', festivalName = '', sheets = {} }) {
    const ids = collectionsFor(month, festival); if (!ids.length) return '';
    return renderMarketAisle({
        id: 'wardrobe', label: 'Living Heroes', icon: 'hanger', tone: 'rose', title: 'Living Heroes', month: monthLabel, desc: 'Clothes and accessories for your hero. Buy them once and keep them for good.',
        body: `<div class="hwb"><aside class="hwb-room" aria-label="The mirror"><div class="hwb-mirror"><div class="hwb-mirror__glass"></div><span class="hwb-mirror__star" aria-hidden="true"></span></div><p class="hwb-room__line" aria-live="polite"></p><div class="hwb-room__do"></div></aside>
            <div class="hwb-racks">${ids.map((id) => rack(id, sheets, COLLECTIONS[id].festival ? `Festival collection${festivalName ? ` · ${festivalName}` : ''}` : `Only in ${monthLabel || 'this month'}`)).join('')}</div></div>`
    });
}
