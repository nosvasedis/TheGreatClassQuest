import test from 'node:test';
import assert from 'node:assert/strict';
import {
    parseReportDate,
    getReportWeek,
    dayIndexInWeek,
    buildWeeklyReportModel,
    buildWeeklyHighlights,
    buildWeeklyReportPrompt,
    parseWeeklyReading,
    buildWeeklyReportText,
    formatStars,
    namesInFamilyNote,
    weeklyReadingKey,
} from '../features/weeklyReportCore.mjs';

test('parseReportDate reads every stored format as a local day', () => {
    const want = new Date(2026, 8, 30).getTime();
    assert.equal(parseReportDate('30-09-2026').getTime(), want);
    assert.equal(parseReportDate('30/09/2026').getTime(), want);
    assert.equal(parseReportDate('2026-09-30').getTime(), want);
    assert.equal(parseReportDate(new Date(2026, 8, 30, 15, 20)).getTime(), want);
    assert.equal(parseReportDate({ toDate: () => new Date(2026, 8, 30, 9) }).getTime(), want);
    assert.equal(parseReportDate('nonsense'), null);
    assert.equal(parseReportDate(''), null);
});

test('getReportWeek runs Monday to Sunday and steps back by whole weeks', () => {
    const wed = new Date(2026, 8, 30); // Wednesday
    const week = getReportWeek(wed, 0);
    assert.equal(week.key, '2026-09-28');
    assert.equal(week.end.getDate(), 4);
    assert.equal(week.elapsedDays, 3);
    assert.equal(week.name, 'This week');
    assert.match(week.label, /28 Sep – 4 Oct 2026/);
    const last = getReportWeek(wed, -1);
    assert.equal(last.key, '2026-09-21');
    assert.equal(last.elapsedDays, 7);
    assert.equal(last.label, '21–27 Sep 2026');
    const sunday = getReportWeek(new Date(2026, 9, 4), 0);
    assert.equal(sunday.key, '2026-09-28');
    assert.equal(dayIndexInWeek(week, '04-10-2026'), 6);
    assert.equal(dayIndexInWeek(week, '27-09-2026'), -1);
});

function fixture() {
    const week = getReportWeek(new Date(2026, 8, 27), 0); // 21–27 Sep
    const students = [
        { id: 'a', name: 'Anna Papadopoulou' },
        { id: 'b', name: 'Babis K' },
        { id: 'c', name: 'Chloe M' },
    ];
    const awardLogs = [
        { classId: 'k', studentId: 'a', date: '22-09-2026', reason: 'teamwork', stars: 2, note: 'Helped her group' },
        { classId: 'k', studentId: 'a', date: '24-09-2026', reason: 'focus', stars: 1 },
        { classId: 'k', studentId: 'b', date: '24-09-2026', reason: 'teamwork', stars: 1 },
        { classId: 'k', studentId: 'b', date: '24-09-2026', reason: 'teacher_boon', stars: 2 },
        { classId: 'k', studentId: 'a', date: '15-09-2026', reason: 'respect', stars: 1 }, // week before
        { classId: 'other', studentId: 'z', date: '22-09-2026', reason: 'focus', stars: 5 },
    ];
    const writtenScores = [
        { classId: 'k', studentId: 'a', date: '2026-09-24', type: 'test', title: 'Unit 1', normalizedPercent: 90 },
        { classId: 'k', studentId: 'b', date: '2026-09-24', type: 'test', title: 'Unit 1', normalizedPercent: 70 },
    ];
    const attendance = [{ classId: 'k', studentId: 'c', date: '22-09-2026' }];
    const adventureLogs = [{ classId: 'k', date: '24-09-2026', hero: 'Babis K' }];
    return { week, students, awardLogs, writtenScores, attendance, adventureLogs, classData: { id: 'k', name: 'Owls', logo: '🦉', questLevel: 'B' } };
}

test('buildWeeklyReportModel counts only this class and this week', () => {
    const m = buildWeeklyReportModel(fixture());
    assert.equal(m.totalStars, 6);
    assert.equal(m.prevStars, 1);
    assert.equal(m.starChange, 500);
    assert.equal(m.lessonCount, 2); // Tue + Thu
    assert.deepEqual(m.days.map((d) => d.stars), [0, 2, 0, 4, 0, 0, 0]);
    assert.equal(m.virtues.find((v) => v.id === 'teamwork').stars, 3);
    assert.equal(m.otherStars, 2);
    assert.equal(m.leadVirtue.id, 'teamwork');
    assert.deepEqual(m.shining.map((h) => h.id), ['a', 'b']);
    assert.equal(m.shining[0].topVirtue, 'teamwork');
    // Chloe was absent Tuesday but present Thursday, and has no stars
    assert.deepEqual(m.unseen.map((h) => h.id), ['c']);
    assert.equal(m.noticed, 2);
    assert.equal(m.absences, 1);
    assert.equal(m.attendanceRate, 83);
    assert.equal(m.trials.length, 1);
    assert.equal(m.trials[0].average, 80);
    assert.equal(m.trialAverage, 80);
    assert.deepEqual(m.crowns, [{ day: 'Thu', name: 'Babis K' }]);
    assert.deepEqual(m.notes, ['Helped her group']);
    assert.equal(m.isEmpty, false);
});

