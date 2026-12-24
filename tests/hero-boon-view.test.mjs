import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boonOutcome, boonSentence, giversHtml, halfStars, receiverSlotHtml, shortNames, sortGivers } from '../ui/modals/heroBoonView.mjs';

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

test('only heroes who can give are buttons; the others keep their reason', () => {
    const html = giversHtml(sortGivers([giver('A', 'ready', 20), giver('B', 'locked', 9, { reason: 'Needs 6 more Gold' }), giver('C', 'away', 50)]));
    assert.equal(html.match(/<button/g).length, 1);
    assert.match(html, /Needs 6 more Gold/);
    assert.match(html, /Away today/);
    assert.match(giversHtml([giver('B', 'locked', 9, { reason: 'x' })]), /Nobody can give a boon right now/);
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
    for (const id of ['boon-close-btn', 'boon-cancel-btn', 'boon-confirm-btn', 'boon-confirm-label', 'boon-sender-select', 'boon-sponsor-picker', 'boon-giver-slot', 'boon-receiver-slot', 'boon-receiver-name', 'boon-deal', 'boon-today', 'boon-sentence', 'boon-scene', 'boon-span']) {
        assert.ok(shell.includes(`id="${id}"`), id);
    }
});
