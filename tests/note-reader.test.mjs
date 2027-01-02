import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { AI_READING_VERSION, NOTE_THEMES, readClassNotes, readNote } from '../features/classGreenhouseNotes.mjs';
import { getTechnique } from '../features/classGreenhousePlaybook.mjs';
import { buildAiReadingPrompt, DAY_MS, MAX_CALLS_PER_ROUND, MAX_CHARS_PER_CALL, needsAiReading, NOTES_PER_CALL, packBatches, parseAiReading, pendingNotes, roundDue } from '../features/noteAiReadingCore.mjs';
import { GREEK_GLOSSARY, LEXICON_THEMES, NOTE_DOMAINS } from '../features/noteLexicon.mjs';
import { detectLanguage, emphasisOf, greeklishWord, hashText, nameMatchers, phoneticGreek, readyClause, splitClauses } from '../features/noteTextCore.mjs';
import { foldText } from '../features/oathForge.mjs';

describe('Note ai reading', () => {
const UID = 'teacher-1';
const note = (id, text, extra = {}) => ({ id, studentId: 's1', teacherId: UID, noteText: text, category: 'General', ...extra });
const NOW = Date.UTC(2026, 9, 10, 9);

test('only unclear notes of this teacher are sent, never private ones', () => {
    assert.equal(needsAiReading(note('a', 'Κάτι δεν πάει καλά με τον Γιώργο τελευταία.'), { uid: UID }), true, 'nothing named: unsure');
    assert.equal(needsAiReading(note('b', 'poly zwhros kai den kanei tis askhseis'), { uid: UID }), true, 'Greeklish is checked once by the AI');
    assert.equal(needsAiReading(note('c', 'Struggles with spelling, many mistakes.'), { uid: UID }), false, 'read with confidence: no call');
    assert.equal(needsAiReading(note('d', 'Κάτι δεν πάει καλά.', { teacherId: 'someone-else' }), { uid: UID }), false, 'not this teacher');
    assert.equal(needsAiReading(note('e', 'Κάτι δεν πάει καλά στο σπίτι.', { authorRole: 'office' }), { uid: UID }), false, 'office notes are not sent');
    assert.equal(needsAiReading(note('f', 'Οι γονείς του χώρισαν, κάτι δεν πάει καλά.'), { uid: UID }), false, 'home matters never leave the laptop');
    assert.equal(needsAiReading(note('g', 'Has a dyslexia diagnosis, I am not sure what helps.'), { uid: UID }), false, 'diagnoses never leave the laptop');
    assert.equal(needsAiReading(note('h', 'ok'), { uid: UID }), false, 'too short');
});

test('outbound batch is checked again before clipping, and replies align with only the sent rows', () => {
    const unsafe = note('omit', 'I tried the new workbook. '.repeat(40) + 'She said she wants to die after basketball.');
    const safe = note('keep', 'Κάτι δεν πάει καλά σήμερα.');
    assert.equal(needsAiReading(unsafe, { uid: UID }), false);
    const { user, sent } = buildAiReadingPrompt([unsafe, safe, note('office', 'Secret.', { authorRole: 'office' })]);
    assert.deepEqual(sent.map((n) => n.id), ['keep']);
    assert.doesNotMatch(user, /new workbook|basketball|Secret|N2/);
    assert.match(user, /N1 .*Κάτι/);
    assert.deepEqual(Object.keys(parseAiReading('{"r":[{"n":1,"t":[]}]}', sent)), ['keep']);
});

test('a saved reading is never redone until the words change', () => {
    const text = 'Κάτι δεν πάει καλά με τον Γιώργο τελευταία.';
    const saved = { v: AI_READING_VERSION, h: hashText(text), t: [] };
    assert.equal(needsAiReading(note('a', text, { aiReading: saved }), { uid: UID }), false, 'read once, even when nothing was found');
    assert.equal(needsAiReading(note('a', `${text} Και σήμερα.`, { aiReading: saved }), { uid: UID }), true, 'edited: read again');
    assert.equal(needsAiReading(note('a', text, { readingFix: { add: [{ id: 'worry', tone: 'worry' }] } }), { uid: UID }), false, 'the teacher already said what it is about');
});

test('pending notes come oldest change first, only for known students', () => {
    const students = [{ id: 's1', name: 'Anna', classId: 'c1' }];
    const list = pendingNotes([
        note('new', 'Κάτι δεν πάει καλά.', { createdAt: NOW }),
        note('old', 'Κάτι άλλο δεν πάει καλά.', { createdAt: NOW - 5 * DAY_MS }),
        note('ghost', 'Κάτι δεν πάει καλά.', { studentId: 'gone' })
    ], students, { uid: UID });
    assert.deepEqual(list.map((n) => n.id), ['old', 'new']);
});

test('a round runs at most weekly, only when something waits, with a daily backlog and a pause after failure', () => {
    assert.equal(roundDue({}, 0, NOW).due, false, 'nothing waiting: never');
    assert.equal(roundDue({}, 3, NOW).due, true, 'first round');
    assert.equal(roundDue({ lastRunAt: NOW - 3 * DAY_MS }, 3, NOW).due, false, 'less than a week');
    assert.equal(roundDue({ lastRunAt: NOW - 3 * DAY_MS }, 3, NOW).next, NOW + 4 * DAY_MS);
    assert.equal(roundDue({ lastRunAt: NOW - 7 * DAY_MS }, 3, NOW).due, true, 'a week later');
    assert.equal(roundDue({ lastRunAt: NOW - DAY_MS - 1, backlog: 10 }, 10, NOW).due, true, 'a backlog continues the next day');
    assert.equal(roundDue({ lastRunAt: NOW - 8 * DAY_MS, lastAttemptAt: NOW - 3600e3 }, 3, NOW).due, false, 'after a failure: wait a day');
    assert.equal(roundDue({ leaseUntil: NOW + 60e3 }, 3, NOW).due, false, 'another laptop is running it');
});

test('calls are packed within the note, character and call limits', () => {
    const many = Array.from({ length: 50 }, (_, i) => note(`n${i}`, `Κάτι δεν πάει καλά ${i}. `.repeat(3)));
    const batches = packBatches(many);
    assert.ok(batches.length <= MAX_CALLS_PER_ROUND);
    batches.forEach((b) => assert.ok(b.length <= NOTES_PER_CALL));
    const long = Array.from({ length: 12 }, (_, i) => note(`l${i}`, 'x'.repeat(900)));
    packBatches(long).forEach((b) => assert.ok(b.reduce((t) => t + 740, 0) <= MAX_CHARS_PER_CALL + 740));
    assert.deepEqual(packBatches([]), []);
});

test('the prompt is compact, names the catalogue and numbers the sentences', () => {
    const batch = [note('a', 'poly zwhros. Den kanei askhseis.')];
    const { system, user } = buildAiReadingPrompt(batch, { firstNames: { s1: 'Thiseas' } });
    assert.match(system, /energetic: Lively/);
    assert.match(system, /ζωηρός/);
    assert.match(user, /N1 \(General about Thiseas\): \[0\] poly zwhros\. \[1\] Den kanei askhseis\./);
    assert.ok(system.length < 8000 && user.length < 8000, 'within the AI proxy message limit');
});

test('the AI reply is checked before it is saved, and the reader uses it', () => {
    const batch = [note('a', 'poly zwhros simera. Den kanei askhseis.'), note('b', 'Κάτι δεν πάει καλά.')];
    const reply = '```json\n{"r":[{"n":1,"t":[["energetic","w",3,0],["homework","w",1,1],["made_up","w",1,0],["helper","w",1,0],["home","w",1,0],["energetic","b",1,0]]},{"n":9,"t":[["worry","w",1,0]]}]}\n```';
    const out = parseAiReading(reply, batch);
    assert.deepEqual(out.a.t, ['energetic|w|3|0', 'homework|w|1|1'], 'unknown ids, wrong tones for the kind and repeats are dropped');
    assert.deepEqual(out.b.t, [], 'a note the reply leaves out is saved as read, nothing found');
    assert.equal(out.a.h, hashText('poly zwhros simera. Den kanei askhseis.'));
    assert.equal(parseAiReading('sorry, I cannot', batch), null, 'an unusable reply saves nothing');

    const r = readNote({ text: batch[1].noteText, aiReading: out.b });
    assert.equal(r.aiRead, true);
});

test('saved readings are plain strings (Firestore stores no arrays inside arrays)', () => {
    const batch = [note('a', 'poly zwhros simera.')];
    const out = parseAiReading('{"r":[{"n":1,"t":[["energetic","w",2,0]]}]}', batch);
    out.a.t.forEach((row) => assert.equal(typeof row, 'string'));
    const r = readNote({ text: batch[0].noteText, aiReading: out.a });
    assert.ok(r.themes.some((t) => t.id === 'energetic'));
});
});

