import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { answerLanguageLine, setAdviceLanguage } from '../features/adviceLanguage.mjs';
import { FACETS, facetText } from '../features/chronicleFacets.mjs';
import { PATTERNS } from '../features/chroniclePatterns.mjs';
import { GUIDANCE_PARTS, guidanceFor } from '../features/chroniclePedagogy.mjs';
import { buildChronicleReading, DAY_MS, oracleBrief, readingFingerprint, readOracleNote } from '../features/chronicleReadingCore.mjs';
import { safeguardText } from '../features/chronicleSafeguard.mjs';
import { ALMANAC_COUNSELS, almanacBrief, almanacQuestionTask, buildGreenhouse, classHeadline, classRoleBrief, classRoleOf, DAY_MS as DAY_MS2, gini, needYouFirst, profileFor, PROFILES, toDay } from '../features/classGreenhouseCore.mjs';
import { NOTE_THEMES, readClassNotes, readNote, themeAction } from '../features/classGreenhouseNotes.mjs';
import { getTechnique, PLAYBOOK_AREAS, TECHNIQUES } from '../features/classGreenhousePlaybook.mjs';
import { AREAS_EL, TECHNIQUES_EL } from '../features/classGreenhousePlaybookGreek.mjs';
import { getCounsel, ORACLE_COUNSELS, questionTask } from '../features/heroOracleCounsels.mjs';
import { stageLine, stageOf } from '../features/learnerStages.mjs';
import { GREEK_ACTIONS } from '../features/noteActionsGreek.mjs';
import { needsAiReading } from '../features/noteAiReadingCore.mjs';
import { NOTE_DOMAINS } from '../features/noteLexicon.mjs';
import { hashText, tidyText } from '../features/noteTextCore.mjs';
import { growIcon, hasGrowIcon } from '../ui/growIcons.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Chronicle pedagogy', () => {
const GREEK = /[Α-Ωα-ωΆ-ώ]/;
const NOW = new Date(2026, 9, 8, 12);
const ago = (days) => NOW.getTime() - days * DAY_MS;
const say = (text, extra = {}) => readNote({ id: 'x', text, ...extra });
const facetsOf = (text) => say(text).facets.map((f) => f.id);
const childReading = (texts, extra = {}) => buildChronicleReading({
    notes: texts.map((noteText, i) => ({ id: `n${i}`, category: 'General', noteText, createdAt: new Date(ago(20 - i * 4)) })),
    firstName: 'Anna', now: NOW.getTime(), ...extra
});

afterEach(() => setAdviceLanguage('en'));

test('every worry and skill is guided in both languages, with every part written', () => {
    for (const theme of NOTE_THEMES.filter((t) => t.kind !== 'strength' && t.kind !== 'context')) {
        const en = guidanceFor(theme.id, 'en');
        const el = guidanceFor(theme.id, 'el');
        assert.ok(en && el, `${theme.id} has guidance`);
        for (const part of GUIDANCE_PARTS) assert.equal(!!en[part.id], !!el[part.id], `${theme.id}.${part.id} is in both languages`);
        for (const text of Object.values(el).filter((v) => typeof v === 'string' && v.length > 20)) assert.match(text, GREEK, theme.id);
    }
});

test('themes, facets, patterns, actions, ideas and lights all have their Greek', () => {
    for (const item of [...NOTE_THEMES, ...NOTE_DOMAINS, ...FACETS]) assert.ok(item.labelEl, `${item.id} has a Greek label`);
    for (const theme of NOTE_THEMES.filter((t) => t.action)) assert.match(GREEK_ACTIONS[theme.id] || '', GREEK, theme.id);
    for (const f of FACETS) {
        assert.ok(NOTE_THEMES.some((t) => t.id === f.theme), `${f.id} belongs to a real theme`);
        assert.ok(f.why.length === 2 && f.move.length === 2 && GREEK.test(f.why[1]) && GREEK.test(f.move[1]), f.id);
    }
    for (const t of TECHNIQUES) assert.ok(TECHNIQUES_EL[t.id], `idea ${t.id}`);
    for (const a of PLAYBOOK_AREAS) assert.ok(AREAS_EL[a.id], `area ${a.id}`);
    assert.ok(PATTERNS.length >= 5);
    setAdviceLanguage('el');
    for (const [id, p] of Object.entries(PROFILES)) assert.ok(GREEK.test(p.label) && GREEK.test(p.meaning), id);
    assert.match(themeAction('spelling', 'Anna'), GREEK);
});

test('the exact slip is heard in English and in Greek', () => {
    assert.ok(facetsOf('He writes "he go" and "she play" every time.').includes('third-s'));
    assert.ok(facetsOf('Ξεχνάει το -s στο γ ενικό όταν γράφει.').includes('third-s'));
    assert.ok(facetsOf('Διαβάζει σωστά αλλά δεν καταλαβαίνει τι διάβασε.').includes('reads-no-meaning'));
    assert.ok(facetsOf('Spelling is hard for him: writes words the way they sound.').includes('by-sound'));
    assert.deepEqual(facetsOf('A lovely day, we sang two songs.'), []);
    setAdviceLanguage('el');
    assert.match(facetText('third-s').why, GREEK);
});

test('what is normal for the age is told for every Quest League', () => {
    for (const league of ['Pre-Junior', 'Junior A', 'Junior B', 'A', 'B', 'C', 'D']) {
        const s = stageOf(league);
        assert.ok(s?.can && s?.notYet, league);
    }
    assert.ok(stageLine('Junior A', 'grammar', ['third-s']), 'the third person -s still grows in Junior A');
    setAdviceLanguage('el');
    assert.match(stageOf('Junior A').can, GREEK);
});

test('a child who may not be safe gets the calm card, and everyday words do not', () => {
    for (const text of ['She told me she is afraid to go home.', 'Η μαμά της τη χτυπάει.', 'He said he wants to die.']) assert.equal(say(text).unsafe, true, text);
    for (const text of ['Μίλησα με τον πατέρα του γιατί χτυπάει τα άλλα παιδιά.', 'He is afraid of tests.', 'She hit the ball very well at break.', 'He was dying to tell us about his dog.']) assert.equal(say(text).unsafe, false, text);
    const steps = safeguardText().steps.join(' ');
    assert.match(steps, /1056/);
    setAdviceLanguage('el');
    assert.match(safeguardText().title, GREEK);
});

test('the words of an unsafe note reach no AI brief, no parent page and no class page', () => {
    const secret = 'She told me she is afraid to go home.';
    const r = childReading(['Spelling is weak in dictation.', secret]);
    assert.equal(r.unsafe.length, 1);
    for (const audience of ['teacher', 'parent', 'question']) assert.doesNotMatch(oracleBrief(r, { audience }), /afraid to go home/, audience);
    assert.equal(needsAiReading({ id: 'x', teacherId: 't1', noteText: secret, studentId: 's' }, { uid: 't1' }), false);

    const students = ['Anna Papa', 'Bob Dyl', 'Chris Kon'].map((name, i) => ({ id: `s${i}`, name }));
    const g = buildGreenhouse({ students, awards: [], absences: [], trials: [], now: NOW, notes: [{ id: 'n', studentId: 's0', category: 'General', createdAtMs: ago(1), text: secret }] });
    assert.ok(needYouFirst(g.students).some((s) => s.id === 's0'), 'the child still comes first, for the teacher');
    assert.equal(g.plan.focus[0].id, 's0');
    assert.doesNotMatch(JSON.stringify([g.students, g.plan, g.classReading]), /afraid to go home/);
    assert.deepEqual(g.students[0].techniques, [], 'no lesson idea is offered for it');
    assert.doesNotMatch(almanacBrief(g), /afraid|unsafe|more than a lesson/i);
});

test('ordinary sports and books never cancel a separate serious disclosure', () => {
    for (const text of [
        'She told me she wants to die after football.', 'He told me he wants to die because of the game.',
        'She is afraid to go home after basketball practice.', 'My dad hits him after the game.',
        'Μου είπε ότι θέλει να πεθάνει μετά το παιχνίδι.', 'Φοβάται να γυρίσει σπίτι μετά το μπάσκετ.',
        'He deliberately cuts himself after the game.', 'She hurts herself on purpose after basketball.',
        'The character wants to die in the film. She told me she wants to die too.'
    ]) assert.equal(say(text).unsafe, true, text);
    for (const text of ['He hurts himself playing football.', 'My dad beats him at chess.',
        'The character in the book wants to die.', 'Ο ήρωας του βιβλίου θέλει να πεθάνει.',
        'Έπεσε στο ποδόσφαιρο και έχει μελανιές.', 'She is always hungry for a game.'])
        assert.equal(say(text).unsafe, false, text);
});

test('a disclosure with a teacher action and its derivatives cannot escape to any Oracle audience', () => {
    const privateText = 'I spoke to her parents because she told me she wants to die after football.';
    const r = childReading([privateText, 'I gave her extra practice with spelling.']);
    assert.equal(r.notes[0].unsafe, true);
    assert.deepEqual(r.notes[0].tried, []);
    assert.deepEqual(r.tried.map((x) => x.ref), ['N2']);
    // Also defend against readings assembled before the extraction fix and ancillary free-text inputs.
    r.tried.unshift({ ref: 'N1', text: privateText, outcome: 'unclear' });
    r.numbers = { stars: { recentNotes: [privateText] } };
    const oaths = [{ status: 'kept', text: 'Read once.', reflection: { helped: privateText } }];
    for (const audience of ['teacher', 'parent', 'question']) {
        const brief = oracleBrief(r, { audience, oaths });
        assert.doesNotMatch(brief, /wants to die|spoke to her parents|\bN1\b|football/i, audience);
        assert.match(brief, /\[N2\].*extra practice/, audience);
    }
});

test('the teacher can say an unsafe reading was wrong', () => {
    const text = 'She told me she is afraid to go home.';
    const fixed = say(text, { readingFix: { add: [], remove: ['home'], h: hashText(tidyText(text).trim()) } });
    assert.equal(fixed.unsafe, false);
});

test('several notes together suggest one thing to test, never a diagnosis', () => {
    const r = childReading(['Διαβάζει σωστά αλλά στα τεστ παγώνει.', 'Answers everything in class. Freezes in tests again.'], { league: 'A' });
    assert.ok(r.patterns.length >= 1);
    for (const p of r.patterns) assert.ok(p.title && p.text && p.test);
    const written = JSON.stringify([FACETS, PATTERNS.map(String), NOTE_THEMES.map((t) => [guidanceFor(t.id, 'en'), guidanceFor(t.id, 'el')])]);
    assert.doesNotMatch(written, /\b(has|have|shows?|suffers? from) (dyslexia|adhd|autism)\b|(έχει|πάσχει από) (δυσλεξία|δεπυ|αυτισμό)/i);
});

test('the headline and the first rope tell the same number', () => {
    const students = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, name: `Kid${i} Test` }));
    const awards = [];
    for (let w = 0; w < 6; w += 1) for (const d of [1, 4]) awards.push({ studentId: 's8', date: new Date(ago(d + w * 7)).toISOString().slice(0, 10), stars: 2, reason: 'focus' });
    const notes = students.slice(0, 8).map((s, i) => ({ id: `n${i}`, studentId: s.id, category: 'Behavior', createdAtMs: ago(2), text: 'Very loud, always argues and hits classmates!!' }));
    const g = buildGreenhouse({ students, awards, absences: [], trials: [], notes, now: NOW });
    assert.equal(needYouFirst(g.students).length, 6);
    assert.match(classHeadline(g), /6 children need you first/);
    setAdviceLanguage('el');
    const el = buildGreenhouse({ students, awards, absences: [], trials: [], notes, now: NOW });
    assert.match(classHeadline(el), /6 παιδιά σε χρειάζονται πρώτα/);
    assert.match(answerLanguageLine(), /./);
});
});

