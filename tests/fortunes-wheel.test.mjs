import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as core from '../features/fortuneWheelCore.mjs';
import * as view from '../features/fortuneWheelView.mjs';
import { readFileSync, ROOT } from './helpers/source.mjs';

// Fortune's Wheel rules and markup that live outside the DOM glue (features/fortuneWheelCore.mjs,
// features/fortuneWheelView.mjs). The wheel module itself needs Firebase, so it is read as text.
describe('Fortune wheel', () => {
const TAU = Math.PI * 2;
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

// ─── Small words and numbers ───

test('number and word helpers', () => {
  assert.equal(core.round2(1.005 + 0.0049), 1.01);
  assert.equal(core.round2('x'), 0);
  assert.equal(core.ordinal(1), '1st');
  assert.equal(core.ordinal(2), '2nd');
  assert.equal(core.ordinal(3), '3rd');
  assert.equal(core.ordinal(4), '4th');
  assert.equal(core.pctText(0.15), '+15%');
  assert.equal(core.pctText(undefined), '+0%');
  assert.equal(core.heroWord(1), 'hero');
  assert.equal(core.heroWord(0), 'heroes');
  assert.equal(core.heroWord(5), 'heroes');
  assert.equal(core.per(2.456), '2.46');
  assert.equal(core.fmtDelta(3), '+3');
  assert.equal(core.fmtDelta(-2.5), '−2.5');
  assert.equal(core.fmtDelta(0), '0');
});

test('shuffleArray keeps every item and works in place; spinWheel stays in range', () => {
  const a = [1, 2, 3, 4, 5, 6];
  assert.equal(core.shuffleArray(a), a);
  assert.deepEqual([...a].sort(), [1, 2, 3, 4, 5, 6]);
  const seen = new Set();
  for (let i = 0; i < 400; i += 1) {
    const w = core.spinWheel(20);
    assert.ok(Number.isInteger(w) && w >= 0 && w < 20);
    seen.add(w);
  }
  assert.ok(seen.size > 10, 'every wedge can win');
  assert.equal(core.spinWheel(1), 0);
});

// ─── Colour ───

test('colour helpers: luminance, hex and mixing, with bad input', () => {
  assert.equal(core.luminance('#ffffff'), 0.299 + 0.587 + 0.114);
  assert.equal(core.luminance('#000000'), 0);
  assert.equal(core.luminance('nope'), 0);
  assert.equal(core.luminance(undefined), 0);
  assert.deepEqual(core.hexToRgb('#ff8000'), { r: 255, g: 128, b: 0 });
  assert.deepEqual(core.hexToRgb('#fff'), { r: 0, g: 0, b: 0 });
  assert.equal(core.mixHex('#000000', '#ffffff', 0), 'rgb(0, 0, 0)');
  assert.equal(core.mixHex('#000000', '#ffffff', 1), 'rgb(255, 255, 255)');
  assert.equal(core.mixHex('#000000', '#ffffff', 0.5), 'rgb(128, 128, 128)');
});

// ─── Wedge look and wheel geometry ───

test('wedgeLook: the Envoy\'s mischief wears the storm\'s colours, its gifts keep their own', () => {
  assert.equal(core.wedgeLook({ rarity: 'envoy', harsh: true }), 'storm');
  assert.equal(core.wedgeLook({ rarity: 'envoy' }), 'envoy');
  assert.equal(core.wedgeLook({ rarity: 'rare', harsh: true }), 'rare');
  assert.equal(core.wedgeLook(null), undefined);
});

test('wheelCacheKey changes with the wedges, the guild colours and the size', () => {
  const segs = [{ label: 'A', rarity: 'common', emoji: '⭐' }, { label: 'B', rarity: 'mythic', emoji: '👑', isPrismatic: true, paletteIndex: 2 }];
  const guild = { primary: '#111111', secondary: '#222222', glow: '#333333' };
  const key = core.wheelCacheKey(segs, guild, 600);
  assert.equal(key, '600|A:common:⭐:0:0|B:mythic:👑:2:1#g:#111111:#222222:#333333');
  assert.notEqual(core.wheelCacheKey(segs, guild, 700), key);
  assert.notEqual(core.wheelCacheKey(segs, { ...guild, glow: '#444444' }, 600), key);
  assert.notEqual(core.wheelCacheKey([segs[1], segs[0]], guild, 600), key);
  assert.equal(core.wheelCacheKey([], null, 10), '10#g:::');
});

test('wheelRadius leaves room for the rim', () => {
  near(core.wheelRadius(1000), 500 - 52);
  near(core.wheelRadius(100), 50 - 10); // the rim is at least 10px
});

test('spinTarget: the winner ends up under the pointer, from any start', () => {
  for (const count of [8, 20]) {
    for (let winner = 0; winner < count; winner += 1) {
      for (const start of [0, 1.3, -2.2, 40]) {
        const { base, normalizedTarget } = core.spinTarget(winner, count, start);
        assert.ok(base >= 0 && base < TAU);
        assert.ok(normalizedTarget >= 0 && normalizedTarget < TAU);
        // after turning by base + normalizedTarget (plus whole turns) the pointer sits on the winner's wedge
        assert.equal(core.pointerSegmentIndex(base + normalizedTarget + 5 * TAU, count), winner, `winner ${winner}/${count} from ${start}`);
      }
    }
  }
});

test('spinAngleAt: winds back, eases out to the full travel, and rolls back from an overshoot', () => {
  const segAngle = TAU / 20;
  const plain = { segAngle, windUp: 0.07, rollback: 0, travel: 50, overshoot: 0 };
  near(core.spinAngleAt(0, plain), 0);
  assert.ok(core.spinAngleAt(0.035, plain) < 0, 'the wind-up goes backwards');
  near(core.spinAngleAt(0.035, plain), -segAngle * 0.7);
  near(core.spinAngleAt(1, plain), 50);
  let last = -Infinity;
  for (let t = 0.07; t <= 1; t += 0.05) {
    const v = core.spinAngleAt(t, plain);
    assert.ok(v >= last, 'never goes back after the wind-up');
    last = v;
  }
  const miss = { segAngle, windUp: 0.07, rollback: 0.13, travel: 50, overshoot: 0.6 * segAngle };
  near(core.spinAngleAt(1, miss), 50);
  assert.ok(core.spinAngleAt(0.87, miss) > 50, 'it creeps past the wedge first');
});

test('pointerSegmentIndex wraps around the wheel in both directions', () => {
  assert.equal(core.pointerSegmentIndex(0, 4), 3);
  assert.equal(core.pointerSegmentIndex(-Math.PI / 2 - 0.01, 4), 0);
  assert.equal(core.pointerSegmentIndex(-TAU - Math.PI / 2 - 0.01, 4), 0);
  for (let i = 0; i < 100; i += 1) {
    const idx = core.pointerSegmentIndex((i - 50) * 0.77, 20);
    assert.ok(idx >= 0 && idx < 20);
  }
});

test('legendCounts counts by rarity in the legend order, and Envoy mischief is its own "toll"', () => {
  const segs = [
    { rarity: 'storm' }, { rarity: 'omen' }, { rarity: 'common' }, { rarity: 'common' },
    { rarity: 'envoy', harsh: true }, { rarity: 'envoy' }, { rarity: 'envoy', harsh: true },
  ];
  assert.deepEqual(core.legendCounts(segs), [
    { key: 'omen', count: 1 }, { key: 'common', count: 2 }, { key: 'storm', count: 1 }, { key: 'envoy', count: 1 }, { key: 'toll', count: 2 },
  ]);
  assert.deepEqual(core.legendCounts([]), []);
});

// ─── The hero ledger ───

test('markLedger adds up per hero, lists artifacts, flags spared, and ignores bad calls', () => {
  const ctx = { ledger: new Map() };
  core.markLedger(ctx, 'h1', { glory: 1.256 });
  core.markLedger(ctx, 'h1', { glory: 2, gold: 10, stars: 1 });
  core.markLedger(ctx, 'h1', { artifact: { icon: '🎒', name: 'Map' } });
  core.markLedger(ctx, 'h2', { spared: true });
  assert.deepEqual(ctx.ledger.get('h1'), { id: 'h1', glory: 3.26, gold: 10, stars: 1, artifacts: [{ icon: '🎒', name: 'Map' }] });
  assert.equal(ctx.ledger.get('h2').spared, true);
  core.markLedger(ctx, '', { glory: 5 });
  core.markLedger({}, 'h3', { glory: 5 });
  core.markLedger(null, 'h3', { glory: 5 });
  assert.equal(ctx.ledger.size, 2);
});

test('noteStarWind separates the Tailwind\'s share from the star\'s own Glory', () => {
  const ctx = { windOut: {} };
  assert.equal(core.noteStarWind(ctx, 'h1', { totalGloryDelta: 1.25, windGlory: 0.25 }), 1);
  assert.deepEqual(ctx.windOut, { h1: 0.25 });
  assert.equal(core.noteStarWind(ctx, 'h1', { totalGloryDelta: 1, windGlory: 0.1 }), 0.9);
  assert.deepEqual(ctx.windOut, { h1: 0.35 });
  assert.equal(core.noteStarWind(ctx, 'h2', { totalGloryDelta: 1 }), 1);
  assert.equal(core.noteStarWind(ctx, 'h2', undefined), 0);
  assert.equal(core.noteStarWind({}, 'h2', { totalGloryDelta: 2, windGlory: 1 }), 1, 'no windOut: nothing recorded, no crash');
  assert.equal(core.noteStarWind(ctx, 'h2', { totalGloryDelta: 1, windGlory: -3 }), 1, 'a negative wind is ignored');
});

test('buildLedgerRows keeps only heroes still on the roster and adds guild and name', () => {
  const ledger = new Map([
    ['a', { id: 'a', glory: 1 }], ['gone', { id: 'gone', glory: 2 }], ['c', { id: 'c', gold: 5 }],
  ]);
  const rows = core.buildLedgerRows(ledger, [{ id: 'a', guildId: 'g1', name: 'Ann' }, { id: 'c' }]);
  assert.deepEqual(rows, [
    { id: 'a', glory: 1, guildId: 'g1', name: 'Ann' },
    { id: 'c', gold: 5, guildId: null, name: 'Hero' },
  ]);
  assert.deepEqual(core.buildLedgerRows(null, null), []);
});

test('gloryByGuildOf adds Glory and Tailwind per guild and skips heroes with no Glory', () => {
  const rows = [
    { guildId: 'g1', glory: 2, wind: 0.5 }, { guildId: 'g1', glory: 1 }, { guildId: 'g2', glory: -3 },
    { guildId: 'g3', glory: 1 }, { guildId: 'g3', glory: -1 }, { guildId: 'g4', gold: 9 },
  ];
  assert.deepEqual(core.gloryByGuildOf(rows), { g1: 3.5, g2: -3, g3: 0 }); // rows that net to 0 still list the guild; rows with no Glory (g4) do not
  assert.deepEqual(core.gloryByGuildOf(undefined), {});
});

test('windSummary: own heroes\' Tailwind counts; an Envoy turn counts everyone\'s; otherwise nothing', () => {
  const rows = [['a', 0.5], ['b', 0.25], ['z', 1]];
  const wind = { pct: 0.1, name: 'Strong wind', key: 'wind' };
  assert.deepEqual(core.windSummary(rows, ['a', 'b'], false, wind), { pct: 0.1, name: 'Strong wind', key: 'wind', total: 0.75 });
  assert.equal(core.windSummary(rows, ['q'], false, wind), null, 'none of this guild\'s heroes got wind');
  assert.deepEqual(core.windSummary(rows, [], true, wind), { pct: 0, name: 'Strong wind', key: 'breeze', total: 1.75 });
  assert.deepEqual(core.windSummary([['a', 1]], ['a'], false, null), { pct: 0, name: 'Tailwind', key: 'breeze', total: 1 });
  assert.equal(core.windSummary([], ['a'], false, wind), null);
});

test('echoFor: what the Mirror of Fates copies', () => {
  assert.deepEqual(core.echoFor({ id: 'rain', stage: null }, {}, false), { kind: 'segment', id: 'rain' });
  assert.deepEqual(core.echoFor({ id: 'rain', stage: 'storm' }, {}, false), { kind: 'segment', id: 'rain' });
  assert.deepEqual(core.echoFor({ id: 'rain', stage: 'storm' }, { braved: true }, false), { kind: 'none' });
  assert.deepEqual(core.echoFor({ id: 'coin', stage: 'coin' }, {}, false), { kind: 'none' });
  assert.deepEqual(core.echoFor({ id: 'x' }, {}, true), { kind: 'none' }, 'an Envoy fate is never copied');
  assert.deepEqual(core.echoFor({ id: 'x' }, { echo: { kind: 'glory', n: 2 } }, true), { kind: 'glory', n: 2 });
});

// ─── Standings and the storm memory ───

test('standingsShapeOf: leaders, a sole leader, and a guild alone at the bottom', () => {
  const st = (...v) => v.map(([gid, perMember]) => ({ gid, perMember }));
  assert.deepEqual(core.standingsShapeOf(st(['a', 1], ['b', 2], ['c', 3])), { st: st(['a', 1], ['b', 2], ['c', 3]), leaders: ['c'], soleLeader: 'c', lastAlone: 'a' });
  const tied = core.standingsShapeOf(st(['a', 1], ['b', 3], ['c', 3]));
  assert.deepEqual(tied.leaders, ['b', 'c']);
  assert.equal(tied.soleLeader, null);
  assert.equal(tied.lastAlone, 'a');
  const tiedLast = core.standingsShapeOf(st(['a', 1], ['b', 1], ['c', 3]));
  assert.equal(tiedLast.lastAlone, null, 'a tie at the bottom has no single last guild');
  const one = core.standingsShapeOf(st(['a', 5]));
  assert.equal(one.soleLeader, null, 'a lone guild does not "lead"');
  assert.equal(one.lastAlone, null);
  assert.deepEqual(core.standingsShapeOf([]), { st: [], leaders: [], soleLeader: null, lastAlone: null });
});

test('stormHitInLog looks at the guild\'s most recent earlier spin in that class only', () => {
  const log = [
    { classId: 'c1', weekKey: '2026-W10', results: [{ guildId: 'g1', gloryDelta: 2 }] }, // this week: ignored
    { classId: 'c1', weekKey: '2026-W09', results: [{ guildId: 'g1', gloryDelta: -2 }, { guildId: 'g2', gloryDelta: 3 }] },
    { classId: 'c1', weekKey: '2026-W08', results: [{ guildId: 'g2', stormHit: true }] },
    { classId: 'c2', weekKey: '2026-W09', results: [{ guildId: 'g2', goldDelta: -5 }] },
  ];
  assert.equal(core.stormHitInLog(log, '2026-W10', 'g1', 'c1'), true, 'a Glory loss counts');
  assert.equal(core.stormHitInLog(log, '2026-W10', 'g2', 'c1'), false, 'the latest spin was a gift (the older storm is forgotten)');
  assert.equal(core.stormHitInLog(log, '2026-W10', 'g2', 'c2'), true, 'a gold loss counts');
  assert.equal(core.stormHitInLog(log, '2026-W10', 'g3', 'c1'), false, 'a guild that never spun');
  assert.equal(core.stormHitInLog([], '2026-W10', 'g1', 'c1'), false);
  assert.equal(core.stormHitInLog(null, '2026-W10', 'g1', 'c1'), false);
  assert.equal(core.stormHitInLog([{ classId: 'c1', weekKey: 'w1', results: [{ guildId: 'g1', stormHit: true }] }], 'w1', 'g1', 'c1'), false, 'only earlier weeks count');
});

// ─── Reading a finished fate ───

test('familyOf and fateOf: how a card is styled and which scene it gets', () => {
  for (const r of ['storm', 'twist', 'trial', 'omen', 'envoy']) assert.equal(core.familyOf(r), r);
  for (const r of ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', undefined]) assert.equal(core.familyOf(r), 'treasure');

  assert.equal(core.fateOf(null), 'coins');
  assert.equal(core.fateOf({ rarity: 'storm' }, { braved: true }), 'shield');
  assert.equal(core.fateOf({ rarity: 'storm' }), 'storm');
  assert.equal(core.fateOf({ rarity: 'omen', harsh: true }), 'eclipse');
  assert.equal(core.fateOf({ rarity: 'omen' }), 'dawn');
  assert.equal(core.fateOf({ rarity: 'envoy', harsh: true }), 'mischief');
  assert.equal(core.fateOf({ rarity: 'envoy' }), 'envoy');
  assert.equal(core.fateOf({ rarity: 'twist' }), 'twist');
  assert.equal(core.fateOf({ rarity: 'trial' }), 'trial');
  assert.equal(core.fateOf({ rarity: 'rare' }), 'starfall');
  assert.equal(core.fateOf({ rarity: 'epic' }), 'blaze');
  assert.equal(core.fateOf({ rarity: 'legendary' }), 'crown');
  assert.equal(core.fateOf({ rarity: 'mythic' }), 'prism');
  assert.equal(core.fateOf({ rarity: 'common' }), 'coins');
  assert.equal(core.fateOf({ rarity: 'uncommon' }), 'coins');
});

test('outcomeOf: braved, hit (any loss) or gain', () => {
  assert.equal(core.outcomeOf({ braved: true, gloryDelta: -3 }), 'braved');
  assert.equal(core.outcomeOf({ stormHit: true, gloryDelta: 2 }), 'hit');
  assert.equal(core.outcomeOf({ gloryDelta: -1 }), 'hit');
  assert.equal(core.outcomeOf({ loss: true, gloryDelta: 0 }), 'hit');
  assert.equal(core.outcomeOf({ loss: true, gloryDelta: 2 }), 'gain', 'a loss elsewhere does not hide a Glory gain');
  assert.equal(core.outcomeOf({ gloryDelta: 4 }), 'gain');
  assert.equal(core.outcomeOf({}), 'gain');
});

test('hasGainOf: any gift at all makes the treasure sparkle', () => {
  assert.equal(core.hasGainOf({}), false);
  assert.equal(core.hasGainOf({ gloryDelta: -2, goldDelta: -5 }), false);
  for (const key of ['gloryDelta', 'goldDelta', 'starsDelta', 'artifactsGranted', 'classQuestDelta', 'classGlory']) assert.equal(core.hasGainOf({ [key]: 1 }), true, key);
});

test('ribbonText covers braved, Envoy, Omen and plain cards', () => {
  const conf = { label: 'Rare' };
  assert.equal(core.ribbonText({ rarity: 'storm' }, conf, null, { braved: true }), 'Storm braved!');
  assert.equal(core.ribbonText({ rarity: 'omen' }, conf, null, { braved: true }), 'Omen defied!');
  assert.equal(core.ribbonText({ rarity: 'envoy' }, conf, { name: 'Phoenix' }), 'Phoenix Envoy');
  assert.equal(core.ribbonText({ rarity: 'envoy' }, conf, null), 'The Envoy');
  assert.equal(core.ribbonText({ rarity: 'omen', harsh: true }, conf, null, { outcome: 'hit' }), '✦ Omen · fate shakes ✦');
  assert.equal(core.ribbonText({ rarity: 'omen', harsh: true }, conf, null, { outcome: 'gain' }), '✦ Omen · fate shines ✦');
  assert.equal(core.ribbonText({ rarity: 'omen' }, conf, null, { outcome: 'hit' }), '✦ Omen · fate shines ✦');
  assert.equal(core.ribbonText({ rarity: 'rare' }, conf, null), 'Rare');
  assert.equal(core.ribbonText({ rarity: 'rare' }, conf, null, { whirlwind: true }), 'Whirlwind · Rare');
});

test('ledgerIsBig: five heroes, or more than one guild, spreads the card out', () => {
  const rows = (n, guild = 'g1') => Array.from({ length: n }, () => ({ guildId: guild }));
  assert.equal(core.ledgerIsBig({}), false);
  assert.equal(core.ledgerIsBig({ ledger: rows(4) }), false);
  assert.equal(core.ledgerIsBig({ ledger: rows(5) }), true);
  assert.equal(core.ledgerIsBig({ ledger: [...rows(1), ...rows(1, 'g2')] }), true);
});

test('resultCaption: the line under the wheel for Envoy, braved, hit and gain', () => {
  const seg = { rarity: 'rare', label: 'Star Burst' };
  assert.match(core.resultCaption({ envoy: true, outcome: 'hit', segment: seg, guildName: 'Lions' }), /^Lions's Envoy brought trouble/);
  assert.match(core.resultCaption({ envoy: true, outcome: 'gain', segment: seg, guildName: 'Lions' }), /^Lions's Envoy has delivered its gift/);
  assert.match(core.resultCaption({ braved: true, segment: { rarity: 'omen' }, guildName: 'Lions' }), /braved the Omen!/);
  assert.match(core.resultCaption({ braved: true, segment: seg, guildName: 'Lions' }), /braved the storm!/);
  assert.match(core.resultCaption({ outcome: 'hit', segment: seg, guildName: 'Lions' }), /^A stormy moment for Lions\./);
  assert.equal(core.resultCaption({ outcome: 'gain', segment: seg, guildName: 'Lions' }), 'Lions has received Star Burst. Advance when you are ready for the next reveal.');
});

test('artifact text: +granted / -removed, and each artifact once with a count', () => {
  assert.equal(core.artifactDeltaText(2, 0), '+2');
  assert.equal(core.artifactDeltaText(0, 1), '-1');
  assert.equal(core.artifactDeltaText(2, 1), '+2 / -1');
  assert.equal(core.artifactDeltaText(0, 0), '');
  const unique = core.uniqueArtifacts([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'a', name: 'A' }]);
  assert.deepEqual(unique.map((x) => [x.id, x.count]), [['a', 2], ['b', 1]]);
  assert.deepEqual(core.uniqueArtifacts(undefined), []);
});

test('OMEN_MAX_SWING is still 8 (the catalogue text promises "up to 8")', () => {
  assert.equal(core.OMEN_MAX_SWING, 8);
});

// ─── Markup ───

test('esc escapes the five HTML characters and tolerates null', () => {
  assert.equal(view.esc(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(view.esc(null), '');
  assert.equal(view.esc(5), '5');
});

test('signHtml swaps Gold\'s emoji for the coin, avatarHtml falls back to an initial', () => {
  assert.match(view.signHtml('🪙'), /gq-gold/);
  assert.match(view.signHtml('💰'), /gq-gold/);
  assert.equal(view.signHtml('⭐'), '⭐');
  assert.equal(view.avatarHtml({ avatar: 'a.png?x=1&y=2' }, 'c'), '<img src="a.png?x=1&amp;y=2" class="c" alt="">');
  assert.equal(view.avatarHtml({ name: 'zoe' }, 'c'), '<span class="c c--initial">Z</span>');
  assert.equal(view.avatarHtml(null, 'c'), '<span class="c c--initial">?</span>');
  assert.match(view.crestIconHtml('u.png', '🦁'), /^<img src="u.png"/);
  assert.equal(view.crestIconHtml('', '🦁'), '🦁');
  assert.equal(view.crestIconHtml('', ''), '⚜️');
});

test('windNoteHtml shows only for a real Tailwind on a guild turn', () => {
  assert.equal(view.windNoteHtml(null, false), '');
  assert.equal(view.windNoteHtml({ pct: 0 }, false), '');
  assert.equal(view.windNoteHtml({ pct: 0.1, key: 'wind' }, true), '');
  const html = view.windNoteHtml({ pct: 0.15, key: 'gale', name: 'Gale' }, false);
  assert.match(html, /fw-wind--gale/);
  assert.match(html, /\+15%/);
  assert.match(html, /Tailwind · Gale/);
});

test('legend markup: chips come from the palette, Omen and Envoy lines show when they apply', () => {
  const palette = (rarity) => ({ color: `c-${rarity}`, bg: `b-${rarity}`, label: rarity.toUpperCase() });
  const chips = view.legendChipsHtml([{ key: 'rare', count: 3 }, { key: 'toll', count: 2 }], palette);
  assert.match(chips, /data-rarity="rare" style="--chip-color:c-rare;--chip-bg:b-rare;"/);
  assert.match(chips, />RARE<b>×3</);
  assert.match(chips, /data-rarity="storm" style="--chip-color:c-storm/);
  assert.match(chips, />Mischief<b>×2</);
  const guild = view.legendHtml({ chips: 'X', envoy: false, hasOmen: true, windNote: 'W' });
  assert.match(guild, /On this wheel/);
  assert.match(guild, /An Omen hides/);
  assert.match(guild, /W\s*$/);
  const envoy = view.legendHtml({ chips: 'X', envoy: true, hasOmen: false, windNote: '' });
  assert.match(envoy, /The Envoy brings/);
  assert.doesNotMatch(envoy, /Omen hides/);
});

test('party markup: first name, escaped name, portrait, away cloud, ring colour', () => {
  const hero = view.partyHeroHtml({ name: 'Zoe <b>', avatar: 'z.png' }, 2, '#abc', false);
  assert.match(hero, /--i:2;--ring:#abc;/);
  assert.match(hero, /title="Zoe &lt;b&gt;"/);
  assert.match(hero, /fw-party__name">Zoe</);
  assert.match(hero, /<img src="z.png"/);
  assert.doesNotMatch(hero, /is-away/);
  const noPhoto = view.partyHeroHtml({}, 0, null, true);
  assert.match(noPhoto, /is-away/);
  assert.match(noPhoto, /away today/);
  assert.match(noPhoto, /fw-party__cloud/);
  assert.match(noPhoto, /fw-party__initial">H</);
  assert.doesNotMatch(noPhoto, /<img/);
  assert.equal(view.awayRowHtml([], 0), '');
  assert.match(view.awayRowHtml([{ name: 'A' }], 3), /1 hero is away today · no gain, no loss/);
  assert.match(view.awayRowHtml([{ name: 'A' }, { name: 'B' }], 3, () => '#fff'), /2 heroes are away today/);
  assert.match(view.partyCrestHtml('c.png', ''), /^<img src="c.png"/);
  assert.match(view.partyCrestHtml('', '🦁'), /fw-party__crest--blank">🦁</);
});

test('fateSceneHtml: every fate has a scene, an unknown one is empty, weak laptops get fewer pieces', () => {
  for (const fate of ['coins', 'starfall', 'blaze', 'crown', 'prism', 'twist', 'trial', 'storm', 'shield', 'eclipse', 'dawn', 'envoy', 'mischief']) {
    const scene = view.fateSceneHtml(fate, false);
    assert.ok(scene.back.length + scene.front.length > 0, fate);
  }
  assert.deepEqual(view.fateSceneHtml('nope', false), { back: '', front: '' });
  const full = view.fateSceneHtml('storm', false).back.match(/fs-rain/g).length;
  const lite = view.fateSceneHtml('storm', true).back.match(/fs-rain/g).length;
  assert.equal(full, 36);
  assert.equal(lite, 14);
});

const rowFor = (over) => ({ id: 'h', name: 'Hero One', guildId: 'g1', glory: 0, gold: 0, stars: 0, artifacts: [], ...over });
const lookups = (students = []) => ({
  students: new Map(students.map((s) => [s.id, s])),
  guildOrder: ['g1', 'g2'],
  getGuild: (gid) => ({ g1: { name: 'Lions', primary: '#f00', emoji: '🦁' }, g2: { name: 'Owls', primary: '#00f', emoji: '🦉' } }[gid]),
  getCrest: (gid) => (gid === 'g1' ? 'lion.png' : ''),
});

test('heroLedgerHtml: groups by guild with the spinning guild first, badges and a safe shield', () => {
  assert.equal(view.heroLedgerHtml({ ledger: [rowFor({})] }, lookups()), '', 'nothing touched, nothing shown');
  const result = {
    guildId: 'g2',
    ledger: [
      rowFor({ id: 'a', name: 'Ann', guildId: 'g1', glory: -2, gold: -5 }),
      rowFor({ id: 'b', name: 'Bo', guildId: 'g2', glory: 3, stars: 1, artifacts: [{ icon: '🎒', name: 'Bag <1>' }], wind: 0.5 }),
      rowFor({ id: 'c', name: 'Cy', guildId: 'g2', spared: true }),
    ],
  };
  const html = view.heroLedgerHtml(result, lookups([{ id: 'a', name: 'Ann', avatar: 'a.png' }]));
  assert.ok(html.indexOf('Owls') < html.indexOf('Lions'), 'the spinning guild comes first');
  assert.match(html, /fw-heroes__group is-home" style="--g:#00f"/);
  assert.match(html, /−2<i aria-hidden="true">⚜️/);
  assert.match(html, /fw-hero__b--glory is-neg/);
  assert.match(html, /fw-hero__b--gold is-neg/);
  assert.match(html, /\+3<i aria-hidden="true">⚜️/);
  assert.match(html, /title="Bag &lt;1&gt;"/);
  assert.match(html, /fw-hero__b--wind/);
  assert.match(html, /🛡️ safe/);
  assert.match(html, /<img src="lion.png"/);
  assert.match(html, /fw-heroes__crest--blank">🦉</);
  assert.match(html, /fw-heroes__count">2 heroes</);
  assert.match(html, /fw-heroes__count">1 hero</);
  assert.match(html, /<img src="a.png" class="fw-hero__avatar"/);
  assert.match(html, /fw-hero is-hit/);
  assert.match(html, /fw-heroes__glory">\+3 ⚜️/);
});

test('result tiles: Glory, Tailwind, other guilds, gold, stars, map and artifacts', () => {
  const opts = { crestIconOf: (gid) => `[${gid}]`, guildNameOf: (gid) => (gid === 'g2' ? 'Owls' : null) };
  assert.deepEqual(view.resultStatDefs({}, opts), []);
  const defs = view.resultStatDefs({
    guildId: 'g1', gloryDelta: 4, goldDelta: -10, starsDelta: 2, classQuestDelta: 3,
    gloryByGuild: { g1: 4, g2: -1, g3: 0 }, wind: { total: 0.5, key: 'wind' },
    artifactsRemoved: 1, artifactsGranted: 2, grantedArtifacts: [{ id: 'a' }],
  }, opts);
  assert.deepEqual(defs.map((d) => d.label), ['Guild Glory', 'Tailwind', 'Owls Glory', 'Gold', 'Stars', 'Team Quest map', 'Artifacts']);
  assert.equal(defs[0].displayStr, '+4');
  assert.equal(defs[1].displayStr, '+0.5');
  assert.match(defs[1].cls, /fw-wind--wind/);
  assert.equal(defs[2].isNeg, true);
  assert.equal(defs[2].icon, '[g2]');
  assert.equal(defs[3].displayStr, '-10');
  assert.equal(defs[3].isNeg, true);
  assert.equal(defs[6].displayStr, '+2 / -1');
  assert.equal(defs[6].isNeg, false);

  // granted artifacts with a list get a showcase instead of a tile
  const noTile = view.resultStatDefs({ artifactsGranted: 2, grantedArtifacts: [{ id: 'a' }, { id: 'a' }] }, opts);
  assert.deepEqual(noTile, []);
  const noNames = view.resultStatDefs({ artifactsGranted: 2 }, opts);
  assert.equal(noNames[0].label, 'Artifacts');
  // the Envoy's own tile reads "Glory", and its guild is not left out of the per-guild tiles
  const envoy = view.resultStatDefs({ envoy: true, guildId: 'g1', gloryDelta: 1, gloryByGuild: { g1: 1 } }, opts);
  assert.deepEqual(envoy.map((d) => d.label), ['Glory', 'Guild Glory']);

  assert.equal(view.statsBlockHtml([]), '');
  const block = view.statsBlockHtml([{ icon: 'I', label: 'L', displayStr: '+1', isNeg: false }, { icon: 'J', label: 'M', displayStr: '-1', isNeg: true, cls: 'x' }]);
  assert.match(block, /fw-result-impact-grid/);
  assert.match(block, /animation-delay:0.05s/);
  assert.match(block, /animation-delay:0.12s/);
  assert.match(block, /fw-result-stat x"/);
  assert.match(block, /fw-result-stat__value--negative">-1/);
});

test('artifact showcase and student chips', () => {
  assert.equal(view.artifactShowcaseHtml([]), '');
  assert.equal(view.artifactShowcaseHtml(undefined), '');
  const html = view.artifactShowcaseHtml([{ id: 'a', icon: '🗡️', name: 'Sword' }, { id: 'a', icon: '🗡️', name: 'Sword' }, { id: 'b', icon: '🛡️', name: 'Shield' }]);
  assert.match(html, /Sword ×2/);
  assert.match(html, />Shield</);
  assert.doesNotMatch(html, /Shield ×/);
  assert.equal(view.studentChipsHtml([]), '');
  assert.match(view.studentChipsHtml([{ name: 'A<' }]), /<span>A&lt;<\/span>/);
});

test('pending and result cards carry the rarity colours, the guild and the outcome', () => {
  const segment = { rarity: 'rare', emoji: '🪙', label: 'Star Burst', description: 'Stars!', isPrismatic: true };
  const guildDef = { name: 'Lions' };
  const rarityConf = { color: '#a0f', glow: '#a0f8', bg: '#102' };
  const pending = view.pendingCardHtml({ segment, guildDef, emblemUrl: 'lion.png', rarityConf, ribbon: 'Rare', family: 'treasure', braved: false });
  assert.match(pending, /is-pending is-prismatic/);
  assert.match(pending, /data-rarity="rare" data-family="treasure" data-outcome="gain"/);
  assert.match(pending, /--rarity-color:#a0f;--rarity-glow:#a0f8;--rarity-bg:#102;border-color:#a0f;/);
  assert.match(pending, /gq-gold gq-gold--xl/);
  assert.match(pending, /<img src="lion.png" alt="Lions"/);
  assert.match(pending, /Star Burst/);
  const braved = view.pendingCardHtml({ segment, guildDef: null, emblemUrl: '', rarityConf, ribbon: 'Storm braved!', family: 'storm', braved: true });
  assert.match(braved, /data-outcome="braved"/);
  assert.match(braved, /🛡️/);
  assert.doesNotMatch(braved, /<img/);

  const result = { guildId: 'g1', description: 'Done!', decision: 'Silver chest', wind: { total: 1, key: 'breeze', pct: 0.1 } };
  const card = view.resultCardHtml({ segment, result, guildDef, emblemUrl: '', rarityConf, ribbon: 'Rare', family: 'treasure', outcome: 'gain', settled: true, big: true, heroLedger: '<LEDGER>', stats: '<STATS>', artifactShowcase: '<ART>', studentChips: '<CHIPS>' });
  assert.match(card, /is-settled is-prismatic has-heroes/);
  assert.match(card, /fw-result-decision">Silver chest/);
  assert.match(card, /fw-result-description">Done!/);
  assert.match(card, /because Lions is behind this month and earns \+10% on every Glory/);
  assert.ok(card.indexOf('<STATS>') < card.indexOf('<ART>') && card.indexOf('<ART>') < card.indexOf('<LEDGER>') && card.indexOf('<LEDGER>') < card.indexOf('<CHIPS>'));
  const plain = view.resultCardHtml({ segment: { ...segment, isPrismatic: false }, result: { guildId: 'g9', braved: true }, guildDef: null, emblemUrl: '', rarityConf, ribbon: 'x', family: 'storm', outcome: 'braved', settled: false, big: true, heroLedger: '', stats: '', artifactShowcase: '', studentChips: '' });
  assert.doesNotMatch(plain, /is-settled|has-heroes|is-prismatic/);
  assert.match(plain, /fw-result-guild-row__name">g9</);
  assert.match(plain, /fw-result-description">Stars!</, 'the wedge text shows when the fate gave none');
  assert.equal(view.resultWindHtml({}, guildDef), '');
  assert.match(view.resultWindHtml({ wind: { total: 2 } }, guildDef), /for guilds that are behind this month/);
});

test('final ledger: delta chips, hero names and the progress strip', () => {
  const opts = { crestIconOf: (gid) => `[${gid}]`, guildNameOf: () => 'Owls' };
  assert.equal(view.summaryDeltasHtml({ guildId: 'g1' }, opts), '');
  const deltas = view.summaryDeltasHtml({
    guildId: 'g1', gloryDelta: -2, goldDelta: 5, starsDelta: 1, classQuestDelta: -4, wind: { total: 0.5 },
    gloryByGuild: { g1: -2, g2: 3 }, artifactsGranted: 1, artifactsRemoved: 2,
  }, opts);
  assert.match(deltas, /title="Glory"/);
  assert.match(deltas, /fw-summary-delta fw-summary-delta--wind"/);
  assert.match(deltas, /title="Owls Glory"/);
  assert.match(deltas, /\[g2\]/);
  assert.doesNotMatch(deltas, /\[g1\]/);
  assert.match(deltas, /fw-summary-delta--negative" title="Team Quest map"/);
  assert.match(deltas, /\+1 \/ -2/);

  const heroes = view.summaryHeroesHtml({ guildId: 'g1', ledger: [
    rowFor({ name: 'Ann Lee', glory: -1 }), rowFor({ name: 'Bo', guildId: 'g2', gold: 3 }), rowFor({ name: 'Cy', spared: true }),
  ] }, (gid) => ({ g2: { primary: '#00f' } }[gid]));
  assert.match(heroes, /<li class="is-neg" style="--hg:#e8c46a">Ann</);
  assert.match(heroes, /<li class=" is-other" style="--hg:#00f">Bo</);
  assert.doesNotMatch(heroes, /Cy/, 'a spared hero is not listed');
  assert.equal(view.summaryHeroesHtml({ ledger: [] }, () => null), '');

  assert.match(view.summaryResultLabel('🪙 Gold Rush'), /^<i class="gq-gold"/);
  assert.equal(view.summaryResultLabel(null), '');

  assert.equal(view.progressState({ allComplete: true, index: 3, currentIndex: 0, phase: 'ready' }), 'complete');
  assert.equal(view.progressState({ allComplete: false, index: 0, currentIndex: 1, phase: 'ready' }), 'complete');
  assert.equal(view.progressState({ allComplete: false, index: 1, currentIndex: 1, phase: 'ready' }), 'current');
  assert.equal(view.progressState({ allComplete: false, index: 1, currentIndex: 1, phase: 'summary' }), 'upcoming');
  assert.equal(view.progressState({ allComplete: false, index: 2, currentIndex: 1, phase: 'ready' }), 'upcoming');
  const pill = view.progressPillHtml({ guildId: 'g1', guildDef: { name: 'Lions', primary: '#f00' }, emblemUrl: '', index: 1, stateName: 'complete' });
  assert.match(pill, /data-state="complete" style="--guild-primary:#f00;"/);
  assert.match(pill, /<span>2<\/span>/);
  assert.match(pill, /fw-progress-pill__check/);
  assert.match(pill, /Guild 2/);
});

// ─── The wheel module still uses them (it needs Firebase, so it is read as text) ───
});

describe('Fortune wheel eligibility', () => {
function buildClass(scheduleDays, extra = {}) {
  return {
    id: 'class-1',
    name: 'Test Class',
    timeStart: '10:00',
    timeEnd: '11:00',
    scheduleDays,
    ...extra,
  };
}

async function loadModule() {
  return import('../utils/fortuneWheelEligibility.mjs');
}

test('Monday and Friday classes can spin only during the Friday lesson', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['1', '5'])];

  const monday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-06T10:30:00'),
    allSchoolClasses,
  });
  const friday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-10T10:30:00'),
    allSchoolClasses,
  });

  assert.equal(monday.allowed, false);
  assert.equal(monday.code, 'wrong_day');
  assert.equal(friday.allowed, true);
  assert.equal(friday.code, 'ready');
});

test('Tuesday and Thursday classes can spin only during the Thursday lesson', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['2', '4'])];

  const tuesday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-07T10:30:00'),
    allSchoolClasses,
  });
  const thursday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-09T10:30:00'),
    allSchoolClasses,
  });

  assert.equal(tuesday.allowed, false);
  assert.equal(tuesday.code, 'wrong_day');
  assert.equal(thursday.allowed, true);
  assert.equal(thursday.code, 'ready');
});

test('single weekly lesson class can spin only during that lesson', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['3'])];

  const duringLesson = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-08T10:15:00'),
    allSchoolClasses,
  });
  const afterLesson = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-08T11:30:00'),
    allSchoolClasses,
  });

  assert.equal(duringLesson.allowed, true);
  assert.equal(afterLesson.allowed, false);
  assert.equal(afterLesson.code, 'outside_lesson');
});

test('cancelling the scheduled final lesson shifts eligibility to the earlier actual final lesson', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['1', '5'])];
  const allScheduleOverrides = [
    { classId: 'class-1', type: 'cancelled', date: '10-04-2026' },
  ];

  const monday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-06T10:30:00'),
    allSchoolClasses,
    allScheduleOverrides,
  });

  assert.equal(monday.allowed, true);
  assert.equal(monday.code, 'ready');
});

