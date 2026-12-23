import test from 'node:test';
import assert from 'node:assert/strict';
import { shieldPanes, paneScale, crackStage, shieldSvg, eldhornHtml } from '../features/realmRaidArt.mjs';
import { hallHtml, raidCardHtml, howItWorksHtml, menuSheetHtml, worldKey } from '../ui/modals/realmRaidView.mjs';
import { raidWindow, raidOn, addDays } from '../features/realmRaidCore.mjs';

const row = (classId, share, stars, extra = {}) => ({ classId, name: `Class ${classId}`, logo: '🦉', league: 'B', share, stars, pct: share ? stars / share : 0, valor: share > 0 && stars >= share, lessonDates: [], reasons: {}, heroMix: {}, ...extra });

function viewOn(day, { stars = 4, broken = false, legendary = false } = {}) {
    const raid = raidOn(raidWindow('winter', 2026, { holidays: [] }), addDays(raidWindow('winter', 2026, { holidays: [] }).start, day));
    const rows = [row('a', 20, stars), row('b', 10, 10), row('<c>', 0, 0)];
    const dealt = rows.reduce((sum, r) => sum + r.stars, 0);
    return { raid, rows, status: { hp: 30, dealt, broken, legendary, classes: rows }, tally: { byClass: {}, byDay: {}, byDayClass: {}, byClassReason: {} } };
}

test('every class in the raid has its own pane, and they fill the ring without overlapping', () => {
    for (const n of [1, 2, 8, 22, 40]) {
        const panes = shieldPanes(Array.from({ length: n }, (_, i) => row(`c${i}`, 1 + (i % 5) * 9, 0)));
        assert.equal(panes.length, n);
        panes.forEach((p, i) => { assert.ok(p.a1 > p.a0); if (i) assert.ok(Math.abs(p.a0 - panes[i - 1].a1) < 1e-9); });
        assert.ok(Math.abs(panes.at(-1).a1 - panes[0].a0 - 282) < 1e-6, 'leaves the gap at the bottom');
        assert.ok(Math.min(...panes.map((p) => p.a1 - p.a0)) > (n > 30 ? 3 : 4), `${n}: no pane is too thin`);
    }
    assert.deepEqual(shieldPanes([row('x', 0, 0)]), []);
});

test('a pane fills from nothing to whole, and the shield cracks as it empties', () => {
    assert.equal(paneScale(0), 0);
    assert.equal(paneScale(1), 1);
    assert.equal(paneScale(3), 1);
    assert.ok(paneScale(0.2) < paneScale(0.6));
    assert.deepEqual([0, 0.2, 0.5, 0.8].map((p) => crackStage(p)), [0, 1, 2, 3]);
    assert.equal(crackStage(1, true), 0);
});

test('the drawings carry no broken numbers and escape names', () => {
    const svg = shieldSvg('winter', [row('a', 5, 2, { name: '<b>x</b>' })], { button: true });
    assert.doesNotMatch(svg, /NaN|undefined|<b>x/);
    for (const season of ['winter', 'carnival', 'summer']) assert.doesNotMatch(decodeURIComponent(eldhornHtml(season, { mood: 'bow', crown: true })), /NaN|undefined/);
});

test('the hall reads well in every phase and shows every hero by name', () => {
    const roster = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, name: `Hero${i}`, stars: i % 2 }));
    for (const [day, extra] of [[-3, {}], [1, {}], [2, { broken: true }], [2, { broken: true, legendary: true }], [6, {}], [6, { broken: true }]]) {
        const view = viewOn(day, extra);
        const html = hallHtml(view, { focusId: 'a', roster });
        assert.doesNotMatch(html, /NaN|undefined|\[object|\+\d+ more/, `day ${day}`);
        roster.forEach((h) => assert.ok(html.includes(`>${h.name}<`), `${h.name} on day ${day}`));
        assert.doesNotMatch(raidCardHtml(view, { focusId: 'a' }), /NaN|undefined/);
        assert.doesNotMatch(howItWorksHtml(view) + menuSheetHtml(view, { year: [] }), /NaN|undefined/);
    }
});

test('new stars do not redraw the picture, a broken shield does', () => {
    assert.equal(worldKey(viewOn(1, { stars: 4 })), worldKey(viewOn(1, { stars: 5 })));
    assert.notEqual(worldKey(viewOn(1)), worldKey(viewOn(1, { broken: true })));
});

test('nothing in the raid starts by itself: films and strikes only follow a press', async () => {
    const { readFileSync } = await import('node:fs');
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const raid = read('features/realmRaid.js');
    assert.equal(raid.match(/playDueCutscene\(/g).length, 1, 'one place plays a film');
    assert.ok(raid.indexOf('playDueCutscene(') > raid.indexOf('export async function openRealmRaid'));
    const hall = read('ui/modals/realmRaid.js');
    assert.equal(hall.match(/[^\w]strike\(/g).length, 2, 'defined once, called once (from its button)');
    assert.match(hall, /battle\) \{ strike\(battle\.dataset\.rrBattle\)/);
});

test('a strike shows the raid as it is now, even when the shield breaks while the battle loads', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('../ui/modals/realmRaid.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const strikeSource = source.match(/async function strike\(mode\) \{[\s\S]*?\n\}/)[0];
    for (const breaksWhileLoading of [true, false]) {
        const whole = { name: 'whole' };
        const broken = { name: 'broken' };
        let now = breaksWhileLoading ? whole : broken;
        let loaded;
        const drawn = [];
        const played = [];
        const hall = { view: () => now, focusId: 'c1', worldDue: !breaksWhileLoading, battle: null, starting: false, root: { querySelector: () => null } };
        const deps = {
            hall,
            battleFor: (view) => ({ all: { day: 'd', turns: [1], view }, fresh: { turns: [] } }),
            rosterFor: () => [],
            strikesModule: () => new Promise((resolve) => { loaded = resolve; }),
            closeOver() {}, reducedMotion: () => true, saveBattleSeen() {}, render() {},
            drawWorld: (view) => { hall.worldDue = false; drawn.push(view.name); },
        };
        const strike = new Function(...Object.keys(deps), `${strikeSource}; return strike;`)(...Object.values(deps));
        const done = strike('all');
        // What breakShield does when the last star lands before the battle is ready.
        if (breaksWhileLoading) { now = broken; hall.worldDue = true; }
        loaded({ playStrikes: ({ view, battle }) => { played.push(view.name, battle.view.name); return { done: Promise.resolve() }; } });
        await done;
        assert.deepEqual(drawn, ['broken']);
        assert.deepEqual(played, ['broken', 'broken']);
        assert.equal(hall.starting, false);
    }
});
