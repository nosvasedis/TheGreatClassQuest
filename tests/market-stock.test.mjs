import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCharmSets, CHARM_SETS, charmSetLine, charmSetPayout, charmSetRule, classTierShare, isStallTreasure, leagueRoster, resizedStock, smartStockMax, stallBuyCheck, stallInventoryEntry, stallIsOpenToAll, treasureTier } from '../features/treasureCharmsCore.mjs';
import * as brief from '../functions/shop/brief.mjs';
import { allowanceDayKey, dailyPictureCap, DEFAULT_DAILY_PICTURES, DEFAULT_PREPARE_PICTURES, nextShopMonthKey, pictureCapFor, pictureSlotDecision, preparationTarget, PREPARE_FROM_DAY } from '../functions/shop/prepare.mjs';
import * as cal from '../utils/shopCalendar.js';
import { readFile, readFileSync, ROOT } from './helpers/source.mjs';

describe('Shop brief', () => {
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(rootDir, relativePath), 'utf8');
const utc = (iso) => new Date(iso);

test('the Cloud Functions calendar is an exact copy of the app calendar', () => {
    assert.equal(read('functions/shop/calendar.mjs'), read('utils/shopCalendar.js'));
});

test('every month has a mood, palette, motifs and three collections', () => {
    for (let month = 1; month <= 12; month += 1) {
        const theme = cal.getMonthlyShopThemeForMonth(month);
        assert.ok(theme.mood && theme.palette && theme.season, theme.id);
        assert.ok(theme.motifs.length >= 6, theme.id);
        assert.equal(theme.collections.length, 3, theme.id);
        assert.match(theme.forbidden, /Halloween/, theme.id);
    }
    assert.equal(cal.getMonthlyShopThemeForMonth('2026-10').id, 'october');
});

test('New Year, May Day and End of Year open their own Festival Stalls', () => {
    assert.equal(cal.getActiveFestival(utc('2027-01-10T12:00:00.000Z'))?.id, 'newyear');
    assert.equal(cal.getActiveFestival(utc('2027-01-01T12:00:00.000Z')), null);
    assert.equal(cal.getActiveFestival(utc('2026-12-28T12:00:00.000Z')), null);
    assert.equal(cal.getActiveFestival(utc('2026-04-20T12:00:00.000Z'))?.id, 'mayday');
    assert.equal(cal.getActiveFestival(utc('2026-05-01T12:00:00.000Z'))?.festivalId, 'mayday-2026');
    assert.equal(cal.getActiveFestival(utc('2026-05-02T12:00:00.000Z')), null);
    assert.equal(cal.getActiveFestival(utc('2026-06-15T12:00:00.000Z'))?.id, 'endofyear');
    assert.equal(cal.getActiveFestival(utc('2026-07-01T12:00:00.000Z')), null);
});

test('Easter wins when its window covers May Day (Easter 2027 is 2 May)', () => {
    assert.equal(cal.getOrthodoxEasterDate(2027).toISOString().slice(0, 10), '2027-05-02');
    assert.equal(cal.getActiveFestival(utc('2027-04-25T12:00:00.000Z'))?.id, 'easter');
});

test('every league has its own age profile and young leagues get the sticker look', () => {
    for (const league of ['Pre-Junior', 'Junior A', 'Junior B', 'A', 'B', 'C', 'D']) {
        const profile = brief.shopAgeProfile(league);
        assert.ok(profile.reader && profile.objects && profile.avoid && profile.image, league);
    }
    assert.equal(brief.shopAgeProfile('Pre-Junior').maxWords, 6);
    assert.equal(brief.isYoungShopLeague('Pre-Junior'), true);
    assert.equal(brief.isYoungShopLeague('Junior B'), true);
    assert.equal(brief.isYoungShopLeague('A'), false);
    assert.match(brief.shopAgeProfile('Pre-Junior').image, /sticker/);
    assert.match(brief.shopAgeProfile('D').avoid, /childish/);
    assert.equal(brief.shopAgeProfile('Retired League'), brief.shopAgeProfile('A'));
});

test('the seasonal brief names the age, the collection and the forbidden festival motifs', () => {
    const date = utc('2026-10-03T12:00:00.000Z');
    const theme = brief.stallTheme({ shelf: 'seasonal', monthKey: '2026-10' });
    const collection = theme.collections[1];
    const prompt = brief.buildCatalogBrief({
        league: 'Pre-Junior',
        needed: 15,
        tiers: { common: 5, rare: 5, legendary: 5 },
        theme,
        collection,
        avoidNames: ['Sleepy Owl Lamp'],
        date
    });
    assert.match(prompt, /aged 5-7/);
    assert.match(prompt, /Chestnut Fire/);
    assert.match(prompt, /Do NOT include:.*Halloween/);
    assert.match(prompt, /at most 6 easy words/);
    assert.match(prompt, /5 legendary: 80-120 Gold/);
    assert.match(prompt, /Sleepy Owl Lamp/);
    assert.match(prompt, /start of the month/);
    assert.ok(prompt.length < 8000, 'the proxy trims prompts at 8000 characters');
});

test('the festival brief uses the festival motifs and the right age note', () => {
    const festival = cal.getActiveFestival(utc('2026-10-20T12:00:00.000Z'));
    const theme = brief.stallTheme({ shelf: 'festival', festival });
    const young = brief.buildCatalogBrief({ league: 'Junior A', needed: 5, tiers: { common: 2, rare: 2, legendary: 1 }, theme });
    const older = brief.buildCatalogBrief({ league: 'C', needed: 5, tiers: { common: 2, rare: 2, legendary: 1 }, theme });
    assert.match(young, /Festival Stall for Halloween/);
    assert.match(young, /Nothing scary at all/);
    assert.match(older, /Spooky fun/);
    assert.doesNotMatch(older, /Nothing scary at all/);
});

test('off-season and age-wrong treasures are thrown out', () => {
    const october = brief.stallTheme({ shelf: 'seasonal', monthKey: '2026-10' });
    const reject = (item, league = 'A', theme = october) => brief.shopItemRejection(item, { league, theme });
    assert.match(reject({ name: 'Pumpkin Lantern', desc: 'Glows orange.' }), /off-season/);
    assert.match(reject({ name: 'Tiny Witch Hat', desc: 'For witches.' }), /off-season/);
    assert.match(reject({ name: 'Moss Dagger', desc: 'Sharp and green.' }, 'Junior A'), /age/);
    assert.equal(reject({ name: 'Moss Compass', desc: 'Always points home.' }, 'Junior A'), '');
    assert.match(reject({ name: 'Golden Crown', desc: 'Shines bright.' }), /age/);
    const halloween = brief.stallTheme({ shelf: 'festival', festival: { id: 'halloween', name: 'Halloween' } });
    assert.equal(reject({ name: 'Smiling Pumpkin Lamp', desc: 'A happy glow.' }, 'Pre-Junior', halloween), '');
});

test('tier balancing gives the stall exactly the mix it asked for, priced in band', () => {
    const items = [
        { name: 'A', desc: 'x', tier: 'common', price: 12 },
        { name: 'B', desc: 'x', tier: 'legendary', price: 300 },
        { name: 'C', desc: 'x', tier: '', price: 40 },
        { name: 'D', desc: 'x', tier: 'rare', price: 5 },
        { name: 'E', desc: 'x', tier: 'common', price: NaN }
    ];
    const balanced = brief.balanceTiers(items, { common: 2, rare: 2, legendary: 1 });
    assert.deepEqual(balanced.map((item) => [item.name, item.tier]), [['B', 'legendary'], ['C', 'rare'], ['D', 'rare'], ['A', 'common'], ['E', 'common']]);
    assert.equal(balanced[0].price, 120);
    assert.equal(balanced[1].price, 40);
    assert.equal(balanced[2].price, 35);
    assert.equal(balanced[4].price, 14);
});

test('a fresh stall changes collection; topping up keeps it', () => {
    const theme = brief.stallTheme({ shelf: 'seasonal', monthKey: '2026-10' });
    const current = theme.collections[0].name;
    for (let i = 0; i < 20; i += 1) {
        assert.notEqual(brief.pickCollection(theme, { current }).name, current);
    }
    assert.equal(brief.pickCollection(theme, { current, keep: true }).name, current);
});

test('pictures use the painter look, the league style and the stall colours', () => {
    const prompt = brief.buildImagePrompt(
        { name: 'Chestnut Lantern', desc: 'Warm as a fire.', look: 'small brass lantern holding glowing chestnuts' },
        { league: 'Pre-Junior', palette: 'amber and moss green' }
    );
    assert.match(prompt, /brass lantern/);
    assert.match(prompt, /sticker/);
    assert.match(prompt, /amber and moss green/);
    assert.match(brief.buildImageNegativePrompt('Junior A'), /scary/);
});

test('a full stall is asked for in two mixed batches that fit the proxy answer cap', () => {
    const first = brief.nextTierBatch({ common: 5, rare: 5, legendary: 5 }, 8);
    assert.deepEqual(first, { common: 2, rare: 3, legendary: 3 });
    assert.deepEqual(brief.nextTierBatch({ common: 3, rare: 2, legendary: 2 }, 8), { common: 3, rare: 2, legendary: 2 });
    assert.deepEqual(brief.nextTierBatch({ common: 0, rare: 1, legendary: 0 }, 8), { common: 0, rare: 1, legendary: 0 });
});
});

