import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { RINGED_WORLD, SKY_LIGHTS, riverPoints, skyLayers, skyLightFor } from '../features/questWorld/skyScape.mjs';
import { warpHtml } from '../features/questWorld/vistaFlight.js';
import { SKY_SPRITES } from '../features/questWorld/land/skySprites.mjs';
import { WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';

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

test('the journey never moves the anchor of the leaning land, and the race keeps its secret', () => {
    assert.doesNotMatch(read('features/questWorld/vistaFlight.js'), /transformOrigin/);
    assert.match(read('styles/quest_world.css'), /is-race-ahead[^{]*tqs-way__gold/);
});

test('the way up waits for a hand near the top, and never shows before the race has ended', () => {
    const css = read('styles/quest_sky.css');
    assert.match(css, /is-settled:not\(\.is-near-top\) \.tq-skyward:not\(:focus-visible\) \{ opacity: 0;/);
    assert.match(css, /@media \(hover: none\) \{\s*\.tq-living-map\.is-settled:not\(\.is-near-top, \.is-race-ahead, \.is-journey-show\)/);
    assert.match(read('features/worldMap.js'), /classList\.toggle\('is-near-top'/);
});
