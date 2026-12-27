// Mystic Market preview: the whole storefront with made-up wares and shoppers, no Firebase.
// /mystic-market-preview.html?[shopper=1][&month=0-11][&fest=halloween][&closed=night|summer][&empty=1]
//   [&ledger=1][&keeper=1][&guide=1][&parcel=ware|legendary|familiar][&notes=1][&curtain=1][&lite=1][&shot=1][&long=1]
import '../styles/quest_header.css';
import '../styles/mystic_market.css';
import '../styles/market_till.css';
import '../styles/market_wares.css';
import '../styles/market_charms.css';
import '../styles/legendary_relics.css';
import '../ui/core/relicAurora.js';
import '../styles/festival_stall.css';
import '../styles/familiars.css';
import { shopTabHTML } from '../templates/app/tabs/shop.js';
import * as view from '../ui/core/marketView.mjs';
import { renderFestivalStall } from '../ui/core/festivalStall.mjs';
import { getFestivalWindow } from '../utils/shopCalendar.js';
import { LEGENDARY_FAMILIES, legendaryFamilyVariants } from '../features/legendaryCatalog.mjs';
import { FAMILIAR_TYPES } from '../features/familiars.js';
import { GOLD_COIN_HTML } from '../utils/goldCoin.js';

const { dressMarketFront, renderMarketAisle, renderShelf, renderShopItemCard, renderLegendaryRelicCard, renderFamiliarEggCard, shopBuyBtnInner, shopBuyBtnClass, closedStallSvg } = view;
const q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const month = q.has('month') ? Number(q.get('month')) : 9;
const date = new Date(2026, month, 14, 12);
const gold = Number(q.get('gold') || 46);
const HEROES = [['Aria Moon', 46], ['Bruno Vale', 18], ['Clio Fern', 72], ['Dorian Reed', 9], ['Elia Storm', 33], ['Felix Brook', 51], ['Gaia Lark', 27], ['Hugo Pine', 64], ['Iris Dawn', 12]];

function picture(emoji, from, to) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><radialGradient id="g" cx="50%" cy="42%" r="75%"><stop offset="0%" stop-color="${to}"/><stop offset="100%" stop-color="${from}"/></radialGradient></defs><rect width="256" height="256" fill="url(#g)"/><ellipse cx="128" cy="196" rx="74" ry="14" fill="#000" opacity=".18"/><text x="128" y="180" font-size="124" text-anchor="middle">${emoji}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
const SEASONAL = [['Chestnut Lantern', '🌰', 12, 'A warm glow for dark reading corners.', 5, '#7c3f16', '#ffd38a'], ['Acorn Whistle', '🌳', 16, 'One note, and every squirrel listens.', 4, '#49683a', '#dff0b8'], ['Mossy Compass', '🧭', 38, 'It always points to the next good idea.', 2, '#2f5964', '#c9f0ec'], ['Owl Reading Lamp', '🦉', 46, 'Hoots softly when a chapter ends.', 2, '#4b3a78', '#ded0ff'], ['Harvest Music Box', '🎶', 92, 'Plays the tune of falling leaves.', 1, '#8a3b2a', '#ffd9b8']]
    .map(([name, emoji, price, description, stock, a, b], i) => ({ id: `s${i}`, name, price, description, stock, image: picture(emoji, a, b) }));

// long=1: the longest names, prices and button words a real shelf can bring
if (q.has('long')) {
    const LONG = [['Everwinter Cocoa Cauldron', 110, 1, 'An enchanted mug that refills with warm cocoa after every school day.'], ["Cocoa Keeper's Flask", 115, 1, 'Legend says it refills with warm cocoa after every good deed.'],
        ["Grandmother Frost's Marshmallow Snowglobe", 120, 12, 'A thoroughly extraordinary snowglobe whose marshmallow snowflakes never, ever stop falling.'], ['Thunderstormwatcher Spyglass', 105, 10, 'Counterclockwise lightning-spotting for everyone.']];
    SEASONAL.forEach((s, i) => { const [name, price, stock, description] = LONG[i % LONG.length]; Object.assign(s, { name, price, stock, description, rarity: 'legendary' }); });
}

$('pv-root').innerHTML = shopTabHTML;
if (window.innerWidth < 1024) document.body.classList.add('gcq-mobile');
const tab = $('shop-tab');
tab.classList.remove('hidden');
tab.classList.toggle('mm-lite', q.has('lite'));
dressMarketFront({ date, monthLabel: date.toLocaleString('en-GB', { month: 'long' }), collection: 'Chestnut Fire' });
$('shop-loader').classList.add('hidden');
$('shop-curtain').classList.toggle('hidden', !q.has('closed'));
$('generate-shop-btn').classList.remove('hidden');

