import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasLegendaryArt, legendaryArtLive, legendaryArtSvg, legendaryArtUrl } from '../features/legendaryArt.mjs';
import { FESTIVAL_ART_NAMES, festivalArt, MARKET_ICON_NAMES, marketIcon, nestArt, soldSealArt } from '../features/marketIcons.mjs';
import { firstName, goldNeeded, keeperFailLine, keeperGreetingLine, keeperPurchaseLine, keeperWareLine, keeperWelcomeLine, salePercent, sortWareEntries } from '../features/marketKeeperCore.mjs';
import { closedStallSvg, emptyShelfSvg, marketSceneSvg } from '../features/marketScene.mjs';
import { glintSvg, paidSealSvg, parcelVessel, wareFrameSvg } from '../features/parcelArt.mjs';
import { AURORA } from '../features/relicAuroraCore.mjs';
import { FESTIVAL_STALL_LOOKS, festivalCountdown, festivalDaysLeft, renderFestivalStall } from '../ui/core/festivalStall.mjs';
import { getFestivalWindow, SHOP_FESTIVAL_IDS } from '../utils/shopCalendar.js';
import { readFileSync } from './helpers/source.mjs';

describe('Market icons', () => {
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('every Market icon and festival drawing is complete, decorative and safe to repeat on a page', () => {
    const drawings = [...MARKET_ICON_NAMES.map((n) => marketIcon(n)), ...FESTIVAL_ART_NAMES.map((n) => festivalArt(n))];
    for (const svg of drawings) {
        assert.match(svg, /^<svg[^>]*aria-hidden="true"/);
        assert.doesNotMatch(svg, /NaN|undefined|null/);
        assert.doesNotMatch(svg, /\sid="/); // shared ids would clash when an icon appears twice
    }
    assert.equal(new Set(drawings).size, drawings.length);
});

test('the storefront template only asks for icons that exist', () => {
    const asked = [...read('../templates/app/tabs/shop.js').matchAll(/data-mk="([\w-]+)"/g)].map((m) => m[1]);
    assert.ok(asked.length > 0);
    for (const name of asked) assert.ok(MARKET_ICON_NAMES.includes(name), name);
});

test('every parcel has a back, a front and a lid to lift, with no broken numbers', () => {
    const kinds = ['ware', 'legendary', 'familiar'].map(parcelVessel);
    for (const box of kinds) {
        for (const layer of ['back', 'front', 'lid']) {
            assert.match(box[layer], new RegExp(`class="mmp-box__${layer}"`));
            assert.doesNotMatch(box[layer], /NaN|undefined|null/);
            // a fill that names a missing gradient would paint nothing
            for (const [, id] of box[layer].matchAll(/url\(#([\w-]+)\)/g)) assert.ok(box[layer].includes(`id="${id}"`), id);
        }
        const ids = [...Object.values(box).join('').matchAll(/\sid="([\w-]+)"/g)].map((m) => m[1]);
        assert.equal(new Set(ids).size, ids.length);
    }
    assert.equal(new Set(kinds.map((box) => box.front)).size, 3);
    assert.deepEqual(parcelVessel('something new'), parcelVessel('ware'));
    for (const svg of [wareFrameSvg(), paidSealSvg(), glintSvg(), nestArt(), soldSealArt()]) assert.doesNotMatch(svg, /NaN|undefined|null/);
});
});

describe('Market keeper', () => {
test('firstName and goldNeeded', () => {
    assert.equal(firstName('  Eleni Papadopoulou '), 'Eleni');
    assert.equal(firstName(''), 'traveller');
    assert.equal(goldNeeded(12, 30), 18);
    assert.equal(goldNeeded(40, 30), 0);
    assert.equal(goldNeeded(undefined, '15'), 15);
});

test('welcome line is stable for a seed', () => {
    assert.equal(keeperWelcomeLine('7'), keeperWelcomeLine('7'));
    assert.ok(keeperWelcomeLine('x').length > 10);
});

test('greeting reflects hero, voucher, legend, empty purse and reach', () => {
    assert.match(keeperGreetingLine({ studentName: 'Nikos K', gold: 20, isHero: true }), /Hero of the Day, Nikos/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 20, voucherPercent: 50 }), /50% off/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 20, legendLabel: 'Golden Legend', legendDiscount: 10 }), /Golden Legend.*10%/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 0 }), /purse is empty/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 5, affordableCount: 0, totalCount: 9 }), /Nothing is in reach/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 500, affordableCount: 9, totalCount: 9 }), /Everything/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 30, affordableCount: 1, totalCount: 9 }), /1 ware is within/);
    assert.match(keeperGreetingLine({ studentName: 'Nikos', gold: 30, affordableCount: 4, totalCount: 9 }), /4 wares are within/);
});

