import test from 'node:test';
import assert from 'node:assert/strict';
import {
    CHARM_SETS,
    treasureTier,
    buildCharmSets,
    charmSetLine,
    charmSetRule,
    charmSetPayout,
    smartStockMax,
    leagueRoster,
    resizedStock,
    classTierShare,
    stallIsOpenToAll,
    stallBuyCheck,
    stallInventoryEntry,
    isStallTreasure
} from '../features/treasureCharmsCore.mjs';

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