const box = $('shop-items-container');
const icon = (name, fallback) => view.marketIcon?.(name) || `<i class="fas ${fallback}" aria-hidden="true"></i>`;
if (q.has('closed')) {
    const summer = q.get('closed') === 'summer';
    $('shop-curtain').classList.toggle('mm-quiet--summer', summer);
    $('shop-curtain').classList.toggle('mm-quiet--night', !summer);
    $('shop-curtain-icon').innerHTML = closedStallSvg({ summer });
    $('shop-open-sign').classList.add('is-closed');
    $('shop-open-sign').textContent = 'Closed for now';
} else if (q.has('empty')) {
    $('shop-empty-state').classList.remove('hidden');
    box.classList.add('hidden');
} else {
    const note = (name, fa, title, text) => (view.marketNote ? view.marketNote({ icon: name, title, text }) : `<div class="mm-note"><span class="mm-note__icon"><i class="fas ${fa}"></i></span><div class="mm-note__words"><p class="mm-note__title">${title}</p><p class="mm-note__text">${text}</p></div></div>`);
    let html = '';
    if (q.has('fest')) {
        const fest = getFestivalWindow(q.get('fest'), q.get('fest') === 'newyear' ? 2027 : 2026);
        html += renderFestivalStall(fest, SEASONAL.map((s) => ({ ...s, id: `f${s.id}` })), { now: new Date(Date.UTC(fest.start.year, fest.start.month - 1, fest.start.day + 2, 10)) });
        tab.dataset.festival = q.get('fest');
    }
    html += renderMarketAisle({ id: 'seasonal', label: 'Seasonal', icon: view.marketIcon ? 'leaf' : 'fa-leaf', tone: 'amber', title: 'Seasonal Treasures', month: date.toLocaleString('en-GB', { month: 'long' }), desc: 'Fresh treasures for this month.',
        action: `<button type="button" class="mm-guide-btn" data-market-guide>${icon('question', 'fa-circle-question')}<span>How treasures work</span></button>`,
        body: q.has('notes') ? note('box', 'fa-box-open', 'New treasures are on the way', 'They appear on this shelf as they arrive.') : renderShelf(SEASONAL.map((i) => renderShopItemCard(i, 'seasonal')).join('')) });
    html += renderMarketAisle({ id: 'legendary', label: 'Artifacts', icon: view.marketIcon ? 'scroll' : 'fa-scroll', tone: 'indigo', title: 'Legendary Artifacts', desc: 'Each relic comes in a few forms. Tap one to choose it.', badge: '2 each month',
        body: renderShelf(LEGENDARY_FAMILIES.map((f) => renderLegendaryRelicCard(f, legendaryFamilyVariants(f.id), '')).join('')) });
    html += renderMarketAisle({ id: 'eggs', label: 'Familiar Eggs', icon: view.marketIcon ? 'egg' : 'fa-egg', tone: 'violet', title: 'Familiar Eggs', desc: 'It hatches with stars earned together, then grows.', badge: '1 for each hero',
        body: renderShelf(Object.values(FAMILIAR_TYPES).map(renderFamiliarEggCard).join('')) });
    const wardrobe = q.has('wardrobe') ? await import('../ui/core/heroWardrobeStall.js') : null;
    if (wardrobe) {
        // ?wardrobe=1[&fest=…][&month=…][&hero=fox|none][&try=hat:toadstool,…|all][&have=hat:toadstool,…]: the Living Heroes stall, nothing is ever bought here
        await wardrobe.readyWardrobe(); const state = await import('../state.js'); const { heroFromPreset } = await import('../features/heroArt/recipe.mjs'); const fest = q.get('fest') || ''; const who = q.get('hero') || 'fox';
        if (q.has('shopper')) { state.setAllStudents([{ id: 'aria', name: 'Aria Moon', classId: 'c', heroWardrobe: (q.get('have') || '').split(',').filter(Boolean), ...(who === 'none' ? {} : { avatar: 'a', livingPortrait: 'a', livingHero: heroFromPreset(who) }) }]); state.setAllStudentScores([{ id: 'aria', gold }]); }
        html = (q.get('wardrobe') === 'only' ? '' : html) + wardrobe.wardrobeHtml({ month: month + 1, monthLabel: date.toLocaleString('en-GB', { month: 'long' }), festival: fest, festivalName: fest ? getFestivalWindow(fest, 2026).name : '' });
        box.addEventListener('click', (e) => { if (e.target.closest('[data-hwb-set], [data-hwb-wear], .shop-buy-btn')) e.stopImmediatePropagation(); }, true); wardrobe.wireWardrobe(box);
        setTimeout(() => { wardrobe.showWardrobeShopper(q.has('shopper') ? 'aria' : '', { gold }); for (const id of (q.get('try') || '').split(',').filter(Boolean)) box.querySelector(id === 'all' ? '[data-hwb-all]' : `[data-hwb-try="${id}"]`)?.click(); });
    }
    box.innerHTML = html;
    $('shop-aisles').classList.remove('hidden');
    const aisles = [...box.querySelectorAll('.mm-aisle')];
    $('shop-aisle-chips').innerHTML = [['all', view.marketIcon ? 'stall' : 'fa-store', 'All wares', box.querySelectorAll('.mm-ware').length], ...aisles.map((a) => [a.dataset.aisle, a.dataset.icon, a.dataset.label, a.querySelectorAll('.mm-ware').length])]
        .map(([id, ic, label, n], i) => `<button type="button" class="mm-aisle-chip mm-aisle-chip--${id}${i ? '' : ' is-active'}">${icon(ic, ic)}<span>${label}</span><span class="mm-aisle-chip__count">${n}</span></button>`).join('');
}

