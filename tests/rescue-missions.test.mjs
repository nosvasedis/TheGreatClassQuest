import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAGUE_KEYS } from '../features/trainingGrounds/leagueKey.mjs';
import { GUESTS, TRAITS, fits, questionFor, starterFor, answerFor, guestById } from '../features/rescue/guests.mjs';
import * as M from '../features/rescue/missions.mjs';
import { bankTasks, pickItems, quizWordsFirst } from '../features/rescue/bank/index.mjs';
import { WAY_PICTURES } from '../features/rescue/bank/guide.mjs';
import { SEASONS } from '../features/rescue/rescueDates.mjs';

const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('every league has enough good tasks for every season', () => {
    for (const league of LEAGUE_KEYS) for (const s of SEASONS) for (const kind of s.missions) {
        if (kind === 'ask') continue;
        const tasks = bankTasks(kind, league, s.id);
        assert.ok(tasks.length > M.TASKS[kind], `${s.id} ${league} ${kind}: ${tasks.length}`);
        assert.equal(new Set(tasks.map((t) => t.secret || t.ask || t.note)).size, tasks.length, `${s.id} ${league} ${kind} repeats`);
        for (const t of tasks) {
            const words = t.secret || t.ask || t.note;
            assert.ok(words && words.length < 120, words);
            if (kind === 'guide') {
                assert.equal(t.ways.length, 3, t.note);
                assert.equal(new Set(t.ways.map((w) => w.pic)).size, 3, t.note);
                t.ways.forEach((w) => assert.ok(w.say && WAY_PICTURES.includes(w.pic), `${t.note}: ${w.pic}`));
            } else assert.ok(t.say, words);
        }
    }
});

test('no two guests are alike, and questions always find the hidden one', () => {
    assert.equal(new Set(GUESTS.map((g) => [g.colour, ...[...g.has].sort()].join())).size, GUESTS.length);
    GUESTS.forEach((g) => g.has.forEach((h) => assert.ok(TRAITS[h], h)));
    for (let seed = 1; seed < 200; seed++) {
        let m = M.createMission({ kind: 'ask', league: 'a', sparks: 3, heroes: ['x', 'y'], rng: seeded(seed) });
        let turns = 0;
        while (m.phase === 'play' && M.currentTask(m).guests.length - M.currentTask(m).gone.length > 1) {
            const cards = M.clueCards(M.currentTask(m));
            assert.ok(cards.length, 'a clue is always left');
            m = M.play(M.play(m, { type: 'clue', clue: cards[0] }), { type: 'yes' });
            assert.ok(++turns < 8);
        }
        const t = M.currentTask(m);
        assert.deepEqual(t.guests.filter((id) => !t.gone.includes(id)), [t.secret]);
    }
});

test('questions are asked in the grammar of the league', () => {
    assert.equal(questionFor('hat', 'prejunior'), 'A hat?');
    assert.equal(questionFor('hat', 'juniorB'), 'Has it got a hat?');
    assert.equal(questionFor('hat', 'a'), 'Is it wearing a hat?');
    assert.equal(questionFor('wings', 'b'), 'Did it have wings?');
    assert.equal(questionFor('green', 'd'), 'Could you tell me whether it was green?');
    assert.equal(answerFor(false, 'wings', 'b'), 'No, it didn’t.');
    assert.equal(answerFor(true, 'hat', 'juniorA'), 'Yes, it has!');
    for (const league of LEAGUE_KEYS) for (const c of [...Object.keys(TRAITS), 'red']) { assert.match(questionFor(c, league), /\?$/); assert.ok(answerFor(true, c, league)); assert.equal(typeof starterFor(c, league), 'string'); }
});

