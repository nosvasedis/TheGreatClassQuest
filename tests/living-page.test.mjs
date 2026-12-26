// The planner of a diary page's living picture (features/livingPage/director.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planLivingPage, standInFor } from '../features/livingPage/director.mjs';

const students = ['Maria K.', 'Alex P.', 'Eleni S.', 'Nikos D.', 'Zoe K.'].map((name, i) => ({ id: `s${i}`, name, classId: 'c1' }));
const STORIES = ['The cow and the horse joined our lesson. Maria opened her eyes wide.', 'Alex and Eleni worked together on a big map.', 'We wrote a test in silence.',
    'It was a rainy day, but Nikos sang a song about a bus.', 'We sat at the Hero Campfire and looked at the moon.', 'Zoe turned one and everyone ate cake.', 'We learned the past simple.', ''];
const log = (n, text = STORIES[n % STORIES.length]) => ({ id: `log${n}`, classId: 'c1', date: `${String(1 + (n % 28)).padStart(2, '0')}-12-2026`, title: 'Our day', text, hero: students[n % 5].name });
const file = (name) => fs.existsSync(new URL(`../assets/pages/${name}.webp`, import.meta.url));

test('every plan stands on real pictures, plain numbers and children of the class, and stays small', () => {
    for (const league of ['Pre-Junior', 'Junior A', 'B', 'D']) for (let n = 0; n < 60; n++) {
        const plan = planLivingPage(log(n), { students, league, recent: [] });
        const walk = (v, at) => { assert.notEqual(v, undefined, at); if (typeof v === 'number') assert.ok(Number.isFinite(v), at); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, `${at}.${k}`)); };
        walk(plan, `log${n}`);
        assert.ok(file(`at-${plan.place}`), plan.place);
        plan.things.forEach((t) => assert.ok(file(t.t), t.t));
        plan.cast.forEach((c) => assert.ok(students.some((s) => s.id === c.id)));
        assert.equal(new Set(plan.cast.map((c) => c.id)).size, plan.cast.length, 'nobody is in the picture twice');
        assert.ok(plan.cast.some((c) => c.id === students[n % 5].id), 'the Hero of the Day is in it');
        const played = plan.cast.map((c) => c.as || standInFor(c.id)); assert.equal(new Set(played).size, played.length, 'no two children look the same');
        assert.ok(JSON.stringify(plan).length < 4000);
    }
});

test('the same page always gives the same picture, and "again" another one', () => {
    const one = JSON.stringify(planLivingPage(log(1), { students, league: 'B' }));
    assert.equal(JSON.stringify(planLivingPage(log(1), { students, league: 'B' })), one);
    const others = new Set([1, 2, 3, 4].map((again) => JSON.stringify(planLivingPage(log(1), { students, league: 'B', again }))));
    assert.equal(others.size, 4); assert.ok(!others.has(one));
});

test('a class does not see the same place and camera two lessons running', () => {
    const recent = []; let same = 0;
    for (let n = 0; n < 40; n++) {
        const plan = planLivingPage(log(n), { students, league: 'B', recent: recent.slice(-3) }); const last = recent.at(-1);
        if (last && last.place === plan.place && last.shot === plan.shot) same += 1;
        recent.push(plan);
    }
    assert.equal(same, 0);
    assert.ok(new Set(recent.map((p) => p.shot)).size >= 5);
});

test('what the page says is in the picture', () => {
    const { things } = planLivingPage(log(0), { students, league: 'Junior A' });
    assert.ok(things.some((t) => t.t === 'cow') && things.some((t) => t.t === 'horse'));
});
