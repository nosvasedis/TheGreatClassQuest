import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
    HABITAT_SEASONS,
    HABITAT_SPECIES,
    HABITAT_TIMES,
    TREASURES,
    describeHabitat,
    habitatPlaces,
    habitatSeason,
    habitatTimeOfDay,
    habitatWeather,
    habitatWeathers,
    homeTreasures
} from '../features/familiarHabitat.mjs';
import { familiarWords } from '../features/familiarStations.mjs';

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