test('young learners get no star counts on heroes and no averages', () => {
    const m = buildWeeklyReportModel({ ...fixture(), youngLearners: true });
    assert.equal(m.shining[0].stars, null);
    assert.equal(m.trials[0].average, null);
    assert.equal(m.trialAverage, null);
});

test('an empty week is flagged and has no highlights', () => {
    const f = fixture();
    const m = buildWeeklyReportModel({ ...f, week: getReportWeek(new Date(2026, 6, 1), 0) });
    assert.equal(m.isEmpty, true);
    assert.equal(m.unseen.length, 0);
    assert.deepEqual(buildWeeklyHighlights(m), []);
});

test('highlights call out growth, the lead virtue and unseen heroes', () => {
    const texts = buildWeeklyHighlights(buildWeeklyReportModel(fixture())).map((h) => h.text).join(' | ');
    assert.match(texts, /up 500%/);
    assert.match(texts, /Teamwork led the way/);
    assert.match(texts, /Chloe has had no star for two weeks/);
});

test('prompt carries first names only and asks for JSON', () => {
    const { system, user } = buildWeeklyReportPrompt(buildWeeklyReportModel(fixture()));
    assert.match(system, /JSON/);
    assert.match(user, /"shining":\["Anna","Babis"\]/);
    assert.doesNotMatch(user, /Papadopoulou/);
});

test('parseWeeklyReading accepts JSON, fenced JSON with preamble, and plain text', () => {
    const json = '{"headline":"A team week","story":"One.\\n\\nTwo.","wins":["a","b","c","d"],"watch":["x"],"miniQuest":{"name":"Echo","goal":"g","howToWin":"h","reward":"r"},"familyNote":"Hi"}';
    const r = parseWeeklyReading(json);
    assert.equal(r.headline, 'A team week');
    assert.equal(r.story, 'One.\n\nTwo.');
    assert.equal(r.wins.length, 3);
    assert.equal(r.miniQuest.name, 'Echo');
    const fenced = parseWeeklyReading('Sure! ```json\n' + json + '\n```');
    assert.equal(fenced.familyNote, 'Hi');
    const plain = parseWeeklyReading('## Weekly Summary\nThe class did **well**.');
    assert.equal(plain.story, 'Weekly Summary\nThe class did well.');
    assert.equal(parseWeeklyReading(''), null);
});

test('plain-text export includes the numbers and the reading', () => {
    const m = buildWeeklyReportModel(fixture());
    const text = buildWeeklyReportText(m, parseWeeklyReading('{"headline":"H","story":"S","miniQuest":{"name":"Q","goal":"G"}}'));
    assert.match(text, /Owls: Weekly Report/);
    assert.match(text, /Stars: 6 \(week before: 1\)/);
    assert.match(text, /Mini-Quest: Q/);
    assert.equal(formatStars(2.25), '2.25');
});

test('an untitled dictation is named and framed as written vocabulary work', () => {
    const f = fixture();
    f.writtenScores.push({ classId: 'k', studentId: 'a', date: '25-09-2026', type: 'dictation', title: null, normalizedPercent: 88 });
    const m = buildWeeklyReportModel(f);
    const dictation = m.trials.find((t) => t.type === 'dictation');
    assert.equal(dictation.title, 'Dictation');
    assert.equal(dictation.typeLabel, 'Dictation');
    assert.match(buildWeeklyReportText(m), /Dictation: class average 88%/);
    const { system, user } = buildWeeklyReportPrompt(m);
    assert.match(system, /dictation is a written vocabulary check/i);
    assert.match(system, /never a listening, speaking or oral task/i);
    assert.match(user, /"type":"dictation"/);
});

test('a week still running is compared with the same days of the week before', () => {
    const f = fixture();
    const week = getReportWeek(new Date(2026, 8, 22), 0); // Tuesday
    f.awardLogs.push({ classId: 'k', studentId: 'b', date: '18-09-2026', reason: 'focus', stars: 9 }); // last Friday
    const m = buildWeeklyReportModel({ ...f, week });
    assert.equal(m.prevStars, 1);
    assert.equal(m.prevSameDays, true);
    assert.equal(buildWeeklyReportModel(f).prevStars, 10, 'a finished week is compared with the whole one');
});

