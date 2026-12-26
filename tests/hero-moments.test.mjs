import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { draw, FEELINGS, feelingOf, festive, MOMENTS, PODIUM, podiumPlays, podiumScene, podiumWait, roomFor, thanksFor } from '../features/heroArt/momentsCore.mjs';
import { PRESETS, PROPS } from '../functions/livingHero/catalogue.mjs';
import { heroFromPreset } from '../functions/livingHero/recipe.mjs';

const element = readFileSync(new URL('../features/heroArt/element.js', import.meta.url), 'utf8');
const known = (acts) => acts.split('>').every((a) => a === 'power' || new RegExp(`[{ ]${a}: \\d`).test(element));

test('every feeling, thanks and podium scene is made of acts the heroes know', () => {
    for (const [name, all] of Object.entries(FEELINGS)) for (const a of all) assert.ok(known(a), `${name}: ${a}`);
    for (const v of ['teamwork', 'creativity', 'respect', 'focus', '']) for (const n of [1, 2, 3]) for (const a of thanksFor(n, v)) assert.ok(known(a), a);
    for (const s of PODIUM) for (const [, , a] of s.beats) assert.ok(known(a), a);
    for (const [where, f] of MOMENTS) assert.ok(FEELINGS[f] || known(f), where);
});
test('one, two and three stars never feel the same', () => {
    for (const v of ['teamwork', 'creativity', 'respect', 'focus', undefined]) { const all = [1, 2, 3].map((n) => thanksFor(n, v)); assert.equal(new Set(all.flat()).size, all.flat().length); }
});
test('a feeling is drawn by lot and never twice running', () => {
    let last = ''; for (let i = 0; i < 60; i += 1) { const now = draw('spark', last); assert.notEqual(now, last); assert.ok(FEELINGS.spark.includes(now)); last = now; }
    assert.equal(draw('hop', 'hop'), 'hop'); assert.equal(draw(['a'], 'a'), 'a');
});
test('the podium plays only with heroes who stand there, within what the computer carries, and only sometimes', () => {
    for (let i = 0; i < 200; i += 1) { const s = podiumScene([2, 3], { most: 2 }); assert.ok(s.beats.every(([p]) => p !== 1)); assert.ok(new Set(s.beats.map(([p]) => p)).size <= 2); }
    for (let i = 0; i < 60; i += 1) { const s = podiumScene([1, 2, 3], { most: 1, last: 4 }); assert.equal(new Set(s.beats.map(([p]) => p)).size, 1); assert.notEqual(s.id, 4); }
    assert.equal(podiumScene([], {}), null); assert.equal(podiumPlays(() => 0.9), false); assert.ok(podiumWait(() => 0) >= 20000);
});
test('the youngest never tease each other', () => { for (let i = 0; i < 80; i += 1) for (const [, , acts] of podiumScene([1, 2, 3], { kind: true }).beats) assert.ok(FEELINGS.hello.includes(acts)); });
test('a portrait finds the feeling of its place; a weak computer carries one hero', () => {
    assert.equal(feelingOf({ matches: (q) => q.includes('.hdd-medal__face') }), 'crowned'); assert.equal(feelingOf({ matches: () => false }), 'hello');
    assert.deepEqual([roomFor('high').most, roomFor('low').most, roomFor('low').stay], [3, 1, false]);
});
test('every hero can hold a thing in the open hand and in the fist', () => {
    const files = new Set(Object.keys(JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8')).at));
    for (const id of Object.keys(PRESETS)) { const { outfit } = heroFromPreset(id); for (const n of [`arm_${outfit}_r_hold`, `arm_${outfit}_r_cup`, `grip_${outfit}`]) assert.ok([...files].some((f) => f.startsWith(n)), `${id}: ${n}`); }
    assert.ok(Object.values(PROPS).some((p) => p.held === 'cup')); assert.ok(Object.values(PROPS).every((p) => !('over' in p)));
});
test('the feast look is only for the moment and never takes a chosen glow away', () => {
    const h = heroFromPreset('fox'); const own = { ...h, aura: 'moon' }; const plain = { ...h, aura: 'none' };
    assert.equal(festive(plain, 'crowned').aura, 'sun'); assert.equal(plain.aura, 'none'); assert.equal(festive(own, 'crowned'), own); assert.equal(festive(plain, 'spark'), plain);
});
