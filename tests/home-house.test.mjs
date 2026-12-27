import test from 'node:test';
import assert from 'node:assert/strict';
import { VILLAGE_MAP } from '../features/homeVillageMap.mjs';
import { houseInView, ROOMS, roomOf, doorOf, houseOf, onFloor, acrossAt, DOORWAY } from '../features/homeHouse/rooms.mjs';
import { flightTo, flightPlan, flightEase } from '../features/homeHouse/flight.mjs';

test('every teacher has a room of their own while rooms are left', () => {
    const staff = ['ana', 'ben', 'cleo', 'dan', 'eva', 'fay', 'gus', 'hal'];
    assert.equal(new Set(staff.map((t) => roomOf(t, staff))).size, ROOMS.length);
    assert.equal(roomOf('ana', staff), roomOf('ana', [...staff].reverse()), 'the order the teachers come in does not matter');
    assert.ok(ROOMS.includes(roomOf('ninth', [...staff, 'ninth']))); assert.ok(ROOMS.includes(roomOf('', [])));
});
test('a class lives where its sign hangs today, and always in the same house otherwise', () => {
    const today = new Map([['a', 5], ['b', 2]]);
    assert.equal(houseOf('a', today, 11), 5);
    const c = houseOf('c', today, 11); assert.equal(c, houseOf('c', today, 11)); assert.ok(![5, 2].includes(c));
    assert.ok(doorOf('a') >= 0 && doorOf('a') < 6);
});
test('on the phone every class has a house that can be seen', () => {
    const doors = VILLAGE_MAP.wide.map((h, i) => VILLAGE_MAP.tall[houseInView(i, VILLAGE_MAP.tall)].door[0]); assert.ok(doors.every((x) => x > 0 && x < 100)); assert.equal(houseInView(6, VILLAGE_MAP.wide), 6);
});
test('places on the floor get bigger and lower as they come nearer', () => {
    const far = onFloor(0, 3); const near = onFloor(0, 7); assert.ok(near.unit > far.unit && near.y > far.y && far.y > 0.65 && near.y < 1);
    assert.ok(Math.abs(onFloor(acrossAt(0.3, 5), 5).x - 0.3) < 1e-9);
});
const PHONE = { width: 390, height: 452 };
for (const [kind, view] of [['wide', { width: 1366, height: 530 }], ['tall', PHONE]]) for (const share of [0.07, 0.3, 0.5, 0.92]) for (const high of [0.45, 0.8]) test(`${kind}: ` + `the way to a door at ${share} / ${high} never shows the village's edge nor a gap behind the door`, () => {
    const land = kind === 'wide' ? { kind, left: 0, top: view.height - 650, width: 1366, height: 700 } : { kind, left: 0, top: 94, width: 390, height: 390 }; const door = [view.width * share, view.height * high]; const pose = flightTo({ door, view, land }); let last = 0;
    for (let i = 0; i <= 200; i += 1) {
        const p = pose(i / 200); const v = p.village;
        if (v.shown && (p.front.opacity < 1 || p.front.k < 1.6)) { assert.ok(v.x + land.left * v.k <= 1, `left ${i}`); assert.ok(v.x + (land.left + land.width) * v.k >= view.width - 1, `right ${i}`); assert.ok(v.y + (land.top + land.height) * v.k >= view.height - 1, `bottom ${i}`); }
        assert.ok(p.front.k > last); last = p.front.k;
        if (p.leaf > 4) { // what shows through the doorway is the room
            const w = view.width * p.front.k; const l = Math.max(0, p.front.x + w * (DOORWAY.x - DOORWAY.w / 2)); const r = Math.min(view.width, p.front.x + w * (DOORWAY.x + DOORWAY.w / 2)); const half = Math.max(view.width, view.height * 2.1005) * p.room.k / 2;
            assert.ok(p.room.x - half <= l + 1 && p.room.x + half >= r - 1, `room ${i}`); assert.equal(p.room.opacity, 1); assert.equal(p.front.opacity, 1);
        }
    }
    const end = pose(1); assert.ok(Math.abs(end.room.k - 1) < 1e-6 && Math.abs(end.room.x - view.width / 2) < 0.5);
    assert.ok(end.front.x + view.width * end.front.k * (DOORWAY.x - DOORWAY.w / 2) < 0, 'the doorway has gone past');
    assert.ok(end.front.x + view.width * end.front.k * (DOORWAY.x + DOORWAY.w / 2) > view.width);
    assert.deepEqual([pose(0).village.x, pose(0).village.y, pose(0).village.k], [0, 0, 1]);
});
test('the plans begin and end where they should', () => {
    assert.equal(flightEase(0), 0); assert.ok(Math.abs(flightEase(1) - 1) < 1e-9);
    const over = flightPlan('over'); assert.equal(over[0].u, 1); assert.ok(over.at(-1).u > 0.999); assert.ok(Math.min(...over.map((m) => m.u)) < 0.2);
    for (const kind of ['in', 'out', 'over']) flightPlan(kind).reduce((a, b) => { assert.ok(Math.abs(a.u - b.u) < 0.12, kind); return b; });
});