test('no comparison when the week before is older than the loaded history', () => {
    const m = buildWeeklyReportModel({ ...fixture(), historyStart: new Date(2026, 8, 16) });
    assert.equal(m.prevKnown, false);
    assert.equal(m.starChange, null);
    const said = buildWeeklyHighlights(m).map((h) => h.text).join(' ');
    assert.doesNotMatch(said, /week before|last week|fresh start|two weeks/);
    assert.doesNotMatch(buildWeeklyReportText(m), /week before/);
});

test('an unreadable mark counts as sat, never as 0%', () => {
    const f = fixture();
    f.writtenScores.push({ classId: 'k', studentId: 'c', date: '2026-09-24', type: 'test', title: 'Unit 1', unmarkable: true, normalizedPercent: null });
    const m = buildWeeklyReportModel(f);
    assert.equal(m.trials[0].count, 3);
    assert.equal(m.trials[0].average, 80);
    assert.equal(m.trialAverage, 80);
});

test('Training Grounds stars count for their skill; a bonus alone is not a lesson', () => {
    const f = fixture();
    f.awardLogs = [
        { classId: 'k', studentId: 'a', date: '22-09-2026', reason: 'torn_map', stars: 1 },
        { classId: 'k', studentId: 'a', date: '26-09-2026', reason: 'ember_oath', stars: 1 }, // Saturday
    ];
    const m = buildWeeklyReportModel(f);
    assert.equal(m.virtues.find((v) => v.id === 'teamwork').stars, 1);
    assert.equal(m.days[5].lesson, false);
});

test('a timetabled lesson with nothing logged is pointed out', () => {
    const m = buildWeeklyReportModel({ ...fixture(), week: getReportWeek(new Date(2026, 8, 30), -1), meetsOn: (d) => [1, 2, 4, 5].includes(d.getDay()) });
    assert.ok(buildWeeklyHighlights(m).some((h) => h.text === 'Nothing is logged for Mon 21 and Fri 25.'));
});

test('one absence per hero per day, and none from another class', () => {
    const f = fixture();
    f.attendance.push({ ...f.attendance[0] }, { classId: 'other', studentId: 'c', date: '24-09-2026' });
    assert.equal(buildWeeklyReportModel(f).absences, 1);
});

test('a reading belongs to the records it was written from', () => {
    const f = fixture();
    const before = weeklyReadingKey(buildWeeklyReportModel(f));
    f.awardLogs.push({ classId: 'k', studentId: 'c', date: '24-09-2026', reason: 'focus', stars: 1 });
    assert.notEqual(weeklyReadingKey(buildWeeklyReportModel(f)), before);
});

test('a family note that names a child is caught, in Greek too', () => {
    const students = [{ name: 'Anna K' }, { name: 'Ίρις Μ' }];
    assert.deepEqual(namesInFamilyNote("Anna's team and ίρις did well.", students), ['Anna', 'Ίρις']);
    assert.deepEqual(namesInFamilyNote('Annabel is a nice word.', students), []);
});

test('identical weekly totals do not reuse another hero, note, virtue, day, audience or account', () => {
    const base = buildWeeklyReportModel(fixture());
    for (const change of [m => { m.shining[0].firstName = 'Other'; }, m => { m.notes = ['Other']; },
        m => { m.virtues[0].stars++; }, m => { m.days[0].stars++; }]) {
        const m = structuredClone(base); change(m);
        assert.notEqual(weeklyReadingKey(m), weeklyReadingKey(base));
    }
    assert.equal(weeklyReadingKey(structuredClone(base)), weeklyReadingKey(base));
    assert.notEqual(weeklyReadingKey(base, { owner: 'A' }), weeklyReadingKey(base, { owner: 'B' }));
    assert.notEqual(weeklyReadingKey(base, { audience: 'teens' }), weeklyReadingKey(base));
});

test('accent-insensitive whole names are flagged in family copies and teacher PDFs, not safe text', async () => {
    const students = [{ name: '\u039c\u03b1\u03c1\u03af\u03b1 X' }];
    const note = '\u039c\u0391\u03a1\u0399\u0391 did well.';
    assert.deepEqual(namesInFamilyNote(note, students), [students[0].name.split(' ')[0]]);
    assert.deepEqual(namesInFamilyNote(note.replace(' ', 'na '), students), []);
    const model = buildWeeklyReportModel(fixture()), reading = { story:'Good week.', wins:[], watch:[], familyNote:note };
    assert.match(buildWeeklyReportText(model, reading, students), /Take the name out/);
    const { renderReportPrintBlocks } = await import('../ui/modals/weeklyReportView.mjs');
    assert.match(renderReportPrintBlocks(model, reading, students).join(''), /Take the name out/);
    assert.doesNotMatch(renderReportPrintBlocks(model, { ...reading, familyNote:'Great teamwork.' }, students).join(''), /Take the name out/);
});