describe('Shop calendar', () => {
async function loadCalendar() {
  return import('../utils/shopCalendar.js');
}

function utc(iso) {
  return new Date(iso);
}

test('20 Sep 2026 is harvest September with no Halloween festival', async () => {
  const cal = await loadCalendar();
  const date = utc('2026-09-20T12:00:00.000Z');
  const theme = cal.getMonthlyShopTheme(date);
  assert.equal(theme.id, 'september');
  assert.match(theme.prompt, /apples|acorns|notebooks|harvest/i);
  assert.match(theme.forbidden, /Halloween/i);
  assert.equal(cal.getActiveFestival(date), null);
  assert.doesNotMatch(theme.prompt, /Halloween/i);
  assert.match(cal.monthlyShelfPrompt(date), /Do NOT include:.*Halloween/i);
});

test('1 Oct 2026 is autumn woods and Halloween is still closed', async () => {
  const cal = await loadCalendar();
  const date = utc('2026-10-01T12:00:00.000Z');
  const theme = cal.getMonthlyShopTheme(date);
  assert.equal(theme.id, 'october');
  assert.match(theme.prompt, /mushroom|amber|fog|chestnut/i);
  assert.match(theme.forbidden, /Halloween/i);
  assert.equal(cal.getActiveFestival(date), null);
});

test('10 Oct 2026 opens the Halloween Festival Stall', async () => {
  const cal = await loadCalendar();
  const date = utc('2026-10-10T12:00:00.000Z');
  const festival = cal.getActiveFestival(date);
  assert.ok(festival);
  assert.equal(festival.id, 'halloween');
  assert.equal(festival.festivalId, 'halloween-2026');
  assert.equal(cal.getMonthlyShopTheme(date).id, 'october');
});

test('1 Nov 2026 drops Halloween and uses November words', async () => {
  const cal = await loadCalendar();
  const date = utc('2026-11-01T12:00:00.000Z');
  const theme = cal.getMonthlyShopTheme(date);
  assert.equal(theme.id, 'november');
  assert.match(theme.prompt, /chestnut|rain|wool/i);
  assert.match(theme.forbidden, /Halloween/i);
  assert.equal(cal.getActiveFestival(date), null);
});

test('Christmas, Orthodox Easter, and Carnival windows follow the feast helpers', async () => {
  const cal = await loadCalendar();
  assert.equal(cal.getActiveFestival(utc('2026-12-03T12:00:00.000Z'))?.id, 'christmas');
  assert.equal(cal.getActiveFestival(utc('2026-12-25T12:00:00.000Z'))?.id, 'christmas');
  assert.equal(cal.getActiveFestival(utc('2026-12-26T12:00:00.000Z')), null);

  const easter = cal.getOrthodoxEasterDate(2026);
  assert.equal(easter.toISOString().slice(0, 10), '2026-04-12');
  assert.equal(cal.getActiveFestival(utc('2026-03-21T12:00:00.000Z'))?.id, 'easter');
  assert.equal(cal.getActiveFestival(utc('2026-04-12T12:00:00.000Z'))?.id, 'easter');
  assert.equal(cal.getActiveFestival(utc('2026-04-13T12:00:00.000Z')), null);

  const cleanMonday = cal.getCleanMondayYmd(2026);
  assert.deepEqual(cleanMonday, { year: 2026, month: 2, day: 23 });
  assert.equal(cal.getActiveFestival(utc('2026-02-01T12:00:00.000Z'))?.id, 'carnival');
  assert.equal(cal.getActiveFestival(utc('2026-02-23T12:00:00.000Z'))?.id, 'carnival');
  assert.equal(cal.getActiveFestival(utc('2026-02-24T12:00:00.000Z')), null);
});

test('shopMonthKey uses Europe/Athens, not UTC midnight', async () => {
  const cal = await loadCalendar();
  assert.equal(cal.shopMonthKey(utc('2026-09-30T21:30:00.000Z')), '2026-10');
  assert.equal(cal.shopMonthKey(utc('2026-10-31T22:00:00.000Z')), '2026-11');
  assert.equal(cal.shopDateKey(utc('2026-09-20T21:00:00.000Z')), '2026-09-21');
});
});

