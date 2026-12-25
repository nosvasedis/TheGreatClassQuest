const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

async function loadShopRestock() {
  return import('../utils/shopRestock.js');
}

const complete = (overrides = {}) => ({
  id: 'a',
  name: 'Candy Corn Ruler',
  description: 'A sweet measuring wand.',
  price: 12,
  image: 'https://example.com/ruler.jpg',
  ...overrides
});

test('complete shop items need a name, description, and hosted image', async () => {
  const { isCompleteShopItem, isVisibleSeasonalShopItem } = await loadShopRestock();
  assert.equal(isCompleteShopItem(complete()), true);
  assert.equal(isCompleteShopItem(complete({ image: '' })), false);
  assert.equal(isCompleteShopItem(complete({ name: '  ' })), false);
  assert.equal(isVisibleSeasonalShopItem(complete({ incoming: true })), false);
  assert.equal(isVisibleSeasonalShopItem(complete()), true);
});

test('restock keeps complete items and only plans the missing slots', async () => {
  const { planShopRestock, SHOP_RESTOCK_ITEM_COUNT } = await loadShopRestock();
  const plan = planShopRestock([
    complete({ id: 'keep-1', price: 12 }),
    complete({ id: 'keep-2', name: 'Ghost Torch', price: 40 }),
    complete({ id: 'keep-3', name: 'Charm Bracelet', price: 90 }),
    complete({ id: 'keep-4', name: 'Snow Globe', price: 16 }),
    { id: 'broken', name: 'Phantom Lantern', description: 'Needs a picture', price: 18, image: '' }
  ]);

  assert.equal(plan.mode, 'fill');
  assert.equal(plan.needed, SHOP_RESTOCK_ITEM_COUNT - 5);
  assert.deepEqual(plan.keepIds, ['keep-1', 'keep-2', 'keep-3', 'keep-4']);
  assert.equal(plan.retry.length, 1);
  assert.equal(plan.retry[0].id, 'broken');
  assert.equal(plan.incoming, false);
  assert.equal(plan.tiers.common + plan.tiers.rare + plan.tiers.legendary, plan.needed);
});

