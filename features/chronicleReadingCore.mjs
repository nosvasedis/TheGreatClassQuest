// features/chronicleReadingCore.mjs
// The Oracle's reading of one child's Hero's Chronicle: what the teacher actually wrote,
// followed over time.
//
// Each note is read by the shared note reader (features/classGreenhouseNotes.mjs, the same
// one the Class Chronicle uses, so a "spelling worry" means the same thing in both). On top
// of it this file follows ONE child across all their notes:
//
//   themes      every theme the notes return to, with the sentence that said it each time
//   trend       how each theme moved: a new worry, still there, slipping, easing, a strength
//   tried       the moves the teacher says they made, and what the notes after them say
//   gaps        what a full picture of an English learner needs and the notes do not cover
//   people      classmates written about with this child (warm or friction) and passions
//   facets      the exact slips a language worry names (features/chronicleFacets.mjs)
//   patterns    what several notes say together (features/chroniclePatterns.mjs)
//   unsafe      notes that are bigger than a lesson move (features/chronicleSafeguard.mjs)
//   cross       where the notes and the numbers (papers, stars, absences) agree or disagree
//
// The reading is shown in the Oracle tab without any AI call, and it is the backbone of the
// brief the AI counsels read, so their advice answers the notes rather than the fact that
// notes exist. Pure: no DOM, no Firebase. Tested in tests/chronicle-reading-core.test.mjs.

import { readNote as readSharedNote, noteTheme, sentencesOf, READER_VERSION } from './classGreenhouseNotes.mjs';
import { GREEK_GLOSSARY } from './noteLexicon.mjs';
import { foldText, INTERESTS } from './oathForge.mjs';
import { hashText } from './noteTextCore.mjs';
import { tr, labelOf, inSentence } from './adviceLanguage.mjs';
import { facetText } from './chronicleFacets.mjs';
import { patternsOf } from './chroniclePatterns.mjs';
import { stageOf, stillGrowing } from './learnerStages.mjs';

export const DAY_MS = 24 * 60 * 60 * 1000;

const L = '(?<!\\p{L})';
const rx = (src) => new RegExp(src.replace(/\\</g, L), 'u');

/** Theme metadata, from the shared lexicon. */
export function themeMeta(id) {
    return noteTheme(id) || { id, label: id, icon: 'fa-circle', kind: 'learning', group: 'learning' };
}

// Background written for the teacher only: never sent into a parent summary.
export const SENSITIVE_THEMES = new Set(['home', 'support', 'worry', 'selftalk']);

// What a full picture of an English learner touches. Each has the themes that count as covering it.
const COVERAGE = [
    { id: 'speaking', label: 'Speaking', labelEl: 'Προφορικός λόγος', askEl: 'Μιλάει αγγλικά στην τάξη: λέξεις, μικρές φράσεις ή ολόκληρες προτάσεις; Μπροστά σε όλους ή μόνο σε ζευγάρια;', covers: ['speaking', 'pronunciation', 'shy', 'greek'], ask: 'Does {n} speak English in class: single words, short phrases or full sentences? With the whole class or only in pairs?' },
    { id: 'listening', label: 'Listening', labelEl: 'Κατανόηση', askEl: 'Ακολουθεί τις οδηγίες στα αγγλικά χωρίς μετάφραση ή βοήθεια από δίπλα;', covers: ['listening'], ask: 'Can {n} follow your English instructions without a Greek translation or a neighbour\'s help?' },
    { id: 'reading', label: 'Reading', labelEl: 'Ανάγνωση', askEl: 'Πώς διαβάζει δυνατά: στρωτά, λέξη λέξη ή μαντεύοντας από το πρώτο γράμμα;', covers: ['reading'], ask: 'How does {n} read aloud: smoothly, word by word, or guessing from the first letter?' },
    { id: 'writing', label: 'Writing', labelEl: 'Γραφή', askEl: 'Όταν γράφει, οι προτάσεις είναι ολόκληρες και δικές του, αντιγραμμένες ή κυρίως λέξεις;', covers: ['writing', 'spelling', 'grammar'], ask: 'When {n} writes, are the sentences full and their own, copied, or mostly single words?' },
    { id: 'heart', label: 'Confidence', labelEl: 'Αυτοπεποίθηση', askEl: 'Δοκιμάζει μπροστά στην τάξη ή μόνο όταν ξέρει σίγουρα την απάντηση;', covers: ['shy', 'eager', 'worry', 'temper', 'progress', 'selftalk', 'resilient'], ask: 'Is {n} willing to have a go in front of the class, or only when sure of the answer?' },
    { id: 'others', label: 'With classmates', labelEl: 'Με τους άλλους', askEl: 'Με ποιους συνεργάζεται καλά, και πώς τα πάει σε ζευγάρια ή ομάδες;', covers: ['conflict', 'helper', 'leader', 'chatty', 'respect', 'bossy', 'isolated', 'polite'], ask: 'Who does {n} work well with, and how does {n} manage in pair or group work?' }
];

