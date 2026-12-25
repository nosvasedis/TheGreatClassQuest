import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ARCHIVE_ICON_NAMES, archiveIcon, archiveIconSheet, leagueIconName } from '../features/questArt/archiveIcons.mjs';
import { ALL, foundHtml, mapParties, mapPartiesHtml, namedParties, notesHtml, ordinal, placeOnMap, sheetHtml, walkedPath } from '../ui/modals/leagueArchiveView.mjs';
import { QUEST_LEAGUE_DEFINITIONS } from '../constants.js';
import { WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';

const entry = (id, rank, progress, more = {}) => ({ id, rank, name: `Class ${id}`, logo: '🦉', questLevel: 'A', totalStars: progress, diamondGoal: 100, progress, heroStars: progress, classBonus: 0, heroes: 10, historicalLevel: 0, daysLost: 0, lessonsScheduled: 8, lessonsRan: 8, goalModifier: 1, isQuestComplete: false, ...more });
const field = [entry('a', 1, 132, { isQuestComplete: true }), entry('b', 2, 88), entry('c', 3, 0)];
const mine = new Set(['b']);

test('places read as people say them', () => {
    assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '103rd']);
});

test('every sign is drawn once, and every league has one of its own', () => {
    const sheet = archiveIconSheet();
    ARCHIVE_ICON_NAMES.forEach((name) => assert.equal(sheet.split(`id="lai-i-${name}"`).length, 2));
    [...sheet.matchAll(/url\(#(lai-\w+)\)/g)].forEach(([, id]) => assert.ok(sheet.includes(`id="${id}"`), id));
    assert.throws(() => archiveIcon('nothing'));
    assert.equal(new Set(QUEST_LEAGUE_DEFINITIONS.map((l) => leagueIconName(l.pickerIcon))).size, QUEST_LEAGUE_DEFINITIONS.length);
});

test('the map shows a whole league, or in all leagues the champions and your own classes', () => {
    const leagues = new Map([['A', field], ['B', [entry('d', 1, 50), entry('e', 2, 40)]]]);
    assert.deepEqual(mapParties(leagues, { league: 'A', mine }).map((e) => e.id), ['a', 'b']);
    assert.deepEqual(mapParties(leagues, { league: ALL, mine }).map((e) => e.id), ['a', 'b', 'd']);
});

test('parties stay inside the picture, apart from each other, and end their walk where they stand', () => {
    const crowd = Array.from({ length: 9 }, (_, i) => entry(`p${i}`, i + 1, 97 - i * 0.2));
    const spots = placeOnMap(crowd, 150);
    assert.equal(spots.size, 9);
    spots.forEach(({ x, y }) => assert.ok(x > 60 && x < WORLD_W - 60 && y > 60 && y < WORLD_H - 60));
    const path = walkedPath(crowd[0], spots.get('p0'));
    assert.deepEqual(path.at(-1), { x: 0, y: 0 });
    assert.ok(path[0].x < 0, 'it sets out from the village in the west');
    const named = namedParties(crowd.map((e) => ({ ...e, rank: 1 })), spots, { mine: new Set(), width: 640 });
    assert.ok(named.size >= 1 && named.size < 9, 'names that would lie on each other wait');
});

test('names typed by people are escaped everywhere', () => {
    const bad = '<img src=x onerror=alert(1)>';
    const rows = [entry('a', 1, 90, { name: bad, logo: bad }), entry('b', 2, 80, { name: bad }), entry('c', 3, 0, { name: bad })];
    const leagues = new Map([['A', rows]]);
    const spots = placeOnMap(rows.slice(0, 2), 86);
    const html = sheetHtml('A', rows, { mine, monthKey: '2026-10', open: 'b' }) + notesHtml({ leagueMap: leagues, league: 'A', mine, closures: [{ name: bad, icon: bad, from: '2026-10-28', to: '2026-10-28' }], monthKey: '2026-10' })
        + mapPartiesHtml(rows.slice(0, 2), spots, { mine, league: 'A', width: 640 }) + foundHtml(leagues, rows, { query: bad, league: 'A', mine, monthKey: '2026-10' }) + foundHtml(leagues, [], { query: bad, league: 'A', mine, monthKey: '2026-10' });
    assert.ok(!html.includes('<img src=x'));
});

test('the archive uses its own signs and no outlines', () => {
    const files = ['ui/modals/leagueArchiveView.mjs', 'ui/modals/leagueArchive.js', 'ui/modals/mapJournal.js'].map((file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')).join('');
    assert.ok(!/class="fa[srb] /.test(files));
    const css = readFileSync(new URL('../styles/league_archive.css', import.meta.url), 'utf8');
    assert.ok(!/border(-\w+)?:\s*[2-9]px solid/.test(css));
});
