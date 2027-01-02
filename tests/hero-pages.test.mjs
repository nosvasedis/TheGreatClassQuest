import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAttendance, buildLegend, buildSparkline, buildVirtueRose, buildYearMonths, monthBarPercent, withCarriedMonth } from '../features/heroStatsCore.mjs';
import { LEGENDARY_ARTIFACTS } from '../features/legendaryCatalog.mjs';
import { crownStory, joinNames, prodigyHonour, starReasons, yearMonths } from '../features/prodigyYearCore.mjs';
import { buildActiveEffects, buildTrophySatchel, formatTrophyMonth, summarizeSatchel, trophySourceLabel } from '../features/trophyRoomCore.mjs';
import { escStage, formatStageNumber, renderHeroStageBodyHtml, renderHeroStageHtml, stageSatchelTiles } from '../ui/core/heroStageView.mjs';
import { keepsakeDrawing } from '../ui/core/itemArt.mjs';
import { closeUpWordsHtml, pagerHtml, relicMoment, riteLook, sceneHtml, splitKeptPromise, titleHtml } from '../ui/core/itemWindowView.mjs';
import { cssPicture } from '../ui/core/pictureScene.mjs';
import { buildHallOfHeroesHtml, heroNearHtml, honourPlaces, sortHallRows, tallyCrowns, windowHtml } from '../ui/modals/hallOfHeroesView.mjs';
import { prodigyAnnouncement, prodigyBayHtml, prodigyPictures, prodigyYearHtml } from '../ui/modals/prodigyHallView.js';
import { readFileSync } from './helpers/source.mjs';