// "I moved her seat", "we agreed", "μίλησα με τη μαμά": the moves a teacher writes down.
const TRIED_RX = rx([
    '\\<i (tried|try|gave|moved|sat|seated|paired|let|asked|agreed|spoke|talked|called|told|sent|set|made|offered|used|started|will try|\'ll try|am going to)',
    '\\<tried\\b', '\\<trying (a|an|to|out)\\b', '\\<moved (him|her|them|his|her|their)\\b', '\\<changed (his|her|their) seat', '\\<(seated|sat) (him|her|them)\\b', '\\<paired (him|her|them)\\b',
    '\\<gave (him|her|them)\\b', '\\<we agreed', '\\<agreed (that|to|on)\\b', '\\<(spoke|talked) (to|with) (his |her |their |the )?(mum|mom|dad|parents?|mother|father|family)',
    '\\<called (home|his|her|their|the)\\b', '\\<told (his |her |their )?parents', '\\<sent (a |an )?(note|message|email) home', '\\<reward chart', '\\<extra (practice|worksheet|reading|help|time)',
    '\\<buddy', '\\<will try', '\\<next (time|lesson) i\\b', '\\<plan(ning)? to\\b', '\\<going to try',
    'δοκιμασα', 'δοκιμαζω', 'θα δοκιμασ', 'αλλαξα (θεση|θεσ)', '\\<(τον|την|τους|τα) (εβαλα|καθισα|αλλαξα|μετακινησα|χωρισα)', 'μιλησα (με|στη|στον|στους|στην)', 'ενημερωσα', 'συμφωνησαμε',
    '\\<(του|της|τους) (εδωσα|ζητησα|προτεινα|εβαλα|ανεθεσα|εξηγησα)', 'τηλεφωνησα', '\\<θα (του|της|τους) ', 'καναμε συμφωνια', 'εστειλα (μηνυμα|σημειωμα)', 'επικοινωνησα με',
    'βαλαμε (στοχο|πινακα)', 'πινακα (ανταμοιβ|επιβραβευσ)', 'του δινω ρολο', 'της δινω ρολο'
].join('|').replace(/ς/g, 'σ'));

