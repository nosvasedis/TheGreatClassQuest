// /ui/core/shop.js
import '../../styles/quest_header.css';
import '../../styles/mystic_market.css';
import '../../styles/market_wares.css';
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import { canUseFeature } from '../../utils/subscription.js';
import { FAMILIAR_TYPES } from '../../features/familiars.js';
import { FAMILIAR_STAGE_BOND } from '../../features/familiarProgression.mjs';
import { getSeasonalShopPriceMeta, getLocalIsoDateString } from '../../utils.js';
import { isGameplaySeasonLiveFromAppState } from '../../utils/schoolYear.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { getYearScopedHeroOfDayWinsFromAppState } from '../../utils/yearLegend.js';
import {
    isVisibleSeasonalShopItem,
    isVisibleFestivalShopItem,
    isCurrentStallItem,
    shopInventoryNeedsEnsure
} from '../../utils/shopRestock.js';
import { shopMonthKey, getMonthlyShopTheme, getActiveFestival } from '../../utils/shopCalendar.js';
import { showToast } from '../effects.js';
import {
    keeperWelcomeLine,
    keeperFestivalWelcomeLine,
    keeperGreetingLine,
    keeperWareLine,
    keeperPurchaseLine,
    keeperFailLine,
    sortWareEntries,
    salePercent,
    goldNeeded
} from '../../features/marketKeeperCore.mjs';
import {
  shopPriceMarkupPlain,
  shopPriceMarkupDiscount,
  shopBuyBtnClass,
  shopBuyBtnInner,
  renderShopItemCard,
  renderLegendaryRelicCard,
  renderFamiliarEggCard,
  renderShelf,
  renderMarketAisle,
  dressMarketFront,
  closedStallSvg,
  marketIcon,
  marketNote
} from './marketView.mjs';
import { renderFestivalStall } from './festivalStall.mjs';
import '../../styles/festival_stall.css';
import '../../styles/market_charms.css';
import '../../styles/legendary_relics.css';
import './relicAurora.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { initMarketKeeperFloat, keeperFloatSay } from './marketKeeperFloat.js';
import { closeMarketCurtains, openMarketCurtains, shopStageIsLive } from './marketCurtains.js';
import { bindShopperLedger, populateShopStudentPicker } from './marketShopperLedger.js';
import { GOLD_COIN_HTML, goldAmountHtml } from '../../utils/goldCoin.js';

export { populateShopStudentPicker };

// --- SHOP UI HELPERS ---

function setShopBuyBtn(btn, variant, label, { disabled = true, title = '' } = {}) {
    btn.disabled = disabled;
    btn.className = shopBuyBtnClass(btn.dataset.type === 'familiar', variant);
    btn.innerHTML = shopBuyBtnInner(variant, label);
    btn.title = title;
}

// --- MARKET KEEPER (shopkeeper speech bubble) ---

let keeperContextLine = '';
let keeperRevertTimer = null;
let keeperHold = { until: 0, shopper: '' }; // his thanks or his "sorry" is still being read

function keeperSay(text, { mood = '', sticky = false, revert = false, aside = false } = {}) {
    const lineEl = document.getElementById('shop-keeper-line');
    const keeper = document.getElementById('shop-keeper');
    if (!lineEl || !keeper || !text) return;
    if (sticky) keeperContextLine = text;
    const shopper = document.getElementById('shop-student-select')?.value || '';
    const reacting = mood === 'celebrate' || mood === 'sad';
    // The shelves refresh right after a sale and greet again: let the thanks be read first.
    if (sticky && !revert && shopper === keeperHold.shopper && performance.now() < keeperHold.until) return;
    keeperHold = { until: reacting ? performance.now() + 5900 : 0, shopper };
    if (lineEl.textContent !== text) {
        lineEl.textContent = text;
        keeper.classList.remove('is-speaking');
        void keeper.offsetWidth;
        keeper.classList.add('is-speaking');
    }
    keeper.dataset.mood = mood;
    // An `aside` (a word about the ware under the pointer) stays at the counter: down among the
    // shelves his bubble would cover the very wares it talks about.
    if (!aside) keeperFloatSay(text, { mood, revert });
    clearTimeout(keeperRevertTimer);
    if (!sticky) {
        keeperRevertTimer = setTimeout(() => {
            if (keeperContextLine) keeperSay(keeperContextLine, { sticky: true, revert: true });
        }, reacting ? 6000 : 4200);
    }
}

// --- AISLES (departments), SORT, AFFORD FILTER ---

let shopActiveAisle = 'all';
let shopSortMode = 'price-asc';
let shopAffordOnly = false;

function readShopSortPreference() {
    try {
        const saved = localStorage.getItem('gcq-shop-sort');
        if (saved === 'price-asc' || saved === 'price-desc' || saved === 'name') shopSortMode = saved;
    } catch (_) { /* storage unavailable */ }
}

function applyShopSort() {
    document.querySelectorAll('#shop-items-container .mm-shelf-grid').forEach(grid => {
        const cards = [...grid.querySelectorAll(':scope > .mm-ware')];
        if (cards.length < 2) return;
        const entries = cards.map(card => ({
            card,
            // A relic keeps its place on the shelf whichever form is chosen.
            name: card.dataset.sortName || card.dataset.name || '',
            price: Number(card.dataset.sortPrice || card.dataset.finalPrice || card.dataset.price) || 0
        }));
        const sorted = sortWareEntries(entries, shopSortMode);
        // Move cards only when the order really changed: re-appending every card restarted
        // their animations and the whole shelf flashed.
        if (sorted.every((entry, i) => entry.card === cards[i])) return;
        sorted.forEach(entry => grid.appendChild(entry.card));
    });
}

