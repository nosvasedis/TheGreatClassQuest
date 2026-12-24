import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

import { ACTS, braves, getAct } from '../features/skyTheater/catalog.js';
import { FLIGHTS, leanAt } from '../features/skyTheater/flights.js';
import { SHEETS } from '../features/skyTheater/sheets.mjs';
import { GAP_MS, OPENER_MS, REMEMBER, nextVisitAt, pickVisitor, weigh } from '../features/skyTheater/scheduler.js';
import { CHEERS, bannerText, celebrating } from '../features/skyTheater/banner.js';

const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const day = (m, d, h = 10) => new Date(2026, m, d, h);

test('every visitor has a flight and its pictures for day and night', () => {
    for (const act of ACTS) {
        assert.ok(FLIGHTS[act.flight], `${act.id}: unknown flight ${act.flight}`);
        assert.ok(SHEETS[act.id]?.n > 0, `${act.id}: no sheet`);
        for (const light of ['day', 'night']) assert.ok(existsSync(new URL(`../assets/sky-theater/${act.id}-${light}.webp`, import.meta.url)), `${act.id}-${light}`);
    }
    for (let d = 0; d < 7; d += 1) assert.equal(ACTS.filter((a) => a.days?.includes(d)).length, 2, `weekday ${d}`);
});

test('flights start and end out of sight and never jump on the way', () => {
    for (const [name, make] of Object.entries(FLIGHTS)) for (const dir of [1, -1]) for (const [W, H] of [[1500, 109], [390, 124]]) {
        const c = { W, H, w: 80, h: 60, dir, rng: seeded(dir + 9), tail: name === 'tow' ? 260 : 0, open: W > 700 ? [500, 1000] : [0, W] };
        const f = make(c); const out = (p) => p.x <= -30 || p.x >= W + 30 || p.y <= -20 || p.y >= H;
        assert.ok(f.duration >= 3000 && f.duration <= 21000, `${name}: ${f.duration} ms`);
        assert.ok(out(f.at(0)), `${name} ${W}: starts in view`); assert.ok(out(f.at(1)), `${name} ${W}: ends in view`);
        let seen = false; let last = f.at(0);
        for (let i = 1; i <= 600; i += 1) {
            const p = f.at(i / 600); const r = leanAt(f, i / 600, dir);
            assert.ok([p.x, p.y, r, p.s ?? 1].every(Number.isFinite), `${name}: not a number`);
            assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 26, `${name} ${W}: jumps at ${i / 600}`);
            if (!out(p)) seen = true; last = p;
        }
        assert.ok(seen, `${name}: never seen`);
        for (const q of f.cues || []) assert.ok(q.at >= 0 && q.at <= 1);
    }
});

test('the first visit comes soon, the next ones well apart', () => {
    const now = 1e12;
    for (const r of [0, 0.5, 0.999]) {
        const first = nextVisitAt(now, 0, () => r) - now; assert.ok(first >= OPENER_MS[0] && first <= OPENER_MS[1]);
        const next = nextVisitAt(now, now, () => r) - now; assert.ok(next >= GAP_MS[0] && next <= GAP_MS[1]);
    }
    // A reload long after the last visit does not send somebody up at once.
    assert.equal(nextVisitAt(now, now - 9e6, () => 0) - now, OPENER_MS[0]);
});

test('the day, the season and the weather choose who comes', () => {
    const rain = { precip: 'rain' };
    assert.equal(braves(getAct('balloon'), { scene: rain }), false);
    assert.equal(braves(getAct('kite'), { scene: { wind: { level: 'gale' } } }), false);
    assert.equal(braves(getAct('dragon'), { scene: rain }), true);
    assert.equal(weigh(getAct('duck'), { date: day(3, 7) }), 0, 'no umbrella without rain');
    assert.ok(weigh(getAct('duck'), { date: day(3, 7), scene: rain }) > weigh(getAct('owl'), { date: day(3, 8), scene: rain }));
    assert.equal(weigh(getAct('leaf'), { date: day(4, 7) }), 0);
    assert.ok(weigh(getAct('snowflake'), { date: day(2, 7), scene: { precip: 'snow' } }) > 0, 'late snow');
    assert.equal(weigh(getAct('bat'), { date: day(9, 30) }), 0); assert.ok(weigh(getAct('bat'), { date: day(9, 30, 20), night: true }) > 0);
    // Monday: rocket and paper plane come far more often than anybody else.
    const rng = seeded(5); const tally = {}; for (let i = 0; i < 2000; i += 1) { const id = pickVisitor({ date: day(4, 4), rng }).id; tally[id] = (tally[id] || 0) + 1; }
    assert.deepEqual(Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => id).sort(), ['paperPlane', 'rocket']);
});

test('nobody comes back too soon, but a birthday always brings the plane', () => {
    const rng = seeded(11); const recent = [];
    for (let i = 0; i < 300; i += 1) { const { id } = pickVisitor({ date: day(4, 4), recent, rng }); assert.ok(!recent.slice(-REMEMBER).includes(id)); recent.push(id); }
    let planes = 0; for (let i = 0; i < 200; i += 1) if (pickVisitor({ date: day(4, 4), party: true, recent: ['biplane'], rng }).id === 'biplane') planes += 1;
    assert.ok(planes > 130, `${planes} of 200`);
});

test('the banner cheers only the class in view, by first name', () => {
    const students = [{ classId: 'a', name: 'Maria Papadopoulou', birthday: '2016-05-04' }, { classId: 'b', name: 'Nikos K', birthday: '2016-05-04' }, { classId: 'a', name: 'Eleni S', nameday: '2026-05-04' }];
    const date = day(4, 4); const here = celebrating({ classId: 'a', students, date });
    assert.deepEqual(here, { birthdays: ['Maria'], namedays: ['Eleni'] });
    assert.equal(bannerText({ ...here, date }), 'HAPPY BIRTHDAY, MARIA!');
    assert.equal(bannerText({ namedays: here.namedays, date }), 'HAPPY NAME DAY, ELENI!');
    assert.deepEqual(celebrating({ classId: null, students, date }), { birthdays: [], namedays: [] });
    assert.equal(bannerText({ birthdays: ['A', 'B', 'C'], date }), 'HAPPY BIRTHDAY, A, B & MORE!');
    assert.equal(bannerText({ className: 'Junior  Owls', date, rng: () => 0 }), 'GO, JUNIOR OWLS!');
    assert.ok(CHEERS.includes(bannerText({ date, rng: () => 0.99 })));
    assert.equal(bannerText({ date: day(11, 24) }), 'HAPPY HOLIDAYS!');
});
