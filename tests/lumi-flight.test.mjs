import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LUMI_CYCLE_MS, LUMI_LANDS, flightFrames, hermiteAt, lumiMoment, planEmerge, planFromAfar, planHome, planHop, planSwoop } from '../ui/lumiFlight.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const seat = { x: 403, y: 47, s: 1 };
const end = (keys) => keys[keys.length - 1];

test('Lumi in the air leaves from there and comes back to the same moment of her flight', () => {
    for (const share of [0.03, 0.12, 0.25, 0.39]) {
        const now = lumiMoment(share * LUMI_CYCLE_MS);
        assert.equal(now.flying, true);
        assert.ok(Math.abs(now.resume - share) < 1e-9);
        assert.ok(Math.abs(lumiMoment((share + 3) * LUMI_CYCLE_MS).resume - share) < 1e-6, 'any round of the cycle');
    }
    // Still fading in: she goes at once, but comes back fully there.
    const early = lumiMoment(0.01 * LUMI_CYCLE_MS);
    assert.ok(early.flying && early.from < early.resume);
});

test('Lumi who is the star comes out of it and lands on it again', () => {
    for (const ms of [-1500, 0, 0.45 * LUMI_CYCLE_MS, 0.7 * LUMI_CYCLE_MS, 0.99 * LUMI_CYCLE_MS]) {
        assert.deepEqual(lumiMoment(ms), { flying: false, from: LUMI_LANDS, resume: LUMI_LANDS });
    }
});

test('her moments match the header flight in the stylesheet', () => {
    const css = read('styles/header_flourish.css');
    assert.equal(Number(css.match(/--pixie-cycle: (\d+)s/)[1]) * 1000, LUMI_CYCLE_MS);
    const fly = css.match(/@keyframes gcq-pixie-fly \{[\s\S]*?\n\}/)[0];
    assert.match(fly, new RegExp(`\\n    ${LUMI_LANDS * 100}% \\{ offset-distance: 100%`));
    assert.match(fly, /\n {4}3% \{ opacity: 1/);
});

test('every errand starts where she is and ends exactly at its goal, without leaving the top of the screen', () => {
    const air = { x: 180, y: 34, vx: 0.05, vy: 0.02, s: 0.23 };
    const home = { x: 249, y: 47, vx: -0.03, vy: 0.01, s: 0.23 };
    const plans = [
        [planSwoop(air, seat), air, seat],
        [planEmerge({ x: 249, y: 48 }, seat), { x: 249, y: 48 }, seat],
        [planHop(seat, { x: 390, y: 20, s: 0.5 }), seat, { x: 390, y: 20, s: 0.5 }],
        [planHome(seat, home), seat, home],
    ];
    for (const [keys, from, to] of plans) {
        const T = end(keys).t;
        const a = hermiteAt(keys, 0);
        const b = hermiteAt(keys, T);
        assert.deepEqual([a.x, a.y], [from.x, from.y]);
        assert.ok(Math.hypot(b.x - to.x, b.y - to.y) < 0.01 && Math.abs(b.scale - to.s) < 1e-9);
        for (let i = 1; i < keys.length; i += 1) assert.ok(keys[i].t > keys[i - 1].t, 'time only goes forward');
        for (let t = 0; t <= T; t += 10) assert.ok(hermiteAt(keys, t).y > -14, 'she stays in sight');
    }
    // She takes up her flight with the speed she left it with.
    const back = hermiteAt(planHome(seat, home), end(planHome(seat, home)).t);
    assert.ok(Math.abs(back.vx - home.vx) < 1e-9 && Math.abs(back.vy - home.vy) < 1e-9);
});

test('flight frames hold only cheap properties and end upright', () => {
    const { fly, body, tail, duration } = flightFrames(planFromAfar(seat), { size: 82, turn: 1, tilt: 10 });
    assert.ok(duration > 0);
    for (const frame of [...fly, ...body, ...tail]) assert.deepEqual(Object.keys(frame).filter((k) => !['offset', 'transform', 'opacity'].includes(k)), []);
    assert.equal(body.at(-1).transform, 'rotate(360deg)');
});
