import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { AIR, eggLayout, layoutOf } from '../features/familiarArt/layout.mjs';
import { familiarMarkup } from '../features/familiarArt/markup.mjs';
import { KIN_ORDER } from '../features/familiarArt/names.mjs';
import { filesFor, partsOf } from '../features/familiarArt/paint.mjs';
import { creatureRecipe, eggRecipe, recipeKey } from '../features/familiarArt/recipe.mjs';
import { WINGED } from '../features/familiarArt/shapes.mjs';
import { colourGap, createFamiliarLook, describeFamiliar, eggTints, FAMILIAR_PALETTES, familiarGrowthTraits, familiarVoice, getFamiliarPresets, isFamiliarTrickReady, legacyFamiliarLook, resolveFamiliarLook, trickMonthKey } from '../features/familiarForge.mjs';
import { describeHabitat, HABITAT_SEASONS, HABITAT_SPECIES, HABITAT_TIMES, habitatPlaces, habitatSeason, habitatTimeOfDay, habitatWeather, habitatWeathers, homeTreasures, TREASURES } from '../features/familiarHabitat.mjs';
import { createFamiliarBond, estimateLegacyBond, FAMILIAR_MAX_LEVEL, FAMILIAR_STAGE_BOND, getEggAlertState, getFamiliarBond, getFamiliarProgress, getFamiliarProgressPercent, getFamiliarStarbond, getUnlockedFamiliarLevel, levelForBond, rollFamiliarBondOver } from '../features/familiarProgression.mjs';
import { familiarWords } from '../features/familiarStations.mjs';
import { readFileSync } from './helpers/source.mjs';

// Every child's familiar and egg is its own: the same look always gives the same picture, and no two
// children of a species ever get exactly the same one, even with the same colours (preset).
describe('Familiar art', () => {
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
});

describe('Familiar forge', () => {
const TYPES = ['emberfang', 'frostpaw', 'thornback', 'veilshade', 'sparkling'];
const LEGACY_VARIANTS = {
    emberfang: ['cindercrest', 'sunscale', 'lavatail', 'ashwing', 'sparkfang'],
    frostpaw: ['auroratail', 'crystalear', 'snowmask', 'glacierstep', 'winterbloom'],
    thornback: ['mosscrown', 'amberroot', 'fernback', 'stonehide', 'wildbloom'],
    veilshade: ['starveil', 'moonclaw', 'misttail', 'riftmark', 'nightspark'],
    sparkling: ['sunribbon', 'roseflare', 'haloheart', 'daybreak', 'goldsong']
};

test('every class has 30 distinct named presets', () => {
    for (const type of TYPES) {
        const presets = getFamiliarPresets(type);
        assert.equal(presets.length, 30, type);
        assert.equal(new Set(presets.map((p) => p.id)).size, 30, type);
        assert.equal(new Set(presets.map((p) => p.label)).size, 30, type);
    }
});

test('the old variant names survive as palettes, so migrated familiars keep their name', () => {
    for (const [type, keys] of Object.entries(LEGACY_VARIANTS)) {
        for (const key of keys) {
            const look = legacyFamiliarLook(type, 'student-1', key);
            assert.ok(look.preset.startsWith(`${key}-`), `${type}/${key} -> ${look.preset}`);
            assert.ok(FAMILIAR_PALETTES[type].some((p) => p.key === key));
        }
    }
});

test('a legacy familiar resolves to the same look on every screen, and a saved look wins', () => {
    const old = { typeId: 'frostpaw', state: 'alive', level: 2, variant: { key: 'snowmask', label: 'Snowmask' } };
    assert.deepEqual(resolveFamiliarLook(old, 'abc'), resolveFamiliarLook(old, 'abc'));
    const saved = { ...old, look: { v: 1, preset: 'polarnight-tundra', seed: 42 } };
    assert.deepEqual(resolveFamiliarLook(saved, 'abc'), saved.look);
    const broken = { ...old, look: { v: 1, preset: 'no-such-preset', seed: 42 } };
    assert.ok(resolveFamiliarLook(broken, 'abc').preset.startsWith('snowmask-'));
});

test('genomes are deterministic and varied', () => {
    const look = { v: 1, preset: 'lavatail-glider', seed: 1234 };
    assert.deepEqual(describeFamiliar('emberfang', look), describeFamiliar('emberfang', look));
    const seen = new Set();
    let rand = 7;
    const next = () => { rand = (rand * 16807) % 2147483647; return rand / 2147483647; };
    for (let i = 0; i < 200; i++) {
        const g = describeFamiliar('sparkling', createFamiliarLook('sparkling', next));
        seen.add([g.preset.id, g.eyes, g.marking, g.keepsake, g.blush].join('|'));
    }
    assert.ok(seen.size > 150, `only ${seen.size} distinct looks in 200 eggs`);
});

test('the trick is ready once a month from level 3', () => {
    const june = new Date(2026, 5, 10);
    assert.equal(trickMonthKey(june), '2026-06');
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 2 }, june), false);
    assert.equal(isFamiliarTrickReady({ state: 'egg', level: 0 }, june), false);
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 3, trickMonth: null }, june), true);
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 3, trickMonth: '2026-06' }, june), false);
    assert.equal(isFamiliarTrickReady({ state: 'alive', level: 3, trickMonth: '2026-05' }, june), true);
});