describe('Shop prepare', async () => {
const root = new URL('../', import.meta.url);
const source = async (path) => (await readFile(new URL(path, root), 'utf8')).replace(/\r\n/g, '\n');

test('next month rolls over the year', () => {
  assert.equal(nextShopMonthKey('2026-11'), '2026-12');
  assert.equal(nextShopMonthKey('2026-12'), '2027-01');
  assert.equal(nextShopMonthKey('nonsense'), '');
});

test('next month is painted only from the 24th', () => {
  assert.equal(preparationTarget({ day: PREPARE_FROM_DAY - 1, monthKey: '2026-11' }), null);
  const target = preparationTarget({ day: PREPARE_FROM_DAY, monthKey: '2026-11' });
  assert.equal(target.monthKey, '2026-12');
  assert.equal(target.briefDate.toISOString(), '2026-12-01T10:00:00.000Z', 'the merchant writes for the 1st of that month');
  assert.equal(preparationTarget({ day: 31, monthKey: '2026-12' }).monthKey, '2027-01');
});

test('no early stall for the summer or for a new school year', () => {
  assert.equal(preparationTarget({ day: 28, monthKey: '2027-06' }), null, 'July');
  assert.equal(preparationTarget({ day: 28, monthKey: '2027-07' }), null, 'August');
  assert.equal(preparationTarget({ day: 28, monthKey: '2027-08' }), null, 'September opens a new year');
  assert.ok(preparationTarget({ day: 28, monthKey: '2027-05' }), 'June still gets one');
});

test('daily cap comes from the env var or the default', () => {
  assert.equal(dailyPictureCap(undefined), DEFAULT_DAILY_PICTURES);
  assert.equal(dailyPictureCap(''), DEFAULT_DAILY_PICTURES, 'an empty env var is not a cap of 0');
  assert.equal(dailyPictureCap('0'), 0, '0 pauses automatic shop pictures');
  assert.equal(dailyPictureCap('abc'), DEFAULT_DAILY_PICTURES);
  assert.equal(dailyPictureCap('40'), 40);
  assert.equal(dailyPictureCap('-3'), DEFAULT_DAILY_PICTURES);
});

test("early painting has a smaller share, so this month's shelf and festivals come first", () => {
  assert.ok(DEFAULT_PREPARE_PICTURES < DEFAULT_DAILY_PICTURES);
  assert.equal(pictureCapFor({}), DEFAULT_DAILY_PICTURES, 'a live stall (seasonal or festival) uses the whole day');
  assert.equal(pictureCapFor({ preparing: true }), DEFAULT_PREPARE_PICTURES);
  assert.equal(pictureCapFor({ preparing: true, dailyValue: '10', prepareValue: '30' }), 10, 'never above the day');
  assert.equal(pictureCapFor({ preparing: true, prepareValue: '0' }), 0, '0 pauses early painting only');
  assert.equal(pictureCapFor({ preparing: false, prepareValue: '0' }), DEFAULT_DAILY_PICTURES);
  // 25 a night from the 24th (5 nights even in a 28-day month) covers 7 leagues x 15 treasures.
  assert.ok(DEFAULT_PREPARE_PICTURES * 5 >= 7 * 15);
});

test('the picture count follows the Workers AI day (UTC), not the Athens day', () => {
  assert.equal(allowanceDayKey(new Date('2026-11-23T23:30:00Z')), '2026-11-23', '01:30 Athens on the 24th');
  assert.equal(allowanceDayKey(new Date('2026-11-24T00:30:00Z')), '2026-11-24');
});

test('automatic pictures stop at the cap; a teacher\'s own picture still goes through', () => {
  assert.deepEqual(pictureSlotDecision({ used: 0, cap: 2 }), { allowed: true, used: 1 });
  assert.deepEqual(pictureSlotDecision({ used: 2, cap: 2 }), { allowed: false, used: 2 });
  assert.deepEqual(pictureSlotDecision({ used: 2, cap: 2, manual: true }), { allowed: true, used: 3 });
  assert.deepEqual(pictureSlotDecision({ used: undefined, cap: 2 }), { allowed: true, used: 1 });
});

test("the shop engine counts every picture; only next month's painting is preparing", async () => {
  const ensure = await source('functions/shop/ensure.js');
  assert.match(ensure, /platform_usage\/shop_pictures_\$\{prepare\.allowanceDayKey\(\)\}/);
  assert.equal((ensure.match(/\{ manual: true \}/g) || []).length, 2, 'New picture and Replace are manual');
  assert.match(ensure, /preparing: Boolean\(context\.briefDate\)/);
  assert.match(ensure, /briefDate: prepare\?\.briefDate \|\| null/, 'only the early seasonal run carries a briefDate');
  assert.match(ensure, /const festival = prepare \? null : calendar\.getActiveFestival\(\)/, 'early painting never touches a festival');
  assert.doesNotMatch(ensure, /painter:/, 'the Market paints with FLUX.2 klein like the rest of the app');
});
});

