import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boonOutcome, boonSentence, giversHtml, halfStars, receiverSlotHtml, restHtml, shortNames, sortGivers } from '../ui/modals/heroBoonView.mjs';

const context = { cost: 15, baseStars: 0.5, receiver: { id: 'r', name: 'Orion Lake', monthlyStars: 5 } };
const giver = (id, status, gold, more = {}) => ({ id, name: `${id} Pine`, status, gold, ...more });

test('stars read as a person writes them', () => {
    assert.deepEqual([0, 0.5, 1, 5.5].map(halfStars), ['0', '½', '1', '5½']);
});

test('the name plates show the real change for a paid, a free and a Patron boon', () => {
    const paid = boonOutcome(giver('A', 'ready', 58), context);
    assert.deepEqual([paid.goldBefore, paid.goldAfter, paid.starsBefore, paid.starsAfter], [58, 43, 5, 5.5]);
    assert.equal(boonOutcome(giver('A', 'free', 3), context).goldAfter, 3);
    assert.equal(boonOutcome(giver('A', 'ready', 58, { patronGoldBack: 10 }), context).goldAfter, 53);
    assert.equal(boonOutcome(giver('A', 'ready', 58, { extraStars: 0.5 }), context).starsAfter, 6);
});

test('free boons stand first, then the fullest purse; those who cannot give come last', () => {
    const sorted = sortGivers([giver('A', 'away', 90), giver('B', 'locked', 2), giver('C', 'ready', 20), giver('D', 'ready', 50), giver('E', 'free', 0)]);
    assert.deepEqual(sorted.map((o) => o.id), ['E', 'D', 'C', 'B', 'A']);
});

test('those who can give and those who cannot never share a list', () => {
    const all = sortGivers([giver('Ann', 'ready', 20), giver('Bob', 'locked', 9, { why: 'gold' }), giver('Cat', 'away', 50), giver('Dan', 'locked', 80, { why: 'last' })]);
    const can = giversHtml(all);
    const cannot = restHtml(all, { receiverName: 'Orion' });
    assert.equal(can.match(/<button/g).length, 1);
    assert.doesNotMatch(can, /Bob|Cat|Dan/);
    assert.doesNotMatch(cannot, /<button|Ann/);
    // One group per reason, each hero under their own.
    assert.match(cannot, /Need more Gold[\s\S]*Bob[\s\S]*9 of 15[\s\S]*Gave Orion the last one[\s\S]*Dan[\s\S]*Away today[\s\S]*Cat/);
    assert.equal(cannot.match(/<section/g).length, 3);
    assert.equal(restHtml([giver('Ann', 'ready', 20)]), '');
    assert.match(giversHtml([giver('Bob', 'locked', 9)]), /Nobody can give a boon right now/);
});

test('two heroes with one first name stay apart', () => {
    const names = shortNames([{ id: 1, name: 'Maria Vale' }, { id: 2, name: 'Maria Gray' }, { id: 3, name: 'Leo Marsh' }]);
    assert.deepEqual([...names.values()], ['Maria V.', 'Maria G.', 'Leo']);
});

test('a sealed month never shows the receiver’s stars', () => {
    const html = receiverSlotHtml({ ...context.receiver, monthlyStars: 77, monthSealed: true }, giver('A', 'ready', 58), context);
    assert.ok(!html.includes('77'));
    assert.match(html, /Month sealed/);
});

test('the sentence beside the button says the whole gift', () => {
    assert.equal(boonSentence(giver('A', 'ready', 58), context, 'Alex', 'Orion'), 'Alex gives 15 Gold. Orion gets half a star.');
    assert.equal(boonSentence(giver('A', 'free', 0, { extraStars: 0.5 }), context, 'Alex', 'Orion'), 'Alex’s boon is free. Orion gets 1 star.');
});

test('the window keeps every id its listeners hold on to', () => {
    const shell = readFileSync(new URL('../templates/modals/misc.js', import.meta.url), 'utf8');
    for (const id of ['boon-close-btn', 'boon-cancel-btn', 'boon-confirm-btn', 'boon-confirm-label', 'boon-sender-select', 'boon-sponsor-picker', 'boon-giver-slot', 'boon-receiver-slot', 'boon-receiver-name', 'boon-deal', 'boon-today', 'boon-sentence', 'boon-scene', 'boon-balloon', 'boon-can-title', 'boon-can-count', 'boon-cannot', 'boon-cannot-count', 'boon-rest']) {
        assert.ok(shell.includes(`id="${id}"`), id);
    }
});