describe('Chronicle reading', () => {
const NOW = Date.UTC(2026, 9, 8, 12);
const ago = (days) => new Date(NOW - days * DAY_MS);
const classmates = [{ id: 'm', name: 'Maria Kosta' }, { id: 'k', name: 'Nikos Pap' }];

function eleni() {
    return [
        { id: 'a', category: 'Academic', createdAt: ago(40), noteText: 'Very shy, doesn’t speak in English unless I ask her directly. Spelling in dictation was weak.' },
        { id: 'b', category: 'Social', createdAt: ago(30), noteText: 'I moved her seat next to Maria for pair work. I tried giving her sentence frames.' },
        { id: 'c', category: 'Academic', createdAt: ago(20), noteText: 'Answered in full sentences during the role play! More confident with Maria. She loves football.' },
        { id: 'd', category: 'General', createdAt: ago(5), noteText: 'Forgot her workbook again and the homework was not done. Argued with Nikos.' },
        { id: 'e', category: 'General', createdAt: ago(2), noteText: 'Δεν έκανε πάλι τις ασκήσεις. Μίλησα με τη μαμά της. Μιλάει ελληνικά στο μάθημα.' },
        { id: 'ember_x', category: 'Goals', source: 'ember_oath', createdAt: ago(1), noteText: 'Kept a promise: I will ask one question in English every lesson.' }
    ];
}

test('notes are numbered oldest first and keep the teacher’s words', () => {
    const r = buildChronicleReading({ notes: eleni().reverse(), firstName: 'Eleni', classmates, now: NOW });
    assert.deepEqual(r.notes.map((n) => n.id), ['a', 'b', 'c', 'd', 'e', 'ember_x']);
    assert.equal(r.notes[0].ref, 'N1');
    assert.equal(r.notes[5].source, 'oath');
    assert.equal(r.keptOaths.length, 1);
});

test('a theme that was a worry and then praised reads as getting better', () => {
    const r = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', classmates, now: NOW });
    const shy = r.themes.find((t) => t.id === 'shy');
    assert.ok(shy, 'shy theme found');
    assert.equal(shy.trend, 'easing');
    assert.ok(r.brightSpots.some((t) => t.id === 'shy'));
});

test('homework worries are read in English and in Greek, and stay open', () => {
    const r = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', classmates, now: NOW });
    const homework = r.themes.find((t) => t.id === 'homework');
    assert.equal(homework.count, 2);
    assert.equal(homework.trend, 'persistent');
    assert.ok(r.openThreads.some((t) => t.id === 'homework'));
    assert.ok(r.openThreads.some((t) => t.id === 'greek'), 'speaking Greek in the lesson is read');
});

test('a happy note does not turn a skill into a worry', () => {
    const note = readOracleNote({ noteText: 'Answered in full sentences during the role play! More confident with Maria.', category: 'Academic' });
    assert.ok(!note.themes.some((t) => t.tone === 'worry'));
    assert.equal(note.tone, 'good');
});

test('moves the teacher tried are judged by the notes that follow', () => {
    const r = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', classmates, now: NOW });
    const seat = r.tried.find((t) => /moved her seat/.test(t.text));
    assert.ok(seat);
    assert.equal(seat.outcome, 'helping');
    assert.ok(seat.aimedAt.includes('shy'));
    const mum = r.tried.find((t) => /μαμά/.test(t.text));
    assert.equal(mum.outcome, 'no-word-yet');
});

test('classmates and passions come from the notes', () => {
    const r = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', classmates, now: NOW });
    assert.equal(r.people.find((p) => p.id === 'm')?.warm > 0, true);
    assert.equal(r.people.find((p) => p.id === 'k')?.friction, 1);
    assert.ok(r.passions.some((p) => p.id === 'football'));
});

test('gaps name the parts of an English learner the notes never touch', () => {
    const r = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', classmates, now: NOW });
    const ids = r.gaps.map((g) => g.id);
    assert.ok(ids.includes('listening'));
    assert.ok(ids.includes('reading'));
    assert.ok(!ids.includes('speaking'));
    assert.match(r.gaps[0].ask, /Eleni/);
});

test('notes are checked against papers and stars', () => {
    const numbers = {
        trials: { count: 6, avg: 78, classAvg: 72, testAvg: 80, classTestAvg: 74, dictAvg: 85, classDictAvg: 70, momentum: { dir: 'down', delta: -6 } },
        stars: { total: 12, recent30: 3, byVirtue: { teamwork: 4, creativity: 0, respect: 5, focus: 3 } },
        absences30: 0,
        missedPapers: 0
    };
    const r = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', classmates, numbers, now: NOW });
    assert.ok(r.cross.some((c) => c.kind === 'disagree' && c.themeId === 'spelling'), 'dictations above the class disagree with a spelling worry');
    assert.ok(r.cross.some((c) => /Creativity/.test(c.text)));
});

test('an empty chronicle still gives a headline and every gap', () => {
    const r = buildChronicleReading({ notes: [], firstName: 'Nikos', now: NOW });
    assert.match(r.headline, /No notes for Nikos/);
    assert.equal(r.gaps.length, 6);
    assert.equal(r.openThreads.length, 0);
});

test('only-worries notes are flagged', () => {
    const notes = ['Forgot his book again.', 'Very chatty, talks all the time during the lesson.', 'Homework not done again.']
        .map((t, i) => ({ id: `w${i}`, noteText: t, category: 'Behavior', createdAt: ago(10 - i) }));
    const r = buildChronicleReading({ notes, firstName: 'Fotis', now: NOW });
    assert.equal(r.balance, 'only-worries');
});

test('the brief cites notes by number and keeps private background out of parent summaries', () => {
    const notes = [...eleni(), { id: 'f', category: 'General', createdAt: ago(1), noteText: 'Her parents are going through a divorce, she cried in class.' }];
    const r = buildChronicleReading({ notes, firstName: 'Eleni', classmates, now: NOW });
    const teacher = oracleBrief(r, { league: 'B', ageGroup: '10-11' });
    assert.match(teacher, /\[N1\] .*Very shy/);
    assert.match(teacher, /divorce/);
    assert.match(teacher, /ALREADY TRIED/);
    const parent = oracleBrief(r, { audience: 'parent' });
    assert.doesNotMatch(parent, /divorce|cried/);
    assert.doesNotMatch(parent, /ALREADY TRIED|CLASSMATES WRITTEN/);
});

test('the fingerprint changes when a note is edited, not when it is re-read', () => {
    const a = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', now: NOW });
    const b = buildChronicleReading({ notes: eleni(), firstName: 'Eleni', now: NOW + DAY_MS });
    assert.equal(readingFingerprint(a), readingFingerprint(b));
    const edited = eleni();
    edited[0].noteText += ' She mixes up b and d.';
    assert.notEqual(readingFingerprint(a), readingFingerprint(buildChronicleReading({ notes: edited, firstName: 'Eleni', now: NOW })));
});

test('counsels keep the ids the buttons use and ask for citations', () => {
    assert.deepEqual(ORACLE_COUNSELS.map((c) => c.id).sort(), ['analysis', 'goal', 'parent', 'teacher']);
    assert.match(getCounsel('teacher').task('Eleni'), /\[Nx\]/);
    assert.equal(getCounsel('parent').audience, 'parent');
    assert.match(questionTask('Eleni', '  why   so quiet? '), /"why so quiet\?"/);
});
});