test('a full stall starts a background replacement without deleting current treasures yet', async () => {
  const { planShopRestock, SHOP_RESTOCK_ITEM_COUNT } = await loadShopRestock();
  const fullStall = Array.from({ length: SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({
    id: `old-${index}`,
    name: `Old ${index}`,
    price: index < 5 ? 12 : index < 10 ? 40 : 90
  }));
  const plan = planShopRestock(fullStall);
  assert.equal(plan.mode, 'replace');
  assert.equal(plan.needed, SHOP_RESTOCK_ITEM_COUNT);
  assert.equal(plan.incoming, true);
  assert.deepEqual(plan.retireIds, []);
});

test('a finished incoming batch swaps onto the stall', async () => {
  const { planShopRestock, SHOP_RESTOCK_ITEM_COUNT } = await loadShopRestock();
  const oldItems = Array.from({ length: SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({
    id: `old-${index}`,
    name: `Old ${index}`,
    price: 12
  }));
  const incoming = Array.from({ length: SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({
    id: `new-${index}`,
    name: `New ${index}`,
    price: 40,
    incoming: true
  }));
  const plan = planShopRestock([...oldItems, ...incoming]);
  assert.equal(plan.mode, 'swap');
  assert.equal(plan.needed, 0);
  assert.equal(plan.retireIds.length, SHOP_RESTOCK_ITEM_COUNT);
});

test('shop restock toasts tell the truth about background fill and partial shelves', async () => {
  const { shopRestockToast } = await loadShopRestock();

  const started = shopRestockToast({ mode: 'started-fill', completeCount: 4, missingCount: 11, league: 'Junior B' });
  assert.equal(started.type, 'info');
  assert.match(started.message, /pictures arrive/i);

  const partial = shopRestockToast({ mode: 'fill', savedThisRun: 3, completeCount: 7, league: 'Junior B' });
  assert.equal(partial.type, 'info');
  assert.match(partial.message, /7 of 15/);
  assert.doesNotMatch(partial.message, /Tap Restock/);

  const full = shopRestockToast({ mode: 'fill', savedThisRun: 11, completeCount: 15, league: 'Junior B' });
  assert.equal(full.type, 'success');
  assert.match(full.message, /Junior B/);

  const empty = shopRestockToast({ mode: 'fill', savedThisRun: 0, completeCount: 0, league: 'Junior B' });
  assert.equal(empty.type, 'error');

  const replacing = shopRestockToast({ mode: 'replace', savedThisRun: 8, completeCount: 8, league: 'Junior B' });
  assert.equal(replacing.type, 'info');
  assert.match(replacing.message, /8 of 15 new treasures/);
  assert.match(replacing.message, /Today's stall stays/);

  const stillFullLooking = shopRestockToast({ mode: 'replace', savedThisRun: 3, completeCount: 15, league: 'Junior B' });
  assert.equal(stillFullLooking.type, 'info');
  assert.doesNotMatch(stillFullLooking.message, /are ready for Junior B!/);
});

test('Restock on a full stall starts replacement; auto-ensure does not', async () => {
  const { planShopRestock, shopStallNeedsWork, SHOP_RESTOCK_ITEM_COUNT } = await loadShopRestock();
  const fullStall = Array.from({ length: SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({
    id: `old-${index}`,
    name: `Old ${index}`,
    price: index < 5 ? 12 : index < 10 ? 40 : 90
  }));
  const fullPlan = planShopRestock(fullStall);
  assert.equal(fullPlan.mode, 'replace');
  assert.equal(shopStallNeedsWork(fullPlan, { forceReplace: false }), false);
  assert.equal(shopStallNeedsWork(fullPlan, { forceReplace: true }), true);

  const incoming = Array.from({ length: 8 }, (_, index) => complete({
    id: `new-${index}`,
    name: `New ${index}`,
    price: 12,
    incoming: true
  }));
  const inProgress = planShopRestock([...fullStall, ...incoming]);
  assert.equal(inProgress.mode, 'replace');
  assert.equal(shopStallNeedsWork(inProgress, { forceReplace: false }), true);
});

test('Market auto-ensure waits for loaded stock and skips a complete live stall', async () => {
  const {
    SHOP_RESTOCK_ITEM_COUNT,
    FESTIVAL_STALL_ITEM_COUNT,
    shopInventoryNeedsEnsure
  } = await loadShopRestock();
  const monthly = Array.from({ length: SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({
    id: `monthly-${index}`,
    stock: 1
  }));
  const festival = Array.from({ length: FESTIVAL_STALL_ITEM_COUNT }, (_, index) => complete({
    id: `festival-${index}`,
    shelf: 'festival',
    festivalId: 'christmas-2026',
    stock: 1
  }));

  assert.equal(shopInventoryNeedsEnsure(monthly), false);
  assert.equal(shopInventoryNeedsEnsure(monthly.slice(0, -1)), true);
  assert.equal(shopInventoryNeedsEnsure([...monthly, ...festival], {
    activeFestivalId: 'christmas-2026'
  }), false);
  assert.equal(shopInventoryNeedsEnsure(monthly, {
    activeFestivalId: 'christmas-2026'
  }), true);
  assert.equal(shopInventoryNeedsEnsure([...monthly, festival[0]]), true);

  const shop = fs.readFileSync(path.join(root, 'ui/core/shop.js'), 'utf8');
  const listeners = fs.readFileSync(path.join(root, 'db/listeners.js'), 'utf8');
  assert.match(shop, /await ensureShopItemsListener\(\)/);
  assert.match(shop, /initializeShopTabContent\(\{ allowAutoEnsure: shopItemsReady \}\)/);
  assert.match(listeners, /state\.setCurrentShopItems\([\s\S]*?settleShopItemsReady\(true\)/);
});

test('legacy items without stock count as one copy and sold-out items hide', async () => {
  const {
    shopItemStock,
    isVisibleSeasonalShopItem,
    isVisibleFestivalShopItem,
    nextShopStockAfterPurchase
  } = await loadShopRestock();
  assert.equal(shopItemStock(complete()), 1);
  assert.equal(shopItemStock(complete({ stock: 5 })), 5);
  assert.equal(isVisibleSeasonalShopItem(complete({ stock: 0 })), false);
  assert.equal(isVisibleSeasonalShopItem(complete({ stock: 2 })), true);
  assert.equal(isVisibleFestivalShopItem(complete({ shelf: 'festival', stock: 2 })), true);
  assert.equal(isVisibleSeasonalShopItem(complete({ shelf: 'festival', stock: 2 })), false);
  assert.equal(nextShopStockAfterPurchase(complete({ stock: 5 })), 4);
  assert.equal(nextShopStockAfterPurchase(complete()), 0);
});

test('festival items are ignored by monthly fill and replace', async () => {
  const { planShopRestock, SHOP_RESTOCK_ITEM_COUNT, FESTIVAL_STALL_ITEM_COUNT } = await loadShopRestock();
  const monthly = Array.from({ length: 4 }, (_, index) => complete({
    id: `month-${index}`,
    name: `Month ${index}`,
    price: 12
  }));
  const festival = Array.from({ length: 5 }, (_, index) => complete({
    id: `fest-${index}`,
    name: `Fest ${index}`,
    price: 12,
    shelf: 'festival',
    festivalId: 'halloween-2026'
  }));
  const monthlyPlan = planShopRestock([...monthly, ...festival]);
  assert.equal(monthlyPlan.mode, 'fill');
  assert.equal(monthlyPlan.needed, SHOP_RESTOCK_ITEM_COUNT - 4);
  assert.equal(monthlyPlan.keepIds.length, 4);

  const festivalPlan = planShopRestock([...monthly, ...festival], { shelf: 'festival' });
  assert.equal(festivalPlan.mode, 'replace');
  assert.equal(festivalPlan.targetCount, FESTIVAL_STALL_ITEM_COUNT);
  assert.equal(festivalPlan.needed, FESTIVAL_STALL_ITEM_COUNT);
});

test('functions shop restock stays aligned with the app restock planner', async () => {
  const app = await import('../utils/shopRestock.js');
  const fn = await import('../functions/shop/restock.mjs');
  assert.equal(app.SHOP_RESTOCK_ITEM_COUNT, fn.SHOP_RESTOCK_ITEM_COUNT);
  assert.equal(app.FESTIVAL_STALL_ITEM_COUNT, fn.FESTIVAL_STALL_ITEM_COUNT);
  assert.deepEqual(app.SHOP_STOCK_BY_TIER, fn.SHOP_STOCK_BY_TIER);
  assert.equal(app.shopItemStock({}), 1);
  assert.equal(fn.shopItemStock({}), 1);
  assert.equal(typeof app.shopStallNeedsWork, 'function');
  assert.equal(typeof fn.shopStallNeedsWork, 'function');
  assert.equal(typeof app.shopManagerFieldsFromInput, 'function');
  assert.equal(typeof fn.shopManagerFieldsFromInput, 'function');
  assert.deepEqual(app.SHOP_PRICE_BANDS, fn.SHOP_PRICE_BANDS);
  assert.equal(app.shopStallNeedsWork({ mode: 'replace', needed: 15, targetCount: 15 }), false);
  assert.equal(fn.shopStallNeedsWork({ mode: 'replace', needed: 15, targetCount: 15 }, { forceReplace: true }), true);
});

test('an empty monthly stall plans fifteen kinds and an empty festival stall plans five', async () => {
  const { planShopRestock, SHOP_RESTOCK_ITEM_COUNT, FESTIVAL_STALL_ITEM_COUNT } = await loadShopRestock();
  const emptyMonthly = planShopRestock([]);
  assert.equal(emptyMonthly.mode, 'fill');
  assert.equal(emptyMonthly.needed, SHOP_RESTOCK_ITEM_COUNT);
  assert.deepEqual(emptyMonthly.tiers, { common: 5, rare: 5, legendary: 5 });

  const emptyFestival = planShopRestock([], { shelf: 'festival' });
  assert.equal(emptyFestival.needed, FESTIVAL_STALL_ITEM_COUNT);
  assert.deepEqual(emptyFestival.tiers, { common: 2, rare: 2, legendary: 1 });

  // A sold-out treasure keeps its place: the stall really runs out instead of refilling.
  const soldOut = planShopRestock([complete({ id: 'gone', stock: 0 })]);
  assert.equal(soldOut.needed, SHOP_RESTOCK_ITEM_COUNT - 1);
  assert.deepEqual(soldOut.keepIds, ['gone']);
});

test('a stall sold out to the last treasure needs no refill, and the server planner agrees', async () => {
  const app = await loadShopRestock();
  const fn = await import('../functions/shop/restock.mjs');
  const stall = Array.from({ length: app.SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({
    id: `s-${index}`, name: `S ${index}`, stock: index % 2 ? 0 : 2
  }));
  for (const lib of [app, fn]) {
    const plan = lib.planShopRestock(stall);
    assert.equal(lib.shopStallNeedsWork(plan), false);
    // A manual Restock still brings a fresh stall and retires the sold-out ones on swap.
    assert.equal(lib.shopStallNeedsWork(plan, { forceReplace: true }), true);
  }
  assert.equal(app.shopManagerFieldsFromInput({ name: 'Bell', description: 'Rings.', price: 12, stock: 9 }, { stockMax: () => 4 }).stock, 4);
});

test('Market Manager clamps gold, copies, and names before save', async () => {
  const { shopManagerFieldsFromInput, clampPriceToTier } = await loadShopRestock();
  const fields = shopManagerFieldsFromInput({
    name: '  Harvest Bell  ',
    description: 'A bright classroom chime.',
    price: 90,
    stock: 4
  });
  assert.equal(fields.name, 'Harvest Bell');
  assert.equal(fields.tier, 'legendary');
  assert.equal(fields.stockMax, 1);
  assert.equal(fields.stock, 1);
  assert.equal(clampPriceToTier(12, 'rare'), 35);
  assert.equal(clampPriceToTier(200, 'legendary'), 120);
});

test('shop restock does not wipe a live stall and runs in the background', async () => {
  const economy = fs.readFileSync(path.join(root, 'db/actions/economy.js'), 'utf8');
  const shop = fs.readFileSync(path.join(root, 'ui/core/shop.js'), 'utf8');
  const functions = fs.readFileSync(path.join(root, 'functions/index.js'), 'utf8');

  assert.match(economy, /ensureShopStock\(/);
  assert.match(economy, /setShopRestockBusy\(/);
  assert.match(economy, /handleEnsureShopStock/);
  assert.doesNotMatch(economy, /container\.innerHTML = ''/);
  assert.match(shop, /isVisibleSeasonalShopItem\(/);
  assert.match(shop, /Festival Stall/);
  assert.match(shop, /setShopRestockBusy/);
  assert.match(functions, /exports\.ensureShopStock/);
  assert.match(functions, /exports\.maintainShopStock/);
  assert.match(functions, /exports\.manageShopItem/);
  assert.match(functions, /GCQ_AI_SERVICE_KEY/);
  assert.doesNotMatch(shop, /Restock weaves/);
  assert.doesNotMatch(shop, /Festival Stall weaves itself/);
  const manager = fs.readFileSync(path.join(root, 'ui/core/marketManager.js'), 'utf8');
  assert.match(manager, /New picture/);
  assert.match(manager, /data-market-action="replace"[^\n]*Swap for another/);
  // A listener render skipped while a card is busy must run once the card is free,
  // or New picture keeps showing the old picture.
  assert.match(manager, /renderSkippedWhileBusy = true/);
  assert.match(manager, /showPicture\(card, result\.image\)/);
  // The Market Manager loads the stall itself; it must not depend on the Mystic Market.
  assert.match(manager, /ensureShopItemsListener\(\)/);
  assert.match(fs.readFileSync(path.join(root, 'templates/app/tabs/options.js'), 'utf8'), /data-options-tab="market"/);
});

test('a Restock under way survives a student buying out a treasure', async () => {
  const { planShopRestock, shopStallNeedsWork, SHOP_RESTOCK_ITEM_COUNT } = await loadShopRestock();
  const live = Array.from({ length: SHOP_RESTOCK_ITEM_COUNT - 1 }, (_, index) => complete({
    id: `old-${index}`,
    name: `Old ${index}`
  }));
  const incoming = Array.from({ length: 6 }, (_, index) => complete({
    id: `new-${index}`,
    name: `New ${index}`,
    incoming: true
  }));
  const plan = planShopRestock([...live, ...incoming]);
  assert.equal(plan.mode, 'replace');
  assert.deepEqual(plan.retireIds, []);
  assert.equal(plan.needed, SHOP_RESTOCK_ITEM_COUNT - 6);
  assert.equal(shopStallNeedsWork(plan), true);
});

test('festival treasures stay on the stall when the festival crosses into a new month', async () => {
  const app = await loadShopRestock();
  const fn = await import('../functions/shop/restock.mjs');
  const easterItem = complete({ league: 'A', monthKey: '2027-03', shelf: 'festival', festivalId: 'easter-2027' });
  const scope = { league: 'A', monthKey: '2027-04', festivalId: 'easter-2027' };
  for (const lib of [app, fn]) {
    assert.equal(lib.isCurrentStallItem(easterItem, scope), true);
    assert.equal(lib.isCurrentStallItem(easterItem, { ...scope, festivalId: '' }), false);
    assert.equal(lib.isCurrentStallItem(easterItem, { ...scope, league: 'B' }), false);
    assert.equal(lib.isCurrentStallItem(complete({ league: 'A', monthKey: '2027-03' }), scope), false);
    assert.equal(lib.isCurrentStallItem(complete({ league: 'A', monthKey: '2027-04' }), scope), true);
  }
  const monthly = Array.from({ length: app.SHOP_RESTOCK_ITEM_COUNT }, (_, index) => complete({ id: `m-${index}`, league: 'A', monthKey: '2027-04' }));
  const festival = Array.from({ length: app.FESTIVAL_STALL_ITEM_COUNT }, (_, index) => ({ ...easterItem, id: `f-${index}`, name: `Egg ${index}` }));
  assert.equal(app.shopInventoryNeedsEnsure([...monthly, ...festival], { activeFestivalId: 'easter-2027' }), false);
});

test('the nightly Market restock runs just after Athens midnight', () => {
  const functions = fs.readFileSync(path.join(root, 'functions/index.js'), 'utf8');
  assert.match(functions, /schedule: '10 0 \* \* \*',\s*timeZone: 'Europe\/Athens'/);
});

test('one shared stall per league: shared rows win, old stalls stay with their teacher', async () => {
  const app = await import('../utils/shopRestock.js');
  const fn = await import('../functions/shop/restock.mjs');
  const row = (id, teacherId, over = {}) => ({ id, teacherId, league: 'B', monthKey: '2026-11', shelf: 'seasonal', stock: 3, stockMax: 3, ...over });
  const mine = [row('m1', 'nasos'), row('m2', 'nasos')];
  const theirs = [row('t1', 'eva', { stock: 1 }), row('t2', 'eva')];
  for (const lib of [app, fn]) {
    // Before the server shares the stall, each teacher sees only their own.
    assert.deepEqual(lib.visibleStallItems([...mine, ...theirs], 'nasos').map((r) => r.id), ['m1', 'm2']);
    assert.deepEqual(lib.visibleStallItems([...mine, ...theirs], 'eva').map((r) => r.id), ['t1', 't2']);
    assert.equal(lib.visibleStallItems([...mine, ...theirs], null).length, 4);
    // The stall that sold most becomes the league's.
    assert.equal(lib.pickStallOwner([...mine, ...theirs]), 'eva');
    // Once shared, every teacher of the league sees the same shared rows.
    const shared = theirs.map((r) => ({ ...r, sharedStall: true }));
    assert.deepEqual(lib.visibleStallItems([...mine, ...shared], 'nasos').map((r) => r.id), ['t1', 't2']);
    assert.deepEqual(lib.visibleStallItems([...mine, ...shared], 'eva').map((r) => r.id), ['t1', 't2']);
    // Another league or month is its own stall.
    const other = row('o1', 'nasos', { league: 'A' });
    assert.deepEqual(lib.visibleStallItems([...shared, other], 'nasos').map((r) => r.id), ['t1', 't2', 'o1']);
    assert.equal(lib.stallGroupKey(row('f', 'x', { shelf: 'festival', festivalId: 'xmas-2026' })), 'festival|B|xmas-2026');
  }
});