import { BEATS, createHousePlay, placesFor } from '../features/homeHouse/housePlay.mjs';
import { anyTalks, createTalker, realTalks, shouts } from '../features/homeHouse/classTalk.mjs';
import { ACTS } from '../features/questWorld/travel/campPose.mjs';
const FACTS = { name: 'Sky Foxes', hour: 17, starsToday: 7, sky: 'snow', night: true, lesson: 'past', teacher: 'Ms Maria', homework: 'Workbook page 34, exercises 1 to 4 and learn the new words by heart', test: { inDays: 2 }, diary: { title: 'The Night the Lanterns Sang to the Moon' }, bounty: 'Ten stars', word: 'glimmer', quiz: true, guilds: ['Dragon Flame', 'Owl Wisdom'], soon: [{ title: 'Christmas', inDays: 2 }], road: { next: 'the Golden Citadel', left: 1 },
    kids: Array.from({ length: 12 }, (_, i) => ({ id: `k${i}`, first: `Kid${'abcdefghijkl'[i]}`, away: i === 3, starsToday: i % 3, stars: i, reason: 'Teamwork', hero: i === 1, level: i % 4, calling: i % 2 ? 'Sage' : '', levelUp: i === 2, pet: i === 4 ? 'Coco' : '', egg: i === 5, birthday: i === 6 ? 0 : 200, seal: i === 7 ? 'Kind Heart' : '', boon: i === 8, gold: 20, wears: i === 9 ? 'new hat' : '' })) };
