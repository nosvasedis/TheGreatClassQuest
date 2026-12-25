// The greeting card of a special day on Home (features/homeTale.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayTaleHtml, splitTale, taleCompany, taleLook } from '../features/homeTale.mjs';

const css = readFileSync(new URL('../styles/home_village.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the first sentence is the greeting and the rest follows', () => {
    assert.deepEqual(splitTale('Merry Christmas to every hero and their family!'), { lead: 'Merry Christmas to every hero and their family!', more: '' });
    assert.deepEqual(splitTale('Greece answered "No!" Parades and flags.'), { lead: 'Greece answered "No!"', more: 'Parades and flags.' });
    assert.deepEqual(splitTale('May wreaths. It is also Holy Saturday \u{1F56F}\uFE0F'), { lead: 'May wreaths.', more: 'It is also Holy Saturday' });
    assert.deepEqual(splitTale(''), { lead: '', more: '' });
});

test('every scene has a mood with colours of its own, and pictures that do not repeat the ring', () => {
    ['camp', 'weekend', 'holiday', 'winter', 'spring', 'summer', 'sealed', 'national', 'remembrance', 'kites', 'flowers', 'dove', 'local', 'letters', 'celebration', 'unknown'].forEach((scene) => {
        assert.ok(css.includes(`.hv-tale[data-look="${taleLook(scene)}"]`), scene);
        const company = taleCompany(scene, '\u{1F514}');
        assert.ok(company.length >= 1 && company.length <= 3 && !company.includes('bell'), scene);
        assert.match(dayTaleHtml({ scene, icon: '\u{1F514}', words: 'Hello.' }), /hv-tale__company/); // throws on a picture nobody drew
    });
    assert.deepEqual(taleCompany('remembrance', ''), ['branch'], 'a day of memory stays quiet');
});

test('the words are escaped and an empty day has no card', () => {
    const html = dayTaleHtml({ scene: 'winter', icon: '', words: '<b>Hi</b>', next: { label: 'Next lessons', when: '<i>Fri</i>' } });
    assert.doesNotMatch(html, /<b>Hi|<i>Fri/);
    assert.equal(dayTaleHtml({ scene: 'winter', words: '' }), '');
});

test('Home speaks with one rounded voice', () => {
    assert.match(css, /--gcq-font-body: var\(--gcq-font-round\)/);
    assert.match(css, /\n    font-family: var\(--gcq-font-round\);/);
});