describe('Shop restock', () => {
const root = path.resolve(ROOT);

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

  const shop = readFileSync(path.join(root, 'ui/core/shop.js'), 'utf8');
  const listeners = readFileSync(path.join(root, 'db/listeners.js'), 'utf8');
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
});

describe('Treasure charms', () => {
const stall = (over = {}) => ({ id: 'x', name: 'Owl Lantern', price: 12, league: 'A', monthKey: '2026-11', shelf: 'seasonal', stockMax: 3, stock: 3, ...over });

const wares = (n, tier, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `${tier}${from + i}`, name: 'T', tier }));

test('relics and Ember keepsakes are not treasures; old entries still have a rarity', () => {
    assert.equal(isStallTreasure({ id: 'leg_luck', name: 'Elixir' }), false);
    assert.equal(isStallTreasure({ id: 'k', name: 'Ember', source: 'ember_oath' }), false);
    assert.equal(treasureTier({ id: 'z', price: 95 }), 'legendary');
    assert.equal(treasureTier({ id: 'old', name: 'Pumpkin' }), 'common');
});

test('charm sets fill by rarity, and treasures with an old spent charm count like any other', () => {
    const inv = [...wares(4, 'common'), ...wares(1, 'rare'), { id: 'leg_luck', name: 'Elixir' }];
    inv[0] = { ...inv[0], charm: 'seat', charmUsedAt: '2026-11-03T09:00:00Z' };
    const sets = buildCharmSets(inv);
    assert.deepEqual(sets.tiers.common, { tier: 'common', need: 3, gold: 3, owned: 4, filled: 1, inSet: 1, toNext: 2 });
    assert.equal(sets.tiers.rare.inSet, 1);
    assert.equal(sets.filled, 1);
    assert.equal(sets.gold, 3);
    assert.equal(charmSetRule('legendary'), '2 Legendary treasures = +12 Gold');
    assert.equal(charmSetLine(sets.tiers.common), '1 of 3 Common treasures, 2 more for +3 Gold');
    assert.equal(buildCharmSets(undefined).gold, 0);
});