test('a mistake costs a spark, and the lantern can go out', () => {
    let m = M.createMission({ kind: 'build', league: 'a', sparks: 3, heroes: ['x', 'y', 'z'], items: pickItems({ kind: 'build', league: 'a', season: 'summer', rng: seeded() }), rng: seeded() });
    assert.equal(M.speaker(m), 'x');
    m = M.play(m, { type: 'no' });
    assert.deepEqual([m.sparks, m.phase, m.at], [2, 'play', 0]);
    m = M.play(m, { type: 'yes' });
    assert.equal(m.phase, 'between');
    assert.equal(M.play(m, { type: 'yes' }), m);
    m = M.play(m, { type: 'next' });
    assert.equal(M.speaker(m), 'y');
    m = M.play(M.play(m, { type: 'no' }), { type: 'no' });
    assert.deepEqual([m.sparks, m.phase], [0, 'out']);
    assert.equal(M.play(m, { type: 'yes' }), m);
});

test('guiding: the scene knows the way, a wrong way cannot be paid for twice', () => {
    let m = M.createMission({ kind: 'guide', league: 'c', sparks: 4, items: pickItems({ kind: 'guide', league: 'c', season: 'winter', rng: seeded(3) }), rng: seeded(3) });
    const t = M.currentTask(m); const wrong = t.ways.findIndex((w) => !w.right), right = t.ways.findIndex((w) => w.right);
    m = M.play(m, { type: 'way', index: wrong });
    assert.equal(m.sparks, 3);
    assert.equal(M.play(m, { type: 'way', index: wrong }), m);
    m = M.play(m, { type: 'way', index: right });
    assert.equal(m.phase, 'between');
    for (let i = 1; i < 6; i++) { m = M.play(m, { type: 'next' }); m = M.play(m, { type: 'way', index: M.currentTask(m).ways.findIndex((w) => w.right) }); }
    m = M.play(m, { type: 'next' });
    assert.equal(m.phase, 'done');
    assert.equal(M.progress(m), 1);
});

test('a secret is hidden until the hero looks, and hidden again before the class speaks', () => {
    let m = M.createMission({ kind: 'act', league: 'b', sparks: 3, items: pickItems({ kind: 'act', league: 'b', season: 'carnival' }) });
    assert.equal(M.currentTask(m).step, 'hide');
    assert.equal(M.play(m, { type: 'yes' }), m);
    m = M.play(m, { type: 'show' }); assert.equal(M.currentTask(m).step, 'peek');
    m = M.play(m, { type: 'ready' }); assert.equal(M.currentTask(m).step, 'say');
    assert.equal(M.play(m, { type: 'yes' }).phase, 'between');
});

test('a wrong guess costs a spark and sends that guest home', () => {
    let m = M.createMission({ kind: 'ask', league: 'a', sparks: 3, rng: seeded(5) });
    const t = M.currentTask(m); const wrong = t.guests.find((id) => id !== t.secret);
    m = M.play(m, { type: 'guess', id: wrong });
    assert.equal(m.sparks, 2); assert.ok(M.currentTask(m).gone.includes(wrong));
    m = M.play(m, { type: 'guess', id: t.secret });
    assert.equal(m.phase, 'between');
    m = M.play(m, { type: 'next' });
    assert.notEqual(M.currentTask(m).secret, t.secret);
    assert.ok(fits(guestById('rabbit'), 'hat'));
});

test('quiz words come first when many got them wrong, two at most, never as the opening task', () => {
    const words = quizWordsFirst([{ w: 'wing', from: 'quiz' }, { w: 'claw', from: 'quiz' }, { w: 'moon', from: 'story' }, { w: 'tail', from: 'quiz' }],
        [{ results: { questionStats: [{ questionId: 'q1', question: 'A cat has a sharp …', correctAnswer: 'claw', asked: true, firstTryCorrect: false }] } }]);
    assert.deepEqual(words.map((x) => x.w), ['claw', 'wing', 'tail']);
    const items = pickItems({ kind: 'build', league: 'a', season: 'winter', words, rng: seeded() });
    assert.equal(items.length, 6);
    assert.deepEqual(items.map((x) => Boolean(x.quiz)), [false, true, false, true, false, false]);
    assert.ok(items.every((x) => x.ask));
});

test('heroes with stars speak first and nobody speaks twice before the others', () => {
    const order = M.speakingOrder({ present: ['a', 'b', 'c', 'd'], stars: { c: 2, a: 1 }, spoke: ['a'], rng: seeded() });
    assert.deepEqual([order[0], order[3]], ['c', 'a']);
    assert.equal(order.length, 4);
});
