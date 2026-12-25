import test from 'node:test';
import assert from 'node:assert/strict';
import { monthSceneHtml, SCENE_DRIFT, ALMANAC_CREST } from '../features/calendarScene.mjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { almanacSrc } from '../features/calendarScene.mjs';
import { MONTH_LOOKS } from '../features/questWorld/monthLook.mjs';

const sunX = (svg) => Number(/--sun-x:([\d.]+)%/.exec(svg)[1]);

test('every month has its own picture, and no picture holds a broken value', () => {
    const all = Array.from({ length: 12 }, (_, m) => monthSceneHtml(m));
    all.forEach((svg) => {
        assert.doesNotMatch(svg, /undefined|NaN|\$\{/);
        const key = /data-look="(\w+)"/.exec(svg)[1];
        assert.ok(MONTH_LOOKS[key]);
        assert.ok(key in SCENE_DRIFT);
        [false, true].forEach((night) => assert.ok(existsSync(fileURLToPath(almanacSrc(key, night))), `${key} has its land by ${night ? 'night' : 'day'}`));
    });
    assert.equal(new Set(all).size, 11, 'July and August share the summer');
});

test('the sun crosses the sky as the month goes by', () => {
    assert.ok(sunX(monthSceneHtml(3, { progress: 0 })) < sunX(monthSceneHtml(3, { progress: 0.5 })));
    assert.equal(sunX(monthSceneHtml(3, { progress: 9 })), sunX(monthSceneHtml(3, { progress: 1 })));
});

test('snow falls in the snowy months only', () => {
    assert.equal(SCENE_DRIFT.december, 'snow');
    assert.equal(SCENE_DRIFT.june, '');
    assert.match(ALMANAC_CREST, /^<svg/);
});