const clip = (text, max = 140) => {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

export { hashText };

/** Straight apostrophes, so "doesn’t" reads like "doesn't". */
const tidy = (text) => String(text || '').replace(/[‘’ʼ´`]/g, '\'').trim();

const toTime = (value) => {
    if (value == null) return null;
    if (typeof value.toDate === 'function') return value.toDate().getTime();
    if (value instanceof Date) return value.getTime();
    if (Number.isFinite(value)) return value;
    if (Number.isFinite(value?.seconds)) return value.seconds * 1000;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const isGood = (tone) => tone === 'strength' || tone === 'better';

/** Reads one note: the shared reading (words, AI, teacher's fix) and the moves it records. */
export function readOracleNote(note, index = 0, classmates = [], self = null) {
    const text = tidy(note?.noteText || note?.text);
    const source = note?.source === 'ember_oath' ? 'oath' : (note?.authorRole === 'office' ? 'office' : 'teacher');
    const shared = readSharedNote({ ...note, noteText: text, text }, classmates, { self });
    if (source === 'oath') shared.unsafe = readSharedNote({ text }, classmates, { self }).unsafe;
    const themes = [...shared.themes];
    const sentences = sentencesOf(text);
    const tried = shared.unsafe || source === 'oath' ? [] : sentences.filter((s) => TRIED_RX.test(foldText(s))).map((s) => clip(s, 160));
    return {
        ref: `N${index + 1}`,
        id: note?.id || null,
        time: toTime(note?.createdAt),
        category: note?.category || 'General',
        source,
        text,
        themes,
        facets: shared.facets,
        unsafe: shared.unsafe,
        tone: source === 'oath' ? 'good' : toneFrom(themes, shared.tone),
        interests: shared.interests,
        mentions: shared.mentions,
        lang: shared.lang,
        aiRead: shared.aiRead,
        corrected: shared.corrected,
        aiKey: note?.aiReading?.h ? `${note.aiReading.h}.${(note.aiReading.t || []).length}` : '',
        fixKey: note?.readingFix ? JSON.stringify(note.readingFix) : '',
        tried
    };
}

function toneFrom(themes, fallback) {
    const judged = themes.filter((t) => t.tone !== 'context');
    if (!judged.length) return fallback;
    const worries = judged.some((t) => t.tone === 'worry');
    const goods = judged.some((t) => isGood(t.tone));
    return worries && goods ? 'mixed' : worries ? 'worry' : 'good';
}

function trendOf(meta, mentions) {
    if (meta.kind === 'context') return 'context';
    const last = mentions[mentions.length - 1].tone;
    const earlier = mentions.slice(0, -1).map((m) => m.tone);
    if (!earlier.length) return last === 'worry' ? 'new-worry' : last === 'better' ? 'easing' : 'strength';
    if (last === 'worry') return earlier.some(isGood) ? 'slipping' : 'persistent';
    if (last === 'better' || earlier.includes('worry')) return 'easing';
    return 'strength';
}

const TREND_EL = {
    'new-worry': 'Νέα ανησυχία', persistent: 'Παραμένει', slipping: 'Ξαναγύρισε', easing: 'Βελτιώνεται', strength: 'Δυνατό σημείο', context: 'Ιστορικό'
};
export const trendLabel = (id) => tr(TREND_LABEL[id] || id, TREND_EL[id]);

export const TREND_LABEL = {
    'new-worry': 'New worry',
    persistent: 'Still there',
    slipping: 'Slipping back',
    easing: 'Getting better',
    strength: 'Strength',
    context: 'Background'
};

function recencyBoost(time, now) {
    if (time == null) return 0;
    const days = (now - time) / DAY_MS;
    return days <= 14 ? 3 : days <= 35 ? 1.5 : 0;
}

/**
 * The whole reading of one child's chronicle.
 *
 * notes       chronicle notes for this child ({ id, noteText, category, createdAt, source?, authorRole? })
 * classmates  the other children in the class ({ id, name }), to see who is written about together
 * league      the class's Quest League, to weigh a worry against the age (features/learnerStages.mjs)
 * numbers     optional facts from the rest of the app (see crossChecks)
 */
export function buildChronicleReading({ notes = [], firstName = 'This hero', classmates = [], numbers = null, league = '', now = Date.now() } = {}) {
    const name = String(firstName || 'This hero');
    const read = notes
        .filter((n) => tidy(n?.noteText || n?.text))
        .map((n) => ({ n, t: toTime(n.createdAt) ?? now }))
        .sort((a, b) => a.t - b.t)
        .map(({ n }, i) => readOracleNote(n, i, classmates, { name }));

    return assembleReading(read, { name, classmates, numbers, league, now });
}

function assembleReading(read, { name, classmates, numbers, league, now }) {
    // Every note that touches a theme is one mention of it, with the sentence that said it.
    const byTheme = new Map();
    read.forEach((note) => note.themes.forEach((t) => {
        if (!byTheme.has(t.id)) byTheme.set(t.id, []);
        byTheme.get(t.id).push({ ref: note.ref, noteId: note.id, time: note.time, tone: t.tone, quote: t.quote, source: note.source,
            intensity: t.intensity || 1, pattern: t.pattern || '', readBy: t.source || 'words' });
    }));

    const themes = [...byTheme.entries()].map(([id, mentions]) => {
        const meta = themeMeta(id);
        const last = mentions[mentions.length - 1];
        // The slips named for this skill, newest last, each with the note that says it.
        const slips = new Map();
        if (last.tone === 'worry') read.forEach((note) => (note.facets || []).forEach((f) => { if (f.theme === id) slips.set(f.id, { id: f.id, ref: note.ref, quote: f.quote }); }));
        return {
            id,
            label: labelOf(meta),
            facets: [...slips.values()].map((f) => ({ ...f, ...facetText(f.id) })),
            icon: meta.icon,
            kind: meta.kind,
            group: meta.group,
            sev: meta.sev || 1,
            sensitive: SENSITIVE_THEMES.has(id),
            count: mentions.length,
            worries: mentions.filter((m) => m.tone === 'worry').length,
            goods: mentions.filter((m) => isGood(m.tone)).length,
            firstTime: mentions[0].time,
            lastTime: last.time,
            lastTone: last.tone,
            trend: trendOf(meta, mentions),
            intensity: Math.max(...mentions.map((m) => m.intensity || 1)),
            lastIntensity: last.intensity || 1,
            pattern: mentions.some((m) => m.pattern === 'trait') || mentions.filter((m) => m.tone === 'worry').length >= 3 ? 'trait' : last.pattern || '',
            readBy: last.readBy || 'words',
            mentions
        };
    }).sort((a, b) => b.count - a.count || (b.lastTime || 0) - (a.lastTime || 0));

    // Threads to pick up: worries whose latest word is still a worry. Repeated, serious and recent first.
    const openThreads = themes
        .filter((t) => t.lastTone === 'worry')
        .map((t) => ({ ...t, weight: t.worries * 2 + t.sev * 2 + (t.lastIntensity - 1) * 1.5 + (t.pattern === 'trait' ? 1.5 : 0) + (t.trend === 'slipping' ? 3 : 0) + recencyBoost(t.lastTime, now) }))
        .sort((a, b) => b.weight - a.weight);
    const brightSpots = themes
        .filter((t) => isGood(t.lastTone))
        .map((t) => ({ ...t, weight: t.goods * 2 + (t.trend === 'easing' ? 3 : 0) + recencyBoost(t.lastTime, now) }))
        .sort((a, b) => b.weight - a.weight);
    const background = themes.filter((t) => t.kind === 'context');

    // What the teacher tried. A move is usually aimed at a worry already on the page, so it is
    // judged against the worries open at that point as well as the themes of its own note.
    const tried = [];
    read.forEach((note, i) => {
        if (!note.tried.length) return;
        const openThen = [...byTheme.entries()]
            .filter(([, mentions]) => {
                const upTo = mentions.filter((m) => read.findIndex((r) => r.ref === m.ref) <= i);
                return upTo.length && upTo[upTo.length - 1].tone === 'worry';
            })
            .map(([id]) => id);
        note.tried.forEach((sentence) => {
            const own = note.themes.filter((t) => t.tone === 'worry').map((t) => t.id);
            const topics = [...new Set([...own, ...openThen])];
            const verdicts = topics.map((topic) => {
                const later = read.slice(i + 1).filter((n) => n.themes.some((t) => t.id === topic));
                if (!later.length) return null;
                const lastNote = later[later.length - 1];
                return { topic, tone: lastNote.themes.find((t) => t.id === topic).tone, refs: later.map((n) => n.ref) };
            }).filter(Boolean);
            const better = verdicts.filter((v) => isGood(v.tone)).length;
            const worse = verdicts.filter((v) => v.tone === 'worry').length;
            tried.push({
                ref: note.ref,
                noteId: note.id,
                time: note.time,
                text: sentence,
                aimedAt: topics,
                outcome: !verdicts.length ? 'no-word-yet' : better > worse ? 'helping' : worse > better ? 'not-yet' : 'unclear',
                followedBy: [...new Set(verdicts.flatMap((v) => v.refs))]
            });
        });
    });

    // Gaps: parts of a full picture the notes have not looked at yet.
    const covered = new Set(themes.map((t) => t.id));
    const mentionedSomeone = read.some((n) => n.mentions.length);
    const gaps = COVERAGE
        .filter((c) => !c.covers.some((id) => covered.has(id)) && !(c.id === 'others' && mentionedSomeone))
        .map((c) => ({ id: c.id, label: labelOf(c), ask: tr(c.ask, c.askEl).replace(/\{n\}/g, name) }));

    // Classmates written about together, and what lights this child up.
    const byId = new Map(classmates.map((c) => [c.id, c]));
    const people = new Map();
    read.forEach((note) => note.mentions.forEach((id) => {
        const rough = note.themes.some((t) => ['conflict', 'respect', 'chatty'].includes(t.id) && t.tone === 'worry');
        const p = people.get(id) || { id, first: String(byId.get(id)?.name || '').trim().split(/\s+/)[0] || 'a classmate', warm: 0, friction: 0, refs: [] };
        if (rough) p.friction += 1; else if (note.tone === 'good' || note.themes.some((t) => isGood(t.tone))) p.warm += 1;
        p.refs.push(note.ref);
        people.set(id, p);
    }));
    const interestCounts = new Map();
    read.forEach((note) => note.interests.forEach((id) => interestCounts.set(id, (interestCounts.get(id) || 0) + 1)));
    const passions = [...interestCounts.entries()]
        .map(([id, count]) => {
            const i = INTERESTS.find((x) => x.id === id);
            return i ? { id, label: labelOf(i), icon: i.icon, words: i.words || [], count } : null;
        })
        .filter(Boolean)
        .sort((a, b) => b.count - a.count);

    const written = read.filter((n) => n.source !== 'oath');
    const lastNoteTime = read.length ? read[read.length - 1].time : null;
    const tone = { worry: 0, good: 0, mixed: 0, neutral: 0 };
    written.forEach((n) => { tone[n.tone] = (tone[n.tone] || 0) + 1; });
    const balance = written.length >= 3 && tone.good === 0 && tone.mixed === 0 && tone.worry > 0 ? 'only-worries'
        : written.length >= 3 && tone.worry === 0 && tone.mixed === 0 && tone.good > 0 ? 'only-praise' : 'balanced';

    const reading = {
        firstName: name,
        asOf: now,
        notes: read,
        noteCount: read.length,
        writtenCount: written.length,
        keptOaths: read.filter((n) => n.source === 'oath').map((n) => ({ ref: n.ref, text: n.text, time: n.time })),
        span: read.length ? { from: read[0].time, to: lastNoteTime } : null,
        daysSinceNote: lastNoteTime == null ? null : Math.max(0, Math.floor((now - lastNoteTime) / DAY_MS)),
        recentNotes: read.filter((n) => n.time != null && now - n.time <= 30 * DAY_MS).length,
        tone,
        balance,
        themes,
        openThreads,
        brightSpots,
        background,
        tried,
        gaps,
        people: [...people.values()].sort((a, b) => (b.warm + b.friction) - (a.warm + a.friction)),
        passions,
        cross: [],
        numbers: numbers || null,
        league,
        stage: stageOf(league),
        unsafe: read.filter((n) => n.unsafe).map((n) => ({ ref: n.ref, noteId: n.id, time: n.time }))
    };
    // Set aside while something bigger is on the page: no clever story about a child who may be hurt.
    reading.patterns = reading.unsafe.length ? [] : patternsOf(reading);
    reading.cross = crossChecks(reading, numbers);
    reading.headline = headline(reading);
    return reading;
}

const themeById = (reading, id) => reading.themes.find((t) => t.id === id) || null;
const worried = (t) => t && t.lastTone === 'worry';
const praised = (t) => t && isGood(t.lastTone);

/**
 * Where the notes and the numbers meet. numbers (all optional):
 *   trials   { count, avg, classAvg, testAvg, classTestAvg, dictAvg, classDictAvg, momentum: { dir, delta } }
 *   stars    { total, recent30, byVirtue: { teamwork, creativity, respect, focus } }
 *   absences30, missedPapers
 */
export function crossChecks(reading, numbers) {
    const out = [];
    if (!numbers) return out;
    const n = reading.firstName;
    const push = (kind, text, themeId = null) => out.push({ kind, text, themeId });
    const { trials, stars, absences30 = 0, missedPapers = 0 } = numbers;
    const gapOf = (paper) => {
        const mine = paper === 'dictation' ? trials?.dictAvg : trials?.testAvg;
        const cls = paper === 'dictation' ? trials?.classDictAvg : trials?.classTestAvg;
        return Number.isFinite(mine) && Number.isFinite(cls) ? mine - cls : null;
    };
    const paperName = (paper) => (paper === 'dictation' ? tr('dictations', 'ορθογραφίες') : tr('tests', 'τεστ'));

    // Learning worries set against the paper that tests that skill.
    reading.themes.filter((t) => worried(t) && themeMeta(t.id).paper).forEach((t) => {
        const paper = themeMeta(t.id).paper;
        const gap = gapOf(paper);
        if (gap == null) return;
        if (gap >= 8) push('disagree', tr(`The notes worry about ${inSentence(t.label)}, yet ${n}'s ${paperName(paper)} run ${Math.round(gap)} points above the class. The trouble may show in free work rather than in prepared papers, or it may already be easing.`,
            `Οι σημειώσεις ανησυχούν για: ${inSentence(t.label)}. Όμως στα γραπτά (${paperName(paper)}) είναι ${Math.round(gap)} μονάδες πάνω από την τάξη. Ίσως η δυσκολία φαίνεται στην ελεύθερη δουλειά ή ήδη περνάει.`), t.id);
        else if (gap <= -8) push('agree', tr(`The ${paperName(paper)} back up the ${inSentence(t.label)} worry: ${Math.round(-gap)} points under the class average.`,
            `Τα γραπτά (${paperName(paper)}) συμφωνούν με την ανησυχία για: ${inSentence(t.label)}. Είναι ${Math.round(-gap)} μονάδες κάτω από τον μέσο όρο.`), t.id);
    });
    ['dictation', 'test'].forEach((paper) => {
        const gap = gapOf(paper);
        const named = reading.themes.some((t) => themeMeta(t.id).paper === paper);
        if (gap != null && gap <= -12 && !named) {
            push('unseen', tr(`${n}'s ${paperName(paper)} sit ${Math.round(-gap)} points under the class, but no note says which part of the language is hard${paper === 'dictation' ? ' (spelling? new words?)' : ' (grammar? reading? writing?)'}.`,
                `Τα γραπτά (${paperName(paper)}) είναι ${Math.round(-gap)} μονάδες κάτω από την τάξη, αλλά καμία σημείωση δεν λέει τι δυσκολεύει${paper === 'dictation' ? ' (ορθογραφία; νέες λέξεις;)' : ' (γραμματική; ανάγνωση; γραφή;)'}.`));
        }
    });

    const mom = trials?.momentum;
    const keen = themeById(reading, 'eager');
    const progress = themeById(reading, 'progress');
    if (mom?.dir === 'down' && (praised(keen) || praised(progress))) {
        push('disagree', tr(`The notes sound upbeat, but the latest papers dropped ${Math.round(Math.abs(mom.delta))} points. The willingness is there; the next step may be how ${n} revises.`,
            `Οι σημειώσεις είναι θετικές, αλλά τα τελευταία γραπτά έπεσαν ${Math.round(Math.abs(mom.delta))} μονάδες. Η διάθεση υπάρχει· το επόμενο βήμα ίσως είναι ο τρόπος που διαβάζει.`));
    }
    if (mom?.dir === 'up' && reading.openThreads.some((t) => themeMeta(t.id).paper)) {
        push('agree', tr(`Marks are climbing (+${Math.round(mom.delta)} points) while a learning worry is still open in the notes. It may be time to write that it is easing.`,
            `Οι βαθμοί ανεβαίνουν (+${Math.round(mom.delta)} μονάδες), ενώ στις σημειώσεις μένει ανοιχτή μια δυσκολία. Ίσως ήρθε η ώρα να γράψεις ότι βελτιώνεται.`));
    }

    const v = stars?.byVirtue || {};
    if (worried(themeById(reading, 'focus')) && (v.focus || 0) >= 3) push('disagree', tr(`Focus is a worry in the notes, yet ${n} has ${v.focus} Focus stars. Note when focus does work: the time, the task or the seat.`,
        `Η προσοχή είναι ανησυχία στις σημειώσεις, όμως υπάρχουν ${v.focus} αστέρια Focus. Γράψε πότε πετυχαίνει: ποια ώρα, ποια άσκηση, ποια θέση.`), 'focus');
    if ((worried(themeById(reading, 'respect')) || worried(themeById(reading, 'chatty'))) && (v.respect || 0) >= 3) {
        push('agree', tr(`${n} still earns Respect stars (${v.respect}) while conduct notes worry. The good moments are there to build on.`,
            `Παρά τις ανησυχίες για τη συμπεριφορά, υπάρχουν ${v.respect} αστέρια Respect. Οι καλές στιγμές είναι εκεί για να χτίσεις πάνω τους.`));
    }
    if (stars && stars.total >= 8) {
        const missing = ['teamwork', 'creativity', 'respect', 'focus'].filter((k) => !v[k]).map((k) => k[0].toUpperCase() + k.slice(1));
        if (missing.length && missing.length < 4) push('unseen', tr(`${n} has ${stars.total} stars but none for ${missing.join(' or ')} yet.`, `${stars.total} αστέρια ως τώρα, αλλά κανένα για ${missing.join(' ή ')}.`));
    }
    if (stars && stars.recent30 === 0) push('unseen', tr(`No stars for ${n} in the last 30 days.`, 'Κανένα αστέρι τις τελευταίες 30 μέρες.'));

    if (absences30 >= 3 && !themeById(reading, 'late')) push('unseen', tr(`${absences30} absences in the last 30 days, and no note about them yet.`, `${absences30} απουσίες τις τελευταίες 30 μέρες και καμία σημείωση γι' αυτές.`));
    if (missedPapers >= 2) push('unseen', tr(`${missedPapers} papers the class sat still have no mark for ${n}.`, `Λείπει ο βαθμός από ${missedPapers} γραπτά που έκανε η τάξη.`));
    if (reading.daysSinceNote != null && reading.daysSinceNote >= 21 && ((stars?.recent30 || 0) > 0 || (trials?.count || 0) > 0)) {
        push('quiet', tr(`The chronicle has been quiet for ${reading.daysSinceNote} days while ${n} kept working. A short note brings the reading up to date.`,
            `Δεν έχει γραφτεί τίποτα εδώ και ${reading.daysSinceNote} μέρες, ενώ η δουλειά συνεχίζεται. Μια μικρή σημείωση ενημερώνει την ανάγνωση.`));
    }
    return out;
}

