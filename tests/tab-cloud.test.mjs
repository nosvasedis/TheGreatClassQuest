import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    CLOUD_TIMES, cloudLayers, cloudPaints, cloudShape, cloudSide, enterMove, mixHex, openMove, seeded, tabChangeLook
} from '../ui/tabCloudCore.mjs';

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the cloud plays only when a teacher watches one tab give way to another', () => {
    assert.equal(tabChangeLook({ hasCurrent: true }), 'cloud');
    assert.equal(tabChangeLook({ hasCurrent: false }), 'none', 'first opening of the app');
    for (const reason of ['quiet', 'pageHidden', 'appHidden', 'loading', 'projector']) {
        assert.equal(tabChangeLook({ hasCurrent: true, [reason]: true }), 'none', reason);
        assert.equal(tabChangeLook({ hasCurrent: true, reducedMotion: true, [reason]: true }), 'none', reason);
    }
    assert.equal(tabChangeLook({ hasCurrent: true, reducedMotion: true }), 'fade');
});

test('it comes from the side the tab sits on; tabs off the bar come from the right', () => {
    assert.equal(cloudSide(1), 1);
    assert.equal(cloudSide(-1), -1);
    assert.equal(cloudSide(0), 1);
});

test('the show stays quick: covered, drawn and readable within 0.7 s when the tab is light', () => {
    const { cover, minHold, readable, open } = CLOUD_TIMES;
    assert.ok(cover + minHold + readable <= 600);
    assert.ok(cover + minHold + open <= 1100);
    assert.ok(readable < open);
});

test('a cloud has the same shape every time, and its puffs stay inside its box', () => {
    const a = seeded(5);
    const b = seeded(5);
    assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
    for (const [w, h] of [[1366, 768], [1920, 1080], [390, 844]]) {
        for (const name of ['left', 'right', 'heart', 'wisp']) {
            const shape = cloudShape(name, w, h);
            assert.deepEqual(shape, cloudShape(name, w, h));
            for (const { x, y, r } of shape.puffs) {
                assert.ok(x - r >= -1 && y - r >= -1 && x + r <= shape.box.w + 1 && y + r <= shape.box.h + 1, `${name} ${w}x${h}`);
            }
        }
    }
});

test('the closed cloud leaves no gap on any window, even without its far layers', () => {
    for (const [w, h] of [[1024, 768], [1366, 768], [1920, 1080], [2560, 1080], [390, 844], [844, 390]]) {
        const halves = ['left', 'right'].map((name) => cloudShape(name, w, h));
        const covered = (px, py) => halves.some(({ box, body, puffs }) => {
            const x = px - box.x;
            const y = py - box.y;
            return ((x - body.x) / body.rx) ** 2 + ((y - body.y) / body.ry) ** 2 <= 1
                || puffs.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 <= (p.r * 0.97) ** 2);
        });
        for (let i = 0; i <= 40; i += 1) {
            for (let j = 0; j <= 40; j += 1) assert.ok(covered((i / 40) * w, (j / 40) * h), `gap at ${i}/40, ${j}/40 of ${w}x${h}`);
        }
    }
});

test('the lite cloud keeps both halves and the heart, with fewer layers', () => {
    const full = cloudLayers();
    const lite = cloudLayers({ lite: true });
    assert.deepEqual(lite.map((l) => l.id), ['left', 'right', 'heart']);
    assert.ok(full.length > lite.length);
});

test('layers come in from the chosen side, end in place, and part to both sides', () => {
    const [left, right] = cloudLayers({ lite: true });
    const x = (frame) => Number(/translate3d\((-?\d+)px/.exec(frame.transform)[1]);
    for (const side of [1, -1]) {
        for (const layer of [left, right]) {
            const { keyframes } = enterMove(layer, side, 1000, 600);
            assert.equal(Math.sign(x(keyframes[0])), side);
            assert.equal(x(keyframes[1]), 0);
            assert.equal(keyframes[1].transform, openMove(layer, side, 1000, 600).keyframes[0].transform);
        }
        assert.ok(x(openMove(left, side, 1000, 600).keyframes.at(-1)) < 0);
        assert.ok(x(openMove(right, side, 1000, 600).keyframes.at(-1)) > 0);
    }
    for (const layer of cloudLayers()) {
        const frames = [...enterMove(layer, 1, 1000, 600).keyframes, ...openMove(layer, 1, 1000, 600).keyframes];
        frames.forEach((frame) => assert.ok(Object.keys(frame).every((key) => ['transform', 'opacity', 'offset'].includes(key))));
        assert.equal(frames.at(-1).opacity, 0);
    }
});

test('the paints come from the bar colours, darker at night, with a calm default', () => {
    assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
    const day = cloudPaints('#ea580c', '#fdba74');
    assert.deepEqual(Object.keys(day), ['full', 'pale', 'bright']);
    assert.notDeepEqual(day, cloudPaints('#0284c7', '#7dd3fc'));
    assert.notDeepEqual(day, cloudPaints('#ea580c', '#fdba74', { night: true }));
    Object.values(cloudPaints('', '')).flat().forEach((hex) => assert.match(hex, /^#[0-9a-f]{6}$/));
});

test('the old sideways slide is gone, and the Quest Remote waits for the cloud', () => {
    for (const path of ['styles/transitions.css', 'styles/quest_header.css', 'mobile/styles/motion.css', 'ui/tabs/navigation.js', 'ui/core/marketCurtains.js', 'ui/core/marketKeeperFloat.js']) {
        assert.doesNotMatch(source(path), /--tab-dir|tab-animate-|tab-fade-(in|out)/, path);
    }
    const remote = source('features/questRemote/remoteHost.js');
    assert.match(remote, /activeTabId\(\) === tab && !isTabCloudCovering\(\)/);
    assert.match(remote, /showTab\(tab, \{ quiet: !inView \}\)/);
    assert.match(source('ui/tabCloud.js'), /dataset\.qrIgnore/);
});

test('the cloud passes over the header, under the bottom bar and every window', () => {
    const css = source('styles/tab_cloud.css');
    const cloud = Number(/\.tab-cloud \{[^}]*z-index: (\d+)/.exec(css)[1]);
    const bar = Number(/#bottom-nav-bar,[^}]*z-index: (\d+)/.exec(css)[1]);
    const header = Number(/#award-header-atmosphere \{[^}]*z-index: (\d+)/.exec(source('styles/nav.css'))[1]);
    assert.ok(header < cloud && cloud < bar && bar < 70);
});

test('the Award sky folds back only after the clouds have gone', () => {
    const nav = source('ui/tabs/navigation.js');
    assert.match(nav, /whenCloudsGone\(\)\.then\(\(\) => \{[^}]*syncAwardImmersiveSky/);
});
