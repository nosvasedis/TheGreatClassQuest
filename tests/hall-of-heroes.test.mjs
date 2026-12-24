import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildHallOfHeroesHtml, heroNearHtml, honourPlaces, sortHallRows, tallyCrowns, windowHtml } from '../ui/modals/hallOfHeroesView.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const TIERS = [[10, 'mythic', 'Mythic Legend', 15, null], [5, 'golden', 'Golden Legend', 10, 10], [3, 'rising', 'Rising Legend', 5, 5], [0, 'none', 'Future Legend', 0, 3]];
const tierOf = (n) => { const [minWins, key, label, extraDiscount, nextThreshold] = TIERS.find(([min]) => n >= min); return { minWins, key, label, extraDiscount, nextThreshold }; };
const row = (name, wins, day = 1, extra = {}) => ({ student: { id: name.toLowerCase(), name, ...extra }, wins, tier: tierOf(wins), nextThreshold: tierOf(wins).nextThreshold, latestDate: wins ? new Date(2026, 10, day) : null });
const count = (html, text) => html.split(text).length - 1;
const timeOf = (log) => { const [d, m, y] = log.date.split('-').map(Number); return new Date(y, m - 1, d); };

test('crowns are counted by id, then by name; the class team and children who left belong to nobody', () => {
    const students = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Ben' }];
    const { byId, elsewhere } = tallyCrowns([
        { id: '1', heroStudentId: 'a', hero: 'Old Name', date: '02-11-2026', title: 'One' },
        { id: '2', hero: ' ben ', date: '03-11-2026', pageStatus: 'awaiting' },
        { id: '3', heroStudentId: 'a', hero: 'Anna', date: '09-11-2026', title: 'Three' },
        { id: '4', hero: 'The Class Team', date: '10-11-2026' },
        { id: '5', heroStudentId: 'gone', hero: 'Gus', date: '11-11-2026' },
    ], students, timeOf);
    assert.deepEqual(byId.get('a').map((c) => c.id), ['3', '1'], 'newest first');
    assert.deepEqual(byId.get('b').map((c) => [c.id, c.blank]), [['2', true]]);
    assert.equal(elsewhere, 2);
});

test('a page without a readable date still counts as a crown', () => {
    const { byId } = tallyCrowns([{ id: '1', heroStudentId: 'a', date: 'x' }, { id: '2', heroStudentId: 'a', date: 'y' }], [{ id: 'a', name: 'Anna' }], (l) => (l.date === 'x' ? null : new Date(NaN)));
    assert.equal(byId.get('a').length, 2);
    assert.doesNotThrow(() => heroNearHtml({ ...row('Anna', 2), crowns: byId.get('a') }, { tierOf }));
});

test('equal crowns share a place, and a crowd at the top makes no podium', () => {
    const places = (...wins) => [...honourPlaces(wins.map((w, i) => row(`H${i}`, w))).values()];
    assert.deepEqual(places(6, 3, 3, 1, 0), [1, 2, 2]);
    assert.deepEqual(places(2, 2, 1, 1), [1, 1]);
    assert.deepEqual(places(2, 2, 2, 2), []);
    assert.deepEqual(places(5, 1, 1, 1, 1), [1]);
    assert.deepEqual(places(0, 0), []);
    assert.deepEqual(sortHallRows([row('Old', 2, 1), row('New', 2, 9), row('Top', 3, 1)]).map((r) => r.student.name), ['Top', 'New', 'Old']);
});

