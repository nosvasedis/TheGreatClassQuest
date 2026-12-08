import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeStarfall, limitGrowthShare, growthBar, strongRunLength, paperEase, STARFALL_RULES } from '../features/starfallJudgeCore.mjs';
import { buildGrowthStarfallNote, buildShineStarfallNote, isGrowthStarfallNote, isStarfallNote } from '../features/growthStarfallCore.mjs';

const h = (...percents) => percents.map((percent) => ({ percent, high: false }));

test('a test at 95%+ earns 1 star, a dictation half a star', () => {
    const t = judgeStarfall({ type: 'test', percent: 97, high: true, history: [] });
    assert.equal(t.eligible, true);
    assert.equal(t.kind, 'shine');
    assert.equal(t.bonusStars, 1);
    const d = judgeStarfall({ type: 'dictation', percent: 80, high: false, history: h(50, 52, 48, 51) });
    assert.equal(d.eligible, true);
    assert.equal(d.story, 'leap');
    assert.equal(d.bonusStars, 0.5);
});

test('a growth leap on a test is worth 1 star', () => {
    const r = judgeStarfall({ type: 'test', percent: 72, history: h(50, 55, 48, 52) });
    assert.equal(r.eligible, true);
    assert.equal(r.kind, 'growth');
    assert.equal(r.bonusStars, 1);
    assert.equal(r.usual, 51);
    assert.equal(r.jump, 21);
});

test('the leap bar shrinks for scholars with less room to climb, but never below 8', () => {
    assert.equal(growthBar(40), 15);
    assert.equal(Math.round(growthBar(70) * 10) / 10, 13.5);
    assert.equal(growthBar(90), 8);
    // usual 80 → bar 9: +10 counts, +8 does not
    assert.equal(judgeStarfall({ type: 'test', percent: 90, history: h(80, 79, 81, 80) }).story, 'leap');
    assert.equal(judgeStarfall({ type: 'test', percent: 88, history: h(80, 79, 81, 80) }).eligible, false);
});

test('one lucky old score cannot fake a usual level (median, last 5)', () => {
    // An old zero is outside the window; one bad 20 among 70s would drag an average to ~61 (a fake +21),
    // but the median stays 70, so 82 is not a leap.
    assert.equal(judgeStarfall({ type: 'test', percent: 82, history: h(0, 70, 20, 72, 70, 71) }).eligible, false);
});

test('too little history or too low a mark: no growth star', () => {
    assert.equal(judgeStarfall({ type: 'test', percent: 90, history: h(40, 45) }).reason, 'not_enough_history');
    assert.equal(judgeStarfall({ type: 'test', percent: 38, history: h(10, 12, 15, 11) }).eligible, false);
});

test('an easy paper the whole class aced does not count as growth', () => {
    const history = [50, 52, 48, 51].map((percent) => ({ percent, classMean: 60 }));
    // Class usually ~60, today 80: +20 lift is taken off the scholar's +21 jump.
    const easy = judgeStarfall({ type: 'test', percent: 72, history, classMeanNow: 80 });
    assert.equal(easy.eligible, false);
    assert.equal(easy.ease, 20);
    // A harder-than-usual paper never adds anything.
    assert.equal(paperEase({ classMeanNow: 40, history }), 0);
    assert.equal(judgeStarfall({ type: 'test', percent: 72, history, classMeanNow: 61 }).eligible, true);
});

test('steady climb: three better papers in a row, ending on a recent best', () => {
    const r = judgeStarfall({ type: 'test', percent: 70, history: h(65, 66, 58, 62, 66) });
    assert.equal(r.story, 'climb');
    assert.equal(r.jump, 12);
    // A flat step breaks the climb.
    assert.equal(judgeStarfall({ type: 'test', percent: 70, history: h(65, 66, 58, 62, 63) }).eligible, false);
});