function renderShopAisleChips() {
    const nav = document.getElementById('shop-aisles');
    const chips = document.getElementById('shop-aisle-chips');
    const container = document.getElementById('shop-items-container');
    if (!nav || !chips || !container) return;
    const aisles = [...container.querySelectorAll('.mm-aisle')];
    if (!aisles.length) {
        nav.classList.add('hidden');
        return;
    }
    nav.classList.remove('hidden');
    if (shopActiveAisle !== 'all' && !aisles.some(a => a.dataset.aisle === shopActiveAisle)) {
        shopActiveAisle = 'all';
    }
    const total = container.querySelectorAll('.mm-ware').length;
    const chip = (id, icon, label, count) => `
        <button type="button" class="mm-aisle-chip mm-aisle-chip--${id}${shopActiveAisle === id ? ' is-active' : ''}"
            data-aisle="${id}" aria-pressed="${shopActiveAisle === id ? 'true' : 'false'}">
            ${marketIcon(icon)}<span>${label}</span>${count ? `<span class="mm-aisle-chip__count">${count}</span>` : ''}
        </button>`;
    chips.innerHTML = chip('all', 'stall', 'All wares', total) + aisles.map(a =>
        chip(a.dataset.aisle, a.dataset.icon || 'box', a.dataset.label || a.dataset.aisle, a.querySelectorAll('.mm-ware').length)
    ).join('');
    const sortSel = document.getElementById('shop-sort-select');
    if (sortSel) sortSel.value = shopSortMode;
}

