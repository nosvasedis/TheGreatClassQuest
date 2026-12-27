import test from 'node:test';
import assert from 'node:assert/strict';
import { SKY_ZOOM_REST, SKY_ZOOM_LOOK, SKY_ZOOM_MIN, SKY_ZOOM_MAX, clampSkyZoom, zoomSky } from '../features/campfireSkyCamera.mjs';


test('looking up stays between the nearest and the furthest view', () => {
    assert.equal(SKY_ZOOM_REST, 1);
    assert.ok(SKY_ZOOM_LOOK >= SKY_ZOOM_REST);
    assert.ok(SKY_ZOOM_LOOK <= SKY_ZOOM_MAX);
    assert.equal(clampSkyZoom(SKY_ZOOM_REST), 1);
    assert.equal(zoomSky(SKY_ZOOM_LOOK, 0), SKY_ZOOM_LOOK);
    assert.equal(zoomSky(SKY_ZOOM_MIN, -1), SKY_ZOOM_MIN);
    assert.equal(zoomSky(SKY_ZOOM_MAX, 1), SKY_ZOOM_MAX);
});
