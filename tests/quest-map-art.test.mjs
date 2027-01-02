import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { SPRITES } from '../features/questWorld/land/landSprites.mjs';
import { Mesh } from '../features/questWorld/land/meshKit.mjs';
import { SKY_SPRITES } from '../features/questWorld/land/skySprites.mjs';
import { HERD } from '../features/questWorld/land/wildlife.mjs';
import { RINGED_WORLD, riverPoints, SKY_LIGHTS, skyLayers, skyLightFor } from '../features/questWorld/skyScape.mjs';
import { isTravelSound, TRAVEL_SOUNDS, travelScore } from '../features/questWorld/travel/sound/scores.mjs';
import { DISTANCES, farZoom, keepInside, LAND_PLACE, lens, onScreen, PAINTED, SKY_PLACE, wholeZoom } from '../features/questWorld/travel/travelCamera.mjs';
import { gentleStory, milestoneInfo, milestoneLine, MILESTONES, raceWords, skyNews } from '../features/questWorld/travel/travelMilestones.mjs';
import { warpHtml } from '../features/questWorld/vistaFlight.js';
import { ART_VERSION, buildWorldArt, buildWorldSprites, CLOUD_PROPS, SEASONS, STAIR_STEPS, WATER_GLINTS, WORLD_SEED } from '../features/questWorld/worldArt.mjs';
import { pointAtProgress, SCENE_TIERS, scenePlan, WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';
import { INSTRUMENTS, renderScore } from '../utils/awardSound/synth.mjs';
import { VoicePool } from '../utils/voiceBank.js';
import { readFileSync } from './helpers/source.mjs';

describe('Quest crystal sky', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every hour of the map has a light in the Crystal Sky', () => {
    ['day', 'golden', 'twilight', 'night'].forEach((light) => {
        assert.equal(skyLightFor(light), light);
        assert.ok(SKY_LIGHTS[light]);
    });
    assert.equal(skyLightFor('dawn'), 'golden');
    assert.equal(skyLightFor(undefined), 'day');
});

test('the star river and the ringed world lie in the picture, and never move by themselves', () => {
    const points = riverPoints(44);
    assert.equal(points.length, 44);
    assert.deepEqual(points, riverPoints(44));
    points.flat().forEach((n) => assert.ok(Number.isFinite(n)));
    assert.ok(RINGED_WORLD.x > 0 && RINGED_WORLD.x < WORLD_W && RINGED_WORLD.y > 0 && RINGED_WORLD.y < WORLD_H);
    assert.deepEqual(skyLayers(), skyLayers());
});

test('everything standing in the painted sky is a piece the painter knows', () => {
    const isles = skyLayers().flatMap((layer) => layer.isles);
    assert.ok(isles.length >= 6);
    isles.forEach(({ name }) => assert.ok(SKY_SPRITES[name], name));
    skyLayers().flatMap((layer) => layer.clouds).forEach((cloud) => [cloud.x, cloud.y, cloud.w].forEach((n) => assert.ok(Number.isFinite(n))));
    [...read('features/questWorld/crystalSky.mjs').matchAll(/prop\('(sky-[a-z-]+)'\)/g)].forEach(([, id]) => assert.ok(SKY_SPRITES[id] || id === 'sky-aurora', id)); // the aurora is light, painted by the renderer itself
});

test('a weak machine gets the same journey with fewer clouds', () => {
    const count = (html) => (html.match(/tq-warp__cloud/g) || []).length;
    assert.ok(count(warpHtml({ lite: true })) >= 3);
    assert.ok(count(warpHtml({ lite: true })) < count(warpHtml()));
    ['light', 'core', 'ring', 'rays'].forEach((part) => assert.match(warpHtml({ lite: true }), new RegExp(`tq-warp__${part}`)));
});
});