function applyShopAisleFilters() {
    const container = document.getElementById('shop-items-container');
    if (!container) return;
    container.querySelectorAll('.mm-aisle').forEach(aisle => {
        const inAisle = shopActiveAisle === 'all' || aisle.dataset.aisle === shopActiveAisle;
        aisle.classList.toggle('is-filtered-out', !inAisle);
        const wares = aisle.querySelectorAll('.mm-ware');
        const reachable = aisle.querySelectorAll('.mm-ware[data-state="affordable"]');
        aisle.classList.toggle('is-out-of-reach', shopAffordOnly && wares.length > 0 && reachable.length === 0);
    });
    container.classList.toggle('is-afford-only', shopAffordOnly);
    document.querySelectorAll('#shop-aisle-chips .mm-aisle-chip').forEach(btn => {
        const active = btn.dataset.aisle === shopActiveAisle;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const affordBtn = document.getElementById('shop-afford-toggle');
    if (affordBtn) {
        affordBtn.classList.toggle('is-active', shopAffordOnly);
        affordBtn.setAttribute('aria-pressed', shopAffordOnly ? 'true' : 'false');
    }
}

function syncShopAffordToggle(hasShopper) {
    const btn = document.getElementById('shop-afford-toggle');
    const countEl = document.getElementById('shop-afford-count');
    if (!btn) return;
    if (!hasShopper) {
        shopAffordOnly = false;
        btn.disabled = true;
        btn.title = 'Choose a shopper first';
        if (countEl) countEl.textContent = '';
        return;
    }
    const count = document.querySelectorAll('#shop-items-container .mm-ware[data-state="affordable"]').length;
    btn.disabled = false;
    btn.title = 'Show only what this shopper can buy now';
    if (countEl) countEl.textContent = String(count);
}

const SHOP_CURTAIN_SLEEPING = {
    title: 'The Market Sleeps',
    message: 'Pick a class at the top of the page and the stall opens.'
};

const SHOP_CURTAIN_OPENING = {
    title: 'Opening the shutters…',
    message: 'The Keeper is setting out the wares.'
};

const SHOP_CURTAIN_SEALED = {
    summer: true,
    title: 'Closed for the summer',
    message: 'The Keeper is by the sea. See you all in September!'
};

export function isShopSeasonLive() {
    return isGameplaySeasonLiveFromAppState(state);
}

function setShopCurtainCopy({ summer = false, title, message }) {
    const curtain = document.getElementById('shop-curtain');
    const iconEl = document.getElementById('shop-curtain-icon');
    const titleEl = document.getElementById('shop-curtain-title');
    const messageEl = document.getElementById('shop-curtain-message');
    const look = summer ? 'summer' : 'night';
    if (iconEl && iconEl.dataset.look !== look) {
        iconEl.dataset.look = look;
        iconEl.innerHTML = closedStallSvg({ summer });
        curtain?.classList.toggle('mm-quiet--summer', summer);
        curtain?.classList.toggle('mm-quiet--night', !summer);
    }
    if (titleEl) titleEl.textContent = title;
    if (messageEl) messageEl.textContent = message;
}

function applyShopSeasonLock(isLive) {
    document.getElementById('shop-tab')?.classList.toggle('is-season-sealed', !isLive);
    document.getElementById('shop-window')?.classList.toggle('is-season-sealed', !isLive);
}

function setShopOpenSign(open) {
    const sign = document.getElementById('shop-open-sign');
    if (!sign) return;
    sign.classList.toggle('is-closed', !open);
    sign.innerHTML = open
        ? `${marketIcon('doorOpen')} Open for trade`
        : `${marketIcon('doorShut')} Closed`;
}

function showShopCurtain(copy) {
    dressMarketFront({ monthLabel: getMonthlyShopTheme().label, collection: '' });
    setShopCurtainCopy(copy);
    setShopOpenSign(false);
    document.getElementById('shop-curtain')?.classList.remove('hidden');
    const items = document.getElementById('shop-items-container');
    if (items) {
        items.innerHTML = '';
        items.classList.add('hidden');
    }
    document.getElementById('shop-aisles')?.classList.add('hidden');
    document.getElementById('shop-empty-state')?.classList.add('hidden');
    keeperSay(copy === SHOP_CURTAIN_SEALED
        ? 'The market is resting for the summer. See you in September!'
        : 'The shop opens when a class walks in. Pick one at the top!', { sticky: true });
}

let shopStudentDropdownListenersBound = false;
let shopRestockBusy = false;

export function setShopRestockBusy(busy) {
    shopRestockBusy = Boolean(busy);
    syncShopRestockButton();
    // The Market Manager shows the same restock in progress without loading the Market.
    document.dispatchEvent(new CustomEvent('gcq:shop-restock', { detail: { busy: shopRestockBusy } }));
}

function syncShopRestockButton() {
    const restockBtn = document.getElementById('generate-shop-btn');
    if (!restockBtn) return;
    restockBtn.disabled = shopRestockBusy;
    restockBtn.setAttribute('aria-busy', shopRestockBusy ? 'true' : 'false');
    restockBtn.classList.toggle('is-restocking', shopRestockBusy);
    const label = shopRestockBusy ? 'Restocking…' : 'Restock the shelves';
    restockBtn.setAttribute('aria-label', label);
    restockBtn.dataset.gtip = label;
    restockBtn.innerHTML = shopRestockBusy
        ? marketIcon('refresh', { cls: 'is-turning' })
        : marketIcon('refresh');
}

function ensureShopStudentDropdownListeners() {
    if (shopStudentDropdownListenersBound) return;
    shopStudentDropdownListenersBound = true;
    bindShopperLedger();
    bindShopStorefrontListeners();
}

/** The forms of a relic this school can use: the Mirror of Many Faces needs Living Heroes (Elite). */
const relicForms = (m, familyId) => m.legendaryFamilyVariants(familyId).filter((v) => !v.elite || canUseFeature('eliteAI'));
/** The form each Legendary relic shows (kept across shelf redraws while the Market is open). */
const relicFormChoice = {};
/** The card that just replaced the one under the pointer: no hover line for it (that was a second bubble). */
let keeperHoverSkip = null;

/** Swap a relic card to another of its forms, then re-check prices and limits for the shopper. */
function chooseRelicForm(card, variantId) {
    if (!card || !variantId || card.dataset.itemId === variantId) return;
    import('../../features/powerUps.js').then((m) => {
        const familyId = card.dataset.family;
        const family = m.LEGENDARY_FAMILIES.find((f) => f.id === familyId);
        if (!family) return;
        relicFormChoice[familyId] = variantId;
        const holder = document.createElement('div');
        holder.innerHTML = renderLegendaryRelicCard(family, relicForms(m, familyId), variantId).trim();
        const next = holder.firstElementChild;
        if (!next) return;
        next.classList.add('is-form-swap');
        card.replaceWith(next);
        keeperHoverSkip = next;
        next.querySelector(`[data-relic-form="${CSS.escape(variantId)}"]`)?.focus({ preventScroll: true });
        const chosen = m.LEGENDARY_ARTIFACTS.find((a) => a.id === variantId);
        updateShopStudentDisplay(document.getElementById('shop-student-select')?.value || '', { quiet: true, only: next })
            .catch((err) => console.warn('Shop: updateShopStudentDisplay failed', err))
            .finally(() => { if (chosen) keeperSay(`Ah, the ${chosen.name}. ${chosen.description}`, { aside: true }); });
    }).catch((err) => console.warn('Relic form swap failed:', err));
}

/** Choosing an aisle from far down the shelves starts you at the top of it, under the aisle bar. */
function bringShelvesIntoView() {
    const nav = document.getElementById('shop-aisles');
    const catalog = document.getElementById('shop-catalog');
    const scroller = nav?.closest('main') || document.scrollingElement;
    if (!nav || !catalog || !scroller) return;
    const past = nav.getBoundingClientRect().bottom - catalog.getBoundingClientRect().top;
    if (past > 1) scroller.scrollTo({ top: Math.max(0, scroller.scrollTop - past), behavior: 'auto' });
}

function bindShopStorefrontListeners() {
    readShopSortPreference();
    initMarketKeeperFloat();

    document.getElementById('shop-aisle-chips')?.addEventListener('click', (e) => {
        const chip = e.target.closest('.mm-aisle-chip');
        if (!chip) return;
        shopActiveAisle = chip.dataset.aisle || 'all';
        applyShopAisleFilters();
        bringShelvesIntoView();
        if (shopActiveAisle !== 'all') {
            const label = chip.querySelector('span')?.textContent || 'that aisle';
            keeperSay(`Right this way, to the ${label}!`);
        }
    });

    document.getElementById('shop-sort-select')?.addEventListener('change', (e) => {
        shopSortMode = e.target.value || 'price-asc';
        try { localStorage.setItem('gcq-shop-sort', shopSortMode); } catch (_) { /* storage unavailable */ }
        applyShopSort();
    });

    document.getElementById('shop-afford-toggle')?.addEventListener('click', (e) => {
        if (e.currentTarget.disabled) return;
        shopAffordOnly = !shopAffordOnly;
        applyShopAisleFilters();
        if (shopAffordOnly) keeperSay('Only what your purse can carry. Sensible!');
    });

    const container = document.getElementById('shop-items-container');
    container?.addEventListener('click', (e) => {
        const formBtn = e.target.closest('[data-relic-form]');
        if (formBtn) {
            chooseRelicForm(formBtn.closest('.mm-relic'), formBtn.dataset.relicForm);
            return;
        }
        const guideBtn = e.target.closest('[data-market-guide]');
        if (!guideBtn) return;
        import('./marketGuide.js')
            .then((m) => m.openMarketGuide({ studentId: document.getElementById('shop-student-select')?.value || '', opener: guideBtn }))
            .catch((error) => console.warn('Market guide failed to open:', error));
    });
    let hoverTimer = null;
    let hoveredCard = null;
    container?.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'touch') return;
        const card = e.target.closest('.mm-ware');
        if (!card || card === hoveredCard) return;
        hoveredCard = card;
        if (card === keeperHoverSkip) return;
        keeperHoverSkip = null;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
            const gold = Number(document.getElementById('shop-items-container')?.dataset.shopperGold) || 0;
            keeperSay(keeperWareLine({
                name: card.dataset.name,
                state: card.dataset.state || 'waiting',
                finalPrice: Number(card.dataset.finalPrice || card.dataset.price) || 0,
                gold,
                kind: card.dataset.kind
            }), { mood: card.dataset.state === 'short' ? 'hopeful' : '', aside: true });
        }, 160);
    });
    container?.addEventListener('pointerleave', () => {
        hoveredCard = null;
        clearTimeout(hoverTimer);
    });

    window.addEventListener('gcq:shop-purchase', (e) => {
        const d = e.detail || {};
        keeperSay(keeperPurchaseLine({ studentName: d.studentName, itemName: d.itemName, soldOut: d.soldOut }), { mood: 'celebrate' });
        const card = d.itemId
            ? document.querySelector(`.mm-ware[data-item-id="${CSS.escape(d.itemId)}"]`)
            : null;
        if (card && !d.soldOut) {
            card.classList.remove('is-just-bought');
            void card.offsetWidth;
            card.classList.add('is-just-bought');
            setTimeout(() => card.classList.remove('is-just-bought'), 1400);
        }
        spillShopCoins();
    });

    window.addEventListener('gcq:shop-purchase-failed', (e) => {
        keeperSay(keeperFailLine(e.detail?.message), { mood: 'sad' });
    });
}

