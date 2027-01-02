import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGrowthStarfallNote, buildShineStarfallNote, isGrowthStarfallNote, isStarfallNote } from '../features/growthStarfallCore.mjs';
import { findNextLessonStart, formatLessonWhen, formatMarkedDay, lessonTimingFor, mergePendingStarfalls, shouldDeferStarfall, starfallEntryKey, takePendingStarfalls } from '../features/pendingStarfallCore.mjs';
import { competitionRanks, esc, formatPct, groupTrialSessions, ringGaugeSvg, tierBarHtml, tierCounts, tierForPercent, trendFor } from '../features/scholarScrollCore.mjs';
import { buildPapers, classHeadline, classMomentum, dropFor, lineLayout, worthALook } from '../features/scholarStudyCore.mjs';
import { rollRowHtml, wallHtml } from '../features/scholarStudyView.mjs';
import { growthBar, judgeStarfall, limitGrowthShare, paperEase, STARFALL_RULES, strongRunLength } from '../features/starfallJudgeCore.mjs';

describe('Scholar folio', () => {
const day = (iso) => new Date(`${iso}T12:00:00`).getTime();
let n = 0;
const entry = (studentId, type, date, pct, title = '') => ({
    id: `e${n++}`, studentId, type, title, date, time: day(date), pct, display: `${pct}%`
});

function classFixture() {
    n = 0;
    const entries = [];
    // Three papers: Ada climbs, Ben steady, Cy low; Ada misses Unit 3.
    [['2026-10-01', 'Unit 1', [60, 70, 40]], ['2026-10-15', 'Unit 2', [72, 70, 45]], ['2026-10-29', 'Unit 3', [null, 72, 42]], ['2026-11-12', 'Unit 4', [92, 71, 44]]]
        .forEach(([date, title, pcts]) => ['ada', 'ben', 'cy'].forEach((id, i) => {
            if (pcts[i] !== null) entries.push(entry(id, 'test', date, pcts[i], title));
        }));
    return entries;
}

test('buildFolio sets each trial against its paper and ranks the scholar', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    const folio = buildFolio({ studentId: 'ada', firstName: 'Ada', classStudentIds: ['ada', 'ben', 'cy'], entries: classFixture(), usage: { tests: true, dictations: false, any: true }, joinedAt: day('2026-09-01') });

    assert.equal(folio.trials.length, 3);
    const unit4 = folio.trials.find((t) => t.title === 'Unit 4');
    assert.equal(unit4.rank, 1);
    assert.equal(unit4.of, 3);
    assert.ok(Math.abs(unit4.classAvg - (92 + 71 + 44) / 3) < 0.01);
    assert.equal(unit4.isTop, true);
    assert.equal(unit4.isBest, true, 'beats two earlier tests');
    assert.equal(folio.trials[1].isBest, false, 'one earlier result is too few for a personal best');
    assert.equal(folio.rank, 1);
    assert.equal(folio.rankOf, 3);
    assert.deepEqual(folio.missed.map((m) => m.title), ['Unit 3']);
});

test('buildFolio respects the period and the join date', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    const entries = classFixture();
    const late = buildFolio({ studentId: 'ada', classStudentIds: ['ada', 'ben', 'cy'], entries, since: new Date('2026-11-01T00:00:00') });
    assert.equal(late.trials.length, 1);
    assert.equal(late.missed.length, 0);

    const newcomer = buildFolio({ studentId: 'zed', classStudentIds: ['ada', 'ben', 'cy', 'zed'], entries });
    assert.equal(newcomer.trials.length, 0);
    assert.equal(newcomer.missed.length, 0, 'no join date and no results: not blamed for earlier papers');
    assert.equal(newcomer.avg.overall, null);
});

test('a shared first place among many is not "top of the class"', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    n = 0;
    const entries = ['a', 'b', 'c', 'd'].map((id) => entry(id, 'dictation', '2026-10-01', 100));
    entries.push(entry('e', 'dictation', '2026-10-01', 50));
    const folio = buildFolio({ studentId: 'a', classStudentIds: ['a', 'b', 'c', 'd', 'e'], entries });
    assert.equal(folio.trials[0].rank, 1);
    assert.equal(folio.trials[0].isTop, false);
});