test('every full set pays its Gold once', () => {
    let score = {};
    let gold = 0;
    let inv = [];
    [...wares(7, 'common'), ...wares(2, 'rare'), ...wares(4, 'legendary')].forEach((item) => {
        const next = [...inv, item];
        const pay = charmSetPayout(inv, next, score);
        gold += pay.gold;
        score = { charmSetsPaid: pay.paid };
        inv = next;
    });
    assert.equal(gold, 2 * CHARM_SETS.common.gold + CHARM_SETS.rare.gold + 2 * CHARM_SETS.legendary.gold);
    assert.deepEqual(score.charmSetsPaid, { common: 2, rare: 1, legendary: 2 });
    assert.equal(charmSetPayout(inv, inv, score).gold, 0);
});

test('the first payout settles older sets, less what the old Hoard paid', () => {
    const old = [...wares(3, 'common'), ...wares(2, 'rare')]; // sets worth 9; the Hoard paid 8 (rank 2)
    const quiet = charmSetPayout(old, [...old, ...wares(1, 'common', 3)], { hoardRankPaid: 2 });
    assert.equal(quiet.gold, 1);
    assert.deepEqual(quiet.paid, { common: 1, rare: 1, legendary: 0 });
    assert.deepEqual(quiet.tiers, []);
    // The Hoard paid more than the sets are worth: nothing is taken back, and a new set still pays in full.
    const rich = wares(5, 'common');
    const filled = charmSetPayout(rich, [...rich, ...wares(1, 'common', 5)], { hoardRankPaid: 6 });
    assert.equal(filled.gold, 3);
    assert.deepEqual(filled.tiers, ['common']);
    assert.deepEqual(filled.paid, { common: 2, rare: 0, legendary: 0 });
});

