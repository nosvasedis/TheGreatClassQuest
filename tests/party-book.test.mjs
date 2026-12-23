import test from 'node:test';
import assert from 'node:assert/strict';
import { classPhoto, monthNotes } from '../features/questWorld/partyBook.mjs';

const heroes = (n) => Array.from({ length: n }, (_, i) => ({ id: `h${i}`, name: `Hero ${String.fromCharCode(90 - (i % 26))}${i}`, stars: i }));

test('everyone in the class stands in the photo, whatever its size', () => {
    for (const n of [0, 1, 3, 8, 18, 24, 31]) {
        const rows = classPhoto(heroes(n));
        assert.equal(rows.flat().length, n, `${n} heroes`);
        assert.equal(new Set(rows.flat().map((hero) => hero.id)).size, n);
        assert.ok(rows.length <= 4);
        if (n) assert.ok(Math.max(...rows.map((row) => row.length)) <= 8, `${n} fit across`);
    }
});

test('the three leaders stand front and centre; nobody else is ranked', () => {
    const rows = classPhoto(heroes(18));
    const front = rows.at(-1);
    const leads = front.filter((hero) => hero.leads);
    assert.deepEqual(leads.map((hero) => hero.stars), [16, 17, 15]);
    assert.ok(rows.slice(0, -1).flat().every((hero) => !hero.leads));
    const others = [...front.filter((hero) => !hero.leads), ...rows.slice(0, -1).reverse().flat()].map((hero) => hero.name);
    assert.deepEqual(others, [...others].sort((a, b) => a.localeCompare(b)), 'by name');
});

test('a class with no stars yet has no leaders', () => {
    assert.ok(classPhoto(heroes(5).map((hero) => ({ ...hero, stars: 0 }))).flat().every((hero) => !hero.leads));
});

test('month notes say only what is true', () => {
    assert.deepEqual(monthNotes({}), []);
    const notes = monthNotes({ topSkill: 'focus', adventureCount: 1, totalGold: 40, goalDifference: -12, portal: { spoils: 5, completed: true } });
    assert.deepEqual(notes.map((note) => note.id), ['strength', 'diary', 'gold', 'goal']);
    assert.equal(notes[1].text, 'diary adventure');
    assert.equal(notes[3].big, '−12★');
});
