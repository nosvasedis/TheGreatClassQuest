// Dev-only preview: the real Teacher Boon window with sample heroes, no Firebase writes.
// /teacher-boon-preview.html[?given=1][&sealed=1][&few=1][&empty=1]
// ?peer=1 shows the Hero's Boon instead (Iris receives) [&poor=1 nobody can give][&rich=1 everybody can]
import * as state from '../state.js';
import * as utils from '../utils.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { miscModalsHTML } from '../templates/modals/misc.js';
import { openTeacherBoonModal, wireTeacherBoonModal } from '../ui/modals/teacherBoon.js';

const params = new URLSearchParams(location.search);
// The window only opens in the last week of the month, so the page always lives on the 27th.
const RealDate = Date;
const shift = new RealDate(2026, 10, 27, 17, 0).getTime() - RealDate.now();
window.Date = class extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
    static now() { return RealDate.now() + shift; }
};

applySubscriptionPreview({ tier: 'elite' });
document.body.insertAdjacentHTML('beforeend', miscModalsHTML);

const face = (bg, fur) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><circle cx="50" cy="58" r="30" fill="${fur}"/><ellipse cx="26" cy="40" rx="10" ry="20" fill="${fur}"/><ellipse cx="74" cy="40" rx="10" ry="20" fill="${fur}"/><circle cx="40" cy="54" r="5" fill="#222"/><circle cx="60" cy="54" r="5" fill="#222"/><ellipse cx="50" cy="66" rx="6" ry="4" fill="#a33"/></svg>`);
const people = [
    ['maria', 'Maria Papadopoulou', 12, '#bbf7d0', '#16a34a'], ['nikos', 'Nikos Georgiou', 9.5, '#fde68a', '#a16207'],
    ['eleni', 'Eleni Dimitriou', 9.5], ['valentina', 'Valentina Gourai', 7, '#f5d0fe', '#f9a8d4'],
    ['zisimos', 'Zisimos Dimakopoulos', 6, '#fed7aa', '#c2410c'], ['maria2', 'Maria Ioannou', 5.5],
    ['alex', 'Alexandros Konstantinidis', 5, '#bae6fd', '#0369a1'], ['sofia', 'Sofia Lazarou', 4, '#fecdd3', '#e11d48'],
    ['yannis', 'Yannis Kostas', 3], ['danae', 'Danae Vasiliou', 2.5, '#ddd6fe', '#7c3aed'],
    ['petros', 'Petros Alexiou', 1, '#ccfbf1', '#0f766e'], ['iris', 'Iris Markou', 0]
].slice(0, params.has('empty') ? 0 : params.has('few') ? 3 : 12);

const monthKey = utils.getLocalMonthKey();
const classes = [{
    id: 'c1', name: 'The Small Dodos', logo: '🦤', questLevel: 'Junior A', timeStart: '16:30', timeEnd: '18:00',
    scheduleDays: params.has('sealed') ? ['5'] : ['1', '3'], createdBy: { uid: 't1', name: 'Mr. Nasos' },
    teacherBoons: params.has('given') ? { [monthKey]: { studentId: 'nikos', stars: 2, presetKey: 'custom', reasonText: 'Helped a new classmate all week' } } : {}
}];
state.setAllSchoolYears([{ id: '2026-2027', startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
state.setSchoolYearState({ activeYearKey: '2026-2027' });
state.setAllSchoolClasses(classes);
state.setAllTeachersClasses(classes);
state.setAllStudents(people.map(([id, name, , bg, fur]) => ({ id, name, classId: 'c1', heroClass: id === 'nikos' ? 'Patron' : '', avatar: bg ? face(bg, fur) : '' })));
const purses = { maria: 58, nikos: 44, eleni: 12, valentina: 31, zisimos: 3, maria2: 90, alex: 21, sofia: 9, yannis: 0, danae: 66, petros: 27 };
const purse = (id) => (params.has('poor') ? 4 : params.has('rich') ? 40 : purses[id] || 0);
state.setAllStudentScores(people.map(([id, , stars]) => ({ id, gold: purse(id), goldYearKey: '2026-2027', peerBoonFreeUses: id === 'yannis' && !params.has('poor') ? 1 : 0, lastPeerBoonRecipientId: id === 'danae' && !params.has('rich') ? 'iris' : '', monthlyStars: stars, totalStars: stars, lastMonthlyResetDate: `${monthKey}-01`, inventory: [] })));
state.setGlobalSelectedClass('c1');

if (params.has('peer')) {
    if (!params.has('rich')) state.setAllAttendanceRecords([{ id: 'x', studentId: 'petros', classId: 'c1', date: utils.getTodayDateString() }]);
    import('../ui/modals/rankings.js').then((m) => m.openBestowBoonModal('iris'));
} else {
    wireTeacherBoonModal();
    openTeacherBoonModal();
}