function listText(items) {
    if (items.length <= 1) return items.join('');
    return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function headline(reading) {
    const n = reading.firstName;
    if (!reading.noteCount) return tr(`No notes for ${n} yet. The Oracle reads what you write, so a few honest lines go a long way.`, 'Δεν υπάρχουν σημειώσεις ακόμη. Το Oracle διαβάζει ό,τι γράφεις, οπότε λίγες ειλικρινείς γραμμές κάνουν μεγάλη διαφορά.');
    if (reading.unsafe.length) return tr('One of these notes needs you before anything else on this page.', 'Μία από αυτές τις σημειώσεις σε χρειάζεται πριν από οτιδήποτε άλλο εδώ.');
    const top = reading.themes.filter((t) => !t.sensitive).slice(0, 3).map((t) => inSentence(t.label));
    const open = reading.openThreads[0];
    const bright = reading.brightSpots[0];
    const count = reading.noteCount;
    const parts = [tr(`${count} note${count === 1 ? '' : 's'} read${top.length ? `, mostly about ${listText(top)}` : ''}.`,
        `${count === 1 ? '1 σημείωση' : `${count} σημειώσεις`}${top.length ? `, κυρίως για: ${top.join(', ')}` : ''}.`)];
    if (open) parts.push(tr(`The thread to pick up: ${inSentence(open.label)} (${inSentence(trendLabel(open.trend))}).`, `Από εδώ συνεχίζεις: ${inSentence(open.label)} (${inSentence(trendLabel(open.trend))}).`));
    if (bright) parts.push(bright.trend === 'easing' ? tr(`Getting better: ${inSentence(bright.label)}.`, `Βελτιώνεται: ${inSentence(bright.label)}.`) : tr(`Brightest spot: ${inSentence(bright.label)}.`, `Πιο φωτεινό σημείο: ${inSentence(bright.label)}.`));
    if (!reading.themes.length) parts.push(tr('The notes do not name a skill or habit yet, so the counsels will have little to hold on to.', 'Οι σημειώσεις δεν αναφέρουν ακόμη κάποια δεξιότητα ή συνήθεια, οπότε οι συμβουλές δεν έχουν πού να στηριχτούν.'));
    return parts.join(' ');
}

// ---------------------------------------------------------------- AI brief and cache key

const fmtDay = (time) => (time == null ? '?' : new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));

