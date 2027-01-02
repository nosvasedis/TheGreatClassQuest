import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLOUD_SIGNS, signCharm, signWords, cloudSignHtml } from '../ui/cloudSignsView.mjs';
import { SIGN_ORDER, chooseSigns } from '../ui/cloudSignOrder.mjs';
import { raceCallsTheClass } from '../features/questWorld/raceNews.mjs';
import { isLastLessonBy } from '../features/dockRemindersCore.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every cloud sign has words, a charm for its tip and a picture', () => {
    for (const [kind, sign] of Object.entries(CLOUD_SIGNS)) {
        assert.ok(signCharm(kind), kind);
        // "Name: what waits" is what the tip splits into its ribbon and its line.
        assert.match(signWords[kind]({}), /^[^:]{2,42}: \S/, kind);
        if (sign.picture) assert.match(sign.picture(), /^data:image\/svg\+xml,/, kind);
    }
    assert.match(signWords.ceremony({ monthName: 'December' }), /December's ceremony is ready/);
    assert.match(signWords.starfall({ classNames: ['Lions', 'Owls'] }), /waiting for Lions and Owls\./);
});

test('a sign is hidden from screen readers and never writes words on the cloud', () => {
    const html = cloudSignHtml('starfall', 'x.webp');
    assert.match(html, /aria-hidden="true"/);
    assert.equal(html.replace(/<[^>]+>/g, '').trim(), '');
});

test('the signs rest for calm motion and the sleeping dock keeps them in sight', () => {
    const css = read('styles/cloud_signs.css');
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /cloud-dock--asleep \.nav-button\.has-cloud-sign:not\(\[data-cloud-sign="race"\]\) \{[^}]*opacity: 1/);
});

test('two signs at most, the most urgent first, one to a cloud', () => {
    const all = new Map(SIGN_ORDER.map(([kind]) => [kind, { kind }]));
    assert.deepEqual([...chooseSigns(all)].map(([tab, s]) => `${tab}:${s.kind}`), ['about-tab:treasure', 'guilds-tab:wheel']);
    // A crown and a chest share Home's cloud: the chest stands there, and the next tab gets its turn.
    assert.deepEqual([...chooseSigns(new Map([['race', {}], ['ceremony', {}], ['treasure', {}]])).values()].map((s) => s.kind), ['treasure', 'race']);
    // The race only speaks when it is quiet.
    assert.ok(![...chooseSigns(new Map([['race', {}], ['paper', {}], ['page', {}]])).values()].some((s) => s.kind === 'race'));
    assert.deepEqual(SIGN_ORDER.map(([kind]) => kind).sort(), Object.keys(CLOUD_SIGNS).sort());
});

const NOW = new Date('2026-12-04T17:10:00');
const LAST_LESSON = new Date('2026-12-02T17:30:00').getTime();
const league = (a, b, c = 20, up = {}) => [['a', a], ['b', b], ['c', c]].map(([key, reach]) => ({ key, reach, stars: reach, mine: key === 'a', up: Boolean(up[key]) }));
const sawThen = (a, b, c = 20, at = LAST_LESSON) => ({ at, parties: Object.fromEntries(Object.entries({ a, b, c }).map(([k, reach]) => [k, { reach, stars: reach, rank: 1 }])) });
const calls = (now, seen) => raceCallsTheClass(now, seen, { now: NOW });

test('the race calls a class only when the others travelled on since it last watched', () => {
    assert.equal(calls(league(40, 30), sawThen(30, 30)), false, 'its own stars never raise the pennant');
    assert.equal(calls(league(40, 32), sawThen(40, 30)), false, 'a star here and there is not worth a call');
    assert.equal(calls(league(40, 34, 22), sawThen(40, 30, 20)), true, 'together they came a good way');
    assert.equal(calls(league(40, 40.5), sawThen(40, 39.5)), true, 'a short way, but it passed this class');
    assert.equal(calls(league(40, 48, 22), sawThen(40, 30, 20, NOW.getTime() - 60000)), false, 'watched today: it rests until the next lesson');
    assert.equal(calls(league(40, 10), sawThen(40, 30)), false, 'going back is never news');
});

test('the race stays quiet with nobody to race, and keeps to the sky up in the sky', () => {
    assert.equal(calls(league(10, 0, 0), null), false);
    assert.equal(calls(league(0, 12, 0), null), true, 'the first race of the month');
    assert.equal(calls(league(40, 50).slice(0, 1), null), false);
    assert.equal(calls(league(120, 60, 20, { a: 1 }), sawThen(120, 40, 20)), false);
    assert.equal(calls(league(120, 130, 20, { a: 1, b: 1 }), sawThen(120, 110, 20)), true);
});

test("the race's words never give away what happened", () => {
    assert.doesNotMatch(signWords.race({ className: 'Lions' }), /\d|lead|first|ahead|pass/i);
});

test('the last lesson before the stall packs up', () => {
    const wedFri = (d) => [3, 5].includes(d.getDay());
    const end = new Date(2026, 11, 25);
    assert.equal(isLastLessonBy(new Date(2026, 11, 23, 17), end, wedFri), false);
    assert.equal(isLastLessonBy(new Date(2026, 11, 23, 17), end, (d) => wedFri(d) && d.getDate() < 24), true);
    assert.equal(isLastLessonBy(new Date(2026, 11, 24), end, wedFri), false, 'no lesson today');
    assert.equal(isLastLessonBy(new Date(2026, 11, 25, 17), end, wedFri), true);
});
