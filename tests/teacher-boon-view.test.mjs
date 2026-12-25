import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONSTELLATIONS, boonLine, constellationSvg, heroSlotHtml, heroesHtml, letterHtml, reasonsHtml, skyHtml } from '../ui/modals/teacherBoonView.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const heroes = [
    { id: 'a', name: 'Maria <b>', stars: 9, rank: 1 }, { id: 'b', name: 'Eleni', stars: 9, rank: 1 },
    { id: 'c', name: 'Iris', stars: 0, rank: 3, honour: { kind: 'rising', label: 'Rising Star', title: "October's Rising Star" } }
];

test('every reason has its own constellation, and its lines join real stars', () => {
    const keys = [...read('features/boons.js').split('TEACHER_BOON_PRESETS')[1].split('];')[0].matchAll(/key: '(\w+)'/g)].map((m) => m[1]);
    assert.equal(keys.length, 6);
    for (const key of keys) assert.ok(CONSTELLATIONS[key], key);
    for (const [key, { p, l, f, big }] of Object.entries(CONSTELLATIONS)) {
        for (const id of [...l.flat(), ...f.flat(), big]) assert.ok(p[id], `${key} star ${id}`);
        assert.doesNotMatch(constellationSvg(key), /undefined|NaN/);
    }
});

test('a tie shares its place, no stars means no place, names are escaped', () => {
    const html = heroesHtml(heroes, { selectedId: 'b' });
    assert.equal(html.match(/title="Tied for 1st place"/g).length, 2);
    assert.doesNotMatch(html, /3rd place|<b>/);
    assert.equal(html.match(/aria-checked="true"/g).length, 1);
    assert.match(html, /Rising Star/);
});

test('a sealed month shows neither stars nor places, on the tiles or on the hill', () => {
    assert.doesNotMatch(heroesHtml(heroes, { sealed: true }), /tb-hero__stars|tb-hero__place|this month/);
    assert.match(heroSlotHtml(heroes[1], { stars: null }), /Month sealed/);
    assert.match(heroSlotHtml(heroes[1], { stars: 0 }), /<b>0<\/b> this month/);
});

test('the line says what is missing, then the whole gift', () => {
    assert.equal(boonLine({}).button, 'Choose a hero');
    assert.equal(boonLine({ name: 'Nikos' }).button, 'Choose what for');
    assert.match(boonLine({ name: 'Nikos', label: 'Kindness' }).sentence, /^Nikos gets 2 stars for Kindness\./);
    assert.match(boonLine({ name: 'Nikos', words: 'Helped' }).sentence, /^Nikos gets 2 stars\./);
});

test('own words can stand beside a reason or alone', () => {
    assert.equal(skyHtml({}), '');
    assert.match(skyHtml({ words: 'a < b' }), /a &lt; b/);
    assert.match(skyHtml({ presetKey: 'kindness', label: 'Kindness', words: 'Shared' }), /Kindness[\s\S]*Shared/);
    assert.match(reasonsHtml([{ key: 'bravery', label: 'Bravery' }], 'bravery'), /aria-checked="true"/);
});

test('the letter leaves out what is not known', () => {
    const html = letterHtml({ month: 'June' });
    assert.match(html, /A hero who has left the class/);
    assert.doesNotMatch(html, /Given|next boon|undefined/);
    assert.match(letterHtml({ teacher: 'Mr. Nasos', givenOn: '27 November' }), /Given by Mr\. Nasos on 27 November/);
});

test('every id the controller reads is in the window', () => {
    const shell = read('templates/modals/misc.js');
    const ids = new Set([...read('ui/modals/teacherBoon.js').matchAll(/'(teacher-boon-[a-z-]+)'/g)].map((m) => m[1]));
    ids.delete('teacher-boon-');
    for (const id of ids) assert.ok(shell.includes(`id="${id}"`), id);
});
