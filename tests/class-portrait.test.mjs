import test from 'node:test';
import assert from 'node:assert/strict';
import { firstTurn, FRAME, frameFor, MOODS, planGroup, poseFor, SHAPES, shortNames, swapPlaces, winged } from '../features/classPortrait/portraitPlan.mjs';
import { airOf, PLACES, villageAt } from '../features/classPortrait/portraitPlaces.mjs';
import { heroFromPreset } from '../features/heroArt/recipe.mjs';
import { GM_READY, normalizeTeacher } from '../functions/livingHero/teacher.mjs';

const some = (n, wings = 0) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, winged: i < wings }));
const plans = function* () { for (const shape of Object.keys(SHAPES)) for (const teacher of [true, false]) for (let n = 1; n <= 32; n++) for (const seed of [1, 77]) yield { shape, teacher, n, S: SHAPES[shape], plan: planGroup({ heroes: some(n, n % 5), teacher, pets: some(Math.floor(n / 2)), shape, seed }) }; };

test('everybody is on the picture once, whatever the size of the class', () => {
    for (const { shape, teacher, n, S, plan } of plans()) {
        assert.equal(new Set(plan.people.map((p) => p.id)).size, n + (teacher ? 1 : 0), `${shape} ${n}`); assert.equal(plan.pets.length, Math.floor(n / 2));
        for (const p of plan.people) { assert.ok(p.x - p.paper * 0.15 > 0 && p.x + p.paper * 0.15 < S.w, `${shape} ${n} ${p.id} across`); assert.ok(p.y - p.paper * 0.66 > 0 && p.y < S.h - S.foot * 0.7, `${shape} ${n} ${p.id} up`); }
        for (const p of plan.pets) assert.ok(p.x > S.w * 0.03 && p.x < S.w * 0.97, `${shape} ${n} pet`);
    }
});
test('no face is straight behind another', () => {
    for (const { shape, n, plan } of plans()) {
        const kids = plan.people.filter((p) => !p.air && p.id !== 'teacher');
        for (const a of kids) for (const b of kids) if (b.row === a.row + 1) assert.ok(Math.abs(a.x - b.x) > a.paper * 0.11, `${shape} ${n}: ${a.id} hides ${b.id}`);
    }
});
test('the teacher stands near the middle, taller than the children', () => {
    for (const { teacher, S, plan } of plans()) { if (!teacher) continue; const t = plan.people.find((p) => p.id === 'teacher'); assert.ok(Math.abs(t.x - S.w / 2) < S.w * 0.2); assert.ok(plan.people.every((p) => p.id === 'teacher' || p.paper < t.paper)); }
});
test('only heroes with wings fly; the same class and seed give the same picture', () => {
    const o = { heroes: some(20, 6), teacher: true, seed: 5 }; const plan = planGroup(o); const up = plan.people.filter((p) => p.air); assert.equal(up.length, 4); assert.ok(up.every((p) => Number(p.id.slice(1)) < 6)); assert.deepEqual(planGroup(o), plan);
    assert.equal(winged(heroFromPreset('dragon')), true); assert.equal(winged(heroFromPreset('robot')), false);
});
test('two heroes change places and nobody else moves', () => {
    const plan = planGroup({ heroes: some(9), teacher: true }); const at = (p, id) => { const { x, y } = p.people.find((q) => q.id === id); return [x, y]; }; const next = swapPlaces(plan, [['s1', 's7'], ['s1', 'gone']]);
    assert.deepEqual(at(next, 's1'), at(plan, 's7')); assert.deepEqual(at(next, 's7'), at(plan, 's1')); assert.deepEqual(at(next, 's3'), at(plan, 's3'));
});
test('poses: a full hand is never raised, nobody weeps, and the next press gives another pose', () => {
    const knight = heroFromPreset('knight'); const teacher = normalizeTeacher(GM_READY[0]);
    for (const mood of Object.keys(MOODS)) for (let i = 0; i < 12; i++) {
        for (const hero of [knight, teacher]) { const { pose } = poseFor(hero, mood, i); assert.ok(!String(pose.up || '').includes('R')); assert.ok(!(pose.right < 0)); assert.notDeepEqual(poseFor(hero, mood, i + 1).pose, pose); }
    }
    assert.equal(poseFor({ ...knight, mood: 'touched' }, 'classic', 0).hero.mood, 'kind'); assert.equal(poseFor(teacher, 'cheer', 0).air, 0); assert.ok(firstTurn(3, 9) >= 0);
});
test('painted portraits: the next press gives another frame, and no frame hides the one behind it', () => {
    for (const mood of Object.keys(MOODS)) for (let i = 0; i < 50; i++) { const one = frameFor(mood, i); assert.ok(['crown', 'star', 'gem', 'bow'].includes(one.top)); assert.ok(one.jewel >= 0 && one.jewel < 6); assert.notDeepEqual(frameFor(mood, i + 1), one); }
    const framed = (all) => (h, i) => ({ ...h, framed: all || i % 2 === 0 });
    for (const shape of Object.keys(SHAPES)) for (const all of [true, false]) for (let n = 1; n <= 32; n++) {
        const plan = planGroup({ heroes: some(n).map(framed(all)), teacher: true, shape, seed: 3 }); assert.ok(plan.frame > 0.33 && plan.frame <= FRAME.alone);
        const kids = plan.people.filter((p) => p.id !== 'teacher'); const mid = (p) => [p.x, p.y - p.paper * FRAME.up];
        for (const a of kids) for (const b of kids) if (a !== b) { const [ax, ay] = mid(a); const [bx, by] = mid(b); assert.ok(Math.hypot(ax - bx, ay - by) > a.paper * plan.frame * 0.9, `${shape} ${n}: ${a.id} on ${b.id}`); }
    }
});
test('first names, with a letter more only when two share one', () => {
    const names = shortNames([{ id: 'a', name: 'Maria Vale' }, { id: 'b', name: 'maria Pine' }, { id: 'c', name: 'Leo Oak' }, { id: 'd', name: '' }]);
    assert.deepEqual([...names.values()], ['Maria V.', 'maria P.', 'Leo', '']);
});
test('the places follow the month', () => {
    assert.equal(villageAt(9, 'golden'), 'october-golden'); assert.equal(villageAt(0, 'night'), 'january-night'); assert.equal(airOf(0, 'village'), 'snow'); assert.equal(airOf(0, 'room'), 'motes'); assert.equal(Object.keys(PLACES).length, 5);
});