test('each familiar speaks with the voice of its species, at its own pitch', () => {
    const genome = describeFamiliar('thornback', { v: 1, preset: 'fernback-bloom', seed: 8 });
    assert.equal(familiarVoice(genome, 1).sound, 'call_thornback_1_hello');
    assert.equal(familiarVoice(genome, 3, 'happy').sound, 'call_thornback_3_happy');
    assert.equal(familiarVoice(genome, 1).rate, genome.voice);
    // (How deep each form sounds: tests/familiar-sounds.test.mjs.)
});
});

describe('Familiar habitat', () => {
const made = (name) => existsSync(new URL(`../assets/familiars/home/${name}.webp`, import.meta.url));
const SPECIES = ['emberfang', 'frostpaw', 'thornback', 'veilshade', 'sparkling', 'tidefin', 'stormwing', 'gemshell', 'starfoal', 'cloverhop'];

test('every species has its own home with six places (egg nest + five forms)', () => {
    assert.deepEqual([...HABITAT_SPECIES].sort(), [...SPECIES].sort());
    const homes = new Set();
    for (const typeId of SPECIES) {
        const places = habitatPlaces(typeId);
        assert.equal(places.length, 6, typeId);
        assert.equal(new Set(places).size, 6, `${typeId} places are all different`);
        homes.add(describeHabitat({ typeId, stage: 1, seed: 's', time: 'day', season: 'spring' }).home);
    }
    assert.equal(homes.size, SPECIES.length);
});

test('every species, form, time, season and weather has its own picture and light', () => {
    for (const typeId of SPECIES) {
        for (let stage = 0; stage <= 5; stage++) {
            for (const time of HABITAT_TIMES) {
                for (const season of HABITAT_SEASONS) {
                    for (const weather of habitatWeathers(season)) {
                        const h = describeHabitat({ typeId, stage, time, season, weather, seed: `${typeId}-${stage}` });
                        assert.ok(made(h.picture), h.picture);
                        assert.doesNotMatch(JSON.stringify(h), /NaN|undefined|null/);
                        assert.equal(h.time, time);
                        assert.equal(h.season, season);
                        assert.equal(h.weather, weather);
                        assert.equal(h.place, habitatPlaces(typeId)[stage]);
                    }
                }
            }
        }
    }
});

test('the home grows: every form has a picture of its own, by day, by night and as a postcard', () => {
    for (const typeId of SPECIES) {
        const pictures = new Set();
        for (let stage = 0; stage <= 5; stage++) {
            pictures.add(describeHabitat({ typeId, stage, time: 'day' }).picture);
            pictures.add(describeHabitat({ typeId, stage, time: 'night' }).picture);
            assert.ok(made(`${typeId}-${stage}-card`));
        }
        assert.equal(pictures.size, 12, typeId);
    }
});

test('the same student always has the same three treasures at home; other students have others', () => {
    assert.deepEqual(homeTreasures('stu-a'), homeTreasures('stu-a'));
    const homes = Array.from({ length: 300 }, (_, i) => homeTreasures(`stu-${i}`));
    assert.equal(new Set(homes.map((h) => JSON.stringify(h))).size, 300);
    for (const home of homes) assert.equal(new Set(home.map((t) => t.name)).size, 3);
    for (const name of TREASURES) assert.ok(made(`own_${name}`), name);
});

test('clock and calendar pick the time of day and the season', () => {
    assert.equal(habitatTimeOfDay(new Date(2026, 10, 2, 6, 30)), 'dawn');
    assert.equal(habitatTimeOfDay(new Date(2026, 10, 2, 10, 0)), 'day');
    assert.equal(habitatTimeOfDay(new Date(2026, 10, 2, 18, 0)), 'dusk');
    assert.equal(habitatTimeOfDay(new Date(2026, 10, 2, 23, 0)), 'night');
    assert.equal(habitatSeason(new Date(2026, 3, 1)), 'spring');
    assert.equal(habitatSeason(new Date(2026, 6, 1)), 'summer');
    assert.equal(habitatSeason(new Date(2026, 10, 1)), 'autumn');
    assert.equal(habitatSeason(new Date(2027, 0, 10)), 'winter');
});

test("today's weather stays the same all day and fits the season", () => {
    const morning = habitatWeather('winter', 'seed', new Date(2027, 0, 10, 8));
    const evening = habitatWeather('winter', 'seed', new Date(2027, 0, 10, 19));
    assert.equal(morning, evening);
    assert.ok(habitatWeathers('winter').includes(morning));
});

test('every species has its own bowl, food, ball and words', () => {
    const sounds = new Set();
    for (const typeId of SPECIES) {
        for (const thing of ['bowl', 'bite', 'ball']) assert.ok(made(`${thing}_${typeId}`), `${thing} ${typeId}`);
        const w = familiarWords(typeId);
        assert.ok(w.sound && w.food, typeId);
        sounds.add(w.sound);
    }
    assert.equal(sounds.size, SPECIES.length);
});
});