test('ware lines per state', () => {
    assert.match(keeperWareLine({ name: 'Elixir of Luck', state: 'affordable', finalPrice: 30 }), /Elixir of Luck/);
    assert.match(keeperWareLine({ name: 'Elixir of Luck', state: 'short', finalPrice: 30, gold: 12 }), /Save 18 more/);
    assert.match(keeperWareLine({ name: 'Ember Drake', state: 'owned', kind: 'familiar' }), /One Familiar per hero/);
    assert.match(keeperWareLine({ name: 'Mask', state: 'owned' }), /already own the Mask/);
    assert.match(keeperWareLine({ name: 'Mask', state: 'limit' }), /limit/);
    assert.match(keeperWareLine({ name: 'Mask' }), /Choose a shopper/);
    assert.match(keeperWareLine({ name: 'Ember Drake', state: 'affordable', kind: 'familiar' }), /hatches/);
});

test('purchase and failure lines', () => {
    assert.match(keeperPurchaseLine({ studentName: 'Maria', itemName: 'Quill', soldOut: true }), /last Quill.*Maria/);
    assert.match(keeperPurchaseLine({ studentName: 'Maria', itemName: 'Quill' }), /Maria/);
    assert.match(keeperFailLine('Not enough gold!'), /Not enough gold!/);
    assert.match(keeperFailLine(''), /jammed/);
});

test('sortWareEntries sorts without mutating', () => {
    const input = [
        { name: 'b', price: 20 },
        { name: 'a', price: 20 },
        { name: 'c', price: 5 }
    ];
    assert.deepEqual(sortWareEntries(input).map(e => e.name), ['c', 'a', 'b']);
    assert.deepEqual(sortWareEntries(input, 'price-desc').map(e => e.name), ['a', 'b', 'c']);
    assert.deepEqual(sortWareEntries(input, 'name').map(e => e.name), ['a', 'b', 'c']);
    assert.equal(input[0].name, 'b');
    assert.deepEqual(sortWareEntries(null), []);
});

test('salePercent', () => {
    assert.equal(salePercent(40, 30), 25);
    assert.equal(salePercent(40, 40), 0);
    assert.equal(salePercent(0, 0), 0);
});
});

describe('Market scene', () => {
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every month draws a complete wall without broken numbers, the same each time', () => {
    for (let month = 0; month < 12; month++) {
        const date = new Date(2026, month, 14);
        const svg = marketSceneSvg({ date });
        assert.match(svg, /^\s*<svg[^>]*class="mm-scene"/);
        assert.doesNotMatch(svg, /NaN|undefined|null/);
        assert.equal(svg, marketSceneSvg({ date }));
    }
    assert.notEqual(marketSceneSvg({ date: new Date(2026, 11, 14) }), marketSceneSvg({ date: new Date(2027, 4, 14) }));
});

test('the board, the empty shelf and both closed stalls are decorative drawings', () => {
    for (const svg of [emptyShelfSvg(), closedStallSvg(), closedStallSvg({ summer: true })]) {
        assert.match(svg, /aria-hidden="true"/);
        assert.doesNotMatch(svg, /NaN|undefined/);
    }
    assert.notEqual(closedStallSvg(), closedStallSvg({ summer: true }));
});

