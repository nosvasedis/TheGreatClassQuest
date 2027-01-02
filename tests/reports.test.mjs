import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCertificateModel, buildCertificatePrompt, certificateBand, cleanCitation, leadingVirtue, renderCertificateInner, scopeStars, suggestCitation, toMonthKey } from '../features/certificateCore.mjs';
import { GUILDS } from '../features/guilds.js';
import { HERO_CLASSES } from '../features/heroClasses.js';
import { HERO_SKILL_TREE } from '../features/heroSkillTree.js';
import { buildWeeklyHighlights, buildWeeklyReportModel, buildWeeklyReportPrompt, buildWeeklyReportText, dayIndexInWeek, formatStars, getReportWeek, namesInFamilyNote, parseReportDate, parseWeeklyReading, weeklyReadingKey } from '../features/weeklyReportCore.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Certificate', () => {
const now = new Date(2026, 8, 28); // 28 Sep 2026
const student = { id: 's1', name: 'Mira Solano', heroClass: 'Guardian', guildId: 'dragon_flame' };
const studentClass = { name: 'Dragon Riders', logo: '🐉', questLevel: 'Junior B' };
const log = (reason, stars, date) => ({ studentId: 's1', reason, stars, date });

function model(overrides = {}) {
    return buildCertificateModel({
        scope: 'monthly', now, student, studentClass, ageCategory: 'junior',
        scoreData: { monthlyStars: 9, totalStars: 118, heroLevel: 2, heroSkills: ['guardian_1a'], lastMonthlyResetDate: '2026-09-01' },
        awardLogs: [
            log('respect', 3, '03-09-2026'), log('respect', 3, '20-09-2026'), log('teamwork', 1, '15-09-2026'),
            ...Array.from({ length: 10 }, (_, i) => log('creativity', 3, `${String(i + 1).padStart(2, '0')}-08-2026`)),
        ],
        writtenScores: [
            { studentId: 's1', date: '10-09-2026', scoreNumeric: 18, maxScore: 20 },
            { studentId: 's1', date: '10-08-2026', scoreNumeric: 20, maxScore: 20, note: 'last month' },
        ],
        guild: GUILDS.dragon_flame, heroDef: HERO_CLASSES.Guardian, heroTree: HERO_SKILL_TREE.Guardian,
        teacherName: 'Ms. Vasquez', schoolName: 'Oakwood',
        ...overrides,
    });
}

test('toMonthKey reads every stored date shape', () => {
    assert.equal(toMonthKey('03-09-2026'), '2026-09');
    assert.equal(toMonthKey('3/9/2026'), '2026-09');
    assert.equal(toMonthKey('2026-09-03'), '2026-09');
    assert.equal(toMonthKey({ seconds: Date.UTC(2026, 8, 15) / 1000 }), '2026-09');
    assert.equal(toMonthKey('nonsense'), '');
});

test('monthly certificate only counts this month (not last month\'s virtue or trial)', () => {
    const m = model();
    assert.equal(m.virtue.key, 'respect');
    assert.equal(m.topTrial.label, '18/20');
    assert.deepEqual(m.trialNotes, []);
    assert.equal(m.stars, 9);
    assert.equal(m.periodLabel, 'September 2026');
});

test('legend\'s journey counts the whole year', () => {
    const m = model({ scope: 'alltime', prodigyWins: 2, schoolYearLabel: '2026–27' });
    assert.equal(m.virtue.key, 'creativity');
    assert.equal(m.topTrial.label, '20/20');
    assert.equal(m.stars, 118);
    assert.equal(m.periodLabel, 'School Year 2026–27');
    assert.ok(m.honours.some((h) => h.key === 'prodigy' && h.value === 'Crowned ×2'));
});

test('stale monthly score doc falls back to this month\'s logs', () => {
    const stars = scopeStars({ scope: 'monthly', now, scoreData: { monthlyStars: 40, lastMonthlyResetDate: '2026-08-01' },
        scopedLogs: [log('respect', 2, '02-09-2026'), log('focus', 1, '05-09-2026')] });
    assert.equal(stars, 3);
});

test('virtue is weighted by stars and ignores bookkeeping reasons', () => {
    const v = leadingVirtue({ scopedLogs: [log('focus', 1, ''), log('focus', 1, ''), log('respect', 3, ''), log('marked_present', 9, ''), log('respect', -5, '')] });
    assert.equal(v.key, 'respect');
});

test('early leagues get their own band instead of the teen certificate', () => {
    assert.equal(certificateBand('early'), 'early');
    assert.equal(certificateBand(undefined), 'senior');
    const m = model({ ageCategory: 'early' });
    assert.equal(m.title, 'Little Hero of the Month');
    assert.match(buildCertificatePrompt(m).system, /ages 5-7/);
});

test('hero path, skills, familiar, oath and treasures reach the page', () => {
    const m = model({
        scoreData: { monthlyStars: 9, totalStars: 118, heroLevel: 7, heroSkills: ['guardian_1a'], lastMonthlyResetDate: '2026-09-01',
            familiar: { typeId: 'emberfang', name: 'Cinder', state: 'alive', level: 2 },
            inventory: [{ name: 'Star-Ember', acquiredAt: '2026-09-12' }, { name: 'Old', acquiredAt: '2026-05-01' }] },
        familiarTypes: { emberfang: { name: 'Emberfang', levelNames: ['Hatchling', 'Flame Drake', 'Inferno Dragon'] } },
        oaths: [{ studentId: 's1', status: 'kept', text: 'Help a friend', keptAt: { seconds: Date.UTC(2026, 8, 12) / 1000 } },
            { studentId: 's1', status: 'kept', text: 'Last spring promise', keptAt: { seconds: Date.UTC(2026, 3, 1) / 1000 } }],
    });
    assert.equal(m.hero.level, 5, 'level is clamped to the class tree');
    assert.equal(m.hero.title, 'Eternal Guardian');
    assert.deepEqual(m.hero.skills.map((s) => s.name), ['Iron Resolve']);
    assert.equal(m.familiar.stage, 'Flame Drake');
    assert.deepEqual(m.oath, { count: 1, text: 'Help a friend' });
    assert.equal(m.treasures, 1);
    assert.ok(m.honours.length <= 6);
    const prompt = buildCertificatePrompt(m).user;
    assert.match(prompt, /Help a friend/);
    assert.doesNotMatch(prompt, /Last spring promise/, 'only this year’s kept promise is told');
});

test('markup escapes names and keeps the stable element ids', () => {
    const m = model({ student: { ...student, name: '<b>Mira</b>' } });
    const html = renderCertificateInner(m, { citation: 'Well done & brave' });
    assert.doesNotMatch(html, /<b>Mira/);
    assert.match(html, /Well done &amp; brave/);
    for (const id of ['cert-title', 'cert-student-name', 'cert-text', 'cert-avatar', 'cert-guild-emblem', 'cert-teacher-name', 'cert-date', 'cert-badges']) {
        assert.match(html, new RegExp(`id="${id}"`), id);
    }
});

test('cleanCitation strips markdown, quotes and runaway length', () => {
    assert.equal(cleanCitation('"**You** were _brave_!"'), 'You were brave!');
    const long = cleanCitation('A sentence here. '.repeat(40), 100);
    assert.ok(long.length <= 100 && long.endsWith('.'));
});

test('only a trial of 70% or more is printed or told to the Oracle', () => {
    const at = (scoreNumeric) => model({ writtenScores: [{ studentId: 's1', date: '10-09-2026', scoreNumeric, maxScore: 100, note: 'Spelling needs work' }] });
    const low = at(69);
    assert.equal(low.topTrial, null);
    assert.deepEqual(low.trialNotes, []);
    assert.ok(!low.honours.some((h) => h.key === 'trial'));
    assert.doesNotMatch(buildCertificatePrompt(low).user, /trial|Spelling/i);
    assert.equal(at(70).topTrial.label, '70/100');
    assert.match(buildCertificatePrompt(low).system, /never mention a weakness/);
});

test('an unmarkable trial is never the best one', () => {
    const m = model({ writtenScores: [{ studentId: 's1', date: '10-09-2026', unmarkable: true, normalizedPercent: null, scoreNumeric: null, maxScore: 20 }] });
    assert.equal(m.topTrial, null);
});

test('last month has its own stars, deeds and label', () => {
    const m = model({ month: new Date(2026, 7, 31), archivedStars: 27 });
    assert.equal(m.stars, 27);
    assert.equal(m.virtue.key, 'creativity');
    assert.equal(m.periodLabel, 'August 2026');
    assert.equal(m.dateLabel, '28 September 2026');
    assert.equal(m.topTrial.label, '20/20');
    assert.match(buildCertificatePrompt(m).user, /last month, now over/);
    // Nothing saved for that month: its award logs are counted, never this month's total.
    assert.equal(model({ month: new Date(2026, 7, 1) }).stars, 30);
    assert.equal(model({ month: new Date(2026, 6, 1), awardLogs: [] }).stars, 0);
});

test('no stars means no star honour, and the plain words stay true', () => {
    const m = model({ awardLogs: [], writtenScores: [], scoreData: { monthlyStars: 0, totalStars: 0, lastMonthlyResetDate: '2026-09-01' } });
    assert.ok(!m.honours.some((h) => h.key === 'stars'));
    assert.doesNotMatch(suggestCitation(m), /star|trial|promise/);
    assert.match(suggestCitation(model()), /In September you earned 9 stars and showed us wonderful respect/);
});

test('a Training Grounds star counts for the skill the game trains', () => {
    assert.equal(leadingVirtue({ scopedLogs: [log('torn_map', 2, ''), log('focus', 1, '')] }).key, 'teamwork');
});
});

