import test from 'node:test';
import assert from 'node:assert/strict';
import { raidWindow, raidOn, computeShares, raidStatus, addDays } from '../features/realmRaidCore.mjs';
import { dueCutscenes, pickCutscene, parseSeen, cutsceneContext, cutsceneScript, scriptWords, seenKey } from '../features/raidCutsceneCore.mjs';

const holidays = [{ start: '2026-12-23', end: '2027-01-07' }];
const raid = raidWindow('winter', 2026, { holidays });
const CLASSES = [
    { id: 'a', name: 'Little Owls', logo: '🦉', questLevel: 'Pre-Junior', scheduleDays: ['1', '3'] },
    { id: 'b', name: 'Star Foxes', logo: '🦊', questLevel: 'B', scheduleDays: ['2', '4'] },
    { id: 'c', name: 'Sun Lions', logo: '🦁', questLevel: 'D', scheduleDays: ['5'] }
];
const meets = (id, d) => CLASSES.find((c) => c.id === id).scheduleDays.includes(String(d.getDay()));
const shares = computeShares({ raid, classes: CLASSES, heroCounts: { a: 8, b: 12, c: 10 }, meets });

function view(day, fill = {}) {
    const seen = raidOn(raid, day);
    const byClass = Object.fromEntries(shares.map((s) => [s.classId, Math.round(s.share * (fill[s.classId] || 0) * 2) / 2]));
    const status = raidStatus({ shares, tally: { byClass } });
    const rows = status.classes.map((r) => {
        const c = CLASSES.find((x) => x.id === r.classId);
        return { ...r, name: c.name, logo: c.logo, league: c.questLevel, heroMix: { Guardian: 3, Sage: 2 }, nextLesson: null };
    });
    return { raid: seen, status, rows, tally: { byDay: {}, byClass } };
}

test('the raid starts on Monday 14 December 2026', () => {
    assert.equal(raid.start.getDate(), 14);
    assert.equal(raid.start.getMonth(), 11);
});

test('a class first chosen during the raid sees the opening, and every lesser film is marked with it', () => {
    const v = view(addDays(raid.start, 2), { a: 1.1, b: 0.5, c: 0.4 });
    const pick = pickCutscene(v, 'a', new Set());
    assert.equal(pick.kind, 'opening');
    assert.ok(pick.covers.includes('turn3'));
    assert.ok(pick.covers.includes('valor'));
    assert.ok(pick.covers.includes('brace'));
    // Seen everything: nothing more today.
    assert.equal(pickCutscene(v, 'a', new Set(pick.covers)), null);
    // The next day brings the next turn.
    const next = pickCutscene(view(addDays(raid.start, 3), { a: 1.1, b: 0.5, c: 0.4 }), 'a', new Set(pick.covers));
    assert.equal(next.key, 'turn4');
});

test('the last playing day is the final turn; Monday has no turn film', () => {
    const mon = dueCutscenes(view(raid.start), 'b').map((d) => d.key);
    assert.deepEqual(mon, ['opening']);
    const fri = dueCutscenes(view(addDays(raid.start, 4)), 'b');
    assert.equal(fri.find((d) => d.key === 'turn5').kind, 'final');
});

test('victory comes first and tells the story when the class never saw the opening', () => {
    const v = view(addDays(raid.start, 3), { a: 1.2, b: 1.1, c: 1.05 });
    const pick = pickCutscene(v, 'b', new Set());
    assert.equal(pick.kind, 'victory');
    assert.equal(pick.fresh, true);
    assert.ok(pick.covers.includes('opening'));
    const script = cutsceneScript(pick.kind, cutsceneContext(v, 'b', { fresh: true }), pick);
    assert.equal(script.beats[0].shot, 'sky');
    assert.ok(script.beats.at(-1).end);
});

test('herald before, held or victory after', () => {
    assert.equal(pickCutscene(view(addDays(raid.start, -3)), 'a').kind, 'herald');
    assert.equal(pickCutscene(view(addDays(raid.end, 2), { a: 0.5 }), 'a').kind, 'held');
    assert.equal(pickCutscene(view(addDays(raid.end, 2), { a: 2, b: 2, c: 2 }), 'a').kind, 'legendary');
    assert.equal(pickCutscene(view(addDays(raid.end, 40)), 'a'), null);
    assert.equal(pickCutscene(view(raid.start), 'nobody'), null);
});

test('every film names every hero and stays gentle in every league', () => {
    const names = ['Anna', 'Bob', 'Chris', 'Dora', 'Eleni', 'Fotis', 'Giorgos', 'Hara', 'Ioanna', 'Kostas', 'Lena', 'Manos'].map((name) => ({ name, heroClass: 'Guardian', stars: 1 }));
    const days = [addDays(raid.start, -3), raid.start, addDays(raid.start, 2), addDays(raid.start, 4), addDays(raid.end, 2)];
    const fills = [{}, { a: 0.5, b: 0.5, c: 0.5 }, { a: 0.9, b: 0.8, c: 0.8 }, { a: 1.1, b: 1, c: 1.05 }, { a: 1.5, b: 1.5, c: 1.5 }];
    const kinds = ['herald', 'opening', 'turn', 'final', 'brace', 'strain', 'valor', 'victory', 'legendary', 'held'];
    for (const day of days) {
        for (const fill of fills) {
            for (const id of ['a', 'b', 'c']) {
                const ctx = cutsceneContext(view(day, fill), id, { names, fresh: true, next: { season: { name: 'The Carnival Raid' }, start: new Date(2027, 2, 8) } });
                for (const kind of kinds) {
                    const script = cutsceneScript(kind, ctx, { covers: ['victory'] });
                    assert.ok(script.beats.length >= 3, `${kind} has beats`);
                    const words = scriptWords(script);
                    assert.doesNotMatch(words, /\b(kill|die|dead|hurt|blood|destroy|lose|lost your)\b/i, `${kind}: ${words}`);
                    assert.doesNotMatch(words, /undefined|NaN|\[object/);
                    const named = script.beats.filter((b) => b.card?.type === 'names');
                    named.forEach((b) => assert.equal(b.card.names.length, names.length));
                }
            }
        }
    }
});

test('seen lists survive bad storage', () => {
    assert.deepEqual([...parseSeen('["opening","turn2"]')], ['opening', 'turn2']);
    assert.equal(parseSeen('nope').size, 0);
    assert.equal(parseSeen('{"a":1}').size, 0);
    assert.equal(seenKey('winter_2026', 'c1'), 'gcq.raidScene.v1.winter_2026.c1');
});
