import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { orderClasses, keepShownOrder, classHalls, withReadyPortraits } from '../ui/tabs/heroStandings.js';

const classes = [
    { id: 'z', name: 'Zebras' }, { id: 'b1', name: 'Bears' }, { id: 'a', name: 'Ants' }, { id: 'b2', name: 'Cubs' }
];
const mineIds = new Set(['b1', 'b2']);
const ids = (list) => list.map((c) => c.id).join();

test('the class picked in the header stands on top, whichever of two own classes it is', () => {
    assert.equal(ids(orderClasses(classes, { pickedId: 'b1', mineIds })), 'b1,b2,a,z');
    assert.equal(ids(orderClasses(classes, { pickedId: 'b2', mineIds })), 'b2,b1,a,z');
});

test('the class in its lesson comes second, or first when none is picked', () => {
    assert.equal(ids(orderClasses(classes, { pickedId: 'b1', liveId: 'b2', mineIds })), 'b1,b2,a,z');
    assert.equal(ids(orderClasses(classes, { liveId: 'b2', mineIds })), 'b2,b1,a,z');
    assert.equal(ids(orderClasses(classes, { pickedId: 'elsewhere', mineIds })), 'b1,b2,a,z');
});

test('live news keeps the order on screen; a new class joins at the end', () => {
    assert.equal(ids(keepShownOrder(orderClasses(classes, { mineIds }), ['z', 'a', 'b1'])), 'z,a,b1,b2');
});

test('the halls follow the header class and its league', () => {
    const pickedClass = { id: 'b1', name: 'Bears', questLevel: 'B' };
    assert.equal(classHalls({ pickedClass, league: 'B' }).open, true);
    assert.equal(classHalls({ pickedClass: null, league: 'B' }).open, false);
    const away = classHalls({ pickedClass, league: 'A' });
    assert.equal(away.open, false);
    assert.match(away.why, /A League.*Bears/);
});

test('faces do not load late, and nothing enters on scroll', () => {
    assert.equal(withReadyPortraits('<img src="x" loading="lazy" decoding="async">'), '<img src="x" decoding="sync">');
    const motion = readFileSync(new URL('../ui/tabs/heroStandingsMotion.js', import.meta.url), 'utf8');
    assert.doesNotMatch(motion, /IntersectionObserver/);
});