describe('Weekly report', () => {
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
});

describe('Weekly report print css', () => {
// html2canvas 1.4 throws on CSS colour functions it cannot parse (color-mix, oklch, lab…), which
// aborts the Weekly Report PDF. Every rule using one must be overridden for the print copy.
const css = readFileSync(new URL('../styles/weekly_report.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const MODERN_COLOUR = /\b(color-mix|oklch|oklab|lab|lch)\(/;

function rules(source) {
    const out = [];
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(source))) out.push({ selector: m[1].trim(), body: m[2] });
    return out;
}

test('weekly report print copy overrides every modern colour function', () => {
    const all = rules(css);
    const printSelectors = all.filter((r) => r.selector.includes('.wr-page')).map((r) => r.selector);
    for (const rule of all) {
        if (!MODERN_COLOUR.test(rule.body) || rule.selector.includes('.wr-page')) continue;
        for (const declaration of rule.body.split(';')) {
            if (!MODERN_COLOUR.test(declaration)) continue;
            const property = declaration.split(':')[0].trim();
            const overridden = all.some((r) => r.selector.includes('.wr-page')
                && rule.selector.split(',').some((s) => r.selector.includes(s.trim()))
                && new RegExp(`(^|;|\\s)${property}\\s*:`).test(r.body)
                && !MODERN_COLOUR.test(r.body));
            assert.ok(overridden, `${rule.selector} { ${property} } needs a plain .wr-page override (print rules: ${printSelectors.join(' | ')})`);
        }
    }
});
});