/** A few coins hop out of the purse when gold is spent. */
function spillShopCoins() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const purse = document.querySelector('#shop-command-deck .mm-till__purse');
    if (!purse) return;
    for (let i = 0; i < 7; i++) {
        const coin = document.createElement('span');
        coin.className = 'mm-coin-spill';
        coin.innerHTML = GOLD_COIN_HTML;
        coin.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 110)}px`);
        coin.style.setProperty('--dy', `${-40 - Math.round(Math.random() * 50)}px`);
        coin.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 540)}deg`);
        coin.style.animationDelay = `${i * 45}ms`;
        purse.appendChild(coin);
        setTimeout(() => coin.remove(), 1300);
    }
}

// --- SHOP UI LOGIC ---

let shopScopeKey = null;

/** What the curtains' plaque says while the market changes hands. */
function shopCurtainPlaque() {
    if (!isShopSeasonLive()) return { kicker: 'The season is over', title: 'Closed for the summer' };
    const classId = state.get('globalSelectedClassId');
    const cls = classId ? (state.get('allTeachersClasses') || []).find(c => c.id === classId) : null;
    if (!cls) return { kicker: 'Closing up shop', title: 'Pick a class to trade' };
    return { kicker: 'Now opening for', title: `${cls.logo ? `${cls.logo} ` : ''}${cls.name || 'your class'}` };
}

export async function initializeShopTab() {
    ensureShopStudentDropdownListeners();
    document.getElementById('shop-tab')?.classList.toggle('mm-lite', detectLowPowerTier());
    // Switching class (or to no class) while the market is on screen: draw the curtains,
    // restock the shelves behind them, then part them again.
    const scopeKey = `${isShopSeasonLive() ? 'live' : 'sealed'}|${state.get('globalSelectedClassId') || ''}`;
    const curtainCall = shopScopeKey !== null && scopeKey !== shopScopeKey && shopStageIsLive();
    shopScopeKey = scopeKey;
    dressMarketFront({ monthLabel: getMonthlyShopTheme().label });
    // A class is chosen but its wares are still on the way: say so, instead of "pick a class".
    if (isShopSeasonLive() && state.get('globalSelectedClassId')) setShopCurtainCopy(SHOP_CURTAIN_OPENING);
    if (curtainCall) await closeMarketCurtains(shopCurtainPlaque());
    try {
        const { ensureShopItemsListener } = await import('../../db/listeners.js');
        const shopItemsReady = await ensureShopItemsListener();
        initializeShopTabContent({ allowAutoEnsure: shopItemsReady });
    } finally {
        if (curtainCall) openMarketCurtains();
    }
}

let smartStockWatch = false;
let smartStockTimer = null;

