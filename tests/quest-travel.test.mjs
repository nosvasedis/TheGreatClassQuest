import assert from 'node:assert/strict';
import test from 'node:test';
import { BOUNDS, LAND_PLACE, PAINTED, SKY_PLACE, keepInside, lens, onScreen, flight, reliefFrom, wholeZoom } from '../features/questWorld/travel/travelCamera.mjs';
import { MILESTONES, milestoneInfo, milestoneLine } from '../features/questWorld/travel/travelMilestones.mjs';
import { ROUTE_POINTS } from '../features/questWorld/worldGeometry.mjs';
import { WAY_POINTS } from '../features/questWorld/starwardWay.mjs';

const VIEWS = [{ width: 1366, height: 650 }, { width: 1920, height: 945 }, { width: 1024, height: 768 }, { width: 390, height: 844 }];

test('what the camera looks at stands in the middle of the screen, in both places', () => {
    for (const place of [LAND_PLACE, SKY_PLACE]) for (const view of VIEWS) for (const step of [1, 2.35, 5]) {
        const camera = keepInside({ x: 900, y: 420, zoom: wholeZoom(view, place) * step }, view, place);
        const at = onScreen(lens(camera, view, { place }), camera.x, camera.y, place.depth(camera.y));
        assert.ok(Math.abs(at.x - view.width / 2) < 0.01 && Math.abs(at.y - view.height / 2) < 0.01);
        assert.ok(Math.abs(at.size - camera.zoom) < 0.001);
    }
});

test('a flat lens is the plain map: slide and grow, nothing else', () => {
    const view = VIEWS[0]; const camera = { x: 700, y: 400, zoom: 2 };
    const at = onScreen(lens(camera, view, { flat: true }), 760, 430, 120);
    assert.ok(Math.abs(at.x - (683 + 120)) < 0.01 && Math.abs(at.y - (325 + 60)) < 0.01);
});

test('near things pass faster than far ones as the camera travels', () => {
    const view = VIEWS[0]; const zoom = wholeZoom(view) * 2.35;
    const slide = (depth) => onScreen(lens({ x: 700, y: 450, zoom }, view), 800, 450, depth).x - onScreen(lens({ x: 900, y: 450, zoom }, view), 800, 450, depth).x;
    assert.ok(slide(110) > slide(150) && slide(150) > slide(230));
});

test('the camera never leaves the painting, and the whole road is in sight from furthest away', () => {
    for (const view of VIEWS.slice(0, 2)) {
        for (const [x, y] of [[-999, -999], [9999, 9999]]) {
            const c = keepInside({ x, y, zoom: 0 }, view);
            assert.ok(c.x - view.width / 2 / c.zoom >= BOUNDS[0] - 0.01 && c.x + view.width / 2 / c.zoom <= BOUNDS[2] + 0.01);
            assert.ok(c.y - view.height / 2 / c.zoom >= BOUNDS[1] - 0.01 && c.y + view.height / 2 / c.zoom <= BOUNDS[3] + 0.01);
        }
        for (const [place, points] of [[LAND_PLACE, ROUTE_POINTS], [SKY_PLACE, WAY_POINTS.slice(1)]]) {
            const l = lens(keepInside({ x: 800, y: 420, zoom: 0 }, view, place), view, { place });
            points.forEach(([x, y]) => { const s = onScreen(l, x, y, place.depth(y)); assert.ok(s.x > 0 && s.x < view.width && s.y > 0 && s.y < view.height, `${x},${y}`); });
        }
    }
});

test('a flight starts and ends exactly where it should', () => {
    const from = { x: 200, y: 700, zoom: 1.7 }; const to = { x: 1300, y: 200, zoom: 3 }; const f = flight(from, to, VIEWS[0]);
    for (const [t, c] of [[0, from], [1, to]]) { const at = f.at(t); assert.ok(Math.abs(at.x - c.x) < 0.01 && Math.abs(at.zoom - c.zoom) < 0.001); }
    assert.ok(f.at(0.5).zoom < Math.min(from.zoom, to.zoom));
});

test('the relief never steps sharply behind a tower', () => {
    const width = 256; const height = 133; const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) { const near = x > 100 && x < 130 && y > 40; const v = Math.round(((near ? 130 : 230) / 320) * 65535); data.set([v >> 8, v & 255, near ? 2 : 1, 255], (y * width + x) * 4); }
    const relief = reliefFrom({ data, width, height }, 128);
    for (let i = 1; i <= relief.columns; i += 1) { const o = 60 * (relief.columns + 1) + i; assert.ok(Math.abs(1 / relief.depth[o] - 1 / relief.depth[o - 1]) <= (1.5e-5 * PAINTED[2]) / 128 + 1e-7); }
});

const party = (name, at, extra = {}) => ({ id: name, name, logo: '', at, goal: 100, stars: at, ...extra });
test('a milestone says who is here, who has passed and who is coming, land and sky alike', () => {
    const parties = [party('Owls', 128), party('Books', 88, { mine: true }), party('Foxes', 34)];
    const comet = milestoneInfo('comet', parties);
    assert.deepEqual(comet.here.map((p) => p.name), ['Owls']);
    assert.deepEqual(comet.coming.map((p) => [p.name, p.starsLeft]), [['Books', 37], ['Foxes', 91]]);
    assert.equal(milestoneLine(comet), 'Owls is here');
    assert.equal(milestoneLine(milestoneInfo('crown', parties)), 'Beyond the Portal · Books: 62 stars to go');
    assert.deepEqual(milestoneInfo('gold', parties).passed.map((p) => p.name), ['Owls', 'Books']);
    assert.equal(milestoneInfo('nowhere', parties), null);
});

test('every milestone has its tale and the ten follow each other up the whole journey', () => {
    assert.equal(MILESTONES.length, 10);
    MILESTONES.forEach((m, i) => { assert.ok(m.tale && m.label); if (i) assert.ok(m.at > MILESTONES[i - 1].at); });
    assert.deepEqual([milestoneInfo('portal', []).before, milestoneInfo('portal', []).after], ['crystal', 'moonstep']);
});