test("a treasure's picture spreads its own edges over the niche, and its address cannot break out", async () => {
    const view = read('../ui/core/marketView.mjs');
    const body = view.match(/export function wareSceneMarkup\(src\) \{[\s\S]*?\n\}/)[0].replace('export ', '');
    const escape = view.match(/export function escapeShopHtml\(value\) \{[\s\S]*?\n\}/)[0].replace('export ', '');
    const { cssPicture } = await import('../ui/core/pictureScene.mjs');
    const wareSceneMarkup = new Function('cssPicture', `${escape}\n${body}\nreturn wareSceneMarkup;`)(cssPicture);
    const url = 'https://x.test/o/shop_items%2Fa.png?alt=media&token=1';
    const html = wareSceneMarkup(url);
    assert.ok(html.includes(`--pic:url('${url.replace('&', '&amp;')}')`));
    assert.equal((html.match(/alt=media&amp;token=1/g) || []).length, 2, 'the same address, so one download');
    const nasty = wareSceneMarkup(`a');color:red;x:url("b\\`).match(/style="([^"]*)"/)[1];
    assert.equal(nasty, "--pic:url('a%27%29;color:red;x:url%28%22b%5c')");
    const css = read('../styles/market_wares.css');
    assert.match(css, /border-image: var\(--pic\)/);
    assert.doesNotMatch(css, /mix-blend-mode: multiply/);
});

test('live ledger gold refresh only patches the amount, not the selected row or search input', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('../ui/core/marketShopperLedger.js', import.meta.url), 'utf8');
    const start = source.indexOf('export function refreshLedgerGold()');
    const body = source.slice(start, source.indexOf('\nfunction entries(', start)).replace('export ', '');
    let text = 'old10'; let label = '10 gold'; let writes = 0; const first = { dataset: { value: 'a' }, hidden: true, querySelector: () => ({ getAttribute: () => label, setAttribute: (_, v) => { label = v; }, set innerHTML(v) { text = v; writes++; } }) };
    const panel = { querySelectorAll: () => [first] };
    const run = Function('isOpen', 'openHost', 'HOSTS', 'goldOf', 'GOLD_COIN_HTML', body + ';return refreshLedgerGold;')(() => true, 'till', { till: { panel: () => panel } }, () => 15, 'coin');
    run(); run(); assert.equal(text, 'coin15'); assert.equal(writes, 1); assert.equal(first.hidden, true);
});
});

describe('Festival stall', () => {
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(rootDir, relativePath), 'utf8');
const athensNoon = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 10));

test('every celebration in the calendar has its own stall look', () => {
    for (const id of SHOP_FESTIVAL_IDS) {
        const look = FESTIVAL_STALL_LOOKS[id];
        assert.ok(look, id);
        assert.ok(look.greeting && look.sky.length >= 6, id);
        // every charm is drawn, never an emoji or a missing name
        for (const piece of [look.emblem, ...look.sky.filter((p) => !['confetti', 'snow', 'spark', 'petal'].includes(p))]) {
            assert.ok(FESTIVAL_ART_NAMES.includes(piece), `${id}: ${piece}`);
        }
        assert.match(look.colors.accent, /^#/, id);
        assert.match(read('styles/festival_stall.css'), new RegExp(`data-festival='${id}'`), `${id} dresses the awning`);
    }
});

test('the countdown counts Athens days to the end of the window', () => {
    const halloween = getFestivalWindow('halloween', 2026);
    assert.equal(festivalDaysLeft(halloween, athensNoon(2026, 10, 12)), 19);
    assert.deepEqual(festivalCountdown(halloween, athensNoon(2026, 10, 30)), { value: '1', label: 'day left', last: true, feast: false });
    const lastDay = festivalCountdown(halloween, athensNoon(2026, 10, 31));
    assert.equal(lastDay.label, 'Last day');
    assert.equal(lastDay.feast, true);
    const newYear = getFestivalWindow('newyear', 2027);
    assert.equal(festivalCountdown(newYear, athensNoon(2027, 1, 10)).value, '15');
});

test('the stall keeps the aisle contract and gilds its priciest piece', () => {
    const festival = getFestivalWindow('halloween', 2026);
    const html = renderFestivalStall(festival, [
        { id: 'a', name: 'Pumpkin Lamp', price: 12, stock: 5, description: 'Glows.', image: 'https://x/a.png' },
        { id: 'b', name: 'Music Box', price: 96, stock: 1, description: 'Plays.', image: 'https://x/b.png' }
    ], { now: athensNoon(2026, 10, 12) });
    assert.match(html, /class="mm-aisle mm-aisle--festival mm-fest mm-fest--halloween mm-fest--flutter"/);
    assert.match(html, /data-aisle="festival"/);
    assert.match(html, /id="shop-aisle-festival"/);
    assert.match(html, /mm-aisle__none/);
    assert.equal((html.match(/mm-ware--fest-star/g) || []).length, 1);
    assert.match(html, /data-name="Music Box"[^]*?$/);
    assert.match(html, /19<\/span>\s*<span class="mm-fest__clock-label">days left/);
    assert.match(html, /--fest-accent:#fb923c/);
});

test('a stall still being made shows the marquee with an unpacking note and no shelf', () => {
    const html = renderFestivalStall(getFestivalWindow('christmas', 2026), [], { preparing: true, now: athensNoon(2026, 12, 5) });
    assert.match(html, /is-preparing/);
    assert.match(html, /unpacking the Christmas treasures/);
    assert.doesNotMatch(html, /mm-shelf-grid/);
});

test('names are escaped and the feast day swaps the title for a greeting', () => {
    const html = renderFestivalStall({ ...getFestivalWindow('easter', 2026), name: '<b>Easter</b>' }, [], { now: athensNoon(2026, 4, 12) });
    assert.doesNotMatch(html, /<b>Easter<\/b>/);
    assert.match(html, /Happy Easter!/);
});
});

