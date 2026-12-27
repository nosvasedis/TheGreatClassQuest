// Dev-only preview: the real Award Stars tab and its two boon windows with sample heroes. Nothing is
// ever saved: the presses are answered here instead of by ui/core/listeners.js.
// /award-press-preview.html[?night=1][&mobile=1][&nolead=1][&lesson=makeup|off|ask][&many=1][&living=1]; the page always lives on the 27th (Teacher Boon week).
import * as state from '../state.js';
import * as utils from '../utils.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { miscModalsHTML } from '../templates/modals/misc.js';
import { awardTabHTML } from '../templates/app/tabs/award.js';
import { openTeacherBoonModal, wireTeacherBoonModal } from '../ui/modals/teacherBoon.js';
import { openBestowBoonModal } from '../ui/modals/rankings.js';
import { hideModal } from '../ui/modals/base.js';
import { showWelcomeBack } from '../features/welcomeBack.js';
import { triggerAwardEffects, playVirtuePick } from '../ui/awardFx.js';
import { markAttendancePending } from '../features/attendancePending.mjs';
import { markAwardPending } from '../features/awardPending.mjs';
import * as tab from '../ui/tabs/award.js';
import * as press from '../ui/awardPress.js';

const params = new URLSearchParams(location.search);
const RealDate = Date;
const shift = new RealDate(2026, 10, 27, 17, 0).getTime() - RealDate.now();
window.Date = class extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
    static now() { return RealDate.now() + shift; }
};

if (params.has('night')) { document.body.classList.add('pv-night'); document.getElementById('app-screen').classList.add('header-night'); }
if (params.has('mobile')) { document.body.classList.add('gcq-mobile'); await import('../mobile/styles/award.css'); }
applySubscriptionPreview({ tier: 'elite' });
document.getElementById('pv-main').innerHTML = awardTabHTML;
document.getElementById('award-stars-tab').classList.remove('hidden');
document.body.insertAdjacentHTML('beforeend', miscModalsHTML);