test('a one-time Friday lesson becomes the final lesson window', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['2'])];
  const allScheduleOverrides = [
    { classId: 'class-1', type: 'one-time', date: '10-04-2026' },
  ];

  const friday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-10T10:30:00'),
    allSchoolClasses,
    allScheduleOverrides,
  });

  assert.equal(friday.allowed, true);
  assert.equal(friday.code, 'ready');
});

test('holiday on the usual final lesson day shifts eligibility to the actual last meeting day', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['2', '4'])];
  const schoolHolidayRanges = [
    { start: '2026-04-09', end: '2026-04-09' },
  ];

  const tuesday = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-07T10:30:00'),
    allSchoolClasses,
    schoolHolidayRanges,
  });

  assert.equal(tuesday.allowed, true);
  assert.equal(tuesday.code, 'ready');
});

test('outside lesson time on the correct day keeps the modal locked', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['5'])];

  const beforeLesson = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-10T09:15:00'),
    allSchoolClasses,
  });

  assert.equal(beforeLesson.allowed, false);
  assert.equal(beforeLesson.code, 'outside_lesson');
});

test('already spun classes stay locked even during the correct lesson window', async () => {
  const { evaluateWheelAvailability } = await loadModule();
  const allSchoolClasses = [buildClass(['5'])];

  const result = evaluateWheelAvailability('class-1', {
    now: new Date('2026-04-10T10:30:00'),
    allSchoolClasses,
    alreadySpun: true,
  });

  assert.equal(result.allowed, false);
  assert.equal(result.code, 'already_spun');
});
});

