// Dev-only sample class shared by class-greenhouse-preview.html and hero-chronicle-preview.html.
// Made-up children, stars, papers and notes. Nothing is read from or written to Firebase.
//   ?data=full|big|sparse|empty   &plan=elite|pro|starter
import { setAdviceLanguage } from '../features/adviceLanguage.mjs';
import * as state from '../state.js';
import { applySubscriptionPreview } from '../utils/subscription.js';

export const params = new URLSearchParams(location.search);
const big = params.get('data') === 'big'; // a class of 28
const kind = big ? 'full' : params.get('data') || 'full';
const DAY = 86400000;

// The page always lives on the same lesson day, so pictures can be compared.
const RealDate = Date;
const shift = new RealDate(2026, 10, 26, 17, 30).getTime() - RealDate.now();
window.Date = class extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
    static now() { return RealDate.now() + shift; }
};

const stamp = (ms) => ({ seconds: Math.floor(ms / 1000), toMillis: () => ms, toDate: () => new RealDate(ms) });
const dayMs = (n) => { const d = new Date(); d.setHours(17, 0, 0, 0); return d.getTime() - n * DAY; };
const iso = (ms) => { const d = new RealDate(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const face = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${i * 47} 62% 78%)"/><path d="M8 64q24-34 48 0z" fill="hsl(${i * 47 + 40} 55% 46%)"/><circle cx="32" cy="29" r="15" fill="${['#f6cfae', '#d9a27a', '#a8744f', '#f1c49c'][i % 4]}"/><path d="M16 27q2-18 16-18t16 18q-8-8-16-8t-16 8z" fill="${['#3b2418', '#8a4b20', '#20160f', '#c98f3a'][i % 4]}"/><circle cx="27" cy="30" r="1.800"/><circle cx="37" cy="30" r="1.800"/><path d="M27 35q5 5 10 0" fill="none" stroke="#7a3b2a" stroke-width="1.800"/></svg>`)}`;

// id, name, hero class, stars a lesson, papers level, lessons missed (counting back from the last)
const PEOPLE = [
    ['maria', 'Maria Papadopoulou', 'Patron', 3, 93, []],
    ['nikos', 'Nikos Georgiou', 'Guardian', 2, 58, []],
    ['eleni', 'Eleni Dimitriou', 'Sage', 0.3, 91, [4]],
    ['thiseas', 'Θησέας Παπακωνσταντίνου', 'Nomad', 0.4, 64, []],
    ['valentina', 'Valentina Gourai', 'Weaver', 2.4, 84, [6]],
    ['zisimos', 'Zisimos Dimakopoulos', 'Paladin', 0.2, 41, [0, 1, 5]],
    ['alexandros', 'Alexandros-Panagiotis Konstantinidis', 'Artificer', 1.4, 76, []],
    ['sofia', 'Sofia Lazarou', 'Scholar', 2.6, 88, []],
    ['yannis', 'Yannis Kostas', '', 1.2, 70, [3]],
    ['danae', 'Danae Vasiliou', 'Sage', 1.6, 47, []],
    ['petros', 'Petros Alexiou', 'Nomad', 0.8, 72, [0]],
    ['iris', 'Iris Markou', 'Patron', 1.5, 79, []]
];

const NOTES = [
    ['maria', 25, 'Social', 'Maria helped Eleni with the reading task and stayed kind and patient the whole time.'],
    ['maria', 9, 'Academic', 'Reads beautifully now and loves books. Finished first and helped the others.'],
    ['nikos', 33, 'Academic', 'Spelling is hard for him: writes words the way they sound.'],
    ['nikos', 18, 'Academic', 'Again many spelling mistakes in the dictation. I gave him the word list two days earlier.'],
    ['nikos', 4, 'Academic', 'Spelling a little better this week, he checked his work before handing it in. He talks about football all the time.'],
    ['eleni', 30, 'Behavior', 'Very shy, she never raises her hand even when she knows the answer.'],
    ['eleni', 12, 'Social', 'Quiet again in pair work. I paired her with Maria and she spoke in full sentences.'],
    ['thiseas', 28, 'Behavior', 'ΠΟΛΥ ΖΩΗΡΟΣ σήμερα, δεν κάθεται στη θέση του.'],
    ['thiseas', 15, 'Behavior', 'Μιλάει συνέχεια με τον Zisimos και δεν προσέχει. Τον έβαλα να μοιράσει τα φυλλάδια και ηρέμησε.'],
    ['thiseas', 5, 'Behavior', 'Πολύ ζωηρός πάλι, αλλά στο παιχνίδι λέξεων ήταν ο πρώτος. Λατρεύει το ποδόσφαιρο.'],
    ['zisimos', 26, 'Behavior', 'Forgot his workbook again and the homework was not done.'],
    ['zisimos', 24, 'Social', 'Argued with Θησέας over a seat. We talked and they shook hands.'],
    ['danae', 20, 'Academic', 'Spelling and dictation are difficult. She studies a lot at home and gets upset with the mark.'],
    ['danae', 6, 'Goals', 'We agreed on five words a day. She was proud to show me her notebook.'],
    ['sofia', 11, 'General', 'Sofia draws wonderful pictures for her new words. Always eager to speak English.'],
    ['alexandros', 16, 'Academic', 'Mixes up the present simple and the present continuous.'],
    ['iris', 8, 'General', 'New to our school this month. Settling in, she still follows what the others do.'],
    ['alexandros', 6, 'Academic', 'He writes "he go" and "she play" every time. Speaks a lot though, always the first to answer!'],
    ['petros', 10, 'Academic', 'Ξεχνάει το -s στο γ ενικό όταν γράφει, "he like football".'],
    ['petros', 3, 'Behavior', 'Μιλάει και πειράζει τους άλλους όταν έχουμε γράψιμο.'],
    ['yannis', 7, 'Academic', 'Διαβάζει σωστά αλλά δεν καταλαβαίνει τι διάβασε. Στα τεστ παγώνει.']
];
// ?safe=1: a made-up note that is bigger than a lesson move, to look at the calm card.
if (params.has('safe')) NOTES.push(['iris', 1, 'General', 'She told me she is afraid to go home.']);

export function seedSample() {
    if (params.has('lang')) {
        localStorage.setItem('gcq_advice_language', params.get('lang'));
        setAdviceLanguage(params.get('lang'));
    }
    // Served without the stand-ins, a press here could reach the live school: stop.
    if (!document.querySelector('meta[http-equiv="Content-Security-Policy"][content*="connect-src"]')) {
        document.body.textContent = 'Open this page with: npx vite --config previews/greenhouse-chronicle-preview.vite.mjs';
        throw new Error('preview needs greenhouse-chronicle-preview.vite.mjs');
    }
    const tier = params.get('plan') || 'elite';
    applySubscriptionPreview({ tier });
    const people = kind === 'empty' ? [] : kind === 'sparse' ? PEOPLE.slice(0, 5) : big ? [...PEOPLE, ...PEOPLE.map((p, i) => [`${p[0]}2`, ['Orestis', 'Χρυσάνθη', 'Fenia', 'Stathis', 'Μυρτώ', 'Aris', 'Κωνσταντίνος', 'Lydia', 'Marios', 'Nefeli', 'Odysseas', 'Phaedra'][i] + ' Test', p[2], (p[3] + 0.8) % 3, 100 - p[4] / 3, []]), ...PEOPLE.slice(4, 8).map((p, i) => [`${p[0]}3`, `${['Rea', 'Sotiris', 'Thalia', 'Vangelis'][i]} Test`, '', p[3], p[4], []])] : PEOPLE;
    const cls = { id: 'c1', name: 'The Small Dodos', logo: '🦤', questLevel: 'Junior A', timeStart: '16:30', timeEnd: '18:00', scheduleDays: ['1', '4'], createdBy: { uid: 't1', name: 'Mr. Nasos' } };
    state.setAllSchoolYears([{ id: '2026-2027', startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
    state.setSchoolYearState({ activeYearKey: '2026-2027' });
    state.set('currentUserId', 't1');
    state.set('currentUserRole', 'teacher');
    state.set('currentTeacherName', 'Mr. Nasos');
    state.set('hasLoadedHeroChronicleNotes', true); // keeps the live listener off this page
    state.setAllSchoolClasses([cls]);
    state.setAllTeachersClasses([cls]);
    state.setGlobalSelectedClass?.('c1');
    const students = people.map(([id, name, heroClass], i) => ({ id, name, heroClass, classId: 'c1', avatar: i % 4 === 3 ? '' : face(i) }));
    state.setAllStudents(students);

    const lessons = kind === 'sparse' ? [3, 0] : [38, 35, 31, 28, 24, 21, 17, 14, 10, 7, 3, 0];
    const virtues = ['teamwork', 'creativity', 'respect', 'focus'];
    const awards = [];
    const absences = [];
    const trials = [];
    people.forEach(([id, , , rate, level, missed], p) => {
        lessons.forEach((ago, l) => {
            const fromEnd = lessons.length - 1 - l;
            if (kind === 'full' && missed.includes(fromEnd)) { absences.push({ id: `ab-${id}-${l}`, studentId: id, classId: 'c1', date: iso(dayMs(ago)), createdAt: stamp(dayMs(ago)) }); return; }
            const wobble = ((p * 7 + l * 5) % 10) / 10;
            const stars = Math.floor(rate + wobble);
            if (id === 'eleni' && fromEnd < 4) return;
            if (stars > 0) awards.push({ id: `aw-${id}-${l}`, studentId: id, classId: 'c1', teacherId: 't1', stars, reason: virtues[(p + l + (l % 3 === 0 ? 0 : 1)) % (p % 3 === 0 ? 2 : 4)], date: iso(dayMs(ago)), createdAt: stamp(dayMs(ago)) });
        });
        if (kind !== 'full') return;
        [['Unit 1', 'test', 36], ['Animals', 'dictation', 29], ['Unit 2', 'test', 22], ['At school', 'dictation', 15], ['Unit 3', 'test', 8], ['Winter words', 'dictation', 3]].forEach(([title, type, ago], t) => {
            if (id === 'petros' && t === 5) return;
            const pct = Math.max(12, Math.min(100, level + ((p * 5 + t * 7) % 11) - 5 - (type === 'dictation' ? (level < 65 ? 14 : 3) : 0)));
            trials.push({ id: `tr-${id}-${t}`, studentId: id, classId: 'c1', type, title, date: iso(dayMs(ago)), scoreNumeric: pct, maxScore: 100, createdAt: stamp(dayMs(ago)) });
        });
    });
    state.setAllAwardLogs(awards);
    state.setAllAttendanceRecords(absences);
    state.set('allWrittenScores', trials);
    const notes = NOTES.filter(([id]) => students.some((s) => s.id === id)).filter((_, i) => kind === 'full' || i === 2)
        .map(([studentId, ago, category, noteText], i) => ({ id: `n${i}`, studentId, teacherId: 't1', category, noteText, createdAt: stamp(dayMs(ago)) }));
    state.setAllHeroChronicleNotes(notes);
    state.set('allEmberOaths', []);
    return { students, notes, stamp };
}

// What a finished AI page looks like (made up here; no AI is called on these pages).
export const ALMANAC_PAGE = `### Lesson 1
- **Warm-up**: football words on mini whiteboards, five minutes. Nikos and Θησέας both love it.
- **Main move**: Look, say, cover, write, check with eight winter words. Dictations sit under the tests.
- **Who to watch**: Eleni answers second, after a rehearsal with Maria. Zisimos gets a two-minute welcome back.
- **Close**: three words on an exit slip.

### Lesson 2
- **Warm-up**: Sofia's word pictures, the class guesses.
- **Main move**: one task in three layers, so Danae and Valentina both finish something they are proud of.

### Why this plan
- Two children need spelling help in your notes, and dictations agree.
- Three children have gone several lessons without a star.`;

export const ORACLE_PAGE = `### What your notes are telling you
- Nikos writes words the way they sound, and it has happened in more than one dictation [N1, N2].
- The word list you gave him early seems to help: his last note is brighter [N3].

### Moves for the next lessons
- **Look, say, cover, write, check**: five words at the start of the lesson, with the sound chunks underlined. Say: "Which part is tricky?"
- **Football sentences**: he writes one sentence a day about a match, then checks one word in it.

### You'll know it is working when
- He finds one of his own mistakes before you do.
- The next dictation has fewer sound spellings.`;