// Size each treasure to the children who share this stall; redraw if any copies changed.
function sizeStallForLeague(league) {
    if (!league) return;
    import('../../db/actions/smartStock.js')
        .then((m) => m.syncSmartStallStock(league))
        .then((changed) => { if (changed) renderShopUI(); })
        .catch((error) => console.warn('Smart stock skipped:', error));
    if (smartStockWatch) return;
    smartStockWatch = true;
    // New treasures arriving while the Market is open are sized as they land.
    state.subscribe(['currentShopItems'], () => {
        clearTimeout(smartStockTimer);
        smartStockTimer = setTimeout(() => {
            const classId = state.get('globalSelectedClassId');
            const cls = (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
            const current = state.get('globalSelectedLeague') || cls?.questLevel;
            if (current) import('../../db/actions/smartStock.js').then((m) => m.syncSmartStallStock(current)).catch(quietly('ui/core/shop.js'));
        }, 1500);
    });
}

function initializeShopTabContent({ allowAutoEnsure = false } = {}) {
    const seasonLive = isShopSeasonLive();
    applyShopSeasonLock(seasonLive);

    if (!seasonLive) {
        populateShopStudentPicker([]);
        const shopStudentGold = document.getElementById('shop-student-gold');
        if (shopStudentGold) shopStudentGold.innerHTML = goldAmountHtml(0);
        document.getElementById('generate-shop-btn')?.classList.add('hidden');
        showShopCurtain(SHOP_CURTAIN_SEALED);
        return;
    }

    // 1. Determine Context
    let league = state.get('globalSelectedLeague');
    let classId = state.get('globalSelectedClassId');
    const allClasses = state.get('allTeachersClasses') || [];

    // If viewing Hero Stats for a specific student, try to get their class/league
    if (!league && classId) {
        const cls = allClasses.find(c => c.id === classId);
        if (cls) league = cls.questLevel;
    }

    // Class comes from global header selection only

    // Tab tagline is static in the template (month lives on Seasonal Treasures).

    // The shop requires an explicit class selection — show curtain whenever none is active
    if (!classId) {
        populateShopStudentPicker([]);
        const shopStudentGold = document.getElementById('shop-student-gold');
        if (shopStudentGold) shopStudentGold.innerHTML = goldAmountHtml(0);

        showShopCurtain(SHOP_CURTAIN_SLEEPING);
        return;
    }

    // Hide curtain now that a class is selected
    setShopCurtainCopy(SHOP_CURTAIN_SLEEPING);
    const shopCurtain = document.getElementById('shop-curtain');
    if (shopCurtain) shopCurtain.classList.add('hidden');

    // 2. Set UI Text
    document.getElementById('shop-title').innerText = "Mystic Market"; // Title is now static

    const restockBtn = document.getElementById('generate-shop-btn');
    if (restockBtn) {
        const canRestock = canUseFeature('eliteAI');
        restockBtn.classList.toggle('hidden', !canRestock);
        syncShopRestockButton();
    }
    
    document.getElementById('shop-student-gold').innerHTML = goldAmountHtml(0);

    // 3. Filter Students
    const myClassesInLeague = allClasses.filter(c => c.questLevel === league);
    const myClassIds = classId ? [classId] : myClassesInLeague.map(c => c.id);
    
    const validStudents = state.get('allStudents')
        .filter(s => myClassIds.includes(s.classId))
        .sort((a,b) => a.name.localeCompare(b.name));

    populateShopStudentPicker(validStudents);

    renderShopUI();
    sizeStallForLeague(league);
    const stallScope = { league, monthKey: shopMonthKey(), festivalId: getActiveFestival()?.festivalId };
    const currentLeagueItems = (state.get('currentShopItems') || []).filter((item) => isCurrentStallItem(item, stallScope));
    // A stall from before shared stalls also asks the server once: it joins the league's
    // classes into one shared stall (then every row carries sharedStall).
    const stockNeedsEnsure = shopInventoryNeedsEnsure(currentLeagueItems, {
        activeFestivalId: stallScope.festivalId
    }) || (currentLeagueItems.length > 0 && !currentLeagueItems.some((item) => item.sharedStall));
    if (allowAutoEnsure && canUseFeature('eliteAI') && stockNeedsEnsure) {
        import('../../db/actions/index.js').then((actions) => actions.handleEnsureShopStock?.()).catch((error) => {
            console.warn('Shop auto-ensure failed', error);
        });
    }
}

let lastShelfSignature = '';

/** The Living Heroes stall comes with its hero pictures, so it loads beside the Market and never holds it up when it fails. */
let wardrobeModule = null;
const wardrobeStall = () => import('./heroWardrobeStall.js').then(async (m) => { await m.readyWardrobe(); wardrobeModule = m; return m; }).catch((error) => { console.warn('The Living Heroes stall did not open:', error); return null; });

export function renderShopUI() {
    if (!isShopSeasonLive()) {
        applyShopSeasonLock(false);
        showShopCurtain(SHOP_CURTAIN_SEALED);
        return;
    }
    applyShopSeasonLock(true);
    if (!state.get('globalSelectedClassId')) {
        showShopCurtain(SHOP_CURTAIN_SLEEPING);
        return;
    }
    setShopCurtainCopy(SHOP_CURTAIN_SLEEPING);
    document.getElementById('shop-curtain')?.classList.add('hidden');

    const container = document.getElementById('shop-items-container');
    const emptyState = document.getElementById('shop-empty-state');
    const currentMonthKey = shopMonthKey();
    const monthTheme = getMonthlyShopTheme();
    const activeFestival = getActiveFestival();
    
    let league = state.get('globalSelectedLeague');
    const classId = state.get('globalSelectedClassId');
    if (!league && classId) {
        const cls = state.get('allTeachersClasses').find(c => c.id === classId);
        if (cls) league = cls.questLevel;
    }

    // 1. Get Seasonal + Festival Items
    const shopItems = state.get('currentShopItems') || [];
    const seasonalItems = shopItems
        .filter(i => i.monthKey === currentMonthKey && i.league === league && isVisibleSeasonalShopItem(i))
        .sort((a,b) => a.price - b.price);
    // Festival treasures follow the festival, not the month: Easter's stall opens in the month before.
    // Sold-out treasures stay on record (hidden from the shelf) so the stall truly runs out.
    const seasonalSoldOut = shopItems.filter(i => i.monthKey === currentMonthKey && i.league === league
        && i.shelf !== 'festival' && !i.incoming && i.image && Number(i.stock) <= 0 && i.stock !== undefined && i.stock !== null && i.stock !== '').length;
    const festivalItems = activeFestival
        ? shopItems
            .filter(i => i.league === league && i.festivalId === activeFestival.festivalId && isVisibleFestivalShopItem(i))
            .sort((a,b) => a.price - b.price)
        : [];

    // Every stall update (a sale, a picture, a stock sync) used to rebuild every card, even
    // when nothing on the shelf changed, and the shelf flickered under the mouse. Redraw only
    // when something shown changes; otherwise just refresh the shopper's buttons.
    const shelfSignature = JSON.stringify([
        league, currentMonthKey, activeFestival?.festivalId || '', shopRestockBusy,
        canUseFeature('eliteAI'), canUseFeature('familiars'), seasonalSoldOut,
        [...seasonalItems, ...festivalItems].map((i) => [i.id, i.name, i.price, i.image, i.description, i.stock, i.collection || ''])
    ]);
    if (shelfSignature === lastShelfSignature && container?.querySelector('.mm-ware')) {
        updateShopStudentDisplay(document.getElementById('shop-student-select')?.value || '')
            .catch((e) => console.warn('Shop: updateShopStudentDisplay failed', e));
        return;
    }
    lastShelfSignature = shelfSignature;

    // 2. Get Legendary Artifacts (from our new file)
    const wardrobeOn = canUseFeature('eliteAI');
    Promise.all([import('../../features/powerUps.js'), wardrobeOn ? wardrobeStall() : null]).then(([m, wardrobe]) => {
        const artifacts = m.LEGENDARY_ARTIFACTS;
        const relicCards = m.LEGENDARY_FAMILIES
            .map((family) => renderLegendaryRelicCard(family, relicForms(m, family.id), relicFormChoice[family.id]))
            .join('');
        
        if (seasonalItems.length === 0 && festivalItems.length === 0 && artifacts.length === 0) {
            container.innerHTML = '';
            container.classList.add('hidden');
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            container.classList.remove('hidden');

            const canUseAI = canUseFeature('eliteAI');
            const monthLabel = monthTheme.label;

            const legendarySection = renderMarketAisle({
                id: 'legendary', label: 'Artifacts', icon: 'scroll', tone: 'indigo',
                title: 'Legendary Artifacts',
                desc: 'Each relic comes in a few forms. Tap one to choose it.',
                badge: '2 each month',
                body: renderShelf(relicCards)
            });

            const callout = marketNote;
            const noSeasonalHtml = shopRestockBusy
                ? callout({ icon: 'spinner', busy: true, title: 'The Keeper is unpacking this month\'s treasures', text: 'Keep teaching. Each one appears here as soon as its picture is ready.' })
                : seasonalSoldOut
                ? callout({ icon: 'heart', title: 'Every treasure found a home', text: 'This month\'s stall is sold out. Save your Gold: new treasures come next month.' })
                : canUseAI
                ? callout({ icon: 'box', title: 'New treasures are on the way', text: 'They appear on this shelf as they arrive.' })
                : callout({ icon: 'leaf', title: 'A new stall every month', text: 'Elite brings fresh classroom treasures each month.', button: '<button type="button" class="gcq-btn gcq-btn--gold shop-upgrade-seasonal-btn">See Elite</button>' });

            // The Festival Stall dresses itself for the celebration. While its first pictures
            // are still being made, Elite teachers see the marquee with a "being unpacked" note.
            const showFestival = Boolean(activeFestival) && (festivalItems.length > 0 || canUseAI);
            const festivalSection = showFestival
                ? renderFestivalStall(activeFestival, festivalItems, { preparing: festivalItems.length === 0 })
                : '';

            if (festivalItems.length) maybeToastFestivalArrival(activeFestival);

            const collectionName = seasonalItems.map(item => String(item.collection || '').trim()).find(Boolean) || '';
            const seasonalSection = renderMarketAisle({
                id: 'seasonal', label: 'Seasonal', icon: 'leaf', tone: 'amber',
                title: 'Seasonal Treasures',
                month: monthLabel,
                desc: `Fill a set of one rarity for extra Gold.${seasonalSoldOut && seasonalItems.length ? ` ${seasonalSoldOut} already sold out.` : ''}`,
                action: `<button type="button" class="mm-guide-btn" data-market-guide>${marketIcon('question')}<span>How treasures work</span></button>`,
                body: seasonalItems.length === 0
                    ? noSeasonalHtml
                    : renderShelf(seasonalItems.map(item => renderShopItemCard(item, 'seasonal')).join(''))
            });

            // For AI-enabled tiers: Festival + Seasonal first, then Legendary. Otherwise keep original order.
            let html = canUseAI
                ? festivalSection + seasonalSection + legendarySection
                : legendarySection + festivalSection + seasonalSection;

            // The Living Heroes stall: a festival's collection and this month's.
            html += wardrobe?.wardrobeHtml({ month: Number(currentMonthKey.slice(5, 7)), monthLabel, festival: activeFestival?.id || '', festivalName: activeFestival?.name || '' }) || '';

            // ─── Familiar Eggs section (Elite only) ────────────────────────────
            if (canUseFeature('familiars')) {
                html += renderMarketAisle({
                    id: 'eggs', label: 'Familiar Eggs', icon: 'egg', tone: 'violet',
                    title: 'Familiar Eggs',
                    desc: `It hatches after ${FAMILIAR_STAGE_BOND[1]} stars together, grows at ${FAMILIAR_STAGE_BOND.slice(2, -1).join(', ')} and ${FAMILIAR_STAGE_BOND.at(-1)}, then earns Starbond marks.`,
                    badge: '1 for each hero',
                    body: renderShelf(Object.values(FAMILIAR_TYPES).map(fType => renderFamiliarEggCard(fType)).join(''))
                });
            } else {
                html += `<div class="mm-aisle-note">${callout({ icon: 'dragon', title: 'Familiar Eggs', text: 'Elite brings little companions that hatch and grow with every star.', button: '<button type="button" class="gcq-btn gcq-btn--gold shop-upgrade-familiars-btn">See Elite</button>' })}</div>`;
            }

            container.innerHTML = html;
            wardrobe?.wireWardrobe(container);
            dressMarketFront({ monthLabel, collection: collectionName });
            dressMarketForFestival(showFestival ? activeFestival : null);
            setShopOpenSign(true);
            applyShopSort();
            renderShopAisleChips();
            applyShopAisleFilters();
            syncShopRestockButton();
            
            const currentStudentId = document.getElementById('shop-student-select').value;
            try {
                updateShopStudentDisplay(currentStudentId || '');
            } catch (e) {
                console.warn('Shop: updateShopStudentDisplay failed', e);
            }
        }
    });
}

let festivalStallObserver = null;

/**
 * Dresses the market for the active celebration (awning and lanterns follow data-festival),
 * holds the stall's decorations still on low-power machines, plays the wares' arrival once
 * per festival per session, and pauses the animations while the stall is out of view.
 */
function dressMarketForFestival(festival) {
    const tab = document.getElementById('shop-tab');
    if (tab) {
        if (festival?.id) tab.dataset.festival = festival.id;
        else delete tab.dataset.festival;
    }
    festivalStallObserver?.disconnect();
    festivalStallObserver = null;
    const stall = document.getElementById('shop-aisle-festival');
    if (!stall || !festival) return;
    stall.classList.toggle('mm-fest--lite', detectLowPowerTier());
    try {
        const key = `gcq-festival-arrived:${festival.festivalId}`;
        if (stall.querySelector('.mm-ware') && !sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, '1');
            stall.classList.add('is-arriving');
        }
    } catch (_) { /* storage blocked: skip the arrival flourish */ }
    if (typeof IntersectionObserver === 'function') {
        festivalStallObserver = new IntersectionObserver(([entry]) => {
            stall.classList.toggle('is-offscreen', !entry?.isIntersecting);
        });
        festivalStallObserver.observe(stall);
    }
}

