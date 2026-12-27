import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { setAdviceLanguage, answerLanguageLine } from '../features/adviceLanguage.mjs';
import { FACETS, facetText } from '../features/chronicleFacets.mjs';
import { guidanceFor, GUIDANCE_PARTS } from '../features/chroniclePedagogy.mjs';
import { stageOf, stageLine } from '../features/learnerStages.mjs';
import { PATTERNS } from '../features/chroniclePatterns.mjs';
import { safeguardText } from '../features/chronicleSafeguard.mjs';
import { GREEK_ACTIONS } from '../features/noteActionsGreek.mjs';
import { TECHNIQUES, PLAYBOOK_AREAS } from '../features/classGreenhousePlaybook.mjs';
import { TECHNIQUES_EL, AREAS_EL } from '../features/classGreenhousePlaybookGreek.mjs';
import { readNote, NOTE_THEMES, themeAction } from '../features/classGreenhouseNotes.mjs';
import { NOTE_DOMAINS } from '../features/noteLexicon.mjs';
import { buildChronicleReading, oracleBrief, DAY_MS } from '../features/chronicleReadingCore.mjs';
import { needsAiReading } from '../features/noteAiReadingCore.mjs';
import { buildGreenhouse, almanacBrief, classHeadline, needYouFirst, PROFILES } from '../features/classGreenhouseCore.mjs';
import { hashText, tidyText } from '../features/noteTextCore.mjs';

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