describe('Fortune wheel segments', () => {
async function loadSegments() {
  return import('../utils/fortuneWheelSegments.mjs');
}

// The rate checks ("about a third of wheels") use a fixed seed, so they always check the same
// wheels instead of failing by chance about one run in twenty.
function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function loadChallenges() {
  return import('../utils/wheelChallenges.mjs');
}

const WEIGHTS = { common: 40, uncommon: 25, rare: 20, epic: 10, legendary: 3, mythic: 1 };
const FAMILIES = ['storm', 'twist', 'trial'];

/** A catalogue shaped like the live one: 32 treasures, 7 twists, 3 trials, 5 storms. */
function buildCatalog() {
  const out = [];
  const add = (rarity, n, extra = {}) => {
    for (let i = 0; i < n; i += 1) out.push({ id: `${rarity}_${out.length}`, rarity, ...extra });
  };
  add('common', 9);
  add('uncommon', 9);
  add('rare', 7);
  add('epic', 5);
  add('legendary', 3);
  add('mythic', 3);
  out.push({ id: 'trickster', rarity: 'twist', weight: 2, favoredOk: false });
  out.push({ id: 'whirlwind', rarity: 'twist', weight: 2 });
  out.push({ id: 'double_or_nothing', rarity: 'twist', weight: 2 });
  out.push({ id: 'three_chests', rarity: 'twist', weight: 2 });
  out.push({ id: 'kindness_gift', rarity: 'twist', weight: 2 });
  out.push({ id: 'robin_hood', rarity: 'twist', weight: 1, favoredOk: false });
  out.push({ id: 'mirror_of_fates', rarity: 'twist', weight: 1, favoredOk: false });
  add('trial', 3);
  for (const [id, weight] of [['rain_cloud', 3], ['leaky_pouch', 3], ['goblin_toll', 2], ['rockslide', 2], ['thunderclap', 1]]) {
    out.push({ id, rarity: 'storm', weight, favoredOk: false });
  }
  return out;
}

function countOf(segs, rarity) {
  return segs.filter((s) => s.rarity === rarity).length;
}

const family = (s) => (FAMILIES.includes(s.rarity) ? s.rarity : 'treasure');

test('a normal wheel: 20 unique wedges, 2-3 storms, 3 twists, 2 trials, capped treasure', async () => {
  const { composeWheel } = await loadSegments();
  const catalog = buildCatalog();
  for (let i = 0; i < 300; i += 1) {
    const segs = composeWheel(catalog, WEIGHTS, { mode: 'normal' });
    assert.equal(segs.length, 20);
    assert.equal(new Set(segs.map((s) => s.id)).size, 20);
    assert.ok(countOf(segs, 'storm') >= 2 && countOf(segs, 'storm') <= 3);
    assert.equal(countOf(segs, 'twist'), 3);
    assert.equal(countOf(segs, 'trial'), 2);
    assert.ok(countOf(segs, 'epic') <= 2);
    assert.ok(countOf(segs, 'legendary') <= 1);
    assert.ok(countOf(segs, 'mythic') <= 1);
    assert.ok(segs.some((s) => ['rare', 'epic', 'legendary', 'mythic'].includes(s.rarity)), 'always a rare-or-better wedge');
    assert.ok(segs.every((s) => Number.isInteger(s.paletteIndex)));
  }
});

test('Fortune’s Favor: no storms, no Trickster, Robin Hood or Mirror, no common treasure', async () => {
  const { composeWheel } = await loadSegments();
  const catalog = buildCatalog();
  for (let i = 0; i < 300; i += 1) {
    const segs = composeWheel(catalog, WEIGHTS, { mode: 'favored' });
    assert.equal(segs.length, 20);
    assert.equal(countOf(segs, 'storm'), 0);
    assert.equal(countOf(segs, 'common'), 0);
    assert.equal(countOf(segs, 'twist'), 2);
    for (const id of ['trickster', 'robin_hood', 'mirror_of_fates']) assert.ok(!segs.some((s) => s.id === id));
  }
});

test('calm skies after a storm: exactly one storm on the next wheel', async () => {
  const { composeWheel, wheelModeFor } = await loadSegments();
  assert.equal(wheelModeFor({ stormLastTime: true }), 'calm');
  assert.equal(wheelModeFor({ favored: true, stormLastTime: true }), 'favored');
  assert.equal(wheelModeFor({}), 'normal');
  const catalog = buildCatalog();
  for (let i = 0; i < 200; i += 1) {
    assert.equal(countOf(composeWheel(catalog, WEIGHTS, { mode: 'calm' }), 'storm'), 1);
  }
});

test('two wedges of the same family never sit side by side', async () => {
  const { composeWheel } = await loadSegments();
  const catalog = buildCatalog();
  for (let i = 0; i < 500; i += 1) {
    const segs = composeWheel(catalog, WEIGHTS, { mode: i % 3 === 0 ? 'calm' : 'normal' });
    segs.forEach((s, k) => {
      const next = segs[(k + 1) % segs.length];
      if (family(s) !== 'treasure') assert.notEqual(family(s), family(next), `${s.id} next to ${next.id}`);
    });
  }
});

// ─── The live catalogue (read from source: the module itself needs Firebase) ───

const wheelSrc = readFileSync(path.join(ROOT, 'features', 'fortunesWheel.js'), 'utf8');
// pure rules and markup moved out of the wheel module (features/fortuneWheelCore.mjs, features/fortuneWheelView.mjs)
const coreSrc = readFileSync(path.join(ROOT, 'features', 'fortuneWheelCore.mjs'), 'utf8').replace(/\r\n/g, '\n');
const catalogSrc = wheelSrc.split('const ALL_SEGMENTS = [')[1].split('\n];')[0];
const wedgeLines = catalogSrc.split('\n').filter((line) => /^\s*\{ id: '/.test(line));
const wedges = wedgeLines.map((line) => ({
  id: line.match(/id: '([a-z_]+)'/)[1],
  rarity: line.match(/rarity: '([a-z]+)'/)[1],
  stage: line.match(/stage: '([a-z]+)'/)?.[1] || null,
  favoredOk: !/favoredOk: false/.test(line),
  line,
}));

test('the live catalogue has every family and enough of each for a wheel', () => {
  assert.ok(wedges.length >= 45, 'the catalogue was read');
  assert.equal(new Set(wedges.map((w) => w.id)).size, wedges.length, 'ids are unique');
  const n = (r) => wedges.filter((w) => w.rarity === r).length;
  assert.ok(n('storm') >= 3, 'storms');
  assert.ok(n('twist') >= 3, 'twists');
  assert.ok(n('trial') >= 2, 'trials');
  assert.ok(n('common') + n('uncommon') + n('rare') >= 20, 'treasure');
  assert.doesNotMatch(catalogSrc, /multiplier|shield:|tax|heist/i);
});

test('storms are small: never stars or artifacts, and never on a gilded wheel', () => {
  const storms = wedges.filter((w) => w.rarity === 'storm');
  for (const storm of storms) {
    assert.equal(storm.favoredOk, false, `${storm.id} stays off Fortune's Favor wheels`);
    assert.equal(storm.stage, 'storm');
    assert.doesNotMatch(storm.line, /randomStars|randomArtifact|starsAndGold|starsDelta|artifact/i, `${storm.id} touches only Glory or gold`);
    assert.match(storm.line, /stormGlory\(|loseGold\(|classQuestSetback\(/, `${storm.id} is a small loss`);
    const steps = [...storm.line.matchAll(/classQuestSetback\(\w+, (\d+)/g)].map((m) => Number(m[1]));
    steps.forEach((n) => assert.ok(n <= 10, `${storm.id} moves the map back at most 10 steps`));
    const losses = [...storm.line.matchAll(/stormGlory\(\w+, (\d+)/g)].map((m) => Number(m[1]));
    losses.forEach((n) => assert.ok(n <= 3, `${storm.id} takes at most 3 Glory each`));
    const gold = [...storm.line.matchAll(/loseGold\(\w+, (\d+), (\d+)/g)].map((m) => Number(m[1]) * Number(m[2]));
    gold.forEach((n) => assert.ok(n <= 20, `${storm.id} takes at most 20 gold in all`));
  }
  assert.equal(wedges.find((w) => w.id === 'trickster').favoredOk, false);
});

test('every interactive wedge names a stage the stage runner knows', () => {
  const stagesSrc = readFileSync(path.join(ROOT, 'features', 'wheelStages.js'), 'utf8');
  const known = new Set([...stagesSrc.matchAll(/kind === '([a-z]+)'/g)].map((m) => m[1]));
  for (const w of wedges.filter((x) => x.stage)) assert.ok(known.has(w.stage), `${w.id} → ${w.stage}`);
});

test('a storm takes only Glory earned this month, so no child goes below 0', () => {
  const scoringSrc = readFileSync(path.join(ROOT, 'features', 'guildScoring.js'), 'utf8');
  const body = scoringSrc.split('export async function takeGloryFromStudents')[1].split('\nexport ')[0];
  assert.match(body, /Math\.min\(/);
  assert.match(body, /chapterGloryOf\(/);
});

// ─── Challenges ───

test('challenges: four league bands, a fresh one on "Another one"', async () => {
  const { drawChallenge, challengeBand, challengeBank, CHALLENGE_SECONDS, CHALLENGE_BANDS } = await loadChallenges();
  assert.equal(challengeBand('Pre-Junior'), 'e');
  assert.equal(challengeBand('Junior A'), 'j');
  assert.equal(challengeBand('B'), 'm');
  assert.equal(challengeBand('D'), 'u');

  const bank = challengeBank();
  for (const band of CHALLENGE_BANDS) {
    assert.ok(bank.riddles[band].length >= 10, `riddles ${band}`);
    assert.ok(bank.dares[band].length >= 10, `dares ${band}`);
    assert.ok(bank.lightning[band].length >= 8, `lightning ${band}`);
    bank.riddles[band].forEach((r) => assert.ok(r.q && r.a, 'every riddle has an answer for the teacher'));
  }

  const riddle = drawChallenge('riddle', 'j');
  assert.equal(riddle.kind, 'riddle');
  assert.ok(riddle.answer);
  assert.equal(riddle.seconds, CHALLENGE_SECONDS.riddle);
  assert.ok(bank.riddles.j.some((r) => r.q === riddle.text));
  // older callers' band names still work
  // draw once: drawing inside the callback picked a new riddle for every comparison, so it
  // failed about one run in three
  const young = drawChallenge('riddle', 'young');
  assert.ok(bank.riddles.j.some((r) => r.q === young.text));

  for (let i = 0; i < 50; i += 1) {
    assert.notEqual(drawChallenge('riddle', 'm', { previous: riddle }).text, riddle.text);
    const dare = drawChallenge('dare', 'u');
    assert.notEqual(drawChallenge('dare', 'u', { previous: dare }).text, dare.text);
    const flash = drawChallenge('lightning', 'e');
    assert.match(flash.text, /^Name \d+ .+ before the time runs out!$/);
    assert.notEqual(drawChallenge('lightning', 'e', { previous: flash }).text, flash.text);
  }
});

test('challenges: the class\'s grammar questions make up most riddles', async () => {
  const { drawChallenge } = await loadChallenges();
  const extra = [{ q: 'She ___ to school. (goes / go)', a: 'goes' }, { q: 'Say it right: "He play."', a: 'He plays.' }];
  let fromForge = 0;
  for (let i = 0; i < 300; i += 1) {
    const c = drawChallenge('riddle', 'm', { extra });
    if (c.forge) { fromForge += 1; assert.ok(extra.some((x) => x.q === c.text && x.a === c.answer)); }
  }
  assert.ok(fromForge > 150 && fromForge < 260, String(fromForge));
  const prev = drawChallenge('riddle', 'm', { extra: [extra[0]], rng: () => 0 });
  assert.equal(prev.text, extra[0].q);
  assert.notEqual(drawChallenge('riddle', 'm', { extra: [extra[0]], previous: prev, rng: () => 0 }).text, extra[0].q);
});

// ─── Omens and the Envoy (2026-10-30) ───

function withOmens(catalog) {
  return [...catalog,
    { id: 'wishing_star', rarity: 'omen', weight: 1 },
    { id: 'golden_dawn', rarity: 'omen', weight: 2 },
    { id: 'falling_comet', rarity: 'omen', weight: 2, harsh: true, favoredOk: false },
    { id: 'eclipse', rarity: 'omen', weight: 2, harsh: true, favoredOk: false },
    { id: 'dragons_wager', rarity: 'omen', weight: 2, harsh: true },
    { id: 'shadow_thief', rarity: 'omen', weight: 2, harsh: true, favoredOk: false },
    { id: 'swap_of_fates', rarity: 'omen', weight: 1, harsh: true, favoredOk: false },
    { id: 'topsy_turvy', rarity: 'omen', weight: 1, harsh: true, favoredOk: false },
    { id: 'the_void', rarity: 'omen', weight: 1, harsh: true, favoredOk: false },
  ];
}

test('Omens are rare: at most one per wheel, about a third of wheels, and never a harsh one on calm or gilded wheels', async () => {
  const { composeWheel, OMEN_CHANCE } = await loadSegments();
  const catalog = withOmens(buildCatalog());
  let withOmen = 0;
  const rng = seededRng(20261121);
  for (let i = 0; i < 2000; i += 1) {
    const segs = composeWheel(catalog, WEIGHTS, { mode: 'normal', rng });
    assert.equal(segs.length, 20);
    assert.ok(countOf(segs, 'omen') <= 1);
    if (countOf(segs, 'omen')) withOmen += 1;
    assert.equal(countOf(segs, 'twist'), 3, 'an Omen takes a treasure\'s place, never a twist');
  }
  assert.ok(Math.abs(withOmen / 2000 - OMEN_CHANCE.normal) < 0.06, `${withOmen} of 2000 wheels had an Omen`);
  for (const mode of ['calm', 'favored']) {
    for (let i = 0; i < 600; i += 1) {
      const segs = composeWheel(catalog, WEIGHTS, { mode });
      assert.ok(!segs.some((s) => s.harsh), `${mode}: no harsh Omen`);
    }
  }
});

test('the Envoy\'s wheel: mostly mischief, each gift once and never side by side, the rare trick on about a third of wheels', async () => {
  const { composeEnvoyWheel, ENVOY_RARE_CHANCE } = await loadSegments();
  const gifts = ['letter', 'banner'].map((id) => ({ id: `envoy_${id}`, rarity: 'envoy', envoyGift: true, weight: 1 }));
  const jest = { id: 'envoy_jest', rarity: 'envoy', weight: 2 };
  const tolls = [['toll', 2], ['spy', 3], ['rumour', 3], ['fog', 2], ['gate', 2]].map(([id, weight]) => ({ id: `envoy_${id}`, rarity: 'envoy', harsh: true, weight }));
  const trick = { id: 'envoy_trick', rarity: 'envoy', harsh: true, envoyRare: true, weight: 1 };
  const catalog = [...buildCatalog(), ...gifts, jest, ...tolls, trick];
  let tricks = 0;
  let harsh = 0;
  const rng = seededRng(20261121);
  for (let i = 0; i < 1500; i += 1) {
    const segs = composeEnvoyWheel(catalog, { rng });
    assert.equal(segs.length, 14);
    assert.ok(segs.every((s) => s.rarity === 'envoy'));
    [...gifts, jest, ...tolls].forEach((g) => assert.ok(segs.some((s) => s.id === g.id), `${g.id} on the wheel`));
    gifts.forEach((g) => assert.equal(segs.filter((s) => s.id === g.id).length, 1, 'each gift once'));
    const t = segs.filter((s) => s.id === 'envoy_trick').length;
    assert.ok(t <= 1);
    tricks += t;
    harsh += segs.filter((s) => s.harsh).length;
    segs.forEach((s, k) => {
      const next = segs[(k + 1) % segs.length];
      assert.notEqual(s.id, next.id);
      assert.ok(!(s.envoyGift && next.envoyGift), 'two gifts side by side');
    });
  }
  assert.ok(Math.abs(tricks / 1500 - ENVOY_RARE_CHANCE) < 0.05, `${tricks} of 1500 Envoy wheels had the trick`);
  assert.ok(harsh / (1500 * 14) > 0.65, 'most of the Envoy\'s wedges are mischief');
});

test('live Omens: big but capped at OMEN_MAX_SWING, harsh ones only take this month\'s Glory; the Envoy can take a little', () => {
  const omens = wedges.filter((w) => w.rarity === 'omen');
  assert.ok(omens.length >= 10, 'omens');
  assert.ok(omens.some((w) => /harsh: true/.test(w.line)), 'some Omens can take Glory');
  assert.ok(omens.some((w) => !/harsh: true/.test(w.line)), 'some Omens only give');
  omens.filter((w) => /favoredOk: false/.test(w.line)).forEach((w) => assert.match(w.line, /harsh: true/));
  ['shadow_thief', 'swap_of_fates', 'topsy_turvy', 'the_void'].forEach((id) => assert.ok(omens.some((w) => w.id === id && /harsh: true/.test(w.line) && /favoredOk: false/.test(w.line)), id));
  const known = new Set([...readFileSync(path.join(ROOT, 'features', 'wheelStages.js'), 'utf8').matchAll(/kind === '([a-z]+)'/g)].map((m) => m[1]));
  omens.filter((w) => w.stage).forEach((w) => assert.ok(known.has(w.stage), `${w.id} → ${w.stage}`));
  const max = Number(coreSrc.match(/export const OMEN_MAX_SWING = (\d+);/)[1]);
  assert.ok(max >= 5 && max <= 10, 'a big swing, still kind to kids');
  // every flat Glory loss goes through stormGlory and stays within the cap; varied ones through _takeEach, which clamps to it
  const effects = wheelSrc.split('// ── Omens ──')[1].split('// ── Treasure helpers')[0];
  [...effects.matchAll(/stormGlory\([^,]+, (\d+)/g)].forEach((m) => assert.ok(Number(m[1]) <= max));
  assert.match(wheelSrc, /Math\.min\(n, OMEN_MAX_SWING, _monthGlory\(s\.id\)\)/, 'a loss never exceeds the cap or this month\'s Glory');
  assert.match(wheelSrc, /Math\.min\(OMEN_MAX_SWING, Math\.round\(Math\.abs\(avgA - avgB\)\)\)/, 'a swap moves at most the cap per hero');
  assert.doesNotMatch(effects, /takeGlory\((?!\[s\.id\])/, 'Omens and the Envoy take only through _takeEach');

  const envoy = wedges.filter((w) => w.rarity === 'envoy');
  assert.ok(envoy.length >= 8, 'envoy wedges');
  const harsh = envoy.filter((w) => /harsh: true/.test(w.line));
  assert.ok(harsh.length > envoy.length / 2, 'the Envoy is a rival: mostly mischief');
  assert.ok(envoy.filter((w) => /envoyGift: true/.test(w.line)).length <= 2, 'only a gift or two');
  envoy.filter((w) => /envoyGift: true/.test(w.line)).forEach((w) => assert.doesNotMatch(w.line, /harsh: true|star/i, `${w.id} is a small gift, never stars`));
  const rare = envoy.filter((w) => /envoyRare: true/.test(w.line));
  assert.ok(rare.length >= 1 && rare.length <= 2, 'one or two rare tricks');
  envoy.filter((w) => !/harsh: true/.test(w.line)).forEach((w) => assert.doesNotMatch(w.line, /Toll|Spy|Fog|Rumour|Guards|topsy/i, `${w.id} is not mischief`));
});

// ─── The Tailwind (2026-11-02): one catch-up for every Glory, the Wheel included ───

test('tailwind: closes two thirds of the stars-per-member gap, in 5% steps, at most 30%, calm for the leader and early on', async () => {
  const { tailwindsFor, tailwindGlory, TAILWIND } = await import('../features/guildScoringCore.js');
  assert.equal(TAILWIND.cap, 0.3);
  const w = tailwindsFor({ a: 20, b: 16, c: 12, d: 0 });
  assert.equal(w.a.pct, 0, 'the leader has calm air');
  assert.equal(w.a.key, 'calm');
  assert.equal(w.b.pct, 0.15, '2/3 × (20/16 − 1) ≈ 16.7% → 15%');
  assert.equal(w.c.pct, 0.3, '2/3 × (20/12 − 1) ≈ 44% → capped at 30%');
  assert.equal(w.d.pct, 0.3, 'no stars yet: the full Tailwind');
  assert.equal(w.c.key, 'gale');
  assert.equal(tailwindsFor({ a: 19, b: 18.5 }).b.pct, 0, 'a guild a hair behind has calm air');
  assert.equal(tailwindsFor({ a: 4, b: 1 }).b.pct, 0, 'calm everywhere before the leader has 5 stars per member');
  assert.equal(tailwindGlory(2, 0.15), 0.3);
  assert.equal(tailwindGlory(-2, 0.3), 0, 'a loss is never made bigger');
});

test('tailwind can close a gap but never carry a guild past one that earns more', async () => {
  const { tailwindsFor } = await import('../features/guildScoringCore.js');
  // Steady earners: per member per day, leader 2, chaser from 1 to 1.95. The chaser's boosted speed
  // must stay below the leader's whatever the gap.
  for (let chaser = 1; chaser < 2; chaser += 0.05) {
    const pct = tailwindsFor({ lead: 2 * 30, chase: chaser * 30 }).chase.pct;
    assert.ok(chaser * (1 + pct) < 2 + 1e-9, `chaser at ${chaser.toFixed(2)} with +${pct} stays behind`);
  }
});

test('every Glory gain carries the Tailwind; exact take-backs and carry-overs never do', async () => {
  const { calculateGuildGloryDelta, exactGuildGloryDelta } = await import('../features/guildScoringCore.js');
  const gain = calculateGuildGloryDelta({ starDelta: 3, tailwindPct: 0.2 });
  assert.equal(gain.windGlory, 1.2);
  assert.equal(gain.totalGloryDelta, 7.2);
  assert.ok(gain.breakdown.some((b) => b.type === 'tailwind'));
  assert.equal(calculateGuildGloryDelta({ starDelta: -2, tailwindPct: 0.3 }).totalGloryDelta, -4);
  assert.equal(calculateGuildGloryDelta({ directGlory: 5, tailwindPct: 0.1 }).totalGloryDelta, 5.5);
  assert.equal(exactGuildGloryDelta({ starDelta: -1, glory: -2.6 }).windGlory, 0);
  const scoringSrc = readFileSync(path.join(ROOT, 'features', 'guildScoring.js'), 'utf8');
  assert.match(scoringSrc, /NO_TAILWIND_SOURCES = new Set\(\['guild_join', 'glory_correction', 'manual_score_override'\]\)/);
  assert.match(scoringSrc, /chapterKey !== chapterKeyFor\(new Date\(now\)\)\) return 0/);
});

test('Team Quest map moves stay small, and setbacks never go back past the start', () => {
  const gifts = [...catalogSrc.matchAll(/classQuestBonus\(\w+, (\d+)\)/g)].map((m) => Number(m[1]));
  assert.ok(gifts.length >= 3, 'map gifts were read');
  gifts.forEach((n) => assert.ok(n <= 5, `a map gift moves at most 5 steps (${n})`));
  assert.match(wheelSrc, /questBonus\(ctx\.classId, 8, 'Relic of Triumph'\)/);
  const setbacks = wedges.filter((w) => /classQuestSetback\(/.test(w.line));
  assert.deepEqual(setbacks.map((w) => w.rarity).sort(), ['envoy', 'envoy', 'omen', 'storm']);
  setbacks.forEach((w) => assert.match(w.line, /harsh: true|rarity: 'storm'/, `${w.id} is harsh`));
  setbacks.forEach((w) => assert.match(w.line, /favoredOk: false|rarity: 'envoy'/, `${w.id} stays off gilded wheels`));
  const io = readFileSync(path.join(ROOT, 'db', 'actions', 'fortuneWheelEffects.js'), 'utf8');
  assert.match(io, /Math\.min\(current, Math\.max\(low, current \+ delta\)\)/, 'a setback stops at the floor and never raises the bonus');
  assert.match(wheelSrc, /floor: -Math\.max\(0, Number\(studentStars\) \|\| 0\)/, 'the floor is the heroes\' own stars this month');
});

test('tailwind follows this month: last month\'s stars on a counter that has not rolled over count as 0', async () => {
  const { tailwindsFor } = await import('../features/guildScoringCore.js');
  const { liveMonthlyStars, monthStartOf } = await import('../features/monthlyStarsCore.mjs');
  const dec = monthStartOf(new Date(2026, 11, 17));
  const per = (rows) => rows.reduce((sum, s) => sum + liveMonthlyStars(s, dec), 0) / rows.length;
  // Grizzlies had a huge November but nobody has a December star yet: calm until December says otherwise.
  const winds = tailwindsFor({
    grizzly: per([{ monthlyStars: 30, lastMonthlyResetDate: '2026-11-01' }, { monthlyStars: 9, lastMonthlyResetDate: '2026-12-01' }]),
    owl: per([{ monthlyStars: 5, lastMonthlyResetDate: '2026-12-01' }, { monthlyStars: 5, lastMonthlyResetDate: '2026-12-01' }]),
  });
  assert.equal(winds.grizzly.starsPerMember, 4.5);
  assert.ok(winds.grizzly.pct > 0, 'behind this month, so the wind blows for them');
  assert.equal(winds.owl.pct, 0, 'the month\'s leader has calm air');
});

test('the Guild Hall wind reads this month\'s stars, never the year\'s', () => {
  const src = readFileSync(path.join(ROOT, 'features', 'guildScoring.js'), 'utf8');
  const fn = src.slice(src.indexOf('export function getGuildTailwinds'), src.indexOf('export function getGuildTailwind('));
  assert.match(fn, /liveMonthlyStars\(sc, monthStart\)/);
  assert.doesNotMatch(fn, /totalStars/);
});
});