test('overallAverage weights tests 60 / dictations 40 only when the class uses both', async () => {
    const { overallAverage } = await import('../features/scholarFolioCore.mjs');
    assert.equal(overallAverage([80], [50], { tests: true, dictations: true }), 68);
    assert.equal(overallAverage([80], [50], { tests: true, dictations: false }), 80);
    assert.equal(overallAverage([], [50], { tests: true, dictations: true }), 50);
});

test('insights name rising momentum, the gap to the class and missed papers', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    const entries = classFixture();
    entries.push(entry('ada', 'test', '2026-11-26', 95, 'Unit 5'), entry('ben', 'test', '2026-11-26', 70, 'Unit 5'), entry('cy', 'test', '2026-11-26', 40, 'Unit 5'));
    const folio = buildFolio({ studentId: 'ada', firstName: 'Ada', classStudentIds: ['ada', 'ben', 'cy'], entries, absenceDates: ['2026-11-20', '2026-11-27'], joinedAt: day('2026-09-01') });
    const text = folio.insights.map((i) => `${i.tone}:${i.text}`).join('\n');
    assert.match(text, /good:Ada's last three trials average/);
    assert.match(text, /good:Working \d+ points above the class average/);
    assert.match(text, /watch:No mark yet for Unit 3/);
    assert.match(text, /watch:Absent on 2 lesson days/);
    assert.equal(folio.insights[0].tone, 'good', 'encouraging notes come first');
});

test('the road carries one stone per trial, inside the picture, and the class only when asked', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    const { journeySvg, journeyFloor } = await import('../features/scholarFolioArt.mjs');
    const folio = buildFolio({ studentId: 'ada', classStudentIds: ['ada', 'ben', 'cy'], entries: classFixture() });
    const { svg, points } = journeySvg(folio.trials, { width: 600, height: 220 });
    assert.equal(points.length, 3);
    points.forEach((p) => {
        assert.ok(p.x >= 0 && p.x <= 600);
        assert.ok(p.y >= 0 && p.y <= 220);
    });
    assert.ok(points[2].y < points[0].y, 'a better mark stands higher');
    assert.equal((svg.match(/class="sf-road__mark"/g) || []).length, 3);
    assert.match(svg, /sf-road__class/);
    assert.doesNotMatch(journeySvg(folio.trials, { showClass: false }).svg, /sf-road__class/);
    assert.doesNotMatch(journeySvg([]).svg, /NaN|sf-road__mark/, 'an empty road still draws');
    assert.equal(journeyFloor([{ pct: 15 }]), 0);
    assert.equal(journeyFloor([{ pct: 95, classAvg: 80 }]), 40);
});

test('the headline says how the child is doing and stays kind', async () => {
    const { buildFolio, folioHeadline } = await import('../features/scholarFolioCore.mjs');
    const of = (pcts, gentle = false) => {
        n = 0;
        const entries = pcts.map((p, i) => entry('ada', 'test', `2026-10-${String(i + 1).padStart(2, '0')}`, p, `Unit ${i}`));
        return folioHeadline(buildFolio({ studentId: 'ada', firstName: 'Ada', entries, gentle }), 'Ada');
    };
    assert.match(of([]).title, /starts here/);
    assert.match(of([70]).title, /first step/);
    assert.equal(of([60, 62, 80, 82, 84]).title, 'Ada is climbing');
    assert.equal(of([80, 82, 60, 58, 55]).title, 'Ada could use a hand');
    assert.equal(of([98, 97, 90, 91, 90]).title, 'Ada is staying high', 'a small dip high up is no alarm');
    assert.doesNotMatch(of([60, 62, 80, 82, 84], true).line, /\d/);
});