test('comeback: back above the usual level after a hard paper', () => {
    const r = judgeStarfall({ type: 'test', percent: 75, history: h(70, 72, 68, 71, 52) });
    assert.equal(r.story, 'comeback');
    assert.equal(r.jump, 23);
    // Bouncing back only to the old level is not enough.
    assert.equal(judgeStarfall({ type: 'test', percent: 70, history: h(70, 72, 68, 71, 52) }).eligible, false);
});

test('dictation runs pay on every second strong dictation in a row, at most twice a month', () => {
    const strong = (n) => Array.from({ length: n }, () => ({ percent: 90, high: true }));
    assert.equal(strongRunLength(strong(1), true), 2);
    assert.equal(judgeStarfall({ type: 'dictation', percent: 90, high: true, history: strong(1) }).story, 'run');
    assert.equal(judgeStarfall({ type: 'dictation', percent: 90, high: true, history: strong(2) }).eligible, false);
    assert.equal(judgeStarfall({ type: 'dictation', percent: 90, high: true, history: strong(3) }).story, 'run');
    assert.equal(judgeStarfall({ type: 'dictation', percent: 90, high: true, history: [] }).eligible, false);
    // A weak one in between restarts the run.
    assert.equal(judgeStarfall({ type: 'dictation', percent: 90, high: true, history: [...strong(3), { percent: 60, high: false }] }).eligible, false);
    assert.equal(judgeStarfall({ type: 'dictation', percent: 90, high: true, history: strong(1), month: { dictationShine: 2 } }).reason, 'dictation_monthly_cap');
});

test('growth once a month, and a 2-star monthly ceiling over everything', () => {
    assert.equal(judgeStarfall({ type: 'test', percent: 72, history: h(50, 55, 48, 52), month: { growth: 1 } }).reason, 'growth_monthly_cap');
    assert.equal(judgeStarfall({ type: 'test', percent: 97, high: true, month: { stars: 1.5 } }).reason, 'monthly_ceiling');
    assert.equal(judgeStarfall({ type: 'test', percent: 97, high: true, month: { stars: 1 } }).eligible, true);
    assert.equal(judgeStarfall({ type: 'dictation', percent: 80, history: h(50, 52, 48, 51), month: { stars: 1.5 } }).eligible, true);
    assert.equal(judgeStarfall({ type: 'test', percent: Number.NaN }).reason, 'no_score');
});

test('no more than a third of the class gets a growth star from one paper', () => {
    const proposals = [
        { studentId: 'a', kind: 'shine' },
        ...['b', 'c', 'd', 'e', 'f'].map((id, i) => ({ studentId: id, kind: 'growth', strength: i }))
    ];
    const kept = limitGrowthShare(proposals, 9);
    assert.deepEqual(kept.map((p) => p.studentId), ['a', 'e', 'f', 'd'].sort((x, y) => proposals.findIndex((p) => p.studentId === x) - proposals.findIndex((p) => p.studentId === y)));
    assert.equal(limitGrowthShare(proposals, 3).filter((p) => p.kind === 'growth').length, STARFALL_RULES.growthClassMin);
});

test('notes tell the stories and keep growth out of the dictation cap', () => {
    const leap = buildGrowthStarfallNote({ trialType: 'dictation', jump: 18.4 });
    assert.equal(isGrowthStarfallNote(leap), true);
    assert.equal(leap.includes('dictation'), false);
    assert.match(leap, /\+18 points/);
    assert.match(buildGrowthStarfallNote({ trialType: 'test', jump: 12, story: 'climb' }), /steady climb/);
    assert.match(buildGrowthStarfallNote({ trialType: 'dictation', jump: 23, story: 'comeback' }), /comeback/);
    assert.equal(buildGrowthStarfallNote({ trialType: 'dictation', story: 'comeback' }).includes('dictation'), false);
    assert.match(buildShineStarfallNote({ trialType: 'dictation', story: 'run' }), /two strong/);
    const run = buildShineStarfallNote({ trialType: 'dictation', story: 'run' });
    assert.equal(run.includes('dictation'), true);
    assert.equal(isStarfallNote(run), true);
    assert.equal(isStarfallNote('🎂 Birthday Celebration!'), false);
});