describe('Class greenhouse', () => {
const NOW = new Date(2026, 9, 8, 12, 0, 0); // Thu 8 Oct 2026
const iso = (daysAgo) => new Date(Date.UTC(2026, 9, 8) - daysAgo * DAY_MS2).toISOString().slice(0, 10);
const ddmm = (daysAgo) => { const [y, m, d] = iso(daysAgo).split('-'); return `${d}-${m}-${y}`; };

// Two lessons a week for six weeks
const LESSONS = [];
for (let w = 0; w < 6; w += 1) { LESSONS.push(1 + w * 7, 4 + w * 7); }

function makeClass() {
    const students = ['Anna Papa', 'Bob Dyl', 'Chris Kon', 'Dora Lia', 'Eleni Mar', 'Fotis Gal', 'Giorgos Ath', 'Hara Zo'].map((name, i) => ({ id: `s${i}`, name }));
    const awards = [];
    const absences = [];
    const trials = [];
    LESSONS.forEach((ago) => {
        // Anna: lots of stars all season; Bob: stars stopped two weeks ago; Chris: never a star
        awards.push({ studentId: 's0', date: ddmm(ago), stars: 3, reason: 'focus' });
        if (ago > 14) awards.push({ studentId: 's1', date: ddmm(ago), stars: 2, reason: 'teamwork' });
        ['s3', 's4', 's5', 's6', 's7'].forEach((id, k) => { if ((ago + k) % 2 === 0) awards.push({ studentId: id, date: ddmm(ago), stars: 1, reason: k % 2 ? 'respect' : 'focus' }); });
    });
    // Dora absent the last three lessons
    [1, 4, 8].forEach((ago) => absences.push({ studentId: 's3', date: ddmm(ago) }));
    // Papers: four tests; Eleni slides, Anna strong, Chris low
    const marks = { s0: [92, 95, 90, 96], s1: [70, 72, 68, 71], s2: [40, 45, 38, 42], s4: [85, 80, 60, 55], s5: [75, 74, 76, 75], s6: [65, 70, 66, 68], s7: [80, 82, 79, 81], s3: [60, 62, 64, null] };
    [36, 25, 15, 4].forEach((ago, i) => Object.entries(marks).forEach(([id, xs]) => {
        if (xs[i] != null) trials.push({ studentId: id, date: iso(ago), pct: xs[i], type: 'test', title: `Unit ${i + 1}` });
    }));
    const notes = [
        { id: 'n1', studentId: 's5', category: 'Behavior', createdAtMs: NOW.getTime() - 3 * DAY_MS2, text: 'Fotis was chatty again and kept interrupting Giorgos.' },
        { id: 'n2', studentId: 's5', category: 'Behavior', createdAtMs: NOW.getTime() - 10 * DAY_MS2, text: 'Μιλάει συνέχεια στο μάθημα.' },
        { id: 'n3', studentId: 's0', category: 'Academic', createdAtMs: NOW.getTime() - 5 * DAY_MS2, text: 'Excellent writing, very confident. Always helps others.' }
    ];
    return { students, awards, absences, trials, notes };
}

test('toDay reads every date shape the app stores', () => {
    assert.equal(toDay('08-10-2026'), toDay('2026-10-08'));
    assert.equal(toDay('8/10/2026'), toDay(new Date(2026, 9, 8)));
    assert.equal(toDay(''), null);
    assert.equal(toDay('nonsense'), null);
});

test('gini is 0 when shared and high when one child has everything', () => {
    assert.equal(gini([5, 5, 5, 5]), 0);
    assert.ok(gini([0, 0, 0, 20]) > 0.7);
    assert.equal(gini([]), 0);
});

test('profiles follow the growth map quadrants', () => {
    assert.equal(profileFor('hi', 'hi'), 'bloom');
    assert.equal(profileFor('hi', 'lo'), 'reaching');
    assert.equal(profileFor('lo', 'hi'), 'roots');
    assert.equal(profileFor('lo', 'lo'), 'tending');
    assert.equal(profileFor('mid', 'mid'), 'steady');
    assert.equal(profileFor('lo', 'unknown'), 'roots');
});

test('the reading spots the children a teacher should act on', () => {
    const g = buildGreenhouse({ ...makeClass(), now: NOW });
    const by = Object.fromEntries(g.students.map((r) => [r.id, r]));

    assert.equal(g.lessons.all, 12);
    assert.equal(by.s0.profile, 'bloom');
    assert.ok(by.s1.signals.some((s) => s.id === 'wilting'), 'Bob\'s stars stopped');
    assert.ok(by.s2.signals.some((s) => s.id === 'unseen'), 'Chris never gets a star');
    assert.equal(by.s2.profile, 'tending');
    assert.ok(by.s3.signals.some((s) => s.id === 'absent-streak' && s.sev === 3));
    assert.ok(by.s3.papers.missed.some((m) => m.title === 'Unit 4' && m.wasAbsent));
    assert.ok(by.s4.signals.some((s) => s.id === 'grades-down'), 'Eleni\'s papers slide');
    const chatty = by.s5.signals.find((s) => s.id === 'note-chatty');
    assert.ok(chatty, 'Fotis: what the notes say, not how many there are');
    assert.equal(chatty.sev, 2, 'two notes on the same worry this month');
    assert.match(chatty.quote, /chatty again/);
    assert.match(by.s5.action, /hand signal/);
    // Highest priority first
    assert.ok(g.students[0].priority >= g.students[g.students.length - 1].priority);
    // Every child gets an action and real techniques
    g.students.forEach((r) => {
        assert.ok(r.action.length > 10);
        r.techniques.forEach((id) => assert.ok(getTechnique(id), id));
    });
});

test('the class reading and plan are built from the same records', () => {
    const g = buildGreenhouse({ ...makeClass(), now: NOW });
    const c = g.classReading;
    assert.equal(c.size, 8);
    assert.ok(c.health >= 0 && c.health <= 100);
    assert.ok(c.insights.length > 0);
    c.insights.forEach((i) => i.techniques.forEach((id) => assert.ok(getTechnique(id), id)));
    assert.ok(c.insights.some((i) => i.id === 'virtue-creativity'), 'no creativity stars at all');
    assert.ok(g.plan.focus.length > 0 && g.plan.focus.length <= 4);
    assert.ok(g.plan.welcome.some((w) => w.id === 's3'));
    assert.ok(g.plan.catchUps.some((x) => x.id === 's3'));
    assert.equal(g.plan.crews.length, 3);
    const crewed = g.plan.crews.flatMap((cr) => cr.members.map((m) => m.id));
    assert.equal(new Set(crewed).size, crewed.length);
    const paired = g.plan.pairs.flat().map((m) => m.id);
    assert.equal(new Set(paired).size, paired.length);
    assert.equal(paired.length, 8);
});

test('an empty class still reads without errors', () => {
    const g = buildGreenhouse({ students: [{ id: 'a', name: 'New Child' }], now: NOW });
    assert.equal(g.students[0].profile, 'planted');
    assert.ok(g.classReading.insights.some((i) => i.id === 'few-records'));
    assert.equal(g.plan.crews, null);
});

test('the fingerprint changes when the records change, and the brief carries no note text', () => {
    const base = makeClass();
    const a = buildGreenhouse({ ...base, now: NOW });
    const b = buildGreenhouse({ ...base, now: NOW });
    assert.equal(a.fingerprint, b.fingerprint);
    const c = buildGreenhouse({ ...base, awards: [...base.awards, { studentId: 's2', date: ddmm(1), stars: 3, reason: 'creativity' }], now: NOW });
    assert.notEqual(a.fingerprint, c.fingerprint);
    const brief = almanacBrief(a, { className: 'Owls' });
    assert.match(brief, /Owls/);
    assert.match(brief, /Anna:/);
    assert.doesNotMatch(brief, /Papa/, 'surnames stay out of the AI brief');
    assert.ok(Object.keys(PROFILES).length >= 5);
});

test('technique ids are unique and every technique says how and why', () => {
    const ids = TECHNIQUES.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
    TECHNIQUES.forEach((t) => { assert.ok(t.how && t.why && t.title && t.area && t.time, t.id); });
});

const theme = (r, id) => r.themes.find((t) => t.id === id);

test('the note reader understands what was written, in English and Greek', () => {
    const kids = [{ id: 'a', name: 'Νίκος Π' }, { id: 'b', name: 'Maria K' }];
    let r = readNote({ text: 'Excellent spelling in the dictation!' });
    assert.equal(theme(r, 'spelling').tone, 'strength');
    r = readNote({ text: 'Struggles with spelling, many mistakes.' });
    assert.equal(theme(r, 'spelling').tone, 'worry');
    r = readNote({ text: 'Much more focused this week, no longer distracted.' });
    assert.equal(theme(r, 'focus').tone, 'better');
    r = readNote({ text: 'Δεν έφερε το βιβλίο του πάλι.' });
    assert.equal(theme(r, 'materials').tone, 'worry');
    r = readNote({ text: 'Μάλωσε με τον Νίκο στο διάλειμμα.' }, kids);
    assert.equal(theme(r, 'conflict').tone, 'worry');
    assert.deepEqual(r.mentions, ['a']);
    r = readNote({ text: 'Πολύ ντροπαλή, αλλά λατρεύει το ποδόσφαιρο.' });
    assert.ok(theme(r, 'shy'));
    assert.ok(r.interests.includes('football'));
    r = readNote({ text: 'Helps others with the new words.' });
    assert.equal(theme(r, 'vocabulary'), undefined, 'a bare mention of a skill is not a worry');
    assert.equal(theme(r, 'helper').tone, 'strength');
    r = readNote({ text: 'Excellent writing. Always helps others with the new words.', category: 'Academic' });
    assert.equal(theme(r, 'vocabulary'), undefined, 'praise in the same sentence is not a vocabulary worry');
    r = readNote({ text: 'Kept interrupting Giorgos during the reading.', category: 'Behavior' });
    assert.ok(theme(r, 'chatty'));
    assert.equal(theme(r, 'reading'), undefined, 'the worry is the interrupting, not the reading');
    r = readNote({ text: 'She now brings her book and pays attention.' });
    assert.equal(theme(r, 'focus').tone, 'better');
    assert.equal(readNote({ text: 'Kept the oath', source: 'ember_oath' }).themes.length, 0);
    const ids = NOTE_THEMES.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
    NOTE_THEMES.forEach((t) => (t.techniques || []).forEach((id) => assert.ok(getTechnique(id), `${t.id} → ${id}`)));
});

test('the class reading turns shared notes into class moves', () => {
    const base = makeClass();
    const day = (ago) => NOW.getTime() - ago * DAY_MS2;
    const notes = [
        ...base.notes,
        { id: 'x1', studentId: 's1', category: 'Academic', createdAtMs: day(6), text: 'Bob struggles with spelling, lots of mistakes.' },
        { id: 'x2', studentId: 's2', category: 'Academic', createdAtMs: day(4), text: 'Chris: spelling is weak again.' },
        { id: 'x3', studentId: 's7', category: 'Academic', createdAtMs: day(2), text: 'Hara has spelling difficulties.' },
        { id: 'x4', studentId: 's6', category: 'Behavior', createdAtMs: day(5), text: 'Giorgos argued with Fotis over the cards.' },
        { id: 'x5', studentId: 's3', category: 'General', createdAtMs: day(9), text: 'Dora is very shy. She loves football.' },
        { id: 'x6', studentId: 's4', category: 'General', createdAtMs: day(30), text: 'Eleni was anxious before the test and cried.' },
        { id: 'x7', studentId: 's7', category: 'General', createdAtMs: day(3), text: 'Hara talks about football all the time at break.' }
    ];
    const g = buildGreenhouse({ ...base, notes, now: NOW });
    const by = Object.fromEntries(g.students.map((r) => [r.id, r]));
    const c = g.classReading;

    const spellingInsight = c.insights.find((i) => i.id === 'notes-spelling');
    assert.ok(spellingInsight && ['Bob', 'Chris', 'Hara'].every((n) => spellingInsight.text.includes(n)), 'three spelling worries become one class move');
    assert.ok(c.insights.some((i) => i.id === 'notes-interests' && /football/i.test(i.text)));
    assert.ok(c.chronicle.friction.some((p) => [p.a, p.b].sort().join() === 's5,s6'), 'Giorgos and Fotis are written about together in rough notes');
    const spelling = g.plan.noteGroups.find((x) => x.id === 'spelling');
    assert.deepEqual(spelling.members.map((m) => m.id).sort(), ['s1', 's2', 's7']);
    assert.ok(g.plan.keepApart.length >= 1);
    g.plan.pairs.forEach((pair) => assert.ok(!(pair.some((m) => m.id === 's5') && pair.some((m) => m.id === 's6')), 'pairs keep friction apart'));
    const buddy = g.plan.buddies.find((b) => b.child.id === 's3');
    assert.ok(buddy, 'shy Dora gets a buddy');
    assert.equal(buddy.helper.id, 's0', 'Anna helps others, by the notes');
    assert.ok(g.plan.hooks.some((h) => h.id === 'football'));
    // Chris's spelling worry agrees with his low papers
    assert.match(by.s2.signals.find((s) => s.id === 'note-spelling').text, /papers agree/i);
    // Eleni's anxiety note is 30 days old and nothing since: a follow-up
    assert.ok(by.s4.signals.some((s) => s.id === 'follow-up'));
    assert.ok(g.plan.followUps.some((f) => f.id === 's4'));

    const brief = almanacBrief(g, { className: 'Owls' });
    assert.match(brief, /spelling \(worry\)/);
    assert.doesNotMatch(brief, /lots of mistakes|cried|anxious/i, 'no note text and no wellbeing labels reach the AI');
});

test('a worry marked as getting better is a reason to praise, not to act', () => {
    const students = [{ id: 'a', name: 'Anna' }];
    const today = 20000;
    const r = readClassNotes([
        { id: '1', studentId: 'a', day: today - 20, text: 'Anna is very distracted in class.' },
        { id: '2', studentId: 'a', day: today - 2, text: 'Anna is much more focused now.' }
    ], students, today);
    const a = r.perChild.get('a');
    assert.equal(a.worries.length, 0);
    assert.equal(a.better[0].id, 'focus');
    assert.equal(a.followUp, null);
});

test('the shared reader catches the wordings the Oracle found it missing', () => {
    const tones = (text, category = 'General') => readNote({ text, category }).themes.map((t) => `${t.id}:${t.tone}`);
    assert.ok(tones('Forgot her workbook again and the homework was not done.').includes('homework:worry'));
    assert.ok(tones('Δεν έκανε πάλι τις ασκήσεις.').includes('homework:worry'));
    assert.ok(tones('He keeps talking during the lesson.', 'Behavior').includes('chatty:worry'));
    assert.ok(tones('Forgot her workbook.').includes('materials:worry'));
    const happy = tones('Answered in full sentences during the role play! More confident with Maria.', 'Academic');
    assert.ok(happy.includes('writing:strength'), 'a bare skill in a happy note is praise');
    assert.ok(!happy.some((t) => t.endsWith(':worry')));
    assert.ok(tones('Writing in class.', 'Academic').includes('writing:worry'), 'a bare skill in a plain Academic note stays a worry');
    assert.ok(tones('He doesn’t pay attention.', 'Behavior').includes('focus:worry'), 'curly apostrophes read like straight ones');
});

test('the Chronicle sees each child\'s place in the class plan', () => {
    const base = makeClass();
    const day = (ago) => NOW.getTime() - ago * DAY_MS2;
    const notes = [
        ...base.notes,
        { id: 'x1', studentId: 's1', category: 'Academic', createdAtMs: day(6), text: 'Bob struggles with spelling, lots of mistakes.' },
        { id: 'x2', studentId: 's2', category: 'Academic', createdAtMs: day(4), text: 'Chris: spelling is weak again.' },
        { id: 'x3', studentId: 's7', category: 'Academic', createdAtMs: day(2), text: 'Hara has spelling difficulties.' },
        { id: 'x4', studentId: 's6', category: 'Behavior', createdAtMs: day(5), text: 'Giorgos argued with Fotis over the cards.' },
        { id: 'x5', studentId: 's3', category: 'General', createdAtMs: day(9), text: 'Dora is very shy. She loves football.' }
    ];
    const g = buildGreenhouse({ ...base, notes, now: NOW });

    const chris = classRoleOf(g, 's2');
    assert.equal(chris.first, 'Chris');
    assert.ok(PROFILES[chris.profile]);
    assert.equal(chris.classSize, 8);
    const group = chris.roles.find((r) => r.id === 'group');
    assert.ok(group && /Bob/.test(group.text) && /Hara/.test(group.text), 'Chris is in the spelling group with Bob and Hara');
    assert.ok(chris.shared.some((s) => s.id === 'spelling' && s.others.includes('Bob')));

    const dora = classRoleOf(g, 's3');
    assert.ok(dora.roles.some((r) => r.id === 'buddy' && /Anna/.test(r.label)), 'shy Dora has Anna as a buddy');
    assert.ok(classRoleOf(g, 's0').roles.some((r) => r.id === 'helper'), 'Anna sees her helper role');
    const fotis = classRoleOf(g, 's5');
    assert.ok(fotis.roles.some((r) => r.id === 'apart' && /Giorgos/.test(r.label)));
    assert.equal(classRoleOf(g, 'nobody'), null);

    const brief = classRoleBrief(chris);
    assert.match(brief, /IN THE CLASS/);
    assert.match(brief, /spelling group/i);
    assert.doesNotMatch(brief, /weak again|lots of mistakes|argued/i, 'no note text reaches the brief');
    assert.equal(classRoleBrief(null), '');

    assert.match(classHeadline(g), /\w/);
    assert.match(classHeadline(buildGreenhouse({ students: [], awards: [], absences: [], trials: [], notes: [], now: NOW })), /No heroes/);
});

test('the Almanac counsels are whole-class and questions carry the teacher\'s words', () => {
    const ids = ALMANAC_COUNSELS.map((c) => c.id);
    assert.deepEqual(ids, ['week', 'groups', 'coach', 'parents']);
    assert.equal(new Set(ids).size, ids.length);
    ALMANAC_COUNSELS.forEach((c) => assert.ok(c.label && c.task, `${c.id} has a label and a task`));
    const task = almanacQuestionTask('How do I get the quiet ones speaking?');
    assert.match(task, /quiet ones speaking/);
});

test('a child with few stars and lively notes has wild sparks, not a hidden light', async () => {
    const { mapScale, spreadDots, profileWhy } = await import('../features/classGreenhouseCore.mjs');
    const base = makeClass();
    const notes = [...base.notes,
        { id: 'w1', studentId: 's2', category: 'Behavior', createdAtMs: NOW.getTime() - 2 * DAY_MS2, text: 'Chris is ΠΟΛΥ ΖΩΗΡΟΣ, δεν κάθεται στη θέση του.' }];
    const g = buildGreenhouse({ ...base, notes, now: NOW });
    const chris = g.students.find((r) => r.id === 's2');
    assert.equal(chris.profile, 'wild');
    assert.equal(chris.baseProfile, 'tending');
    assert.match(chris.profileWhy, /very lively/);
    assert.ok(PROFILES.wild && PROFILES.roots.label === 'Hidden light');
    assert.ok(g.classReading.profiles.wild >= 1);
    assert.match(classRoleBrief(classRoleOf(g, 's2')), /Wild sparks/);
    assert.doesNotMatch(classRoleBrief(classRoleOf(g, 's2')), /ΖΩΗΡΟΣ|θέση/, 'no note text in the brief');
    assert.equal(typeof profileWhy, 'function');

    // The map reads as an even 3×3 grid: the steady band is the middle third.
    assert.equal(mapScale(0), 0.5);
    assert.ok(Math.abs(mapScale(-0.35) - 1 / 3) < 1e-9 && Math.abs(mapScale(0.35) - 2 / 3) < 1e-9);
    assert.equal(mapScale(-5), 0);
    assert.equal(mapScale(5), 1);

    // Overlapping dots are pushed apart and stay inside the plot.
    const box = { x0: 60, x1: 610, y0: 32, y1: 345 };
    const spread = spreadDots([{ x: 300, y: 200 }, { x: 302, y: 201 }, { x: 300, y: 200 }, { x: 0, y: 999 }], box, 30);
    for (let i = 0; i < spread.length; i += 1) {
        assert.ok(spread[i].x >= box.x0 && spread[i].x <= box.x1 && spread[i].y >= box.y0 && spread[i].y <= box.y1);
        for (let j = i + 1; j < spread.length; j += 1) assert.ok(Math.hypot(spread[i].x - spread[j].x, spread[i].y - spread[j].y) >= 29.5);
    }
});

test('class clusters are weighed by how strongly and how often a worry was written', () => {
    const base = makeClass();
    const day = (ago) => NOW.getTime() - ago * DAY_MS2;
    const notes = [
        { id: 'a', studentId: 's1', category: 'Academic', createdAtMs: day(3), text: 'Spelling is a bit weak.' },
        { id: 'b', studentId: 's6', category: 'Behavior', createdAtMs: day(2), text: 'ΠΟΛΥ ΖΩΗΡΟΣ, συνέχεια σηκώνεται.' },
        { id: 'c', studentId: 's7', category: 'Behavior', createdAtMs: day(1), text: 'Very lively, always out of her seat.' }
    ];
    const g = buildGreenhouse({ ...base, notes, now: NOW });
    const clusters = g.classReading.chronicle.clusters;
    assert.equal(clusters[0].id, 'energetic', 'the strongest shared worry comes first');
    assert.equal(clusters[0].domain, 'behaviour');
    assert.equal(g.classReading.chronicle.languageMix.el + g.classReading.chronicle.languageMix.mixed >= 1, true);
});
});

