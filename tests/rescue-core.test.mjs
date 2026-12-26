import test from 'node:test';
import assert from 'node:assert/strict';
import { findRescue, rescueWindow, rescueById, rescuesOfYear, dayKey, SEASONS } from '../features/rescue/rescueDates.mjs';
import * as core from '../features/rescue/rescueCore.mjs';

const carnival = rescueWindow('carnival', 2026);
const [mon, , wed, , fri] = ['2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'];
const plan = (rows) => rows.map(([classId, ...lessons]) => ({ classId, heroes: 8, lessons, missions: Math.min(2, lessons.length) }));
const step = (by, on) => ({ [`${by}_${on}`]: { by, on, name: by.toUpperCase() } });

test('the three weeks are the same school weeks as before', () => {
    assert.deepEqual(rescuesOfYear(new Date(2026, 11, 26)).map((r) => [r.rescueId, dayKey(r.start), dayKey(r.end)]), [
        ['winter_2026', '2026-12-14', '2026-12-18'], ['carnival_2026', mon, fri], ['summer_2026', '2027-06-07', '2027-06-11']]);
    assert.equal(findRescue(new Date(2027, 2, 2)).phase, 'news');
    assert.equal(findRescue(new Date(2027, 2, 9)).phase, 'active');
    assert.equal(findRescue(new Date(2027, 2, 16)).phase, 'after');
    assert.equal(findRescue(new Date(2027, 1, 1)), null);
    assert.equal(rescueById('carnival_2026').season.id, 'carnival');
    SEASONS.forEach((s) => assert.equal(s.missions.length, 2));
});

test('one part per class with lessons and heroes, one mission or two halves', () => {
    const meets = (id, d) => ({ a: [mon], b: [mon, wed, fri], c: [], d: [mon] }[id].includes(dayKey(d)));
    const rows = core.planParts({ rescue: carnival, classes: ['a', 'b', 'c', 'd'].map((id) => ({ id })), heroCounts: { a: 5, b: 16, c: 9 }, meets });
    assert.deepEqual(rows.map((r) => [r.classId, r.missions]), [['a', 1], ['b', 2]]);
});

test('eight of every ten parts are needed, and only whole parts count', () => {
    const p = plan(Array.from({ length: 10 }, (_, i) => [`k${i}`, mon, wed]));
    const both = (id) => ({ steps: { ...step(id, mon), ...step(id, wed) } });
    const parts = Object.fromEntries(p.slice(0, 7).map((x) => [x.classId, both(x.classId)]));
    parts.k7 = { steps: step('k7', mon) };
    let s = core.rescueStatus({ plan: p, record: { parts } });
    assert.deepEqual([s.total, s.needed, s.ready, s.missing, s.enough], [10, 8, 7, 1, false]);
    assert.equal(s.parts[7].share, .5);
    parts.k7.steps = { ...parts.k7.steps, ...step('k0', wed) };
    s = core.rescueStatus({ plan: p, record: { parts } });
    assert.ok(s.enough);
    assert.deepEqual(s.parts[7].helpers, [{ classId: 'k0', name: 'K0' }]);
    assert.equal(core.rescueStatus({ plan: plan([['a', mon]]) }).needed, 1);
    assert.equal(core.rescueStatus({ plan: plan([1, 2, 3, 4, 5].map((n) => [`c${n}`, mon])) }).needed, 4);
});

test('a ready part stays ready when a lesson is added later', () => {
    const s = core.rescueStatus({ plan: plan([['a', mon, wed]]), record: { parts: { a: { readyAt: 1, steps: step('a', mon) } } } });
    assert.ok(s.parts[0].ready);
});

test('the ending opens after the last lesson of the week and can be lost', () => {
    const p = plan([['a', mon], ['b', fri], ['c', fri]]);
    const endsAt = core.endingAt(carnival, p, { a: '21:00', b: '19:30', c: '20:15' });
    assert.equal(endsAt.getTime(), new Date(2027, 2, 12, 20, 15).getTime());
    const status = core.rescueStatus({ plan: p, record: {} });
    assert.equal(core.outcomeOf(status, { now: new Date(2027, 2, 12, 20, 0), endsAt }), null);
    assert.equal(core.outcomeOf(status, { now: new Date(2027, 2, 12, 20, 15), endsAt }), 'lost');
    assert.equal(core.outcomeOf({ ...status, outcome: 'won' }, { now: new Date(2027, 2, 1), endsAt }), 'won');
});

test('own part first, once a lesson; then help the class nearest to ready', () => {
    const p = plan([['a', mon, wed], ['b', mon, wed], ['c', mon]]);
    const at = (d) => new Date(`${d}T17:00`);
    const next = (record, classId, d) => { const m = core.nextMission({ status: core.rescueStatus({ plan: p, record }), classId, now: at(d) }); return [m.kind, m.target?.classId || null]; };
    assert.deepEqual(next({}, 'a', mon), ['own', 'a']);
    assert.deepEqual(next({ parts: { a: { steps: step('a', mon) } } }, 'a', mon), ['played', 'a']);
    assert.deepEqual(next({ parts: { a: { steps: step('a', mon) } } }, 'a', wed), ['own', 'a']);
    assert.deepEqual(next({ parts: { c: { steps: step('c', mon) }, b: { steps: step('b', mon) } } }, 'c', mon), ['help', 'b']);
    assert.deepEqual(next({ parts: { c: { steps: step('c', mon) }, b: { steps: step('c', mon) } } }, 'c', mon), ['played', 'c'], 'one mission for others a day');
    const out = core.nextMission({ status: core.rescueStatus({ plan: p }), record: { tries: { [`a_${mon}`]: { at: 1 } } }, classId: 'a', now: at(mon) });
    assert.deepEqual([out.kind, out.failed], ['played', true]);
    const full = { parts: { a: { readyAt: 1 }, b: { readyAt: 1 }, c: { readyAt: 1 } } };
    assert.deepEqual(next(full, 'c', wed), ['rest', null]);
    assert.equal(core.nextMission({ status: core.rescueStatus({ plan: p }), classId: 'a', now: at(mon), over: true }).kind, 'over');
});

