import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { farRealmHtml, realmParty, villageRealmHtml } from '../features/homeRealm.mjs';
import { untilWords } from '../features/homeSundialWords.mjs';
import { isFeastDay } from '../features/homeSchoolFacts.mjs';

const art = (name) => `/${name}.avif`;
const through = { open: true, completed: true };
const sealed = { open: false, state: 'sealed', runes: [{ id: 'a', met: false }] };
const party = (percent, more = {}) => realmParty({ stars: percent, goal: 100, portal: percent >= 100 ? through : null, ...more });

test('only a class that stepped through the Portal counts past 100%', () => {
    assert.equal(party(140, { portal: sealed }).reach, 100);
    assert.equal(party(140).reach, 140);
    assert.equal(party(260).reach, 200);
    assert.equal(realmParty({ stars: 5, goal: 0 }).reach, 0);
});

test('the Portal and the Palace grow clearer as the classes near them', () => {
    const far = (percent, more) => farRealmHtml({ parties: [party(percent, more)], shining: 3 }, { art });
    assert.match(far(35), /data-isle="asleep"/);
    assert.match(far(90), /data-isle="awake"/);
    assert.match(far(104, { portal: sealed }), /data-isle="gate"/);
    assert.match(far(130), /data-isle="open"/);
    assert.equal(far(130).match(/is-lit/g).length, 2); // 110 and 125
    assert.equal(far(104, { portal: sealed }).match(/is-lit/g), null);
    assert.match(farRealmHtml({}, { art, view: 'tall' }), /hr-palace/);
});

test('the distance is scenery: nothing to press, no balloons, no banners, and it never follows the pointer', async () => {
    for (const view of ['wide', 'tall']) {
        const realm = { parties: [party(130)], shining: 3, feast: true };
        const html = farRealmHtml(realm, { art, view }) + villageRealmHtml(realm, { art, view });
        assert.doesNotMatch(html, /<button|data-action|title=|balloon|banner/);
        assert.equal(html.match(/<div class="hv-box[^>]*aria-hidden="true"/g).length, 2);
    }
    const life = await readFile(new URL('../features/homeRealmLife.js', import.meta.url), 'utf8');
    assert.doesNotMatch(life, /pointermove|mousemove/);
});

test('days to remember quietly are no feast; birthdays are', () => {
    assert.equal(isFeastDay({ day: { name: 'Polytechnic Day', scene: 'remembrance' }, soon: [{ inDays: 0, icon: '🎂' }] }), false);
    assert.equal(isFeastDay({ day: { name: 'Carnival', scene: 'kites' } }), true);
    assert.equal(isFeastDay({ soon: [{ inDays: 0, icon: '🎂' }] }), true);
    assert.equal(isFeastDay({ soon: [{ inDays: 1, icon: '🎂' }, { inDays: 0, icon: '📜' }] }), false);
});

test('the sundial says how long until the sun sets', () => {
    assert.equal(untilWords(125 * 60000), 'in 2 h 5 min');
    assert.equal(untilWords(120 * 60000), 'in 2 h');
    assert.equal(untilWords(40 * 60000), 'in 40 min');
    assert.equal(untilWords(1000), 'right now');
});

test('the realm and the sundial move by transform and opacity alone', async () => {
    for (const file of ['home_realm', 'home_sundial']) {
        const css = (await readFile(new URL(`../styles/${file}.css`, import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) {
            const moved = [...body.matchAll(/([a-z-]+):/g)].map((m) => m[1]).filter((p) => !['transform', 'opacity'].includes(p));
            assert.deepEqual(moved, [], `${name} in ${file}.css`);
        }
        assert.match(css, /prefers-reduced-motion: reduce/);
        assert.match(css, /data-wx-lite="1"/);
    }
});
