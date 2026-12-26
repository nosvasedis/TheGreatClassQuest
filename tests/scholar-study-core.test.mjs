import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPapers, classHeadline, classMomentum, dropFor, lineLayout, worthALook } from '../features/scholarStudyCore.mjs';
import { rollRowHtml, wallHtml } from '../features/scholarStudyView.mjs';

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