const rng = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
test('talks use known acts and faces, fit a bubble, and never speak about someone who is away', () => {
    const faces = new Set(['rest', 'joy', 'wow', 'fierce', 'tender', 'blink']);
    for (const f of [FACTS, { ...FACTS, gentle: true }]) for (const t of [...realTalks(f), ...anyTalks(f)]) {
        assert.ok(t.lines.length > 1, t.id); assert.ok(t.by !== 'k3' && t.about !== 'k3');
        t.lines.forEach(([who, words, act, face]) => { assert.ok(who === 0 || who === 1); assert.ok(words && words.length <= 60, words); assert.ok(ACTS[act], act); assert.ok(faces.has(face), face); assert.ok(!/undefined|NaN|null/.test(words), words); });
    }
    assert.ok(realTalks(FACTS).length > 30); assert.ok(anyTalks({}).length > 40);
    assert.ok(realTalks(FACTS).some((t) => t.lines[0][1] === '1 more star to the Golden Citadel!'));
});
test('the youngest hear no numbers of stars, no levels and no places', () => {
    const said = realTalks({ ...FACTS, gentle: true, homework: '' }).flatMap((t) => t.lines.map((l) => l[1])).join(' '); assert.doesNotMatch(said, /\d|level|Gold!/);
});
test('real news comes first and nothing is repeated until the rest is told', () => {
    const talker = createTalker(FACTS, rng(5)); const seen = []; for (let i = 0; i < 30; i += 1) { const got = talker.next(`k${i % 12}`, `k${(i + 1) % 12}`); assert.ok(got); if (got.talk.by) assert.equal(got.first, got.talk.by); seen.push(got.talk.id); }
    assert.ok(new Set(seen).size >= 27, String(new Set(seen).size));
});
test('there are dozens of things to do, with bodies that can do them', () => {
    assert.ok(Object.keys(BEATS).length >= 40, String(Object.keys(BEATS).length));
    Object.entries(BEATS).forEach(([name, b]) => { for (let n = b.big ? 9 : b.n[0]; n <= (b.big ? 9 : b.n[1]); n += 1) for (let i = 0; i < n; i += 1) b.roles(i, n, { calling: 'sage' }, i / n).forEach((q) => { assert.ok(ACTS[q.act], `${name} ${q.act}`); assert.ok(q.to > q.from && q.to <= b.long + 0.01, `${name} ${q.act} ${q.to}`); }); (b.says || []).forEach((s) => assert.ok(s.key === 'boo' || shouts(FACTS)[s.key.replace(/\d$/, '')], s.key)); });
});
for (const many of [1, 2, 5, 12, 22]) test(`${many} at home: all stay on the free floor, meet, talk and move about`, () => {
    const span = [0.32, 0.78]; const kids = FACTS.kids.concat(FACTS.kids.map((k) => ({ ...k, id: `${k.id}b` }))).slice(0, many).map((k, i) => ({ id: k.id, seed: (i * 0.37) % 1, calling: '', mood: 'happy' }));
    assert.equal(placesFor(many, span).length, many);
    const play = createHousePlay({ kids, span, talker: createTalker(FACTS, rng(9)), shouts: shouts(FACTS), random: rng(3) }); const names = new Set(); const words = new Set(); const acts = new Set(); let most = 0; const was = new Map();
    kids.forEach((k, i) => play.arrive(k.id, i * 0.06));
    for (let t = 0; t < 240; t += 1 / 30) {
        const now = play.tick(t); play.running.forEach((n) => names.add(n)); most = Math.max(most, play.running.length); now.bubbles.forEach((b) => words.add(b.words)); assert.ok(now.bubbles.length <= 2);
        now.kids.forEach((k) => { k.acts.forEach((a) => acts.add(a.act)); assert.ok(Number.isFinite(k.x + k.d + k.up)); const x = 0.5 + (k.x * 17) / 20.6 / (17 - k.d); assert.ok(x > span[0] - 0.03 && x < span[1] + 0.03, `${x}`); const before = was.get(k.me.id); if (before) assert.ok(Math.abs(before - k.x) < 0.3, `${play.running} jumps ${before} ${k.x}`); was.set(k.me.id, k.x); });
        now.things.forEach((th) => assert.ok(Number.isFinite(th.x + th.d + th.up + th.size + th.turn), th.name));
    }
    if (many > 4) { assert.ok(names.size > (many > 8 ? 20 : 9), String([...names])); assert.ok(words.size > 25); assert.ok(acts.size > 15); assert.ok(most >= (many > 8 ? 3 : 1)); }
});