test('smart stock follows the league size and keeps rare things rare', () => {
    assert.equal(smartStockMax({ tier: 'common', children: 0 }), null);
    assert.equal(smartStockMax({ tier: 'common', children: 10 }), 2);
    assert.equal(smartStockMax({ tier: 'common', children: 24 }), 3);
    assert.equal(smartStockMax({ tier: 'common', children: 36 }), 4);
    assert.equal(smartStockMax({ tier: 'rare', children: 10 }), 1);
    assert.equal(smartStockMax({ tier: 'rare', children: 36 }), 2);
    assert.equal(smartStockMax({ tier: 'legendary', children: 36 }), 1);
    assert.equal(smartStockMax({ tier: 'legendary', shelf: 'festival', children: 36 }), 2);
    // Before the first sale the league size decides; after it, a resize never takes copies away.
    assert.deepEqual(resizedStock({ stock: 5, stockMax: 5, target: 3 }), { stock: 3, stockMax: 3, sold: 0 });
    assert.deepEqual(resizedStock({ stock: 3, stockMax: 5, target: 2, sold: 2 }), { stock: 3, stockMax: 5, sold: 2 });
    assert.deepEqual(resizedStock({ stock: 2, stockMax: 5, target: 2, sold: 3 }), { stock: 2, stockMax: 5, sold: 3 });
    assert.deepEqual(resizedStock({ stock: 1, stockMax: 2, target: 4, sold: 1 }), { stock: 3, stockMax: 4, sold: 1 });
    assert.equal(resizedStock({ stock: 0, stockMax: 5, target: 3, sold: 5 }).stock, 0);
});