describe('Hero stage', () => {
const isUsable = (name) => name === 'Elixir of Luck';

const inventory = [
    { name: 'Elixir of Luck', icon: '🍀', description: 'Luck.' },
    { name: 'Crown', icon: '👑', acquiredAt: '2026-09-01' },
    { name: 'Elixir of Luck', icon: '🍀', description: 'Luck.' },
    { name: 'Star-Ember', icon: '⭐', source: 'ember_oath', acquiredAt: '2026-09-20' },
    { name: 'Cloak', icon: '🧥' },
];

test('formatStageNumber rounds to one decimal and survives junk', () => {
    assert.equal(formatStageNumber(12), '12');
    assert.equal(formatStageNumber(12.46), '12.5');
    assert.equal(formatStageNumber(undefined), '0');
    assert.equal(formatStageNumber('abc'), '0');
});

test('stageSatchelTiles puts relic stacks first, marks only relics ready and trims with +N', () => {
    const satchel = buildTrophySatchel(inventory, { isUsable });
    const { tiles, more } = stageSatchelTiles(satchel, { limit: 2 });
    assert.equal(tiles[0].kind, 'relic');
    assert.equal(tiles[0].count, 2);
    assert.equal(tiles[0].ready, true);
    assert.equal(tiles[1].kind, 'keepsake');
    assert.equal(more, 2);
    const all = stageSatchelTiles(satchel, { limit: 3 });
    assert.equal(all.more, 0, 'a lone extra tile is shown, not hidden behind +1');
    assert.equal(all.tiles.find((t) => t.index === 1).ready, false);
    assert.deepEqual(stageSatchelTiles(null), { tiles: [], more: 0 });
});

test('body shows the empty satchel with the first name, escaped', () => {
    const html = renderHeroStageBodyHtml({
        stats: { monthlyStars: 3, totalStars: 40, gold: 12 },
        satchel: stageSatchelTiles(null),
        total: 0,
        firstName: '<b>Ana</b>',
    });
    assert.match(html, /&lt;b&gt;Ana&lt;\/b&gt;'s Satchel/);
    assert.match(html, /Empty for now/);
    assert.doesNotMatch(html, /hs-today/);
});

test('body shows medallions, today, spells, path road and tiles that open the close-up', () => {
    const satchel = buildTrophySatchel(inventory, { isUsable });
    const html = renderHeroStageBodyHtml({
        stats: { monthlyStars: 4, totalStars: 28.5, gold: 121.5, todayStars: 2 },
        path: { icon: '🛡️', name: 'Guardian', title: 'Warden', level: 2, color: '#16a34a',
            progress: { pct: 0.4, toNext: 6, nextLevel: 3, nextTitle: 'Sentinel', reasonLabel: 'Respect' } },
        effects: [{ icon: '🍀', title: 'Elixir of Luck', body: 'Luck waits.' }],
        satchel: stageSatchelTiles(satchel, { limit: 1 }),
        total: satchel.total,
        ready: 2,
    });
    assert.match(html, /data-hs-count="28.5"/);
    assert.match(html, /\+2 today/);
    assert.match(html, /Guardian Path/);
    assert.match(html, /6 more Respect stars to <b>Sentinel<\/b>/);
    assert.match(html, /--pct:0.400/);
    assert.match(html, /data-hs-zoom="0"/);
    assert.match(html, /data-hs-action="vault"[^>]*>\+3</);
    assert.match(html, /Working now/);
    assert.match(html, /5 items/);
    assert.match(html, /2 ready to use/);
    assert.doesNotMatch(html, /data-hs-use/);
});

test('mastered path says so instead of a road', () => {
    const html = renderHeroStageBodyHtml({
        stats: {}, satchel: stageSatchelTiles(null), total: 0,
        path: { icon: '🔮', name: 'Sage', title: 'Archmage', level: 5, progress: { mastered: true } },
    });
    assert.match(html, /Path mastered/);
    assert.doesNotMatch(html, /hs-path-road/);
});

test('stage card escapes names, shows guild once and folds level-up into the Skill Tree button', () => {
    const base = {
        student: { id: 's1', name: 'Zoë "the" <Brave>' },
        stats: { monthlyStars: 1, totalStars: 2, gold: 3 },
        satchel: stageSatchelTiles(null),
        total: 0,
    };
    const plain = renderHeroStageHtml(base);
    assert.ok(plain.includes(escStage(base.student.name)));
    assert.doesNotMatch(plain, /<Brave>/);
    assert.doesNotMatch(plain, /hs-chip--guild|is-levelup|hs-familiar|hs-levelup|hs-drape|hs-path/);
    assert.match(plain, />Skill Tree</);
    assert.doesNotMatch(plain, /Open Satchel/, 'the Satchel peek itself opens the Satchel');

    const rich = renderHeroStageHtml({
        ...base,
        classLabel: '🦊 Foxes',
        path: { icon: '🛡️', name: 'Guardian', title: 'Warden', level: 2, color: '#16a34a' },
        guild: { name: 'Dragon Flame', emoji: '🐉', primary: '#dc2626' },
        pendingSkillChoice: true,
        hasFamiliar: true,
    });
    assert.match(rich, /Level 2 · Warden/);
    assert.match(rich, /--hs-accent:#dc2626/);
    assert.match(rich, /--hs-aura:#16a34a/);
    assert.match(rich, /is-levelup/);
    assert.match(rich, /Level up! Pick a skill/);
    assert.match(rich, /hs-familiar/);
    assert.match(rich, /hs-drape/);
    assert.match(rich, /class="hs-levelup" data-hs-action="skills"/);
    assert.match(rich, /🦊 Foxes/);
    assert.equal((rich.match(/Dragon Flame/g) || []).length, 1);
});
});

describe('Hero stats', () => {
test('year row runs Sep to Jun with archived months, the live month and months ahead', () => {
    const year = buildYearMonths({
        start: new Date(2026, 8, 7),
        end: new Date(2027, 5, 25),
        today: new Date(2026, 10, 4),
        history: { '2026-09': 6, '2026-10': 14.5, '2025-10': 99 },
        currentStars: 2,
    });
    assert.equal(year.months.length, 10);
    assert.deepEqual(year.months.slice(0, 3).map((m) => [m.short, m.state, m.stars]), [['Sep', 'past', 6], ['Oct', 'past', 14.5], ['Nov', 'now', 2]]);
    assert.equal(year.months[9].short, 'Jun');
    assert.equal(year.months[9].state, 'future');
    assert.equal(year.months[9].stars, null);
    assert.equal(year.best.key, '2026-10');
    assert.equal(year.average, 10.3);
    assert.equal(year.yearSum, 22.5);
});

test('year row without a school-year start guesses September around today', () => {
    const year = buildYearMonths({ today: new Date(2027, 1, 10), currentStars: 3 });
    assert.equal(year.months[0].key, '2026-09');
    assert.equal(year.months.find((m) => m.state === 'now').key, '2027-02');
});

test('past months stay unknown while loading, so nothing claims a zero yet', () => {
    const year = buildYearMonths({ start: new Date(2026, 8, 1), today: new Date(2026, 10, 4), currentStars: 5, loaded: false });
    assert.equal(year.months[0].stars, null);
    assert.equal(year.best.key, '2026-11');
    assert.equal(year.average, null);
});

test('a hero with no star yet this month keeps last month from the live counter', () => {
    // Absent all November: October was never archived, the counter still holds it.
    assert.deepEqual(withCarriedMonth({ '2026-09': 7 }, '2026-10', 18.5), { '2026-09': 7, '2026-10': 18.5 });
    assert.deepEqual(withCarriedMonth({ '2026-10': 18.5 }, '2026-10', 3), { '2026-10': 18.5 }, 'an archived page wins');
    assert.deepEqual(withCarriedMonth({ a: 1 }, '', 5), { a: 1 });
});

test('bars: a stub for zero, scaled otherwise, none for months ahead', () => {
    assert.equal(monthBarPercent(null, 10), 0);
    assert.equal(monthBarPercent(0, 10), 4);
    assert.equal(monthBarPercent(5, 10), 50);
    assert.equal(monthBarPercent(0.1, 10), 8);
});

test('virtue rose points the right way and names a clear leader only', () => {
    const rose = buildVirtueRose([
        { key: 'teamwork', stars: 0 }, { key: 'creativity', stars: 1 }, { key: 'respect', stars: 0 }, { key: 'focus', stars: 6 },
    ], { size: 200, radius: 80, floor: 4 });
    const focus = rose.points.find((p) => p.key === 'focus');
    assert.equal(focus.x, 20); // full reach to the left
    assert.equal(focus.y, 100);
    assert.equal(rose.strongest, 'focus');
    const tie = buildVirtueRose([{ key: 'teamwork', stars: 2 }, { key: 'respect', stars: 2 }]);
    assert.equal(tie.strongest, null);
    assert.equal(buildVirtueRose([]).total, 0);
});

test('attendance counts lessons and absences', () => {
    const a = buildAttendance(['03-11-2026', '04-11-2026', '27-10-2026'], ['04-11-2026', '01-01-2026']);
    assert.equal(a.lessons, 3);
    assert.equal(a.absent, 1);
    assert.equal(a.present, 2);
    assert.equal(a.rate, 67);
    assert.equal(buildAttendance([], []).rate, null);
});

test('Hero of the Day legend ladder', () => {
    assert.equal(buildLegend(0).next.key, 'rising');
    assert.equal(buildLegend(0).toNext, 3);
    const four = buildLegend(4);
    assert.equal(four.tier.key, 'rising');
    assert.equal(four.next.key, 'golden');
    assert.equal(four.pct, 0.5);
    assert.equal(buildLegend(12).next, null);
    assert.equal(buildLegend(12).tier.key, 'mythic');
});

test('sparkline skips trials with no percent and draws one line per kind', () => {
    const s = buildSparkline([
        { percent: 50, type: 'test' }, { percent: NaN, type: 'test' }, { percent: 100, type: 'test' }, { percent: 80, type: 'dictation' },
    ], { width: 100, height: 100, pad: 0 });
    assert.equal(s.dots.length, 3);
    assert.equal(s.dots[0].y, 50);
    assert.equal(s.dots[1].y, 0);
    assert.ok(s.lines.test);
    assert.equal(s.lines.dictation, undefined);
});
});

describe('Trophy room', () => {
const USABLE = new Set(['Elixir of Luck', 'Aurum Satchel']);
const isUsable = (name) => USABLE.has(name);

test('formatTrophyMonth reads ISO dates and ignores junk', () => {
    assert.equal(formatTrophyMonth('2026-09-14T10:00:00.000Z'), 'Sep 2026');
    assert.equal(formatTrophyMonth('2026-13-01'), '');
    assert.equal(formatTrophyMonth(''), '');
    assert.equal(formatTrophyMonth(undefined), '');
});

test('trophySourceLabel names where an item came from', () => {
    assert.equal(trophySourceLabel({ source: 'ember_oath' }), 'Oath kept');
    assert.equal(trophySourceLabel({ source: 'quiz_treasure', id: 'leg_luck' }), 'Quiz prize');
    assert.equal(trophySourceLabel({ id: 'leg_banner' }), 'Legendary');
    assert.equal(trophySourceLabel({ id: 'sept_owl', image: 'x.webp' }), 'Mystic Market');
});

test('buildTrophySatchel stacks relics and keeps original indices for Use', () => {
    const inventory = [
        { id: 'leg_luck', name: 'Elixir of Luck', icon: '🍀', description: 'Luck' },
        { id: 'sept_owl', name: 'Autumn Owl', image: 'owl.webp', description: 'An owl', acquiredAt: '2026-09-02T09:00:00Z' },
        { id: 'leg_luck', name: 'Elixir of Luck', icon: '🍀', description: 'Luck' },
        { id: 'ember_1', name: 'Star-Ember', icon: '🌟', source: 'ember_oath', acquiredAt: '2026-09-20T09:00:00Z' },
        { id: 'leg_aurum', name: 'Aurum Satchel', icon: '💰' },
    ];
    const satchel = buildTrophySatchel(inventory, { isUsable });

    assert.equal(satchel.relics.length, 2);
    assert.deepEqual(satchel.relics[0].indices, [0, 2]);
    assert.equal(satchel.relics[0].count, 2);
    assert.equal(satchel.relics[1].name, 'Aurum Satchel');
    assert.equal(satchel.relicCount, 3);

    // Newest treasure first; keepsakes are marked.
    assert.deepEqual(satchel.treasures.map((t) => t.index), [3, 1]);
    assert.equal(satchel.treasures[0].kind, 'keepsake');
    assert.equal(satchel.treasures[0].acquiredLabel, 'Sep 2026');
    assert.equal(satchel.treasures[1].sourceLabel, 'Mystic Market');
    assert.equal(satchel.treasureCount, 2);
    assert.equal(satchel.total, 5);
});

test('buildTrophySatchel puts undated treasures after dated ones, and skips broken rows', () => {
    const satchel = buildTrophySatchel([
        { name: 'Old Shell' },
        null,
        { name: 'New Leaf', acquiredAt: '2026-10-01' },
        { description: 'no name' },
    ], { isUsable });
    assert.deepEqual(satchel.treasures.map((t) => t.name), ['New Leaf', 'Old Shell']);
    assert.equal(satchel.total, 2);
});

test('buildTrophySatchel handles a missing inventory', () => {
    const satchel = buildTrophySatchel(undefined);
    assert.equal(satchel.total, 0);
    assert.deepEqual(satchel.relics, []);
    assert.deepEqual(satchel.treasures, []);
});

test('summarizeSatchel counts items and ready relics', () => {
    assert.deepEqual(summarizeSatchel([{ name: 'Elixir of Luck' }, { name: 'Autumn Owl' }, null], { isUsable }), { total: 2, ready: 1 });
    assert.deepEqual(summarizeSatchel(null, { isUsable }), { total: 0, ready: 0 });
});

test('buildActiveEffects only shows effects that are still working', () => {
    const effects = buildActiveEffects({
        hasGildedEffect: true,
        gloryBannerCharges: 1,
        peerBoonFreeMonthKey: '2026-08',
        aurumVoucherPercent: 50,
        aurumVoucherMonth: '2026-09',
    }, '2026-09');
    assert.deepEqual(effects.map((e) => e.title), ['Gilded Star', 'Pennant of Glory', 'Aurum Satchel']);
    assert.match(effects[1].body, /^1 star left/);
    assert.deepEqual(buildActiveEffects(null, '2026-09'), []);
});
});

describe('Item window', () => {
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const look = riteLook({ kind: 'treasure', tier: 'rare' });

test('a picture paints the whole stage, and its address cannot break out', () => {
    const url = 'https://x.test/o/a%2Fb.png?alt=media&token=1';
    const html = sceneHtml({ kind: 'treasure', image: url }, look);
    assert.match(html, /itw-scene--picture/);
    assert.ok(html.includes(`--pic:url('${url.replace('&', '&amp;')}')`));
    assert.equal(cssPicture(`a');color:red;x:url("b\\`), "url('a%27%29;color:red;x:url%28%22b%5c')");
    assert.doesNotMatch(sceneHtml({ image: '"><script>x' }, look), /<script>/);
});

test('things without a background of their own stand on the stone, drawn by us', () => {
    const none = sceneHtml({ kind: 'treasure', tier: 'rare', icon: '🎁' }, look);
    assert.match(none, /itw-scene--drawn/);
    assert.match(none, /itw-chest/);
    assert.doesNotMatch(none, /🎁/);
    assert.match(sceneHtml({ kind: 'keepsake', image: 'data:image/svg+xml,%3Csvg%3E' }, look), /itw-scene--drawn/);
    for (const { id } of LEGENDARY_ARTIFACTS) assert.match(sceneHtml({ kind: 'relic', id, artId: id }, look), /<span class="lg-live itw-drawing itw-relic"><relic-aurora /, id);
    assert.match(sceneHtml({ kind: 'relic', artId: 'leg_luck' }, look), /itw-drawing/);
    assert.deepEqual(['ember_o1', 'starpath_3_h', 'starpath_8_h', 'starpath_12_h', 'w1'].map(keepsakeDrawing), ['ember', 'charm', 'map', 'astrolabe', '']);
});

test('the words say when a relic can be used', () => {
    const at = (id, about = {}) => relicMoment(id, { guildId: 'g', timers: 1, monthKey: '2026-12', name: 'Ana', ...about });
    for (const { id } of LEGENDARY_ARTIFACTS) assert.equal(at(id).tone, 'ready', id);
    assert.match(at('leg_quill', { count: 3 }).text, /3 uses left/);
    assert.equal(at('leg_hourglass', { timers: 0 }).tone, 'wait');
    assert.equal(at('leg_pathfinder', { mapUsed: true }).tone, 'wait');
    assert.match(at('leg_bulwark', { guildId: '' }).text, /Ana is not in one/);
    assert.equal(at('leg_gilded', { score: { hasGildedEffect: true } }).tone, 'spare');
    const voucher = { aurumVoucherPercent: 25, aurumVoucherMonth: '2026-12' };
    assert.equal(at('leg_aurum_silver', { score: voucher }).tone, 'wait');
    assert.equal(at('leg_aurum', { score: voucher }).tone, 'ready', 'a bigger discount may replace a smaller one');
    assert.equal(at('leg_aurum_silver', { score: { ...voucher, aurumVoucherMonth: '2026-11' } }).tone, 'ready');
});

test('the paper keeps every fact, escapes names and never cuts a long one', () => {
    const info = {
        kind: 'treasure', tier: 'rare', name: '<b>Lamp</b>', kicker: 'Treasure · Rare', owner: 'Ana', ownerWord: 'treasure', description: 'Warm & bright',
        set: { tier: 'rare', need: 2, inSet: 1, filled: 1, toNext: 1 }, tags: [{ icon: 'stall', text: 'Mystic Market' }, { icon: 'calendar', text: 'Found Oct 2026' }], action: null, status: null,
    };
    const html = closeUpWordsHtml(info, { name: 'Ana' });
    for (const part of ['&lt;b&gt;Lamp', 'Treasure · Rare', 'Ana</b>’s treasure', 'Warm &amp; bright', '2 Rare treasures = +6', '1 set filled.', '1 more for the next.', 'Mystic Market', 'Found Oct 2026', '>Back<']) assert.ok(html.includes(part), part);
    assert.doesNotMatch(html, /data-icu="use"/);
    const relic = closeUpWordsHtml({ ...info, set: null, action: { label: 'Use it' } }, null);
    assert.match(relic, /itw-btn--gold" data-icu="use"/);
    assert.match(relic, /Keep it/);
    assert.match(titleHtml('t', 'Counterclockwise Thunderstormwatcher'), /is-longer/);
    assert.doesNotMatch(titleHtml('t', 'Sky Map'), /is-long/);
    assert.equal(pagerHtml(0, 1), '');
    assert.match(pagerHtml(2, 13), /<b>3<\/b> of 13/);
    assert.deepEqual(splitKeptPromise("Kept The Artist's Promise: I draw: daily"), { oath: "The Artist's Promise", promise: 'I draw: daily' });
});

test('the window has only our own signs, and only transform and opacity move', () => {
    for (const file of ['itemWindowView.mjs', 'itemArt.mjs', 'itemCloseUp.js', 'itemUseRite.js']) assert.doesNotMatch(read(`../ui/core/${file}`), /class="fa[sb]? |fa-solid|\p{Extended_Pictographic}/u, file);
    for (const sheet of ['item_window', 'item_closeup', 'item_use']) {
        const css = read(`../styles/${sheet}.css`);
        for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
            assert.match(name, /^(itw|iur)-/);
            assert.deepEqual([...body.matchAll(/([\w-]+):/g)].map((m) => m[1]).filter((p) => !['transform', 'opacity'].includes(p)), [], name);
        }
        assert.doesNotMatch(css, /backdrop-filter|:has\(/);
    }
});

test('snapshot copies and reordered inventories preserve a viewed relic stack or treasure, not the old index', async () => {
    const { itemSelection, findSelection } = await import('../ui/core/itemCloseUpSelection.mjs');
    const { buildTrophySatchel } = await import('../features/trophyRoomCore.mjs');
    const bag = (list) => buildTrophySatchel(list, { isUsable: (name) => name.startsWith('Relic') });
    const a = { id: 'a', name: 'Relic A' }, b = { id: 'b', name: 'Relic B' };
    const p = { id: 'treasure', name: 'Treasure', acquiredAt: '2026-12-01' }, q = { ...p, acquiredAt: '2026-12-02' };
    const old = [a, b, p, q]; const fresh = structuredClone([q, b, p, { ...b, acquiredAt: '2026-12-03' }]);
    assert.equal(findSelection(itemSelection(old, bag(old), 1), fresh, bag(fresh)), 1);
    assert.equal(findSelection(itemSelection(old, bag(old), 2), fresh, bag(fresh)), 2);
    const removed = fresh.filter((i) => i.acquiredAt !== p.acquiredAt);
    assert.equal(findSelection(itemSelection(old, bag(old), 2), removed, bag(removed)), -1);
    const noFirstB = fresh.filter((i) => i !== fresh[1]);
    assert.equal(findSelection(itemSelection(old, bag(old), 1), noFirstB, bag(noFirstB)), 2);
});

test('a replaced portrait must not produce a wardrobe celebration or discard tried choices', async () => {
    const source = read('../ui/core/heroWardrobeStall.js');
    const start = source.indexOf('async function wear()');
    const body = source.slice(start, source.indexOf('async function make()', start)).replace("await import('../../features/heroForge/heroClothes.js')", '({ wearHero: save })');
    const create = Function('save', 'paintRoom', 'showToast', 'inMirror', 'quietly', "let shopper='a', tried=new Map([['hat','hat:owl']]), busy=false;" + body + ';return {wear, tried: () => tried.size, busy: () => busy};');
    const acts = []; const errors = [];
    const fixture = create(async () => false, (opt) => acts.push(opt?.act), (...args) => errors.push(args), () => ({ own: {}, hero: {} }), () => () => {});
    await fixture.wear(); assert.equal(fixture.tried(), 1); assert.equal(fixture.busy(), false); assert.ok(!acts.includes('spin>proud')); assert.equal(errors.length, 1);
});
});

describe('Hall of heroes', () => {
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const TIERS = [[10, 'mythic', 'Mythic Legend', 15, null], [5, 'golden', 'Golden Legend', 10, 10], [3, 'rising', 'Rising Legend', 5, 5], [0, 'none', 'Future Legend', 0, 3]];
const tierOf = (n) => { const [minWins, key, label, extraDiscount, nextThreshold] = TIERS.find(([min]) => n >= min); return { minWins, key, label, extraDiscount, nextThreshold }; };
const row = (name, wins, day = 1, extra = {}) => ({ student: { id: name.toLowerCase(), name, ...extra }, wins, tier: tierOf(wins), nextThreshold: tierOf(wins).nextThreshold, latestDate: wins ? new Date(2026, 10, day) : null });
const count = (html, text) => html.split(text).length - 1;
const timeOf = (log) => { const [d, m, y] = log.date.split('-').map(Number); return new Date(y, m - 1, d); };

test('crowns are counted by id, then by name; the class team and children who left belong to nobody', () => {
    const students = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Ben' }];
    const { byId, elsewhere } = tallyCrowns([
        { id: '1', heroStudentId: 'a', hero: 'Old Name', date: '02-11-2026', title: 'One' },
        { id: '2', hero: ' ben ', date: '03-11-2026', pageStatus: 'awaiting' },
        { id: '3', heroStudentId: 'a', hero: 'Anna', date: '09-11-2026', title: 'Three' },
        { id: '4', hero: 'The Class Team', date: '10-11-2026' },
        { id: '5', heroStudentId: 'gone', hero: 'Gus', date: '11-11-2026' },
    ], students, timeOf);
    assert.deepEqual(byId.get('a').map((c) => c.id), ['3', '1'], 'newest first');
    assert.deepEqual(byId.get('b').map((c) => [c.id, c.blank]), [['2', true]]);
    assert.equal(elsewhere, 2);
});

test('a page without a readable date still counts as a crown', () => {
    const { byId } = tallyCrowns([{ id: '1', heroStudentId: 'a', date: 'x' }, { id: '2', heroStudentId: 'a', date: 'y' }], [{ id: 'a', name: 'Anna' }], (l) => (l.date === 'x' ? null : new Date(NaN)));
    assert.equal(byId.get('a').length, 2);
    assert.doesNotThrow(() => heroNearHtml({ ...row('Anna', 2), crowns: byId.get('a') }, { tierOf }));
});

test('equal crowns share a place, and a crowd at the top makes no podium', () => {
    const places = (...wins) => [...honourPlaces(wins.map((w, i) => row(`H${i}`, w))).values()];
    assert.deepEqual(places(6, 3, 3, 1, 0), [1, 2, 2]);
    assert.deepEqual(places(2, 2, 1, 1), [1, 1]);
    assert.deepEqual(places(2, 2, 2, 2), []);
    assert.deepEqual(places(5, 1, 1, 1, 1), [1]);
    assert.deepEqual(places(0, 0), []);
    assert.deepEqual(sortHallRows([row('Old', 2, 1), row('New', 2, 9), row('Top', 3, 1)]).map((r) => r.student.name), ['Top', 'New', 'Old']);
});

test('one crown lights one pane, never more than the ten there are', () => {
    const lit = (n) => count(windowHtml(row('Anna', n), { paneByPane: true }), 'hoh-lit--pane');
    assert.deepEqual([0, 1, 4, 10, 14].map(lit), [0, 1, 4, 10, 10]);
    assert.ok(!windowHtml(row('Anna', 0)).includes('hoh-spill'), 'clear glass throws no colour');
    assert.ok(!/url\(#hoh-undefined|NaN/.test(windowHtml(row('Anna', 3, 1, { guildId: 'constructor' }))), 'an unknown guild wears the diary colours');
});

test('every child has a window: crowned or waiting, with or without a picture', () => {
    const rows = [row('Anna', 6, 3), row('Ben', 3, 2), row('Cleo', 1, 9), row('Dora', 0), row('Eli', 0)];
    const html = buildHallOfHeroesHtml(rows, 11, { tierOf, elsewhere: 1 });
    assert.equal(count(html, 'class="hoh-hero '), 5);
    for (const text of ['<b>11</b> crowns given', '<b>3</b> heroes crowned', '<b>2</b> still waiting', 'First', 'Second', 'Waiting for their first crown', 'Golden Legend', '10% off in the Market',
        '4 more to <b>Mythic Legend</b>', 'Last crowned 9 Nov', 'Newest crown: <b>Cleo</b>', '3 crowns · Rising Legend · 5% off', '5 crowns · Golden Legend · 10% off', '10 crowns · Mythic Legend · 15% off', '1 crown went to the whole class']) {
        assert.ok(html.includes(text), text);
    }
    assert.equal(count(html, 'hoh-newest"'), 1, 'one newest crown');
});

test('Pre-Junior: one wall in ABC order, no places and no ranks', () => {
    const html = buildHallOfHeroesHtml([row('Zoe', 5), row('Anna', 0), row('Ben', 1)], 6, { early: true, tierOf });
    assert.deepEqual([...html.matchAll(/class="hoh-name">([^<]+)/g)].map((m) => m[1]), ['Anna', 'Ben', 'Zoe']);
    assert.ok(!/Legend|hoh-place|more to|Waiting for/.test(html));
    assert.ok(!/Legend|hoh-ladder/.test(heroNearHtml({ ...row('Zoe', 5), crowns: [] }, { early: true, tierOf })));
});

test('no crowns yet, and a class without children', () => {
    const html = buildHallOfHeroesHtml([row('Anna', 0), row('Ben', 0)], 0, { tierOf });
    assert.ok(html.includes('Every window is ready for its first colour'));
    assert.equal(count(html, 'class="hoh-hero '), 2);
    assert.ok(buildHallOfHeroesHtml([], 0, { tierOf }).includes('This class has no heroes yet'));
});

test('names and titles are escaped, and a page button knows its month', () => {
    const bad = { ...row('<img src=x>', 1), crowns: [{ id: 'p"1', date: new Date(2026, 8, 14), title: '<b>Hi</b>' }] };
    const html = buildHallOfHeroesHtml([bad], 1, { tierOf }) + heroNearHtml(bad, { tierOf });
    assert.ok(!html.includes('<img src=x>') && !html.includes('<b>Hi</b>'));
    assert.ok(html.includes('data-hoh-page="p&quot;1" data-month="09-2026"'));
    assert.ok(!heroNearHtml(bad, { tierOf, canOpenPages: false }).includes('data-hoh-page'));
});

test('the discounts on the wall are the ones the Market gives', () => {
    const source = read('utils.js').match(/export (function getHeroLegendTierInfo\([\s\S]*?\n\})/)[1];
    const market = new Function(`${source}; return getHeroLegendTierInfo;`)();
    for (let wins = 0; wins <= 12; wins++) {
        const { key, label, extraDiscount, nextThreshold } = market(wins), wall = tierOf(wins);
        assert.deepEqual([key, label, extraDiscount, nextThreshold], [wall.key, wall.label, wall.extraDiscount, wall.nextThreshold], `${wins} crowns`);
    }
});

test('a failed read is an error, never a year without crowns', () => {
    assert.match(read('ui/modals/hallOfHeroes.js'), /fetchAdventureLogsForMonth\(classId, y, m, \{ throwOnError: true \}\)/);
    const queries = read('db/queries.js');
    assert.match(queries.slice(queries.indexOf('export async function fetchAdventureLogsForMonth')), /catch \(error\) \{[\s\S]{0,160}if \(options\.throwOnError\) throw error;/);
});
});

describe('Prodigy hall view', () => {
const winner = (id, name, extra = {}) => ({ id, name, avatar: '', stars: 12, stats: { count3: 2, uniqueReasons: 4, academicAvg: 0 }, ...extra });
const may = { key: '2026-05', month: 4, name: 'May', label: 'May 2026' };
const scene = (winners, extra = {}) => ({
    month: may, light: 'day', variant: winners.length ? 'crowned' : 'quiet', winners, ranked: winners, logs: [],
    crownsById: new Map(), inventoryById: new Map(), growth: false, trialsKnown: true, ...extra
});
const count = (html, re) => (html.match(re) || []).length;

test('every month has a view, a garland and an arch in each light', () => {
    for (let month = 0; month < 12; month += 1) {
        const night = prodigyPictures(month, 'twilight');
        assert.match(night.land, /realm-[a-z]+-night\.avif$/);
        assert.match(night.garland, /garland-[a-z]+-night\.avif$/);
        assert.match(prodigyPictures(month, 'dawn').bay, /bay-golden\.avif$/);
    }
});

test('one winner: frame, facts, reasons, crowns and treasures', () => {
    const html = prodigyBayHtml(scene([winner('a', 'Maria')], {
        logs: [{ studentId: 'a', reason: 'teamwork', stars: 3 }, { studentId: 'b', reason: 'respect', stars: 3 }],
        crownsById: new Map([['a', [{ name: 'March', isHere: false }, { name: 'May', isHere: true }]]]),
        inventoryById: new Map([['a', [{ id: 'x', name: 'Orb', icon: '🔮' }, { id: 'x', name: 'Orb', icon: '🔮' }]]])
    }));
    assert.match(html, /Prodigy of May 2026/);
    assert.equal(count(html, /<figure /g), 1);
    assert.match(html, /Teamwork/);
    assert.doesNotMatch(html, /Respect/, 'another hero’s praise stays out');
    assert.match(html, /Crowned 2 times this year/);
    assert.match(html, /Orb ×2/);
    assert.doesNotMatch(html, /🔮|class="fa/, 'only our own drawings');
});

test('co-prodigies each get a frame and a story, and names are escaped', () => {
    const html = prodigyBayHtml(scene([winner('a', '<b>Ann</b>'), winner('b', 'Ben'), winner('c', 'Chris')]));
    assert.match(html, /Co-Prodigies of May 2026/);
    assert.match(html, /--n:3/);
    assert.equal(count(html, /<figure /g), 3);
    assert.equal(count(html, /class="pgy-co"/g), 3);
    assert.match(html, /&lt;b&gt;Ann&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>Ann/);
});

test('a letter portrait keeps the way to the hero’s own page', () => {
    assert.match(prodigyBayHtml(scene([winner('a', 'Maria')])), /<span[^>]*="a"[^>]*class="pgy-face pgy-letter"/);
});

test('Pre-Junior classes see no numbers', () => {
    const html = prodigyBayHtml(scene([winner('a', 'Maria', { stats: { count3: 2, uniqueReasons: 4, academicAvg: 93 } })], {
        growth: true, logs: [{ studentId: 'a', reason: 'teamwork', stars: 3 }], crownsById: new Map([['a', [{ name: 'April' }, { name: 'May', isHere: true }]]])
    }));
    const story = html.slice(html.indexOf('pgy-story')).replace(/<[^>]+>/g, ' ').replace('May 2026', '');
    assert.doesNotMatch(story, /\d/);
});

test('empty months say why, and a month that could not be read offers another try', () => {
    assert.match(prodigyBayHtml(scene([])), /A quiet month/);
    assert.match(prodigyBayHtml(scene([], { variant: 'no-stars' })), /No crown this month/);
    assert.match(prodigyBayHtml(scene([], { variant: 'new-year' })), /first crown is waiting/);
    assert.match(prodigyBayHtml(scene([], { variant: 'unread' })), /data-prodigy-retry/);
    assert.equal(prodigyAnnouncement(scene([winner('a', 'Ann'), winner('b', 'Ben')])), 'May 2026: Ann and Ben, Co-Prodigies');
});

test('the year row: finished months open, the live month and those ahead do not', () => {
    const month = (key, at, state, winners = []) => ({ key, month: at, short: key, label: key, state, winners });
    const html = prodigyYearHtml([
        month('Sep', 8, 'crowned', [winner('a', 'Maria')]), month('Oct', 9, 'crowned', [winner('a', 'A'), winner('b', 'B'), winner('c', 'C')]),
        month('Nov', 10, 'empty'), month('Dec', 11, 'unread'), month('Jan', 0, 'live'), month('Feb', 1, 'ahead')
    ], { currentKey: 'Oct' });
    assert.equal(count(html, /data-prodigy-month=/g), 4);
    assert.match(html, /data-prodigy-month="Oct" aria-current="true"/);
    assert.match(html, /\+1</);
    assert.match(html, /Jan: still being earned/);
    assert.match(html, /Feb: still to come/);
});
});

describe('Prodigy year', () => {
const hero = (id, stars, stats = {}) => ({ id, name: id, stars, stats });

test('the year runs from its first month to June and tells what each month is', () => {
    const months = yearMonths({
        start: new Date(2026, 8, 1), latest: new Date(2026, 10, 1),
        outcomes: new Map([['2026-09', { status: 'read', winners: [hero('a', 3)] }], ['2026-10', { status: 'read', winners: [] }], ['2026-11', { status: 'unread', winners: [] }]])
    });
    assert.equal(months.length, 10);
    assert.deepEqual(months.map((m) => m.state).slice(0, 5), ['crowned', 'empty', 'unread', 'live', 'ahead']);
    assert.equal(months.at(-1).key, '2027-06');
    assert.equal(months[0].short, 'Sep');
});

test('a brand-new year has its first month live, and summer months are added only when reached', () => {
    assert.equal(yearMonths({ start: new Date(2026, 8, 1) })[0].state, 'live');
    const late = yearMonths({ start: new Date(2026, 8, 1), latest: new Date(2027, 6, 1) });
    assert.equal(late.at(-1).key, '2027-08');
    assert.deepEqual(yearMonths({ start: null }), []);
});

test('reasons are added up, most Stars first', () => {
    const rows = starReasons([{ reason: 'respect', stars: 1 }, { reason: 'teamwork', stars: 2 }, { reason: 'respect', stars: 3 }, { reason: '', stars: 5 }]);
    assert.deepEqual(rows.map((r) => [r.key, r.stars]), [['respect', 4], ['teamwork', 2]]);
});

test('the story tells what decided the crown', () => {
    const say = (winners, ranked, extra) => crownStory({ winners, ranked, monthName: 'May', ...extra });
    const a = hero('Ann', 9, { count3: 2, count2: 1 });
    assert.match(say([a], [a, hero('Ben', 7)]), /9 Stars in May, the most in the class/);
    assert.match(say([a], [a, hero('Ben', 9, { count3: 1 })]), /very close.*more big awards/);
    assert.match(say([a], [a, hero('Ben', 9, { count3: 2, count2: 0 })]), /more awards of 2 Stars/);
    assert.match(say([a, hero('Ben', 9)], [a]), /^Both earned 9 Stars/);
    assert.doesNotMatch(say([a], [a], { growth: true }), /\d/);
    assert.equal(joinNames(['A', 'B', 'C']), 'A, B and C');
});

test('honours follow the written work, and say nothing about a month no longer kept', () => {
    assert.equal(prodigyHonour(90).title, 'Ancient Sage');
    assert.equal(prodigyHonour(71).title, 'Learned Hero');
    assert.equal(prodigyHonour(0).title, 'Heroic Spirit');
    assert.equal(prodigyHonour(0, false), null);
});
});
