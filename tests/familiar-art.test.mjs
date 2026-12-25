// Every child's familiar and egg is its own: the same look always gives the same picture, and no two
// children of a species ever get exactly the same one, even with the same colours (preset).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { colourGap, describeFamiliar, eggTints, familiarGrowthTraits, getFamiliarPresets } from '../features/familiarForge.mjs';
import { creatureRecipe, eggRecipe, recipeKey } from '../features/familiarArt/recipe.mjs';
import { filesFor, partsOf } from '../features/familiarArt/paint.mjs';
import { KIN_ORDER } from '../features/familiarArt/names.mjs';
import { AIR, eggLayout, layoutOf } from '../features/familiarArt/layout.mjs';
import { WINGED } from '../features/familiarArt/shapes.mjs';
import { familiarMarkup } from '../features/familiarArt/markup.mjs';

const FORMS = [1, 2, 3, 4, 5];
const KIDS = 300;
const seedOf = (i) => (i * 7919 + 101) % 2147483647;
const genomeOf = (species, i, preset = getFamiliarPresets(species)[0].id) => describeFamiliar(species, { v: 2, preset, seed: seedOf(i) });
const eggOf = (genome, progress) => eggRecipe(genome, progress, eggTints(genome));
const books = Object.fromEntries(KIN_ORDER.map((s) => [s, JSON.parse(readFileSync(new URL(`../assets/familiars/${s}.json`, import.meta.url), 'utf8'))]));
const picture = (name) => existsSync(new URL(`../assets/familiars/${name}.webp`, import.meta.url));

for (const species of KIN_ORDER) {
    test(`${species}: ${KIDS} children with the same colours, and never two equal familiars or eggs`, () => {
        const genomes = Array.from({ length: KIDS }, (_, i) => genomeOf(species, i));
        for (const form of FORMS) {
            assert.equal(new Set(genomes.map((g) => recipeKey(creatureRecipe(g, form)))).size, KIDS, `form ${form}`);
        }
        assert.equal(new Set(genomes.map((g) => recipeKey(eggOf(g, 0)))).size, KIDS, 'eggs');
    });

    test(`${species}: heads, bodies, tails and egg designs all really vary`, () => {
        const presets = getFamiliarPresets(species); const kinds = (list, part) => new Set(list.map((r) => r[part])).size;
        const recipes = Array.from({ length: KIDS }, (_, i) => creatureRecipe(genomeOf(species, i, presets[i % presets.length].id), 5));
        for (const [part, many] of [['head', 12], ['body', 3], ['tail', 8], ['wings', WINGED[species] ? 5 : 1]]) assert.equal(kinds(recipes, part), many, part);
        assert.ok(kinds(recipes, 'eyes') >= 13, 'eyes');
        // Even a class where everybody drew the same kind and colours sees different animals.
        const same = Array.from({ length: KIDS }, (_, i) => creatureRecipe(genomeOf(species, i), 5));
        assert.equal(kinds(same, 'head'), 12); assert.equal(kinds(same, 'tail'), 8);
        const outline = (r) => [r.head, r.tail, r.wings, r.eyes].join(); let alike = 0; let pairs = 0;
        for (let i = 0; i < KIDS; i++) for (let j = 0; j < i; j++) { pairs += 1; if (outline(same[i]) === outline(same[j])) alike += 1; }
        assert.ok(alike / pairs < 0.01, `${alike} of ${pairs} pairs share ears, tail, wings and eyes`);
        assert.equal(new Set(Array.from({ length: KIDS }, (_, i) => eggOf(genomeOf(species, i), 0).design)).size, 3);
    });

    test(`${species}: every picture a familiar or egg asks for has been made`, () => {
        const files = new Set();
        const presets = getFamiliarPresets(species);
        for (let i = 0; i < KIDS; i++) {
            const genome = genomeOf(species, i, presets[i % presets.length].id);
            for (const form of FORMS) {
                const recipe = creatureRecipe(genome, form);
                const book = books[species][form];
                for (const file of filesFor(recipe)) {
                    assert.ok(book.files[file] && book.files[`${file}-s`], `${species} form ${form}: ${file}`);
                    files.add(`${species}-${form}_${file}`);
                }
                for (const [part, layers] of partsOf(recipe)) {
                    // Not every animal has every wing or leg; what a child was promised must be there.
                    if (!['head', 'body', 'eyes', 'lids', 'cloth', 'hat', 'tail'].includes(part)) continue;
                    for (const [file, layer] of layers) assert.ok(book.files[file].at[layer], `${species} form ${form}: ${file} ${layer}`);
                }
                assert.doesNotMatch(JSON.stringify(layoutOf(recipe.shape, book.pins, book.floor)), /null/);
            }
            for (const progress of [0, 50, 80, 100]) {
                const recipe = eggOf(genome, progress);
                const [file] = filesFor(recipe);
                assert.ok(books[species].egg.files[file].at[`egg${recipe.crack}_${recipe.design}`], file);
                files.add(`${species}-egg_${file}`);
            }
            assert.doesNotMatch(JSON.stringify(eggLayout(eggOf(genome, 0).shape, 420, 381)), /null/);
        }
        for (const name of files) assert.ok(picture(name) && picture(`${name}-s`), name);
    });
}