const face = (name, i) => `<span class="mm-face mm-face--tone-${i % 6}">${name.split(' ').map((w) => w[0]).join('')}</span>`;
if (q.has('shopper')) {
    $('shop-till').classList.add('has-shopper');
    $('shop-satchel-btn').classList.add('has-shopper');
    $('shop-shopper-display').innerHTML = 'Aria<span class="mm-till__surname"> Moon</span>';
    $('shop-shopper-face').innerHTML = face('Aria Moon', 0);
    $('shop-student-gold').innerHTML = `${gold} ${GOLD_COIN_HTML}`;
    $('shop-satchel-count').textContent = '3 items';
    $('shop-satchel-badge').textContent = '3';
    $('shop-satchel-badge').hidden = false;
    $('shop-keeper-line').textContent = 'Welcome back, Aria! Your purse sounds cheerful today.';
    $('shop-afford-toggle').disabled = false;
    box.querySelectorAll('.mm-ware').forEach((card, i) => {
        const price = Number(card.dataset.price);
        const kind = i === 1 ? 'success' : i === 3 ? 'danger' : gold >= price ? 'cta' : 'muted';
        card.dataset.state = { success: 'owned', danger: 'limit', cta: 'affordable', muted: 'short' }[kind];
        card.style.setProperty('--have', Math.min(1, gold / price).toFixed(3));
        const btn = card.querySelector('.shop-buy-btn');
        btn.className = shopBuyBtnClass(card.dataset.kind === 'familiar', kind);
        btn.disabled = kind !== 'cta';
        btn.innerHTML = shopBuyBtnInner(kind, { success: 'Owned', danger: '1 of 1 this month', cta: `Buy for ${i ? price : Math.round(price * 0.8)}`, muted: `Need ${price - gold} more` }[kind]);
        if (q.has('long')) {
            const words = [['muted', 'Need 101.5 more'], ['cta', 'Buy for 1200'], ['danger', '1 of 1 this month'], ['success', 'Already owned'], ['danger', 'Taken this month'], ['waiting', 'Pick a shopper']][i % 6];
            btn.className = shopBuyBtnClass(card.dataset.kind === 'familiar', words[0]);
            btn.innerHTML = shopBuyBtnInner(...words);
        }
        if (i === 4 && q.has('sold')) card.classList.add('is-sold-out');
        if (i === 0 || (q.has('long') && i % 3 === 2)) {
            card.classList.add('is-on-sale');
            card.dataset.saleTheme = 'hero';
            card.querySelector('.mm-ware__sale').textContent = '20% off';
            card.querySelector('.shop-price-display').innerHTML = view.shopPriceMarkupDiscount(price, Math.round(price * 0.8));
        }
    });
}
const ledgerHtml = () => `<span class="mm-ledger__tail"></span><div class="mm-ledger__head"><span class="mm-ledger__quill">${icon('quill', 'fa-feather-alt')}</span><div class="mm-ledger__titles"><span class="mm-ledger__kicker">The Shoppers' Ledger</span><span class="mm-ledger__title">Who's at the counter?</span></div><span class="mm-ledger__count">9 adventurers</span></div>
    <label class="mm-ledger__search">${icon('search', 'fa-search')}<input type="search" class="mm-ledger__find" placeholder="Find a name…"></label>
    <div class="mm-ledger__page">${HEROES.map(([n, g], i) => `<button type="button" class="mm-ledger__entry${i ? '' : ' is-selected'}${i === 2 ? ' is-hero' : ''}" style="--i:${i}"><span class="mm-ledger__face-wrap">${face(n, i)}${i === 2 ? `<span class="mm-ledger__crown">${icon('crown', 'fa-crown')}</span>` : ''}</span><span class="mm-ledger__who"><span class="mm-ledger__first">${n.split(' ')[0]}</span><span class="mm-ledger__last">${n.split(' ')[1]}</span></span><span class="mm-ledger__coins">${GOLD_COIN_HTML}${g}</span>${i ? '' : '<span class="mm-ledger__tag">At the till</span>'}</button>`).join('')}</div>
    <div class="mm-ledger__foot"><button type="button" class="mm-ledger__clear">${icon('door', 'fa-door-open')} Nobody, close the till</button></div>`;
