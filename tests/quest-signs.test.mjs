import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeSigns, roadUnder } from '../features/questWorld/travel/travelSigns.mjs';
import { MILESTONES } from '../features/questWorld/travel/travelMilestones.mjs';
import { pointAtProgress } from '../features/questWorld/worldGeometry.mjs';
import { BEYOND_FROM, beyondPoint } from '../features/questWorld/starwardWay.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
/** The whole view, laid flat: the world in the middle of a window. */
const scene = (place, width, height, zoom, classes = []) => {
    const to = (p) => ({ x: width / 2 + (p.x - 800) * zoom, y: height / 2 + (p.y - 450) * zoom });
    const marks = MILESTONES.filter((m) => m.place === place).map((m) => ({ id: m.id, ...to(m), rx: m.rx * zoom, ry: m.ry * zoom, w: 190, h: 44 }));
    const road = Array.from({ length: 201 }, (_, i) => { const p = to(place === 'sky' ? beyondPoint(BEYOND_FROM + ((200 - BEYOND_FROM) * i) / 200) : pointAtProgress(i / 2)); return [p.x, p.y]; });
    const taken = classes.map((at) => { const p = to(pointAtProgress(at)); return { x: p.x - 45, y: p.y - 55, w: 90, h: 95 }; });
    return { marks, road, taken, room: { left: 10, right: width - 10, top: 60, bottom: height - 60 } };
};
const boxes = (s, signs) => s.marks.map((m) => { const [dx, dy] = signs[m.id]; return { id: m.id, x: m.x + dx - m.w / 2, y: m.y + dy - m.h / 2, w: m.w, h: m.h }; });

test('no sign hangs over the road, over another sign or outside the picture', () => {
    for (const place of ['land', 'sky']) for (const [w, h, zoom] of [[1366, 700, 0.72], [1920, 1000, 1.05], [1366, 560, 0.58]]) {
        const s = scene(place, w, h, zoom, place === 'land' ? [9, 26, 48, 68, 80] : []); const hung = boxes(s, placeSigns(s));
        hung.forEach((b, i) => {
            assert.equal(roadUnder(b, s.road, 0), 0, `${b.id} at ${w}x${h} lies on the road`);
            assert.ok(b.x >= 8 && b.y >= 58 && b.x + b.w <= w - 8 && b.y + b.h <= h - 58, `${b.id} at ${w}x${h} leaves the picture`);
            hung.slice(i + 1).forEach((o) => assert.ok(b.x >= o.x + o.w || o.x >= b.x + b.w || b.y >= o.y + o.h || o.y >= b.y + b.h, `${b.id} on ${o.id}`));
        });
    }
});

test('a sign stays where it is while its place is as good', () => {
    const s = scene('land', 1366, 700, 0.72, [40]); const first = placeSigns(s); s.marks.forEach((m) => { m.x += 1; });
    assert.deepEqual(placeSigns({ ...s, held: first }), first);
});

test('every sign comes and goes in one way, on the land and in the sky', () => {
    const css = read('styles/quest_travel.css'); const rules = css.match(/[^{}]*\.tv-mark[^{}]*\{[^}]*opacity[^}]*\}/g);
    assert.equal(rules.filter((r) => !/\.is-arriving/.test(r)).length, 2, 'one rule shows, one rule melts');
    assert.match(css, /\.tv-mark:is\(\.is-pointed, \.is-low\) \.tv-mark__plate \{ opacity: 0;/); assert.match(css, /\.tv-mark__plate \{ opacity: var\(--shown, 1\); transition: opacity/);
});

test('the Portal has its sign above it, the Crystal Realm right of the stair, the Citadel by its castle', () => {
    for (const [w, h, zoom] of [[1366, 700, 0.72], [1920, 1000, 1.05], [1366, 560, 0.58]]) {
        const s = scene('land', w, h, zoom, [48, 68, 80]); s.room.top = 4; const b = Object.fromEntries(boxes(s, placeSigns(s)).map((o) => [o.id, o])); const at = Object.fromEntries(s.marks.map((m) => [m.id, m]));
        assert.ok(b.portal.y + b.portal.h / 2 < at.portal.y - at.portal.ry * 0.4, 'above the Portal');
        const stair = s.road.slice(171).filter(([, y]) => y > b.crystal.y && y < b.crystal.y + b.crystal.h).map(([x]) => x); assert.ok(b.crystal.x > Math.max(0, ...stair), 'right of the stair');
        assert.ok(b.silver.x + b.silver.w <= at.silver.x - at.silver.rx * 0.55, 'left of the castle of the peaks');
        assert.ok(Math.abs(b.gold.x + b.gold.w / 2 - at.gold.x) < at.gold.rx, 'by the castle');
    }
});

test('with a class standing in the Portal its sign steps aside, still higher than the Crystal Realm’s', () => {
    const s = scene('land', 1366, 560, 0.5, [100, 80]); s.room.top = 30; const b = Object.fromEntries(boxes(s, placeSigns(s)).map((o) => [o.id, o])); assert.ok(b.portal.y < b.crystal.y);
});