describe('Legendary art', () => {
const SOLD = ['leg_aurum_silver', 'leg_gilded', 'leg_aurum', 'leg_bulwark', 'leg_glory_banner', 'leg_glory_chalice',
    'leg_glory_crown', 'leg_hourglass', 'leg_pathfinder', 'leg_quill', 'leg_mirror', 'leg_protagonist', 'leg_kindness', 'leg_compassion'];

test('every Legendary Artifact, the retired ones too, has its large and small picture on disk', () => {
    [...SOLD, 'leg_clarity', 'leg_luck', 'leg_banner', 'leg_catalyst'].forEach((id) => {
        assert.ok(hasLegendaryArt(id), id);
        for (const small of [false, true]) assert.ok(existsSync(new URL(legendaryArtUrl(id, { small }))), `${id} small=${small}`);
        assert.match(legendaryArtSvg(id), /^<img class="lg-art" src="[^"]+\.webp" alt="" aria-hidden="true"/);
    });
    ['', 'toString', 'leg_unknown', null].forEach((id) => { assert.equal(legendaryArtSvg(id), ''); assert.equal(legendaryArtLive(id), ''); });
});

test('every relic family has an aurora: live colours, and a still picture for weak computers', () => {
    const families = [...new Set(SOLD.map((id) => /family="([a-z]+)"/.exec(legendaryArtLive(id))[1])), 'retired'];
    assert.deepEqual(families.sort(), Object.keys(AURORA).sort());
    families.forEach((f) => assert.ok(existsSync(new URL(`../assets/relics/aurora-${f}.webp`, import.meta.url)), f));
    assert.doesNotMatch(legendaryArtLive('leg_quill', { still: true }), /relic-aurora/);
    assert.match(legendaryArtLive('leg_quill', { still: true }), /aurora-story/);
});

test('the catalog: five relics, each with forms, every form drawn and priced', async () => {
    const { LEGENDARY_FAMILIES, LEGENDARY_ARTIFACTS, RETIRED_ARTIFACTS, legendaryFamilyVariants } = await import('../features/legendaryCatalog.mjs');
    assert.equal(LEGENDARY_FAMILIES.length, 5);
    const ids = [...LEGENDARY_ARTIFACTS, ...RETIRED_ARTIFACTS].map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length);
    LEGENDARY_FAMILIES.forEach((f) => {
        const forms = legendaryFamilyVariants(f.id);
        assert.ok(forms.length >= 2, f.id);
        forms.forEach((v, i) => {
            assert.ok(hasLegendaryArt(v.id), v.id);
            assert.ok(v.price > 0 && v.form && v.description);
            if (i > 0) assert.ok(v.price >= forms[i - 1].price);
        });
    });
    assert.deepEqual(LEGENDARY_ARTIFACTS.map((a) => a.id).sort(), SOLD.slice().sort());
});

test('every shelf blurb is short enough to show whole on a phone card', async () => {
    const { LEGENDARY_ARTIFACTS } = await import('../features/legendaryCatalog.mjs');
    LEGENDARY_ARTIFACTS.forEach((a) => assert.ok(a.blurb && a.blurb.length <= 62, `${a.id}: ${a.blurb}`));
});
});