if (q.has('ledger')) {
    $('shop-shopper-listbox').innerHTML = ledgerHtml();
    $('shop-shopper-listbox').classList.add('is-open');
    $('shop-till').classList.add('is-ledger-open');
    if (innerWidth < 640) $('shop-shopper-listbox').style.left = `${12 - Math.round($('shop-till').getBoundingClientRect().left)}px`;
}
if (q.has('keeper')) {
    const f = $('shop-keeper-float');
    f.classList.add('is-here', 'has-shopper', 'is-instant');
    f.querySelector('.mm-keeper-float__line').textContent = 'That lantern would light your whole desk, Aria.';
    f.querySelector('.mm-keeper-float__shopper').textContent = 'Aria';
    f.querySelector('.mm-keeper-float__gold').textContent = gold;
}
if (q.has('curtain')) {
    $('shop-window').insertAdjacentHTML('beforeend', '<div class="mm-stage is-active is-closed"><span class="mm-stage__drape mm-stage__drape--l"></span><span class="mm-stage__drape mm-stage__drape--r"></span><span class="mm-stage__valance"></span><div class="mm-stage__plaque"><span class="mm-stage__plaque-kicker">Now serving</span><span class="mm-stage__plaque-title">The Moonlit Foxes</span></div></div>');
}
if (q.has('guide')) {
    await import('../styles/market_guide.css');
    const { renderMarketGuideHtml } = await import('../ui/core/marketGuideView.mjs');
    const holder = document.createElement('div');
    holder.className = 'mg-overlay is-open';
    holder.innerHTML = renderMarketGuideHtml({ league: 'A', children: 24, classCount: 3, copies: { common: 5, rare: 2, legendary: 1 }, tab: q.get('guide') });
    document.body.append(holder);
}
if (q.has('parcel')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="shop-purchase-modal" class="mmp-overlay fixed inset-0 hidden" style="z-index:9000"></div>');
    const { showShopPurchasePopup } = await import('../ui/core/marketParcel.js');
    const kind = q.get('parcel') || 'ware';
    const long = q.has('long');
    const art = kind === 'legendary' ? box.querySelector('.mm-relic__art').innerHTML : kind === 'familiar' ? box.querySelector('.mm-ware__egg').innerHTML : `<img src="${SEASONAL[0].image}" alt="">`;
    if (kind === 'wardrobe') {
        const [stall, { warePicture }, { quoteFor }] = await Promise.all([import('../ui/core/heroWardrobeStall.js'), import('../ui/core/heroWardrobeView.mjs'), import('../functions/livingHero/boutique.mjs')]);
        const sheets = await stall.readyWardrobe(); const sold = quoteFor(q.get('sold') || 'set:october');
        showShopPurchasePopup({ itemName: sold.name, itemDescription: 'It hangs in the wardrobe now, for good. Close this and press Wear it now.', itemVisualHtml: `<div class="hwb-parcel${sold.set ? ' hwb-parcel--many' : ''}">${sold.wares.map((w) => warePicture(w, sheets)).join('')}</div>`, finalPrice: sold.price, basePrice: sold.base, newGoldBalance: 36, studentName: 'Aria Moon', kind, discountNote: sold.set ? 'Whole set' : '', cta: 'Into the wardrobe!' });
    } else showShopPurchasePopup({ soldOut: long, itemName: long ? 'The Whispering Lantern of the Far Northern Lights' : 'Chestnut Lantern', itemDescription: long ? 'A lantern that glows brighter each time somebody helps a friend, and hums an old song when the page is turned.' : SEASONAL[0].description, itemVisualHtml: art, finalPrice: 10, basePrice: 12, newGoldBalance: 36, studentName: long ? 'Aria-Seraphina Moonwhisper' : 'Aria Moon', kind, useContext: long ? { studentId: 'x', itemIndex: 0, itemName: q.get('use') || '' } : null, discountNote: 'Hero of the Day' });
}
if (q.has('shot')) document.body.classList.add('pv-shot');
$('pv-toolbar').innerHTML = ['', 'shopper=1', 'shopper=1&ledger=1', 'keeper=1', 'fest=halloween', 'fest=christmas&month=11', 'fest=easter&month=3', 'notes=1', 'empty=1', 'closed=night', 'closed=summer&month=6', 'curtain=1', 'guide=hoard', 'parcel=ware', 'parcel=legendary', 'month=0', 'month=4', 'lite=1']
    .map((s) => `<a href="?${s}">${s || 'plain'}</a>`).join('');
document.documentElement.dataset.ready = '1';