test('Pre-Junior reads without marks, places or the class', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    const entries = classFixture();
    entries.push(entry('ada', 'test', '2026-11-26', 95, 'Unit E'));
    const folio = buildFolio({ studentId: 'ada', firstName: 'Ada', classStudentIds: ['ada', 'ben', 'cy'], entries, gentle: true, joinedAt: day('2026-09-01') });
    const text = folio.insights.map((i) => i.text).join(' ');
    assert.ok(folio.insights.length > 1);
    assert.doesNotMatch(text, /%|points|class average|Top of/);
});

test('trials are grouped by month, or in one list from the best down', async () => {
    const { buildFolio, trialGroups } = await import('../features/scholarFolioCore.mjs');
    const { trials } = buildFolio({ studentId: 'ada', classStudentIds: ['ada', 'ben', 'cy'], entries: classFixture() });
    assert.deepEqual(trialGroups(trials).map((g) => [g.label, g.trials.length]), [['November 2026', 1], ['October 2026', 2]]);
    assert.deepEqual(trialGroups(trials, { sort: 'best' })[0].trials.map((t) => t.pct), [92, 72, 60]);
    assert.equal(trialGroups(trials, { filter: 'dictation' }).length, 0);
});

test('folioCsv lists the summary and every trial; oracleMarkdown escapes HTML', async () => {
    const { buildFolio, folioCsv, oracleMarkdown } = await import('../features/scholarFolioCore.mjs');
    const folio = buildFolio({ studentId: 'ada', firstName: 'Ada', classStudentIds: ['ada', 'ben', 'cy'], entries: classFixture(), joinedAt: day('2026-09-01') });
    const csv = folioCsv({ name: 'Ada Lovelace', className: 'Fox, Clan', periodLabel: 'Last 3 months', folio });
    assert.match(csv, /Scholar,Ada Lovelace/);
    assert.match(csv, /Class,"Fox, Clan"/);
    assert.match(csv, /Unit 4/);
    assert.match(csv, /No mark yet for/);

    const html = oracleMarkdown('## Plan\n- **Read** daily\n- <script>x</script>\n\nDone.');
    assert.match(html, /<h4>Plan<\/h4>/);
    assert.match(html, /<li><strong>Read<\/strong> daily<\/li>/);
    assert.doesNotMatch(html, /<script>/);
});

test('a make-up sitting counts as the same paper, not a missed one', async () => {
    const { buildFolio } = await import('../features/scholarFolioCore.mjs');
    const entries = classFixture();
    entries.push(entry('ada', 'test', '2026-11-03', 80, 'Unit 3'));
    const folio = buildFolio({ studentId: 'ada', classStudentIds: ['ada', 'ben', 'cy'], entries, usage: { tests: true, dictations: false, any: true }, joinedAt: day('2026-09-01') });
    assert.equal(folio.missed.length, 0);
    const unit3 = folio.trials.find((t) => t.title === 'Unit 3');
    assert.equal(unit3.of, 3);
    assert.equal(unit3.rank, 1);
    assert.equal(unit3.date, '2026-11-03');
});
});

