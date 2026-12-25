import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createLoginBook, studentOnPage } from '../features/familyAccessCore.mjs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const mine = [
    { id: 'z', name: 'Zoe Winter', classId: 'c1' },
    { id: 'a', name: 'Alex Pine', classId: 'c2' },
    { id: 'm', name: 'Maria Vale', classId: 'c1' },
];

test('the student who was pressed is the one on the page', () => {
    assert.deepEqual(studentOnPage({ manageable: mine, all: mine, askedId: 'z', classId: 'c2' }), { student: mine[0], mine: true });
});

test('a student whose login the Office keeps is never swapped for another student', () => {
    const other = { id: 'x', name: 'Iris Stone', classId: 'c9' };
    assert.deepEqual(studentOnPage({ manageable: mine, all: [...mine, other], askedId: 'x' }), { student: other, mine: false });
});

test('with nobody pressed, the class in the header comes first', () => {
    assert.equal(studentOnPage({ manageable: mine, all: mine, classId: 'c1' }).student.id, 'm');
    assert.equal(studentOnPage({ manageable: mine, all: mine, classId: 'none' }).student.id, 'a');
    assert.deepEqual(studentOnPage({ manageable: [], all: [] }), { student: null, mine: false });
});

test('the login book tells "no login" apart from "not looked up yet"', () => {
    const book = createLoginBook();
    assert.equal(book.has('a'), false);
    assert.equal(book.put('a', null), true);
    assert.equal(book.has('a'), true);
    assert.equal(book.get('a'), null);
    assert.equal(book.put('a', null), false);
    assert.equal(book.put('a', { username: 'alex.p' }), true);
    assert.deepEqual(book.missing(['a', 'z']), ['z']);
    assert.deepEqual(book.links(), { a: { username: 'alex.p' } });
});

test('a slow old answer never replaces a newer one', () => {
    const book = createLoginBook();
    const old = book.ask('a');
    const fresh = book.ask('a');
    assert.equal(book.put('a', { username: 'alex.new' }, fresh), true);
    assert.equal(book.put('a', null, old), false);
    assert.deepEqual(book.get('a'), { username: 'alex.new' });
});

test('Family login opens its own page of Settings, never another page first', () => {
    const nav = read('ui/tabs/navigation.js');
    const block = nav.slice(nav.indexOf('export async function showOptionsSubtab'), nav.indexOf('let leagueStylesPrefetched'));
    assert.ok(block.indexOf('selectOptionsSection(key)') < block.indexOf("await showTab('options-tab')"));
    assert.match(read('ui/tabs/classes.js'), /openAccessCenterForStudent\(id\);\s*await showOptionsSubtab\('access'\);/);
});