function maybeToastFestivalArrival(festival) {
    if (!festival?.festivalId || typeof sessionStorage === 'undefined') return;
    const key = `gcq-festival-toast:${festival.festivalId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    showToast(`The ${festival.name} treasures are here! They stay until the celebration ends.`, 'info');
}

function resetShopWareCard(card) {
    card.classList.remove('is-on-sale');
    delete card.dataset.saleTheme;
    card.dataset.state = 'waiting';
    card.dataset.finalPrice = card.dataset.price || '';
    card.style.removeProperty('--have');
    const sale = card.querySelector('.mm-ware__sale');
    if (sale) sale.textContent = '';
}

export async function updateShopStudentDisplay(studentId, { quiet = false, only = null } = {}) {
    // `quiet`: refresh prices and buttons but leave the keeper's bubble alone (a relic form swap
    // speaks its own line; a greeting on top made the bubble flash twice).
    const greet = (text, opts) => {
        if (!quiet) keeperSay(text, opts);
        else if (opts?.sticky && text) keeperContextLine = text;
    };
    // Load what the checks need before touching any card: resetting first and awaiting after
    // made every button flash "Pick a shopper" for a moment on each refresh.
    const [{ LEGENDARY_ARTIFACTS, isItemUsable, pathfinderUsedThisMonth }, { stallBuyCheckFor }] = await Promise.all([
        import('../../features/powerUps.js'),
        import('../../db/actions/smartStock.js')
    ]);
    const goldDisplay = document.getElementById('shop-student-gold');
    // `only`: refresh just this card (a relic form swap), so the other cards do not redraw.
    const buyBtns = only ? only.querySelectorAll('.shop-buy-btn') : document.querySelectorAll('.shop-buy-btn');
    const till = document.getElementById('shop-till');
    const container = document.getElementById('shop-items-container');

    // Sale themes follow the shopper's standing (Hero of the Day, or Hero-of-the-Day legend tier)
    const gradientMap = {
        hero: 'from-red-500 to-orange-500',
        mythic: 'from-fuchsia-500 to-indigo-600',
        golden: 'from-amber-400 to-orange-500',
        rising: 'from-sky-400 to-cyan-500',
        none: 'from-slate-400 to-slate-500'
    };

    if (till && !only) {
        delete till.dataset.standing;
        document.getElementById('shop-hero-badge')?.remove();
        document.getElementById('shop-legend-badge')?.remove();
    }

    (only ? [only] : document.querySelectorAll('#shop-items-container .mm-ware')).forEach(resetShopWareCard);

    if (!studentId) {
        goldDisplay.innerHTML = goldAmountHtml(0);
        if (container) delete container.dataset.shopperGold;
        buyBtns.forEach(btn => {
            setShopBuyBtn(btn, 'waiting', 'Pick a shopper', { title: 'Choose a student from the Shopper menu above' });
        });
        document.querySelectorAll('.shop-price-display').forEach(el => {
            const basePrice = el.dataset.basePrice;
            if (basePrice !== undefined && basePrice !== '') el.innerHTML = shopPriceMarkupPlain(basePrice);
        });
        if (!only) wardrobeModule?.showWardrobeShopper('');
        syncShopAffordToggle(false);
        applyShopSort();
        applyShopAisleFilters();
        const festivalStall = document.getElementById('shop-aisle-festival');
        const festivalName = festivalStall?.querySelector('.mm-ware') ? getActiveFestival()?.name : '';
        greet(festivalName
            ? keeperFestivalWelcomeLine(festivalName, String(new Date().getDate()))
            : keeperWelcomeLine(String(new Date().getDate())), { sticky: true });
        return;
    }

    const scoreData = state.get('allStudentScores').find(s => s.id === studentId);
    const gold = getLiveYearGoldFromAppState(scoreData, state);
    const inventory = scoreData?.inventory || [];
    const student = state.get('allStudents').find(s => s.id === studentId);
    if (!student) return;
    const heroOfDayWins = getYearScopedHeroOfDayWinsFromAppState(scoreData, state);
    const currentMonthKey = getLocalIsoDateString().substring(0, 7);
    const aurumVoucherPercent = Number(scoreData?.aurumVoucherPercent) || 0;
    const hasAurumVoucher = scoreData?.aurumVoucherMonth === currentMonthKey && aurumVoucherPercent > 0;

    // --- CHECK HERO STATUS ---
    const reigningHero = state.get('reigningHero');
    const isHero = reigningHero && reigningHero.id === studentId;

    const legendMeta = getSeasonalShopPriceMeta(100, { isReigningHero: false, heroOfDayWins });
    const isMythic = legendMeta.legendTier.key === 'mythic';
    const themeKey = isHero ? 'hero' : (gradientMap[legendMeta.legendTier.key] ? legendMeta.legendTier.key : 'none');

    if (till && !only) {
        const badge = document.createElement('div');
        if (isHero) {
            till.dataset.standing = 'hero';
            badge.id = 'shop-hero-badge';
            badge.className = `shop-status-badge bg-linear-to-r ${gradientMap.hero} text-white ${isMythic ? 'animate-pulse' : ''}`;
            badge.innerHTML = `${marketIcon('crown')}<span>Hero of the Day</span>`;
            till.appendChild(badge);
        } else if (legendMeta.legendDiscount > 0) {
            till.dataset.standing = themeKey;
            badge.id = 'shop-legend-badge';
            badge.className = `shop-status-badge bg-linear-to-r ${gradientMap[themeKey]} text-white ${isMythic ? 'animate-pulse' : ''}`;
            badge.innerHTML = `${marketIcon('trophy')}<span>${legendMeta.legendTier.label} ${legendMeta.legendDiscount}% off</span>`;
            till.appendChild(badge);
        }
    }

    // LIMIT CHECK 1: Individual Legendary limit (2 per month)
    const legendariesThisMonth = inventory.filter(i => i.id && i.id.startsWith('leg_') && i.acquiredAt && i.acquiredAt.startsWith(currentMonthKey));
    const legLimitReached = legendariesThisMonth.length >= 2;

    // LIMIT CHECK 2: Pathfinder Map (1 per class per month)
    const classData = state.get('allSchoolClasses').find(c => c.id === student.classId);

    const classStudents = state.get('allStudents').filter(s => s.classId === student.classId);
    const classScores = state.get('allStudentScores').filter(sc => classStudents.some(cs => cs.id === sc.id));
    const pathfinderHeldBySomeone = classScores.some(sc => sc.inventory?.some(i => i.id === 'leg_pathfinder' && i.acquiredAt && i.acquiredAt.startsWith(currentMonthKey)));
    const pathfinderLockedForClass = pathfinderUsedThisMonth(classData, currentMonthKey) || pathfinderHeldBySomeone;

    // LIMIT CHECK 3: Mask of the Protagonist (1 per student per month)
    const protagonistThisMonth = scoreData?.lastProtagonistPurchaseMonth === currentMonthKey || inventory.some(i => i.id === 'leg_protagonist' && i.acquiredAt && i.acquiredAt.startsWith(currentMonthKey));

    // Update UI Display
    goldDisplay.innerHTML = goldAmountHtml(gold);
    if (container) container.dataset.shopperGold = String(gold);

    buyBtns.forEach(btn => {
        const itemId = btn.dataset.id;
        const isFamiliar = btn.dataset.type === 'familiar';
        const isLegendary = btn.dataset.type === 'legendary';
        const isWardrobe = btn.dataset.type === 'wardrobe';

        // --- PRICE CALCULATION ---
        let basePrice = 10;
        if (isFamiliar) {
            basePrice = parseInt(btn.dataset.price || '40');
        } else if (isWardrobe) {
            basePrice = Number(btn.dataset.price) || 0;
        } else if (isLegendary) {
            basePrice = LEGENDARY_ARTIFACTS.find(a => a.id === itemId)?.price || 0;
        } else {
            basePrice = state.get('currentShopItems').find(i => i.id === itemId)?.price || 10;
        }

        let finalPrice = basePrice;
        let hasDiscount = false;

        if (!isLegendary && !isFamiliar) {
            const priceMeta = getSeasonalShopPriceMeta(basePrice, {
                isReigningHero: !!isHero,
                heroOfDayWins
            });
            finalPrice = priceMeta.finalPrice;
            hasDiscount = priceMeta.totalDiscount > 0;
        }

        if (hasAurumVoucher) {
            finalPrice = Math.max(1, Math.round(finalPrice * ((100 - aurumVoucherPercent) / 100)));
            hasDiscount = true;
        }

        // --- UPDATE CARD PRICE TAG + SALE STICKER ---
        const card = btn.closest('.mm-ware');
        const priceDisplay = card?.querySelector('.shop-price-display')
            || document.querySelector(`.shop-price-display[data-item-id="${itemId}"]`);
        const onSale = hasDiscount && finalPrice < basePrice;
        if (card) {
            card.dataset.finalPrice = String(finalPrice);
            // How far the purse reaches: the "Need N more" button fills up like a jar.
            card.style.setProperty('--have', String(finalPrice > 0 ? Math.min(1, Math.max(0, gold / finalPrice)).toFixed(3) : 1));
            card.classList.toggle('is-on-sale', onSale);
            if (onSale) {
                card.dataset.saleTheme = hasAurumVoucher && !isHero && !legendMeta.legendDiscount ? 'aurum' : themeKey;
                const sale = card.querySelector('.mm-ware__sale');
                if (sale) sale.textContent = `${salePercent(basePrice, finalPrice)}% off`;
            }
        }
        if (priceDisplay) {
            priceDisplay.innerHTML = onSale
                ? shopPriceMarkupDiscount(basePrice, finalPrice)
                : shopPriceMarkupPlain(String(basePrice));
        }

        const setState = (s) => { if (card) card.dataset.state = s; };
        const shortLabel = () => `Need ${goldNeeded(gold, finalPrice)} more`;

        // Familiar egg buttons
        if (isFamiliar) {
            if (scoreData?.familiar) {
                setShopBuyBtn(btn, 'success', 'Already owned');
                setState('owned');
            } else if (gold >= finalPrice) {
                setShopBuyBtn(btn, 'cta', `Buy for ${finalPrice}`, { disabled: false });
                setState('affordable');
            } else {
                setShopBuyBtn(btn, 'muted', shortLabel(), { title: 'Every star brings it closer' });
                setState('short');
            }
            return;
        }

        // Clothes for a Living Hero: one of each, theirs for good.
        if (isWardrobe) {
            const owned = (student.heroWardrobe || []).includes(itemId);
            if (owned) setShopBuyBtn(btn, 'success', 'Owned');
            else if (gold >= finalPrice) setShopBuyBtn(btn, 'cta', `Buy for ${finalPrice}`, { disabled: false });
            else setShopBuyBtn(btn, 'muted', shortLabel(), { title: 'Every star brings it closer' });
            setState(owned ? 'owned' : gold >= finalPrice ? 'affordable' : 'short');
            return;
        }

        const alreadyOwned = inventory.some(i => i.id === itemId);
        // Stall treasures: one per hero, a rarity limit per hero, and a fair share per class.
        const stallItem = isLegendary ? null : (state.get('currentShopItems') || []).find(i => i.id === itemId);
        const fairness = stallItem ? stallBuyCheckFor(studentId, stallItem) : null;
        if (card && fairness?.classLeft !== null && fairness?.classLeft !== undefined) {
            card.dataset.classLeft = String(fairness.classLeft);
        }
        const legendaryArtifact = isLegendary ? LEGENDARY_ARTIFACTS.find(a => a.id === itemId) : null;
        const isLegendaryUsable = !!(legendaryArtifact && isItemUsable(legendaryArtifact));

        if (alreadyOwned && isLegendary && !isLegendaryUsable) {
            setShopBuyBtn(btn, 'success', 'Owned');
            setState('owned');
        } else if (isLegendary && legLimitReached) {
            setShopBuyBtn(btn, 'danger', '2 of 2 this month');
            setState('limit');
        } else if (itemId === 'leg_pathfinder' && pathfinderLockedForClass) {
            setShopBuyBtn(btn, 'danger', 'Taken this month');
            setState('limit');
        } else if (itemId === 'leg_protagonist' && protagonistThisMonth) {
            setShopBuyBtn(btn, 'danger', '1 of 1 this month');
            setState('limit');
        } else if (fairness && !fairness.ok) {
            const owned = fairness.label === 'Owned';
            setShopBuyBtn(btn, owned ? 'success' : 'danger', fairness.label, { title: fairness.reason });
            setState(owned ? 'owned' : 'limit');
        } else if (gold >= finalPrice) {
            setShopBuyBtn(btn, 'cta', `Buy for ${finalPrice}`, { disabled: false });
            setState('affordable');
        } else {
            setShopBuyBtn(btn, 'muted', shortLabel(), { title: 'Every star brings it closer' });
            setState('short');
        }
    });

    if (!only) wardrobeModule?.showWardrobeShopper(studentId, { gold, voucher: hasAurumVoucher ? aurumVoucherPercent : 0, off: (n) => getSeasonalShopPriceMeta(n, { isReigningHero: !!isHero, heroOfDayWins }).finalPrice });
    applyShopSort();
    syncShopAffordToggle(true);
    applyShopAisleFilters();

    const allWares = document.querySelectorAll('#shop-items-container .mm-ware');
    greet(keeperGreetingLine({
        studentName: student.name,
        gold,
        affordableCount: document.querySelectorAll('#shop-items-container .mm-ware[data-state="affordable"]').length,
        totalCount: allWares.length,
        isHero: !!isHero,
        legendLabel: legendMeta.legendTier?.label || '',
        legendDiscount: legendMeta.legendDiscount || 0,
        voucherPercent: hasAurumVoucher ? aurumVoucherPercent : 0
    }), { sticky: true });
}

export function renderEconomyStudentSelect() {
    const select = document.getElementById('economy-student-select');
    if (!select) return;
    
    const currentVal = select.value;
    
    // Get all students and group by class
    const allTeachersClasses = state.get('allTeachersClasses');
    const classesMap = allTeachersClasses.reduce((acc, c) => {
        acc[c.id] = { name: c.name, students: [] };
        return acc;
    }, {});
    
    state.get('allStudents').forEach(s => {
        if (classesMap[s.classId]) {
            classesMap[s.classId].students.push(s);
        }
    });

    let html = '<option value="">Select a student...</option>';
    
    Object.keys(classesMap).sort((a, b) => classesMap[a].name.localeCompare(classesMap[b].name)).forEach(classId => {
        const classData = classesMap[classId];
        if (classData.students.length > 0) {
            html += `<optgroup label="${classData.name}">`;
            classData.students.sort((a,b) => a.name.localeCompare(b.name)).forEach(s => {
                html += `<option value="${s.id}">${s.name}</option>`;
            });
            html += `</optgroup>`;
        }
    });

    select.innerHTML = html;
    select.value = currentVal;
}
