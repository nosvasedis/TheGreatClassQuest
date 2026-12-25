import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cloudLight, cloudLightKey, paintCloudLight } from '../features/skyCloudLight.mjs';
import { CLOUD_FILES } from '../features/skyCloudFiles.mjs';

const bright = (px) => px[0] + px[1] + px[2];
const paint = (record, scene, options) => paintCloudLight(Uint8ClampedArray.from(record), cloudLight(scene), options);

test('every cloud picture exists and stays small', () => {
    let total = 0;
    for (const [w, h, address] of Object.values(CLOUD_FILES).flat()) {
        const file = fileURLToPath(address);
        assert.ok(existsSync(file), file);
        assert.ok(w > h && w <= 640, file);
        total += statSync(file).size;
    }
    assert.ok(total < 400 * 1024, `the whole family weighs ${total} bytes`);
});

test('the lit side is brighter than the shaded side in every sky', () => {
    for (const light of ['dawn', 'day', 'golden', 'twilight', 'night']) for (const tone of ['fair', 'grey', 'rain', 'storm', 'snow', 'fog', 'ice']) {
        const scene = { light, tone, isNight: light === 'night' || light === 'twilight' };
        assert.ok(bright(paint([230, 40, 220, 255], scene)) > bright(paint([10, 10, 20, 255], scene)) + 60, cloudLightKey(scene));
    }
});

test('a mirrored cloud takes the other sun, and the shape is never touched', () => {
    const day = { light: 'day', tone: 'fair' };
    const record = [240, 10, 90, 180];
    const plain = paint(record, day);
    const flipped = paint(record, day, { flipped: true });
    assert.ok(bright(plain) > bright(flipped));
    assert.deepEqual([plain[3], flipped[3]], [180, 180]);
    assert.deepEqual([...paint([9, 9, 9, 0], day)], [9, 9, 9, 0]);
});

test('storms are darker than fair weather, and far clouds fade into the air', () => {
    const record = [200, 100, 160, 255];
    assert.ok(bright(paint(record, { light: 'day', tone: 'storm' })) < bright(paint(record, { light: 'day', tone: 'fair' })) - 150);
    const contrast = (far) => bright(paint([240, 0, 240, 255], { light: 'day' }, { far })) - bright(paint([0, 0, 0, 255], { light: 'day' }, { far }));
    assert.ok(contrast(1) < contrast(0) * 0.5);
});

test('a low sun warms a grey sky, and an unknown sky is a fair day', () => {
    assert.ok(cloudLight({ light: 'golden', tone: 'grey' }).sun[2] < cloudLight({ light: 'day', tone: 'grey' }).sun[2]);
    assert.deepEqual(cloudLight({}), cloudLight({ light: 'day', tone: 'fair' }));
});