describe('Familiar progression', () => {
const egg = (purchase, extra = {}) => ({ typeId: 'emberfang', state: 'egg', level: 0, starsWhenPurchased: purchase, ...extra });
const alive = (level, purchase, extra = {}) => ({ typeId: 'emberfang', state: 'alive', level, starsWhenPurchased: purchase, ...extra });

test('stages follow the bond: hatch at 20, then 80, 160, 300, 500', () => {
    assert.deepEqual(FAMILIAR_STAGE_BOND, [0, 20, 80, 160, 300, 500]);
    assert.equal(FAMILIAR_MAX_LEVEL, 5);
    assert.equal(levelForBond(0), 0);
    assert.equal(levelForBond(19), 0);
    assert.equal(levelForBond(20), 1);
    assert.equal(levelForBond(FAMILIAR_STAGE_BOND[2]), 2);
    assert.equal(levelForBond(FAMILIAR_STAGE_BOND[FAMILIAR_MAX_LEVEL] + 999), FAMILIAR_MAX_LEVEL);
});

test('a familiar with a stored bond grows with the stars earned since its anchor', () => {
    const f = egg(100, { bond: createFamiliarBond(100, '2026-2027') });
    assert.equal(getFamiliarBond(f, 100), 0);
    assert.equal(getUnlockedFamiliarLevel(f, 119), 0);
    assert.equal(getUnlockedFamiliarLevel(f, 120), 1);
    assert.equal(getUnlockedFamiliarLevel(f, 180), 2);
    assert.equal(getUnlockedFamiliarLevel(f, 260), 3);
    assert.equal(getUnlockedFamiliarLevel(f, 400), 4);
    assert.equal(getUnlockedFamiliarLevel(f, 600), 5);
});

test('a familiar keeps growing after its Mythic form through Starbond marks', () => {
    const f = alive(5, 0, { bond: createFamiliarBond(0, 'y') });
    assert.deepEqual(getFamiliarStarbond(f, 500), { marks: 0, intoNext: 0, step: 150 });
    assert.deepEqual(getFamiliarStarbond(f, 830), { marks: 2, intoNext: 30, step: 150 });
    assert.equal(getFamiliarProgress(f, 900).phase, 'max');
    assert.equal(getFamiliarStarbond(alive(3, 0, { bond: createFamiliarBond(0, 'y') }), 200).marks, 0);
});

test('the yearly star reset no longer freezes a familiar', () => {
    // Bought at 300 stars last year, 40 more earned before the year closed at 340.
    const bond = createFamiliarBond(300, '2025-2026');
    const rolled = rollFamiliarBondOver(bond, 340, '2026-2027');
    assert.deepEqual(rolled, { banked: 40, anchor: 0, year: '2026-2027' });
    const f = alive(1, 300, { bond: rolled });
    // This year's stars start at 0 and still count.
    assert.equal(getFamiliarBond(f, 0), 40);
    assert.equal(getFamiliarBond(f, 45), 85);
    assert.equal(getUnlockedFamiliarLevel(f, 45), 2);
});

test('legacy familiars: reset since purchase counts last year and every star this year', () => {
    const f = egg(300);
    // Without knowing about the reset, the egg would be stuck (this is the old bug).
    assert.equal(estimateLegacyBond(f, 50), 0);
    const bond = estimateLegacyBond(f, 50, { resetSincePurchase: true, priorYearTotal: 312 });
    assert.equal(bond, 62);
    // A hatched familiar never drops below the stage it already reached.
    assert.equal(estimateLegacyBond(alive(2, 300), 10, { resetSincePurchase: true, priorYearTotal: 310 }), FAMILIAR_STAGE_BOND[2] + 10);
    assert.equal(estimateLegacyBond(alive(3, 10), 30), FAMILIAR_STAGE_BOND[3]);
    // A level-3 familiar from before the revamp is not pushed past its stage on day one.
    assert.equal(getUnlockedFamiliarLevel(alive(3, 10), 30), 3);
});

test('legacy familiars without a reset keep the old timing', () => {
    const f = alive(1, 40, { starsAtHatch: 60 });
    assert.equal(getUnlockedFamiliarLevel(f, 100), 1);
    assert.equal(getUnlockedFamiliarLevel(f, 120), 2);
    assert.equal(getUnlockedFamiliarLevel(f, 200), 3);
    assert.equal(getUnlockedFamiliarLevel(f, 340), 4);
});

test('progress is measured within the current stage', () => {
    const f = alive(1, 0, { bond: createFamiliarBond(0, 'y') });
    const p = getFamiliarProgress(f, 50);
    assert.equal(p.phase, 'level1');
    assert.equal(p.min, 20);
    assert.equal(p.max, 80);
    assert.equal(p.remaining, 30);
    assert.equal(getFamiliarProgressPercent(p), 50);
    const e = egg(0, { bond: createFamiliarBond(0, 'y') });
    assert.equal(getEggAlertState(e, 17).kind, 'soon');
    assert.equal(getEggAlertState(e, 20).kind, 'ready');
});

test('star removals never shrink the bond below what was banked', () => {
    const f = alive(2, 0, { bond: { banked: 90, anchor: 30, year: 'y' } });
    assert.equal(getFamiliarBond(f, 10), 90);
});
});
