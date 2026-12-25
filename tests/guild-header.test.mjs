import test from 'node:test';
import assert from 'node:assert/strict';
import { bayHtml, candlesHtml, flaskHtml, guildHeaderHtml, lanternHtml } from '../ui/tabs/guildHeader.mjs';
import { questHeaderHtml } from '../ui/tabs/questHeader.mjs';
import { isCovered, lookPoints } from '../utils/restWhenCovered.mjs';

const parts = { chapterName: 'December', wheel: '<button id="fortunes-wheel-btn"></button>', stats: '<button id="guild-stats-expand-toggle"></button>', herald: '<div data-gh="herald"></div>', payout: '<ol class="gh-payout"></ol>', info: '<button data-guild-power-info="true"></button>' };

test('the Guild Hall board carries its doors, the days dial and two lanterns', () => {
    const html = guildHeaderHtml(parts);
    for (const hook of ['qh--guild', 'id="fortunes-wheel-btn"', 'id="guild-stats-expand-toggle"', 'data-gh="herald"', 'data-gh="dial"', 'data-gh="days"', 'data-guild-power-info']) assert.ok(html.includes(hook), hook);
    assert.match(html, /December<\/span> Chapter/);
    assert.equal(html.split('gh-lantern--').length - 1, 2);
    assert.ok(!html.includes('aria-label="Quest League"'), 'no league words on a board without a league');
});

test('a frozen season shows the snowflake and only the resting doors', () => {
    const html = guildHeaderHtml({ ...parts, frozen: true });
    assert.match(html, /Season frozen/);
    assert.ok(!html.includes('gh-payout') && !html.includes('data-gh="dial"') && !html.includes('data-gh="herald"'));
    assert.ok(html.includes('id="guild-stats-expand-toggle"'));
});

test('the painted parts are decoration only', () => {
    for (const html of [bayHtml(), candlesHtml(), flaskHtml(), lanternHtml()]) assert.match(html, /aria-hidden="true"/);
});

test('the other race headers keep their month and league places', () => {
    const html = questHeaderHtml({ theme: 'road', title: 'Team Quest', kicker: 'k', month: { nameId: 'm', label: 'L' }, league: { pickerId: 'p', matchId: 'q' }, archive: { id: 'a', label: 'A', title: 'B' } });
    assert.ok(html.includes('aria-label="Quest League"'));
});

test('a tab rests only when no look at it finds the tab', () => {
    assert.deepEqual(lookPoints({ left: 0, right: 100, top: 900, bottom: 1200 }, 100, 800), []);
    assert.equal(lookPoints({ left: 0, right: 100, top: -500, bottom: 400 }, 100, 800).length, 3);
    const inside = {}; const root = { getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 100 }), contains: (el) => el === inside };
    const win = { innerWidth: 100, innerHeight: 100 };
    assert.equal(isCovered(root, { hidden: false, elementFromPoint: () => inside }, win), false);
    assert.equal(isCovered(root, { hidden: false, elementFromPoint: () => ({}) }, win), true);
    assert.equal(isCovered(root, { hidden: true, elementFromPoint: () => inside }, win), true);
});
