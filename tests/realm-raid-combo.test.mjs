import test from 'node:test';
import assert from 'node:assert/strict';
import { comboPlan, comboWords } from '../features/realmRaidCombo.mjs';

const day = new Date(2026, 11, 15, 11);
function view({ phase = 'active', broken = false, legendary = false, reasons = {}, today = null, stars = 10, league = 'A' } = {}) {
    const row = { classId: 'a', name: 'Star Foxes', logo: '🦊', league, share: 20, stars, reasons, heroMix: { Guardian: 4, Sage: 2 } };
    return {
        raid: { phase, raidId: 'winter_2026' },
        status: { broken, legendary },
        rows: [row],
        tally: { byClassReason: { a: reasons }, byDayClassReason: today ? { '2026-12-15': { a: today } } : {} }
    };
}

test("strikes with today's arts first, biggest first", () => {
    const plan = comboPlan(view({ reasons: { respect: 6, creativity: 2 }, today: { creativity: 3, respect: 1 } }), 'a', { today: day });
    assert.equal(plan.mode, 'combo');
    assert.equal(plan.source, 'today');
    assert.deepEqual(plan.moves.map((m) => [m.art.art, m.stars]), [['Creative Spark', 3], ['Bulwark', 1]]);
    assert.equal(plan.total, 4);
});

test('falls back to the whole raid, and folds extra arts into one finale', () => {
    const reasons = { respect: 5, creativity: 4, teamwork: 3, focus: 2, peer_boon: 1, excellence: 1 };
    const plan = comboPlan(view({ reasons }), 'a', { today: day, max: 4 });
    assert.equal(plan.source, 'raid');
    assert.equal(plan.moves.length, 4);
    assert.equal(plan.moves[3].finale, true);
    assert.equal(plan.moves[3].stars, 1 + 2 + 1);
    assert.equal(plan.total, 16);
});

test('stars without reasons still strike; no stars means get ready', () => {
    assert.equal(comboPlan(view({ reasons: {}, stars: 7 }), 'a', { today: day }).moves[0].art.art, 'Star Strike');
    assert.equal(comboPlan(view({ reasons: {}, stars: 0 }), 'a', { today: day }).mode, 'ready');
    assert.equal(comboPlan(view({ phase: 'herald' }), 'a', { today: day }).mode, 'ready');
    assert.equal(comboPlan(view(), 'zzz', { today: day }), null);
});

test('after the raid: victory, legendary or held', () => {
    assert.equal(comboPlan(view({ phase: 'aftermath', broken: true }), 'a').mode, 'victory');
    assert.equal(comboPlan(view({ phase: 'over', broken: true, legendary: true }), 'a').legendary, true);
    assert.equal(comboPlan(view({ phase: 'over' }), 'a').mode, 'held');
});

test('words fit each league and stay gentle', () => {
    for (const league of ['Pre-Junior', 'Junior B', 'A', 'B', 'C', 'D']) {
        for (const opts of [{ reasons: { respect: 3, teamwork: 2, a: 1, b: 1, c: 1 } }, { phase: 'herald' }, { reasons: {}, stars: 0 }, { phase: 'over', broken: true }, { phase: 'over', broken: true, legendary: true }, { phase: 'over' }]) {
            const words = comboWords(comboPlan(view({ league, ...opts }), 'a', { today: day }));
            assert.ok(words.includes('Star Foxes'), words);
            assert.doesNotMatch(words, /\b(kill|die|dead|hurt|blood|destroy|hate|lose!|loser)\b/i, words);
        }
    }
    assert.equal(comboPlan(view({ league: 'Pre-Junior', reasons: { respect: 2 } }), 'a').tier, 'young');
    assert.equal(comboPlan(view({ league: 'D', reasons: { respect: 2 } }), 'a').tier, 'senior');
});
