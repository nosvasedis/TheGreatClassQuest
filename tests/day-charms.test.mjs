import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { DAY_CHARMS, charmPicture, dayCharmHtml, dayCharmName, quietCharmHtml } from '../ui/dayCharms.mjs';
import { dayTipHtml } from '../ui/dayTip.mjs';
import { addDaysIso, describeSchoolDay } from '../utils/schoolCalendar.mjs';

const css = readFileSync(new URL('../styles/day_charms.css', import.meta.url), 'utf8');

test('every drawn picture has its file and its rule, and no file is left over', () => {
    for (const name of DAY_CHARMS) {
        assert.ok(existsSync(new URL(`../assets/day-charms/${name}.svg`, import.meta.url)), `${name}.svg`);
        assert.ok(css.includes(`.dc--${name} {`), `.dc--${name}`);
    }
    const files = readdirSync(new URL('../assets/day-charms/', import.meta.url)).map((f) => f.replace('.svg', '')).sort();
    assert.deepEqual(files, DAY_CHARMS);
});

test('every special day of two school years has a picture of its own', () => {
    const missing = new Set();
    for (let iso = '2026-09-01'; iso < '2028-09-01'; iso = addDaysIso(iso, 1)) {
        const { headline } = describeSchoolDay(iso);
        for (const day of [headline, headline?.also]) {
            if (day && !dayCharmName(day.icon, day.key)) missing.add(`${day.name} ${day.icon}`);
        }
    }
    assert.deepEqual([...missing], []);
});

test('an emoji nobody has drawn stays, and is escaped', () => {
    assert.match(dayCharmHtml('🦉'), /dc-glyph.*🦉/);
    assert.ok(!dayCharmHtml('<img src=x>').includes('<img'));
    assert.throws(() => charmPicture('no-such-picture'), /Unknown day charm/);
    assert.equal(dayCharmName('🕊', ''), dayCharmName('🕊️', ''));
});

test('two quiet days in a row in the Christmas break look different', () => {
    assert.notEqual(quietCharmHtml('winter', 28, '🎄'), quietCharmHtml('winter', 29, '🎄'));
});

test('the picture card of a day escapes its words', () => {
    const html = dayTipHtml({ picture: charmPicture('egg'), title: '<b>x</b>', blurb: '<i>y</i>', when: '1 May', state: 'No lessons', closed: true });
    assert.ok(!html.includes('<b>x') && !html.includes('<i>y'));
    assert.match(html, /is-closed/);
});