test('the lantern is fair to small classes and never empty', () => {
    assert.equal(core.lanternSparks({ stars: 0, present: 8 }), 3);
    assert.equal(core.lanternSparks({ stars: 6, present: 6 }), core.lanternSparks({ stars: 16, present: 16 }));
    assert.equal(core.lanternSparks({ stars: 100, present: 6 }), 6);
    assert.equal(core.lanternSparks(), 3);
});

test('Gold is paid once, and the part keeps its Gold when the school loses', () => {
    const status = core.rescueStatus({ plan: plan([['a', mon], ['b', mon]]), record: { parts: { a: { steps: step('a', mon) } } } });
    assert.deepEqual(core.owedGold({ status, outcome: 'lost', classId: 'a' }), { part: true, win: false, gold: 4 });
    assert.deepEqual(core.owedGold({ status, outcome: 'won', classId: 'a', receipt: { partAt: 1 } }), { part: false, win: true, gold: 8 });
    assert.equal(core.owedGold({ status, outcome: 'won', classId: 'b' }).gold, 8);
    assert.equal(core.owedGold({ status, outcome: 'won', classId: 'none' }).gold, 0);
});

test('every corner of the picture belongs to somebody, for any number of classes', () => {
    for (const n of [1, 3, 5, 7, 11, 12, 13, 20, 30]) {
        const ids = Array.from({ length: n }, (_, i) => `c${i}`);
        const rows = core.cornersFor(ids);
        assert.equal(new Set(rows.flatMap((r) => r.corners)).size, 12, `${n} classes`);
        assert.ok(rows.every((r) => r.corners.length));
        const all = core.rescueStatus({ plan: plan(ids.map((id) => [id, mon])), record: { parts: Object.fromEntries(ids.map((id) => [id, { steps: step(id, mon) }])) } });
        assert.ok(core.cornerLight(all).every((v) => v > .97), `${n} classes light everything`);
    }
});

test('a class gets both kinds of mission in turn', () => {
    const s = SEASONS[1];
    assert.notEqual(core.missionKind(s, { classId: 'x', played: 0 }), core.missionKind(s, { classId: 'x', played: 1 }));
});

test('a win stands in the village all year with its classes; a loss fades, and the next story remembers it', async () => {
    const { keepsakesOf, MARK_DAYS } = await import('../features/rescue/rescueCore.mjs');
    const { rescuesOfYear, addDays } = await import('../features/rescue/rescueDates.mjs');
    const { keepsakesMarkup } = await import('../features/rescue/keepsakes.mjs');
    const { openingShots } = await import('../ui/modals/rescueView.mjs');
    const rescues = rescuesOfYear(new Date(2027, 2, 1), { from: new Date(2027, 0, 1) });
    assert.deepEqual(rescues.map((r) => r.season.id), ['carnival', 'summer'], 'the old Winter Raid week of 2026 is not a Rescue');
    const [carnival] = rescues;
    const classes = [
        { name: 'Owls <b>', rescues: { [carnival.rescueId]: { partAt: 1, outcome: 'won' } } },
        { name: 'Bees', rescues: { [carnival.rescueId]: { outcome: 'won' } } }, { name: 'New' }
    ];
    const kept = keepsakesOf({ rescues, classes, now: new Date(2027, 5, 20) });
    assert.deepEqual(kept.map((k) => [k.season, k.outcome, k.names]), [['carnival', 'won', ['Owls <b>']]]);
    assert.ok(keepsakesMarkup(kept).includes('Owls &lt;b&gt;') && !keepsakesMarkup(kept).includes('<b>\''));
    assert.equal(keepsakesMarkup([]), '');
    const lost = [{ name: 'Owls', rescues: { [carnival.rescueId]: { outcome: 'lost' } } }];
    assert.equal(keepsakesOf({ rescues, classes: lost, now: addDays(carnival.end, MARK_DAYS) }).length, 1);
    assert.equal(keepsakesOf({ rescues, classes: lost, now: addDays(carnival.end, MARK_DAYS + 1) }).length, 0);
    assert.equal(keepsakesOf({ rescues, classes: lost, now: addDays(carnival.end, 80), forever: true }).length, 1);
    const view = { rescue: { season: { id: 'summer' } }, status: { needed: 8, total: 10 } };
    assert.equal(openingShots({ ...view, before: 'carnival' }).length, openingShots(view).length + 1);
});

test('the phone alone shows the word to act', async () => {
    const { stageHtml } = await import('../features/questRemote/remoteWandView.mjs');
    assert.match(stageHtml({ pad: [] }, { secret: { rescueWord: 'a sleepy <cat>' } }), /a sleepy &lt;cat&gt;/);
    assert.doesNotMatch(stageHtml({ pad: [] }, {}), /Show this only to the hero/);
});
