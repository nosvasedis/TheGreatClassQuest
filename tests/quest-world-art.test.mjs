import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import {
    ART_VERSION,
    CLOUD_PROPS,
    SEASONS,
    STAIR_STEPS,
    WATER_GLINTS,
    WORLD_SEED,
    buildWorldArt
} from '../features/questWorld/worldArt.mjs';
import { SCENE_TIERS, scenePlan, WORLD_W, WORLD_H, pointAtProgress } from '../features/questWorld/worldGeometry.mjs';

const art = buildWorldArt(WORLD_SEED, 'autumn');

test('the map is drawn in code: nothing on it loads a picture file', () => {
    const files = ['features/worldMap.js', 'styles/quest_world.css', 'styles/team_quest_map_living.css', 'styles/party_book.css', 'styles/quest_header.css', 'styles/milestone_window.css'];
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

test('the world stylesheet animates only transform and opacity and follows the app sky', () => {
    const css = readFileSync(new URL('../styles/quest_world.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const keyframes = css.match(/@keyframes [\w-]+\s*\{(?:[^{}]*\{[^{}]*\})+\s*\}/g) || [];
    assert.ok(keyframes.length >= 25, 'keyframes found');
    keyframes.forEach((block) => {
        const props = [...block.matchAll(/([a-z-]+)\s*:/g)].map((match) => match[1]);
        props.forEach((prop) => assert.ok(['transform', 'opacity'].includes(prop), `${block.split('{')[0].trim()} animates ${prop}`));
    });
    assert.ok(keyframes.every((block) => /@keyframes tqw-/.test(block)), 'keyframes are prefixed tqw- (no clashes)');
    const names = new Set(keyframes.map((block) => block.match(/@keyframes ([\w-]+)/)[1]));
    const used = [...css.matchAll(/animation(?:-name)?\s*:\s*([^;]+);/g)].flatMap((match) => match[1].match(/tqw-[\w-]+/g) || []);
    used.forEach((name) => assert.ok(names.has(name), `${name} is defined`));
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /is-motion-paused/);
    assert.match(css, /var\(--wx-sky-1/, 'the sky uses the app palette');
    assert.match(css, /var\(--wx-slant/, 'rain follows the wind');
});