describe('Greenhouse chronicle icons', () => {
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every note theme and domain has its own drawing', () => {
    for (const item of [...NOTE_THEMES, ...NOTE_DOMAINS]) assert.ok(hasGrowIcon(item.icon), `${item.id}: ${item.icon}`);
});

test('every icon name the greenhouse and the playbook store has a drawing', () => {
    for (const file of ['features/classGreenhouseCore.mjs', 'features/classGreenhousePlaybook.mjs', 'features/noteLexicon.mjs']) {
        for (const [, name] of read(file).matchAll(/'(fa-[a-z0-9-]+)'/g)) assert.ok(hasGrowIcon(name), `${file}: ${name}`);
    }
});

test('the Chronicle markup keeps what the app looks for, with drawings the set knows', () => {
    const html = read('templates/modals/hero.js');
    const block = html.slice(html.indexOf('id="hero-chronicle-modal"'), html.indexOf('id="prodigy-modal"'));
    for (const id of ['hero-chronicle-title', 'hero-chronicle-avatar', 'hero-chronicle-student-name', 'hero-chronicle-greenhouse-btn', 'hero-chronicle-close-btn',
        'chronicle-tab-notes', 'chronicle-tab-oaths', 'chronicle-tab-oracle', 'hero-chronicle-content-notes', 'hero-chronicle-content-oaths', 'hero-chronicle-content-oracle',
        'chronicle-note-count', 'hero-chronicle-notes-feed', 'hero-chronicle-note-form', 'hero-chronicle-note-id', 'hero-chronicle-note-text', 'hero-chronicle-note-category',
        'hc-quill-hears', 'hero-chronicle-cancel-edit-btn', 'hero-chronicle-ask-form', 'hero-chronicle-ask-input', 'hero-chronicle-publish-parent-btn', 'oracle-status-badge',
        'hero-chronicle-ai-output']) assert.equal(block.split(`id="${id}"`).length, 2, id);
    for (const type of ['teacher', 'analysis', 'goal', 'parent']) assert.match(block, new RegExp(`data-type="${type}" class="ai-insight-btn`));
    for (const category of ['General', 'Academic', 'Behavior', 'Social', 'Goals']) assert.match(block, new RegExp(`data-category="${category}"`));
    for (const [, name] of block.matchAll(/data-gi="([\w-]+)"/g)) assert.ok(hasGrowIcon(name), name);
    assert.doesNotMatch(block, /class="fa[srb]? /);
});

test('an unknown name still draws something', () => assert.match(growIcon('fa-not-a-thing'), /<svg/));
});