describe('Scholar scroll', () => {
test('tiers split at 80 and 50', () => {
    assert.equal(tierForPercent(80), 'high');
    assert.equal(tierForPercent(79.9), 'mid');
    assert.equal(tierForPercent(50), 'mid');
    assert.equal(tierForPercent(12), 'low');
    assert.equal(tierForPercent(null), 'none');
    assert.deepEqual(tierCounts([90, 60, 10, 20, null]), { high: 1, mid: 1, low: 2 });
});

test('percent labels drop a trailing .0', () => {
    assert.equal(formatPct(82), '82%');
    assert.equal(formatPct(82.44), '82.4%');
    assert.equal(formatPct(null), '--');
});

test('trend compares the latest result with the earlier average', () => {
    assert.equal(trendFor([70]), null);
    assert.equal(trendFor([50, 60, 90]).dir, 'up');
    assert.equal(trendFor([90, 80, 60]).dir, 'down');
    assert.equal(trendFor([70, 72, 71]).dir, 'steady');
});

test('ties share a rank', () => {
    assert.deepEqual(competitionRanks([90, 80, 80, 70]), [1, 2, 2, 4]);
});

test('sittings group by type, date and title', () => {
    const sessions = groupTrialSessions([
        { type: 'test', date: '01-09-2026', title: 'Unit 1' },
        { type: 'test', date: '01-09-2026', title: 'unit 1 ' },
        { type: 'dictation', date: '01-09-2026', title: null },
        { type: 'test', date: '02-09-2026', title: 'Unit 1' }
    ], () => 0);
    assert.equal(sessions.length, 3);
    assert.equal(sessions[0].scores.length, 2);
});

test('make-up sittings join the first sitting of the same paper', () => {
    const t = (d) => Date.parse(d);
    const timeOf = (s) => t(s.iso);
    const sessions = groupTrialSessions([
        { type: 'test', date: '20-10-2026', iso: '2026-10-20', title: 'Unit 7 Test!', studentId: 'a' },
        { type: 'test', date: '20-10-2026', iso: '2026-10-20', title: 'Unit 7 Test!', studentId: 'b' },
        { type: 'test', date: '20-10-2026', iso: '2026-10-20', title: 'Unit 7 Test!', studentId: 'c' },
        { type: 'test', date: '03-11-2026', iso: '2026-11-03', title: 'unit 7  test!', studentId: 'd' },
        { type: 'test', date: '05-11-2026', iso: '2026-11-05', title: 'Unit 7 Test!', studentId: 'e' },
        // The same class sitting a paper with a reused title is a new test.
        { type: 'test', date: '10-11-2026', iso: '2026-11-10', title: 'Unit 7 Test!', studentId: 'a' },
        { type: 'test', date: '10-11-2026', iso: '2026-11-10', title: 'Unit 7 Test!', studentId: 'f' },
        // Untitled dictations on different days stay apart.
        { type: 'dictation', date: '01-10-2026', iso: '2026-10-01', title: '', studentId: 'a' },
        { type: 'dictation', date: '02-10-2026', iso: '2026-10-02', title: '', studentId: 'b' }
    ], timeOf);
    const tests = sessions.filter((s) => s.type === 'test');
    assert.equal(tests.length, 2);
    assert.equal(tests[0].date, '20-10-2026');
    assert.equal(tests[0].scores.length, 5);
    assert.equal(tests[0].makeups, 2);
    assert.equal(tests[1].scores.length, 2);
    assert.equal(sessions.filter((s) => s.type === 'dictation').length, 2);

    // Too long after the first sitting: a different paper.
    const late = groupTrialSessions([
        { type: 'test', date: 'x', iso: '2026-01-10', title: 'Mid-year', studentId: 'a' },
        { type: 'test', date: 'y', iso: '2026-06-10', title: 'Mid-year', studentId: 'b' }
    ], timeOf);
    assert.equal(late.length, 2);
});

test('markup helpers escape and draw', () => {
    assert.equal(esc('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
    assert.match(ringGaugeSvg(66), /data-tier="mid"/);
    assert.equal(tierBarHtml({ high: 0, mid: 0, low: 0 }), '');
    assert.match(tierBarHtml({ high: 2, mid: 1, low: 0 }), /flex-grow:2/);
});
});

describe('Scholar study', () => {
const DAY = 86400000;
const now = new Date(2026, 11, 26).getTime();
const entry = (studentId, date, title, pct, type = 'test') => ({ score: { id: `${studentId}${date}`, studentId, type, title, date }, time: new Date(`${date}T00:00:00`).getTime(), pct });

test('every trial is one paper, oldest first, and a makeup joins the paper it belongs to', () => {
    const papers = buildPapers([entry('a', '2026-12-07', 'Unit 4', 90), entry('b', '2026-12-07', 'Unit 4', 70), entry('c', '2026-12-10', 'Unit 4', 50), entry('a', '2026-11-16', 'Unit 3', 80)]);
    assert.deepEqual(papers.map((p) => [p.title, p.marks.length, p.makeups]), [['Unit 3', 1, 0], ['Unit 4', 3, 1]]);
    assert.equal(papers[1].avg, 70);
});

test('a better class result hangs higher, and crowded papers make the line longer, not tighter', () => {
    assert.ok(dropFor(90) < dropFor(60));
    assert.equal(dropFor(10), 1);
    const many = Array.from({ length: 20 }, () => ({ avg: 70 }));
    const { width, points } = lineLayout(many, { width: 800, gap: 118 });
    assert.ok(width > 800);
    assert.ok(points[1].x - points[0].x >= 117);
});

test('the headline compares this month with the two before it, with no numbers for Pre-Junior', () => {
    const entries = [{ time: now - 5 * DAY, pct: 80 }, { time: now - 50 * DAY, pct: 70 }];
    const momentum = classMomentum(entries, now);
    assert.equal(momentum.dir, 'up');
    assert.match(classHeadline({ papers: 2, momentum }).text, /10 points/);
    assert.doesNotMatch(classHeadline({ papers: 2, momentum, gentle: true }).text, /\d/);
    assert.equal(classMomentum([entries[0]], now), null);
});

test('the notes are about different children, and a class doing fine gets no needless worry', () => {
    const row = (id, value, series) => ({ student: { id, name: id }, value, series: series.map((pct) => ({ pct })) });
    const notes = worthALook([row('ana', 92, [90, 92, 94]), row('leo', 70, [50, 70, 90]), row('kim', 35, [35, 35, 35])]);
    assert.deepEqual(notes.map((n) => [n.kind, n.students[0].id]), [['top', 'ana'], ['climb', 'leo'], ['hand', 'kim']]);
    assert.deepEqual(worthALook([row('ana', 92, [92]), row('leo', 80, [80])]).map((n) => n.kind), ['top']);
    assert.deepEqual(worthALook([]), []);
});

test('names and titles are escaped on the wall and in the roll', () => {
    const bad = '<img src=x onerror=1>';
    const papers = buildPapers([entry('a', '2026-12-07', bad, 90)]);
    const student = { id: 'a', name: bad };
    const html = wallHtml({
        headline: { icon: 'sun', title: 't', text: '' }, papers, selected: '', width: 800, metric: 'overall', bothKinds: true, range: '3m',
        glance: { avg: 90, avgLabel: 'x', graded: 1, total: 1 }, notes: worthALook([{ student, value: 90, series: [] }]), avatar: () => '', markOf: () => '90%', gentle: false, empty: ''
    }) + rollRowHtml({ student, value: 90, series: [{ pct: 90 }], rank: 1, tier: 'high' }, 0, { avatar: () => '', hero: () => '', word: '', gentle: false, tierOf: () => 'high', pending: (h) => h });
    assert.doesNotMatch(html, /<img src=x/);
    assert.match(html, /&lt;img/);
});
});

describe('Starfall judge', () => {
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
});

describe('Pending starfall', () => {
const cls = { timeStart: '10:00', timeEnd: '11:30', scheduleDays: ['2', '4'] };
const at = (h, m, day = 28) => new Date(2026, 9, day, h, m); // Wed 28 Oct 2026

test('in lesson during the window and the 15-minute grace, not before or after', () => {
    assert.deepEqual(lessonTimingFor(cls, { meetsToday: true, now: at(10, 0) }), { hasSchedule: true, inLesson: true });
    assert.equal(lessonTimingFor(cls, { meetsToday: true, now: at(11, 45) }).inLesson, true);
    assert.equal(lessonTimingFor(cls, { meetsToday: true, now: at(11, 46) }).inLesson, false);
    assert.equal(lessonTimingFor(cls, { meetsToday: true, now: at(9, 59) }).inLesson, false);
    assert.equal(lessonTimingFor(cls, { meetsToday: false, now: at(10, 30) }).inLesson, false);
});

test('marking at home defers; in lesson or with no timetable it shows at once', () => {
    assert.equal(shouldDeferStarfall(lessonTimingFor(cls, { meetsToday: false, now: at(21, 0) })), true);
    assert.equal(shouldDeferStarfall(lessonTimingFor(cls, { meetsToday: true, now: at(10, 20) })), false);
    assert.equal(shouldDeferStarfall(lessonTimingFor({ scheduleDays: ['2'] }, { meetsToday: true, now: at(10, 20) })), false);
    assert.equal(shouldDeferStarfall(lessonTimingFor({ timeStart: '10:00', timeEnd: '11:00' }, { meetsToday: false })), false);
});

test('next lesson: later today when still ahead, else the next day the class meets', () => {
    const meetsOn = (d) => [2, 4].includes(d.getDay());
    // Tuesday 27 Oct at 8:00 -> today 10:00
    assert.equal(findNextLessonStart(cls, meetsOn, at(8, 0, 27)).getTime(), at(10, 0, 27).getTime());
    // Tuesday 27 Oct at 20:00 -> Thursday 29 Oct 10:00
    assert.equal(findNextLessonStart(cls, meetsOn, at(20, 0, 27)).getTime(), at(10, 0, 29).getTime());
    assert.equal(findNextLessonStart({ timeStart: '' }, meetsOn, at(8, 0)), null);
    assert.equal(findNextLessonStart(cls, () => false, at(8, 0)), null);
});

test('lesson and marking days read naturally', () => {
    const now = at(21, 0); // Wednesday
    assert.equal(formatLessonWhen(at(9, 5, 28), now), 'today at 9:05');
    assert.equal(formatLessonWhen(at(10, 0, 29), now), 'tomorrow at 10:00');
    assert.equal(formatLessonWhen(at(10, 0, 31), now), 'on Saturday at 10:00');
    assert.equal(formatLessonWhen(new Date(2026, 10, 10, 10, 0), now), 'on Tue 10 Nov at 10:00');
    assert.equal(formatMarkedDay(at(20, 0, 27).getTime(), now), 'yesterday');
    assert.equal(formatMarkedDay(at(20, 0, 26).getTime(), now), 'Monday');
    assert.equal(formatMarkedDay(at(20, 0, 2).getTime(), now), '2 Oct');
});

test('a re-saved paper replaces its waiting star instead of queuing twice', () => {
    const first = mergePendingStarfalls([], [
        { studentId: 'a', name: 'Maria', bonusAmount: 1, trialType: 'test', trialDate: '2026-10-27', trialTitle: 'Unit 2' },
        { studentId: 'b', name: 'Nikos', bonusAmount: 0.5, trialType: 'test', kind: 'growth', jump: 18.4, trialDate: '2026-10-27' }
    ], { now: 1000, queuedBy: 't1' });
    assert.equal(first.length, 2);
    assert.equal(first[1].jump, 18);
    assert.equal(first[0].queuedBy, 't1');
    const again = mergePendingStarfalls(first, [{ studentId: 'a', name: 'Maria', bonusAmount: 1, trialType: 'test', trialDate: '2026-10-27' }], { now: 2000 });
    assert.equal(again.length, 2);
    assert.equal(again.find((e) => e.studentId === 'a').queuedAt, 2000);
    const other = mergePendingStarfalls(again, [{ studentId: 'a', bonusAmount: 0.5, trialType: 'dictation', trialDate: '2026-10-27' }], { now: 3000 });
    assert.equal(other.length, 3);
    assert.notEqual(starfallEntryKey(other[0]), starfallEntryKey(other[2]));
});

test('taking stars splits the list by id', () => {
    const list = mergePendingStarfalls([], [
        { studentId: 'a', trialDate: 'x' }, { studentId: 'b', trialDate: 'x' }
    ], { now: 1 });
    const { taken, kept } = takePendingStarfalls(list, [list[0].id, 'missing']);
    assert.deepEqual(taken.map((e) => e.studentId), ['a']);
    assert.deepEqual(kept.map((e) => e.studentId), ['b']);
});
});
