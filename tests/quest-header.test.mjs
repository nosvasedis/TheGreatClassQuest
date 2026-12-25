import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questHeaderHtml, questSwitchHtml } from '../ui/tabs/questHeader.mjs';
import { GATHERS, SWAGS, hemPath, hemY } from '../ui/tabs/valance.mjs';
import { mapTitleHtml, monthSprigSvg } from '../features/questArt/mapTitle.mjs';
import { MONTH_LOOKS, monthLookFor } from '../features/questWorld/monthLook.mjs';
import { PORTAL_SWIRL, REALM_CRESTS, TOKEN_RIMS } from '../features/questArt/questCrests.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the header keeps every hook the app listens to, once', () => {
    const html = read('templates/app/tabs/leaderboard.js');
    ['current-month-quest-title', 'quest-month-name', 'leaderboard-league-picker-btn', 'leaderboard-league-match-btn', 'class-history-btn']
        .forEach((id) => assert.equal(html.split(`'${id}'`).length - 1, 1, id));
    const board = questHeaderHtml({
        theme: 'x', tab: 'calendar-tab', title: 'T', month: { nameId: 'm', label: 'L' }, league: { pickerId: 'p', matchId: 'q' }, archive: { id: 'a', label: 'A', title: 'B' }
    });
    assert.match(board, /class="qh qh--x"/);
    assert.match(board, /class="league-bar__pick"/);
    assert.match(board, /id="q" class="[^"]*hidden/);
    assert.doesNotMatch(board, /undefined/);
});

test("Hero's Challenge has one header with every button in it", () => {
    const board = read('templates/app/tabs/leaderboard.js');
    ['current-month-hero-title', 'hero-month-name', 'student-leaderboard-league-picker-btn', 'student-leaderboard-league-match-btn', 'student-history-btn']
        .forEach((id) => assert.equal(board.split(`'${id}'`).length - 1, 1, id));
    ['view-by-class', 'view-by-league', 'metric-monthly', 'metric-total', 'open-prodigy-btn', 'open-trophy-room-btn']
        .forEach((id) => assert.ok(board.includes(id), id));
    const base = { theme: 'x', tab: 'calendar-tab', title: 'T', month: { nameId: 'm', label: 'L' }, league: { pickerId: 'p', matchId: 'q' }, archive: { id: 'a', label: 'A', title: 'B' } };
    assert.doesNotMatch(questHeaderHtml(base), /qh__deck|qh--decked/);
    assert.match(questHeaderHtml({ ...base, deck: '<i>d</i>' }), /qh--decked[\s\S]*qh__deck[\s\S]*<i>d<\/i>/);
    const sw = questSwitchHtml('View', [{ id: 'a1', icon: 'star', label: 'One' }, { id: 'a2', icon: 'flags', label: 'Two', more: 'Stars' }]);
    assert.equal((sw.match(/is-active/g) || []).length, 1);
    assert.match(sw, /id="a1"[^>]*aria-pressed="true"/);
    assert.match(sw, /id="a2"[^>]*aria-pressed="false"/);
});

test('each month of the school year has its own title, sprig and look', () => {
    const keys = [8, 9, 10, 11, 0, 1, 2, 3, 4, 5].map((month) => monthLookFor(new Date(2027, month, 15)));
    assert.equal(new Set(keys).size, 10);
    assert.equal(new Set(keys.map((key) => MONTH_LOOKS[key].chapter)).size, 10);
    keys.forEach((key) => {
        assert.ok(mapTitleHtml(key).includes(MONTH_LOOKS[key].chapter));
        assert.match(monthSprigSvg(key), /^<svg/);
        assert.doesNotMatch(monthSprigSvg(key), /NaN|undefined/);
    });
});

test('crests, rims and the Portal are inline drawings', () => {
    [...['bronze', 'silver', 'gold', 'crystal'].map((id) => REALM_CRESTS[id]), ...['gold', 'silver', 'bronze', 'slate'].map((id) => TOKEN_RIMS[id]), PORTAL_SWIRL.open, PORTAL_SWIRL.veiled]
        .forEach((src) => { assert.match(src, /^data:image\/svg\+xml/); assert.doesNotMatch(decodeURIComponent(src), /NaN|undefined/); });
});

test('the valance is one unbroken cloth, gathered under the sky\'s own stars', () => {
    const drape = read('ui/headerDrape.mjs');
    GATHERS.forEach((x) => assert.ok(new RegExp(`\\b${x}\\b`).test(drape), `a star at ${x}%`));
    Object.entries(SWAGS).forEach(([shape, swags]) => {
        swags.slice(1).forEach((swag, i) => assert.deepEqual(swag.slice(0, 2), swags[i].slice(4), `${shape} swag ${i + 1} starts where the last one ends`));
        assert.equal(swags[0][0], 0);
        assert.equal(swags.at(-1)[4], 1000);
        for (let x = 0; x <= 1000; x += 50) assert.equal(Math.round(hemY(shape, x)), Math.round(hemY(shape, 1000 - x)), 'both halves alike');
        assert.doesNotMatch(hemPath(shape), /NaN|undefined/);
    });
    GATHERS.forEach((x) => assert.ok(hemY('wide', x * 10) < hemY('wide', 500), 'the title rides in the deepest swag'));
});

test('eight tabs hang from the cord; Award Stars floats, because its sky is open', () => {
    ['leaderboard', 'shop', 'log', 'scroll', 'calendar', 'ideas'].forEach((tab) => assert.match(read(`templates/app/tabs/${tab}.js`), /questHeaderHtml\(/, tab));
    assert.doesNotMatch(read('templates/app/tabs/award.js'), /questHeaderHtml|valanceHtml/);
});
