// Dev-only preview: the real Weekly Report and Hero Certificate windows with made-up heroes.
// /week-honours-preview.html
//   ?show=cert       the certificate (default: the weekly report)
//   ?who=nikos       whose certificate (maria, nikos, eleni, iris, alex, sofia, danae, petros)
//   ?league=Pre-Junior | Junior A | C | FCE   the class's league: age band of both windows
//   ?day=2026-12-16  the day it is      ?empty=1 no records at all      ?mobile=1 phone shell
//   ?tier=starter    the plan           ?lite=1  lite effects
// The Oracle needs a signed-in teacher, so here it answers "resting"; everything else is live.
import * as state from '../state.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { reportsModalsHTML } from '../templates/modals/reports.js';
import { hideModal } from '../ui/modals/base.js';

const params = new URLSearchParams(location.search);
const RealDate = Date;
const [y, m, d] = (params.get('day') || '2026-12-16').split('-').map(Number);
const shift = new RealDate(y, m - 1, d, 18, 30).getTime() - RealDate.now();
window.Date = class extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
    static now() { return RealDate.now() + shift; }
};
if (params.has('mobile')) document.body.classList.add('gcq-mobile');
if (params.has('lite')) document.body.classList.add('gcq-lite');
applySubscriptionPreview({ tier: params.get('tier') || 'elite' });
document.getElementById('pv-host').innerHTML = `${reportsModalsHTML}
    <div style="position:fixed;left:-9999px;top:-9999px"><div id="certificate-template" class="gcq-cert"></div></div>`;

const face = (bg, fur) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><circle cx="28" cy="34" r="12" fill="${fur}"/><circle cx="72" cy="34" r="12" fill="${fur}"/><circle cx="50" cy="58" r="32" fill="${fur}"/><circle cx="39" cy="54" r="4" fill="#222"/><circle cx="61" cy="54" r="4" fill="#222"/><path d="M42 68q8 7 16 0" stroke="#222" stroke-width="3" fill="none"/></svg>`);
const league = params.get('league') || 'Junior B';
const people = [
    ['maria', 'Maria Example', 'dragon_flame', 'Guardian', 3, ['#bbf7d0', '#16a34a']],
    ['nikos', 'Nikos Konstantinopoulos', 'owl_wisdom', 'Scholar', 5, ['#fde68a', '#a16207']],
    ['eleni', 'Eleni Sample', 'phoenix_rising', 'Sage', 1],
    ['iris', 'Ίρις Παράδειγμα', 'grizzly_might', 'Paladin', 0, ['#fecdd3', '#e11d48']],
    ['alex', 'Alex Sample', '', '', 0],
    ['sofia', 'Sofia Example', 'owl_wisdom', 'Nomad', 2],
    ['danae', 'Danae Sample', 'dragon_flame', 'Patron', 1, ['#ddd6fe', '#7c3aed']],
    ['petros', 'Petros Example', 'grizzly_might', 'Artificer', 2],
];
const cls = { id: 'c1', name: 'The Small Dodos', logo: '🦤', questLevel: league, timeStart: '16:30', timeEnd: '18:00', scheduleDays: ['1', '3', '5'], createdBy: { uid: 't1', name: 'Teacher' } };
const pad = (n) => String(n).padStart(2, '0');
const back = (n) => { const x = new RealDate(y, m - 1, d - n); return x; };
const dmy = (x) => `${pad(x.getDate())}-${pad(x.getMonth() + 1)}-${x.getFullYear()}`;
const iso = (x) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
const reasons = ['teamwork', 'creativity', 'respect', 'focus', 'teamwork', 'torn_map', 'respect', 'teacher_boon'];

const logs = [];
const absences = [];
const diary = [];
const trials = [];
for (let n = 0; n < 40; n += 1) {
    const day = back(n);
    if (![1, 3, 5].includes(day.getDay())) continue;
    people.forEach(([id], i) => {
        if (id === 'petros' && n < 7) return;
        if (id === 'sofia' && n < 12) { absences.push({ id: `a${n}`, studentId: id, classId: 'c1', date: dmy(day) }); return; }
        if ((n + i * 3) % 4 === 3) return;
        logs.push({ id: `l${n}${id}`, studentId: id, classId: 'c1', date: dmy(day), stars: 1 + ((n + i) % 3), reason: reasons[(n + i * 5) % reasons.length] });
    });
    diary.push({ id: `d${n}`, classId: 'c1', date: dmy(day), hero: people[n % 5][1], heroStudentId: people[n % 5][0] });
    if (day.getDay() === 1) people.slice(0, 7).forEach(([id], i) => trials.push({ id: `t${n}${id}`, studentId: id, classId: 'c1', type: 'test', title: 'Unit 6 Progress Test', date: iso(day), scoreNumeric: 12 + ((i * 3 + n) % 9), maxScore: 20 }));
    if (day.getDay() === 3) people.slice(1).forEach(([id], i) => trials.push({ id: `k${n}${id}`, studentId: id, classId: 'c1', type: 'dictation', title: 'Winter words', date: iso(day), scoreQualitative: ['Great!!!', 'Great!!', 'Great!', 'Nice Try!'][(i + n) % 4] }));
}
const none = params.has('empty');
state.setAllSchoolYears([{ id: '2026-2027', startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
state.setSchoolYearState({ activeYearKey: '2026-2027' });
state.setAllSchoolClasses([cls]);
state.setAllTeachersClasses([cls]);
state.set('currentTeacherName', 'Ms. Sample');
state.set('schoolName', 'Example School of English');
state.setAllStudents(people.map(([id, name, guildId, heroClass, , fur]) => ({ id, name, guildId, heroClass, classId: 'c1', avatar: fur ? face(...fur) : '' })));
state.setAllStudentScores(people.map(([id, , , heroClass, level], i) => ({
    id, totalStars: 96 + i * 17, monthlyStars: none ? 0 : 21 - i, lastMonthlyResetDate: `${iso(back(0)).slice(0, 7)}-01`, heroLevel: heroClass ? level : 0,
    heroSkills: id === 'maria' ? ['guardian_1a', 'guardian_2b'] : [], starsByReason: { teamwork: 20 + i, creativity: 12, respect: 18, focus: 9 },
    familiar: ['maria', 'nikos', 'eleni'].includes(id) ? { typeId: ['emberfang', 'frostpaw', 'veilshade'][i], name: ['Cinder', 'Nimbus', 'Dusk'][i], state: 'alive', level: 3 - i, seed: id } : null,
    inventory: [{ name: 'Snow Globe', acquiredAt: iso(back(4)) }, { name: 'Sky Map', acquiredAt: iso(back(50)) }],
})));
state.setAllAwardLogs(none ? [] : logs);
state.setAllAttendanceRecords(none ? [] : absences);
state.setAllAdventureLogs(none ? [] : diary);
state.setAllWrittenScores(none ? [] : trials);
state.set('allEmberOaths', [{ studentId: 'maria', status: 'kept', text: 'I will help a classmate every week', keptAt: iso(back(3)) }]);
state.set('hasLoadedEmberOaths', true);
state.setHasLoadedCalendarHistory(true);

const reports = await import('../ui/modals/reports.js');
document.getElementById('report-modal-close-btn').onclick = () => hideModal('report-modal');
document.getElementById('certificate-modal-close-btn').onclick = () => hideModal('certificate-modal');
document.getElementById('download-certificate-btn').onclick = () => reports.downloadCertificateAsPdf();
if (params.get('show') === 'cert') await reports.handleGenerateCertificate(params.get('who') || 'maria');
else await reports.handleGenerateReport('c1');
document.documentElement.dataset.ready = '1';