import { teacherTalks } from '../features/homeHouse/classTalk.mjs';
test('the teacher looks in now and then, does a few things with the children and goes again', () => {
    for (let seed = 1; seed < 9; seed += 1) for (const many of [1, 3, 12]) {
        const kids = Array.from({ length: many }, (_, i) => ({ id: `k${i}`, first: `K${i}`, seed: i / many, calling: '', mood: 'happy' })); const facts = { ...FACTS, kids: FACTS.kids.slice(0, many) };
        const play = createHousePlay({ kids: [...kids, { id: 'the-teacher', first: 'Ms Maria', seed: 0.4, grown: true, holds: seed % 2 === 0 }], span: [0.3, 0.8], talker: createTalker(facts, rng(seed)), teacherSays: () => teacherTalks(facts), shouts: shouts(facts), random: rng(seed * 77) });
        [...kids.map((k) => k.id), 'the-teacher'].forEach((id) => play.arrive(id, 0.1)); let visits = 0; let there = 0; let was = false; let spoke = 0; let last = null;
        for (let t = 0; t < 260; t += 0.05) {
            const now = play.tick(t); const me = now.kids.find((k) => k.grown); const seen = me.born !== null; if (seen && !was) { visits += 1; assert.ok(Math.abs(me.x) > 5, 'comes in from the side'); } if (!seen && was) assert.ok(Math.abs(last.x) > 5, 'goes out at the side');
            if (seen && was) assert.ok(Math.hypot(me.x - last.x, me.d - last.d) < 0.5, `no jump ${t}`); was = seen; there += seen ? 0.05 : 0; spoke += now.bubbles.some((b) => b.kid === many) ? 1 : 0; if (seen) last = { x: me.x, d: me.d };
            assert.ok(Number.isFinite(me.x + me.d)); now.kids.forEach((k, i) => assert.equal(k.me.id, i < many ? `k${i}` : 'the-teacher', 'everyone keeps their own place in the list'));
        }
        assert.ok(visits >= 2, `visits ${visits} seed ${seed} many ${many}`); assert.ok(there > 25 && there < 190, `there ${there}`); assert.ok(spoke > 40);
    }
});
test('the teacher is kind, never speaks of one who is away, and gives the youngest no numbers', () => {
    for (const f of [FACTS, { ...FACTS, gentle: true }]) teacherTalks(f).forEach((t) => { assert.ok(t.by !== 'k3'); t.lines.forEach(([, words, act]) => { assert.ok(ACTS[act], act); assert.ok(words.length <= 60, words); assert.ok(!/undefined|NaN/.test(words)); if (f.gentle && t.real) assert.ok(!/\d/.test(words), words); }); });
    assert.ok(teacherTalks({ kids: [] }).every((t) => t.crowd));
});

import { standPortraits } from '../features/homeHouse/portraits.mjs';
import { readFileSync } from 'node:fs';
test('portraits stand apart, inside the free room, and leave the heroes a floor of their own', () => {
    const room = { back: [0.3, 0.8], near: [0.26, 0.82], front: 7.4 };
    assert.deepEqual(standPortraits(0, 5, room), { floor: room, size: 0, stands: [] });
    for (const open of [0, 0.12, 0.24]) for (let many = 1; many <= 30; many += 1) for (const living of [0, 1, 6, 20]) {
        const got = standPortraits(many, living, { ...room, open }); const what = `${many} + ${living} ${open}`; assert.equal(got.stands.length, many); assert.ok(got.size > 0.015, what);
        got.stands.forEach((s, i) => {
            assert.ok(s.x - got.size / 2 > 0.299 && s.x + got.size / 2 < 0.801, `${what} ${s.x}`); assert.ok(s.foot > s.y + got.size / 2, what);
            got.stands.slice(i + 1).forEach((o) => assert.ok(Math.hypot(s.x - o.x, s.y - o.y) > got.size, `${what} overlap`));
            if (living && !open) assert.ok(s.x + got.size / 2 <= got.floor.back[0] || s.x - got.size / 2 >= got.floor.back[1], `${what} on the heroes' floor`);
        });
        assert.ok(got.floor.back[1] - got.floor.back[0] > 0.15, what); if (!living || open) assert.deepEqual(got.floor.back, room.back);
    }
});
test('nobody is given a hero they did not make', () => { const code = readFileSync(new URL('../features/homeHouse/folk.js', import.meta.url), 'utf8'); assert.doesNotMatch(code, /heroFromPreset|CREATURES/); });