const face = (bg, fur) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><circle cx="50" cy="60" r="30" fill="${fur}"/><circle cx="40" cy="56" r="4" fill="#222"/><circle cx="60" cy="56" r="4" fill="#222"/><path d="M42 70q8 7 16 0" stroke="#222" stroke-width="3" fill="none"/></svg>`);
const people = [
    ['maria', 'Maria Papadopoulou', 12, '#bbf7d0', '#16a34a'], ['nikos', 'Nikos Georgiou', 9, '#fde68a', '#a16207'], ['eleni', 'Eleni Dimitriou', 8],
    ['iris', 'Iris Markou', 1, '#fecdd3', '#e11d48'], ['alex', 'Alexandros Konstantinidis', 2, '#bae6fd', '#0369a1'], ['sofia', 'Sofia Lazarou', 0.5],
    ['danae', 'Danae Vasiliou', 5, '#ddd6fe', '#7c3aed'], ['petros', 'Petros Alexiou', 4, '#ccfbf1', '#0f766e'], ['yannis', 'Yannis Kostas', 6]
];
if (params.has('many')) for (let i = 0; i < 9; i += 1) people.push([`more${i}`, `Hero ${i + 1}`, i]);
const cls = { id: 'c1', name: 'The Small Dodos', logo: '🦤', questLevel: 'Junior A', timeStart: '16:30', timeEnd: '18:00', scheduleDays: ['1', '3', '5'], createdBy: { uid: 't1', name: 'Teacher' }, teacherBoons: {} };
state.setAllSchoolYears([{ id: '2026-2027', startsAt: '2026-09-07', endsAt: '2027-06-25' }]);
state.setSchoolYearState({ activeYearKey: '2026-2027' });
// ?lesson: today's lesson-change chip (the 27th is a Friday).
const lesson = params.get('lesson');
if (lesson === 'makeup' || lesson === 'ask') cls.scheduleDays = ['1', '3'];
if (lesson === 'makeup') state.set('allScheduleOverrides', [{ id: 'o1', classId: 'c1', date: '23-11-2026', type: 'cancelled', reason: 'teacher' }, { id: 'o2', classId: 'c1', date: '27-11-2026', type: 'one-time', makeupFor: '23-11-2026' }]);
if (lesson === 'off') state.set('allScheduleOverrides', [{ id: 'o1', classId: 'c1', date: '27-11-2026', type: 'cancelled', reason: 'teacher' }]);
state.setAllSchoolClasses([cls]);
state.setAllTeachersClasses([cls]);
state.setAllStudents(people.map(([id, name, , bg, fur]) => ({ id, name, classId: 'c1', heroClass: '', avatar: bg ? face(bg, fur) : '' })));
state.setAllStudentScores(people.map(([id, , stars], i) => ({ id, gold: 18 + i * 5, goldYearKey: '2026-2027', monthlyStars: stars, totalStars: stars * 4, lastMonthlyResetDate: '2026-11-01' })));
// Iris and Danae missed the lesson before today.
state.setAllAttendanceRecords(['iris', 'danae'].map((id) => ({ id: `a-${id}`, studentId: id, classId: 'c1', date: '25-11-2026' })));
// Made-up award logs, so the badges' skies have something to tell (features/awardStarTips.mjs).
const LOGGED = [['teamwork', 0.4, '25-11-2026'], ['creativity', 0.15, '25-11-2026'], ['focus', 0.25, '20-11-2026'], ['respect', 0.1, '18-11-2026'], ['peer_boon', 0.1, '18-11-2026']];
state.setAllAwardLogs(people.flatMap(([id, , stars]) => LOGGED.map(([reason, part, date], i) => ({ id: `${id}-${i}`, studentId: id, classId: 'c1', reason, date, stars: Math.round(stars * part * 2) / 2 }))).filter((log) => log.stars));
state.setGlobalSelectedClass('c1');
if (params.has('living')) await (await import('../tools/livingPreview.js')).dressPreview();
tab.renderAwardStarsTab();
wireTeacherBoonModal();
document.getElementById('boon-close-btn').onclick = () => hideModal('bestow-boon-modal');

const today = () => utils.getTodayDateString();
const turn = (id, absent) => { markAttendancePending(id, { absent, date: today(), classId: 'c1' }); tab.updateStudentCardAttendanceState(id); };
const award = (id, stars, reason) => { markAwardPending(id, stars, reason); tab.updateAwardCardState(id); };

document.getElementById('open-teacher-boon-btn').addEventListener('click', (e) => press.leadToTeacherBoon(e, openTeacherBoonModal));
document.getElementById('award-stars-student-list').addEventListener('click', (e) => {
    const card = e.target.closest('.student-cloud-card');
    const id = card?.dataset.studentid;
    const boon = e.target.closest('.boon-btn');
    const action = e.target.closest('[data-action]');
    const star = e.target.closest('.star-award-btn');
    const reason = e.target.closest('.reason-btn');
    if (boon) press.leadToHeroBoon(e, boon, () => openBestowBoonModal(boon.dataset.receiverId));
    else if (action?.dataset.action === 'mark-absent') turn(id, true);
    else if (action?.dataset.action === 'mark-present') { if (card.classList.contains('is-absent')) turn(id, false); else award(id, 0, 'marked_present'); }
    else if (action) {
        const lead = press.leadToWelcome(action);
        setTimeout(() => { lead.go(); showWelcomeBack(people.find((p) => p[0] === id)[1].split(' ')[0], 1.5); award(id, 0, 'welcome_back'); }, 700);
    } else if (e.target.closest('.post-award-undo-btn')) award(id, 0, null);
    else if (reason) {
        card.querySelectorAll('.reason-btn').forEach((b) => b.classList.toggle('active', b === reason));
        card.querySelector('.star-selector-container').classList.add('visible');
        card.dataset.aura = reason.dataset.reason;
        playVirtuePick(reason, reason.dataset.reason);
    } else if (star) {
        const key = card.dataset.aura || 'teamwork';
        triggerAwardEffects(star, Number(star.dataset.stars), key);
        award(id, Number(star.dataset.stars), key);
    }
});
window.__ready = true;