describe('Note lexicon', () => {
const KINDS = new Set(['worry', 'learning', 'strength', 'context']);
const DOMAIN_IDS = new Set(NOTE_DOMAINS.map((d) => d.id));

test('every theme is complete: id, kind, domain, labels in both languages, techniques that exist', () => {
    const ids = LEXICON_THEMES.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length, 'theme ids are unique');
    LEXICON_THEMES.forEach((t) => {
        assert.ok(KINDS.has(t.kind), `${t.id} kind`);
        assert.ok(DOMAIN_IDS.has(t.domain), `${t.id} domain`);
        assert.ok(t.label && t.labelEl && t.icon, `${t.id} labels and icon`);
        assert.ok((t.en || []).length && (t.gr || []).length, `${t.id} has English and Greek wording`);
        (t.techniques || []).forEach((id) => assert.ok(getTechnique(id), `${t.id} → ${id}`));
        if (t.kind === 'worry') assert.equal(typeof t.action, 'function', `${t.id} has a next-lesson move`);
        if (t.mirror) assert.ok(ids.includes(t.mirror), `${t.id} mirrors a real theme`);
        assert.ok((t.examples || []).length, `${t.id} has examples`);
    });
});

test('every pattern compiles, in English and in Greek', () => {
    NOTE_THEMES.forEach((t) => assert.ok(t.re && (t.re.en || t.re.el), `${t.id} compiled`));
});

test('the lexicon reads its own examples: every theme, in Greek and English', () => {
    const misses = [];
    LEXICON_THEMES.forEach((t) => (t.examples || []).forEach(([text, tone, category = 'General']) => {
        const got = readNote({ text, category }).themes.find((x) => x.id === t.id);
        if (!got || got.tone !== tone) misses.push(`${t.id}: "${text}" → ${got ? got.tone : 'not found'} (wanted ${tone})`);
    }));
    assert.deepEqual(misses, []);
});

test('the glossary gives the AI the Greek classroom words it could misread', () => {
    assert.ok(GREEK_GLOSSARY.some(([el, en]) => /ζωηρός/.test(el) && /lively/.test(en)));
    GREEK_GLOSSARY.forEach(([el, en]) => assert.ok(el && en));
});
});