test('children with the same colour set still get clearly different colours', () => {
    const keys = ['main', 'second', 'belly', 'accent', 'eye'];
    for (const species of KIN_ORDER) {
        for (const preset of getFamiliarPresets(species)) {
            const paints = Array.from({ length: 60 }, (_, i) => genomeOf(species, i, preset.id).palette);
            let pairs = 0;
            let close = 0;
            for (let a = 0; a < paints.length; a++) {
                for (let b = a + 1; b < paints.length; b++) {
                    pairs += 1;
                    // Two colours out of five that anyone can tell apart (the few pairs left still differ in their parts).
                    if (keys.filter((key) => colourGap(paints[a][key], paints[b][key]) > 90).length < 2) close += 1;
                }
            }
            assert.ok(close / pairs < 0.1, `${preset.id}: ${close} of ${pairs} pairs look alike`);
            for (const paint of paints) assert.ok(colourGap(paint.main, paint.second) > 60, `${preset.id}: the second colour is lost on the coat`);
        }
    }
});

test('a saved look gives the same familiar every time', () => {
    for (const species of KIN_ORDER) {
        for (const form of FORMS) assert.equal(recipeKey(creatureRecipe(genomeOf(species, 5), form)), recipeKey(creatureRecipe(genomeOf(species, 5), form)));
        assert.equal(recipeKey(eggOf(genomeOf(species, 5), 60)), recipeKey(eggOf(genomeOf(species, 5), 60)));
    }
});

test('no ear, tail or wing is cut off at the edge of its picture', () => {
    for (const species of KIN_ORDER) for (const form of FORMS) {
        const { size, files } = books[species][form];
        for (const [file, { at }] of Object.entries(files)) {
            if (file.endsWith('-s') || !/^(head|tail|body|wings|base|kin)/.test(file)) continue;
            for (const [layer, [, , w, h, x, y]] of Object.entries(at)) if (x !== undefined) assert.ok(x > -AIR && y > -AIR && x + w < size + AIR && y + h < size + AIR, `${species} form ${form}: ${file} ${layer} at ${x},${y} ${w}x${h}`);
        }
    }
});

test('a familiar grows with its look: the same head, body, tail and coat colours at every form', () => {
    for (const species of KIN_ORDER) {
        for (let i = 0; i < 40; i++) {
            const all = FORMS.map((form) => creatureRecipe(genomeOf(species, i), form));
            for (const key of ['head', 'body', 'tail', 'eyes']) assert.equal(new Set(all.map((r) => r[key])).size, 1, `${species} ${key}`);
            assert.equal(new Set(all.map((r) => JSON.stringify(r.paint))).size, 1);
        }
    }
});

test('the light grows: a sigil from form 3, a glow behind from form 4', () => {
    for (let i = 0; i < 60; i++) {
        const lights = FORMS.map((form) => creatureRecipe(genomeOf('starfoal', i), form).light);
        assert.deepEqual(lights.map((l) => Boolean(l.sigil)), [false, false, true, true, true]);
        assert.deepEqual(lights.slice(0, 3).map((l) => l.behind.length), [0, 0, 0]);
    }
});

test('the journal names what grows on a familiar in plain words', () => {
    for (let i = 0; i < 60; i++) {
        const traits = familiarGrowthTraits(genomeOf('frostpaw', i), 5);
        assert.ok(traits.length > 0);
        assert.doesNotMatch(traits.join(), /undefined|null/);
    }
});

test('the markup carries the look, the form or the egg, and nothing that could break out of it', () => {
    const genome = genomeOf('tidefin', 3);
    const alive = familiarMarkup(genome, { level: 4, marks: 2 });
    assert.match(alive, /^<familiar-art [^<>]*form="4"[^<>]*marks="2"[^<>]*><\/familiar-art>$/);
    assert.match(familiarMarkup(genome, { egg: 85, chip: true }), /fc-egg--soon[^<>]* egg="85" chip/);
    assert.equal(familiarMarkup(null), '');
});