describe('Quest world art', () => {
const art = buildWorldArt(WORLD_SEED, 'autumn');

test('the map is drawn in code: nothing on it loads a picture file', () => {
    const files = ['features/worldMap.js', 'styles/quest_world.css', 'styles/team_quest_map_living.css', 'styles/party_book.css', 'styles/milestone_window.css'];
    for (const dir of ['features/questWorld', 'features/questWorld/land', 'features/questArt']) {
        readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((name) => /\.m?js$/.test(name)).forEach((name) => files.push(`${dir}/${name}`));
    }
    files.forEach((file) => assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /assets\/[^'"`)]*\.(?:webp|png|jpe?g|avif)|url\([^)]*\.(?:webp|png|jpe?g|avif)/, file));
    assert.equal(buildWorldArt(WORLD_SEED, 'nonsense').season, 'autumn');
    assert.equal(art.version, ART_VERSION);
});

test('sprites sit in the world, carry markup and fit the tier caps', () => {
    SEASONS.forEach((season) => {
        const built = buildWorldArt(WORLD_SEED, season);
        const ids = new Set();
        built.sprites.forEach((sprite) => {
            assert.ok(!ids.has(sprite.id), `${sprite.id} is unique`);
            ids.add(sprite.id);
            assert.ok(['back', 'mid'].includes(sprite.slot), `${sprite.id} slot`);
            assert.ok(['lite', 'full'].includes(sprite.tier), `${sprite.id} tier`);
            assert.ok(sprite.w > 0 && sprite.h > 0, `${sprite.id} has a size`);
            assert.ok(sprite.x + sprite.w > 0 && sprite.x < WORLD_W && sprite.y + sprite.h > 0 && sprite.y < WORLD_H, `${sprite.id} is in view`);
            assert.ok(sprite.html.length > 0);
            assert.doesNotMatch(sprite.html, /NaN|undefined/);
            assert.doesNotMatch(sprite.html, /<script/i);
        });
        const lite = built.sprites.filter((sprite) => sprite.tier === 'lite');
        assert.ok(lite.length >= 6, 'lite still has the islets, the waterfall and some sparkle');
        assert.ok(lite.length <= SCENE_TIERS.lite.maxSprites, 'every lite piece survives the lite cap');
        assert.ok(built.sprites.length <= SCENE_TIERS.full.maxSprites, 'every piece survives the full cap');
        assert.deepEqual(scenePlan('lite', built.sprites).sprites.map((s) => s.id), lite.map((s) => s.id));
        const islets = built.sprites.filter((sprite) => sprite.kind === 'islet');
        assert.ok(islets.length && islets.every((sprite) => sprite.html.includes('data-qw-prop="islet-')), 'islets are painted props');
    });
});

test('water glints sparkle on the water, below the mountains', () => {
    assert.ok(WATER_GLINTS.length >= 12);
    WATER_GLINTS.forEach(([x, y]) => assert.ok(x > 0 && x < WORLD_W && y > 480 && y <= WORLD_H, `glint at ${x},${y}`));
});

test('the road climbs the painted stair to the Portal', () => {
    for (let p = 85; p <= 98; p += 0.5) {
        const point = pointAtProgress(p);
        const near = Math.min(...STAIR_STEPS.map(([x, y]) => Math.hypot(x - point.x, y - point.y)));
        assert.ok(near < 32, `road at ${p}% is ${Math.round(near)} from the stair`);
    }
});

test('landmarks, lanterns and realm clouds line up with the realms', () => {
    assert.deepEqual(Object.keys(art.landmarks).sort(), ['bronze', 'crystal', 'gold', 'silver']);
    Object.values(art.landmarks).forEach(({ x, y }) => assert.ok(x > 0 && x < WORLD_W && y > 40 && y < WORLD_H));
    assert.deepEqual(art.mists.map((mist) => mist.realm), ['silver', 'gold', 'crystal']);
    art.mists.forEach((mist) => {
        assert.ok(mist.blobs.length >= 4, `${mist.realm} has enough cloud to hide it`);
        mist.blobs.forEach(([x, y, w, cloud]) => {
            assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1 && w > 0 && w <= 1, `${mist.realm} puff in its box`);
            assert.ok(CLOUD_PROPS[cloud], `${mist.realm} puff uses a painted cloud`);
        });
    });
    assert.ok(art.lanterns.length >= 8);
});
});

describe('Quest world wildlife', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the wildlife is modelled: every piece has a sound mesh inside its picture', () => {
    ['swan', 'cygnet', 'geese-up', 'geese-down', 'eagle', 'fish', 'lantern'].forEach((name) => {
        const m = new Mesh();
        const { model, centre, half } = SPRITES[name];
        model(m, {});
        assert.ok(m.count > 300, name);
        for (let i = 0; i < m.count; i += 1) {
            const at = [0, 1, 2].map((k) => m.f[i * 7 + k]);
            assert.ok(at.every(Number.isFinite), name);
            assert.ok(Math.abs(at[0] - centre[0]) <= half, `${name} fits its width`);
        }
    });
});

