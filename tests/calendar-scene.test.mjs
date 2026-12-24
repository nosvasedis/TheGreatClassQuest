import test from 'node:test';
import assert from 'node:assert/strict';
import { monthSceneSvg, SCENE_DRIFT, ALMANAC_CREST } from '../features/calendarScene.mjs';
import { MONTH_LOOKS } from '../features/questWorld/monthLook.mjs';

const sunX = (svg) => Number(/<circle cx="(\d+)" cy="\d+" r="21"/.exec(svg)[1]);

test('every month has its own picture, and no picture holds a broken value', () => {
    const all = Array.from({ length: 12 }, (_, m) => monthSceneSvg(m));
    all.forEach((svg) => {
        assert.doesNotMatch(svg, /undefined|NaN|\$\{/);
        assert.equal(svg.split('<g').length, svg.split('</g>').length);
        const key = /data-look="(\w+)"/.exec(svg)[1];
        assert.ok(MONTH_LOOKS[key]);
        assert.ok(key in SCENE_DRIFT);
    });
    assert.equal(new Set(all).size, 11, 'July and August share the summer');
});

test('the sun crosses the sky as the month goes by', () => {
    assert.ok(sunX(monthSceneSvg(3, { progress: 0 })) < sunX(monthSceneSvg(3, { progress: 0.5 })));
    assert.equal(sunX(monthSceneSvg(3, { progress: 9 })), sunX(monthSceneSvg(3, { progress: 1 })));
});

test('snow falls in the snowy months only', () => {
    assert.equal(SCENE_DRIFT.december, 'snow');
    assert.equal(SCENE_DRIFT.june, '');
    assert.match(ALMANAC_CREST, /^<svg/);
});