const OUTCOME_TEXT = {
    helping: 'later notes sound better',
    'not-yet': 'later notes still worry',
    unclear: 'later notes are mixed',
    'no-word-yet': 'no later note yet'
};

/** The Greek classroom words an AI could misread, in one compact line. */
export function glossaryLine() {
    return GREEK_GLOSSARY.map(([el, en]) => `${el} = ${en}`).join('; ');
}

/**
 * The brief the AI counsels read: numbered notes in the teacher's own words (the most recent
 * when there are many), the reading, and the numbers. For a parent summary, notes about home,
 * health, support needs or anxiety are left out entirely.
 */
export function oracleBrief(reading, { audience = 'teacher', league = '', ageGroup = '', heroClass = '', oaths = [], maxNotes = 36, maxNoteChars = 420 } = {}) {
    const forParent = audience === 'parent';
    // This is the outbound boundary. Whitelist the source notes before *any* derived
    // output (actions, classmates, interests, dates, trends and counts). Keep local refs
    // unchanged so citations still open the right note when an earlier one was private.
    const allowed = reading.notes.filter((note) => !note.unsafe &&
        !(forParent && note.themes.some((t) => SENSITIVE_THEMES.has(t.id))));
    if (allowed.length !== reading.notes.length) {
        reading = assembleReading(allowed, { name: reading.firstName, classmates: reading.people.map((p) => ({ id: p.id, name: p.first })),
            numbers: reading.numbers, league: reading.league, now: reading.asOf });
    }
    const n = reading.firstName;
    const lines = [];
    lines.push(`HERO: ${n}${league ? ` · Quest League ${league}` : ''}${ageGroup ? ` (age ${ageGroup})` : ''}${heroClass ? ` · hero class ${heroClass}` : ''}`);
    if (!forParent && reading.stage) lines.push(`THIS AGE: ${reading.stage.can} Still early to expect: ${reading.stage.notYet} Weigh every worry against this.`);
    if (reading.span) lines.push(`CHRONICLE: ${reading.noteCount} notes from ${fmtDay(reading.span.from)} to ${fmtDay(reading.span.to)}; last note ${reading.daysSinceNote === 0 ? 'today' : reading.daysSinceNote === 1 ? 'yesterday' : `${reading.daysSinceNote} days ago`}; tone: ${reading.tone.good} encouraging, ${reading.tone.worry} worried, ${reading.tone.mixed} mixed.`);
    else lines.push('CHRONICLE: no notes yet.');

    const kept = reading.notes.slice(-maxNotes);
    if (kept.length) {
        if (kept.length < reading.notes.length) lines.push(`(${reading.notes.length - kept.length} older notes not shown; their themes are counted below.)`);
        lines.push('', 'TEACHER\'S NOTES (oldest first, in the teacher\'s words):');
        kept.forEach((note) => {
            const who = note.source === 'oath' ? ' · a kept Ember Oath' : note.source === 'office' ? ' · school office' : '';
            lines.push(`[${note.ref}] ${fmtDay(note.time)} · ${note.category}${who}: ${clip(note.text, maxNoteChars)}`);
        });
    }

    const visible = (t) => !(forParent && t.sensitive);
    const shownThemes = reading.themes.filter(visible);
    if (shownThemes.length) {
        lines.push('', `THEMES THE NOTES RETURN TO (automatic reading of Greek and English; the teacher's corrections included; trust the note text over it):`);
        shownThemes.slice(0, 12).forEach((t) => {
            const mentions = t.mentions;
            const latest = mentions[mentions.length - 1];
            const how = [t.lastIntensity >= 3 ? 'said very strongly' : t.lastIntensity === 2 ? 'said strongly' : '', t.pattern === 'trait' ? 'a pattern' : t.pattern === 'incident' ? 'a one-off' : '',
                t.readBy === 'teacher' ? 'set by the teacher' : ''].filter(Boolean).join(', ');
            lines.push(`- ${t.label}: ${TREND_LABEL[t.trend]}${how ? ` (${how})` : ''}; ${mentions.length} note${mentions.length === 1 ? '' : 's'} (${mentions.map((m) => m.ref).join(', ')})${forParent ? '' : `; latest [${latest.ref}] "${latest.quote}"`}${t.sensitive ? ' (private background)' : ''}`);
        });
    }
    const open = reading.openThreads.filter(visible);
    if (open.length) lines.push(`OPEN THREADS, most pressing first: ${open.slice(0, 4).map((t) => t.label).join('; ')}`);
    if (!forParent) {
        const slips = open.flatMap((t) => t.facets.map((f) => `${f.label} [${f.ref}]${stillGrowing(reading.league, t.id, [f.id]) ? ' (often still growing at this age)' : ''}: ${f.why}`));
        if (slips.length) lines.push('EXACT LANGUAGE POINTS THE NOTES NAME (teach these, not the whole skill):', ...slips.slice(0, 6).map((x) => `- ${x}`));
        if (reading.patterns.length) lines.push('ONE POSSIBILITY THE NOTES SUGGEST TOGETHER (a hypothesis to test, not a finding):', ...reading.patterns.map((p) => `- ${p.title}. ${p.text} Test: ${p.test}`));
    }
    const bright = reading.brightSpots.filter(visible);
    if (bright.length) lines.push(`BRIGHT SPOTS: ${bright.slice(0, 4).map((t) => t.label).join('; ')}`);
    if (!forParent && reading.tried.length) {
        lines.push('ALREADY TRIED BY THE TEACHER:');
        reading.tried.slice(-6).forEach((t) => lines.push(`- [${t.ref}] "${t.text}" → ${OUTCOME_TEXT[t.outcome]}`));
    }
    if (!forParent && reading.people.length) {
        lines.push(`CLASSMATES WRITTEN ABOUT WITH ${n.toUpperCase()}: ${reading.people.slice(0, 5).map((p) => `${p.first} (${p.friction > p.warm ? 'friction' : p.warm ? 'works well together' : 'named together'})`).join('; ')}`);
    }
    if (reading.passions.length) lines.push(`PASSIONS FOUND IN THE NOTES: ${reading.passions.map((p) => p.label).join(', ')}`);
    if (!forParent && reading.gaps.length) lines.push(`NOT IN THE NOTES YET: ${reading.gaps.map((g) => g.label).join(', ')}`);
    if (!forParent && reading.balance !== 'balanced') lines.push(`BALANCE: the notes so far are ${reading.balance === 'only-worries' ? 'only worries, with no strength written down' : 'only praise, with no worry written down'}.`);
    if (!forParent && reading.notes.some((note) => note.lang && note.lang !== 'en')) {
        lines.push(`GREEK TEACHER WORDS (the notes mix Greek, English and Greeklish): ${glossaryLine()}`);
    }

    const safeText = (text) => !readSharedNote({ text }).unsafe;
    const num = reading.numbers;
    if (num) {
        lines.push('', 'NUMBERS FROM THE APP:');
        const t = num.trials;
        const pct = (v) => (Number.isFinite(v) ? `${Math.round(v)}%` : 'n/a');
        if (t && t.count) {
            lines.push(`- Papers: ${t.count} marked; overall ${pct(t.avg)} (class ${pct(t.classAvg)}); tests ${pct(t.testAvg)} (class ${pct(t.classTestAvg)}); dictations ${pct(t.dictAvg)} (class ${pct(t.classDictAvg)}); momentum ${t.momentum ? `${t.momentum.dir} (${t.momentum.delta >= 0 ? '+' : ''}${Math.round(t.momentum.delta)} points)` : 'not enough papers'}.`);
            if (t.recent?.length) lines.push(`- Latest papers: ${t.recent.join('; ')}`);
        } else lines.push('- Papers: none marked yet.');
        if (num.stars) {
            const v = num.stars.byVirtue || {};
            lines.push(`- Stars this year: ${num.stars.total} (last 30 days ${num.stars.recent30}); Teamwork ${v.teamwork || 0}, Creativity ${v.creativity || 0}, Respect ${v.respect || 0}, Focus ${v.focus || 0}.`);
            const words = forParent ? [] : (num.stars.recentNotes || []).filter(safeText);
            if (words.length) lines.push(`- Words written with recent stars: ${words.join('; ')}`);
        }
        if (!forParent) lines.push(`- Absences in the last 30 days: ${num.absences30 || 0}. Papers with no mark yet: ${num.missedPapers || 0}.`);
    }
    if (!forParent && reading.cross.length) {
        lines.push('', 'WHERE NOTES AND NUMBERS MEET:');
        reading.cross.forEach((c) => lines.push(`- (${c.kind}) ${c.text}`));
    }
    const visibleOaths = oaths.filter((o) => safeText(o.text) && safeText(o.reflection?.helped));
    if (visibleOaths.length) {
        lines.push('', 'EMBER OATHS (personal promises, not grades):');
        visibleOaths.slice(-6).forEach((o) => lines.push(`- ${o.status}: "${clip(o.text, 160)}"${!forParent && o.reflection?.helped ? ` · what helped: ${clip(o.reflection.helped, 120)}` : ''}`));
    }
    return lines.join('\n');
}

/**
 * Changes whenever a note is added, edited, corrected by the teacher or read by the AI round,
 * when the numbers move, or when the reader itself is improved (READER_VERSION).
 */
export function readingFingerprint(reading, extra = '') {
    const notes = reading.notes.map((n) => `${n.id || n.ref}:${hashText(n.text)}${n.aiKey ? `~${n.aiKey}` : ''}${n.fixKey ? `~${hashText(n.fixKey)}` : ''}`).join('|');
    const num = reading.numbers;
    const numKey = num ? [num.trials?.count || 0, Math.round(num.trials?.avg || 0), num.stars?.total || 0, num.absences30 || 0].join('.') : '';
    return hashText(`r${READER_VERSION}#${notes}#${numKey}#${extra}`);
}