test('the deer stand clear of the road', () => {
    assert.equal(HERD.length, 3);
    HERD.forEach(([x, y, , draw]) => {
        const m = new Mesh();
        draw(m);
        assert.ok(m.count > 500);
        for (let p = 0; p <= 100; p += 0.5) {
            const road = pointAtProgress(p);
            assert.ok(Math.hypot(road.x - x, road.y - y) > 45, `deer at ${x},${y}`);
        }
    });
});

test('the living pieces of the map are painted by the land\'s own renderer', () => {
    const sprites = buildWorldSprites();
    ['geese', 'swan', 'lanterns', 'fish', 'eagle'].forEach((kind) => {
        const found = sprites.filter((sprite) => sprite.kind === kind);
        assert.ok(found.length, kind);
        found.forEach((sprite) => {
            assert.match(sprite.html, /data-qw-prop=/);
            assert.doesNotMatch(sprite.html, /<svg/);
        });
    });
    assert.doesNotMatch(read('features/questWorld/worldScene.js') + read('styles/quest_world.css'), /tq-lt__|leagueTouch/);
});
});

describe('Quest journey smooth', () => {
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const listIn = (text, name) => [...text.match(new RegExp(`${name} = Object\\.freeze\\(\\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('every piece of the map and the sky is painted before a race needs it', () => {
    const painter = source('features/questWorld/worldPainter.js');
    const ahead = new Set([...listIn(painter, 'LAND_PIECES'), ...listIn(painter, 'SKY_PIECES')]);
    [...Object.keys(SPRITES), ...Object.keys(SKY_SPRITES)].forEach((name) => assert.ok(ahead.has(name), `${name} would be painted during the race`));
});

test('voices tuned ahead stay in their seats until the race plays', () => {
    let clock = 0;
    class Voice { connect() { return this; } dispose() { this.gone = true; } }
    const pool = Object.create(VoicePool.prototype);
    Object.assign(pool, { Voice, options: {}, output: {}, voices: [], maxPolyphony: 3, Tone: { getContext: () => ({ currentTime: clock }), now: () => clock } });
    pool.prepare(25);
    pool.prepare(25);
    clock = 20;
    pool._trim();
    assert.equal(pool.voices.length, 2);
});
});

describe('Quest travel real tab', () => {
test('in a low window the whole road still lies between the hanging board and the dock', () => {
    const view = { width: 1366, height: 535, top: 94, foot: 93 };
    for (const place of [LAND_PLACE, SKY_PLACE]) {
        const zoom = farZoom(view, place);
        assert.ok(zoom < wholeZoom(view, place) && zoom >= wholeZoom(view, place) * 0.6);
        const camera = keepInside({ x: 800, y: 450 + (view.foot * 0.75 - view.top) / 2 / zoom, zoom }, view, place);
        const spots = MILESTONES.filter((m) => m.place === place.id).map((m) => onScreen(lens(camera, view, { place, flat: true }), m.x, m.y, 150));
        spots.forEach((s) => assert.ok(s.x > 0 && s.x < view.width && s.y > view.top - 30 && s.y < view.height - view.foot * 0.5, `${s.x} ${s.y}`));
    }
});

test('a tall window needs no clouds at the sides, and the three distances come closer in turn', () => {
    const view = { width: 1366, height: 1500, top: 0, foot: 0 };
    assert.equal(farZoom(view), wholeZoom(view));
    assert.ok(DISTANCES.whole < DISTANCES.travel && DISTANCES.travel < DISTANCES.near);
    assert.ok(PAINTED[2] > 1600 && PAINTED[3] > 900);
});

test('the youngest league hears no share of the road, no place and no winner', () => {
    for (const words of Object.values(raceWords(true))) assert.doesNotMatch(words.line, /%/);
    assert.match(raceWords().gold.line, /60%/);
    const told = { hero: 'a', style: 'first', top: 'First place!', ending: 'A leads the way!', sub: 'B needs 3★', own: { style: 'second' } };
    const gentle = gentleStory(told, [{ key: 'a', name: 'A' }, { key: 'b', name: 'B', mine: true }]);
    assert.deepEqual([gentle.hero, gentle.style, gentle.ending, gentle.sub, gentle.own], ['b', 'onward', 'Well done, B!', '', null]);
    assert.equal(gentleStory(told, [{ key: 'a', name: 'A' }]).ending, 'Well done, everyone!');
});

test('every sound of the journey can be played, is short and never loud', () => {
    for (const name of TRAVEL_SOUNDS) {
        assert.ok(isTravelSound(name), name); const score = travelScore(name);
        // What goes on at the campfire (its crackle, a song) lasts longer, and is very quiet.
        assert.ok(score.seconds <= 5 ? score.peak <= 0.2 : score.seconds <= 10 && score.peak <= 0.08 && /^(crackle|camp-)/.test(name), name);
        score.notes.forEach(({ i }) => assert.ok(INSTRUMENTS.has(i), `${name}: ${i}`));
    }
    const { left, right } = renderScore(travelScore('hop'), 22050); let most = 0;
    for (const side of [left, right]) for (const v of side) { assert.ok(Number.isFinite(v)); most = Math.max(most, Math.abs(v)); }
    assert.ok(most > 0.02 && most <= 0.2, String(most));
});

test('a class that has stepped through the Portal no longer stands at it', () => {
    const parties = [{ name: 'Owls', at: 107, up: true, stars: 100, goal: 100 }, { name: 'Books', at: 100, stars: 100, goal: 100 }, { name: 'Foxes', at: 40, stars: 40, goal: 100 }];
    const portal = milestoneInfo('portal', parties);
    assert.deepEqual([portal.here, portal.passed, portal.coming].map((list) => list.map((p) => p.name)), [['Books'], ['Owls'], ['Foxes']]);
    assert.equal(milestoneLine(milestoneInfo('portal', [parties[0], parties[2]])), 'Owls is up in the Crystal Sky');
});

test('a class already in the Crystal Sky is told only of the climbs up there', () => {
    const entries = [{ key: 'a', mine: true, up: true, from: 120, to: 120, moved: false }, { key: 'b', from: 30, to: 50, moved: true }, { key: 'c', up: true, from: 90, to: 107, moved: true }];
    const told = skyNews({ kind: 'since', entries }, 107);
    assert.equal(told.kind, 'since');
    assert.deepEqual(told.entries.map((e) => [e.from, e.moved]), [[120, false], [50, false], [100, true]]);
    assert.equal(skyNews({ kind: 'since', entries: entries.slice(0, 2) }, 107).kind, 'none');
    // Stood at the very foot before this rule: no climb is made up.
    assert.equal(skyNews({ kind: 'since', entries: [{ key: 'a', mine: true, up: true, from: 101, to: 107, moved: true }] }, 107).kind, 'none');
    // The day it steps through itself, everything is told.
    const own = { kind: 'since', entries: [{ key: 'a', mine: true, up: true, from: 90, to: 107, moved: true }] };
    assert.equal(skyNews(own, 107), own); const whole = { kind: 'whole', entries }; assert.equal(skyNews(whole, 107), whole);
});
});
