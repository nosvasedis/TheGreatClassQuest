// Scholar's Folio preview: the real window with made-up children, no Firebase.
// /scholars-folio-preview.html?who=maria|new|tiny|tinynum|words|long|greek|one|nomarks[&tab=trials|seals|oracle][&tier=starter][&answer=1][&shot=1]
import * as state from '../state.js';
import * as utils from '../utils.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { studentAnalyticsModalHTML } from '../templates/modals/studentAnalytics.js';
import { buildSealBook } from '../features/heroSealsCore.mjs';
import * as folio from '../ui/modals/studentAnalytics.js';

document.body.insertAdjacentHTML('beforeend', studentAnalyticsModalHTML);
const params = new URLSearchParams(location.search);
applySubscriptionPreview({ tier: params.get('tier') || 'elite' });
if (params.has('shot')) document.body.classList.add('pv-shot');

const face = (bg, fur) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><circle cx="50" cy="58" r="30" fill="${fur}"/><ellipse cx="26" cy="40" rx="10" ry="20" fill="${fur}"/><ellipse cx="74" cy="40" rx="10" ry="20" fill="${fur}"/><circle cx="40" cy="54" r="5" fill="#222"/><circle cx="60" cy="54" r="5" fill="#222"/><ellipse cx="50" cy="66" rx="6" ry="4" fill="#a33"/></svg>`);
const today = new Date();
const back = (days) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
const iso = (days) => utils.getLocalIsoDateString(back(days));

const words = { mode: 'qualitative', scale: [{ id: 'g3', label: 'Great!!!', normalizedPercent: 100 }, { id: 'g2', label: 'Great!!', normalizedPercent: 75 }, { id: 'g1', label: 'Great!', normalizedPercent: 50 }, { id: 'nt', label: 'Nice Try!', normalizedPercent: 25 }] };
const outOf = (maxScore) => ({ mode: 'numeric', maxScore });
const none = { mode: 'none' };
const classes = [
    { id: 'c1', name: 'The Curious Foxes', logo: '🦊', questLevel: 'B', assessmentConfig: { inheritSchoolDefaults: false, tests: outOf(100), dictations: outOf(20) } },
    { id: 'c2', name: 'Little Acorns', logo: '🌰', questLevel: 'Pre-Junior', assessmentConfig: { inheritSchoolDefaults: false, tests: none, dictations: words } },
    { id: 'c3', name: 'Junior Dragonflies', logo: '🐉', questLevel: 'Junior A', assessmentConfig: { inheritSchoolDefaults: false, tests: words, dictations: words } },
    { id: 'c4', name: 'The Extraordinarily Adventurous Hippopotamuses', logo: '🦛', questLevel: 'C', assessmentConfig: { inheritSchoolDefaults: false, tests: outOf(100), dictations: outOf(100) } },
    { id: 'c5', name: 'Morning Sparrows', logo: '🐦', questLevel: 'Pre-Junior', assessmentConfig: { inheritSchoolDefaults: false, tests: none, dictations: none } },
    { id: 'c6', name: 'Tiny Turtles', logo: '🐢', questLevel: 'Pre-Junior', assessmentConfig: { inheritSchoolDefaults: false, tests: outOf(20), dictations: none } },
];
const joined = { createdAt: { toDate: () => back(120) } };
const kid = (id, name, classId, extra = {}) => ({ id, name, classId, ...joined, ...extra });
const students = [
    kid('maria', 'Maria Papadopoulou', 'c1', { heroClass: 'Guardian', guildId: 'owl_wisdom', avatar: face('#fde68a', '#a16207') }),
    ...['Nikos Georgiou', 'Eleni Dimitriou', 'Kostas Ioannou', 'Anna Vlachou', 'Petros Nikolaou', 'Thalia Roussou', 'Leo Markou', 'Zoe Laskari', 'Orion Pappas', 'Dafne Alexiou'].map((n, i) => kid(`m${i}`, n, 'c1', { avatar: i % 2 ? face('#bbf7d0', '#16a34a') : '' })),
    { id: 'new', name: 'Stefanos Karras', classId: 'c1', avatar: '', createdAt: { toDate: () => back(2) } },
    kid('one', 'Iris Manou', 'c1', { heroClass: 'Sage', avatar: face('#ddd6fe', '#7c3aed') }),
    kid('tiny', 'Giorgos Alexiou', 'c2', { avatar: face('#bae6fd', '#0369a1') }),
    ...['Lydia', 'Manos', 'Rea', 'Spyros'].map((n, i) => kid(`t${i}`, n, 'c2')),
    kid('words', 'Danae Fotiou', 'c3', { heroClass: 'Artificer', avatar: face('#fbcfe8', '#db2777') }),
    ...['Alexis', 'Myrto', 'Phoebe', 'Haris', 'Ilias'].map((n, i) => kid(`w${i}`, n, 'c3')),
    kid('greek', 'Κωνσταντίνος-Αλέξανδρος Παπαδημητρακόπουλος', 'c4', { heroClass: 'Paladin', avatar: face('#fed7aa', '#c2410c') }),
    kid('long', 'Wilhelmina-Seraphina Featherstonehaugh-Cholmondeley', 'c4', { heroClass: 'Scholar' }),
    ...['Aris', 'Vera', 'Yannis'].map((n, i) => kid(`l${i}`, n, 'c4')),
    kid('nomarks', 'Foteini Saridaki', 'c5', { avatar: face('#fef08a', '#ca8a04') }),
    kid('tinynum', 'Pavlos Kontos', 'c6', { avatar: face('#a7f3d0', '#047857') }), kid('tn1', 'Rania', 'c6'), kid('tn2', 'Takis', 'c6'),
];

const trials = [];
const paper = (classId, type, title, ago, marks, spread = 14) => {
    const scheme = classes.find((c) => c.id === classId).assessmentConfig[type === 'test' ? 'tests' : 'dictations'];
    students.filter((s) => s.classId === classId && s.id !== 'new').forEach((s, i) => {
        if (marks[s.id] === null || (s.id === 'one' && ago !== 12)) return;
        const pct = Math.min(100, marks[s.id] ?? Math.max(28, Math.round(72 + spread * Math.sin(i * 2.3 + ago))));
        const doc = { id: `${classId}-${type}-${ago}-${s.id}`, studentId: s.id, classId, type, title, date: iso(ago), assessmentType: type };
        if (scheme.mode === 'qualitative') {
            const near = [...scheme.scale].sort((a, b) => Math.abs(a.normalizedPercent - pct) - Math.abs(b.normalizedPercent - pct))[0];
            Object.assign(doc, { scoreQualitative: near.label, gradingMode: 'qualitative', normalizedPercent: near.normalizedPercent });
        } else {
            const raw = Math.round((pct / 100) * scheme.maxScore);
            Object.assign(doc, { scoreNumeric: raw, maxScore: scheme.maxScore, gradingMode: 'numeric', normalizedPercent: (raw / scheme.maxScore) * 100 });
        }
        trials.push(doc);
    });
};
paper('c1', 'test', 'Unit 1: Family and friends', 82, { maria: 64 });
paper('c1', 'dictation', '', 76, { maria: 70 });
paper('c1', 'test', 'Unit 2: At the market', 68, { maria: 71 });
paper('c1', 'dictation', 'Food words', 61, { maria: 80 });
paper('c1', 'dictation', '', 54, { maria: 75 });
paper('c1', 'test', 'Unit 3: Animals of the world', 47, { maria: 78 });
paper('c1', 'dictation', 'Animals', 40, { maria: null });
paper('c1', 'test', 'Unit 4: Weather', 33, { maria: 86 });
paper('c1', 'dictation', '', 26, { maria: 90 });
paper('c1', 'dictation', 'Clothes', 19, { maria: 95 });
paper('c1', 'test', 'Unit 5: The past simple', 12, { maria: 96, one: 74 });
paper('c1', 'dictation', 'Irregular verbs', 5, { maria: 85 });
[70, 49, 35, 21, 7].forEach((ago, i) => paper('c2', 'dictation', ['Colours', 'My toys', '', 'Numbers', 'My house'][i], ago, { tiny: [50, 75, 75, 100, 100][i] }));
[78, 64, 50, 36, 22, 9].forEach((ago, i) => paper('c3', i % 2 ? 'dictation' : 'test', ['Hello!', '', 'My school', 'Pets', 'My body', 'Toys'][i], ago, { words: [100, 75, 75, 50, 75, 50][i] }, 25));
[80, 66, 52, 38, 24, 10].forEach((ago, i) => paper('c4', i % 2 ? 'dictation' : 'test', ['Mid-term examination: comprehension, vocabulary and the uncountable nouns', 'Internationalisation and misunderstandings', 'Ενότητα 3: Αναπαραστάσεις και χαρακτηριστικά', '', 'Unit 5', 'Responsibilities'][i], ago, { greek: [82, 74, 61, 55, 48, 44][i], long: [91, 88, 95, 90, 92, 97][i] }));
[60, 30, 8].forEach((ago, i) => paper('c6', 'test', ['Colours', 'Animals', 'Food'][i], ago, { tinynum: [55, 70, 85][i] }));

const press = (date, note) => ({ date, note, found: 1 });
const seals = (student, earned) => ({ book: buildSealBook({ studentId: student.id, heroClass: student.heroClass, guildId: student.guildId, trials: [{ pct: 74 }] }), earned });
const scores = students.map((s) => ({ id: s.id, monthlyStars: 0, totalStars: 0, heroSeals: seals(s, s.id === 'maria' ? {
    virtue_respect: press(iso(80), 'First Respect star'), virtue_teamwork: press(iso(70), 'First Teamwork star'), open_hand: press(iso(50), "First Hero's Boon given"),
    virtue_focus: press(iso(20), 'First Focus star'), path_guardian: press(iso(6), 'Hero Path level 1'),
} : s.id === 'tiny' || s.id === 'nomarks' ? { virtue_respect: press(iso(30), 'First Respect star') } : {}) }));

state.setAllSchoolYears?.([{ id: '2026-2027', startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
state.setSchoolAssessmentNoneMigrated(true);
state.setAllSchoolClasses(classes);
state.setAllTeachersClasses(classes);
state.setAllStudents(students);
state.setAllStudentScores(scores);
state.setAllWrittenScores(trials.filter((t) => utils.parseFlexibleDate(t.date) >= back(100)));
state.setAllAwardLogs([{ id: 'l1', studentId: 'maria', classId: 'c1', reason: 'scholar_s_bonus', stars: 2, date: iso(5), note: '' }]);
state.setAllAttendanceRecords([
    { id: 'a1', studentId: 'maria', classId: 'c1', date: iso(40) }, { id: 'a2', studentId: 'maria', classId: 'c1', date: iso(16) },
    { id: 'a3', studentId: 'greek', classId: 'c4', date: iso(9) }, { id: 'a4', studentId: 'greek', classId: 'c4', date: iso(13) }, { id: 'a5', studentId: 'nomarks', classId: 'c5', date: iso(11) },
]);
classes.forEach((c) => folio.primeFolioYear?.(c.id, trials.filter((t) => t.classId === c.id)));

const kids = ['maria', 'new', 'one', 'tiny', 'tinynum', 'words', 'long', 'greek', 'nomarks'];
document.getElementById('pv-toolbar').innerHTML = kids.map((k) => `<a href="?who=${k}">${k}</a>`).join('') + '<a href="?who=maria&tier=starter&tab=oracle">no Elite</a><a href="?who=maria&tab=oracle&answer=1">answer</a>';
if (params.has('answer')) folio.primeFolioOracle?.('maria', { question: 'Parent meeting notes', text: '## How things are going\nMaria has had a **strong autumn**. Her last three results are her best so far.\n\n## What helps\n- She writes most confidently after reading aloud.\n- Short word lists, little and often.\n\n## At home\n1. Ten minutes with the *Irregular verbs* list, twice a week.\n2. Ask her to retell a story in the past.' });
folio.openStudentAnalyticsModal(params.get('who') || 'maria', null, { tab: params.get('tab') || '' });
