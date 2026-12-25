import test from 'node:test';
import assert from 'node:assert/strict';
import { SEALS } from '../features/heroSealsCore.mjs';
import { classSheetHtml, pressingSheetHtml } from '../features/sealSceneView.mjs';

const group = (id, name, ids) => ({ student: { id, name }, classLabel: 'Owls', seals: ids.map((s) => ({ ...SEALS[s], dateLabel: '4 Oct' })) });
const groups = [group('a', 'Anna <i>X', ['four_winds', 'virtue_focus']), group('n', 'Nikos Georgiou', ['steadfast'])];

test('the pressing: oldest seal first, a way to every hero, and an end', () => {
    const first = pressingSheetHtml(groups, 0);
    assert.ok(first.indexOf('virtue_focus') < first.indexOf('four_winds'));
    assert.match(first, /Next: Nikos/);
    assert.doesNotMatch(first, /<i>X/);
    const last = pressingSheetHtml(groups, 1);
    assert.match(last, />Done</);
    assert.match(last, /1 new seal</);
    assert.doesNotMatch(pressingSheetHtml(groups.slice(0, 1), 0), /ssc-rail/);
});

test('the class page: another teacher sees the road, never the books', () => {
    const model = {
        name: 'Owls', logo: '🦉', month: 'October', reach: 40, stones: [], close: [], canOpen: false,
        heroes: [{ student: { id: 'a', name: 'Anna' }, count: 2, total: 16, latest: [SEALS.steadfast] }]
    };
    assert.doesNotMatch(classSheetHtml(model), /data-ssc-book/);
    assert.match(classSheetHtml({ ...model, canOpen: true }), /data-ssc-book="a"/);
});
