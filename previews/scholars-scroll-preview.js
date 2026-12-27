// Dev-only: the Scholar's Scroll tab and its windows with made-up children. Firestore is a stand-in.
//   npx vite --config previews/scholars-scroll-preview.vite.mjs --host 127.0.0.1 --port 5191
//   /scholars-scroll-preview.html?view=tab|log|history|board|test[&class=c1|c2|c3|c4|c5][&type=dictation][&shot=1]
// window.__pvReads counts the rows and questions asked of the stand-in database.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { scrollTabHTML } from '../templates/app/tabs/scroll.js';
import { attendanceModalsHTML } from '../templates/modals/attendance.js';
import { miscModalsHTML } from '../templates/modals/misc.js';
import { baseModalsHTML } from '../templates/modals/base.js';

const params = new URLSearchParams(location.search);
if (params.has('shot')) document.body.classList.add('pv-shot');
applySubscriptionPreview({ tier: 'elite' });
document.getElementById('pv-page').innerHTML = scrollTabHTML;
document.getElementById('scholars-scroll-tab').classList.remove('hidden');
document.body.insertAdjacentHTML('beforeend', (baseModalsHTML || '') + attendanceModalsHTML + miscModalsHTML);

const today = new Date();
const back = (days) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
const iso = (days) => utils.getLocalIsoDateString(back(days));
const words = { mode: 'qualitative', scale: [{ id: 'g3', label: 'Great!!!', normalizedPercent: 100 }, { id: 'g2', label: 'Great!!', normalizedPercent: 75 }, { id: 'g1', label: 'Great!', normalizedPercent: 50 }, { id: 'nt', label: 'Nice Try!', normalizedPercent: 25 }] };
const outOf = (maxScore) => ({ mode: 'numeric', maxScore });
const none = { mode: 'none' };
const own = { createdBy: { uid: 'me' } };
const classes = [
    { id: 'c1', name: 'The Curious Foxes', logo: '🦊', questLevel: 'B', assessmentConfig: { inheritSchoolDefaults: false, tests: outOf(100), dictations: outOf(20) }, ...own },
    { id: 'c2', name: 'Little Acorns', logo: '🌰', questLevel: 'Pre-Junior', assessmentConfig: { inheritSchoolDefaults: false, tests: none, dictations: words }, ...own },
    { id: 'c3', name: 'Junior Dragonflies', logo: '🐉', questLevel: 'Junior A', assessmentConfig: { inheritSchoolDefaults: false, tests: words, dictations: words }, ...own },
    { id: 'c4', name: 'New Beginnings', logo: '🐣', questLevel: 'B', assessmentConfig: { inheritSchoolDefaults: false, tests: outOf(20), dictations: outOf(20) }, ...own },
    { id: 'c5', name: 'Morning Sparrows', logo: '🐦', questLevel: 'Pre-Junior', assessmentConfig: { inheritSchoolDefaults: false, tests: none, dictations: none }, ...own }
];
const GROUPS = {
    c1: ['Maria Papadopoulou', 'Nikos Georgiou', 'Eleni Dimitriou', 'Kostas Ioannou', 'Anna Vlachou', 'Petros Nikolaou', 'Thalia Roussou', 'Leo Markou', 'Zoe Laskari', 'Orion Pappas', 'Dafne Alexiou', 'Κωνσταντίνος Παπαδημητρακόπουλος', 'Iris Manou', 'Stefanos Karras'],
    c2: ['Giorgos Alexiou', 'Lydia Manou', 'Manos Pappas', 'Rea Kontou', 'Spyros Vlahos'],
    c3: ['Danae Fotiou', 'Alexis Markou', 'Myrto Lekka', 'Phoebe Rizou', 'Haris Gikas', 'Ilias Makris'],
    c4: ['Aris Petrou', 'Vera Nikou', 'Yannis Raptis'],
    c5: ['Foteini Saridaki']
};
const students = Object.entries(GROUPS).flatMap(([classId, names]) => names.map((name, i) => ({
    id: `${classId}-${i}`, name, classId, createdAt: { toDate: () => back(120) }, heroClass: ['Guardian', 'Sage', '', 'Scholar', 'Paladin', 'Artificer'][i % 6], ...own
})));
const trials = [];
const paper = (classId, type, title, ago, { away = [], lift = 0, teacher = 'me' } = {}) => {
    const cls = classes.find((c) => c.id === classId);
    const scheme = cls.assessmentConfig[type === 'test' ? 'tests' : 'dictations'];
    students.filter((s) => s.classId === classId).forEach((s, i) => {
        if (away.includes(i)) return;
        const base = [88, 62, 74, 41, 93, 70, 55, 81, 66, 36, 78, 84, 59, 90][i % 14];
        const pct = Math.max(12, Math.min(100, Math.round(base + lift + 12 * Math.sin(i * 2.3 + ago))));
        const doc = { id: `${classId}-${type}-${ago}-${i}`, studentId: s.id, classId, type, title, date: iso(ago), teacherId: teacher, schoolYearKey: '2026-2027' };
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
paper('c1', 'test', 'Welcome back quiz', 105, { lift: -10 });
paper('c1', 'dictation', '', 99, { lift: -8 });
paper('c1', 'test', 'Unit 1: Family and friends', 88, { lift: -9 });
paper('c1', 'dictation', '', 81, { lift: -6 });
paper('c1', 'test', 'Unit 2: At the market', 68, { lift: -2 });
paper('c1', 'dictation', 'Food words', 61);
paper('c1', 'dictation', '', 47, { lift: -12 });
paper('c1', 'test', 'Unit 3: Animals of the world', 40, { lift: 3 });
paper('c1', 'dictation', 'Animals', 33, { away: [3] });
paper('c1', 'test', 'Unit 4: Weather', 19, { lift: 5, away: [6, 9] });
paper('c1', 'dictation', 'Irregular verbs', 12, { lift: 7 });
paper('c1', 'dictation', 'Clothes', 5, { lift: 8, away: [2] });
[95, 70, 49, 35, 21, 7].forEach((ago, i) => paper('c2', 'dictation', ['', 'Colours', 'My toys', '', 'Numbers', 'My house'][i], ago, { lift: i * 3 }));
[97, 78, 64, 50, 36, 22, 9].forEach((ago, i) => paper('c3', i % 2 ? 'dictation' : 'test', ['Hello!', '', 'My school', '', 'Pets', 'Toys', 'My body'][i], ago));

state.setAllSchoolYears?.([{ id: '2026-2027', startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
state.setSchoolAssessmentNoneMigrated?.(true);
state.setCurrentUserId('me');
state.setAllSchoolClasses(classes);
state.setAllTeachersClasses(classes);
state.setAllStudents(students);
state.setAllStudentScores(students.map((s) => ({ id: s.id, monthlyStars: 0, totalStars: 0 })));
const cut = new Date(today); cut.setMonth(cut.getMonth() - 3);
const cutIso = utils.getLocalIsoDateString(cut);
state.setAllWrittenScores(trials.filter((t) => t.date >= cutIso));
state.setAllAttendanceRecords([{ id: 'a1', studentId: 'c1-6', classId: 'c1', date: iso(19) }, { id: 'a2', studentId: 'c1-2', classId: 'c1', date: iso(0) }]);
const board = [
    { id: 'q1', classId: 'c1', text: '1. Workbook pages 24 and 25\n2. Learn the irregular verbs, first column\n3. Write five sentences about your weekend', createdAt: { toDate: () => back(3), seconds: back(3) / 1000 }, createdBy: { uid: 'me', name: 'Ms. Eva' }, testData: { title: 'Unit 5: The past simple', date: iso(params.has('late') ? 1 : -4), curriculum: 'Past simple, irregular verbs, words p. 40 to 45' } }
];
if (!params.has('notest')) state.set('allQuestAssignments', board);

const classId = params.get('class') || 'c1';
state.set('globalSelectedClassId', classId);

window.__pvReads = { questions: 0, rows: 0 };
window.__pvCollections = { written_scores: trials, quest_assignments: board };

const scroll = await import('../features/scholarScroll.js');
await scroll.renderScholarsScrollTab(classId);
const view = params.get('view') || 'tab';
if (view === 'log') scroll.openBulkLogModal(classId, params.get('type') || 'test', { allowTypeSwitch: true, presetTitle: params.get('type') ? '' : 'Unit 5: The past simple' });
if (view === 'history') scroll.openTrialHistoryModal(classId);
if (view === 'board' || view === 'test') {
    const { openQuestAssignmentModal, setQuestTestModalVisible } = await import('../ui/modals/student.js');
    await openQuestAssignmentModal();
    document.getElementById('open-quest-test-modal-btn').onclick = () => setQuestTestModalVisible(true);
    if (view === 'test') setQuestTestModalVisible(true);
}
document.getElementById('pv-toolbar').innerHTML = ['tab', 'log', 'history', 'board', 'test'].map((v) => `<a href="?view=${v}&class=${classId}">${v}</a>`).join('')
    + classes.map((c) => `<a href="?view=${view}&class=${c.id}">${c.name}</a>`).join('');
document.body.dataset.ready = '1';
