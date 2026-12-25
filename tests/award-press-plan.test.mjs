import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PRESS_FRESH_MS, PRESS_KINDS, arcStops, isFreshPress, leadPlan } from '../features/awardPressPlan.mjs';
import { AWARD_CHARMS, charmHtml } from '../ui/awardCharms.mjs';
import { buildAwardAttendanceHtml } from '../features/awardCloudCard.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a press opens its window at once for the Quest Remote, and after a blink for a hand', () => {
    assert.equal(leadPlan({ quick: true }).hold, 0);
    const hand = leadPlan({});
    assert.ok(hand.hold > 0 && hand.hold <= 200);
    assert.ok(leadPlan({ lite: true }).trail < hand.trail);
    assert.equal(leadPlan({ reduced: true }).still, true);
});

test('a flight starts and lands exactly where it is told, and rises on the way', () => {
    const stops = arcStops({ from: { x: 0, y: 0, s: 1 }, to: { x: 200, y: 40, s: 2 }, lift: 60, turn: 0, stops: 9 });
    assert.deepEqual([stops[0].x, stops[0].y], [0, 0]);
    assert.deepEqual([Math.round(stops.at(-1).x), Math.round(stops.at(-1).y)], [200, 40]);
    assert.ok(stops[4].y < 0);
});

test('only a recent press on the same hero starts the moon or the sun from its button', () => {
    const press = { id: 'a', at: 1000, x: 1, y: 1 };
    assert.equal(isFreshPress(press, 'a', 1000 + PRESS_FRESH_MS - 1), true);
    assert.equal(isFreshPress(press, 'b', 1001), false);
    assert.equal(isFreshPress(press, 'a', 1001 + PRESS_FRESH_MS), false);
    assert.equal(isFreshPress(null, 'a', 1000), false);
});

test('every kind of thing on the tab has an answer or a path of its own', () => {
    const source = read('../ui/awardPress.js');
    const elsewhere = ['welcome', 'star', 'gift']; // leadToWelcome, ui/awardFx.js
    for (const kind of PRESS_KINDS.map((entry) => entry.kind || entry[0])) {
        if (elsewhere.includes(kind)) continue;
        assert.match(source, new RegExp(`\\n    ${kind}(\\(|:)`), kind);
    }
});

test('every icon has its picture and its rule, and nothing else is in the folder unused', () => {
    const css = read('../styles/award_charms.css');
    for (const name of AWARD_CHARMS) {
        assert.ok(css.includes(`.aw-charm--${name} { background-image: url("../assets/award-charms/${name}.svg"); }`), name);
        assert.match(charmHtml(name), /aria-hidden="true"/);
    }
    const files = readdirSync(new URL('../assets/award-charms/', import.meta.url)).map((f) => f.replace('.svg', ''));
    assert.deepEqual(files.filter((f) => f !== 'dusk-hill').sort(), [...AWARD_CHARMS].sort());
    assert.throws(() => charmHtml('fa-star'));
});

test('the clouds use the app\'s own icons, not the stock font', () => {
    assert.doesNotMatch(read('../features/awardCloudCard.mjs'), /class="fas /);
    assert.doesNotMatch(read('../templates/app/tabs/award.js'), /class="fas /);
});

test('each attendance state keeps the buttons the app listens for', () => {
    assert.match(buildAwardAttendanceHtml('absent-offer', 'Maria'), /data-action="mark-absent"/);
    const back = buildAwardAttendanceHtml('returning', 'Maria');
    for (const action of ['welcome-back', 'mark-present', 'mark-absent']) assert.ok(back.includes(`data-action="${action}"`), action);
    assert.match(buildAwardAttendanceHtml('away-today', 'Maria'), /data-action="mark-present"/);
    assert.doesNotMatch(buildAwardAttendanceHtml('away-no-lesson', 'Maria'), /<button/);
    assert.doesNotMatch(buildAwardAttendanceHtml('away-today', '<b>x</b>'), /<b>x/);
});
