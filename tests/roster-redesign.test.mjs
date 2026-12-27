import test from 'node:test';
import assert from 'node:assert/strict';
import { filterAlbum, nextRowIndex, openStudentOf, plainLetters, waitingFor } from '../ui/tabs/studentAlbum.mjs';

const kids = [
    { id: 'a', name: 'Ελένη Παππά', guildId: 'owl', heroClass: 'Sage' },
    { id: 'b', name: 'Zoë Hill' },
    { id: 'c', name: 'Maria-Anna Vale', guildId: 'fox' },
];

test('the album finds names without accents, by the start of any word', () => {
    assert.equal(plainLetters(' Ελένης '), 'ελενησ');
    const ids = (query) => filterAlbum(kids, { query }).map((s) => s.id);
    assert.deepEqual(ids('ελενη'), ['a']);
    assert.deepEqual(ids('zoe'), ['b']);
    assert.deepEqual(ids('anna v'), ['c']);
    assert.deepEqual(ids('ale'), []);
    assert.deepEqual(ids(''), ['a', 'b', 'c']);
});

test('"Waiting for you" follows the plan of the school', () => {
    assert.deepEqual(waitingFor(kids[1], { pendingSkillChoice: true }, { guilds: true, heroes: true }), { skill: true, guild: true, heroClass: true });
    assert.deepEqual(waitingFor(kids[1], { pendingSkillChoice: true }, {}), { skill: false, guild: false, heroClass: false });
    const waits = new Map(kids.map((s) => [s.id, waitingFor(s, null, { guilds: true, heroes: true })]));
    assert.deepEqual(filterAlbum(kids, { only: 'guild', waits }).map((s) => s.id), ['b']);
});

test('the open child stays open while in sight, else the first name opens', () => {
    assert.equal(openStudentOf(kids, kids, 'b').id, 'b');
    assert.equal(openStudentOf(kids, [kids[2]], 'b').id, 'c');
    assert.equal(openStudentOf(kids, [], 'b').id, 'b');
    assert.equal(openStudentOf([], [], 'b'), null);
});

test('arrow keys walk the names and stop at the ends', () => {
    assert.equal(nextRowIndex('ArrowDown', -1, 3), 0);
    assert.equal(nextRowIndex('ArrowDown', 2, 3), 2);
    assert.equal(nextRowIndex('ArrowUp', 0, 3), 0);
    assert.equal(nextRowIndex('End', 0, 3), 2);
    assert.equal(nextRowIndex('a', 0, 3), -1);
    assert.equal(nextRowIndex('ArrowDown', 0, 0), -1);
});
