import test from 'node:test';
import assert from 'node:assert/strict';
import { SEALS, evaluateSeals } from '../features/heroSealsCore.mjs';
import { sealOutlook, sealsWithinReach } from '../features/sealProgressCore.mjs';

const day = (d) => `2026-10-${String(d).padStart(2, '0')}`;
const facts = (extra = {}) => ({ today: day(16), lessons: [], absences: [], awards: [], trials: [], boonsGiven: [], boonsReceived: [], occasions: [], ...extra });
const star = (d, reason = 'focus', stars = 1) => ({ date: day(d), reason, stars });

test('every seal says what comes next, and only while it waits', () => {
    const ids = Object.keys(SEALS);
    const all = sealOutlook(ids, facts());
    for (const id of ids) {
        const o = all[id];
        assert.ok(o && o.next, id);
        assert.ok(o.have >= 0 && o.have < o.need && o.near >= 0 && o.near < 1, id);
    }
    assert.equal(sealOutlook(['steadfast'], facts(), { steadfast: { date: day(2) } }).steadfast, undefined);
    assert.deepEqual(sealOutlook(['gone_seal'], facts()), {});
});

test('the four winds name exactly the virtues still missing this month', () => {
    const awards = [star(2, 'respect'), star(3, 'focus'), star(5, 'teamwork'), { date: '2026-09-30', reason: 'creativity', stars: 1 }];
    const o = sealOutlook(['four_winds'], facts({ awards })).four_winds;
    assert.deepEqual([o.have, o.need, o.next], [3, 4, 'Creativity this month']);
});

test('a run of lessons ends with an absence, and today counts only once it is settled', () => {
    const lessons = [1, 2, 5, 6, 8, 9, 12, 16].map(day);
    const at = (extra) => sealOutlook(['steadfast', 'wild_chain'], facts({ lessons, ...extra }));
    assert.equal(at().steadfast.have, 7);
    assert.equal(at({ awards: [star(16)] }).steadfast.have, 8);
    assert.equal(at({ absences: [day(6)] }).steadfast.have, 3);
    assert.equal(at({ awards: [star(9), star(12)] }).wild_chain.have, 2);
    assert.equal(at({ awards: [star(9), star(16)] }).wild_chain.have, 1);
});

test('the hint and the press agree: one step short waits, the step presses', () => {
    const guild = (n) => facts({ awards: Array.from({ length: n }, (_, i) => star(1 + i)) });
    assert.equal(sealOutlook(['guild_owl_wisdom'], guild(9)).guild_owl_wisdom.next, '1 more star this month');
    assert.ok(!evaluateSeals(['guild_owl_wisdom'], { ...guild(9), guildId: 'owl_wisdom' }).guild_owl_wisdom);
    assert.ok(evaluateSeals(['guild_owl_wisdom'], { ...guild(10), guildId: 'owl_wisdom' }).guild_owl_wisdom);
});

test('within reach: closest first, one for each hero, never marks or an absence', () => {
    const rows = [
        { student: { id: 'a', name: 'Anna' }, outlook: { steadfast: { near: 0.8 }, four_winds: { near: 0.75 } } },
        { student: { id: 'b', name: 'Basil' }, outlook: { quill_golden: { near: 0.95 }, hearth_return: { near: 0.95 }, open_hand: { near: 0.4 } } },
        { student: { id: 'c', name: 'Christa' }, outlook: { wild_chain: { near: 0.9 } } }
    ];
    assert.deepEqual(sealsWithinReach(rows).map((r) => [r.student.id, r.seal.id]), [['c', 'wild_chain'], ['a', 'steadfast']]);
    assert.equal(sealsWithinReach(rows, { limit: 1 }).length, 1);
});
