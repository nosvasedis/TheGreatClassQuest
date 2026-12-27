// features/chroniclePatterns.mjs
// What several notes say together that no single note says. "Rushes" and "finishes early, bored"
// are two worries on paper and one likely story: the work is too easy. Each pattern offers ONE
// possibility, a small way to test it and what to do if it holds. It never names a condition.
//
//   when(has)   has(id) = an open worry, has.good(id) = a strength, has.any(id), has.facet(id),
//               has.num = the numbers of features/chronicleReadingCore.mjs (may be null)
//   weight      which one is shown first when several fit
//
// Pure: no DOM. Tested in tests/chronicle-pedagogy.test.mjs.

import { tr } from './adviceLanguage.mjs';

const under = (num, points) => {
    const t = num?.trials;
    return Number.isFinite(t?.avg) && Number.isFinite(t?.classAvg) && t.avg - t.classAvg <= -points;
};
const over = (num, points) => {
    const t = num?.trials;
    return Number.isFinite(t?.avg) && Number.isFinite(t?.classAvg) && t.avg - t.classAvg >= points;
};

export const PATTERNS = [
    { id: 'too-easy', weight: 9, when: (h) => ['chatty', 'energetic', 'careless', 'clowning', 'focus', 'effort'].some((id) => h(id)) && (h.good('ahead') || over(h.num, 12)),
        title: ['The work may be too easy', 'Ίσως η δουλειά είναι πολύ εύκολη'],
        text: ['The restless moments sit beside strong work. A mind that has finished looks for something else to do.', 'Οι ανήσυχες στιγμές είναι δίπλα σε δυνατή δουλειά. Ένα μυαλό που τελείωσε ψάχνει κάτι άλλο να κάνει.'],
        test: ['For two lessons, start with the harder task instead of adding it at the end.', 'Για δύο μαθήματα, ξεκίνα από τη δύσκολη άσκηση αντί να τη δίνεις στο τέλος.'] },
    { id: 'hiding-hard', weight: 8, when: (h) => ['chatty', 'energetic', 'clowning', 'rules', 'respect'].some((id) => h(id)) && (['spelling', 'reading', 'writing', 'listening', 'grammar', 'vocabulary'].some((id) => h(id)) || under(h.num, 10)) && !h.good('ahead'),
        title: ['The behaviour may be covering a hard page', 'Η συμπεριφορά ίσως κρύβει μια δύσκολη σελίδα'],
        text: ['The notes hold both a behaviour worry and a language worry. For a child, "naughty" can feel safer than "I can\'t".', 'Οι σημειώσεις έχουν και συμπεριφορά και δυσκολία στη γλώσσα. Για ένα παιδί, το «άτακτο» είναι καμιά φορά πιο ασφαλές από το «δεν μπορώ».'],
        test: ['Make the first task one the child can surely do. Does the behaviour change?', 'Κάνε την πρώτη άσκηση κάτι που σίγουρα μπορεί. Αλλάζει η συμπεριφορά;'] },
    { id: 'fear-of-wrong', weight: 8, when: (h) => [h('shy'), h('worry'), h('selftalk'), h('greek') || h('speaking')].filter(Boolean).length >= 2,
        title: ['Fear of being wrong may be louder than the English', 'Ο φόβος του λάθους ίσως είναι πιο δυνατός από τα αγγλικά'],
        text: ['Quiet, worried and "I can\'t" often share one root: a mistake in front of others.', 'Η σιωπή, το άγχος και το «δεν μπορώ» έχουν συχνά την ίδια ρίζα: ένα λάθος μπροστά στους άλλους.'],
        test: ['For two weeks, only answers that were rehearsed with a partner. Count how often the child speaks.', 'Για δύο εβδομάδες, μόνο απαντήσεις που έγιναν πρώτα πρόβα με ζευγάρι. Μέτρα πόσες φορές μιλάει.'] },
    { id: 'speaks-not-writes', weight: 7, when: (h) => (h.good('speaking') || h.good('listening') || h.good('eager')) && [h('spelling'), h('reading'), h('writing')].filter(Boolean).length >= 1,
        title: ['Strong by ear, held back by the page', 'Δυνατό στο αυτί, το σταματάει το χαρτί'],
        text: ['The spoken English is ahead of the written. The knowledge is there; the letters are the bottleneck.', 'Τα προφορικά είναι μπροστά από τα γραπτά. Η γνώση υπάρχει· εκεί που στενεύει ο δρόμος είναι τα γράμματα.'],
        test: ['Ask for one answer out loud and the same one on paper. Compare them.', 'Ζήτα μία απάντηση προφορικά και την ίδια γραπτά. Σύγκρινέ τες.'],
        help: ['If the gap stays wide for many months, and Greek reading or spelling is hard as well, describe what you see to the family. They can ask the school about an assessment.', 'Αν η διαφορά μένει μεγάλη για πολλούς μήνες, και δυσκολεύουν και τα ελληνικά, περίγραψε στην οικογένεια τι βλέπεις. Μπορούν να ρωτήσουν το σχολείο για μια αξιολόγηση.'] },
    { id: 'letters-heavy', weight: 7, when: (h) => h('spelling') && h('reading') && !h.good('speaking') && !h.good('listening'),
        title: ['The letters themselves may be the heavy part', 'Ίσως το βαρύ κομμάτι είναι τα ίδια τα γράμματα'],
        text: ['Reading and spelling are both in the notes. They lean on the same skill: linking sounds to letter patterns.', 'Στις σημειώσεις υπάρχουν και ανάγνωση και ορθογραφία. Στηρίζονται στο ίδιο πράγμα: ήχοι και μοτίβα γραμμάτων.'],
        test: ['Ten minutes of sound chunks, twice a week, for a month. Then the same short dictation again.', 'Δέκα λεπτά με ηχητικά μοτίβα, δύο φορές την εβδομάδα, για έναν μήνα. Μετά ξανά η ίδια μικρή ορθογραφία.'],
        help: ['If little moves after a term, and Greek is hard too, describe it to the family without naming a cause.', 'Αν σε ένα τρίμηνο δεν αλλάξει κάτι, και δυσκολεύουν και τα ελληνικά, περίγραψέ το στην οικογένεια χωρίς να ονομάσεις αιτία.'] },
    { id: 'home-rhythm', weight: 6, when: (h) => [h('homework'), h('materials'), h('late'), h('tired'), h('organisation'), h('attendance')].filter(Boolean).length >= 2,
        title: ['The week at home may be too full', 'Ίσως η εβδομάδα στο σπίτι είναι πολύ γεμάτη'],
        text: ['Homework, books, lateness and tiredness together speak about a programme more than about willingness.', 'Εργασίες, βιβλία, καθυστερήσεις και κούραση μαζί μιλούν για το πρόγραμμα περισσότερο παρά για τη διάθεση.'],
        test: ['Ask the family one question: "Which day is English homework easiest?" Give the work for that day.', 'Κάνε στην οικογένεια μία ερώτηση: «Ποια μέρα βολεύει για τα αγγλικά;» Και δώσε τη δουλειά για εκείνη τη μέρα.'] },
    { id: 'after-a-change', weight: 9, when: (h) => (h.any('home') || h.any('newcomer')) && ['focus', 'homework', 'temper', 'worry', 'isolated', 'effort', 'energetic', 'shy'].some((id) => h(id)),
        title: ['A change in life may be speaking', 'Ίσως μιλάει μια αλλαγή στη ζωή του παιδιού'],
        text: ['A worry in class came together with a change you wrote down. Children often show it weeks later.', 'Μια ανησυχία στην τάξη ήρθε μαζί με μια αλλαγή που έγραψες. Τα παιδιά συχνά το δείχνουν εβδομάδες μετά.'],
        test: ['Keep the routine the same and lower one demand for two weeks. Do not ask about it.', 'Κράτα ίδια τη ρουτίνα και χαμήλωσε μία απαίτηση για δύο εβδομάδες. Μη ρωτήσεις γι\' αυτό.'] },
    { id: 'lonely-anger', weight: 8, when: (h) => (h('isolated') && ['conflict', 'temper', 'bossy', 'clowning', 'worry'].some((id) => h(id))),
        title: ['Wants to belong, and does not know how', 'Θέλει να ανήκει και δεν ξέρει πώς'],
        text: ['Being alone and rough or sad moments appear together. The missing piece may be a way into the group.', 'Η μοναξιά εμφανίζεται μαζί με δύσκολες ή λυπημένες στιγμές. Αυτό που λείπει ίσως είναι ένας δρόμος προς την ομάδα.'],
        test: ['One shared job with one kind classmate, three lessons running.', 'Μία κοινή δουλειά με ένα καλόκαρδο παιδί, για τρία μαθήματα στη σειρά.'] },
    { id: 'leader-without-job', weight: 6, when: (h) => (h('bossy') || h('chatty') || h('energetic')) && (h.good('leader') || h.good('helper') || h.good('creative')),
        title: ['A leader looking for a job', 'Ένας αρχηγός που ψάχνει δουλειά'],
        text: ['The same energy that disturbs also helps, leads or creates, by your own notes.', 'Η ίδια ενέργεια που ενοχλεί, κατά τις δικές σου σημειώσεις, βοηθάει, οδηγεί ή δημιουργεί.'],
        test: ['Give a real responsibility at the START of the lesson, not as a reward at the end.', 'Δώσε μια πραγματική ευθύνη στην ΑΡΧΗ του μαθήματος, όχι ως ανταμοιβή στο τέλος.'] },
    { id: 'knows-freezes', weight: 7, when: (h) => h('worry') && (h.facet('test-nerves') || h.good('speaking') || h.good('attentive') || h.good('diligent')) && !over(h.num, 8),
        title: ['Knows it, and freezes on the day', 'Το ξέρει και παγώνει την ημέρα του τεστ'],
        text: ['The notes praise or worry in class one way, and the test moment tells another story.', 'Στην τάξη οι σημειώσεις λένε ένα πράγμα και η στιγμή του τεστ άλλο.'],
        test: ['One short paper without a mark, a lesson before the real one. Compare the two.', 'Ένα μικρό γραπτό χωρίς βαθμό, ένα μάθημα πριν το κανονικό. Σύγκρινε τα δύο.'] },
    { id: 'quiet-worker', weight: 5, when: (h) => h('shy') && (h.good('diligent') || h.good('attentive') || over(h.num, 5)),
        title: ['Learning quietly, and learning well', 'Μαθαίνει ήσυχα και μαθαίνει καλά'],
        text: ['Silence here is not a gap in the English. The work shows it.', 'Η σιωπή εδώ δεν είναι κενό στα αγγλικά. Το δείχνει η δουλειά.'],
        test: ['Offer another stage: a recorded message, a written answer read by a partner.', 'Δώσε άλλη σκηνή: ένα ηχογραφημένο μήνυμα, μια γραπτή απάντηση που τη διαβάζει το ζευγάρι.'] },
    { id: 'memory-not-use', weight: 5, when: (h) => h.facet('rote') || (h('vocabulary') && h('homework') === false && h.good('diligent')),
        title: ['Studies hard, with a method that fades', 'Διαβάζει πολύ, με τρόπο που ξεθωριάζει'],
        text: ['The effort is real. What is missing is meeting the words again and using them.', 'Η προσπάθεια είναι αληθινή. Λείπει η νέα συνάντηση με τις λέξεις και η χρήση τους.'],
        test: ['Five old words at the start of each lesson for two weeks. Do more come back?', 'Πέντε παλιές λέξεις στην αρχή κάθε μαθήματος για δύο εβδομάδες. Επιστρέφουν περισσότερες;'] }
];

/** The patterns that fit one reading (features/chronicleReadingCore.mjs), strongest first, two at most. */
export function patternsOf(reading, max = 2) {
    const last = new Map(reading.themes.map((t) => [t.id, t.lastTone]));
    const facets = new Set(reading.themes.flatMap((t) => (t.facets || []).map((f) => f.id)));
    const has = (id) => last.get(id) === 'worry';
    has.good = (id) => last.get(id) === 'strength' || last.get(id) === 'better';
    has.any = (id) => last.has(id);
    has.facet = (id) => facets.has(id);
    has.num = reading.numbers || null;
    return PATTERNS.filter((p) => p.when(has)).sort((a, b) => b.weight - a.weight).slice(0, max)
        .map((p) => ({ id: p.id, title: tr(...p.title), text: tr(...p.text), test: tr(...p.test), help: p.help ? tr(...p.help) : '' }));
}
