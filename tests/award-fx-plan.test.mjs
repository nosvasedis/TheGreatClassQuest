import test from 'node:test';
import assert from 'node:assert/strict';
import { planAwardShow, countShowLayers, cometKeyframes, createFrameWatch, countRecentAwards, justBecameWhole } from '../features/awardFxPlan.mjs';

test('one, two and three stars grow clearly, and stay a handful of layers', () => {
    const [one, two, three] = [1, 2, 3].map((stars) => planAwardShow({ stars }));
    assert.deepEqual([one, two, three].map((s) => s.comets), [1, 2, 3]);
    const layers = [one, two, three].map(countShowLayers);
    assert.ok(layers[0] < layers[1] && layers[1] < layers[2], layers.join());
    assert.ok(layers[2] <= 14, `supernova draws ${layers[2]} layers`);
});

test('fast taps shorten the show but the stars still fly', () => {
    const modes = [0, 1, 2, 3, 4, 9].map((recent) => planAwardShow({ stars: 3, recent }).mode);
    assert.deepEqual(modes, ['full', 'full', 'light', 'light', 'dash', 'dash']);
    const dash = planAwardShow({ stars: 3, recent: 6 });
    assert.equal(dash.comets, 1);
    assert.ok(dash.dust >= 1 && dash.rings >= 1 && countShowLayers(dash) <= 5);
    assert.ok(dash.pace < 1);
});

test('a weak or struggling machine keeps the composition with fewer layers', () => {
    const lite = planAwardShow({ stars: 3, lite: true });
    assert.equal(lite.comets, 3);
    assert.equal(lite.rays, true);
    assert.equal(lite.glow, false);
    assert.ok(countShowLayers(lite) < countShowLayers(planAwardShow({ stars: 3 })));
    assert.equal(planAwardShow({ stars: 3, slow: true, recent: 2 }).mode, 'dash');
});

test('reduced motion draws nothing that moves', () => {
    const still = planAwardShow({ stars: 3, reduced: true });
    assert.equal(still.mode, 'still');
    assert.equal(countShowLayers(still), 0);
});

test('odd star counts are clamped', () => {
    assert.equal(planAwardShow({ stars: 9 }).tier, 3);
    assert.equal(planAwardShow({ stars: 'x' }).tier, 1);
});

test('a flying star starts on the button and lands exactly on the counter', () => {
    const f = cometKeyframes({ dx: -120, dy: -210, spread: 30 });
    assert.deepEqual([f[0].x, f[0].y, f[0].opacity], [0, 0, 0]);
    assert.deepEqual([f.at(-1).x, f.at(-1).y], [-120, -210]);
    assert.equal(f.at(-1).offset, 1);
    assert.ok(Math.min(...f.map((p) => p.y)) < -210, 'it climbs over the counter first');
    for (let i = 1; i < f.length; i += 1) assert.ok(Math.abs(f[i].deg - f[i - 1].deg) <= 180, 'the tail never whips round');
});

test('two slow shows in a row step the machine down, one does not', () => {
    const watch = createFrameWatch();
    assert.equal(watch.record([16, 60, 70, 16]), false);
    assert.equal(watch.record([16, 17, 16, 16]), false);
    assert.equal(watch.record([90, 60, 70, 16]), false);
    assert.equal(watch.record([90, 60, 70, 16]), true);
    assert.equal(watch.record([16, 16, 16, 16]), true);
});

test('recent awards are counted inside the window only', () => {
    assert.equal(countRecentAwards([0, 900, 1500], 2000), 2);
});

test('the class is whole only when it happens live in the same class', () => {
    const a = { classId: 'c1', whole: false, here: 5 };
    assert.equal(justBecameWhole(a, { classId: 'c1', whole: true, here: 5 }), true);
    assert.equal(justBecameWhole(null, { classId: 'c1', whole: true, here: 5 }), false);
    assert.equal(justBecameWhole(a, { classId: 'c2', whole: true, here: 5 }), false);
    assert.equal(justBecameWhole({ ...a, whole: true }, { ...a, whole: true }), false);
    assert.equal(justBecameWhole({ ...a, here: 1 }, { ...a, whole: true, here: 1 }), false);
});