test('one crown lights one pane, never more than the ten there are', () => {
    const lit = (n) => count(windowHtml(row('Anna', n), { paneByPane: true }), 'hoh-lit--pane');
    assert.deepEqual([0, 1, 4, 10, 14].map(lit), [0, 1, 4, 10, 10]);
    assert.ok(!windowHtml(row('Anna', 0)).includes('hoh-spill'), 'clear glass throws no colour');
    assert.ok(!/url\(#hoh-undefined|NaN/.test(windowHtml(row('Anna', 3, 1, { guildId: 'constructor' }))), 'an unknown guild wears the diary colours');
});

test('every child has a window: crowned or waiting, with or without a picture', () => {
    const rows = [row('Anna', 6, 3), row('Ben', 3, 2), row('Cleo', 1, 9), row('Dora', 0), row('Eli', 0)];
    const html = buildHallOfHeroesHtml(rows, 11, { tierOf, elsewhere: 1 });
    assert.equal(count(html, 'class="hoh-hero '), 5);
    for (const text of ['<b>11</b> crowns given', '<b>3</b> heroes crowned', '<b>2</b> still waiting', 'First', 'Second', 'Waiting for their first crown', 'Golden Legend', '10% off in the Market',
        '4 more to <b>Mythic Legend</b>', 'Last crowned 9 Nov', 'Newest crown: <b>Cleo</b>', '3 crowns · Rising Legend · 5% off', '5 crowns · Golden Legend · 10% off', '10 crowns · Mythic Legend · 15% off', '1 crown went to the whole class']) {
        assert.ok(html.includes(text), text);
    }
    assert.equal(count(html, 'hoh-newest"'), 1, 'one newest crown');
});

test('Pre-Junior: one wall in ABC order, no places and no ranks', () => {
    const html = buildHallOfHeroesHtml([row('Zoe', 5), row('Anna', 0), row('Ben', 1)], 6, { early: true, tierOf });
    assert.deepEqual([...html.matchAll(/class="hoh-name">([^<]+)/g)].map((m) => m[1]), ['Anna', 'Ben', 'Zoe']);
    assert.ok(!/Legend|hoh-place|more to|Waiting for/.test(html));
    assert.ok(!/Legend|hoh-ladder/.test(heroNearHtml({ ...row('Zoe', 5), crowns: [] }, { early: true, tierOf })));
});

test('no crowns yet, and a class without children', () => {
    const html = buildHallOfHeroesHtml([row('Anna', 0), row('Ben', 0)], 0, { tierOf });
    assert.ok(html.includes('Every window is ready for its first colour'));
    assert.equal(count(html, 'class="hoh-hero '), 2);
    assert.ok(buildHallOfHeroesHtml([], 0, { tierOf }).includes('This class has no heroes yet'));
});

test('names and titles are escaped, and a page button knows its month', () => {
    const bad = { ...row('<img src=x>', 1), crowns: [{ id: 'p"1', date: new Date(2026, 8, 14), title: '<b>Hi</b>' }] };
    const html = buildHallOfHeroesHtml([bad], 1, { tierOf }) + heroNearHtml(bad, { tierOf });
    assert.ok(!html.includes('<img src=x>') && !html.includes('<b>Hi</b>'));
    assert.ok(html.includes('data-hoh-page="p&quot;1" data-month="09-2026"'));
    assert.ok(!heroNearHtml(bad, { tierOf, canOpenPages: false }).includes('data-hoh-page'));
});

test('the discounts on the wall are the ones the Market gives', () => {
    const utils = read('utils.js');
    const block = utils.slice(utils.indexOf('export function getHeroLegendTierInfo'));
    for (const [min, key, label, off] of TIERS.slice(0, 3)) {
        assert.match(block, new RegExp(`wins >= ${min}\\) \\{\\s*return \\{\\s*key: '${key}',\\s*label: '${label}',\\s*extraDiscount: ${off},`));
    }
});

test('a failed read is an error, never a year without crowns', () => {
    assert.match(read('ui/modals/hallOfHeroes.js'), /fetchAdventureLogsForMonth\(classId, y, m, \{ throwOnError: true \}\)/);
    const queries = read('db/queries.js');
    assert.match(queries.slice(queries.indexOf('export async function fetchAdventureLogsForMonth')), /catch \(error\) \{[\s\S]{0,160}if \(options\.throwOnError\) throw error;/);
});