describe('Note text', () => {
const read = (text, classmates = [], category = 'Behavior') => readNote({ text, category }, classmates);
const theme = (r, id) => r.themes.find((t) => t.id === id);
const ids = (r) => r.themes.map((t) => `${t.id}:${t.tone}`);

test('Greek is compared by sound, so typos and accents do not matter', () => {
    const key = (s) => phoneticGreek(foldText(s));
    assert.equal(key('ζωηρός'), key('ζοηρος'));
    assert.equal(key('ζωηρός'), key('ζωιρος'));
    assert.equal(key('ΖΩΗΡΟΣ'), key('ζωηρος'));
    assert.equal(key('ασκήσεις'), key('ασκισις'));
    assert.notEqual(key('ζωηρός'), key('ζωγράφος'));
});

test('Greeklish is turned into Greek letters', () => {
    assert.equal(phoneticGreek(greeklishWord('zwhros')), phoneticGreek(foldText('ζωηρός')));
    assert.equal(phoneticGreek(greeklishWord('zoiros')), phoneticGreek(foldText('ζωηρός')));
    assert.equal(phoneticGreek(greeklishWord('askhseis')), phoneticGreek(foldText('ασκήσεις')));
    assert.equal(greeklishWord('8ema'), 'θεμα');
});

test('the language of a sentence is recognised', () => {
    assert.equal(detectLanguage(foldText('Δεν έφερε το βιβλίο')), 'el');
    assert.equal(detectLanguage(foldText('He forgot his book again')), 'en');
    assert.equal(detectLanguage(foldText('poly zwhros kai den kanei tis askhseis')), 'greeklish');
    assert.equal(detectLanguage(foldText('Thiseas is ΠΟΛΥ ΖΩΗΡΟΣ')), 'mixed');
    assert.equal(detectLanguage(foldText('He argues with me')), 'en', 'English is never read as Greeklish');
});

test('a sentence is cut at "but", "αλλά", "όμως"', () => {
    assert.deepEqual(splitClauses('Πολύ ζωηρός αλλά ευγενικός'), ['Πολύ ζωηρός', 'ευγενικός']);
    assert.deepEqual(splitClauses('Very lively but kind to others'), ['Very lively', 'kind to others']);
    assert.equal(splitClauses('He has not learned them yet').length, 1);
});

test('capitals and "!!" are emphasis; acronyms are not', () => {
    assert.equal(emphasisOf('Thiseas is ΠΟΛΥ ΖΩΗΡΟΣ').shout, true);
    assert.equal(emphasisOf('Has an ADHD diagnosis').shout, false);
    assert.equal(emphasisOf('Talks all the time!!').bang, true);
});

test('a Latin name is found in Greek letters', () => {
    const m = nameMatchers('Thiseas Pap');
    const { views } = readyClause('Μίλησα με τον Θησέα σήμερα');
    m.el.lastIndex = 0;
    assert.ok(m.el.test(views.el));
});

test('the cases the teacher wrote: ΠΟΛΥ ΖΩΗΡΟΣ, Greeklish, negation, contrast', () => {
    let r = read('Thiseas is ΠΟΛΥ ΖΩΗΡΟΣ');
    assert.equal(theme(r, 'energetic').tone, 'worry');
    assert.equal(theme(r, 'energetic').intensity, 3, 'πολύ and capitals: said very strongly');

    r = read('poly zwhros kai den kanei tis askhseis');
    assert.equal(theme(r, 'energetic').tone, 'worry');
    assert.equal(theme(r, 'homework').tone, 'worry');
    assert.equal(r.lang, 'greeklish');

    assert.deepEqual(ids(read('Δεν είναι αγενής, απλά κουρασμένος')), ['tired:worry'], 'not rude, just tired');
    assert.equal(theme(read('Δεν είναι πια ζωηρός.'), 'energetic').tone, 'better');
    assert.equal(theme(read('Not chatty any more.'), 'chatty').tone, 'better');

    assert.deepEqual(ids(read('ζωηρή συμμετοχή στο μάθημα')), ['eager:strength']);
    assert.deepEqual(ids(read('A lively discussion today.')), ['eager:strength']);

    r = read('Very lively but kind to others');
    assert.equal(theme(r, 'energetic').tone, 'worry');
    assert.equal(theme(r, 'energetic').intensity, 2);
    assert.equal(theme(r, 'helper').tone, 'strength');
    assert.equal(r.tone, 'mixed');

    assert.deepEqual(ids(read('Πολύ ζωηρός αλλά ευγενικός')), ['energetic:worry', 'polite:strength']);
});

test('a one-off is told from a pattern, and classmates are found in Greek', () => {
    const kids = [{ id: 'k', name: 'Nikos Pap' }];
    let r = read('Σήμερα μάλωσε με τον Νίκο', kids);
    assert.equal(theme(r, 'conflict').pattern, 'incident');
    assert.deepEqual(r.mentions, ['k']);
    r = read('Μιλάει συνέχεια, κάθε μάθημα.');
    assert.equal(theme(r, 'chatty').pattern, 'trait');
});

test('spelling mistakes in Greek still read', () => {
    assert.equal(theme(read('Είναι πολύ ζοηρος'), 'energetic').tone, 'worry');
    assert.equal(theme(read('ειναι ζωιρος'), 'energetic').tone, 'worry');
});

test('a classmate\'s name is never read as a word', () => {
    // "Αρίστη" sounds like "άριστη" (excellent): with the class list, it is a name.
    const kids = [{ id: 'a', name: 'Aristi Kosta' }];
    const r = read('Βοηθάει την Αρίστη.', kids);
    assert.deepEqual(ids(r), ['helper:strength']);
    assert.deepEqual(r.mentions, ['a']);
    assert.ok(theme(read('Βοηθάει την Αρίστη.'), 'ahead'), 'without the class list the name looks like praise');
});

test('hedged readings are less sure', () => {
    const sure = theme(read('He is distracted.'), 'focus').confidence;
    const unsure = theme(read('Maybe he is a bit distracted.'), 'focus').confidence;
    assert.ok(unsure < sure);
});

test('the AI reading fills gaps while the note is unchanged, and the teacher\'s fix wins', () => {
    const text = 'Κάτι δεν πάει καλά με τον Γιώργο τελευταία.';
    const plain = readNote({ text });
    assert.equal(plain.clear, false, 'the words alone are unsure here');

    const aiReading = { v: AI_READING_VERSION, h: hashText(text), t: [['worry', 'w', 2, 0]] };
    const withAi = readNote({ text, aiReading });
    assert.equal(theme(withAi, 'worry').source, 'ai');
    assert.equal(theme(withAi, 'worry').intensity, 2);
    assert.equal(withAi.aiRead, true);

    const stale = readNote({ text: `${text} Edited.`, aiReading });
    assert.equal(theme(stale, 'worry'), undefined, 'an edited note is not read with an old AI reading');

    const unknown = readNote({ text, aiReading: { ...aiReading, t: [['not-a-theme', 'w', 1, 0], ['worry', 'x', 1, 0]] } });
    assert.equal(unknown.themes.length, 0, 'unknown ids and tones are ignored');

    const fixed = readNote({ text: 'Δεν είναι αγενής, απλά κουρασμένος', readingFix: { remove: ['tired'], add: [{ id: 'energetic', tone: 'worry' }] } });
    assert.deepEqual(ids(fixed), ['energetic:worry']);
    assert.equal(theme(fixed, 'energetic').source, 'teacher');
    assert.equal(fixed.corrected, true);

    const overruled = readNote({ text: 'Very chatty today.', aiReading: { v: AI_READING_VERSION, h: hashText('Very chatty today.'), t: [['chatty', 'b', 1, 0]] } });
    assert.equal(theme(overruled, 'chatty').tone, 'worry', 'a confident reading of the words is not overruled by the AI');
});

test('the class reading counts languages, AI readings and unclear notes', () => {
    const students = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Bob' }];
    const r = readClassNotes([
        { id: '1', studentId: 'a', day: 100, text: 'Πολύ ζωηρή σήμερα.' },
        { id: '2', studentId: 'b', day: 101, text: 'Very shy in pair work.' },
        { id: '3', studentId: 'b', day: 102, text: 'poly omorfh zwgrafia' }
    ], students, 103);
    assert.equal(r.languageMix.el, 1);
    assert.equal(r.languageMix.en, 1);
    assert.equal(r.unclear, 1);
    const energetic = r.clusters.find((c) => c.theme.id === 'energetic');
    assert.equal(energetic.open[0].intensity, 2);
});
});