test('league roster counts only the classes that share the stall', () => {
    const roster = leagueRoster(
        [{ id: 'c1', questLevel: 'A' }, { id: 'c2', questLevel: 'A' }, { id: 'c3', questLevel: 'B' }],
        [{ id: 's1', classId: 'c1' }, { id: 's2', classId: 'c1' }, { id: 's3', classId: 'c2' }, { id: 's4', classId: 'c3' }],
        'A'
    );
    assert.equal(roster.children, 3);
    assert.equal(roster.classCount, 2);
    assert.deepEqual(roster.sizes, { c1: 2, c2: 1 });
});

test('class shares are fair by size and every class gets at least one', () => {
    assert.equal(classTierShare({ tierCopies: 5, classSize: 12, children: 24, classCount: 3 }), 3);
    assert.equal(classTierShare({ tierCopies: 5, classSize: 6, children: 24, classCount: 3 }), 2);
    assert.equal(classTierShare({ tierCopies: 5, classSize: 1, children: 30, classCount: 3 }), 1);
    assert.equal(classTierShare({ tierCopies: 5, classSize: 12, children: 12, classCount: 1 }), 5);
    assert.equal(stallIsOpenToAll({ today: '2026-11-24' }), true);
    assert.equal(stallIsOpenToAll({ today: '2026-11-23' }), false);
    assert.equal(stallIsOpenToAll({ shelf: 'festival', today: '2026-12-29', festivalEnd: '2026-12-31' }), true);
    assert.equal(stallIsOpenToAll({ shelf: 'festival', today: '2026-12-20', festivalEnd: '2026-12-31' }), false);
});

test('one class cannot empty a rarity before the others get their turn', () => {
    const legendaries = Array.from({ length: 5 }, (_, i) => stall({ id: `L${i}`, price: 90, tier: 'legendary', stockMax: 1, stock: 1 }));
    const roster = { classIds: ['c1', 'c2', 'c3'], sizes: { c1: 8, c2: 8, c3: 8 }, children: 24, classCount: 3 };
    const owned = (id) => [stallInventoryEntry(legendaries.find((l) => l.id === id), { classId: 'c1' })];
    const inventories = [
        { studentId: 'a', classId: 'c1', inventory: owned('L0') },
        { studentId: 'b', classId: 'c1', inventory: owned('L1') },
        { studentId: 'c', classId: 'c1', inventory: [] },
        { studentId: 'd', classId: 'c2', inventory: [] }
    ];
    const base = { roster, inventories, stallItems: legendaries, today: '2026-11-10' };
    const blocked = stallBuyCheck({ ...base, item: legendaries[2], studentId: 'c', classId: 'c1' });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.label, 'Class share taken');
    assert.equal(stallBuyCheck({ ...base, item: legendaries[2], studentId: 'd', classId: 'c2' }).ok, true);
    // In the last week anything left is open to all.
    assert.equal(stallBuyCheck({ ...base, today: '2026-11-27', item: legendaries[2], studentId: 'c', classId: 'c1' }).ok, true);
    // One legendary per hero per stall, and never two of the same treasure.
    assert.equal(stallBuyCheck({ ...base, item: legendaries[3], studentId: 'a', classId: 'c1' }).ok, false);
    assert.equal(stallBuyCheck({ ...base, item: legendaries[0], studentId: 'a', classId: 'c1' }).label, 'Owned');
});

test('a satchel entry keeps what the fair rules and the charm sets need', () => {
    const entry = stallInventoryEntry(stall({ id: 'f1', price: 40, shelf: 'festival', festivalId: 'christmas-2026' }), { classId: 'c1', source: 'quiz_prize' });
    assert.equal(entry.tier, 'rare');
    assert.equal(entry.festivalId, 'christmas-2026');
    assert.equal(entry.classId, 'c1');
    assert.equal(entry.source, 'quiz_prize');
    assert.equal('charm' in entry, false);
});
});
